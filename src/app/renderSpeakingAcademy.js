import {
  SPEAKING_SCENARIOS,
  SPEAKING_QA_PROMPTS,
  DIALOGUE_SCENARIOS,
  FLUENCY_EXERCISES,
  PRONUNCIATION_DRILLS
} from '../data/speakingData.js';
import { getSvgMarkup } from '../data/svgGallery.js';
import {
  isSttSupported,
  speakTurkish,
  startTurkishRecognition,
  analyzeTurkishSpeech,
  comparePronunciation
} from '../services/speechService.js';
import { getLocalDateKey, saveUserProgress } from '../services/storageService.js';
import { appState, escapeHtml, showToast } from './state.js';

let activeRecognition = null;

function ensureDialogueState() {
  const scenario = DIALOGUE_SCENARIOS.find((d) => d.id === appState.activeDialogueId) || DIALOGUE_SCENARIOS[0];
  if (!appState.dialogueState || appState.dialogueState.id !== scenario.id) {
    appState.dialogueState = {
      id: scenario.id,
      turnIndex: 0,
      finished: false,
      messages: [{ role: 'system', speaker: scenario.partnerName, text: scenario.opening }]
    };
  }
  return { scenario, state: appState.dialogueState };
}

export function renderSpeakingAcademy() {
  const tab = appState.speakingTab;
  const sttReady = isSttSupported();

  return `
    <div class="card">
      <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:0.75rem;">
        <div>
          <span class="badge badge-primary">Konuşma Akademisi</span>
          <h2 class="section-title" style="margin-top:0.35rem;">Türkçeyi Akıcı Konuşma Sistemi</h2>
          <p class="muted" style="margin:0;">
            15 günlük senaryo, sesli yanıt geri bildirimi, çok turlu diyalog ve telaffuz çalışmaları.
            ${sttReady ? '🎙️ Mikrofon konuşma tanıma hazır.' : '⌨️ Tarayıcınızda mikrofon tanıma kapalı; metin girişiyle devam edebilirsiniz.'}
          </p>
        </div>
      </div>

      <div class="tab-row" style="margin-top:0.85rem;">
        <button type="button" class="tab-pill ${tab === 'scenarios' ? 'active' : ''}" data-spk-tab="scenarios">A. Günlük Senaryolar (15)</button>
        <button type="button" class="tab-pill ${tab === 'qa' ? 'active' : ''}" data-spk-tab="qa">B. Konuşma ve Cevap Verme</button>
        <button type="button" class="tab-pill ${tab === 'dialogue' ? 'active' : ''}" data-spk-tab="dialogue">C. Karşılıklı Diyalog</button>
        <button type="button" class="tab-pill ${tab === 'fluency' ? 'active' : ''}" data-spk-tab="fluency">D. Akıcı Konuşma (7)</button>
        <button type="button" class="tab-pill ${tab === 'pronunciation' ? 'active' : ''}" data-spk-tab="pronunciation">E. Telaffuz Çalışmaları</button>
      </div>
    </div>

    ${tab === 'scenarios' ? renderScenariosTab() : ''}
    ${tab === 'qa' ? renderQaTab(sttReady) : ''}
    ${tab === 'dialogue' ? renderDialogueTab(sttReady) : ''}
    ${tab === 'fluency' ? renderFluencyTab(sttReady) : ''}
    ${tab === 'pronunciation' ? renderPronunciationTab(sttReady) : ''}
  `;
}

function renderScenariosTab() {
  const active = SPEAKING_SCENARIOS.find((s) => s.id === appState.activeScenarioId) || SPEAKING_SCENARIOS[0];
  const doneSet = new Set(appState.progress?.speakingCompleted || []);

  return `
    <div class="grid-2">
      <section class="card" style="max-height:460px; overflow-y:auto;">
        <h3 class="section-title">15 Günlük Konuşma Senaryosu</h3>
        <div style="display:grid; gap:0.45rem;">
          ${SPEAKING_SCENARIOS.map((sc) => `
            <button
              type="button"
              class="btn btn-sm ${sc.id === active.id ? 'btn-primary' : 'btn-outline'}"
              style="justify-content:space-between; text-align:left;"
              data-select-scenario="${sc.id}"
            >
              <span>${escapeHtml(sc.title)}</span>
              <span class="badge">${doneSet.has(sc.id) ? '✓ ' : ''}${sc.level}</span>
            </button>
          `).join('')}
        </div>
      </section>

      <section class="card">
        <span class="badge badge-accent">${active.level} Seviyesi</span>
        <h3 class="section-title" style="margin-top:0.4rem;">${escapeHtml(active.title)}</h3>
        <p style="font-size:0.95rem;"><strong>Durum:</strong> ${escapeHtml(active.situation)}</p>

        <div style="background:var(--surface-muted); padding:0.8rem; border-radius:10px; margin-bottom:0.85rem;">
          <strong style="font-size:0.86rem;">Faydalı Kalıplar:</strong>
          <ul style="margin:0.35rem 0 0 1.1rem; padding:0;">
            ${active.phrases.map((p) => `<li style="margin-bottom:0.25rem;">${escapeHtml(p)}</li>`).join('')}
          </ul>
        </div>

        <div style="background:#f0fdfa; border:1px solid #99f6e4; padding:0.8rem; border-radius:10px; margin-bottom:0.85rem;">
          <strong style="font-size:0.86rem;">Örnek Doğal Yanıt:</strong>
          <p style="margin:0.3rem 0 0.5rem;">${escapeHtml(active.modelReply)}</p>
          <button type="button" id="btn-play-scenario" class="btn btn-sm btn-accent">🔊 Örnek Yanıtı Dinle</button>
        </div>

        <button type="button" id="btn-mark-scenario-done" class="btn btn-primary">
          ${doneSet.has(active.id) ? '✓ Tamamlandı (Tekrar İşaretle)' : 'Senaryoyu Pratik Ettim'}
        </button>
      </section>
    </div>
  `;
}

function renderQaTab(sttReady) {
  const active = SPEAKING_QA_PROMPTS.find((q) => q.id === appState.activeQaId) || SPEAKING_QA_PROMPTS[0];
  const fb = appState.qaFeedback;

  return `
    <div class="card">
      <div style="display:flex; gap:0.45rem; flex-wrap:wrap; margin-bottom:0.85rem;">
        ${SPEAKING_QA_PROMPTS.map((q, idx) => `
          <button type="button" class="btn btn-sm ${q.id === active.id ? 'btn-primary' : 'btn-outline'}" data-select-qa="${q.id}">
            Soru ${idx + 1} (${q.level})
          </button>
        `).join('')}
      </div>

      <span class="badge badge-primary">${active.level} Seviyesi</span>
      <h3 class="section-title" style="margin-top:0.35rem;">"${escapeHtml(active.prompt)}"</h3>

      <div style="display:flex; gap:0.5rem; flex-wrap:wrap; margin:0.65rem 0;">
        <button type="button" id="btn-speak-qa-prompt" class="btn btn-sm btn-outline">🔊 Soruyu Dinle</button>
        <button type="button" id="btn-qa-mic" class="btn btn-sm btn-accent" ${!sttReady ? 'title="Mikrofon desteklenmiyorsa aşağıya yazabilirsiniz"' : ''}>🎙️ Mikrofonla Cevapla</button>
      </div>

      <textarea id="qa-transcript-input" class="textarea" placeholder="Mikrofonla konuştuklarınız burada görünür veya doğrudan Türkçe cevabınızı yazabilirsiniz...">${escapeHtml(appState.qaDraft)}</textarea>

      <div style="display:flex; gap:0.5rem; margin-top:0.65rem;">
        <button type="button" id="btn-qa-analyze" class="btn btn-primary">Konuşmamı Değerlendir</button>
        <button type="button" id="btn-qa-retry" class="btn btn-outline">Temizle ve Tekrar Dene</button>
      </div>

      ${fb ? renderFeedbackBox(fb) : ''}
    </div>
  `;
}

function renderDialogueTab(sttReady) {
  const { scenario, state } = ensureDialogueState();
  return `
    <div class="card">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.85rem;">
        <div style="display:flex; gap:0.45rem; flex-wrap:wrap;">
          ${DIALOGUE_SCENARIOS.map((d) => `
            <button type="button" class="btn btn-sm ${d.id === scenario.id ? 'btn-primary' : 'btn-outline'}" data-select-dialogue="${d.id}">
              ${escapeHtml(d.title)} (${d.level})
            </button>
          `).join('')}
        </div>
        <button type="button" id="btn-reset-dialogue" class="btn btn-sm btn-outline">Yeni Diyalog Başlat</button>
      </div>

      <div class="chat-stream" id="dialogue-chat-stream">
        ${state.messages.map((m) => `
          <div class="bubble ${m.role}">
            <div style="font-size:0.74rem; opacity:0.8; font-weight:700; margin-bottom:0.15rem;">${escapeHtml(m.speaker)}</div>
            <div>${escapeHtml(m.text)}</div>
          </div>
        `).join('')}
      </div>

      <div style="margin-top:0.75rem; display:flex; gap:0.5rem; flex-wrap:wrap; align-items:center;">
        <input id="dialogue-reply-input" class="input" type="text" placeholder="Türkçe cevabınızı söyleyin veya yazın..." style="flex:1; min-width:220px;" ${state.finished ? 'disabled' : ''} />
        ${sttReady && !state.finished ? `<button type="button" id="btn-dialogue-mic" class="btn btn-accent">🎙️</button>` : ''}
        <button type="button" id="btn-dialogue-send" class="btn btn-primary" ${state.finished ? 'disabled' : ''}>Gönder</button>
        <button type="button" id="btn-dialogue-listen-last" class="btn btn-outline">🔊 Son Soruyu Dinle</button>
      </div>
    </div>
  `;
}

function renderFluencyTab(sttReady) {
  const active = FLUENCY_EXERCISES.find((f) => f.id === appState.activeFluencyId) || FLUENCY_EXERCISES[0];
  const fb = appState.fluencyFeedback;
  const secs = appState.fluencyTimer.secondsLeft;

  return `
    <div class="card">
      <div style="display:flex; gap:0.4rem; flex-wrap:wrap; margin-bottom:0.85rem;">
        ${FLUENCY_EXERCISES.map((f) => `
          <button type="button" class="btn btn-sm ${f.id === active.id ? 'btn-primary' : 'btn-outline'}" data-select-fluency="${f.id}">
            ${escapeHtml(f.title)}
          </button>
        `).join('')}
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.65rem;">
        <div>
          <span class="badge badge-primary">${active.level}</span>
          <h3 class="section-title" style="margin-top:0.3rem;">${escapeHtml(active.title)}</h3>
        </div>
        <div class="timer-pill">
          <span>⏱️ Kalan Süre: <strong id="fluency-countdown">${secs} sn</strong></span>
          <button type="button" id="btn-fluency-timer-toggle" class="btn btn-sm btn-primary">${appState.fluencyTimer.running ? 'Durdur' : 'Süreyi Başlat'}</button>
        </div>
      </div>

      ${active.svgKey ? `<div style="margin:0.75rem 0; padding:0.75rem; background:var(--surface-muted); border-radius:10px; display:flex; justify-content:center;">${getSvgMarkup(active.svgKey)}</div>` : ''}

      <p style="font-size:0.96rem; margin-top:0.5rem;">${escapeHtml(active.prompt)}</p>
      <div style="background:var(--surface-muted); padding:0.65rem 0.85rem; border-radius:10px; margin-bottom:0.75rem; font-size:0.85rem;">
        <strong>İpuçları:</strong> ${active.tips.map((t) => escapeHtml(t)).join(' · ')}
      </div>

      <div style="display:flex; gap:0.5rem; margin-bottom:0.55rem;">
        <button type="button" id="btn-fluency-mic" class="btn btn-sm btn-accent" ${!sttReady ? 'title="Mikrofon desteklenmiyorsa metin kutusunu kullanın"' : ''}>🎙️ Sesli Anlat</button>
      </div>

      <textarea id="fluency-transcript-input" class="textarea" placeholder="Konuşmanızı buraya kaydedin veya yazın...">${escapeHtml(appState.fluencyDraft)}</textarea>
      <div style="margin-top:0.6rem;">
        <button type="button" id="btn-fluency-evaluate" class="btn btn-primary">Akıcılık Geri Bildirimi Al</button>
      </div>

      ${fb ? renderFeedbackBox(fb) : ''}
    </div>
  `;
}

function renderPronunciationTab(sttReady) {
  const active = PRONUNCIATION_DRILLS.find((p) => p.id === appState.activePronId) || PRONUNCIATION_DRILLS[0];
  const pf = appState.pronFeedback;

  return `
    <div class="card">
      <div style="display:flex; gap:0.45rem; flex-wrap:wrap; margin-bottom:0.85rem;">
        ${PRONUNCIATION_DRILLS.map((p, i) => `
          <button type="button" class="btn btn-sm ${p.id === active.id ? 'btn-primary' : 'btn-outline'}" data-select-pron="${p.id}">
            Cümle ${i + 1} (${p.level})
          </button>
        `).join('')}
      </div>

      <span class="badge badge-accent">${active.level} · Odak: ${escapeHtml(active.focus)}</span>
      <p style="font-size:1.15rem; font-weight:700; margin:0.75rem 0;">"${escapeHtml(active.text)}"</p>

      <div style="display:flex; gap:0.5rem; flex-wrap:wrap; margin-bottom:0.75rem;">
        <button type="button" id="btn-pron-listen" class="btn btn-sm btn-primary">🔊 Doğal Hızda Dinle</button>
        <button type="button" id="btn-pron-listen-slow" class="btn btn-sm btn-outline">🐢 Yavaş Dinle</button>
        <button type="button" id="btn-pron-mic" class="btn btn-sm btn-accent" ${!sttReady ? 'disabled title="Bu tarayıcı konuşma tanıma desteklemiyor"' : ''}>🎙️ Tekrar Et ve Kontrol Et</button>
      </div>

      <input id="pron-spoken-input" class="input" type="text" placeholder="Mikrofonla söylediğiniz metin (veya test için buraya yazın)..." value="${escapeHtml(appState.pronSpoken)}" />
      <div style="margin-top:0.6rem;">
        <button type="button" id="btn-pron-compare" class="btn btn-outline">Kelime Eşleşmesini Karşılaştır</button>
      </div>

      ${pf ? `
        <div style="margin-top:0.85rem; padding:0.85rem; border-radius:10px; background:var(--surface-muted);">
          <div><strong>Kelime Eşleşme Oranı:</strong> %${pf.overlapPct}</div>
          ${pf.missedWords.length > 0 ? `<div class="muted" style="margin-top:0.25rem;">Tanınmayan / eksik kelimeler: <strong>${escapeHtml(pf.missedWords.join(', '))}</strong></div>` : `<div style="color:#14532d; font-weight:700; margin-top:0.25rem;">Tüm hedef kelimeler başarıyla eşleşti!</div>`}
          <div class="muted" style="font-size:0.78rem; margin-top:0.35rem;">${escapeHtml(pf.honestNote)}</div>
        </div>
      ` : ''}
    </div>
  `;
}

function renderFeedbackBox(fb) {
  return `
    <div style="margin-top:0.9rem; padding:0.9rem; border-radius:12px; background:var(--surface-muted); border:1px solid var(--border);">
      <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.5rem;">
        <strong>Konuşma Metni (${fb.wordCount} kelime)</strong>
        <span class="badge badge-primary">Bağlaç: ${fb.usedConnectors.length}</span>
      </div>
      <p style="margin:0 0 0.65rem; font-style:italic;">"${escapeHtml(fb.transcript)}"</p>

      ${fb.grammarNotes.length > 0 ? `
        <div style="margin-bottom:0.5rem; color:#991b1b;">
          <strong>Dil Bilgisi / Yazım İpuçları:</strong>
          <ul style="margin:0.25rem 0 0 1.1rem; padding:0;">${fb.grammarNotes.map((n) => `<li>${escapeHtml(n)}</li>`).join('')}</ul>
        </div>
      ` : `<div style="color:#14532d; font-weight:600; margin-bottom:0.5rem;">✅ Temel yazım ve kişi uyumu kontrollerinde belirgin hata bulunmadı.</div>`}

      <div style="margin-bottom:0.5rem;">
        <strong>Doğal İfade Önerileri:</strong>
        <ul style="margin:0.25rem 0 0 1.1rem; padding:0;">${fb.naturalSuggestions.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ul>
      </div>

      ${fb.modelAnswer ? `
        <div style="background:#f0fdfa; padding:0.65rem; border-radius:8px; font-size:0.88rem;">
          <strong>Daha Güçlü Örnek Cevap:</strong> ${escapeHtml(fb.modelAnswer)}
        </div>
      ` : ''}
    </div>
  `;
}

export function bindSpeakingEvents(onRefresh) {
  document.querySelectorAll('[data-spk-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.speakingTab = btn.dataset.spkTab;
      onRefresh();
    });
  });

  // Scenarios
  document.querySelectorAll('[data-select-scenario]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.activeScenarioId = btn.dataset.selectScenario;
      onRefresh();
    });
  });

  document.getElementById('btn-play-scenario')?.addEventListener('click', () => {
    const active = SPEAKING_SCENARIOS.find((s) => s.id === appState.activeScenarioId) || SPEAKING_SCENARIOS[0];
    speakTurkish(active.modelReply, { onError: (m) => showToast(m, 'warn') });
  });

  document.getElementById('btn-mark-scenario-done')?.addEventListener('click', () => {
    const sc = SPEAKING_SCENARIOS.find((s) => s.id === appState.activeScenarioId) || SPEAKING_SCENARIOS[0];
    if (!appState.progress.speakingCompleted.includes(sc.id)) {
      appState.progress.speakingCompleted.push(sc.id);
      saveUserProgress(appState.user.id, appState.progress);
    }
    showToast(`"${sc.title}" tamamlandı olarak kaydedildi.`, 'success');
    onRefresh();
  });

  // QA
  document.querySelectorAll('[data-select-qa]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.activeQaId = btn.dataset.selectQa;
      appState.qaFeedback = null;
      onRefresh();
    });
  });

  document.getElementById('btn-speak-qa-prompt')?.addEventListener('click', () => {
    const active = SPEAKING_QA_PROMPTS.find((q) => q.id === appState.activeQaId) || SPEAKING_QA_PROMPTS[0];
    speakTurkish(active.prompt, { onError: (m) => showToast(m, 'warn') });
  });

  document.getElementById('qa-transcript-input')?.addEventListener('input', (e) => {
    appState.qaDraft = e.target.value;
  });

  document.getElementById('btn-qa-mic')?.addEventListener('click', () => {
    activeRecognition?.abort?.();
    activeRecognition = startTurkishRecognition({
      onInterim: (txt) => {
        appState.qaDraft = txt;
        const box = document.getElementById('qa-transcript-input');
        if (box) box.value = txt;
      },
      onResult: (txt) => {
        appState.qaDraft = txt;
        onRefresh();
      },
      onError: (m) => showToast(m, 'warn')
    });
  });

  document.getElementById('btn-qa-analyze')?.addEventListener('click', () => {
    const active = SPEAKING_QA_PROMPTS.find((q) => q.id === appState.activeQaId) || SPEAKING_QA_PROMPTS[0];
    const txt = (document.getElementById('qa-transcript-input')?.value || appState.qaDraft).trim();
    if (!txt) {
      showToast('Lütfen mikrofonla konuşun veya metin alanına cevabınızı yazın.', 'warn');
      return;
    }
    appState.qaDraft = txt;
    appState.qaFeedback = analyzeTurkishSpeech(txt, {
      minWords: active.minWords,
      keywords: active.keywords,
      modelAnswer: active.modelAnswer
    });
    appState.progress.speakingSessions.push({
      date: getLocalDateKey(),
      mode: 'prompt',
      title: active.prompt.slice(0, 48),
      transcript: txt,
      wordCount: appState.qaFeedback.wordCount
    });
    saveUserProgress(appState.user.id, appState.progress);
    onRefresh();
  });

  document.getElementById('btn-qa-retry')?.addEventListener('click', () => {
    appState.qaDraft = '';
    appState.qaFeedback = null;
    onRefresh();
  });

  // Dialogue
  document.querySelectorAll('[data-select-dialogue]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.activeDialogueId = btn.dataset.selectDialogue;
      appState.dialogueState = null;
      onRefresh();
    });
  });

  document.getElementById('btn-reset-dialogue')?.addEventListener('click', () => {
    appState.dialogueState = null;
    onRefresh();
  });

  document.getElementById('btn-dialogue-listen-last')?.addEventListener('click', () => {
    const { state } = ensureDialogueState();
    const lastSys = [...state.messages].reverse().find((m) => m.role === 'system');
    if (lastSys) speakTurkish(lastSys.text, { onError: (m) => showToast(m, 'warn') });
  });

  const submitDialogueTurn = (text) => {
    const trimmed = String(text || '').trim();
    if (!trimmed) return;
    const { scenario, state } = ensureDialogueState();
    if (state.finished) return;

    state.messages.push({ role: 'user', speaker: appState.user.firstName, text: trimmed });
    const turn = scenario.turns[state.turnIndex];
    if (turn) {
      const lower = trimmed.toLocaleLowerCase('tr-TR');
      const matched = turn.matchAny.some((kw) => lower.includes(kw));
      const reply = matched ? turn.reply : turn.fallback;
      state.messages.push({ role: 'system', speaker: scenario.partnerName, text: reply });
      state.turnIndex++;
      if (state.turnIndex >= scenario.turns.length) {
        state.finished = true;
        appState.progress.speakingSessions.push({
          date: getLocalDateKey(),
          mode: 'dialogue',
          title: scenario.title,
          transcript: `${state.messages.length} mesajlık karşılıklı diyalog`,
          wordCount: state.messages.filter((m) => m.role === 'user').reduce((s, m) => s + m.text.split(/\s+/).length, 0)
        });
        saveUserProgress(appState.user.id, appState.progress);
      }
      speakTurkish(reply);
    }
    onRefresh();
  };

  document.getElementById('btn-dialogue-send')?.addEventListener('click', () => {
    const inp = document.getElementById('dialogue-reply-input');
    submitDialogueTurn(inp?.value || '');
  });

  document.getElementById('btn-dialogue-mic')?.addEventListener('click', () => {
    activeRecognition?.abort?.();
    activeRecognition = startTurkishRecognition({
      onInterim: (txt) => {
        const inp = document.getElementById('dialogue-reply-input');
        if (inp) inp.value = txt;
      },
      onResult: (txt) => submitDialogueTurn(txt),
      onError: (m) => showToast(m, 'warn')
    });
  });

  // Fluency
  document.querySelectorAll('[data-select-fluency]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (appState.fluencyTimer.intervalId) clearInterval(appState.fluencyTimer.intervalId);
      const next = FLUENCY_EXERCISES.find((f) => f.id === btn.dataset.selectFluency) || FLUENCY_EXERCISES[0];
      appState.activeFluencyId = next.id;
      appState.fluencyTimer = { running: false, secondsLeft: next.durationSeconds, intervalId: null };
      appState.fluencyFeedback = null;
      onRefresh();
    });
  });

  document.getElementById('btn-fluency-timer-toggle')?.addEventListener('click', () => {
    const ft = appState.fluencyTimer;
    if (ft.running) {
      clearInterval(ft.intervalId);
      ft.running = false;
      ft.intervalId = null;
      onRefresh();
    } else {
      ft.running = true;
      ft.intervalId = window.setInterval(() => {
        if (ft.secondsLeft > 0) {
          ft.secondsLeft--;
          const lbl = document.getElementById('fluency-countdown');
          if (lbl) lbl.textContent = `${ft.secondsLeft} sn`;
        } else {
          clearInterval(ft.intervalId);
          ft.running = false;
          ft.intervalId = null;
          showToast('Süre doldu! Şimdi konuşmanızı değerlendirebilirsiniz.', 'info');
          onRefresh();
        }
      }, 1000);
      onRefresh();
    }
  });

  document.getElementById('fluency-transcript-input')?.addEventListener('input', (e) => {
    appState.fluencyDraft = e.target.value;
  });

  document.getElementById('btn-fluency-mic')?.addEventListener('click', () => {
    activeRecognition?.abort?.();
    activeRecognition = startTurkishRecognition({
      onInterim: (txt) => {
        appState.fluencyDraft = txt;
        const box = document.getElementById('fluency-transcript-input');
        if (box) box.value = txt;
      },
      onResult: (txt) => {
        appState.fluencyDraft = (appState.fluencyDraft ? `${appState.fluencyDraft} ` : '') + txt;
        onRefresh();
      },
      onError: (m) => showToast(m, 'warn')
    });
  });

  document.getElementById('btn-fluency-evaluate')?.addEventListener('click', () => {
    const active = FLUENCY_EXERCISES.find((f) => f.id === appState.activeFluencyId) || FLUENCY_EXERCISES[0];
    const txt = (document.getElementById('fluency-transcript-input')?.value || appState.fluencyDraft).trim();
    if (!txt) {
      showToast('Değerlendirme için konuşma metninizi girin veya mikrofonla kaydedin.', 'warn');
      return;
    }
    appState.fluencyDraft = txt;
    appState.fluencyFeedback = analyzeTurkishSpeech(txt, { minWords: 20 });
    appState.progress.speakingSessions.push({
      date: getLocalDateKey(),
      mode: 'fluency',
      title: active.title,
      transcript: txt,
      wordCount: appState.fluencyFeedback.wordCount
    });
    saveUserProgress(appState.user.id, appState.progress);
    onRefresh();
  });

  // Pronunciation
  document.querySelectorAll('[data-select-pron]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.activePronId = btn.dataset.selectPron;
      appState.pronSpoken = '';
      appState.pronFeedback = null;
      onRefresh();
    });
  });

  document.getElementById('btn-pron-listen')?.addEventListener('click', () => {
    const active = PRONUNCIATION_DRILLS.find((p) => p.id === appState.activePronId) || PRONUNCIATION_DRILLS[0];
    speakTurkish(active.text, { rate: 1.0, onError: (m) => showToast(m, 'warn') });
  });

  document.getElementById('btn-pron-listen-slow')?.addEventListener('click', () => {
    const active = PRONUNCIATION_DRILLS.find((p) => p.id === appState.activePronId) || PRONUNCIATION_DRILLS[0];
    speakTurkish(active.text, { rate: 0.78, onError: (m) => showToast(m, 'warn') });
  });

  document.getElementById('pron-spoken-input')?.addEventListener('input', (e) => {
    appState.pronSpoken = e.target.value;
  });

  document.getElementById('btn-pron-mic')?.addEventListener('click', () => {
    const active = PRONUNCIATION_DRILLS.find((p) => p.id === appState.activePronId) || PRONUNCIATION_DRILLS[0];
    activeRecognition?.abort?.();
    activeRecognition = startTurkishRecognition({
      onResult: (txt) => {
        appState.pronSpoken = txt;
        appState.pronFeedback = comparePronunciation(active.text, txt);
        onRefresh();
      },
      onError: (m) => showToast(m, 'warn')
    });
  });

  document.getElementById('btn-pron-compare')?.addEventListener('click', () => {
    const active = PRONUNCIATION_DRILLS.find((p) => p.id === appState.activePronId) || PRONUNCIATION_DRILLS[0];
    const spoken = (document.getElementById('pron-spoken-input')?.value || appState.pronSpoken).trim();
    appState.pronSpoken = spoken;
    appState.pronFeedback = comparePronunciation(active.text, spoken);
    onRefresh();
  });
}
