import { LISTENING_MODULES } from '../data/listeningData.js';
import {
  isTtsSupported,
  getTtsStatus,
  openAndroidTtsSettings,
  speakTurkish,
  pauseTurkish,
  resumeTurkish,
  replayLastTurkish,
  stopSpeaking,
  getPlaybackState,
  subscribeTtsState
} from '../services/speechService.js';
import { saveUserProgress } from '../services/storageService.js';
import { appState, escapeHtml, showToast } from './state.js';

let showTranscript = false;
let selectedSpeed = 0.95;
let ttsDiag = null;
let ttsUnsub = null;

export function renderListening() {
  const active = LISTENING_MODULES.find((m) => m.id === appState.activeListeningId) || LISTENING_MODULES[0];
  const doneSet = new Set(appState.progress?.listeningCompleted || []);
  const ttsOk = isTtsSupported();
  const playState = getPlaybackState();

  return `
    <div class="card">
      <span class="badge badge-primary">Dinleme ve Anlama Atölyesi</span>
      <h2 class="section-title" style="margin-top:0.35rem; margin-bottom:0;">Seviyelere Göre Türkçe Dinleme Kayıtları</h2>
    </div>

    ${ttsDiag && ttsDiag.engine === 'android-native' && !ttsDiag.turkishInstalled ? `
      <div class="card card-compact" style="border-color:var(--warn); background:var(--warn-soft); display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:0.65rem;">
        <div style="font-size:0.86rem; color:#78350f;">
          <strong>Türkçe Ses Paketi Bulunamadı:</strong> ${escapeHtml(ttsDiag.message)}
        </div>
        <button type="button" id="btn-open-tts-settings" class="btn btn-sm btn-outline">⚙️ Ses Ayarlarını Aç</button>
      </div>
    ` : ''}

    <div class="grid-2">
      <section class="card" style="max-height:460px; overflow-y:auto;">
        <h3 class="section-title">Dinleme Parçaları (${LISTENING_MODULES.length})</h3>
        <div style="display:grid; gap:0.5rem;">
          ${LISTENING_MODULES.map((m) => `
            <button
              type="button"
              class="btn btn-sm ${m.id === active.id ? 'btn-primary' : 'btn-outline'}"
              style="justify-content:space-between; text-align:left;"
              data-select-listening="${m.id}"
            >
              <span>${escapeHtml(m.title)}</span>
              <span class="badge">${doneSet.has(m.id) ? '✓ ' : ''}${m.level} · ${escapeHtml(m.genre)}</span>
            </button>
          `).join('')}
        </div>
      </section>

      <section class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
          <span class="badge badge-accent">${active.level} · ${escapeHtml(active.genre)} · ${escapeHtml(active.durationLabel)}</span>
          <button type="button" id="btn-toggle-transcript" class="btn btn-sm btn-outline">
            ${showTranscript ? 'Metni Gizle' : 'Metin Dökümünü Göster'}
          </button>
        </div>
        <h3 class="section-title" style="margin-top:0.45rem;">${escapeHtml(active.title)}</h3>

        <div style="display:flex; gap:0.45rem; flex-wrap:wrap; align-items:center; margin:0.75rem 0;">
          <button type="button" id="btn-listen-play" class="btn btn-sm btn-primary">▶ Dinle</button>
          ${playState === 'playing' ? `
            <button type="button" id="btn-listen-pause" class="btn btn-sm btn-outline">⏸ Duraklat</button>
          ` : playState === 'paused' ? `
            <button type="button" id="btn-listen-resume" class="btn btn-sm btn-accent">▶ Devam Et</button>
          ` : ''}
          <button type="button" id="btn-listen-replay" class="btn btn-sm btn-outline">🔁 Tekrar</button>
          <button type="button" id="btn-listen-stop" class="btn btn-sm btn-outline">⏹ Durdur</button>

          <select id="listening-speed-select" class="select" aria-label="Konuşma hızı" style="width:auto; padding:0.35rem 0.6rem; font-size:0.84rem;">
            <option value="0.75" ${selectedSpeed === 0.75 ? 'selected' : ''}>0.75x Yavaş</option>
            <option value="0.95" ${selectedSpeed === 0.95 ? 'selected' : ''}>1.0x Normal</option>
            <option value="1.15" ${selectedSpeed === 1.15 ? 'selected' : ''}>1.15x Hızlı</option>
          </select>
        </div>

        ${showTranscript || !ttsOk ? `
          <div style="padding:0.85rem; background:var(--surface-muted); border-radius:10px; margin-bottom:0.9rem; font-size:0.9rem;">
            ${active.lines.map((l) => `<p style="margin:0.35rem 0;"><strong>${escapeHtml(l.speaker)}:</strong> ${escapeHtml(l.text)}</p>`).join('')}
          </div>
        ` : ''}

        <h4 style="margin:0.85rem 0 0.5rem;">Anlama Soruları</h4>
        <div style="display:grid; gap:0.8rem;">
          ${active.questions.map((q, qi) => {
            const chosen = appState.listeningAnswers[qi];
            return `
              <div style="padding:0.75rem; background:var(--surface-muted); border-radius:10px;">
                <div style="font-weight:700; margin-bottom:0.45rem;">${qi + 1}. ${escapeHtml(q.prompt)}</div>
                <div style="display:grid; gap:0.35rem;">
                  ${q.options.map((opt) => {
                    let cls = 'option-btn';
                    if (appState.listeningSubmitted) {
                      if (opt === q.answer) cls += ' correct';
                      else if (opt === chosen) cls += ' wrong';
                    }
                    return `
                      <button type="button" class="${cls}" style="padding:0.55rem 0.75rem; ${!appState.listeningSubmitted && chosen === opt ? 'border-color:var(--primary); background:#f0fdfa;' : ''}" data-lst-q="${qi}" data-lst-opt="${escapeHtml(opt)}" ${appState.listeningSubmitted ? 'disabled' : ''}>
                        <span>${escapeHtml(opt)}</span>
                      </button>
                    `;
                  }).join('')}
                </div>
                ${appState.listeningSubmitted ? `<div class="muted" style="margin-top:0.35rem; font-size:0.82rem;">${escapeHtml(q.explanation)}</div>` : ''}
              </div>
            `;
          }).join('')}
        </div>

        <div style="margin-top:0.85rem;">
          <button type="button" id="btn-submit-listening" class="btn btn-primary" ${appState.listeningSubmitted ? 'disabled' : ''}>
            Cevapları Kontrol Et ve Tamamla
          </button>
        </div>
      </section>
    </div>
  `;
}

export function bindListeningEvents(onRefresh) {
  if (!ttsDiag) {
    getTtsStatus().then((diag) => {
      ttsDiag = diag;
      if (diag.engine === 'android-native' && !diag.turkishInstalled) onRefresh();
    });
  }
  if (!ttsUnsub) {
    ttsUnsub = subscribeTtsState(() => {
      if (appState.route === 'listening') onRefresh();
    });
  }

  document.getElementById('btn-open-tts-settings')?.addEventListener('click', () => {
    openAndroidTtsSettings();
  });

  document.querySelectorAll('[data-select-listening]').forEach((btn) => {
    btn.addEventListener('click', () => {
      stopSpeaking();
      appState.activeListeningId = btn.dataset.selectListening;
      appState.listeningAnswers = {};
      appState.listeningSubmitted = false;
      onRefresh();
    });
  });

  document.getElementById('btn-toggle-transcript')?.addEventListener('click', () => {
    showTranscript = !showTranscript;
    onRefresh();
  });

  document.getElementById('listening-speed-select')?.addEventListener('change', (e) => {
    selectedSpeed = Number(e.target.value || 0.95);
  });

  const playActive = () => {
    const active = LISTENING_MODULES.find((m) => m.id === appState.activeListeningId) || LISTENING_MODULES[0];
    const fullText = active.lines.map((l) => `${l.speaker}: ${l.text}`).join(' ');
    speakTurkish(fullText, {
      rate: selectedSpeed,
      onError: (m, code) => {
        showToast(m, 'warn', 5500);
        if (code === 'TURKISH_VOICE_MISSING') {
          ttsDiag = { engine: 'android-native', turkishInstalled: false, message: m };
          onRefresh();
        }
      }
    });
  };

  document.getElementById('btn-listen-play')?.addEventListener('click', playActive);
  document.getElementById('btn-listen-pause')?.addEventListener('click', () => pauseTurkish());
  document.getElementById('btn-listen-resume')?.addEventListener('click', () => resumeTurkish());
  document.getElementById('btn-listen-replay')?.addEventListener('click', () => {
    replayLastTurkish({ rate: selectedSpeed }).then((started) => {
      if (!started) playActive();
    });
  });
  document.getElementById('btn-listen-stop')?.addEventListener('click', () => stopSpeaking());

  document.querySelectorAll('[data-lst-q]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.listeningAnswers[Number(btn.dataset.lstQ)] = btn.dataset.lstOpt;
      onRefresh();
    });
  });

  document.getElementById('btn-submit-listening')?.addEventListener('click', () => {
    const active = LISTENING_MODULES.find((m) => m.id === appState.activeListeningId) || LISTENING_MODULES[0];
    appState.listeningSubmitted = true;
    if (!appState.progress.listeningCompleted.includes(active.id)) {
      appState.progress.listeningCompleted.push(active.id);
      saveUserProgress(appState.user.id, appState.progress);
    }
    const correct = active.questions.filter((q, idx) => appState.listeningAnswers[idx] === q.answer).length;
    showToast(`Dinleme testi tamamlandı: ${correct}/${active.questions.length} doğru.`, 'success');
    onRefresh();
  });
}
