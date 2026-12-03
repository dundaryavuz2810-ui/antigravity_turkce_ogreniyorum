export const CATEGORIES = [
  'Günlük Konuşmalar',
  'Kelime Bilgisi',
  'Dil Bilgisi',
  'Okuma Anlama',
  'Dinleme Anlama',
  'Cümle Tamamlama',
  'Boşluk Doldurma',
  'Eşleştirme Alıştırmaları',
  'Doğru / Yanlış',
  'Çoktan Seçmeli',
  'Resimli Sorular',
  'Cümle Sıralama',
  'Diyalog Tamamlama',
  'Hata Düzeltme',
  'Kısa Yazılı Cevaplar',
  'Soru - Cevap Alıştırmaları',
  'Geçmiş Zaman (-di / -miş)',
  'Şimdiki Zaman (-yor)',
  'Gelecek Zaman (-acak / -ecek)',
  'Zamirler ve İyelik Ekleri',
  'Sayılar, Tarihler ve Saatler',
  'Alışveriş ve Para',
  'Yemek ve Restoran',
  'Aile ve İlişkiler',
  'Ev ve Günlük Rutinler',
  'Ulaşım ve Yol Tarifi',
  'Sağlık ve Randevular',
  'Hava Durumu ve Mevsimler',
  'İş ve Meslekler',
  'Sosyal Durumlar ve Nezaket İfadeleri'
];

export const LEVELS = ['A1', 'A2', 'B1', 'B2'];

export const LEVEL_DESCRIPTIONS = {
  A1: 'Başlangıç — Temel kelimeler, selamlaşma ve günlük ihtiyaçlar',
  A2: 'Temel Üstü — Günlük rutinler, geçmiş/gelecek zaman ve kısa metinler',
  B1: 'Orta — Fikir belirtme, neden-sonuç, iş ve sosyal yaşam Türkçesi',
  B2: 'Orta Üstü — Akademik ve soyut kavramlar, tartışma, deyimler ve nüanslar'
};

export const QUESTION_TARGETS = {
  A1: 1000,
  A2: 1000,
  B1: 3000,
  B2: 5000,
  TOTAL: 10000
};

export const DAILY_GOAL_MINUTES = 60;

export const DAILY_BUCKETS = [
  { id: 'vocab', title: 'Kelime Öğrenme', targetMinutes: 15, color: '#0f766e' },
  { id: 'grammar', title: 'Dil Bilgisi', targetMinutes: 15, color: '#0284c7' },
  { id: 'listening_reading', title: 'Dinleme ve Okuma', targetMinutes: 15, color: '#7c3aed' },
  { id: 'speaking', title: 'Konuşma Pratiği', targetMinutes: 15, color: '#ea580c' }
];
