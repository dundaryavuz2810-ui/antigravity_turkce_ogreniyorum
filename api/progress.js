import {
  setCors,
  isCloudConfigured,
  getPool,
  ensureSchema,
  parseJsonBody,
  verifyBearerUser
} from './_lib/db.js';

function mergeArrays(a, b) {
  return Array.from(new Set([...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])]));
}

function getExamKey(ex) {
  if (ex?.id) return String(ex.id);
  return `${ex?.createdAt || ex?.date || ''}_${ex?.mode || ''}_${ex?.level || ''}_${ex?.correctCount ?? ex?.correct ?? 0}_${ex?.totalQuestions ?? ex?.total ?? 0}`;
}

function mergeServerProgress(existing, incoming) {
  const a = existing && typeof existing === 'object' ? existing : {};
  const b = incoming && typeof incoming === 'object' ? incoming : {};

  const examMap = new Map();
  for (const ex of [...(Array.isArray(a.exams) ? a.exams : []), ...(Array.isArray(b.exams) ? b.exams : [])]) {
    if (!ex || typeof ex !== 'object') continue;
    const k = getExamKey(ex);
    if (!examMap.has(k)) examMap.set(k, ex);
  }

  const questionHistory = { ...(a.questionHistory || {}) };
  for (const [qId, rec] of Object.entries(b.questionHistory || {})) {
    const prev = questionHistory[qId];
    if (!prev) {
      questionHistory[qId] = rec;
    } else {
      const pickB = String(rec.lastAt || '') >= String(prev.lastAt || '');
      questionHistory[qId] = {
        ...prev,
        ...rec,
        attempts: Math.max(Number(prev.attempts || 0), Number(rec.attempts || 0)),
        correctCount: Math.max(Number(prev.correctCount || 0), Number(rec.correctCount || 0)),
        wrongCount: Math.max(Number(prev.wrongCount || 0), Number(rec.wrongCount || 0)),
        blankCount: Math.max(Number(prev.blankCount || 0), Number(rec.blankCount || 0)),
        lastStatus: pickB ? rec.lastStatus : prev.lastStatus,
        lastUserAnswer: pickB ? rec.lastUserAnswer : prev.lastUserAnswer,
        lastAt: pickB ? rec.lastAt : prev.lastAt
      };
    }
  }

  const wrongSet = new Set(mergeArrays(a.wrongQuestionIds, b.wrongQuestionIds));
  for (const [qId, rec] of Object.entries(questionHistory)) {
    if (rec.lastStatus === 'wrong') wrongSet.add(qId);
    else if (rec.lastStatus === 'correct') wrongSet.delete(qId);
  }

  const weeklyMinutes = { ...(a.weeklyMinutes || {}) };
  for (const [d, m] of Object.entries(b.weeklyMinutes || {})) {
    weeklyMinutes[d] = Math.max(Number(weeklyMinutes[d] || 0), Number(m || 0));
  }

  const dailyBuckets = {};
  for (const k of ['vocab', 'grammar', 'listening_reading', 'speaking']) {
    dailyBuckets[k] = Math.max(Number(a.dailyBuckets?.[k] || 0), Number(b.dailyBuckets?.[k] || 0));
  }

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

  const answeredIds = mergeArrays(a.answeredIds, b.answeredIds);
  const bNewer = String(b.updatedAt || '') >= String(a.updatedAt || '');
  const aDate = String(a.lastActiveDate || '');
  const bDate = String(b.lastActiveDate || '');
  let lastActiveDate = aDate;
  let dailyMinutesToday = 0;
  if (aDate === bDate) {
    lastActiveDate = aDate;
    dailyMinutesToday = Math.max(
      Number(a.dailyMinutesToday || 0),
      Number(b.dailyMinutesToday || 0),
      aDate ? Number(weeklyMinutes[aDate] || 0) : 0
    );
  } else if (bDate > aDate) {
    lastActiveDate = bDate;
    dailyMinutesToday = Math.max(Number(b.dailyMinutesToday || 0), Number(weeklyMinutes[bDate] || 0));
  } else {
    lastActiveDate = aDate;
    dailyMinutesToday = Math.max(Number(a.dailyMinutesToday || 0), Number(weeklyMinutes[aDate] || 0));
  }
  const weeklySum = Object.values(weeklyMinutes).reduce((s, v) => s + Number(v || 0), 0);
  const totalMinutes = Math.max(Number(a.totalMinutes || 0), Number(b.totalMinutes || 0), weeklySum);

  return {
    ...(bNewer ? a : b),
    ...(bNewer ? b : a),
    ...(lastActiveDate ? { lastActiveDate } : {}),
    dailyMinutesToday,
    dailyBuckets,
    weeklyMinutes,
    totalMinutes,
    totalAnswered: Math.max(Number(a.totalAnswered || 0), Number(b.totalAnswered || 0), answeredIds.length),
    answeredIds,
    wrongQuestionIds: Array.from(wrongSet),
    questionHistory,
    vocabStatus: { ...(a.vocabStatus || {}), ...(b.vocabStatus || {}) },
    listeningCompleted: mergeArrays(a.listeningCompleted, b.listeningCompleted),
    readingCompleted: mergeArrays(a.readingCompleted, b.readingCompleted),
    speakingCompleted: mergeArrays(a.speakingCompleted, b.speakingCompleted),
    speakingSessions: Array.from(spkMap.values()),
    writingSubmissions: Array.from(wrtMap.values()),
    exams: Array.from(examMap.values()),
    updatedAt: new Date().toISOString()
  };
}

export default async function handler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (!isCloudConfigured()) {
    return res.status(503).json({ error: 'Bulut veritabanı yapılandırılmamış.' });
  }

  try {
    const authUser = await verifyBearerUser(req);
    if (!authUser?.id) {
      return res.status(401).json({ error: 'Oturum geçersiz veya süresi dolmuş.' });
    }

    await ensureSchema();
    const db = getPool();

    if (req.method === 'GET') {
      const q = await db.query(
        'SELECT progress, updated_at FROM public.student_progress WHERE user_id = $1 LIMIT 1',
        [authUser.id]
      );
      return res.status(200).json({
        progress: q.rows[0]?.progress || null,
        updatedAt: q.rows[0]?.updated_at || null
      });
    }

    if (req.method === 'PUT' || req.method === 'POST') {
      const body = await parseJsonBody(req);
      const incoming = body?.progress;
      if (!incoming || typeof incoming !== 'object') {
        return res.status(400).json({ error: 'Geçerli ilerleme verisi gerekli.' });
      }

      const cur = await db.query(
        'SELECT progress FROM public.student_progress WHERE user_id = $1 LIMIT 1',
        [authUser.id]
      );
      const merged = mergeServerProgress(cur.rows[0]?.progress || null, incoming);

      const up = await db.query(
        `INSERT INTO public.student_progress (user_id, progress, updated_at)
         VALUES ($1, $2::jsonb, now())
         ON CONFLICT (user_id) DO UPDATE
         SET progress = EXCLUDED.progress, updated_at = now()
         RETURNING updated_at`,
        [authUser.id, JSON.stringify(merged)]
      );

      return res.status(200).json({
        ok: true,
        progress: merged,
        updatedAt: up.rows[0]?.updated_at || new Date().toISOString()
      });
    }

    return res.status(405).json({ error: 'Desteklenmeyen yöntem.' });
  } catch (err) {
    console.error('Progress API hatası:', err?.message || err);
    return res.status(500).json({ error: 'İlerleme sunucuya kaydedilemedi.' });
  }
}
