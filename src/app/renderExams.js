import { CATEGORIES, LEVELS } from '../data/categories.js';
import { getSvgMarkup } from '../data/svgGallery.js';
import {
  buildExamSessionQuestions,
  checkQuestionAnswer,
  getValidationReport
} from '../services/questionService.js';
import { speakTurkish } from '../services/speechService.js';
import { getLocalDateKey, saveUserProgress } from '../services/storageService.js';
import { appState, escapeHtml, showToast } from './state.js';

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
    showToast('Bu filtreye uygun soru bulunamadı. Yanlış tekrar listesi boşsa yeni sorular çözün.', 'warn');
    return false;
  }

  appState.examSession = {
    mode: cfg.mode,
    level: cfg.mode === 'placement' ? 'Genel' : cfg.level,
    modeLabel:
      cfg.mode === 'placement'
        ? 'Genel Seviye Belirleme'
        : cfg.mode === 'wrong_review'
          ? 'Yanlışlardan Tekrar'
          : cfg.mode === 'topic'
            ? `${cfg.level} · ${cfg.category}`
            : `${cfg.level} Seviye Sınavı`,
    questions,
    index: 0,
    answers: {},
    results: {},
    orderingDraft: [],
    startedAt: Date.now(),
    finished: false
  };
  return true;
}

export function renderExams() {
  if (appState.examSession) {
    return appState.examSession.finished ? renderExamSummary() : renderExamRunner();
  }

  const report = getValidationReport();
  const cfg = appState.examConfig;
  const wrongCount = (appState.progress?.wrongQuestionIds || []).length;

  return `
    <div class="card">
      <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.75rem;">
        <div>
          <span class="badge badge-primary">10.000 Doğrulanmış Soru Havuzu</span>
          <h2 class="section-title" style="margin-top:0.35rem;">Sınav Merkezi</h2>
          <p class="muted" style="margin:0;">A1 (1.000), A2 (1.000), B1 (3.000) ve B2 (5.000) sorularından tekrar etmeyen akıllı seçki.</p>
        </div>
        ${report ? `
          <div style="font-size:0.82rem; color:var(--text-muted); text-align:right;">
            <div><strong>Toplam:</strong> ${report.total.toLocaleString('tr-TR')} soru</div>
            <div>A1: ${report.counts.A1} · A2: ${report.counts.A2} · B1: ${report.counts.B1} · B2: ${report.counts.B2}</div>
          </div>
        ` : ''}
      </div>
    </div>

    <div class="grid-2">
      <section class="card">
        <h3 class="section-title">Sınavını Özelleştir ve Başlat</h3>
        <div class="form-group">
          <label class="form-label" for="exam-mode">Sınav Türü</label>
          <select id="exam-mode" class="select">
            <option value="level" ${cfg.mode === 'level' ? 'selected' : ''}>Seviye Bazlı Sınav</option>
            <option value="topic" ${cfg.mode === 'topic' ? 'selected' : ''}>Konu Bazlı Sınav (30 Kategori)</option>
            <option value="placement" ${cfg.mode === 'placement' ? 'selected' : ''}>Genel Seviye Belirleme (A1–B2 Karma)</option>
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
        <h3 class="section-title">Hızlı Sınav Modları (B1–B2 Odaklı)</h3>
        <div style="display:grid; gap:0.6rem;">
          <button type="button" class="btn btn-outline" style="justify-content:space-between;" data-preset-exam="B1">
            <span>📘 B1 Orta Seviye (15 Soru — 3.000 soruluk havuz)</span><span>Başlat →</span>
          </button>
          <button type="button" class="btn btn-outline" style="justify-content:space-between;" data-preset-exam="B2">
            <span>🎓 B2 İleri-Orta (20 Soru — 5.000 soruluk havuz)</span><span>Başlat →</span>
          </button>
          <button type="button" class="btn btn-outline" style="justify-content:space-between;" data-preset-exam="placement">
            <span>🧭 Genel Seviye Belirleme (20 Soru — A1–B2)</span><span>Başlat →</span>
          </button>
          <button type="button" class="btn btn-outline" style="justify-content:space-between;" data-preset-exam="wrong_review" ${wrongCount === 0 ? 'disabled' : ''}>
            <span>🔁 Yanlış Sorulardan Tekrar (${wrongCount} soru kayıtlı)</span><span>Başlat →</span>
          </button>
        </div>
      </section>
    </div>
  `;
}

function renderExamRunner() {
  const sess = appState.examSession;
  const q = sess.questions[sess.index];
  const answered = sess.answers[q.id];
  const isChecked = answered !== undefined;
  const isCorrect = sess.results[q.id] === true;
  const progressPct = Math.round(((sess.index + 1) / sess.questions.length) * 100);

  return `
    <div class="card">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.65rem;">
        <div>
          <span class="badge badge-primary">${escapeHtml(q.level)}</span>
          <span class="badge">${escapeHtml(q.category)}</span>
          <span class="badge">Zorluk: ${q.difficulty || 1}/5</span>
        </div>
        <div style="display:flex; align-items:center; gap:0.6rem;">
          <strong style="font-size:0.9rem;">Soru ${sess.index + 1} / ${sess.questions.length}</strong>
          <button type="button" id="btn-exit-exam" class="btn btn-sm btn-outline">Sınavdan Çık</button>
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
        <div style="display:flex; align-items:center; gap:0.75rem; padding:0.75rem; background:var(--accent-soft); border-radius:10px; margin-bottom:0.85rem;">
          <button type="button" id="btn-play-q-audio" class="btn btn-sm btn-accent">🔊 Sesli Dinle (TR)</button>
          <span class="muted" style="font-size:0.84rem;">Cümleyi dinleyin; gerekirse yavaş mod için tekrar tıklayın.</span>
        </div>
      ` : ''}

      <h3 style="font-size:1.1rem; white-space:pre-line; margin:0 0 0.9rem 0;">${escapeHtml(q.prompt)}</h3>

      ${renderQuestionInput(q, answered, isChecked, sess)}

      ${isChecked ? `
        <div style="margin-top:1rem; padding:0.9rem; border-radius:12px; background:${isCorrect ? 'var(--success-soft)' : 'var(--danger-soft)'};">
          <div style="font-weight:800; color:${isCorrect ? '#14532d' : '#7f1d1d'};">
            ${isCorrect ? '✅ Doğru Cevap!' : `❌ Yanlış. Doğru cevap: "${escapeHtml(String(q.correctAnswer))}"`}
          </div>
          <div style="margin-top:0.35rem; font-size:0.9rem;">${escapeHtml(q.explanation)}</div>
          <div class="muted" style="margin-top:0.3rem; font-size:0.8rem;">Kazanım: ${escapeHtml(q.learningOutcome)}</div>
        </div>
        <div style="display:flex; justify-content:flex-end; margin-top:0.9rem;">
          <button type="button" id="btn-next-question" class="btn btn-primary">
            ${sess.index + 1 < sess.questions.length ? 'Sonraki Soru →' : 'Sınavı Bitir ve Sonucu Gör'}
          </button>
        </div>
      ` : ''}
    </div>
  `;
}

function renderQuestionInput(q, answered, isChecked, sess) {
  if (q.type === 'ordering') {
    const draft = isChecked ? [] : sess.orderingDraft || [];
    const builtSentence = isChecked ? String(answered || '') : draft.join(' ');
    return `
      <div style="padding:0.75rem; background:var(--surface-muted); border-radius:10px; min-height:48px; margin-bottom:0.75rem; font-weight:700;">
        ${builtSentence ? escapeHtml(builtSentence) : '<span class="muted">Aşağıdaki kelimelere sırayla tıklayarak cümleyi oluşturun...</span>'}
      </div>
      <div style="display:flex; flex-wrap:wrap; gap:0.45rem; margin-bottom:0.85rem;">
        ${(q.options || []).map((word, idx) => {
          const used = draft.includes(word) && draft.filter((w) => w === word).length >= q.options.filter((o) => o === word).length;
          return `<button type="button" class="word-chip ${used ? 'selected' : ''}" data-order-word="${escapeHtml(word)}" ${isChecked || used ? 'disabled' : ''}>${escapeHtml(word)}</button>`;
        }).join('')}
      </div>
      ${!isChecked ? `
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
        <input id="short-answer-input" class="input" type="text" placeholder="Türkçe cevabınızı yazın..." value="${isChecked ? escapeHtml(answered) : ''}" ${isChecked ? 'disabled' : ''} style="flex:1; min-width:220px;" />
        ${!isChecked ? `<button type="submit" class="btn btn-primary">Kontrol Et</button>` : ''}
      </form>
    `;
  }

  return `
    <div style="display:grid; gap:0.55rem;">
      ${q.options.map((opt, idx) => {
        const letter = ['A', 'B', 'C', 'D', 'E'][idx] || String(idx + 1);
        let cls = 'option-btn';
        if (isChecked) {
          if (opt === q.correctAnswer) cls += ' correct';
          else if (opt === answered) cls += ' wrong';
        }
        return `
          <button type="button" class="${cls}" data-option-idx="${idx}" ${isChecked ? 'disabled' : ''}>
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
  const total = sess.questions.length;
  const correct = Object.values(sess.results).filter(Boolean).length;
  const pct = Math.round((correct / Math.max(1, total)) * 100);
  const wrongQs = sess.questions.filter((q) => sess.results[q.id] === false);

  return `
    <div class="card">
      <span class="badge badge-primary">${escapeHtml(sess.modeLabel)}</span>
      <h2 class="section-title" style="margin-top:0.35rem;">Sınav Tamamlandı!</h2>
      <div class="grid-3" style="margin:0.85rem 0;">
        <div class="card card-compact" style="background:var(--surface-muted);">
          <div class="muted">Doğru Sayısı</div>
          <div style="font-size:1.4rem; font-weight:800; color:var(--primary);">${correct} / ${total}</div>
        </div>
        <div class="card card-compact" style="background:var(--surface-muted);">
          <div class="muted">Başarı Oranı</div>
          <div style="font-size:1.4rem; font-weight:800; color:var(--accent);">%${pct}</div>
        </div>
        <div class="card card-compact" style="background:var(--surface-muted);">
          <div class="muted">Yanlış Sayısı</div>
          <div style="font-size:1.4rem; font-weight:800;">${wrongQs.length}</div>
        </div>
      </div>

      ${wrongQs.length > 0 ? `
        <h3 class="section-title">Yanlış Yapılan Sorular ve Açıklamaları</h3>
        <div style="display:grid; gap:0.55rem; max-height:280px; overflow-y:auto; margin-bottom:1rem;">
          ${wrongQs.map((q) => `
            <div style="padding:0.7rem; background:var(--surface-muted); border-radius:10px; border-left:4px solid var(--danger);">
              <div style="font-weight:700; font-size:0.9rem;">${escapeHtml(q.prompt)}</div>
              <div style="font-size:0.84rem; color:#14532d;">Doğru Cevap: <strong>${escapeHtml(String(q.correctAnswer))}</strong></div>
              <div class="muted" style="font-size:0.82rem;">${escapeHtml(q.explanation)}</div>
            </div>
          `).join('')}
        </div>
      ` : `<p style="color:#14532d; font-weight:700;">Harika! Bu sınavdaki tüm soruları doğru yanıtladınız.</p>`}

      <div style="display:flex; gap:0.65rem; flex-wrap:wrap;">
        <button type="button" id="btn-retry-exam" class="btn btn-primary">Yeni Sınav Başlat</button>
        <button type="button" id="btn-back-exams" class="btn btn-outline">Sınav Merkezine Dön</button>
      </div>
    </div>
  `;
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
    sess.results[q.id] = ok;

    const p = appState.progress;
    if (!p.answeredIds.includes(q.id)) p.answeredIds.push(q.id);
    p.totalAnswered = Math.max(p.totalAnswered || 0, p.answeredIds.length);
    if (!ok) {
      if (!p.wrongQuestionIds.includes(q.id)) p.wrongQuestionIds.push(q.id);
    } else {
      p.wrongQuestionIds = p.wrongQuestionIds.filter((id) => id !== q.id);
    }
    saveUserProgress(appState.user.id, p);
    onRefresh();
  };

  document.querySelectorAll('[data-option-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const q = sess.questions[sess.index];
      const opt = q.options[Number(btn.dataset.optionIdx)];
      submitAnswer(opt);
    });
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

  document.getElementById('btn-play-q-audio')?.addEventListener('click', () => {
    const q = sess.questions[sess.index];
    speakTurkish(q.subPrompt, {
      onError: (msg) => showToast(msg, 'warn')
    });
  });

  document.getElementById('btn-next-question')?.addEventListener('click', () => {
    if (sess.index + 1 < sess.questions.length) {
      sess.index++;
      sess.orderingDraft = [];
    } else {
      sess.finished = true;
      const total = sess.questions.length;
      const correct = Object.values(sess.results).filter(Boolean).length;
      const pct = Math.round((correct / Math.max(1, total)) * 100);
      appState.progress.exams.push({
        date: getLocalDateKey(),
        mode: sess.mode,
        modeLabel: sess.modeLabel,
        level: sess.level,
        correct,
        total,
        pct,
        durationSeconds: Math.round((Date.now() - sess.startedAt) / 1000)
      });
      saveUserProgress(appState.user.id, appState.progress);
    }
    onRefresh();
  });

  document.getElementById('btn-exit-exam')?.addEventListener('click', () => {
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
