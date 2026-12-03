import { DAILY_BUCKETS } from '../data/categories.js';

export const LEGACY_STORE_KEY = 'turkce_ogreniyorum_html_v1';
export const ACCOUNTS_KEY = 'turkce_ogreniyorum_auth_accounts_v2';
export const SESSION_KEY = 'turkce_ogreniyorum_session_v2';
const CLOUD_FALLBACK_ORIGIN = 'https://antigravity-turkce-ogreniyorum.vercel.app';

export function getApiBaseUrl() {
  if (typeof window === 'undefined') return '';
  const { protocol, hostname } = window.location;
  if (hostname.endsWith('.vercel.app')) return '';
  if (protocol === 'capacitor:' || protocol === 'file:' || hostname === 'localhost' || hostname === '127.0.0.1') {
    return CLOUD_FALLBACK_ORIGIN;
  }
  return '';
}

export function getUserProgressKey(userId) {
  return `turkce_ogreniyorum_user_${userId}_v2`;
}

export function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getLast7Days() {
  const days = [];
  const now = new Date();
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
    const key = getLocalDateKey(d);
    const label = d.toLocaleDateString('tr-TR', { weekday: 'short' });
    days.push({ key, label, fullDate: d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }) });
  }
  return days;
}

export function createEmptyDailyBuckets() {
  return {
    vocab: 0,
    grammar: 0,
    listening_reading: 0,
    speaking: 0
  };
}

export function createDefaultProgress(preferredLevel = 'B1') {
  const today = getLocalDateKey();
  return {
    currentLevel: preferredLevel,
    dailyMinutesToday: 0,
    dailySecondsBuffer: 0,
    lastActiveDate: today,
    dailyGoalNotifiedDate: '',
    dailyBuckets: createEmptyDailyBuckets(),
    weeklyMinutes: { [today]: 0 },
    totalMinutes: 0,
    totalAnswered: 0,
    answeredIds: [],
    wrongQuestionIds: [],
    vocabStatus: {},
    listeningCompleted: [],
    readingCompleted: [],
    speakingCompleted: [],
    speakingSessions: [],
    writingSubmissions: [],
    exams: []
  };
}

export function normalizeDailyRollover(progress) {
  const today = getLocalDateKey();
  if (!progress.dailyBuckets || typeof progress.dailyBuckets !== 'object') {
    progress.dailyBuckets = createEmptyDailyBuckets();
  }
  for (const b of DAILY_BUCKETS) {
    if (typeof progress.dailyBuckets[b.id] !== 'number' || Number.isNaN(progress.dailyBuckets[b.id])) {
      progress.dailyBuckets[b.id] = 0;
    }
  }
  if (!progress.weeklyMinutes || typeof progress.weeklyMinutes !== 'object') {
    progress.weeklyMinutes = {};
  }
  if (progress.lastActiveDate !== today) {
    progress.dailyMinutesToday = 0;
    progress.dailySecondsBuffer = 0;
    progress.dailyBuckets = createEmptyDailyBuckets();
    progress.lastActiveDate = today;
  }
  if (typeof progress.weeklyMinutes[today] !== 'number') {
    progress.weeklyMinutes[today] = progress.dailyMinutesToday || 0;
  }
  return progress;
}

export function mergeCloudProgress(cloudRaw, preferredLevel = 'B1') {
  const base = createDefaultProgress(preferredLevel);
  if (!cloudRaw || typeof cloudRaw !== 'object' || Object.keys(cloudRaw).length === 0) {
    return base;
  }
  return normalizeDailyRollover({ ...base, ...cloudRaw });
}

export function loadUserProgress(userId, preferredLevel = 'B1') {
  if (!userId) return createDefaultProgress(preferredLevel);
  try {
    const raw = localStorage.getItem(getUserProgressKey(userId));
    if (!raw) return createDefaultProgress(preferredLevel);
    const parsed = JSON.parse(raw);
    return normalizeDailyRollover({ ...createDefaultProgress(preferredLevel), ...parsed });
  } catch {
    return createDefaultProgress(preferredLevel);
  }
}

let cloudSyncTimer = null;

export async function pushProgressToCloud(progress) {
  const session = readSession();
  if (!session?.accessToken || !progress) return false;
  try {
    const resp = await fetch(`${getApiBaseUrl()}/api/progress`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.accessToken}`
      },
      body: JSON.stringify({ progress })
    });
    return resp.ok;
  } catch {
    return false;
  }
}

export function saveUserProgress(userId, progress) {
  if (!userId || !progress) return;
  try {
    localStorage.setItem(getUserProgressKey(userId), JSON.stringify(progress));
  } catch (err) {
    console.warn('Yerel ilerleme kaydedilemedi:', err?.message || err);
  }

  const session = readSession();
  if (session?.accessToken) {
    if (cloudSyncTimer) clearTimeout(cloudSyncTimer);
    cloudSyncTimer = window.setTimeout(() => {
      pushProgressToCloud(progress);
    }, 1200);
  }
}

export function readAccounts() {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function writeAccounts(list) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list));
}

export function readSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function writeSession(session) {
  if (!session) {
    localStorage.removeItem(SESSION_KEY);
    return;
  }
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function inspectLegacyData() {
  try {
    const raw = localStorage.getItem(LEGACY_STORE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const answeredCount = Array.isArray(parsed.answeredIds) ? parsed.answeredIds.length : 0;
    const examCount = Array.isArray(parsed.exams) ? parsed.exams.length : 0;
    const totalMinutes = Number(parsed.totalMinutes || 0);
    if (answeredCount === 0 && examCount === 0 && totalMinutes === 0) return null;
    return {
      userName: parsed.userName || 'Önceki Öğrenci',
      currentLevel: parsed.currentLevel || 'A1',
      totalMinutes,
      answeredCount,
      examCount,
      raw: parsed
    };
  } catch {
    return null;
  }
}

export function importLegacyIntoProgress(targetProgress, legacyRaw) {
  if (!legacyRaw || typeof legacyRaw !== 'object') return targetProgress;
  const answeredSet = new Set([...(targetProgress.answeredIds || []), ...(Array.isArray(legacyRaw.answeredIds) ? legacyRaw.answeredIds : [])]);
  const wrongSet = new Set([...(targetProgress.wrongQuestionIds || []), ...(Array.isArray(legacyRaw.wrongQuestionIds) ? legacyRaw.wrongQuestionIds : [])]);
  const listeningSet = new Set([...(targetProgress.listeningCompleted || []), ...(Array.isArray(legacyRaw.listeningCompleted) ? legacyRaw.listeningCompleted : [])]);
  const speakingSet = new Set([...(targetProgress.speakingCompleted || []), ...(Array.isArray(legacyRaw.speakingCompleted) ? legacyRaw.speakingCompleted : [])]);

  targetProgress.answeredIds = Array.from(answeredSet);
  targetProgress.wrongQuestionIds = Array.from(wrongSet);
  targetProgress.listeningCompleted = Array.from(listeningSet);
  targetProgress.speakingCompleted = Array.from(speakingSet);
  targetProgress.totalAnswered = Math.max(targetProgress.totalAnswered || 0, targetProgress.answeredIds.length);
  targetProgress.totalMinutes = (targetProgress.totalMinutes || 0) + Number(legacyRaw.totalMinutes || 0);
  targetProgress.vocabStatus = { ...(legacyRaw.vocabStatus || {}), ...(targetProgress.vocabStatus || {}) };

  if (Array.isArray(legacyRaw.exams)) {
    const existingIds = new Set((targetProgress.exams || []).map((e) => `${e.date}_${e.mode}_${e.pct}`));
    for (const ex of legacyRaw.exams) {
      const k = `${ex.date}_${ex.mode}_${ex.pct}`;
      if (!existingIds.has(k)) targetProgress.exams.push(ex);
    }
  }
  return targetProgress;
}

export function clearLegacyData() {
  localStorage.removeItem(LEGACY_STORE_KEY);
}

export function exportAccountBackup(userProfile, progress) {
  return JSON.stringify(
    {
      schemaVersion: 2,
      exportedAt: new Date().toISOString(),
      accountOwnerId: userProfile.id,
      profile: {
        firstName: userProfile.firstName,
        lastName: userProfile.lastName,
        username: userProfile.username,
        email: userProfile.email
      },
      progress
    },
    null,
    2
  );
}

export function validateAndMergeBackup(rawJson, activeUserId, currentProgress) {
  const parsed = JSON.parse(rawJson);
  if (!parsed || parsed.schemaVersion !== 2 || !parsed.progress) {
    throw new Error('Geçersiz yedek dosyası biçimi.');
  }
  if (parsed.accountOwnerId && parsed.accountOwnerId !== activeUserId) {
    throw new Error('Güvenlik kuralı: Bu yedek başka bir öğrenci hesabına aittir ve bu hesaba aktarılamaz.');
  }
  const merged = {
    ...currentProgress,
    ...parsed.progress
  };
  return normalizeDailyRollover(merged);
}
