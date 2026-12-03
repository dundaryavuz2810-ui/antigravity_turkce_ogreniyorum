import { LEVELS } from '../data/categories.js';
import { VOCAB_CARDS } from '../data/vocabData.js';
import { getQuestionById, formatCorrectAnswer, formatUserAnswer } from './questionService.js';
import { getLastNDays } from './storageService.js';

export function computeStudentAssessment(progress) {
  const safe = progress || {};
  const exams = Array.isArray(safe.exams) ? safe.exams : [];
  const questionHistory = safe.questionHistory && typeof safe.questionHistory === 'object' ? safe.questionHistory : {};
  const wrongIds = Array.isArray(safe.wrongQuestionIds) ? safe.wrongQuestionIds : [];
  const answeredIds = Array.isArray(safe.answeredIds) ? safe.answeredIds : [];

  const vocabStatus = safe.vocabStatus || {};
  const vocabLearnedCount = Object.values(vocabStatus).filter((s) => s === 'learned').length;
  const vocabReviewWords = VOCAB_CARDS.filter((w) => vocabStatus[w.id] === 'review');

  const listeningDone = (safe.listeningCompleted || []).length;
  const readingDone = (safe.readingCompleted || []).length;
  const speakingDone = (safe.speakingCompleted || []).length + (safe.speakingSessions || []).length;
  const writingDone = (safe.writingSubmissions || []).length;

  // Sınav kayıtlarından ve soru geçmişinden gerçek istatistikleri topla
  let totalCorrect = 0;
  let totalWrong = 0;
  let totalBlank = 0;

  const levelBuckets = {};
  for (const lvl of LEVELS) {
    levelBuckets[lvl] = { total: 0, answered: 0, correct: 0, wrong: 0, blank: 0, pct: null };
  }

  const topicMap = new Map();
  const ensureTopic = (cat) => {
    const key = cat || 'Genel';
    if (!topicMap.has(key)) {
      topicMap.set(key, {
        category: key,
        total: 0,
        answered: 0,
        correct: 0,
        wrong: 0,
        blank: 0,
        recentAnswered: 0,
        recentCorrect: 0,
        olderAnswered: 0,
        olderCorrect: 0
      });
    }
    return topicMap.get(key);
  };

  const wrongAttemptsMap = new Map();
  const hasDetailedItems = exams.some((e) => Array.isArray(e.items) && e.items.length > 0);
  const splitIdx = Math.max(1, Math.floor(exams.length / 2));

  if (exams.length > 0) {
    exams.forEach((ex, exIdx) => {
      const isRecent = exIdx >= splitIdx || exams.length === 1;
      const exCorrect = Number(ex.correctCount ?? ex.correct ?? 0);
      const exTotal = Number(ex.totalQuestions ?? ex.total ?? 0);
      const exBlank = Number(ex.blankCount ?? 0);
      const exWrong = ex.wrongCount !== undefined ? Number(ex.wrongCount) : Math.max(0, exTotal - exCorrect - exBlank);

      totalCorrect += exCorrect;
      totalWrong += exWrong;
      totalBlank += exBlank;

      if (Array.isArray(ex.items) && ex.items.length > 0) {
        for (const it of ex.items) {
          const q = getQuestionById(it.qId);
          const lvl = it.level || q?.level;
          const cat = it.category || q?.category || ex.category || 'Genel';
          const t = ensureTopic(cat);
          t.total++;

          if (lvl && levelBuckets[lvl]) {
            levelBuckets[lvl].total++;
          }

          if (it.status === 'correct') {
            t.answered++;
            t.correct++;
            if (isRecent) { t.recentAnswered++; t.recentCorrect++; }
            else { t.olderAnswered++; t.olderCorrect++; }
            if (lvl && levelBuckets[lvl]) { levelBuckets[lvl].answered++; levelBuckets[lvl].correct++; }
          } else if (it.status === 'wrong') {
            t.answered++;
            t.wrong++;
            if (isRecent) t.recentAnswered++;
            else t.olderAnswered++;
            if (lvl && levelBuckets[lvl]) { levelBuckets[lvl].answered++; levelBuckets[lvl].wrong++; }

            wrongAttemptsMap.set(it.qId, {
              qId: it.qId,
              prompt: q?.prompt || it.prompt || 'Soru metni',
              subPrompt: q?.subPrompt || '',
              category: cat,
              level: lvl || 'B1',
              userAnswer: it.userAnswerFormatted || formatUserAnswer(q, it.userAnswer),
              correctAnswer: it.correctAnswerFormatted || formatCorrectAnswer(q) || String(it.correctAnswer || ''),
              explanation: q?.explanation || it.explanation || '',
              lastAt: ex.createdAt || ex.date || ''
            });
          } else {
            t.blank++;
            if (lvl && levelBuckets[lvl]) levelBuckets[lvl].blank++;
          }
        }
      } else if (ex.level && levelBuckets[ex.level]) {
        // Eski sınav kayıtları (items yokken)
        levelBuckets[ex.level].total += exTotal;
        levelBuckets[ex.level].answered += exCorrect + exWrong;
        levelBuckets[ex.level].correct += exCorrect;
        levelBuckets[ex.level].wrong += exWrong;
        levelBuckets[ex.level].blank += exBlank;
      }
    });
  }

  // Eğer sınavlardan önce questionHistory / wrongQuestionIds birikmişse ve detaylı items yoksa
  if (!hasDetailedItems) {
    const histEntries = Object.values(questionHistory);
    if (histEntries.length > 0 && totalCorrect === 0 && totalWrong === 0) {
      for (const rec of histEntries) {
        const c = Number(rec.correctCount || 0);
        const w = Number(rec.wrongCount || 0);
        const b = Number(rec.blankCount || 0);
        totalCorrect += c;
        totalWrong += w;
        totalBlank += b;

        const q = getQuestionById(rec.qId);
        const lvl = rec.level || q?.level;
        const cat = rec.category || q?.category || 'Genel';
        const t = ensureTopic(cat);
        t.total += c + w + b;
        t.answered += c + w;
        t.correct += c;
        t.wrong += w;
        t.blank += b;
        if (lvl && levelBuckets[lvl]) {
          levelBuckets[lvl].total += c + w + b;
          levelBuckets[lvl].answered += c + w;
          levelBuckets[lvl].correct += c;
          levelBuckets[lvl].wrong += w;
          levelBuckets[lvl].blank += b;
        }
      }
    }
  }

  // Aktif yanlış listesindeki (wrongQuestionIds) veya geçmişteki her yanlış soruyu ayrıntılı listeye ekle
  for (const rec of Object.values(questionHistory)) {
    if (Number(rec.wrongCount || 0) > 0 && !wrongAttemptsMap.has(rec.qId)) {
      const q = getQuestionById(rec.qId);
      if (q) {
        wrongAttemptsMap.set(rec.qId, {
          qId: rec.qId,
          prompt: q.prompt,
          subPrompt: q.subPrompt || '',
          category: q.category,
          level: q.level,
          userAnswer: formatUserAnswer(q, rec.lastUserAnswer),
          correctAnswer: formatCorrectAnswer(q),
          explanation: q.explanation,
          lastAt: rec.lastAt || ''
        });
      }
    }
  }
  for (const wId of wrongIds) {
    if (!wrongAttemptsMap.has(wId)) {
      const q = getQuestionById(wId);
      if (q) {
        wrongAttemptsMap.set(wId, {
          qId: wId,
          prompt: q.prompt,
          subPrompt: q.subPrompt || '',
          category: q.category,
          level: q.level,
          userAnswer: 'Yanlış yanıt',
          correctAnswer: formatCorrectAnswer(q),
          explanation: q.explanation,
          lastAt: ''
        });
      }
    }
  }

  // Eğer sınavlarda items[] yoksa ama wrongIds varsa konu hatası yine görünür olsun
  if (!hasDetailedItems && wrongIds.length > 0 && topicMap.size === 0) {
    for (const wId of wrongIds) {
      const q = getQuestionById(wId);
      if (!q) continue;
      const t = ensureTopic(q.category);
      t.total++;
      t.answered++;
      t.wrong++;
    }
  }

  for (const lvl of LEVELS) {
    const lb = levelBuckets[lvl];
    lb.pct = lb.answered > 0 ? Math.round((lb.correct / lb.answered) * 100) : null;
  }

  const totalAnswered = totalCorrect + totalWrong;
  const totalQuestions = totalAnswered + totalBlank;
  const overallAccuracyPct = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : null;
  const overallScorePct = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : null;

  const topicStats = Array.from(topicMap.values())
    .map((t) => {
      const pct = t.answered > 0 ? Math.round((t.correct / t.answered) * 100) : null;
      const recentPct = t.recentAnswered > 0 ? Math.round((t.recentCorrect / t.recentAnswered) * 100) : null;
      const olderPct = t.olderAnswered > 0 ? Math.round((t.olderCorrect / t.olderAnswered) * 100) : null;
      const delta = recentPct !== null && olderPct !== null ? recentPct - olderPct : null;
      const needsReview = t.wrong > 0 && (pct === null || pct < 80);

      let suggestion = 'Bu konuda düzenli tekrar ile başarını koruyabilirsin.';
      if (t.wrong > 0 && pct !== null && pct < 65) {
        suggestion = `${t.category} konusunda tekrar yapmalısın (${t.answered} cevaplı soruda %${pct} başarı).`;
      } else if (t.wrong > 0) {
        suggestion = `${t.category} konusundaki ${t.wrong} yanlış sorunu gözden geçirmen önerilir.`;
      }

      return {
        ...t,
        accuracyPct: pct,
        recentPct,
        delta,
        needsReview,
        suggestion
      };
    })
    .sort((a, b) => {
      if (b.wrong !== a.wrong) return b.wrong - a.wrong;
      return (a.accuracyPct ?? 101) - (b.accuracyPct ?? 101);
    });

  const weakTopics = topicStats.filter((t) => t.wrong > 0);
  const strongestTopic = [...topicStats]
    .filter((t) => t.answered >= 3 && t.accuracyPct !== null)
    .sort((a, b) => b.accuracyPct - a.accuracyPct || b.correct - a.correct)[0] || null;

  const wrongDetails = Array.from(wrongAttemptsMap.values()).sort((a, b) =>
    String(b.lastAt || '').localeCompare(String(a.lastAt || ''))
  );

  // Sınav trend karşılaştırması
  let examTrend = null;
  if (exams.length >= 2) {
    const latest = exams[exams.length - 1];
    const latestAcc = Number(latest.accuracyPct ?? latest.pct ?? 0);
    const prevExams = exams.slice(0, -1);
    const prevAvg = Math.round(prevExams.reduce((s, e) => s + Number(e.accuracyPct ?? e.pct ?? 0), 0) / prevExams.length);
    examTrend = {
      latestPct: latestAcc,
      previousAvgPct: prevAvg,
      diff: latestAcc - prevAvg
    };
  } else if (exams.length === 1) {
    const latest = exams[0];
    examTrend = {
      latestPct: Number(latest.accuracyPct ?? latest.pct ?? 0),
      previousAvgPct: null,
      diff: null
    };
  }

  // Son 7 ve 30 günlük gerçek çalışma süresi
  const weeklyMap = safe.weeklyMinutes || {};
  const last7 = getLastNDays(7).map((d) => ({ ...d, minutes: Number(weeklyMap[d.key] || 0) }));
  const last30 = getLastNDays(30).map((d) => ({ ...d, minutes: Number(weeklyMap[d.key] || 0) }));
  const minutes7Days = last7.reduce((s, d) => s + d.minutes, 0);
  const minutes30Days = last30.reduce((s, d) => s + d.minutes, 0);
  const activeDays30 = last30.filter((d) => d.minutes > 0).length;

  // Gerçek verilere dayalı kişisel çalışma önerileri
  const recommendations = [];
  if (weakTopics.length > 0) {
    const topWeak = weakTopics[0];
    recommendations.push({
      type: 'weak_topic',
      title: `Öncelikli Tekrar Konusu: ${topWeak.category}`,
      detail: `${topWeak.answered} cevaplı soruda ${topWeak.correct} doğru, ${topWeak.wrong} yanlış (%${topWeak.accuracyPct ?? 0}). Bu konuda kısa bir tekrar testi çözmen önerilir.`,
      actionLabel: 'Konuyu Çalış',
      actionType: 'topic',
      category: topWeak.category
    });
  }
  if (wrongIds.length > 0) {
    recommendations.push({
      type: 'wrong_review',
      title: `Hatalı Soruları Temizle (${wrongIds.length} soru)`,
      detail: 'Yanlış yaptığın soruları tekrar çözerek doğru kalıbı pekiştirebilirsin.',
      actionLabel: 'Yanlışları Yeniden Çöz',
      actionType: 'wrong_review'
    });
  }
  if (vocabReviewWords.length > 0) {
    recommendations.push({
      type: 'vocab',
      title: `Tekrar Edilecek Kelimeler (${vocabReviewWords.length} kelime)`,
      detail: `Öncelikli kelimeler: ${vocabReviewWords.slice(0, 4).map((w) => w.word).join(', ')}.`,
      actionLabel: 'Kelime Kartlarına Git',
      actionType: 'vocab'
    });
  }
  if (strongestTopic) {
    recommendations.push({
      type: 'strongest',
      title: `En Güçlü Konun: ${strongestTopic.category}`,
      detail: `${strongestTopic.answered} soruda %${strongestTopic.accuracyPct} başarı yakaladın.`
    });
  }
  if (examTrend && examTrend.diff !== null) {
    recommendations.push({
      type: 'trend',
      title: examTrend.diff >= 0 ? `Son Sınavda +${examTrend.diff} Puan Gelişim` : `Son Sınavda ${examTrend.diff} Puan Düşüş`,
      detail: `Son sınav başarısı %${examTrend.latestPct} (önceki ortalaman: %${examTrend.previousAvgPct}).`
    });
  }

  // Çoklu beceri önerilen seviye
  let recommendedLevel = 'A1';
  const b2Good = levelBuckets.B2.answered >= 20 && (levelBuckets.B2.pct ?? 0) >= 72;
  const b1Good = levelBuckets.B1.answered >= 15 && (levelBuckets.B1.pct ?? 0) >= 70;
  const a2Good = levelBuckets.A2.answered >= 12 && (levelBuckets.A2.pct ?? 0) >= 68;
  if (b2Good) recommendedLevel = 'B2';
  else if (b1Good) recommendedLevel = 'B1';
  else if (a2Good) recommendedLevel = 'A2';

  return {
    totalExams: exams.length,
    totalSolved: Math.max(totalAnswered, answeredIds.length),
    totalQuestions,
    totalAnswered,
    totalCorrect,
    totalWrong,
    totalBlank,
    overallAccuracyPct,
    overallScorePct,
    wrongCount: wrongIds.length,
    vocabLearnedCount,
    vocabReviewWords,
    listeningDone,
    readingDone,
    speakingDone,
    writingDone,
    levelAccuracy: levelBuckets,
    topicStats,
    weakTopics,
    strongestTopic,
    wrongDetails,
    examTrend,
    last7,
    last30,
    minutes7Days,
    minutes30Days,
    activeDays30,
    recommendations,
    recommendedLevel
  };
}
