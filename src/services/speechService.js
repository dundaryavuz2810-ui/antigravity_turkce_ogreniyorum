import { normalizeTr } from './questionService.js';

export function isTtsSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

export function isSttSupported() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

let activeUtterances = [];

export function stopSpeaking() {
  if (isTtsSupported()) {
    window.speechSynthesis.cancel();
  }
  activeUtterances = [];
}

export function speakTurkish(text, { rate = 0.95, onEnd, onError } = {}) {
  if (!isTtsSupported()) {
    onError?.('Tarayıcınız sesli okuma (TTS) özelliğini desteklemiyor. Metni ekrandan takip edebilirsiniz.');
    return false;
  }
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(String(text || ''));
    utter.lang = 'tr-TR';
    utter.rate = rate;
    const voices = window.speechSynthesis.getVoices();
    const trVoice = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('tr'));
    if (trVoice) utter.voice = trVoice;
    utter.onend = () => onEnd?.();
    utter.onerror = () => onError?.('Ses sentezi başlatılamadı.');
    activeUtterances.push(utter);
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    onError?.('Ses çalınırken bir sorun oluştu.');
    return false;
  }
}

export function startTurkishRecognition({ onResult, onInterim, onError, onEnd }) {
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Rec) {
    onError?.('Bu tarayıcı veya cihaz ses tanıma (mikrofon) desteklemiyor. Aşağıdaki metin alanına cevabınızı yazarak pratik yapabilirsiniz.');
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
      'not-allowed': 'Mikrofon izni verilmedi. Tarayıcı ayarlarından mikrofon izni verin veya metin girişi kullanın.',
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
