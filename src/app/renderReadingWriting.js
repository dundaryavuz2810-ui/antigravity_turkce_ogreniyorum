import { READING_PASSAGES, WRITING_TASKS } from '../data/readingWritingData.js';
import { speakTurkish } from '../services/speechService.js';
import { evaluateWritingSubmission } from '../services/writingService.js';
import { getLocalDateKey, saveUserProgress } from '../services/storageService.js';
import { appState, escapeHtml, showToast } from './state.js';

export function renderReadingWriting() {
  const tab = appState.rwTab;
  return `
    <div class="card">
      <span class="badge badge-primary">Okuma ve Yazma Atölyesi</span>
      <h2 class="section-title" style="margin-top:0.35rem;">Metin Yorumlama ve Yazma Geri Bildirimi</h2>
      <div class="tab-row" style="margin-top:0.75rem;">
        <button type="button" class="tab-pill ${tab === 'reading' ? 'active' : ''}" data-rw-tab="reading">📖 Okuma Anlama (${READING_PASSAGES.length})</button>
        <button type="button" class="tab-pill ${tab === 'writing' ? 'active' : ''}" data-rw-tab="writing">✍️ Yazma Çalışmaları (${WRITING_TASKS.length})</button>
      </div>
    </div>

    ${tab === 'reading' ? renderReadingView() : renderWritingView()}
  `;
}

function renderReadingView() {
  const active = READING_PASSAGES.find((p) => p.id === appState.activeReadingId) || READING_PASSAGES[0];
  const doneSet = new Set(appState.progress?.readingCompleted || []);

  return `
    <div class="grid-2">
      <section class="card">
        <h3 class="section-title">Okuma Metinleri</h3>
        <div style="display:grid; gap:0.5rem;">
          ${READING_PASSAGES.map((p) => `
            <button type="button" class="btn btn-sm ${p.id === active.id ? 'btn-primary' : 'btn-outline'}" style="justify-content:space-between; text-align:left;" data-select-reading="${p.id}">
              <span>${escapeHtml(p.title)}</span>
              <span class="badge">${doneSet.has(p.id) ? '✓ ' : ''}${p.level} · ${escapeHtml(p.genre)}</span>
            </button>
          `).join('')}
        </div>
      </section>

      <section class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
          <span class="badge badge-accent">${active.level} · ${escapeHtml(active.genre)}</span>
          <button type="button" id="btn-read-aloud" class="btn btn-sm btn-outline">🔊 Metni Sesli Dinle</button>
        </div>
        <h3 class="section-title" style="margin-top:0.45rem;">${escapeHtml(active.title)}</h3>
        <div style="padding:0.9rem; background:var(--surface-muted); border-left:4px solid var(--primary); border-radius:8px; margin:0.65rem 0 1rem; font-size:0.95rem;">
          ${escapeHtml(active.text)}
        </div>

        <div style="display:grid; gap:0.8rem;">
          ${active.questions.map((q, qi) => {
            const chosen = appState.readingAnswers[qi];
            return `
              <div style="padding:0.75rem; background:var(--surface-muted); border-radius:10px;">
                <div style="font-weight:700; margin-bottom:0.45rem;">${qi + 1}. ${escapeHtml(q.prompt)}</div>
                <div style="display:grid; gap:0.35rem;">
                  ${q.options.map((opt) => {
                    let cls = 'option-btn';
                    if (appState.readingSubmitted) {
                      if (opt === q.answer) cls += ' correct';
                      else if (opt === chosen) cls += ' wrong';
                    }
                    return `
                      <button type="button" class="${cls}" style="padding:0.55rem 0.75rem; ${!appState.readingSubmitted && chosen === opt ? 'border-color:var(--primary); background:#f0fdfa;' : ''}" data-rd-q="${qi}" data-rd-opt="${escapeHtml(opt)}" ${appState.readingSubmitted ? 'disabled' : ''}>
                        <span>${escapeHtml(opt)}</span>
                      </button>
                    `;
                  }).join('')}
                </div>
                ${appState.readingSubmitted ? `<div class="muted" style="margin-top:0.35rem; font-size:0.82rem;">${escapeHtml(q.explanation)}</div>` : ''}
              </div>
            `;
          }).join('')}
        </div>

        <div style="margin-top:0.85rem;">
          <button type="button" id="btn-submit-reading" class="btn btn-primary" ${appState.readingSubmitted ? 'disabled' : ''}>Cevapları Kontrol Et</button>
        </div>
      </section>
    </div>
  `;
}

function renderWritingView() {
  const active = WRITING_TASKS.find((w) => w.id === appState.activeWritingTaskId) || WRITING_TASKS[0];
  const fb = appState.writingFeedback;
  const submissions = appState.progress?.writingSubmissions || [];

  return `
    <div class="grid-2">
      <section class="card">
        <h3 class="section-title">Yazma Görevleri</h3>
        <div style="display:grid; gap:0.45rem;">
          ${WRITING_TASKS.map((t) => `
            <button type="button" class="btn btn-sm ${t.id === active.id ? 'btn-primary' : 'btn-outline'}" style="justify-content:space-between; text-align:left;" data-select-writing="${t.id}">
              <span>${escapeHtml(t.typeLabel)}: ${escapeHtml(t.title)}</span>
              <span class="badge">${t.level}</span>
            </button>
          `).join('')}
        </div>

        ${submissions.length > 0 ? `
          <h4 style="margin:1rem 0 0.45rem;">Kaydedilen Yazılarım (${submissions.length})</h4>
          <div style="display:grid; gap:0.4rem; max-height:190px; overflow-y:auto;">
            ${[...submissions].reverse().slice(0, 6).map((s) => `
              <div style="padding:0.5rem 0.65rem; background:var(--surface-muted); border-radius:8px; font-size:0.82rem;">
                <strong>${escapeHtml(s.title)}</strong> <span class="muted">(${s.wordCount} kelime · ${escapeHtml(s.date)})</span>
              </div>
            `).join('')}
          </div>
        ` : ''}
      </section>

      <section class="card">
        <span class="badge badge-accent">${active.level} · ${escapeHtml(active.typeLabel)} · Hedef: En az ${active.minWords} kelime</span>
        <h3 class="section-title" style="margin-top:0.4rem;">${escapeHtml(active.title)}</h3>
        <p style="font-size:0.95rem;">${escapeHtml(active.prompt)}</p>

        <div style="background:var(--surface-muted); padding:0.7rem; border-radius:10px; margin-bottom:0.75rem; font-size:0.84rem;">
          <strong>Başlangıç Kalıpları:</strong> ${active.starters.map((s) => `"${escapeHtml(s)}"`).join(' · ')}
        </div>

        <textarea id="writing-draft-input" class="textarea" style="min-height:170px;" placeholder="Türkçe metninizi buraya yazın...">${escapeHtml(appState.writingDraft)}</textarea>

        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:0.55rem; flex-wrap:wrap; gap:0.5rem;">
          <span id="writing-word-counter" class="muted">Kelime sayısı: ${(appState.writingDraft.trim() ? appState.writingDraft.trim().split(/\s+/).length : 0)} / ${active.minWords}</span>
          <button type="button" id="btn-evaluate-writing" class="btn btn-primary">Kaydet ve Geri Bildirim Al</button>
        </div>

        ${fb ? `
          <div style="margin-top:0.9rem; padding:0.85rem; border-radius:10px; background:var(--surface-muted); border:1px solid var(--border);">
            <div style="display:flex; gap:0.5rem; flex-wrap:wrap; margin-bottom:0.45rem;">
              <span class="badge ${fb.meetsLength ? 'badge-primary' : 'badge-warn'}">${fb.wordCount} kelime</span>
              <span class="badge">${fb.sentenceCount} cümle</span>
              <span class="badge">Bağlaç: ${fb.usedConnectors.length}</span>
            </div>
            ${fb.issues.length > 0 ? `
              <div style="color:#991b1b; font-size:0.88rem; margin-bottom:0.45rem;">
                <strong>Dikkat Edilecek Noktalar:</strong>
                <ul style="margin:0.2rem 0 0 1.1rem; padding:0;">${fb.issues.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>
              </div>
            ` : `<div style="color:#14532d; font-weight:700; font-size:0.88rem; margin-bottom:0.45rem;">✅ Temel yazım ve noktalama kuralları düzenli görünüyor!</div>`}
            <div style="font-size:0.88rem;">
              <strong>Gelişim Önerileri:</strong>
              <ul style="margin:0.2rem 0 0 1.1rem; padding:0;">${fb.suggestions.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul>
            </div>
          </div>
        ` : ''}
      </section>
    </div>
  `;
}

export function bindReadingWritingEvents(onRefresh) {
  document.querySelectorAll('[data-rw-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.rwTab = btn.dataset.rwTab;
      onRefresh();
    });
  });

  document.querySelectorAll('[data-select-reading]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.activeReadingId = btn.dataset.selectReading;
      appState.readingAnswers = {};
      appState.readingSubmitted = false;
      onRefresh();
    });
  });

  document.getElementById('btn-read-aloud')?.addEventListener('click', () => {
    const active = READING_PASSAGES.find((p) => p.id === appState.activeReadingId) || READING_PASSAGES[0];
    speakTurkish(active.text, { onError: (m) => showToast(m, 'warn') });
  });

  document.querySelectorAll('[data-rd-q]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.readingAnswers[Number(btn.dataset.rdQ)] = btn.dataset.rdOpt;
      onRefresh();
    });
  });

  document.getElementById('btn-submit-reading')?.addEventListener('click', () => {
    const active = READING_PASSAGES.find((p) => p.id === appState.activeReadingId) || READING_PASSAGES[0];
    appState.readingSubmitted = true;
    if (!appState.progress.readingCompleted.includes(active.id)) {
      appState.progress.readingCompleted.push(active.id);
      saveUserProgress(appState.user.id, appState.progress);
    }
    const correct = active.questions.filter((q, i) => appState.readingAnswers[i] === q.answer).length;
    showToast(`Okuma anlama tamamlandı: ${correct}/${active.questions.length} doğru.`, 'success');
    onRefresh();
  });

  document.querySelectorAll('[data-select-writing]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.activeWritingTaskId = btn.dataset.selectWriting;
      appState.writingFeedback = null;
      onRefresh();
    });
  });

  document.getElementById('writing-draft-input')?.addEventListener('input', (e) => {
    appState.writingDraft = e.target.value;
    const active = WRITING_TASKS.find((w) => w.id === appState.activeWritingTaskId) || WRITING_TASKS[0];
    const cnt = appState.writingDraft.trim() ? appState.writingDraft.trim().split(/\s+/).length : 0;
    const el = document.getElementById('writing-word-counter');
    if (el) el.textContent = `Kelime sayısı: ${cnt} / ${active.minWords}`;
  });

  document.getElementById('btn-evaluate-writing')?.addEventListener('click', () => {
    const active = WRITING_TASKS.find((w) => w.id === appState.activeWritingTaskId) || WRITING_TASKS[0];
    const txt = (document.getElementById('writing-draft-input')?.value || appState.writingDraft).trim();
    if (!txt) {
      showToast('Lütfen önce yazma alanına metninizi yazın.', 'warn');
      return;
    }
    appState.writingDraft = txt;
    const fb = evaluateWritingSubmission(active, txt);
    appState.writingFeedback = fb;
    appState.progress.writingSubmissions.push({
      taskId: active.id,
      level: active.level,
      title: active.title,
      content: txt,
      wordCount: fb.wordCount,
      date: getLocalDateKey()
    });
    saveUserProgress(appState.user.id, appState.progress);
    showToast('Yazma çalışmanız değerlendirildi ve hesabınıza kaydedildi.', 'success');
    onRefresh();
  });
}
