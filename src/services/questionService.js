import { QUESTION_TARGETS, LEVELS } from '../data/categories.js';

const bankCache = {
  A1: null,
  A2: null,
  B1: null,
  B2: null
};

let validationSummary = null;
let loadPromise = null;

export function normalizeTr(text) {
  return String(text || '')
    .trim()
    .toLocaleLowerCase('tr-TR')
    .replace(/[.,!?;:"'()\[\]«»“”’‘]/g, '')
    .replace(/\s+/g, ' ');
}

export function formatCorrectAnswer(q) {
  if (!q) return '';
  if (q.type === 'matching' && q.correctAnswer && typeof q.correctAnswer === 'object') {
    return Object.entries(q.correctAnswer)
      .map(([k, v]) => `${k} → ${v}`)
      .join(' · ');
  }
  if (Array.isArray(q.correctAnswer)) {
    return q.correctAnswer.join(' / ');
  }
  return String(q.correctAnswer ?? '');
}

export function formatUserAnswer(q, userAnswer) {
  if (userAnswer === null || userAnswer === undefined || userAnswer === '') return 'Boş bırakıldı';
  if (q?.type === 'matching' && typeof userAnswer === 'object') {
    return Object.entries(userAnswer)
      .map(([k, v]) => `${k} → ${v || '—'}`)
      .join(' · ');
  }
  if (Array.isArray(userAnswer)) return userAnswer.join(' ');
  return String(userAnswer);
}

export function checkQuestionAnswer(q, userAnswer) {
  if (!q) return false;
  if (userAnswer === null || userAnswer === undefined || userAnswer === '') return false;

  if (q.type === 'matching') {
    if (!q.correctAnswer || typeof q.correctAnswer !== 'object' || typeof userAnswer !== 'object') {
      return false;
    }
    const entries = Object.entries(q.correctAnswer);
    if (entries.length === 0) return false;
    return entries.every(([k, expectedVal]) => normalizeTr(userAnswer[k]) === normalizeTr(expectedVal));
  }

  if (q.type === 'ordering') {
    const expected = normalizeTr(Array.isArray(q.correctAnswer) ? q.correctAnswer.join(' ') : q.correctAnswer);
    const actual = normalizeTr(Array.isArray(userAnswer) ? userAnswer.join(' ') : userAnswer);
    return expected !== '' && expected === actual;
  }

  if (q.type === 'short_answer' || q.type === 'fill_blank') {
    const actual = normalizeTr(userAnswer);
    if (Array.isArray(q.correctAnswer)) {
      return q.correctAnswer.some((c) => normalizeTr(c) === actual);
    }
    return normalizeTr(q.correctAnswer) === actual;
  }

  return normalizeTr(userAnswer) === normalizeTr(q.correctAnswer);
}

export async function loadAllQuestionBanks(force = false) {
  if (!force && loadPromise) return loadPromise;

  loadPromise = (async () => {
    const counts = { A1: 0, A2: 0, B1: 0, B2: 0 };
    const issues = [];
    const seenIds = new Set();
    const seenContent = new Set();
    let duplicateCount = 0;
    let invalidAnswerCount = 0;

    await Promise.all(
      LEVELS.map(async (lvl) => {
        const url = `./data/questions/${lvl.toLowerCase()}.json`;
        const resp = await fetch(url);
        if (!resp.ok) {
          throw new Error(`${url} yüklenemedi (HTTP ${resp.status})`);
        }
        const items = await resp.json();
        if (!Array.isArray(items)) {
          throw new Error(`${url} geçerli bir soru dizisi içermiyor.`);
        }
        bankCache[lvl] = items;
        counts[lvl] = items.length;

        for (let i = 0; i < items.length; i++) {
          const q = items[i];
          if (!q?.id || !q?.prompt || !q?.category || !q?.explanation || !q?.learningOutcome) {
            issues.push(`${lvl} indeks ${i}: eksik zorunlu alan`);
            continue;
          }
          if (seenIds.has(q.id)) duplicateCount++;
          seenIds.add(q.id);

          const ansStr = typeof q.correctAnswer === 'object' ? JSON.stringify(q.correctAnswer) : q.correctAnswer;
          const cKey = `${q.level}|${q.type}|${q.prompt}|${q.subPrompt || ''}|${ansStr}`;
          if (seenContent.has(cKey)) duplicateCount++;
          seenContent.add(cKey);

          if (q.type !== 'ordering' && q.type !== 'matching' && q.type !== 'short_answer' && Array.isArray(q.options) && q.options.length > 0) {
            if (!q.options.includes(q.correctAnswer)) {
              invalidAnswerCount++;
            }
          }
        }
      })
    );

    for (const lvl of LEVELS) {
      if (counts[lvl] < QUESTION_TARGETS[lvl]) {
        issues.push(`${lvl} seviyesinde soru sayısı hedefin altında (${counts[lvl]} / ${QUESTION_TARGETS[lvl]}).`);
      }
    }
    if (duplicateCount > 0) issues.push(`${duplicateCount} adet tekrar eden soru kaydı tespit edildi.`);
    if (invalidAnswerCount > 0) issues.push(`${invalidAnswerCount} adet soruda doğru cevap seçenekler arasında yok.`);

    const total = counts.A1 + counts.A2 + counts.B1 + counts.B2;
    validationSummary = {
      loaded: true,
      counts,
      total,
      targetTotal: QUESTION_TARGETS.TOTAL,
      duplicateCount,
      invalidAnswerCount,
      issues,
      isHealthy: total >= QUESTION_TARGETS.TOTAL && duplicateCount === 0 && invalidAnswerCount === 0 && issues.length === 0,
      checkedAt: new Date().toISOString()
    };
    return validationSummary;
  })();

  return loadPromise;
}

export function getValidationReport() {
  return validationSummary;
}

export function getQuestionsByLevel(level) {
  if (level === 'ALL' || level === 'MIXED') {
    return [...(bankCache.A1 || []), ...(bankCache.A2 || []), ...(bankCache.B1 || []), ...(bankCache.B2 || [])];
  }
  return bankCache[level] || [];
}

export function getQuestionById(id) {
  for (const lvl of LEVELS) {
    const found = (bankCache[lvl] || []).find((q) => q.id === id);
    if (found) return found;
  }
  return null;
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildExamSessionQuestions({
  mode = 'level',
  level = 'B1',
  category = 'ALL',
  count = 15,
  progress = null
}) {
  const answeredSet = new Set(progress?.answeredIds || []);
  const wrongSet = new Set(progress?.wrongQuestionIds || []);

  let pool = [];
  if (mode === 'wrong_review') {
    pool = getQuestionsByLevel('ALL').filter((q) => wrongSet.has(q.id));
  } else if (mode === 'placement') {
    const nA1 = Math.max(2, Math.round(count * 0.15));
    const nA2 = Math.max(2, Math.round(count * 0.2));
    const nB1 = Math.max(3, Math.round(count * 0.3));
    const nB2 = Math.max(2, count - (nA1 + nA2 + nB1));
    const pick = (lvl, n) => {
      const list = getQuestionsByLevel(lvl);
      const fresh = shuffleArray(list.filter((q) => !answeredSet.has(q.id)));
      const rest = shuffleArray(list.filter((q) => answeredSet.has(q.id)));
      return [...fresh, ...rest].slice(0, n);
    };
    return shuffleArray([...pick('A1', nA1), ...pick('A2', nA2), ...pick('B1', nB1), ...pick('B2', nB2)]).slice(0, count);
  } else if (mode === 'topic') {
    const source = level === 'ALL' ? getQuestionsByLevel('ALL') : getQuestionsByLevel(level);
    pool = category === 'ALL' ? source : source.filter((q) => q.category === category);
  } else {
    pool = getQuestionsByLevel(level);
    if (category && category !== 'ALL') {
      pool = pool.filter((q) => q.category === category);
    }
  }

  const fresh = shuffleArray(pool.filter((q) => !answeredSet.has(q.id)));
  const seen = shuffleArray(pool.filter((q) => answeredSet.has(q.id)));
  return [...fresh, ...seen].slice(0, count);
}
