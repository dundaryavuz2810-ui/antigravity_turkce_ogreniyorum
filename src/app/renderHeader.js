import { LEVELS } from '../data/categories.js';
import { getDailySummary } from '../services/timerService.js';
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
  const paused = appState.timerStatus?.isPaused;
  const fullName = `${user?.firstName || ''} ${user?.lastName || ''}`.trim();

  return `
    <header class="topbar">
      <div class="brand-wrap">
        <div class="brand-logo" aria-hidden="true">TÖ</div>
        <div>
          <p class="brand-title">Türkçe Öğreniyorum</p>
          <p class="brand-sub">A1–B2 Etkileşimli Türkçe Platformu</p>
        </div>
      </div>

      <div class="topbar-right">
        <div class="timer-pill ${paused ? 'paused' : ''}" title="${paused ? escapeHtml(appState.timerStatus.pauseReason) : 'Aktif günlük çalışma sayacı çalışıyor'}">
          <span>${paused ? '⏸️' : '⏱️'}</span>
          <span>${daily.todayMinutes} / ${daily.goalMinutes} dk</span>
          <span class="timer-pill-label">${paused ? '(Duraklatıldı)' : 'Aktif'}</span>
        </div>

        <button
          type="button"
          id="profile-menu-btn"
          class="profile-trigger"
          aria-expanded="${appState.profileMenuOpen ? 'true' : 'false'}"
          aria-haspopup="menu"
          aria-label="Profilim menüsünü aç"
        >
          ${renderAvatarHtml(user)}
          <span class="profile-name-text">${escapeHtml(fullName || user?.username || 'Profilim')}</span>
          <span style="font-size:0.75rem; color:var(--text-muted);">▾</span>
        </button>

        ${appState.profileMenuOpen ? `
          <div class="profile-dropdown" role="menu">
            <div class="profile-dropdown-head">
              <div style="font-weight:700; font-size:0.9rem;">${escapeHtml(fullName)}</div>
              <div class="muted" style="font-size:0.78rem;">@${escapeHtml(user?.username || '')} · Seviye ${escapeHtml(appState.progress?.currentLevel || 'A1')}</div>
            </div>
            <button type="button" class="dropdown-item" data-profile-action="open-profile" role="menuitem">👤 Profilim ve Hesap Ayarları</button>
            <button type="button" class="dropdown-item" data-profile-action="open-progress" role="menuitem">📊 Gelişim ve Sınav Geçmişi</button>
            <button type="button" class="dropdown-item danger" data-profile-action="logout" role="menuitem">🚪 Çıkış Yap</button>
          </div>
        ` : ''}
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
  const compactItems = NAV_ITEMS.slice(0, 5);
  return `
    <nav class="mobile-nav" aria-label="Alt gezinme">
      ${compactItems.map((item) => `
        <button
          type="button"
          class="mobile-nav-btn ${appState.route === item.id ? 'active' : ''}"
          data-nav="${item.id}"
        >
          <span aria-hidden="true" style="font-size:1.1rem;">${item.icon}</span>
          <span>${item.id === 'speaking' ? 'Konuşma' : item.id === 'reading_writing' ? 'Okuma/Yazma' : item.label.replace(' Ana Ekran', 'Ana Ekran')}</span>
        </button>
      `).join('')}
    </nav>
  `;
}
