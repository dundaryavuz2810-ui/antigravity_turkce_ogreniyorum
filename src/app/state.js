export const appState = {
  user: null,
  progress: null,
  legacyData: null,
  route: 'home', // home | speaking | exams | listening | reading_writing | vocab | progress | profile
  authTab: 'login', // login | register | forgot | reset
  recoveryToken: '',
  profileMenuOpen: false,
  bankStatus: {
    loading: true,
    error: null,
    report: null
  },
  timerStatus: {
    isPaused: false,
    pauseReason: '',
    bucket: 'grammar'
  },
  examSession: null,
  examConfig: {
    mode: 'level',
    level: 'B1',
    category: 'ALL',
    count: 15
  },
  speakingTab: 'scenarios', // scenarios | qa | dialogue | fluency | pronunciation
  activeScenarioId: 'scn-1',
  activeQaId: 'sqa-1',
  qaDraft: '',
  qaFeedback: null,
  activeDialogueId: 'dlg-tanisma',
  dialogueState: null,
  activeFluencyId: 'flu-1',
  fluencyTimer: { running: false, secondsLeft: 60, intervalId: null },
  fluencyDraft: '',
  fluencyFeedback: null,
  activePronId: 'prn-1',
  pronSpoken: '',
  pronFeedback: null,
  activeListeningId: 'lst-b1-1',
  listeningAnswers: {},
  listeningSubmitted: false,
  rwTab: 'reading', // reading | writing
  activeReadingId: 'rd-b1-1',
  readingAnswers: {},
  readingSubmitted: false,
  activeWritingTaskId: 'wrt-4',
  writingDraft: '',
  writingFeedback: null,
  vocabLevelFilter: 'ALL',
  swUpdateAvailable: null
};

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function showToast(message, variant = 'info', durationMs = 4200) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  el.className = `toast ${variant}`;
  el.textContent = message;
  container.appendChild(el);
  window.setTimeout(() => {
    el.remove();
  }, durationMs);
}

export function renderAvatarHtml(user, sizeClass = '') {
  if (!user) return '';
  if (user.avatarDataUrl) {
    return `<img src="${escapeHtml(user.avatarDataUrl)}" alt="${escapeHtml(user.firstName)} profil fotoğrafı" class="avatar-circle ${sizeClass}" />`;
  }
  const initials = `${(user.firstName || 'Ö')[0]}${(user.lastName || '')[0] || ''}`.toLocaleUpperCase('tr-TR');
  return `<span class="avatar-circle ${sizeClass}" aria-hidden="true">${escapeHtml(initials)}</span>`;
}
