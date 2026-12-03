import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const questionsDir = path.join(rootDir, 'data', 'questions');

const EXPECTED_COUNTS = {
  A1: 1000,
  A2: 1000,
  B1: 3000,
  B2: 5000
};

const REQUIRED_FIELDS = [
  'id',
  'level',
  'category',
  'prompt',
  'type',
  'correctAnswer',
  'explanation',
  'learningOutcome',
  'difficulty'
];

let totalQuestions = 0;
let hasError = false;
const globalIds = new Set();
const globalPrompts = new Set();

for (const [level, expectedCount] of Object.entries(EXPECTED_COUNTS)) {
  const filePath = path.join(questionsDir, `${level.toLowerCase()}.json`);
  if (!fs.existsSync(filePath)) {
    console.error(`[HATA] Dosya bulunamadı: ${filePath}`);
    hasError = true;
    continue;
  }

  let list;
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    list = JSON.parse(raw);
  } catch (err) {
    console.error(`[HATA] JSON okunamadı (${filePath}): ${err.message}`);
    hasError = true;
    continue;
  }

  if (!Array.isArray(list)) {
    console.error(`[HATA] ${filePath} bir dizi (Array) değil.`);
    hasError = true;
    continue;
  }

  let levelErrors = 0;
  for (let i = 0; i < list.length; i++) {
    const q = list[i];
    for (const field of REQUIRED_FIELDS) {
      if (q[field] === undefined || q[field] === null || q[field] === '') {
        if (levelErrors < 10) console.error(`[${level}] Eksik alan '${field}' (index ${i}, id=${q.id})`);
        levelErrors++;
      }
    }
    if (String(q.prompt || '').includes('`n') || String(q.explanation || '').includes('`n')) {
      if (levelErrors < 10) console.error(`[${level}] Bozuk satır karakteri: ${q.id}`);
      levelErrors++;
    }
    if (q.level !== level) {
      if (levelErrors < 10) console.error(`[${level}] Seviye uyuşmazlığı: ${q.id} -> ${q.level}`);
      levelErrors++;
    }
    if (globalIds.has(q.id)) {
      if (levelErrors < 10) console.error(`[${level}] Tekrarlanan soru kimliği: ${q.id}`);
      levelErrors++;
    }
    globalIds.add(q.id);

    const ansKey = typeof q.correctAnswer === 'object' ? JSON.stringify(q.correctAnswer) : q.correctAnswer;
    const key = `${q.level}|${q.type}|${q.prompt}|${q.subPrompt || ''}|${ansKey}`;
    if (globalPrompts.has(key)) {
      if (levelErrors < 10) console.error(`[${level}] Tekrarlanan soru içeriği: ${q.id}`);
      levelErrors++;
    }
    globalPrompts.add(key);

    if (q.type === 'matching') {
      if (!q.correctAnswer || typeof q.correctAnswer !== 'object' || Object.keys(q.correctAnswer).length < 2) {
        if (levelErrors < 10) console.error(`[${level}] Eşleştirme cevabı geçersiz: ${q.id}`);
        levelErrors++;
      }
    } else if (q.type === 'ordering') {
      if (!Array.isArray(q.options) || q.options.length < 2) {
        if (levelErrors < 10) console.error(`[${level}] Sıralama sorusunda kelimeler eksik: ${q.id}`);
        levelErrors++;
      }
    } else if (q.type !== 'short_answer' && Array.isArray(q.options) && q.options.length > 0) {
      const uniq = new Set(q.options.map((o) => String(o).trim().toLowerCase()));
      if (uniq.size !== q.options.length) {
        if (levelErrors < 10) console.error(`[${level}] Seçeneklerde tekrar var: ${q.id}`);
        levelErrors++;
      }
      if (!q.options.includes(q.correctAnswer)) {
        if (levelErrors < 10) console.error(`[${level}] Doğru cevap seçeneklerde yok: ${q.id}`);
        levelErrors++;
      }
    }
  }

  totalQuestions += list.length;
  const status = list.length === expectedCount && levelErrors === 0 ? 'TAMAM' : 'HATA';
  console.log(`[${status}] ${level}: ${list.length} / ${expectedCount} soru (Hata: ${levelErrors})`);
  if (list.length !== expectedCount || levelErrors > 0) hasError = true;
}

console.log(`Toplam Soru: ${totalQuestions} / 10000`);
if (totalQuestions !== 10000 || hasError) {
  process.exitCode = 1;
}
