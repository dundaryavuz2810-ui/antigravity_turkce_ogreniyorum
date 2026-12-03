import { CATEGORIES, LEVELS } from '../data/categories.js';
import { getSvgMarkup } from '../data/svgGallery.js';
import {
  buildExamSessionQuestions,
  checkQuestionAnswer,
  formatCorrectAnswer,
  formatUserAnswer
} from '../services/questionService.js';
import { speakTurkish } from '../services/speechService.js';
import { getLocalDateKey, saveUserProgress, pushProgressToCloud } from '../services/storageService.js';
import { appState, escapeHtml, showToast } from './state.js';

function newAttemptId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return `ex-${crypto.randomUUID()}`;
  return `ex-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function startNewExamSession(configOverrides = {}) {
  const cfg = { ...appState.examConfig, ...configOverrides };
  appState.examConfig = cfg;

  const questions = buildExamSessionQuestions({
    mode: cfg.mode,
    level: cfg.level,
    category: cfg.category,
    count: Number(cfg.count || 15),
    progress: appState.progress
  });

  if (questions.length === 0) {
    showToast('Bu filtreye uygun soru bulunamadı.', 'warn');
    return false;
  }

  appState.examSession = {
    attemptId: newAttemptId(),
    savedToHistory: false,
    mode: cfg.mode,
    level: cfg.mode === 'placement' ? 'Genel' : cfg.level,
    category: cfg.category || 'ALL',
    modeLabel:
      cfg.mode === 'placement'
        ? 'Genel Seviye Belirleme'
        : cfg.mode === 'wrong_review'
          ? 'Yanlış Sorulardan Tekrar'
          : cfg.mode === 'topic'
            ? `${cfg.level} · ${cfg.category}`
            : `${cfg.level} Seviye Sınavı`,
    questions,
    index: 0,
    answers: {},
    results: {}, // 'correct' | 'wrong' | 'blank'
    orderingDraft: [],
    matchingDraft: {},
    startedAt: Date.now(),
    finished: false,
    summaryStats: null
  };
  return true;
}

export function renderExams() {
  if (appState.examSession) {
    return appState.examSession.finished ? renderExamSummary() : renderExamRunner();
  }

  const cfg = appState.examConfig;
  const wrongCount = (appState.progress?.wrongQuestionIds || []).length;

  return `
    <div class="card card-compact">
      <h2 class="section-title" style="margin:0;">Sınav Merkezi</h2>
    </div>

    <div class="grid-2">
      <section class="card">
        <h3 class="section-title">Sınavını Özelleştir ve Başlat</h3>
        <div class="form-group">
          <label class="form-label" for="exam-mode">Sınav Türü</label>
          <select id="exam-mode" class="select">
            <option value="level" ${cfg.mode === 'level' ? 'selected' : ''}>Seviye Bazlı Sınav</option>
            <option value="topic" ${cfg.mode === 'topic' ? 'selected' : ''}>Konu Bazlı Sınav</option>
            <option value="placement" ${cfg.mode === 'placement' ? 'selected' : ''}>Genel Seviye Belirleme (A1–B2)</option>
            <option value="wrong_review" ${cfg.mode === 'wrong_review' ? 'selected' : ''}>Yanlış Sorulardan Tekrar (${wrongCount} soru)</option>
          </select>
        </div>

        <div class="grid-2" style="gap:0.65rem;">
          <div class="form-group">
            <label class="form-label" for="exam-level">Seviye</label>
            <select id="exam-level" class="select" ${cfg.mode === 'placement' || cfg.mode === 'wrong_review' ? 'disabled' : ''}>
              ${LEVELS.map((l) => `<option value="${l}" ${cfg.level === l ? 'selected' : ''}>${l}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="exam-count">Soru Sayısı</label>
            <select id="exam-count" class="select">
              ${[10, 15, 25, 40].map((n) => `<option value="${n}" ${Number(cfg.count) === n ? 'selected' : ''}>${n} Soru</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label" for="exam-category">Kategori</label>
          <select id="exam-category" class="select" ${cfg.mode === 'placement' || cfg.mode === 'wrong_review' ? 'disabled' : ''}>
            <option value="ALL" ${cfg.category === 'ALL' ? 'selected' : ''}>Tüm Kategoriler (Karma)</option>
            ${CATEGORIES.map((c) => `<option value="${escapeHtml(c)}" ${cfg.category === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
          </select>
        </div>

        <button type="button" id="btn-start-configured-exam" class="btn btn-primary" style="width:100%;">Sınavı Başlat</button>
      </section>

      <section class="card">
        <h3 class="section-title">Hızlı Sınavlar</h3>
        <div style="display:grid; gap:0.6rem;">
          <button type="button" class="btn btn-outline" style="justify-content:space-between;" data-preset-exam="B1">
            <span>📘 B1 Orta Seviye Sınavı (15 Soru)</span><span>Başlat →</span>
          </button>
          <button type="button" class="btn btn-outline" style="justify-content:space-between;" data-preset-exam="B2">
            <span>🎓 B2 İleri-Orta Sınavı (20 Soru)</span><span>Başlat →</span>
          </button>
          <button type="button" class="btn btn-outline" style="justify-content:space-between;" data-preset-exam="placement">
            <span>🧭 Genel Seviye Belirleme (20 Soru)</span><span>Başlat →</span>
          </button>
          <button type="button" class="btn btn-outline" style="justify-content:space-between;" data-preset-exam="wrong_review" ${wrongCount === 0 ? 'disabled' : ''}>
            <span>🔁 Yanlış Sorulardan Tekrar (${wrongCount} soru)</span><span>Başlat →</span>
          </button>
        </div>
      </section>
    </div>
  `;
}

function renderExamRunner() {
  const sess = appState.examSession;
  const q = sess.questions[sess.index];
  const status = sess.results[q.id]; // undefined | 'correct' | 'wrong' | 'blank'
  const isLocked = status !== undefined;
  const answered = sess.answers[q.id];
  const progressPct = Math.round(((sess.index + 1) / sess.questions.length) * 100);

  return `
    <div class="card">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.65rem;">
        <div style="display:flex; gap:0.35rem; flex-wrap:wrap;">
          <span class="badge badge-primary">${escapeHtml(q.level)}</span>
          <span class="badge">${escapeHtml(q.category)}</span>
        </div>
        <div style="display:flex; align-items:center; gap:0.5rem;">
          <strong style="font-size:0.9rem;">Soru ${sess.index + 1} / ${sess.questions.length}</strong>
          <button type="button" id="btn-exit-exam" class="btn btn-sm btn-outline">Çık</button>
        </div>
      </div>

      <div class="progress-track" style="height:8px; margin-bottom:1rem;">
        <div class="progress-fill" style="width:${progressPct}%;"></div>
      </div>

      ${q.type === 'picture' && q.subPrompt ? `
        <div style="display:flex; justify-content:center; padding:0.75rem; background:var(--surface-muted); border-radius:12px; margin-bottom:0.85rem;">
          ${getSvgMarkup(q.subPrompt)}
        </div>
      ` : ''}

      ${q.type === 'reading' && q.subPrompt ? `
        <div style="padding:0.9rem; background:var(--surface-muted); border-left:4px solid var(--primary); border-radius:8px; margin-bottom:0.85rem; font-size:0.94rem;">
          ${escapeHtml(q.subPrompt)}
        </div>
      ` : ''}

      ${q.type === 'listening' && q.subPrompt ? `
        <div style="display:flex; align-items:center; gap:0.65rem; flex-wrap:wrap; padding:0.75rem; background:var(--accent-soft); border-radius:10px; margin-bottom:0.85rem;">
          <button type="button" id="btn-play-q-audio" class="btn btn-sm btn-accent">🔊 Sesli Dinle</button>
          <button type="button" id="btn-play-q-slow" class="btn btn-sm btn-outline">🐢 Yavaş</button>
        </div>
      ` : ''}

      <h3 style="font-size:1.05rem; white-space:pre-line; margin:0 0 0.9rem 0;">${escapeHtml(q.prompt)}</h3>

      ${renderQuestionInput(q, answered, isLocked, sess)}

      ${!isLocked ? `
        <div style="display:flex; justify-content:flex-end; margin-top:0.9rem;">
          <button type="button" id="btn-skip-blank" class="btn btn-sm btn-outline">Boş Bırak ve Geç →</button>
        </div>
      ` : `
        <div style="margin-top:1rem; padding:0.9rem; border-radius:12px; background:${status === 'correct' ? 'var(--success-soft)' : status === 'blank' ? 'var(--warn-soft)' : 'var(--danger-soft)'};">
          <div style="font-weight:800; color:${status === 'correct' ? '#14532d' : status === 'blank' ? '#78350f' : '#7f1d1d'};">
            ${status === 'correct'
              ? '✅ Doğru Cevap!'
              : status === 'blank'
                ? `⚪ Boş Bırakıldı. Doğru cevap: "${escapeHtml(formatCorrectAnswer(q))}"`
                : `❌ Yanlış. Doğru cevap: "${escapeHtml(formatCorrectAnswer(q))}"`
            }
          </div>
          <div style="margin-top:0.35rem; font-size:0.9rem;">${escapeHtml(q.explanation)}</div>
          <div class="muted" style="margin-top:0.3rem; font-size:0.8rem;">Kazanım: ${escapeHtml(q.learningOutcome)}</div>
        </div>
        <div style="display:flex; justify-content:flex-end; margin-top:0.9rem;">
          <button type="button" id="btn-next-question" class="btn btn-primary">
            ${sess.index + 1 < sess.questions.length ? 'Sonraki Soru →' : 'Sınavı Bitir ve Sonucu Gör'}
          </button>
        </div>
      `}
    </div>
  `;
}

function renderQuestionInput(q, answered, isLocked, sess) {
  if (q.type === 'matching' && q.correctAnswer && typeof q.correctAnswer === 'object') {
    const leftKeys = Object.keys(q.correctAnswer);
    const rightOpts = Array.isArray(q.options) && q.options.length ? q.options : Object.values(q.correctAnswer);
    const draft = isLocked ? (answered || {}) : (sess.matchingDraft || {});

    return `
      <div style="display:grid; gap:0.65rem; margin-bottom:0.85rem;">
        ${leftKeys.map((leftKey, idx) => `
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.55rem; align-items:center; padding:0.6rem; background:var(--surface-muted); border-radius:10px;">
            <strong style="font-size:0.92rem;">${escapeHtml(leftKey)}</strong>
            <select class="select" data-match-key="${escapeHtml(leftKey)}" id="match-sel-${idx}" ${isLocked ? 'disabled' : ''}>
              <option value="">Seçiniz...</option>
              ${rightOpts.map((opt) => `<option value="${escapeHtml(opt)}" ${draft[leftKey] === opt ? 'selected' : ''}>${escapeHtml(opt)}</option>`).join('')}
            </select>
          </div>
        `).join('')}
      </div>
      ${!isLocked ? `
        <button type="button" id="btn-match-submit" class="btn btn-sm btn-primary">Eşleştirmeyi Kontrol Et</button>
      ` : ''}
    `;
  }

  if (q.type === 'ordering') {
    const draft = isLocked ? [] : sess.orderingDraft || [];
    const builtSentence = isLocked ? formatUserAnswer(q, answered) : draft.join(' ');
    return `
      <div style="padding:0.75rem; background:var(--surface-muted); border-radius:10px; min-height:48px; margin-bottom:0.75rem; font-weight:700;">
        ${builtSentence ? escapeHtml(builtSentence) : '<span class="muted">Aşağıdaki kelimelere sırayla tıklayarak cümleyi oluşturun...</span>'}
      </div>
      <div style="display:flex; flex-wrap:wrap; gap:0.45rem; margin-bottom:0.85rem;">
        ${(q.options || []).map((word) => {
          const used = draft.includes(word) && draft.filter((w) => w === word).length >= q.options.filter((o) => o === word).length;
          return `<button type="button" class="word-chip ${used ? 'selected' : ''}" data-order-word="${escapeHtml(word)}" ${isLocked || used ? 'disabled' : ''}>${escapeHtml(word)}</button>`;
        }).join('')}
      </div>
      ${!isLocked ? `
        <div style="display:flex; gap:0.5rem;">
          <button type="button" id="btn-order-clear" class="btn btn-sm btn-outline">Temizle</button>
          <button type="button" id="btn-order-submit" class="btn btn-sm btn-primary" ${draft.length === 0 ? 'disabled' : ''}>Cevabı Kontrol Et</button>
        </div>
      ` : ''}
    `;
  }

  if (q.type === 'short_answer' || !q.options || q.options.length === 0) {
    return `
      <form id="short-answer-form" style="display:flex; gap:0.5rem; flex-wrap:wrap;">
        <input id="short-answer-input" class="input" type="text" placeholder="Türkçe cevabınızı yazın..." value="${isLocked && answered ? escapeHtml(answered) : ''}" ${isLocked ? 'disabled' : ''} style="flex:1; min-width:200px;" />
        ${!isLocked ? `<button type="submit" class="btn btn-primary">Kontrol Et</button>` : ''}
      </form>
    `;
  }

  return `
    <div style="display:grid; gap:0.55rem;">
      ${q.options.map((opt, idx) => {
        const letter = ['A', 'B', 'C', 'D', 'E'][idx] || String(idx + 1);
        let cls = 'option-btn';
        if (isLocked) {
          if (opt === q.correctAnswer) cls += ' correct';
          else if (opt === answered) cls += ' wrong';
        }
        return `
          <button type="button" class="${cls}" data-option-idx="${idx}" ${isLocked ? 'disabled' : ''}>
            <span class="badge">${letter}</span>
            <span>${escapeHtml(opt)}</span>
          </button>
        `;
      }).join('')}
    </div>
  `;
}

function renderExamSummary() {
  const sess = appState.examSession;
  const st = sess.summaryStats || {
    totalQuestions: sess.questions.length,
    answeredCount: 0,
    correctCount: 0,
    wrongCount: 0,
    blankCount: sess.questions.length,
    accuracyPct: 0,
    scorePct: 0
  };
  const reviewQs = sess.questions.filter((q) => sess.results[q.id] === 'wrong' || sess.results[q.id] === 'blank');

  return `
    <div class="card">
      <span class="badge badge-primary">${escapeHtml(sess.modeLabel)}</span>
      <h2 class="section-title" style="margin-top:0.35rem;">Sınav Sonucu</h2>

      <div class="grid-4" style="margin:0.85rem 0;">
        <div class="card card-compact" style="background:var(--surface-muted);">
          <div class="muted">Toplam / Cevaplanan</div>
          <div style="font-size:1.25rem; font-weight:800;">${st.totalQuestions} / ${st.answeredCount}</div>
        </div>
        <div class="card card-compact" style="background:var(--success-soft);">
          <div class="muted" style="color:#166534;">Doğru Sayısı</div>
          <div style="font-size:1.25rem; font-weight:800; color:#14532d;">${st.correctCount}</div>
        </div>
        <div class="card card-compact" style="background:var(--danger-soft);">
          <div class="muted" style="color:#991b1b;">Yanlış Sayısı</div>
          <div style="font-size:1.25rem; font-weight:800; color:#7f1d1d;">${st.wrongCount}</div>
        </div>
        <div class="card card-compact" style="background:var(--warn-soft);">
          <div class="muted" style="color:#92400e;">Boş Sayısı</div>
          <div style="font-size:1.25rem; font-weight:800; color:#78350f;">${st.blankCount}</div>
        </div>
      </div>

      <div class="grid-2" style="margin-bottom:1rem;">
        <div class="card card-compact" style="background:var(--surface-muted);">
          <div class="muted">Başarı Yüzdesi <span style="font-size:0.75rem;">(Doğru / Cevaplanan × 100)</span></div>
          <div style="font-size:1.4rem; font-weight:800; color:var(--primary);">
            ${st.answeredCount > 0 ? `%${st.accuracyPct}` : 'Veri yok'}
          </div>
        </div>
        <div class="card card-compact" style="background:var(--surface-muted);">
          <div class="muted">Sınav Puanı <span style="font-size:0.75rem;">(Doğru / Toplam Soru × 100)</span></div>
          <div style="font-size:1.4rem; font-weight:800; color:var(--accent);">%${st.scorePct}</div>
        </div>
      </div>

      ${reviewQs.length > 0 ? `
        <h3 class="section-title">Yanlış ve Boş Soruların Açıklamaları</h3>
        <div style="display:grid; gap:0.55rem; max-height:300px; overflow-y:auto; margin-bottom:1rem;">
          ${reviewQs.map((q) => {
            const r = sess.results[q.id];
            return `
              <div style="padding:0.7rem; background:var(--surface-muted); border-radius:10px; border-left:4px solid ${r === 'blank' ? 'var(--warn)' : 'var(--danger)'};">
                <div style="font-size:0.76rem; font-weight:700; color:var(--text-muted);">${escapeHtml(q.level)} · ${escapeHtml(q.category)} · ${r === 'blank' ? 'Boş' : 'Yanlış'}</div>
                <div style="font-weight:700; font-size:0.9rem; margin:0.2rem 0;">${escapeHtml(q.prompt)}</div>
                <div style="font-size:0.84rem; color:#7f1d1d;">Senin Cevabın: <strong>${escapeHtml(formatUserAnswer(q, sess.answers[q.id]))}</strong></div>
                <div style="font-size:0.84rem; color:#14532d;">Doğru Cevap: <strong>${escapeHtml(formatCorrectAnswer(q))}</strong></div>
                <div class="muted" style="font-size:0.82rem; margin-top:0.2rem;">${escapeHtml(q.explanation)}</div>
              </div>
            `;
          }).join('')}
        </div>
      ` : `<p style="color:#14532d; font-weight:700;">Tebrikler! Bu sınavdaki tüm soruları doğru yanıtladınız.</p>`}

      <div style="display:flex; gap:0.65rem; flex-wrap:wrap;">
        <button type="button" id="btn-retry-exam" class="btn btn-primary">Yeni Sınav Başlat</button>
        <button type="button" id="btn-back-exams" class="btn btn-outline">Sınav Merkezine Dön</button>
      </div>
    </div>
  `;
}

function finalizeAndSaveExam(sess) {
  if (sess.savedToHistory) return; // Aynı sınavın 2 kez kaydedilmesini engelle
  sess.savedToHistory = true;
  sess.finished = true;

  const totalQuestions = sess.questions.length;
  let correctCount = 0;
  let wrongCount = 0;
  let blankCount = 0;
  const nowIso = new Date().toISOString();
  const items = [];

  const p = appState.progress;
  if (!p.questionHistory || typeof p.questionHistory !== 'object') p.questionHistory = {};

  for (const q of sess.questions) {
    const status = sess.results[q.id] || 'blank';
    const rawAns = sess.answers[q.id];

    if (status === 'correct') correctCount++;
    else if (status === 'wrong') wrongCount++;
    else blankCount++;

    items.push({
      qId: q.id,
      level: q.level,
      category: q.category,
      prompt: q.prompt,
      status,
      userAnswerFormatted: formatUserAnswer(q, rawAns),
      correctAnswerFormatted: formatCorrectAnswer(q),
      explanation: q.explanation
    });

    const prev = p.questionHistory[q.id] || {
      qId: q.id,
      level: q.level,
      category: q.category,
      attempts: 0,
      correctCount: 0,
      wrongCount: 0,
      blankCount: 0
    };
    prev.attempts++;
    if (status === 'correct') prev.correctCount++;
    else if (status === 'wrong') prev.wrongCount++;
    else prev.blankCount++;
    prev.lastStatus = status;
    prev.lastUserAnswer = rawAns ?? null;
    prev.lastAt = nowIso;
    p.questionHistory[q.id] = prev;

    if (status !== 'blank') {
      if (!p.answeredIds.includes(q.id)) p.answeredIds.push(q.id);
    }
    if (status === 'wrong') {
      if (!p.wrongQuestionIds.includes(q.id)) p.wrongQuestionIds.push(q.id);
    } else if (status === 'correct') {
      p.wrongQuestionIds = p.wrongQuestionIds.filter((id) => id !== q.id);
    }
  }

  const answeredCount = correctCount + wrongCount;
  const accuracyPct = answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;
  const scorePct = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  sess.summaryStats = {
    totalQuestions,
    answeredCount,
    correctCount,
    wrongCount,
    blankCount,
    accuracyPct,
    scorePct
  };

  p.totalAnswered = Math.max(Number(p.totalAnswered || 0), p.answeredIds.length);
  const alreadySaved = (p.exams || []).some((e) => e.id === sess.attemptId);
  if (!alreadySaved) {
    p.exams.push({
      id: sess.attemptId,
      createdAt: nowIso,
      date: getLocalDateKey(),
      mode: sess.mode,
      modeLabel: sess.modeLabel,
      level: sess.level,
      category: sess.category,
      totalQuestions,
      answeredCount,
      correctCount,
      wrongCount,
      blankCount,
      accuracyPct,
      scorePct,
      // Eski alanlarla geriye dönük uyumluluk
      correct: correctCount,
      total: totalQuestions,
      pct: accuracyPct,
      durationSeconds: Math.round((Date.now() - sess.startedAt) / 1000),
      items
    });
  }

  saveUserProgress(appState.user.id, p);
  pushProgressToCloud(p);
}

export function bindExamEvents(onRefresh) {
  const modeSel = document.getElementById('exam-mode');
  const lvlSel = document.getElementById('exam-level');
  const catSel = document.getElementById('exam-category');
  const cntSel = document.getElementById('exam-count');

  const syncConfig = () => {
    appState.examConfig = {
      mode: modeSel?.value || 'level',
      level: lvlSel?.value || 'B1',
      category: catSel?.value || 'ALL',
      count: Number(cntSel?.value || 15)
    };
  };

  modeSel?.addEventListener('change', () => {
    syncConfig();
    onRefresh();
  });

  document.getElementById('btn-start-configured-exam')?.addEventListener('click', () => {
    syncConfig();
    if (startNewExamSession()) onRefresh();
  });

  document.querySelectorAll('[data-preset-exam]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = btn.dataset.presetExam;
      if (preset === 'placement') startNewExamSession({ mode: 'placement', count: 20 });
      else if (preset === 'wrong_review') startNewExamSession({ mode: 'wrong_review', count: 15 });
      else startNewExamSession({ mode: 'level', level: preset, category: 'ALL', count: preset === 'B2' ? 20 : 15 });
      onRefresh();
    });
  });

  const sess = appState.examSession;
  if (!sess) return;

  const submitAnswer = (userAns) => {
    const q = sess.questions[sess.index];
    const ok = checkQuestionAnswer(q, userAns);
    sess.answers[q.id] = userAns;
    sess.results[q.id] = ok ? 'correct' : 'wrong';
    onRefresh();
  };

  document.querySelectorAll('[data-option-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const q = sess.questions[sess.index];
      const opt = q.options[Number(btn.dataset.optionIdx)];
      submitAnswer(opt);
    });
  });

  document.querySelectorAll('[data-match-key]').forEach((sel) => {
    sel.addEventListener('change', () => {
      sess.matchingDraft = { ...(sess.matchingDraft || {}), [sel.dataset.matchKey]: sel.value };
    });
  });

  document.getElementById('btn-match-submit')?.addEventListener('click', () => {
    const q = sess.questions[sess.index];
    const draft = sess.matchingDraft || {};
    const leftKeys = Object.keys(q.correctAnswer || {});
    if (leftKeys.some((k) => !draft[k])) {
      showToast('Lütfen tüm satırlar için bir eşleştirme seçin veya boş bırakın.', 'warn');
      return;
    }
    submitAnswer({ ...draft });
  });

  document.querySelectorAll('[data-order-word]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sess.orderingDraft = [...(sess.orderingDraft || []), btn.dataset.orderWord];
      onRefresh();
    });
  });

  document.getElementById('btn-order-clear')?.addEventListener('click', () => {
    sess.orderingDraft = [];
    onRefresh();
  });

  document.getElementById('btn-order-submit')?.addEventListener('click', () => {
    submitAnswer((sess.orderingDraft || []).join(' '));
  });

  document.getElementById('short-answer-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const val = document.getElementById('short-answer-input')?.value || '';
    if (!val.trim()) return;
    submitAnswer(val);
  });

  document.getElementById('btn-skip-blank')?.addEventListener('click', () => {
    const q = sess.questions[sess.index];
    sess.answers[q.id] = null;
    sess.results[q.id] = 'blank';
    onRefresh();
  });

  document.getElementById('btn-play-q-audio')?.addEventListener('click', () => {
    const q = sess.questions[sess.index];
    speakTurkish(q.subPrompt, {
      rate: 0.95,
      onError: (msg) => showToast(msg, 'warn')
    });
  });

  document.getElementById('btn-play-q-slow')?.addEventListener('click', () => {
    const q = sess.questions[sess.index];
    speakTurkish(q.subPrompt, {
      rate: 0.72,
      onError: (msg) => showToast(msg, 'warn')
    });
  });

  document.getElementById('btn-next-question')?.addEventListener('click', () => {
    if (sess.index + 1 < sess.questions.length) {
      sess.index++;
      sess.orderingDraft = [];
      sess.matchingDraft = {};
    } else {
      finalizeAndSaveExam(sess);
    }
    onRefresh();
  });

  document.getElementById('btn-exit-exam')?.addEventListener('click', () => {
    // Sınav tamamlanmadan sonuç kaydedilmez!
    appState.examSession = null;
    onRefresh();
  });

  document.getElementById('btn-retry-exam')?.addEventListener('click', () => {
    startNewExamSession();
    onRefresh();
  });

  document.getElementById('btn-back-exams')?.addEventListener('click', () => {
    appState.examSession = null;
    onRefresh();
  });
}
