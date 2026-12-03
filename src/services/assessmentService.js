import { LEVELS } from '../data/categories.js';
import { getQuestionsByLevel, getQuestionById } from './questionService.js';

export function computeStudentAssessment(progress) {
  const safe = progress || {};
  const answeredIds = Array.isArray(safe.answeredIds) ? safe.answeredIds : [];
  const wrongIds = new Set(Array.isArray(safe.wrongQuestionIds) ? safe.wrongQuestionIds : []);
  const exams = Array.isArray(safe.exams) ? safe.exams : [];
  const vocabLearnedCount = Object.values(safe.vocabStatus || {}).filter((s) => s === 'learned').length;
  const listeningDone = (safe.listeningCompleted || []).length;
  const readingDone = (safe.readingCompleted || []).length;
  const speakingDone = (safe.speakingCompleted || []).length + (safe.speakingSessions || []).length;
  const writingDone = (safe.writingSubmissions || []).length;

  const levelAccuracy = {};
  for (const lvl of LEVELS) {
    const lvlBank = getQuestionsByLevel(lvl);
    const idSet = new Set(lvlBank.map((q) => q.id));
    let solved = 0;
    let wrong = 0;
    for (const qId of answeredIds) {
      if (idSet.has(qId)) {
        solved++;
        if (wrongIds.has(qId)) wrong++;
      }
    }
    const correct = Math.max(0, solved - wrong);
    levelAccuracy[lvl] = {
      solved,
      correct,
      wrong,
      pct: solved > 0 ? Math.round((correct / solved) * 100) : 0
    };
  }

  // Yanlış sorulardan en zayıf 3 konuyu hesapla
  const topicErrors = {};
  for (const qId of wrongIds) {
    const q = getQuestionById(qId);
    if (!q) continue;
    topicErrors[q.category] = (topicErrors[q.category] || 0) + 1;
  }
  const weakTopics = Object.entries(topicErrors)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([category, errorCount]) => ({ category, errorCount }));

  // Çoklu beceriye dayalı tahmini CEFR seviyesi (tek sınavla otomatik zıplama yapmaz)
  let recommendedLevel = 'A1';
  const b2ExamsGood = exams.filter((e) => e.level === 'B2' && e.pct >= 75).length >= 2;
  const b1ExamsGood = exams.filter((e) => e.level === 'B1' && e.pct >= 75).length >= 2;
  const a2ExamsGood = exams.filter((e) => e.level === 'A2' && e.pct >= 70).length >= 1;

  if ((levelAccuracy.B2.solved >= 25 && levelAccuracy.B2.pct >= 72) || (b2ExamsGood && speakingDone >= 2 && writingDone >= 1)) {
    recommendedLevel = 'B2';
  } else if ((levelAccuracy.B1.solved >= 20 && levelAccuracy.B1.pct >= 70) || (b1ExamsGood && listeningDone + readingDone >= 2)) {
    recommendedLevel = 'B1';
  } else if ((levelAccuracy.A2.solved >= 15 && levelAccuracy.A2.pct >= 68) || a2ExamsGood) {
    recommendedLevel = 'A2';
  }

  const avgExamPct = exams.length
    ? Math.round(exams.reduce((sum, e) => sum + Number(e.pct || 0), 0) / exams.length)
    : 0;

  return {
    totalSolved: Math.max(Number(safe.totalAnswered || 0), answeredIds.length),
    wrongCount: wrongIds.size,
    vocabLearnedCount,
    listeningDone,
    readingDone,
    speakingDone,
    writingDone,
    examCount: exams.length,
    avgExamPct,
    levelAccuracy,
    weakTopics,
    recommendedLevel
  };
}
