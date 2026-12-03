import {
  getApiBaseUrl,
  readAccounts,
  writeAccounts,
  readSession,
  writeSession,
  loadUserProgress,
  saveUserProgress,
  mergeCloudProgress,
  createDefaultProgress
} from './storageService.js';

const PBKDF2_ITERATIONS = 120000;
const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB

function bytesToBase64(bytes) {
  let binary = '';
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i++) binary += String.fromCharCode(arr[i]);
  return btoa(binary);
}

function base64ToBytes(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function hashPassword(password, saltBytes = null) {
  const salt = saltBytes || crypto.getRandomValues(new Uint8Array(16));
  const enc = new TextEncoder().encode(password);
  const keyMaterial = await crypto.subtle.importKey('raw', enc, 'PBKDF2', false, ['deriveBits']);
  const derivedBits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return {
    hash: bytesToBase64(new Uint8Array(derivedBits)),
    salt: bytesToBase64(salt),
    iterations: PBKDF2_ITERATIONS
  };
}

async function verifyPassword(password, record) {
  if (!record?.passwordHash || !record?.passwordSalt) return false;
  const saltBytes = base64ToBytes(record.passwordSalt);
  const attempt = await hashPassword(password, saltBytes);
  if (attempt.hash.length !== record.passwordHash.length) return false;
  let diff = 0;
  for (let i = 0; i < attempt.hash.length; i++) {
    diff |= attempt.hash.charCodeAt(i) ^ record.passwordHash.charCodeAt(i);
  }
  return diff === 0;
}

export async function processAvatarFile(file) {
  if (!file) return '';
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error('Yalnızca PNG, JPG/JPEG veya WebP formatında profil fotoğrafı yüklenebilir.');
  }
  if (file.size > MAX_AVATAR_BYTES) {
    throw new Error('Profil fotoğrafı en fazla 2 MB boyutunda olmalıdır.');
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Fotoğraf dosyası okunamadı.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Geçerli bir görsel dosyası seçin.'));
      img.onload = () => {
        const size = 192;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const minSide = Math.min(img.width, img.height);
        const sx = Math.max(0, (img.width - minSide) / 2);
        const sy = Math.max(0, (img.height - minSide) / 2);
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        try {
          resolve(canvas.toDataURL('image/webp', 0.84));
        } catch {
          resolve(canvas.toDataURL('image/png'));
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

function sanitizePublicUser(acc) {
  return {
    id: acc.id,
    firstName: acc.firstName,
    lastName: acc.lastName,
    username: acc.username,
    email: acc.email,
    avatarDataUrl: acc.avatarDataUrl || '',
    createdAt: acc.createdAt,
    authProvider: acc.authProvider || 'supabase-cloud'
  };
}

export function getCurrentUser() {
  const session = readSession();
  if (!session?.userId) return null;
  if (session.userSnapshot) return session.userSnapshot;
  const accounts = readAccounts();
  const acc = accounts.find((a) => a.id === session.userId);
  return acc ? sanitizePublicUser(acc) : null;
}

export async function syncSessionFromCloud() {
  const session = readSession();
  if (!session?.accessToken) return null;
  const base = getApiBaseUrl();

  const tryFetchMe = async (token) => {
    return fetch(`${base}/api/auth?action=me`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  };

  try {
    let resp = await tryFetchMe(session.accessToken);
    if (resp.status === 401 && session.refreshToken) {
      const refResp = await fetch(`${base}/api/auth?action=refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: session.refreshToken })
      });
      if (refResp.ok) {
        const refData = await refResp.json();
        session.accessToken = refData.accessToken;
        session.refreshToken = refData.refreshToken;
        writeSession(session);
        resp = await tryFetchMe(session.accessToken);
      }
    }
    if (!resp.ok) return null;
    const data = await resp.json();
    if (!data?.user?.id) return null;

    session.userSnapshot = data.user;
    writeSession(session);
    const mergedProgress = mergeCloudProgress(data.progress);
    saveUserProgressLocalOnly(data.user.id, mergedProgress);
    return { user: data.user, progress: mergedProgress };
  } catch {
    return null;
  }
}

function saveUserProgressLocalOnly(userId, progress) {
  try {
    localStorage.setItem(`turkce_ogreniyorum_user_${userId}_v2`, JSON.stringify(progress));
  } catch {
    // ignore
  }
}

export async function registerStudent({
  firstName,
  lastName,
  username,
  email,
  password,
  passwordConfirm,
  avatarDataUrl = '',
  initialProgress = null
}) {
  const fName = String(firstName || '').trim();
  const lName = String(lastName || '').trim();
  const uName = String(username || '').trim();
  const mail = String(email || '').trim().toLowerCase();

  if (!fName || !lName) throw new Error('Ad ve soyad alanları zorunludur.');
  if (!/^[a-zA-Z0-9_.-]{3,32}$/.test(uName)) {
    throw new Error('Kullanıcı adı 3-32 karakter olmalı ve yalnızca harf, rakam veya . _ - içermelidir.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) {
    throw new Error('Geçerli bir e-posta adresi girin.');
  }
  if (!password || password.length < 6) {
    throw new Error('Şifre en az 6 karakter olmalıdır.');
  }
  if (password !== passwordConfirm) {
    throw new Error('Şifre ve şifre tekrarı birbiriyle eşleşmiyor.');
  }

  const starterProgress = initialProgress || createDefaultProgress('B1');

  try {
    const resp = await fetch(`${getApiBaseUrl()}/api/auth?action=register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        firstName: fName,
        lastName: lName,
        username: uName,
        email: mail,
        password,
        passwordConfirm,
        avatarDataUrl,
        initialProgress: starterProgress
      })
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      if (resp.status >= 400 && resp.status < 500) {
        throw new Error(data.error || 'Kayıt tamamlanamadı.');
      }
      throw new Error('SERVER_UNAVAILABLE');
    }

    writeSession({
      userId: data.user.id,
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      userSnapshot: data.user,
      signedInAt: new Date().toISOString()
    });
    saveUserProgressLocalOnly(data.user.id, mergeCloudProgress(data.progress || starterProgress));
    return data.user;
  } catch (err) {
    if (err.message !== 'SERVER_UNAVAILABLE' && err.name !== 'TypeError') {
      throw err;
    }
    throw new Error('Bulut veritabanına şu anda ulaşılamıyor. İnternet bağlantınızı kontrol edip tekrar deneyin.');
  }
}

export async function loginStudent({ identifier, password }) {
  const idRaw = String(identifier || '').trim().toLowerCase();
  if (!idRaw || !password) {
    throw new Error('Kullanıcı adı/e-posta ve şifre alanlarını doldurun.');
  }

  const base = getApiBaseUrl();
  let cloudResult = null;
  let cloudError = null;
  let networkFailed = false;

  try {
    const resp = await fetch(`${base}/api/auth?action=login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: idRaw, password })
    });
    const data = await resp.json().catch(() => ({}));
    if (resp.ok && data?.user?.id) {
      cloudResult = data;
    } else if (resp.status >= 500) {
      networkFailed = true;
    } else {
      cloudError = data.error || 'Kullanıcı adı/e-posta veya şifre hatalı.';
    }
  } catch {
    networkFailed = true;
  }

  if (cloudResult) {
    writeSession({
      userId: cloudResult.user.id,
      accessToken: cloudResult.accessToken,
      refreshToken: cloudResult.refreshToken,
      userSnapshot: cloudResult.user,
      signedInAt: new Date().toISOString()
    });
    saveUserProgressLocalOnly(cloudResult.user.id, mergeCloudProgress(cloudResult.progress));
    return cloudResult.user;
  }

  // Bu PC'de daha önce oluşturulmuş yerel PBKDF2 hesabı varsa otomatik olarak bulut veritabanına taşı
  const accounts = readAccounts();
  const localMatched = accounts.find(
    (a) => a.username.toLowerCase() === idRaw || a.email.toLowerCase() === idRaw
  );
  if (localMatched) {
    const ok = await verifyPassword(password, localMatched);
    if (ok) {
      if (!networkFailed) {
        try {
          const oldProgress = loadUserProgress(localMatched.id, 'B1');
          const migratedUser = await registerStudent({
            firstName: localMatched.firstName,
            lastName: localMatched.lastName,
            username: localMatched.username,
            email: localMatched.email,
            password,
            passwordConfirm: password,
            avatarDataUrl: localMatched.avatarDataUrl || '',
            initialProgress: oldProgress
          });
          return migratedUser;
        } catch {
          // Zaten taşınmışsa veya geçici hata varsa aşağıdan devam
        }
      }
      const pub = sanitizePublicUser(localMatched);
      writeSession({ userId: localMatched.id, userSnapshot: pub, signedInAt: new Date().toISOString() });
      return pub;
    }
  }

  if (networkFailed) {
    throw new Error('İnternet bağlantısı veya sunucu yanıtı alınamadı.');
  }
  throw new Error(cloudError || 'Girdiğiniz bilgilerle eşleşen bir öğrenci hesabı bulunamadı.');
}

export function logoutStudent() {
  writeSession(null);
}

export async function updateStudentProfile(userId, { firstName, lastName, avatarDataUrl }) {
  const fName = String(firstName || '').trim();
  const lName = String(lastName || '').trim();
  if (!fName || !lName) throw new Error('Ad ve soyad boş bırakılamaz.');

  const session = readSession();
  if (session?.accessToken) {
    const resp = await fetch(`${getApiBaseUrl()}/api/auth?action=profile`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.accessToken}`
      },
      body: JSON.stringify({ firstName: fName, lastName: lName, avatarDataUrl })
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      throw new Error(data.error || 'Profil güncellenemedi.');
    }
    session.userSnapshot = data.user;
    writeSession(session);
    return data.user;
  }

  const accounts = readAccounts();
  const idx = accounts.findIndex((a) => a.id === userId);
  if (idx === -1) throw new Error('Aktif öğrenci hesabı bulunamadı.');
  accounts[idx] = {
    ...accounts[idx],
    firstName: fName,
    lastName: lName,
    avatarDataUrl: avatarDataUrl !== undefined ? avatarDataUrl : accounts[idx].avatarDataUrl
  };
  writeAccounts(accounts);
  return sanitizePublicUser(accounts[idx]);
}

export async function changeStudentPassword(userId, { currentPassword, newPassword, newPasswordConfirm }) {
  if (!newPassword || newPassword.length < 6) {
    throw new Error('Yeni şifre en az 6 karakter olmalıdır.');
  }
  if (newPassword !== newPasswordConfirm) {
    throw new Error('Yeni şifre ve şifre tekrarı eşleşmiyor.');
  }

  const session = readSession();
  if (session?.accessToken) {
    const resp = await fetch(`${getApiBaseUrl()}/api/auth?action=password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.accessToken}`
      },
      body: JSON.stringify({ currentPassword, newPassword, newPasswordConfirm })
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      throw new Error(data.error || 'Şifre güncellenemedi.');
    }
    return;
  }

  const accounts = readAccounts();
  const idx = accounts.findIndex((a) => a.id === userId);
  if (idx === -1) throw new Error('Aktif öğrenci hesabı bulunamadı.');

  const ok = await verifyPassword(currentPassword, accounts[idx]);
  if (!ok) throw new Error('Mevcut şifreniz doğrulanamadı.');
  const creds = await hashPassword(newPassword);
  accounts[idx].passwordHash = creds.hash;
  accounts[idx].passwordSalt = creds.salt;
  accounts[idx].iterations = creds.iterations;
  writeAccounts(accounts);
}

export async function requestPasswordReset({ identifier }) {
  const idRaw = String(identifier || '').trim().toLowerCase();
  if (!idRaw) {
    throw new Error('Kullanıcı adınızı veya e-posta adresinizi girin.');
  }
  const isPublicWeb =
    typeof window !== 'undefined' &&
    window.location?.protocol === 'https:' &&
    window.location?.hostname !== 'localhost';
  const redirectTo = isPublicWeb
    ? `${window.location.origin}/`
    : 'https://antigravity-turkce-ogreniyorum.vercel.app/';

  const resp = await fetch(`${getApiBaseUrl()}/api/auth?action=forgot`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier: idRaw, redirectTo })
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new Error(data.error || 'Şifre sıfırlama e-postası gönderilemedi.');
  }
  return data.message || 'Şifre sıfırlama bağlantısı e-posta adresinize gönderildi.';
}

export async function confirmPasswordReset({ recoveryToken, newPassword, newPasswordConfirm }) {
  if (!recoveryToken) {
    throw new Error('Geçersiz veya süresi dolmuş sıfırlama bağlantısı.');
  }
  if (!newPassword || newPassword.length < 6) {
    throw new Error('Yeni şifre en az 6 karakter olmalıdır.');
  }
  if (newPassword !== newPasswordConfirm) {
    throw new Error('Yeni şifre ve şifre tekrarı eşleşmiyor.');
  }

  const resp = await fetch(`${getApiBaseUrl()}/api/auth?action=reset_confirm`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${recoveryToken}`
    },
    body: JSON.stringify({ newPassword, newPasswordConfirm })
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new Error(data.error || 'Şifre sıfırlama tamamlanamadı.');
  }
  return data.message || 'Şifreniz başarıyla güncellendi.';
}
