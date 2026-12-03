import { analyzeTurkishSpeech } from './speechService.js';

export function evaluateWritingSubmission(task, text) {
  const trimmed = String(text || '').trim();
  const speechAnalysis = analyzeTurkishSpeech(trimmed, {
    minWords: task.minWords || 30,
    keywords: task.expectedConnectors || []
  });

  const sentences = trimmed.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
  const issues = [...speechAnalysis.grammarNotes];

  if (trimmed && /^[a-zçğıöşü]/.test(trimmed)) {
    issues.push('Paragraf başlangıcı büyük harfle başlamalıdır.');
  }
  if (trimmed && !/[.!?]$/.test(trimmed)) {
    issues.push('Metnin sonuna uygun noktalama işareti (nokta veya soru işareti) ekleyin.');
  }
  if (sentences.length < 2 && speechAnalysis.wordCount >= 18) {
    issues.push('Uzun tek cümle yerine nokta ile bölünmüş 2-4 kısa, anlaşılır cümle kurmak okunabilirliği artırır.');
  }

  const missingConnectors = (task.expectedConnectors || []).filter(
    (c) => !trimmed.toLocaleLowerCase('tr-TR').includes(c.toLocaleLowerCase('tr-TR'))
  );

  const suggestions = [...speechAnalysis.naturalSuggestions];
  if (missingConnectors.length > 0) {
    suggestions.push(`Bu görevde şu ifadeleri kullanmayı deneyebilirsiniz: ${missingConnectors.slice(0, 3).join(', ')}.`);
  }

  const meetsLength = speechAnalysis.wordCount >= (task.minWords || 25);
  return {
    wordCount: speechAnalysis.wordCount,
    sentenceCount: sentences.length,
    meetsLength,
    usedConnectors: speechAnalysis.usedConnectors,
    issues,
    suggestions
  };
}
