import { appState, showToast } from './app/state.js';
import { getCurrentUser, logoutStudent, syncSessionFromCloud } from './services/authService.js';
import {
  loadUserProgress,
  saveUserProgress,
  pushProgressToCloud,
  hasPendingCloudSync,
  inspectLegacyData,
  importLegacyIntoProgress,
  clearLegacyData
} from './services/storageService.js';
import { loadAllQuestionBanks } from './services/questionService.js';
import { ActiveStudyTimer } from './services/timerService.js';
import { renderAuth } from './app/renderAuth.js';
import { renderTopbarHtml, renderSidebarHtml, renderMobileNavHtml } from './app/renderHeader.js';
import { renderHome } from './app/renderHome.js';
import { renderProfile, bindProfileEvents } from './app/renderProfile.js';
import { renderExams, bindExamEvents, startNewExamSession } from './app/renderExams.js';
import { renderSpeakingAcademy, bindSpeakingEvents } from './app/renderSpeakingAcademy.js';
import { renderListening, bindListeningEvents } from './app/renderListening.js';
import { renderReadingWriting, bindReadingWritingEvents } from './app/renderReadingWriting.js';
import { renderVocab, bindVocabEvents } from './app/renderVocab.js';
import { renderProgress, bindProgressEvents } from './app/renderProgress.js';

const rootEl = document.getElementById('app');

function routeToBucket(route) {
  if (route === 'vocab') return 'vocab';
  if (route === 'speaking') return 'speaking';
  if (route === 'listening' || route === 'reading_writing') return 'listening_reading';
  return 'grammar';
}

const studyTimer = new ActiveStudyTimer({
  onMinuteTick: (progress) => {
    if (appState.user) {
      saveUserProgress(appState.user.id, progress);
    }
    renderApp();
  },
  onStateChange: (status) => {
    appState.timerStatus = status;
    const pill = document.querySelector('.timer-pill');
    if (pill) {
      renderApp();
    }
  },
  onGoalReached: () => {
    showToast('Tebrikler! Bugünkü 60 dakikalık Türkçe çalışma hedefini tamamladın!', 'success', 7000);
  }
});

function navigateTo(nextRoute) {
  appState.route = nextRoute;
  appState.profileMenuOpen = false;
  studyTimer.setBucket(routeToBucket(nextRoute));
  renderApp();
}

function initializeUserSession(user) {
  appState.user = user;
  appState.progress = loadUserProgress(user.id, 'B1');
  appState.legacyData = inspectLegacyData();
  appState.route = 'home';
  studyTimer.setBucket(routeToBucket('home'));
  studyTimer.start(() => appState.progress);
  renderApp();
}

function renderMainSection() {
  if (appState.bankStatus.loading && appState.route === 'exams') {
    return `<div class="card"><h2 class="section-title">Soru Havuzu Yükleniyor...</h2><p class="muted">10.000 doğrulanmış soru hazırlanıyor, lütfen bekleyin.</p></div>`;
  }
  switch (appState.route) {
    case 'speaking':
      return renderSpeakingAcademy();
    case 'exams':
      return renderExams();
    case 'listening':
      return renderListening();
    case 'reading_writing':
      return renderReadingWriting();
    case 'vocab':
      return renderVocab();
    case 'progress':
      return renderProgress();
    case 'profile':
      return renderProfile();
    case 'home':
    default:
      return renderHome();
  }
}

function bindMainSectionEvents() {
  switch (appState.route) {
    case 'speaking':
      bindSpeakingEvents(renderApp);
      break;
    case 'exams':
      bindExamEvents(renderApp);
      break;
    case 'listening':
      bindListeningEvents(renderApp);
      break;
    case 'reading_writing':
      bindReadingWritingEvents(renderApp);
      break;
    case 'vocab':
      bindVocabEvents(renderApp);
      break;
    case 'progress':
      bindProgressEvents(() => navigateTo('exams'), renderApp);
      break;
    case 'profile':
      bindProfileEvents(renderApp);
      break;
    default:
      break;
  }
}

function bindShellEvents() {
  document.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      navigateTo(btn.dataset.nav);
    });
  });

  document.querySelectorAll('[data-set-level]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.progress.currentLevel = btn.dataset.setLevel;
      appState.examConfig.level = btn.dataset.setLevel;
      saveUserProgress(appState.user.id, appState.progress);
      renderApp();
    });
  });

  document.getElementById('profile-menu-btn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    appState.profileMenuOpen = !appState.profileMenuOpen;
    renderApp();
  });

  document.querySelectorAll('[data-profile-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const act = btn.dataset.profileAction;
      appState.profileMenuOpen = false;
      if (act === 'open-profile') navigateTo('profile');
      else if (act === 'open-progress') navigateTo('progress');
      else if (act === 'logout') {
        studyTimer.stop();
        logoutStudent();
        appState.user = null;
        appState.progress = null;
        appState.examSession = null;
        renderApp();
      }
    });
  });

  document.querySelectorAll('[data-home-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const act = btn.dataset.homeAction;
      if (act === 'import-legacy' && appState.legacyData?.raw) {
        importLegacyIntoProgress(appState.progress, appState.legacyData.raw);
        clearLegacyData();
        appState.legacyData = null;
        saveUserProgress(appState.user.id, appState.progress);
        showToast('Önceki çalışmalarınız hesabınıza aktarıldı.', 'success');
        renderApp();
      } else if (act === 'dismiss-legacy') {
        clearLegacyData();
        appState.legacyData = null;
        renderApp();
      } else if (act === 'quick-b1b2') {
        appState.progress.currentLevel = 'B1';
        saveUserProgress(appState.user.id, appState.progress);
        navigateTo('speaking');
      }
    });
  });

  document.querySelectorAll('[data-quick-exam]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lvl = btn.dataset.quickExam;
      if (startNewExamSession({ mode: 'level', level: lvl, category: 'ALL', count: 15 })) {
        navigateTo('exams');
      }
    });
  });
}

function renderApp() {
  if (!rootEl) return;

  if (!appState.user) {
    studyTimer.stop();
    renderAuth(rootEl, initializeUserSession);
    return;
  }

  rootEl.innerHTML = `
    <div class="app-shell">
      ${renderTopbarHtml()}
      <div class="workspace">
        ${renderSidebarHtml()}
        <main class="main-content" id="main-content">
          ${renderMainSection()}
        </main>
      </div>
      ${renderMobileNavHtml()}
    </div>
  `;

  bindShellEvents();
  bindMainSectionEvents();
}

document.addEventListener('click', () => {
  if (appState.profileMenuOpen) {
    appState.profileMenuOpen = false;
    renderApp();
  }
});

// Çevrimdışı bildirim şeridi & Service Worker kaydı
function setupOfflineAndPwa() {
  const banner = document.getElementById('offline-banner');
  const updateOfflineUi = () => {
    if (!banner) return;
    banner.hidden = navigator.onLine;
    if (navigator.onLine && appState.user && appState.progress && hasPendingCloudSync(appState.user.id)) {
      pushProgressToCloud(appState.progress);
    }
  };
  window.addEventListener('online', updateOfflineUi);
  window.addEventListener('offline', updateOfflineUi);
  updateOfflineUi();

  const isNativeCap = Boolean(window.Capacitor?.isNativePlatform?.());
  if (!isNativeCap && 'serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
    let reloadedOnSw = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!reloadedOnSw) {
        reloadedOnSw = true;
        window.location.reload();
      }
    });
    navigator.serviceWorker
      .register('./sw.js')
      .then((reg) => {
        reg.update().catch(() => {});
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', () => {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) {
              nw.postMessage({ type: 'SKIP_WAITING' });
            }
          });
        });
      })
      .catch(() => {
        // Önizleme ortamında SW devre dışıysa sessizce devam et
      });
  }

  // Capacitor Android geri tuşu desteği
  const capApp = window.Capacitor?.Plugins?.App;
  if (capApp?.addListener) {
    capApp.addListener('backButton', () => {
      if (appState.route !== 'home') {
        navigateTo('home');
      }
    });
  }
}

async function bootstrap() {
  setupOfflineAndPwa();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && appState.user && appState.progress) {
      pushProgressToCloud(appState.progress);
    }
  });

  // E-posta şifre sıfırlama bağlantısından dönüş (#access_token=...&type=recovery)
  const rawHash = window.location.hash ? window.location.hash.slice(1) : '';
  if (rawHash.includes('type=recovery') && rawHash.includes('access_token=')) {
    const params = new URLSearchParams(rawHash);
    const token = params.get('access_token') || '';
    if (token) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      logoutStudent();
      appState.user = null;
      appState.progress = null;
      appState.recoveryToken = token;
      appState.authTab = 'reset';
    }
  }

  const existingUser = appState.recoveryToken ? null : getCurrentUser();
  if (existingUser) {
    initializeUserSession(existingUser);
    syncSessionFromCloud().then((synced) => {
      if (synced?.user && synced?.progress) {
        appState.user = synced.user;
        appState.progress = synced.progress;
        renderApp();
      }
    });
  } else {
    renderApp();
  }

  try {
    const report = await loadAllQuestionBanks();
    appState.bankStatus = { loading: false, error: null, report };
    if (!report.isHealthy) {
      showToast(`Soru bankası uyarısı: ${report.issues[0] || 'Kontrol gerekli'}`, 'warn', 6000);
    }
    renderApp();
  } catch (err) {
    appState.bankStatus = { loading: false, error: err.message, report: null };
    showToast(`Soru dosyaları yüklenemedi: ${err.message}`, 'error', 6000);
    renderApp();
  }
}

bootstrap();
