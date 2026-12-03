import { LEVELS } from '../data/categories.js';
import { getDailySummary } from '../services/timerService.js';
import { computeStudentAssessment } from '../services/assessmentService.js';
import { appState, escapeHtml, renderAvatarHtml } from './state.js';

export const NAV_ITEMS = [
  { id: 'home', label: 'Ana Ekran', icon: '🏠' },
  { id: 'speaking', label: 'Konuşma Akademisi', icon: '🎙️' },
  { id: 'exams', label: 'Sınavlar', icon: '📝' },
  { id: 'listening', label: 'Dinleme', icon: '🎧' },
  { id: 'reading_writing', label: 'Okuma ve Yazma', icon: '📖' },
  { id: 'vocab', label: 'Kelime Çalış', icon: '🃏' },
  { id: 'progress', label: 'İlerleme', icon: '📊' }
];

export function renderTopbarHtml() {
  const user = appState.user;
  const daily = getDailySummary(appState.progress);
  const assessment = computeStudentAssessment(appState.progress);
  const paused = appState.timerStatus?.isPaused;
  const fullName = `${user?.firstName || ''} ${user?.lastName || ''}`.trim();
  const currentLvl = appState.progress?.currentLevel || 'B1';

  return `
    <header class="topbar-wrapper">
      <div class="topbar">
        <div class="brand-wrap">
          <div class="brand-logo" aria-hidden="true">TÖ</div>
          <div>
            <p class="brand-title">Türkçe Öğreniyorum</p>
            <p class="brand-sub">A1–B2 Türkçe Öğrenme Platformu</p>
          </div>
        </div>

        <div class="topbar-right">
          <button
            type="button"
            class="profile-trigger ${appState.route === 'profile' ? 'active' : ''}"
            data-profile-action="open-profile"
            aria-label="Profilim sayfasını aç"
          >
            ${renderAvatarHtml(user)}
            <span class="profile-name-text">${escapeHtml(fullName || 'Profilim')}</span>
          </button>

          <button
            type="button"
            class="btn btn-sm btn-outline"
            data-profile-action="open-profile"
          >
            Profilim
          </button>

          <button
            type="button"
            class="btn btn-sm btn-danger-outline"
            data-profile-action="logout"
            aria-label="Hesaptan çıkış yap"
          >
            Çıkış
          </button>
        </div>
      </div>

      <!-- Mobilde/APK'da ve Web'de üstte her zaman görünen Gelişim & Çalışma Şeridi -->
      <div class="top-progress-strip">
        <div class="top-progress-metrics">
          <span class="timer-pill ${paused ? 'paused' : ''}" title="${paused ? escapeHtml(appState.timerStatus.pauseReason) : 'Aktif çalışma sayacı'}">
            ${paused ? '⏸️' : '⏱️'} ${daily.todayMinutes}/${daily.goalMinutes} dk (%${daily.completionPct})
          </span>
          <span class="badge badge-primary">Seviye: ${escapeHtml(currentLvl)}</span>
          <span class="badge">${assessment.totalSolved} Soru · ${assessment.speakingDone} Konuşma</span>
        </div>

        <div class="top-progress-right">
          <div class="progress-track top-mini-bar" aria-label="Günlük çalışma ilerlemesi">
            <div class="progress-fill" style="width:${daily.completionPct}%;"></div>
          </div>
          <button type="button" class="btn btn-sm btn-outline" data-profile-action="open-progress">
            📊 Gelişim
          </button>
        </div>
      </div>
    </header>
  `;
}

export function renderSidebarHtml() {
  const currentLvl = appState.progress?.currentLevel || 'A1';
  return `
    <aside class="sidebar" aria-label="Ana menü">
      <nav class="nav-list">
        ${NAV_ITEMS.map((item) => `
          <button
            type="button"
            class="nav-btn ${appState.route === item.id ? 'active' : ''}"
            data-nav="${item.id}"
          >
            <span aria-hidden="true">${item.icon}</span>
            <span>${item.label}</span>
          </button>
        `).join('')}
      </nav>

      <div class="sidebar-level-box">
        <div class="form-label" style="margin-bottom:0.4rem;">Aktif Çalışma Seviyesi</div>
        <div style="display:grid; grid-template-columns:repeat(4,1fr); gap:0.35rem;">
          ${LEVELS.map((lvl) => `
            <button
              type="button"
              class="btn btn-sm ${currentLvl === lvl ? 'btn-primary' : 'btn-outline'}"
              data-set-level="${lvl}"
              style="padding:0.35rem 0;"
            >${lvl}</button>
          `).join('')}
        </div>
      </div>
    </aside>
  `;
}

export function renderMobileNavHtml() {
  const mobileItems = [
    { id: 'home', label: 'Ana', icon: '🏠' },
    { id: 'speaking', label: 'Konuşma', icon: '🎙️' },
    { id: 'exams', label: 'Sınav', icon: '📝' },
    { id: 'listening', label: 'Dinleme', icon: '🎧' },
    { id: 'reading_writing', label: 'Okuma', icon: '📖' },
    { id: 'progress', label: 'Gelişim', icon: '📊' }
  ];
  return `
    <nav class="mobile-nav" aria-label="Alt gezinme">
      ${mobileItems.map((item) => `
        <button
          type="button"
          class="mobile-nav-btn ${appState.route === item.id ? 'active' : ''}"
          data-nav="${item.id}"
        >
          <span aria-hidden="true" style="font-size:1.05rem;">${item.icon}</span>
          <span>${item.label}</span>
        </button>
      `).join('')}
    </nav>
  `;
}
