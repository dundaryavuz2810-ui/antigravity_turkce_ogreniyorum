import { DAILY_BUCKETS } from '../data/categories.js';

export const LEGACY_STORE_KEY = 'turkce_ogreniyorum_html_v1';
export const ACCOUNTS_KEY = 'turkce_ogreniyorum_auth_accounts_v2';
export const SESSION_KEY = 'turkce_ogreniyorum_session_v2';
const PENDING_SYNC_KEY = 'turkce_ogreniyorum_pending_sync_v2';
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

export function getLastNDays(n = 7) {
  const days = [];
  const now = new Date();
  for (let offset = n - 1; offset >= 0; offset--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
    const key = getLocalDateKey(d);
    const label = d.toLocaleDateString('tr-TR', { weekday: 'short' });
    days.push({
      key,
      label,
      shortDate: d.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit' }),
      fullDate: d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })
    });
  }
  return days;
}

export function getLast7Days() {
  return getLastNDays(7);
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
    questionHistory: {},
    vocabStatus: {},
    listeningCompleted: [],
    readingCompleted: [],
    speakingCompleted: [],
    speakingSessions: [],
    writingSubmissions: [],
    exams: [],
    updatedAt: new Date().toISOString()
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
  if (!progress.questionHistory || typeof progress.questionHistory !== 'object') {
    progress.questionHistory = {};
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

function getExamUniqueKey(ex) {
  if (ex?.id) return String(ex.id);
  return `${ex?.createdAt || ex?.date || ''}_${ex?.mode || ''}_${ex?.level || ''}_${ex?.correctCount ?? ex?.correct ?? 0}_${ex?.totalQuestions ?? ex?.total ?? 0}`;
}

export function mergeProgressRecords(localRaw, cloudRaw, preferredLevel = 'B1') {
  const a = normalizeDailyRollover({ ...createDefaultProgress(preferredLevel), ...(localRaw || {}) });
  const b = normalizeDailyRollover({ ...createDefaultProgress(preferredLevel), ...(cloudRaw || {}) });

  const unionSet = (x, y) => Array.from(new Set([...(Array.isArray(x) ? x : []), ...(Array.isArray(y) ? y : [])]));

  // Sınavları benzersiz ID ile birleştir (tekrar veya kayıp olmadan)
  const examMap = new Map();
  for (const ex of [...(a.exams || []), ...(b.exams || [])]) {
    if (!ex || typeof ex !== 'object') continue;
    const key = getExamUniqueKey(ex);
    if (!examMap.has(key)) examMap.set(key, ex);
  }
  const exams = Array.from(examMap.values()).sort((x, y) =>
    String(x.createdAt || x.date || '').localeCompare(String(y.createdAt || y.date || ''))
  );

  // Soru bazlı geçmişi birleştir
  const questionHistory = { ...(a.questionHistory || {}) };
  for (const [qId, qRec] of Object.entries(b.questionHistory || {})) {
    const prev = questionHistory[qId];
    if (!prev) {
      questionHistory[qId] = qRec;
    } else {
      const pickB = String(qRec.lastAt || '') >= String(prev.lastAt || '');
      questionHistory[qId] = {
        ...prev,
        ...qRec,
        attempts: Math.max(Number(prev.attempts || 0), Number(qRec.attempts || 0)),
        correctCount: Math.max(Number(prev.correctCount || 0), Number(qRec.correctCount || 0)),
        wrongCount: Math.max(Number(prev.wrongCount || 0), Number(qRec.wrongCount || 0)),
        blankCount: Math.max(Number(prev.blankCount || 0), Number(qRec.blankCount || 0)),
        lastStatus: pickB ? qRec.lastStatus : prev.lastStatus,
        lastUserAnswer: pickB ? qRec.lastUserAnswer : prev.lastUserAnswer,
        lastAt: pickB ? qRec.lastAt : prev.lastAt
      };
    }
  }

  // Konuşma ve yazma oturumlarını tekilleştirerek birleştir
  const spkMap = new Map();
  for (const s of [...(a.speakingSessions || []), ...(b.speakingSessions || [])]) {
    const k = s?.id || `${s?.date}_${s?.mode}_${s?.title}_${s?.wordCount}`;
    if (!spkMap.has(k)) spkMap.set(k, s);
  }
  const wrtMap = new Map();
  for (const w of [...(a.writingSubmissions || []), ...(b.writingSubmissions || [])]) {
    const k = w?.id || `${w?.date}_${w?.taskId}_${w?.wordCount}`;
    if (!wrtMap.has(k)) wrtMap.set(k, w);
  }

  // Günlük ve haftalık çalışma dakikaları (cihazlar arası toplam düşmesin)
  const weeklyMinutes = { ...(a.weeklyMinutes || {}) };
  for (const [day, mins] of Object.entries(b.weeklyMinutes || {})) {
    weeklyMinutes[day] = Math.max(Number(weeklyMinutes[day] || 0), Number(mins || 0));
  }

  const today = getLocalDateKey();
  const dailyBuckets = createEmptyDailyBuckets();
  for (const bk of DAILY_BUCKETS) {
    dailyBuckets[bk.id] = Math.max(Number(a.dailyBuckets?.[bk.id] || 0), Number(b.dailyBuckets?.[bk.id] || 0));
  }

  const answeredIds = unionSet(a.answeredIds, b.answeredIds);
  const wrongIdsSet = new Set(unionSet(a.wrongQuestionIds, b.wrongQuestionIds));
  for (const [qId, rec] of Object.entries(questionHistory)) {
    if (rec.lastStatus === 'wrong') wrongIdsSet.add(qId);
    else if (rec.lastStatus === 'correct') wrongIdsSet.delete(qId);
  }

  const dailyToday = Math.max(Number(a.dailyMinutesToday || 0), Number(b.dailyMinutesToday || 0), Number(weeklyMinutes[today] || 0));
  weeklyMinutes[today] = dailyToday;

  const totalMinutes = Math.max(
    Number(a.totalMinutes || 0),
    Number(b.totalMinutes || 0),
    Object.values(weeklyMinutes).reduce((s, v) => s + Number(v || 0), 0)
  );

  const bIsNewer = String(b.updatedAt || '') > String(a.updatedAt || '');

  return normalizeDailyRollover({
    currentLevel: (bIsNewer ? b.currentLevel : a.currentLevel) || preferredLevel,
    dailyMinutesToday: dailyToday,
    dailySecondsBuffer: Math.max(Number(a.dailySecondsBuffer || 0), Number(b.dailySecondsBuffer || 0)),
    lastActiveDate: today,
    dailyGoalNotifiedDate: a.dailyGoalNotifiedDate || b.dailyGoalNotifiedDate || '',
    dailyBuckets,
    weeklyMinutes,
    totalMinutes,
    totalAnswered: Math.max(Number(a.totalAnswered || 0), Number(b.totalAnswered || 0), answeredIds.length),
    answeredIds,
    wrongQuestionIds: Array.from(wrongIdsSet),
    questionHistory,
    vocabStatus: { ...(a.vocabStatus || {}), ...(b.vocabStatus || {}) },
    listeningCompleted: unionSet(a.listeningCompleted, b.listeningCompleted),
    readingCompleted: unionSet(a.readingCompleted, b.readingCompleted),
    speakingCompleted: unionSet(a.speakingCompleted, b.speakingCompleted),
    speakingSessions: Array.from(spkMap.values()),
    writingSubmissions: Array.from(wrtMap.values()),
    exams,
    updatedAt: new Date().toISOString()
  });
}

export function mergeCloudProgress(cloudRaw, preferredLevel = 'B1', localRaw = null) {
  if (!cloudRaw || typeof cloudRaw !== 'object' || Object.keys(cloudRaw).length === 0) {
    return localRaw ? normalizeDailyRollover({ ...createDefaultProgress(preferredLevel), ...localRaw }) : createDefaultProgress(preferredLevel);
  }
  if (localRaw && typeof localRaw === 'object') {
    return mergeProgressRecords(localRaw, cloudRaw, preferredLevel);
  }
  return normalizeDailyRollover({ ...createDefaultProgress(preferredLevel), ...cloudRaw });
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

function setPendingSync(userId, flag) {
  try {
    if (flag) localStorage.setItem(`${PENDING_SYNC_KEY}_${userId}`, '1');
    else localStorage.removeItem(`${PENDING_SYNC_KEY}_${userId}`);
  } catch { /* ignore */ }
}

export function hasPendingCloudSync(userId) {
  try {
    return localStorage.getItem(`${PENDING_SYNC_KEY}_${userId}`) === '1';
  } catch {
    return false;
  }
}

export async function pushProgressToCloud(progress) {
  const session = readSession();
  if (!session?.accessToken || !progress) return false;
  try {
    progress.updatedAt = new Date().toISOString();
    const resp = await fetch(`${getApiBaseUrl()}/api/progress`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.accessToken}`
      },
      body: JSON.stringify({ progress })
    });
    if (resp.ok) {
      const data = await resp.json().catch(() => null);
      if (data?.progress && session.userId) {
        const merged = mergeProgressRecords(progress, data.progress);
        Object.assign(progress, merged);
        localStorage.setItem(getUserProgressKey(session.userId), JSON.stringify(progress));
      }
      if (session.userId) setPendingSync(session.userId, false);
      return true;
    }
    if (session.userId) setPendingSync(session.userId, true);
    return false;
  } catch {
    if (session.userId) setPendingSync(session.userId, true);
    return false;
  }
}

export function saveUserProgress(userId, progress) {
  if (!userId || !progress) return;
  progress.updatedAt = new Date().toISOString();
  try {
    localStorage.setItem(getUserProgressKey(userId), JSON.stringify(progress));
  } catch (err) {
    console.warn('Yerel ilerleme kaydedilemedi:', err?.message || err);
  }

  const session = readSession();
  if (session?.accessToken) {
    setPendingSync(userId, true);
    if (cloudSyncTimer) clearTimeout(cloudSyncTimer);
    cloudSyncTimer = window.setTimeout(() => {
      pushProgressToCloud(progress);
    }, 1000);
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
    const existingIds = new Set((targetProgress.exams || []).map((e) => getExamUniqueKey(e)));
    for (const ex of legacyRaw.exams) {
      const k = getExamUniqueKey(ex);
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
  return mergeProgressRecords(currentProgress, parsed.progress);
}
