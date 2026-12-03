import { normalizeTr } from './questionService.js';

function getNativePlugin() {
  if (typeof window === 'undefined') return null;
  return window.Capacitor?.Plugins?.TurkishSpeech || null;
}

export function isNativeAndroidTtsAvailable() {
  return Boolean(getNativePlugin()?.speak);
}

export function isWebTtsAvailable() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

export function isTtsSupported() {
  return isNativeAndroidTtsAvailable() || isWebTtsAvailable();
}

export function isSttSupported() {
  if (getNativePlugin()?.startListening) return true;
  if (typeof window === 'undefined') return false;
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

let ttsPlaybackState = 'idle'; // idle | playing | paused
let lastSpokenText = '';
let lastSpokenRate = 0.95;
let stateListeners = new Set();
let nativeListenersBound = false;
let webChunks = [];
let webChunkIdx = 0;
let webRate = 0.95;

function emitPlaybackState(state) {
  ttsPlaybackState = state;
  for (const cb of stateListeners) {
    try { cb(state); } catch { /* ignore */ }
  }
}

export function subscribeTtsState(cb) {
  stateListeners.add(cb);
  return () => stateListeners.delete(cb);
}

export function getPlaybackState() {
  return ttsPlaybackState;
}

function bindNativeEventsOnce() {
  const native = getNativePlugin();
  if (!native || nativeListenersBound || !native.addListener) return;
  nativeListenersBound = true;
  native.addListener('ttsState', (ev) => {
    if (ev?.state === 'playing' || ev?.state === 'paused' || ev?.state === 'idle') {
      emitPlaybackState(ev.state);
    } else if (ev?.state === 'error') {
      emitPlaybackState('idle');
    }
  });
}

// Arka plana alınınca sesli okumayı güvenli şekilde duraklat
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && ttsPlaybackState === 'playing') {
      pauseTurkish();
    }
  });
}

export async function getTtsStatus() {
  const native = getNativePlugin();
  if (native?.checkTts) {
    try {
      const info = await native.checkTts();
      return {
        engine: 'android-native',
        supported: Boolean(info.supported),
        turkishInstalled: Boolean(info.turkishInstalled),
        missingData: Boolean(info.missingData),
        message: info.message || ''
      };
    } catch {
      return {
        engine: 'android-native',
        supported: false,
        turkishInstalled: false,
        missingData: false,
        message: 'Android ses motoru durumu alınamadı.'
      };
    }
  }
  if (isWebTtsAvailable()) {
    const voices = window.speechSynthesis.getVoices();
    const hasTr = voices.some((v) => v.lang && v.lang.toLowerCase().startsWith('tr'));
    return {
      engine: 'web-speech',
      supported: true,
      turkishInstalled: hasTr || voices.length === 0,
      missingData: false,
      message: hasTr ? 'Tarayıcı Türkçe sesli okuma hazır.' : 'Tarayıcı sesli okuma kullanılabilir.'
    };
  }
  return {
    engine: 'none',
    supported: false,
    turkishInstalled: false,
    missingData: false,
    message: 'Bu cihazda sesli okuma motoru bulunamadı.'
  };
}

export async function openAndroidTtsSettings() {
  const native = getNativePlugin();
  if (native?.openTtsSettings) {
    try {
      await native.openTtsSettings();
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

export async function stopSpeaking() {
  const native = getNativePlugin();
  if (native?.stop) {
    try { await native.stop(); } catch { /* ignore */ }
  }
  if (isWebTtsAvailable()) {
    window.speechSynthesis.cancel();
  }
  webChunks = [];
  webChunkIdx = 0;
  emitPlaybackState('idle');
}

export async function pauseTurkish() {
  if (ttsPlaybackState !== 'playing') return;
  const native = getNativePlugin();
  if (native?.pause) {
    try {
      await native.pause();
      emitPlaybackState('paused');
      return;
    } catch { /* ignore */ }
  }
  if (isWebTtsAvailable()) {
    window.speechSynthesis.cancel();
    emitPlaybackState('paused');
  }
}

export async function resumeTurkish() {
  if (ttsPlaybackState !== 'paused') return;
  const native = getNativePlugin();
  if (native?.resume) {
    try {
      await native.resume();
      emitPlaybackState('playing');
      return;
    } catch { /* ignore */ }
  }
  if (isWebTtsAvailable() && webChunks.length > 0 && webChunkIdx < webChunks.length) {
    emitPlaybackState('playing');
    speakNextWebChunk();
  }
}

export async function replayLastTurkish(opts = {}) {
  if (!lastSpokenText) return false;
  return speakTurkish(lastSpokenText, { rate: lastSpokenRate, ...opts });
}

function speakNextWebChunk(onEnd, onError) {
  if (ttsPlaybackState !== 'playing' || webChunkIdx >= webChunks.length) {
    if (webChunkIdx >= webChunks.length) {
      emitPlaybackState('idle');
      onEnd?.();
    }
    return;
  }
  const utter = new SpeechSynthesisUtterance(webChunks[webChunkIdx]);
  utter.lang = 'tr-TR';
  utter.rate = webRate;
  const voices = window.speechSynthesis.getVoices();
  const trVoice = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('tr'));
  if (trVoice) utter.voice = trVoice;
  utter.onend = () => {
    if (ttsPlaybackState !== 'playing') return;
    webChunkIdx++;
    speakNextWebChunk(onEnd, onError);
  };
  utter.onerror = () => {
    emitPlaybackState('idle');
    onError?.('Sesli okuma başlatılamadı.');
  };
  window.speechSynthesis.speak(utter);
}

export async function speakTurkish(text, { rate = 0.95, onEnd, onError } = {}) {
  const cleanText = String(text || '').trim();
  if (!cleanText) return false;
  lastSpokenText = cleanText;
  lastSpokenRate = rate;

  const native = getNativePlugin();
  if (native?.speak) {
    bindNativeEventsOnce();
    try {
      emitPlaybackState('playing');
      await native.speak({ text: cleanText, rate, pitch: 1.0 });
      return true;
    } catch (err) {
      emitPlaybackState('idle');
      const msg = err?.message || 'Android sesli okuma başlatılamadı.';
      onError?.(msg, err?.code || '');
      return false;
    }
  }

  if (!isWebTtsAvailable()) {
    onError?.('Bu cihazda sesli okuma özelliği bulunamadı. Metni ekrandan takip edebilirsiniz.');
    return false;
  }
  try {
    window.speechSynthesis.cancel();
    const parts = cleanText.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
    webChunks = parts.length ? parts : [cleanText];
    webChunkIdx = 0;
    webRate = rate;
    emitPlaybackState('playing');
    speakNextWebChunk(onEnd, onError);
    return true;
  } catch {
    emitPlaybackState('idle');
    onError?.('Ses çalınırken bir sorun oluştu.');
    return false;
  }
}

export async function startTurkishRecognition({ onResult, onInterim, onError, onEnd }) {
  const native = getNativePlugin();
  if (native?.startListening) {
    const handles = [];
    const cleanup = () => {
      for (const h of handles) {
        try { h?.remove?.(); } catch { /* ignore */ }
      }
    };
    try {
      const h1 = await native.addListener('sttPartial', (ev) => {
        if (ev?.transcript) onInterim?.(ev.transcript);
      });
      const h2 = await native.addListener('sttResult', (ev) => {
        cleanup();
        if (ev?.transcript) onResult?.(ev.transcript);
        onEnd?.(ev?.transcript || '');
      });
      const h3 = await native.addListener('sttError', (ev) => {
        cleanup();
        onError?.(ev?.error || 'Konuşma algılanamadı.');
      });
      const h4 = await native.addListener('sttEnd', () => {
        onEnd?.('');
      });
      handles.push(h1, h2, h3, h4);
      await native.startListening({ language: 'tr-TR' });
      return {
        abort: () => {
          cleanup();
          native.stopListening?.().catch(() => {});
        }
      };
    } catch (err) {
      cleanup();
      onError?.(err?.message || 'Mikrofon başlatılamadı. Metin girişi ile devam edebilirsiniz.');
      return null;
    }
  }

  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Rec) {
    onError?.('Bu tarayıcı veya cihaz konuşma tanıma desteklemiyor. Aşağıdaki metin alanına yazabilirsiniz.');
    return null;
  }
  const recognition = new Rec();
  recognition.lang = 'tr-TR';
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;
  recognition.continuous = false;

  let finalTranscript = '';

  recognition.onresult = (event) => {
    let interim = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const piece = event.results[i][0].transcript;
      if (event.results[i].isFinal) {
        finalTranscript += (finalTranscript ? ' ' : '') + piece;
      } else {
        interim += piece;
      }
    }
    onInterim?.(finalTranscript || interim);
    if (finalTranscript) {
      onResult?.(finalTranscript.trim());
    }
  };

  recognition.onerror = (ev) => {
    const code = ev?.error || 'unknown';
    const map = {
      'not-allowed': 'Mikrofon izni verilmedi. Tarayıcı veya telefon ayarlarından mikrofon izni verin ya da metin kutusunu kullanın.',
      'no-speech': 'Ses algılanamadı. Mikrofona biraz daha yakın konuşup tekrar deneyin.',
      'audio-capture': 'Mikrofon cihazı bulunamadı. Alternatif metin girişini kullanabilirsiniz.'
    };
    onError?.(map[code] || `Ses tanıma hatası (${code}). Alternatif metin girişini kullanabilirsiniz.`);
  };

  recognition.onend = () => {
    onEnd?.(finalTranscript.trim());
  };

  try {
    recognition.start();
    return recognition;
  } catch {
    onError?.('Mikrofon dinlemesi başlatılamadı.');
    return null;
  }
}

const COMMON_SPELLING_RULES = [
  { regex: /\bherşey\b/i, wrong: 'herşey', right: 'her şey', reason: '"şey" sözcüğü Türkçede her zaman ayrı yazılır.' },
  { regex: /\bbir çok\b/i, wrong: 'bir çok', right: 'birçok', reason: '"birçok" belgisiz sıfatı bitişik yazılır.' },
  { regex: /\bhiç bir\b/i, wrong: 'hiç bir', right: 'hiçbir', reason: '"hiçbir" sözcüğü bitişik yazılır.' },
  { regex: /\byalnış\b/i, wrong: 'yalnış', right: 'yanlış', reason: 'Doğru yazım "yanlış"tır ("yanıl-" kökünden gelir).' },
  { regex: /\byanlız\b/i, wrong: 'yanlız', right: 'yalnız', reason: 'Doğru yazım "yalnız"dır ("yalın" kökünden gelir).' },
  { regex: /\bherkez\b/i, wrong: 'herkez', right: 'herkes', reason: 'Doğru yazım "herkes"tir ("s" harfiyle biter).' },
  { regex: /\bçünki\b/i, wrong: 'çünki', right: 'çünkü', reason: 'Doğru yazım "çünkü"dür.' },
  { regex: /\bmaalesef ki\b/i, wrong: 'maalesef ki', right: 'maalesef / ne yazık ki', reason: '"maalesef" sözcüğünden sonra "ki" eklenmesi anlatım fazlalığı sayılır.' }
];

const CONNECTORS = ['çünkü', 'ancak', 'fakat', 'ama', 'öte yandan', 'buna karşın', 'bu nedenle', 'dolayısıyla', 'örneğin', 'sonuç olarak', 'ayrıca'];

export function analyzeTurkishSpeech(transcript, { minWords = 10, keywords = [], modelAnswer = '' } = {}) {
  const raw = String(transcript || '').trim();
  const words = raw ? raw.split(/\s+/).filter(Boolean) : [];
  const norm = normalizeTr(raw);

  const grammarNotes = [];
  for (const rule of COMMON_SPELLING_RULES) {
    if (rule.regex.test(raw)) {
      grammarNotes.push(`"${rule.wrong}" yerine "${rule.right}" kullanın (${rule.reason})`);
    }
  }

  if (/\bben\b.+\b(gidiyor|yapıyor|seviyor|istiyor)\b/i.test(norm) && !/\b(gidiyorum|yapıyorum|seviyorum|istiyorum)\b/i.test(norm)) {
    grammarNotes.push('Özne-yüklem uyumu: "Ben" öznesiyle fiilin sonuna 1. tekil kişi eki (-um/-im/-üm/-ım) getirmeyi unutmayın.');
  }
  if (/\bbiz\b.+\b(gidiyor|yapıyor|geliyor)\b/i.test(norm) && !/\b(gidiyoruz|yapıyoruz|geliyoruz)\b/i.test(norm)) {
    grammarNotes.push('Özne-yüklem uyumu: "Biz" öznesiyle fiil sonunda "-uz/-iz" kişi ekini kontrol edin.');
  }

  const usedConnectors = CONNECTORS.filter((c) => norm.includes(c));
  const matchedKeywords = keywords.filter((kw) => norm.includes(normalizeTr(kw)));

  const naturalSuggestions = [];
  if (words.length < minWords) {
    naturalSuggestions.push(`Cevabınızı biraz daha genişletin (hedef en az ${minWords} kelime, şu an ${words.length} kelime).`);
  }
  if (usedConnectors.length === 0) {
    naturalSuggestions.push('Düşüncelerinizi bağlamak için "çünkü", "ancak", "örneğin", "bu nedenle" gibi bağlaçlar ekleyin.');
  }
  if (norm.includes('çok çok')) {
    naturalSuggestions.push('"çok çok" yerine "son derece", "oldukça" veya "hayli" ifadeleri daha doğal durur.');
  }
  if (naturalSuggestions.length === 0) {
    naturalSuggestions.push('Cümlenizde gerekçe ve bağlaç kullanımı gayet dengeli görünüyor; şimdi daha akıcı tonlama ile bir kez daha deneyebilirsiniz.');
  }

  return {
    transcript: raw,
    wordCount: words.length,
    grammarNotes,
    usedConnectors,
    matchedKeywords,
    naturalSuggestions,
    modelAnswer
  };
}

export function comparePronunciation(targetText, spokenText) {
  const targetTokens = normalizeTr(targetText).split(' ').filter(Boolean);
  const spokenTokens = normalizeTr(spokenText).split(' ').filter(Boolean);
  if (targetTokens.length === 0) return { matchedWords: [], missedWords: [], overlapPct: 0 };

  const spokenSet = new Set(spokenTokens);
  const matchedWords = [];
  const missedWords = [];
  for (const t of targetTokens) {
    if (spokenSet.has(t)) matchedWords.push(t);
    else missedWords.push(t);
  }
  const overlapPct = Math.round((matchedWords.length / targetTokens.length) * 100);
  return {
    matchedWords,
    missedWords,
    overlapPct,
    honestNote: 'Not: Bu geri bildirim ses dalgası akustik analizi değil, cihazınızın konuşma-metin tanıma çıktısı ile hedef cümle sözcük eşleşmesine dayanır.'
  };
}
