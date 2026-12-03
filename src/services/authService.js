import {
  readAccounts,
  writeAccounts,
  readSession,
  writeSession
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

export function getSupabaseConfig() {
  try {
    const metaEnv = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};
    const winCfg = typeof window !== 'undefined' && window.__SUPABASE_CONFIG__ ? window.__SUPABASE_CONFIG__ : {};
    const url = winCfg.url || metaEnv.VITE_SUPABASE_URL || '';
    const anonKey = winCfg.anonKey || metaEnv.VITE_SUPABASE_ANON_KEY || '';
    if (url && anonKey) return { url: url.replace(/\/$/, ''), anonKey };
  } catch {
    // ignore
  }
  return null;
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
          resolve(canvas.toDataURL('image/webp', 0.86));
        } catch {
          resolve(canvas.toDataURL('image/png'));
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export function getCurrentUser() {
  const session = readSession();
  if (!session?.userId) return null;
  const accounts = readAccounts();
  const acc = accounts.find((a) => a.id === session.userId);
  if (!acc) return null;
  return sanitizePublicUser(acc);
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
    authProvider: acc.authProvider || 'local-pbkdf2'
  };
}

export async function registerStudent({
  firstName,
  lastName,
  username,
  email,
  password,
  passwordConfirm,
  avatarDataUrl = ''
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

  const accounts = readAccounts();
  const uLow = uName.toLowerCase();
  if (accounts.some((a) => a.username.toLowerCase() === uLow)) {
    throw new Error('Bu kullanıcı adı başka bir öğrenci tarafından kullanılıyor.');
  }
  if (accounts.some((a) => a.email.toLowerCase() === mail)) {
    throw new Error('Bu e-posta adresi ile daha önce hesap oluşturulmuş.');
  }

  const sb = getSupabaseConfig();
  let remoteUserId = null;
  if (sb) {
    try {
      const resp = await fetch(`${sb.url}/auth/v1/signup`, {
        method: 'POST',
        headers: {
          apikey: sb.anonKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: mail,
          password,
          data: { first_name: fName, last_name: lName, username: uName }
        })
      });
      if (resp.ok) {
        const data = await resp.json();
        remoteUserId = data?.user?.id || null;
      }
    } catch {
      // Ağ yoksa yerel güvenli kimlik doğrulama devam eder
    }
  }

  const creds = await hashPassword(password);
  const newId = remoteUserId || (crypto.randomUUID ? crypto.randomUUID() : `stu-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
  const newAccount = {
    id: newId,
    firstName: fName,
    lastName: lName,
    username: uName,
    email: mail,
    avatarDataUrl,
    passwordHash: creds.hash,
    passwordSalt: creds.salt,
    iterations: creds.iterations,
    authProvider: remoteUserId ? 'supabase+local' : 'local-pbkdf2',
    createdAt: new Date().toISOString()
  };

  accounts.push(newAccount);
  writeAccounts(accounts);
  writeSession({ userId: newAccount.id, signedInAt: new Date().toISOString() });
  return sanitizePublicUser(newAccount);
}

export async function loginStudent({ identifier, password }) {
  const idRaw = String(identifier || '').trim().toLowerCase();
  if (!idRaw || !password) {
    throw new Error('Kullanıcı adı/e-posta ve şifre alanlarını doldurun.');
  }

  const accounts = readAccounts();
  const matched = accounts.find(
    (a) => a.username.toLowerCase() === idRaw || a.email.toLowerCase() === idRaw
  );
  if (!matched) {
    throw new Error('Girdiğiniz bilgilerle eşleşen bir öğrenci hesabı bulunamadı.');
  }
  const ok = await verifyPassword(password, matched);
  if (!ok) {
    throw new Error('Şifre hatalı. Lütfen tekrar deneyin.');
  }

  writeSession({ userId: matched.id, signedInAt: new Date().toISOString() });
  return sanitizePublicUser(matched);
}

export function logoutStudent() {
  writeSession(null);
}

export async function updateStudentProfile(userId, { firstName, lastName, avatarDataUrl }) {
  const accounts = readAccounts();
  const idx = accounts.findIndex((a) => a.id === userId);
  if (idx === -1) throw new Error('Aktif öğrenci hesabı bulunamadı.');

  const fName = String(firstName || '').trim();
  const lName = String(lastName || '').trim();
  if (!fName || !lName) throw new Error('Ad ve soyad boş bırakılamaz.');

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
  const accounts = readAccounts();
  const idx = accounts.findIndex((a) => a.id === userId);
  if (idx === -1) throw new Error('Aktif öğrenci hesabı bulunamadı.');

  const ok = await verifyPassword(currentPassword, accounts[idx]);
  if (!ok) throw new Error('Mevcut şifreniz doğrulanamadı.');
  if (!newPassword || newPassword.length < 6) {
    throw new Error('Yeni şifre en az 6 karakter olmalıdır.');
  }
  if (newPassword !== newPasswordConfirm) {
    throw new Error('Yeni şifre ve şifre tekrarı eşleşmiyor.');
  }

  const creds = await hashPassword(newPassword);
  accounts[idx].passwordHash = creds.hash;
  accounts[idx].passwordSalt = creds.salt;
  accounts[idx].iterations = creds.iterations;
  writeAccounts(accounts);
}
