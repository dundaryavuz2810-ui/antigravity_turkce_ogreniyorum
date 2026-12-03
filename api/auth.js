import crypto from 'node:crypto';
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
    email: row.email,
    birthDate: row.birth_date || '',
    avatarDataUrl: row.avatar_url || '',
    createdAt: row.created_at,
    authProvider: 'supabase-cloud'
  };
}

function normTr(s) {
  return String(s || '').trim().toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ');
}

function generateInternalUsername(email) {
  const prefix = String(email || 'ogrenci')
    .split('@')[0]
    .replace(/[^a-zA-Z0-9_.-]/g, '')
    .slice(0, 18) || 'ogrenci';
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${prefix}_${suffix}`;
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

  let body = {};
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    try {
      body = await parseJsonBody(req);
    } catch {
      return res.status(400).json({ error: 'Geçersiz JSON istek biçimi.' });
    }
  }

  try {
    await ensureSchema();
    const db = getPool();
    const { url, anonKey, serviceKey } = getSupabaseServerConfig();

    // 1. Kayıt Ol (Yalnızca Ad, Soyad, E-posta, Doğum Tarihi, Şifre, Fotoğraf)
    if (action === 'register' && req.method === 'POST') {
      const firstName = String(body.firstName || '').trim();
      const lastName = String(body.lastName || '').trim();
      const email = String(body.email || '').trim().toLowerCase();
      const birthDate = String(body.birthDate || '').trim();
      const password = String(body.password || '');
      const passwordConfirm = String(body.passwordConfirm || '');
      const avatarDataUrl = String(body.avatarDataUrl || '');

      if (!firstName || !lastName) {
        return res.status(400).json({ error: 'Ad ve soyad alanları zorunludur.' });
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ error: 'Geçerli bir e-posta adresi girin.' });
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) {
        return res.status(400).json({ error: 'Lütfen geçerli bir doğum tarihi seçin.' });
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
        'SELECT email FROM public.profiles WHERE lower(email) = lower($1) LIMIT 1',
        [email]
      );
      if (existing.rows.length > 0) {
        return res.status(409).json({ error: 'Bu e-posta adresi ile daha önce hesap oluşturulmuş. Lütfen giriş yapın.' });
      }

      const internalUsername = generateInternalUsername(email);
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
          user_metadata: {
            first_name: firstName,
            last_name: lastName,
            birth_date: birthDate
          }
        })
      });
      const createdAuth = await createResp.json().catch(() => ({}));
      if (!createResp.ok || !createdAuth?.id) {
        const msg = String(createdAuth?.msg || createdAuth?.message || '');
        if (/already|registered|exists/i.test(msg)) {
          return res.status(409).json({ error: 'Bu e-posta adresi zaten kayıtlı. Lütfen giriş yapın.' });
        }
        return res.status(400).json({ error: msg || 'Hesap oluşturulamadı.' });
      }

      const userId = createdAuth.id;
      const profRes = await db.query(
        `INSERT INTO public.profiles (user_id, first_name, last_name, username, email, birth_date, avatar_url)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING user_id, first_name, last_name, email, birth_date, avatar_url, created_at`,
        [userId, firstName, lastName, internalUsername, email, birthDate, avatarDataUrl]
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

    // 2. Giriş Yap (E-posta + Şifre; eski hesap uyumluluğu için kullanıcı adı araması da korunur)
    if (action === 'login' && req.method === 'POST') {
      const identifier = String(body.email || body.identifier || '').trim().toLowerCase();
      const password = String(body.password || '');

      if (!identifier || !password) {
        return res.status(400).json({ error: 'E-posta adresi ve şifre alanlarını doldurun.' });
      }

      const profLookup = await db.query(
        'SELECT user_id, first_name, last_name, email, birth_date, avatar_url, created_at FROM public.profiles WHERE lower(email) = lower($1) OR lower(username) = lower($1) LIMIT 1',
        [identifier]
      );

      const loginEmail = profLookup.rows[0]?.email || (identifier.includes('@') ? identifier : '');
      if (!loginEmail) {
        return res.status(401).json({ error: 'Bu e-posta adresine ait bir öğrenci hesabı bulunamadı.' });
      }

      const loginRes = await signInWithSupabasePassword(loginEmail, password);
      if (!loginRes.ok || !loginRes.data?.user?.id) {
        return res.status(401).json({ error: 'E-posta adresi veya şifre hatalı.' });
      }

      const authUser = loginRes.data.user;
      let profileRow = profLookup.rows[0];
      if (!profileRow) {
        const meta = authUser.user_metadata || {};
        const ins = await db.query(
          `INSERT INTO public.profiles (user_id, first_name, last_name, username, email, birth_date, avatar_url)
           VALUES ($1, $2, $3, $4, $5, $6, '')
           ON CONFLICT (user_id) DO UPDATE SET updated_at = now()
           RETURNING user_id, first_name, last_name, email, birth_date, avatar_url, created_at`,
          [
            authUser.id,
            meta.first_name || 'Öğrenci',
            meta.last_name || '',
            generateInternalUsername(authUser.email),
            authUser.email,
            meta.birth_date || ''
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
        'SELECT user_id, first_name, last_name, email, birth_date, avatar_url, created_at FROM public.profiles WHERE user_id = $1 LIMIT 1',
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

      const firstName = String(body.firstName || '').trim();
      const lastName = String(body.lastName || '').trim();
      const birthDate = body.birthDate !== undefined ? String(body.birthDate || '').trim() : undefined;
      if (!firstName || !lastName) {
        return res.status(400).json({ error: 'Ad ve soyad boş bırakılamaz.' });
      }
      if (birthDate !== undefined && birthDate !== '' && !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) {
        return res.status(400).json({ error: 'Geçerli bir doğum tarihi girin.' });
      }
      const hasAvatar = body.avatarDataUrl !== undefined;
      if (hasAvatar && String(body.avatarDataUrl || '').length > 600000) {
        return res.status(400).json({ error: 'Profil fotoğrafı çok büyük.' });
      }

      const currentRes = await db.query('SELECT birth_date, avatar_url FROM public.profiles WHERE user_id = $1', [authUser.id]);
      const nextBirth = birthDate !== undefined ? birthDate : (currentRes.rows[0]?.birth_date || '');
      const nextAvatar = hasAvatar ? String(body.avatarDataUrl || '') : (currentRes.rows[0]?.avatar_url || '');

      const upd = await db.query(
        `UPDATE public.profiles
         SET first_name = $2, last_name = $3, birth_date = $4, avatar_url = $5, updated_at = now()
         WHERE user_id = $1
         RETURNING user_id, first_name, last_name, email, birth_date, avatar_url, created_at`,
        [authUser.id, firstName, lastName, nextBirth, nextAvatar]
      );

      return res.status(200).json({ user: mapPublicUser(upd.rows[0]) });
    }

    // 6. Şifre Değiştir
    if (action === 'password' && req.method === 'POST') {
      const authUser = await verifyBearerUser(req);
      if (!authUser) return res.status(401).json({ error: 'Oturumunuz sona erdi.' });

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

    // 7. Uygulama İçi Doğum Tarihi + Ad Soyad Doğrulaması ile Şifre Sıfırlama (E-posta beklemeden)
    if (action === 'verify_reset' && req.method === 'POST') {
      const email = String(body.email || '').trim().toLowerCase();
      const firstName = normTr(body.firstName);
      const lastName = normTr(body.lastName);
      const birthDate = String(body.birthDate || '').trim();
      const newPassword = String(body.newPassword || '');
      const newPasswordConfirm = String(body.newPasswordConfirm || '');

      if (!email || !firstName || !lastName || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) {
        return res.status(400).json({ error: 'E-posta, ad, soyad ve doğum tarihi alanlarının tümünü doldurun.' });
      }
      if (newPassword.length < 6) {
        return res.status(400).json({ error: 'Yeni şifre en az 6 karakter olmalıdır.' });
      }
      if (newPassword !== newPasswordConfirm) {
        return res.status(400).json({ error: 'Yeni şifre ve şifre tekrarı eşleşmiyor.' });
      }

      const profRes = await db.query(
        'SELECT user_id, first_name, last_name, birth_date, reset_attempts, reset_locked_until FROM public.profiles WHERE lower(email) = lower($1) LIMIT 1',
        [email]
      );
      if (profRes.rows.length === 0) {
        return res.status(404).json({ error: 'Bu e-posta adresine kayıtlı bir öğrenci hesabı bulunamadı.' });
      }

      const row = profRes.rows[0];
      if (row.reset_locked_until && new Date(row.reset_locked_until) > new Date()) {
        return res.status(429).json({ error: 'Çok fazla hatalı doğrulama denemesi yapıldı. Lütfen 15 dakika sonra tekrar deneyin.' });
      }
      if (!row.birth_date) {
        return res.status(400).json({ error: 'Bu hesapta doğum tarihi kayıtlı değil; lütfen e-posta sıfırlama seçeneğini kullanın.' });
      }

      const isMatch =
        normTr(row.first_name) === firstName &&
        normTr(row.last_name) === lastName &&
        row.birth_date === birthDate;

      if (!isMatch) {
        const nextAttempts = Number(row.reset_attempts || 0) + 1;
        const lockUntil = nextAttempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000).toISOString() : null;
        await db.query(
          'UPDATE public.profiles SET reset_attempts = $2, reset_locked_until = $3 WHERE user_id = $1',
          [row.user_id, nextAttempts, lockUntil]
        );
        return res.status(401).json({ error: 'Girdiğiniz ad, soyad veya doğum tarihi hesap bilgileriyle eşleşmedi.' });
      }

      const updResp = await fetch(`${url}/auth/v1/admin/users/${row.user_id}`, {
        method: 'PUT',
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ password: newPassword })
      });
      if (!updResp.ok) {
        return res.status(500).json({ error: 'Şifre güncellenemedi. Lütfen tekrar deneyin.' });
      }

      await db.query(
        'UPDATE public.profiles SET reset_attempts = 0, reset_locked_until = NULL, updated_at = now() WHERE user_id = $1',
        [row.user_id]
      );

      return res.status(200).json({
        ok: true,
        message: 'Kimlik doğrulandı ve şifreniz yenilendi. Şimdi yeni şifrenizle giriş yapabilirsiniz.'
      });
    }

    // 8. İsteğe bağlı E-posta ile Sıfırlama Bağlantısı
    if (action === 'forgot' && req.method === 'POST') {
      const email = String(body.email || body.identifier || '').trim().toLowerCase();
      const redirectTo = String(body.redirectTo || 'https://antigravity-turkce-ogreniyorum.vercel.app/').trim();
      if (!email || !email.includes('@')) {
        return res.status(400).json({ error: 'Geçerli bir e-posta adresi girin.' });
      }

      const profLookup = await db.query(
        'SELECT email FROM public.profiles WHERE lower(email) = lower($1) LIMIT 1',
        [email]
      );
      if (profLookup.rows.length === 0) {
        return res.status(404).json({ error: 'Bu e-posta adresine kayıtlı bir öğrenci hesabı bulunamadı.' });
      }

      const recResp = await fetch(`${url}/auth/v1/recover?redirect_to=${encodeURIComponent(redirectTo)}`, {
        method: 'POST',
        headers: {
          apikey: anonKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email: profLookup.rows[0].email })
      });
      if (!recResp.ok) {
        return res.status(400).json({
          error: 'Otomatik e-posta şu an gönderilemedi (Supabase e-posta kotası veya ayar sınırı). Yukarıdaki "Doğum Tarihi ile Anında Sıfırla" yöntemini kullanabilirsiniz.'
        });
      }

      return res.status(200).json({
        ok: true,
        message: 'Şifre sıfırlama bağlantısı e-posta adresinize gönderildi. Gelmezse spam klasörünü kontrol edin veya doğum tarihiyle anında sıfırlayın.'
      });
    }

    // 9. E-posta Bağlantısından Gelen Yeni Şifreyi Kaydet
    if (action === 'reset_confirm' && req.method === 'POST') {
      const authUser = await verifyBearerUser(req);
      if (!authUser?.id) {
        return res.status(401).json({ error: 'Sıfırlama bağlantısının süresi dolmuş veya geçersiz. Doğum tarihi ile anında sıfırlamayı kullanabilirsiniz.' });
      }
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
