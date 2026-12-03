# Değişiklik Günlüğü (CHANGELOG)

## [2.0.0] — Kapsamlı Platform Yenilemesi
### Kaldırılanlar
- Üst kısımdaki **"3 gün"** seri göstergesi kaldırıldı.
- **"Akıllı Tahta Modu"** düğmesi, modu ve tüm akıllı tahta uyumu tanıtım metinleri kaldırıldı.
- **"Eşinle / Arkadaşınla Paylaş"** özelliği kaldırıldı.
- Kullanıcıların soru ekleyip sildiği **"Soru Bankası Yönetimi"** arayüzü kaldırıldı.

### Eklenenler ve Geliştirilenler
- **Modüler Mimari**: Monolitik tek-dosya HTML yerine `index.html`, `src/styles/app.css`, `src/main.js`, `src/app/*`, `src/services/*`, `src/data/*` ve ayrı seviye JSON dosyaları (`data/questions/{a1,a2,b1,b2}.json`) oluşturuldu.
- **10.000 Doğrulanmış Soru Havuzu**: A1 (1.000), A2 (1.000), B1 (3.000) ve B2 (5.000) soruları eksiksiz alanlarla (`id`, `level`, `category`, `prompt`, `type`, `options`, `correctAnswer`, `explanation`, `learningOutcome`, `difficulty`) üretildi ve otomatik doğrulamaya bağlandı.
- **Öğrenci Hesabı ve Güvenli Giriş**: Ad, soyad, kullanıcı adı, e-posta, şifre/tekrar, profil fotoğrafı yükleme (MIME + 2 MB sınır), PBKDF2 özetleme, hesap bazlı veri izolasyonu, şifre değiştirme ve Supabase Auth + Postgres RLS + Storage şeması (`supabase/schema.sql`) eklendi.
- **Sağ Üst Profil Menüsü ve Sadeleştirilmiş Sol Menü**: Profil fotoğrafı ve kullanıcı menüsü sağ üst köşeye taşındı; ana ekrandaki *"Sınava Başla"* alanı küçültüldü.
- **Günlük 60 Dakika Çalışma Hedefi**: 4 × 15 dakikalık modüller (Kelime, Dil Bilgisi, Dinleme/Okuma, Konuşma), sekme/hareketsizlikte duraklayan aktif zamanlayıcı ve haftalık çalışma grafiği eklendi.
- **Konuşma Akademisi & Atölyeler**: 15 günlük konuşma senaryosu, sesli/yazılı yanıt değerlendirme, çok turlu diyaloglar, 7 akıcılık egzersizi (1 dakika zamanlayıcı dahil), telaffuz tekrarı, dinleme–okuma modülleri ve yazma atölyesi eklendi.
- **PWA & Capacitor Android Hazırlığı**: `manifest.webmanifest`, `sw.js`, uygulama ikonları (`icons/`), `package.json`, `vite.config.js`, `capacitor.config.ts` eklendi.
