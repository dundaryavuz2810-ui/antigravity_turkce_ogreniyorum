import {
  getApiBaseUrl,
  readAccounts,
  writeAccounts,
  readSession,
  writeSession,
  loadUserProgress,
  pushProgressToCloud,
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
        const size = 160;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const minSide = Math.min(img.width, img.height);
        const sx = Math.max(0, (img.width - minSide) / 2);
        const sy = Math.max(0, (img.height - minSide) / 2);
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        try {
          resolve(canvas.toDataURL('image/webp', 0.82));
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
    email: acc.email,
    birthDate: acc.birthDate || '',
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

function saveUserProgressLocalOnly(userId, progress) {
  try {
    localStorage.setItem(`turkce_ogreniyorum_user_${userId}_v2`, JSON.stringify(progress));
  } catch {
    // ignore
  }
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
    const localExisting = loadUserProgress(data.user.id, 'B1');
    const mergedProgress = mergeCloudProgress(data.progress, 'B1', localExisting);
    saveUserProgressLocalOnly(data.user.id, mergedProgress);
    pushProgressToCloud(mergedProgress);
    return { user: data.user, progress: mergedProgress };
  } catch {
    return null;
  }
}

export async function registerStudent({
  firstName,
  lastName,
  email,
  birthDate,
  password,
  passwordConfirm,
  avatarDataUrl = '',
  initialProgress = null
}) {
  const fName = String(firstName || '').trim();
  const lName = String(lastName || '').trim();
  const mail = String(email || '').trim().toLowerCase();
  const bDate = String(birthDate || '').trim();

  if (!fName || !lName) throw new Error('Ad ve soyad alanları zorunludur.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) {
    throw new Error('Geçerli bir e-posta adresi girin.');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(bDate)) {
    throw new Error('Şifre kurtarma güvenliği için geçerli bir doğum tarihi seçin.');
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
        email: mail,
        birthDate: bDate,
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
    throw new Error('Bulut sunucusuna ulaşılamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.');
  }
}

export async function loginStudent({ email, password }) {
  const mailRaw = String(email || '').trim().toLowerCase();
  if (!mailRaw || !password) {
    throw new Error('E-posta adresi ve şifre alanlarını doldurun.');
  }

  const base = getApiBaseUrl();
  let cloudResult = null;
  let cloudError = null;
  let networkFailed = false;

  try {
    const resp = await fetch(`${base}/api/auth?action=login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: mailRaw, password })
    });
    const data = await resp.json().catch(() => ({}));
    if (resp.ok && data?.user?.id) {
      cloudResult = data;
    } else if (resp.status >= 500) {
      networkFailed = true;
    } else {
      cloudError = data.error || 'E-posta adresi veya şifre hatalı.';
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

  // Eski yerel PBKDF2 hesabı varsa buluta taşı
  const accounts = readAccounts();
  const localMatched = accounts.find(
    (a) => a.email.toLowerCase() === mailRaw || (a.username && a.username.toLowerCase() === mailRaw)
  );
  if (localMatched) {
    const ok = await verifyPassword(password, localMatched);
    if (ok) {
      if (!networkFailed) {
        try {
          const oldProgress = loadUserProgress(localMatched.id, 'B1');
          return await registerStudent({
            firstName: localMatched.firstName,
            lastName: localMatched.lastName,
            email: localMatched.email,
            birthDate: localMatched.birthDate || '2000-01-01',
            password,
            passwordConfirm: password,
            avatarDataUrl: localMatched.avatarDataUrl || '',
            initialProgress: oldProgress
          });
        } catch {
          // ignore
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
  throw new Error(cloudError || 'Bu e-posta adresine ait bir öğrenci hesabı bulunamadı.');
}

export function logoutStudent() {
  writeSession(null);
}

export async function updateStudentProfile(userId, { firstName, lastName, birthDate, avatarDataUrl }) {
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
      body: JSON.stringify({ firstName: fName, lastName: lName, birthDate, avatarDataUrl })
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
    birthDate: birthDate !== undefined ? birthDate : accounts[idx].birthDate,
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

export async function verifyBirthDateAndResetPassword({
  email,
  firstName,
  lastName,
  birthDate,
  newPassword,
  newPasswordConfirm
}) {
  const resp = await fetch(`${getApiBaseUrl()}/api/auth?action=verify_reset`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: String(email || '').trim().toLowerCase(),
      firstName: String(firstName || '').trim(),
      lastName: String(lastName || '').trim(),
      birthDate: String(birthDate || '').trim(),
      newPassword,
      newPasswordConfirm
    })
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new Error(data.error || 'Kimlik doğrulanamadı veya şifre yenilenemedi.');
  }
  return data.message || 'Şifreniz başarıyla yenilendi.';
}

export async function requestPasswordReset({ email }) {
  const mail = String(email || '').trim().toLowerCase();
  if (!mail || !mail.includes('@')) {
    throw new Error('Geçerli bir e-posta adresi girin.');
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
    body: JSON.stringify({ email: mail, redirectTo })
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
