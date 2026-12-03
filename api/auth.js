import {
  setCors,
  getSupabaseServerConfig,
  isCloudConfigured,
  getPool,
  ensureSchema,
  parseJsonBody,
  verifyBearerUser
} from './_lib/db.js';

function mapPublicUser(row) {
  return {
    id: row.user_id,
    firstName: row.first_name,
    lastName: row.last_name,
    username: row.username,
    email: row.email,
    avatarDataUrl: row.avatar_url || '',
    createdAt: row.created_at,
    authProvider: 'supabase-cloud'
  };
}

async function signInWithSupabasePassword(email, password) {
  const { url, anonKey } = getSupabaseServerConfig();
  const resp = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: {
      apikey: anonKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ email, password })
  });
  const data = await resp.json().catch(() => ({}));
  return { ok: resp.ok, status: resp.status, data };
}

export default async function handler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  const action = String(req.query?.action || '');

  if (action === 'status' && req.method === 'GET') {
    return res.status(200).json({ ok: true, cloudConfigured: isCloudConfigured() });
  }

  if (!isCloudConfigured()) {
    return res.status(503).json({
      error: 'Bulut veritabanı bağlantısı henüz yapılandırılmamış.'
    });
  }

  try {
    await ensureSchema();
    const db = getPool();
    const { url, anonKey, serviceKey } = getSupabaseServerConfig();

    // 1. Kayıt Ol
    if (action === 'register' && req.method === 'POST') {
      const body = await parseJsonBody(req);
      const firstName = String(body.firstName || '').trim();
      const lastName = String(body.lastName || '').trim();
      const username = String(body.username || '').trim();
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      const passwordConfirm = String(body.passwordConfirm || '');
      const avatarDataUrl = String(body.avatarDataUrl || '');

      if (!firstName || !lastName) {
        return res.status(400).json({ error: 'Ad ve soyad alanları zorunludur.' });
      }
      if (!/^[a-zA-Z0-9_.-]{3,32}$/.test(username)) {
        return res.status(400).json({ error: 'Kullanıcı adı 3-32 karakter olmalı ve yalnızca harf, rakam veya . _ - içermelidir.' });
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ error: 'Geçerli bir e-posta adresi girin.' });
      }
      if (password.length < 6) {
        return res.status(400).json({ error: 'Şifre en az 6 karakter olmalıdır.' });
      }
      if (password !== passwordConfirm) {
        return res.status(400).json({ error: 'Şifre ve şifre tekrarı eşleşmiyor.' });
      }
      if (avatarDataUrl.length > 600000) {
        return res.status(400).json({ error: 'Profil fotoğrafı boyutu çok büyük.' });
      }

      const existing = await db.query(
        'SELECT username, email FROM public.profiles WHERE lower(username) = lower($1) OR lower(email) = lower($2) LIMIT 1',
        [username, email]
      );
      if (existing.rows.length > 0) {
        const hit = existing.rows[0];
        if (hit.username.toLowerCase() === username.toLowerCase()) {
          return res.status(409).json({ error: 'Bu kullanıcı adı başka bir öğrenci tarafından kullanılıyor.' });
        }
        return res.status(409).json({ error: 'Bu e-posta adresi ile daha önce hesap oluşturulmuş.' });
      }

      const createResp = await fetch(`${url}/auth/v1/admin/users`, {
        method: 'POST',
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email,
          password,
          email_confirm: true,
          user_metadata: { first_name: firstName, last_name: lastName, username }
        })
      });
      const createdAuth = await createResp.json().catch(() => ({}));
      if (!createResp.ok || !createdAuth?.id) {
        const msg = String(createdAuth?.msg || createdAuth?.message || '');
        if (/already|registered|exists/i.test(msg)) {
          return res.status(409).json({ error: 'Bu e-posta adresi zaten kayıtlı.' });
        }
        return res.status(400).json({ error: msg || 'Hesap oluşturulamadı.' });
      }

      const userId = createdAuth.id;
      const profRes = await db.query(
        `INSERT INTO public.profiles (user_id, first_name, last_name, username, email, avatar_url)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING user_id, first_name, last_name, username, email, avatar_url, created_at`,
        [userId, firstName, lastName, username, email, avatarDataUrl]
      );

      const initialProgress = body.initialProgress && typeof body.initialProgress === 'object' ? body.initialProgress : null;
      await db.query(
        `INSERT INTO public.student_progress (user_id, progress)
         VALUES ($1, $2::jsonb)
         ON CONFLICT (user_id) DO UPDATE SET progress = EXCLUDED.progress, updated_at = now()`,
        [userId, JSON.stringify(initialProgress || {})]
      );

      const loginRes = await signInWithSupabasePassword(email, password);
      if (!loginRes.ok) {
        return res.status(500).json({ error: 'Hesap oluşturuldu ancak oturum başlatılamadı. Lütfen giriş yapın.' });
      }

      return res.status(201).json({
        accessToken: loginRes.data.access_token,
        refreshToken: loginRes.data.refresh_token,
        user: mapPublicUser(profRes.rows[0]),
        progress: initialProgress
      });
    }

    // 2. Giriş Yap (Kullanıcı adı veya e-posta + şifre)
    if (action === 'login' && req.method === 'POST') {
      const body = await parseJsonBody(req);
      const identifier = String(body.identifier || '').trim().toLowerCase();
      const password = String(body.password || '');

      if (!identifier || !password) {
        return res.status(400).json({ error: 'Kullanıcı adı/e-posta ve şifre alanlarını doldurun.' });
      }

      const profLookup = await db.query(
        'SELECT user_id, first_name, last_name, username, email, avatar_url, created_at FROM public.profiles WHERE lower(username) = lower($1) OR lower(email) = lower($1) LIMIT 1',
        [identifier]
      );

      let loginEmail = profLookup.rows[0]?.email || (identifier.includes('@') ? identifier : '');
      if (!loginEmail) {
        return res.status(401).json({ error: 'Girdiğiniz bilgilerle eşleşen bir öğrenci hesabı bulunamadı.' });
      }

      const loginRes = await signInWithSupabasePassword(loginEmail, password);
      if (!loginRes.ok || !loginRes.data?.user?.id) {
        return res.status(401).json({ error: 'Kullanıcı adı/e-posta veya şifre hatalı.' });
      }

      const authUser = loginRes.data.user;
      let profileRow = profLookup.rows[0];
      if (!profileRow) {
        const meta = authUser.user_metadata || {};
        const ins = await db.query(
          `INSERT INTO public.profiles (user_id, first_name, last_name, username, email, avatar_url)
           VALUES ($1, $2, $3, $4, $5, '')
           ON CONFLICT (user_id) DO UPDATE SET updated_at = now()
           RETURNING user_id, first_name, last_name, username, email, avatar_url, created_at`,
          [
            authUser.id,
            meta.first_name || 'Öğrenci',
            meta.last_name || '',
            meta.username || `ogrenci_${authUser.id.slice(0, 6)}`,
            authUser.email
          ]
        );
        profileRow = ins.rows[0];
      }

      const progRes = await db.query(
        'SELECT progress FROM public.student_progress WHERE user_id = $1 LIMIT 1',
        [authUser.id]
      );

      return res.status(200).json({
        accessToken: loginRes.data.access_token,
        refreshToken: loginRes.data.refresh_token,
        user: mapPublicUser(profileRow),
        progress: progRes.rows[0]?.progress || null
      });
    }

    // 3. Oturum Yenile
    if (action === 'refresh' && req.method === 'POST') {
      const body = await parseJsonBody(req);
      const refreshToken = String(body.refreshToken || '');
      if (!refreshToken) return res.status(400).json({ error: 'Oturum yenileme anahtarı eksik.' });

      const resp = await fetch(`${url}/auth/v1/token?grant_type=refresh_token`, {
        method: 'POST',
        headers: {
          apikey: anonKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ refresh_token: refreshToken })
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data?.access_token) {
        return res.status(401).json({ error: 'Oturum süresi doldu, lütfen tekrar giriş yapın.' });
      }
      return res.status(200).json({
        accessToken: data.access_token,
        refreshToken: data.refresh_token
      });
    }

    // 4. Aktif Kullanıcı Bilgisi
    if (action === 'me' && req.method === 'GET') {
      const authUser = await verifyBearerUser(req);
      if (!authUser) return res.status(401).json({ error: 'Yetkisiz istek.' });

      const profRes = await db.query(
        'SELECT user_id, first_name, last_name, username, email, avatar_url, created_at FROM public.profiles WHERE user_id = $1 LIMIT 1',
        [authUser.id]
      );
      if (profRes.rows.length === 0) return res.status(404).json({ error: 'Profil bulunamadı.' });
      const progRes = await db.query(
        'SELECT progress FROM public.student_progress WHERE user_id = $1 LIMIT 1',
        [authUser.id]
      );
      return res.status(200).json({
        user: mapPublicUser(profRes.rows[0]),
        progress: progRes.rows[0]?.progress || null
      });
    }

    // 5. Profil Güncelle
    if (action === 'profile' && req.method === 'PATCH') {
      const authUser = await verifyBearerUser(req);
      if (!authUser) return res.status(401).json({ error: 'Oturumunuz sona erdi, lütfen tekrar giriş yapın.' });

      const body = await parseJsonBody(req);
      const firstName = String(body.firstName || '').trim();
      const lastName = String(body.lastName || '').trim();
      if (!firstName || !lastName) {
        return res.status(400).json({ error: 'Ad ve soyad boş bırakılamaz.' });
      }
      const hasAvatar = body.avatarDataUrl !== undefined;
      if (hasAvatar && String(body.avatarDataUrl || '').length > 600000) {
        return res.status(400).json({ error: 'Profil fotoğrafı çok büyük.' });
      }

      const upd = hasAvatar
        ? await db.query(
            `UPDATE public.profiles
             SET first_name = $2, last_name = $3, avatar_url = $4, updated_at = now()
             WHERE user_id = $1
             RETURNING user_id, first_name, last_name, username, email, avatar_url, created_at`,
            [authUser.id, firstName, lastName, String(body.avatarDataUrl || '')]
          )
        : await db.query(
            `UPDATE public.profiles
             SET first_name = $2, last_name = $3, updated_at = now()
             WHERE user_id = $1
             RETURNING user_id, first_name, last_name, username, email, avatar_url, created_at`,
            [authUser.id, firstName, lastName]
          );

      return res.status(200).json({ user: mapPublicUser(upd.rows[0]) });
    }

    // 6. Şifre Değiştir
    if (action === 'password' && req.method === 'POST') {
      const authUser = await verifyBearerUser(req);
      if (!authUser) return res.status(401).json({ error: 'Oturumunuz sona erdi.' });

      const body = await parseJsonBody(req);
      const currentPassword = String(body.currentPassword || '');
      const newPassword = String(body.newPassword || '');
      const newPasswordConfirm = String(body.newPasswordConfirm || '');

      if (newPassword.length < 6) {
        return res.status(400).json({ error: 'Yeni şifre en az 6 karakter olmalıdır.' });
      }
      if (newPassword !== newPasswordConfirm) {
        return res.status(400).json({ error: 'Yeni şifre ve şifre tekrarı eşleşmiyor.' });
      }

      const checkCur = await signInWithSupabasePassword(authUser.email, currentPassword);
      if (!checkCur.ok) {
        return res.status(401).json({ error: 'Mevcut şifreniz doğrulanamadı.' });
      }

      const updResp = await fetch(`${url}/auth/v1/admin/users/${authUser.id}`, {
        method: 'PUT',
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ password: newPassword })
      });
      if (!updResp.ok) {
        return res.status(500).json({ error: 'Şifre güncellenemedi.' });
      }

      return res.status(200).json({ ok: true });
    }

    // 7. Şifremi Unuttum (E-posta ile sıfırlama bağlantısı gönder)
    if (action === 'forgot' && req.method === 'POST') {
      const body = await parseJsonBody(req);
      const identifier = String(body.identifier || '').trim().toLowerCase();
      const redirectTo = String(body.redirectTo || 'https://antigravity-turkce-ogreniyorum.vercel.app/').trim();
      if (!identifier) {
        return res.status(400).json({ error: 'Kullanıcı adınızı veya kayıtlı e-posta adresinizi girin.' });
      }

      const profLookup = await db.query(
        'SELECT email FROM public.profiles WHERE lower(username) = lower($1) OR lower(email) = lower($1) LIMIT 1',
        [identifier]
      );
      const targetEmail = profLookup.rows[0]?.email || (identifier.includes('@') ? identifier : '');
      if (!targetEmail) {
        return res.status(404).json({ error: 'Bu kullanıcı adıyla eşleşen kayıtlı bir hesap bulunamadı.' });
      }

      const recResp = await fetch(`${url}/auth/v1/recover?redirect_to=${encodeURIComponent(redirectTo)}`, {
        method: 'POST',
        headers: {
          apikey: anonKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email: targetEmail })
      });
      if (recResp.status === 429) {
        return res.status(429).json({ error: 'E-posta gönderim sınırına ulaşıldı. Lütfen birkaç dakika bekleyip tekrar deneyin.' });
      }
      if (!recResp.ok) {
        const errData = await recResp.json().catch(() => ({}));
        return res.status(400).json({ error: errData?.msg || errData?.message || 'Şifre sıfırlama e-postası gönderilemedi.' });
      }

      return res.status(200).json({
        ok: true,
        message: 'Şifre sıfırlama bağlantısı kayıtlı e-posta adresinize gönderildi. Gelen kutunuzu ve spam klasörünü kontrol edin.'
      });
    }

    // 8. E-posta Bağlantısından Gelen Yeni Şifreyi Kaydet
    if (action === 'reset_confirm' && req.method === 'POST') {
      const authUser = await verifyBearerUser(req);
      if (!authUser?.id) {
        return res.status(401).json({ error: 'Sıfırlama bağlantısının süresi dolmuş veya geçersiz. Lütfen yeni bir bağlantı isteyin.' });
      }
      const body = await parseJsonBody(req);
      const newPassword = String(body.newPassword || '');
      const newPasswordConfirm = String(body.newPasswordConfirm || '');

      if (newPassword.length < 6) {
        return res.status(400).json({ error: 'Yeni şifre en az 6 karakter olmalıdır.' });
      }
      if (newPassword !== newPasswordConfirm) {
        return res.status(400).json({ error: 'Yeni şifre ve şifre tekrarı eşleşmiyor.' });
      }

      const updResp = await fetch(`${url}/auth/v1/admin/users/${authUser.id}`, {
        method: 'PUT',
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ password: newPassword })
      });
      if (!updResp.ok) {
        return res.status(500).json({ error: 'Yeni şifre kaydedilemedi.' });
      }

      return res.status(200).json({
        ok: true,
        message: 'Şifreniz başarıyla sıfırlandı. Şimdi yeni şifrenizle giriş yapabilirsiniz.'
      });
    }

    return res.status(404).json({ error: 'Geçersiz istek.' });
  } catch (err) {
    console.error('Auth API hatası:', err?.message || err);
    return res.status(500).json({ error: 'Sunucu hatası oluştu. Lütfen tekrar deneyin.' });
  }
}
