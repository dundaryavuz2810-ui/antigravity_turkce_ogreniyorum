import { LEVELS } from '../data/categories.js';
import { VOCAB_CARDS } from '../data/vocabData.js';
import { speakTurkish } from '../services/speechService.js';
import { saveUserProgress } from '../services/storageService.js';
import { appState, escapeHtml, showToast } from './state.js';

export function renderVocab() {
  const filter = appState.vocabLevelFilter;
  const statusMap = appState.progress?.vocabStatus || {};
  const list = filter === 'ALL' ? VOCAB_CARDS : VOCAB_CARDS.filter((w) => w.level === filter);
  const learnedCount = VOCAB_CARDS.filter((w) => statusMap[w.id] === 'learned').length;

  return `
    <div class="card">
      <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.75rem;">
        <div>
          <span class="badge badge-primary">Günlük 15 Dakika Kelime Hedefi</span>
          <h2 class="section-title" style="margin-top:0.35rem;">Kelime Kartları ve Örnek Cümleler</h2>
          <p class="muted" style="margin:0;">Öğrenilen kelime sayısı: <strong>${learnedCount} / ${VOCAB_CARDS.length}</strong> (yalnızca sizin hesabınızda saklanır)</p>
        </div>
        <div class="tab-row">
          <button type="button" class="tab-pill ${filter === 'ALL' ? 'active' : ''}" data-vocab-filter="ALL">Tümü</button>
          ${LEVELS.map((l) => `
            <button type="button" class="tab-pill ${filter === l ? 'active' : ''}" data-vocab-filter="${l}">${l}</button>
          `).join('')}
        </div>
      </div>
    </div>

    <div class="grid-2">
      ${list.map((w) => {
        const st = statusMap[w.id] || 'new';
        return `
          <article class="card card-compact">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; margin-bottom:0.4rem;">
              <div>
                <span class="badge badge-accent">${w.level}</span>
                <span class="badge">${escapeHtml(w.category)}</span>
              </div>
              <span class="badge ${st === 'learned' ? 'badge-primary' : st === 'review' ? 'badge-warn' : ''}">
                ${st === 'learned' ? '✓ Öğrendim' : st === 'review' ? '↻ Tekrar Edilecek' : 'Yeni'}
              </span>
            </div>

            <h3 style="margin:0.25rem 0; font-size:1.15rem;">${escapeHtml(w.word)}</h3>
            <p style="margin:0.25rem 0; font-size:0.9rem;">${escapeHtml(w.meaning)}</p>
            <p class="muted" style="margin:0.35rem 0 0.7rem; font-style:italic;">"${escapeHtml(w.example)}"</p>

            <div style="display:flex; gap:0.45rem; flex-wrap:wrap;">
              <button type="button" class="btn btn-sm btn-outline" data-speak-word="${escapeHtml(w.word)}. ${escapeHtml(w.example)}">🔊 Dinle</button>
              <button type="button" class="btn btn-sm btn-primary" data-vocab-status="learned" data-vocab-id="${w.id}">✓ Öğrendim</button>
              <button type="button" class="btn btn-sm btn-outline" data-vocab-status="review" data-vocab-id="${w.id}">↻ Tekrar Et</button>
            </div>
          </article>
        `;
      }).join('')}
    </div>
  `;
}

export function bindVocabEvents(onRefresh) {
  document.querySelectorAll('[data-vocab-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.vocabLevelFilter = btn.dataset.vocabFilter;
      onRefresh();
    });
  });

  document.querySelectorAll('[data-speak-word]').forEach((btn) => {
    btn.addEventListener('click', () => {
      speakTurkish(btn.dataset.speakWord, { onError: (m) => showToast(m, 'warn') });
    });
  });

  document.querySelectorAll('[data-vocab-status]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.vocabId;
      const st = btn.dataset.vocabStatus;
      appState.progress.vocabStatus[id] = st;
      saveUserProgress(appState.user.id, appState.progress);
      onRefresh();
    });
  });
}
