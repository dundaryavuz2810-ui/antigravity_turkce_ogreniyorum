# Değişiklik Günlüğü (CHANGELOG)

## [4.0.0] — Android Yerel TTS/Mikrofon Eklentisi, Sınav Doğruluğu, Konu Analizi ve Çapraz Cihaz Union Senkronizasyonu

### Android APK Ses (TTS) ve Mikrofon Uyumluluğu
- **Yerel Android Ses Eklentisi (`native-android/TurkishSpeechPlugin.java` & `MainActivity.java`)**: `window.speechSynthesis` desteğine sahip olmayan Android WebView ortamları için doğrudan `android.speech.tts.TextToSpeech` ve `android.speech.SpeechRecognizer` API'lerine bağlanan Capacitor eklentisi eklendi.
- **TTS Özellikleri (`src/services/speechService.js`, `src/app/renderListening.js`)**: Türkçe ses paketi durumu denetimi (`getTtsStatus`), eksik ses paketi durumunda cihaz TTS ayarlarına yönlendirme (`openAndroidTtsSettings`), hız seçimi (`0.75x`, `1.0x`, `1.15x`), Oynat / Duraklat / Devam Et / Tekrar Oynat / Durdur kontrolleri ve sayfa arka plana alındığında otomatik duraklama eklendi.
- **Çalışma Zamanı Mikrofon İzni (`src/app/renderSpeakingAcademy.js`)**: `RECORD_AUDIO` çalışma zamanı izni eklenti üzerinden istenir; izin reddedildiğinde açıklayıcı mesaj gösterilir ve uygulamanın diğer özellikleri çalışmaya devam eder.

### Sınav Sistemi, Boş Bırakma ve Başarı Hesaplama Düzeltmeleri
- **Sınav Merkezi Sadeleştirme (`src/app/renderExams.js`, `src/app/renderHome.js`)**: *"10.000 Doğrulanmış Soru Havuzu"*, *"Toplam: 10.000 soru"* ve *"A1: 1000 · A2: 1000 · B1: 3000 · B2: 5000"* sayaç/açıklama metinleri öğrenci ekranlarından kaldırıldı.
- **Eşleştirme (`matching`) Soru Desteği (`src/app/renderExams.js`, `src/services/questionService.js`)**: Eşleştirme sorularında `{ sol: sağ }` nesne cevabı için etkileşimli seçim arayüzü, doğru doğrulama ve temiz metin biçimlendirmesi (`formatCorrectAnswer`, `formatUserAnswer`) eklendi.
- **Boş Bırakma ve Çift Kayıt Koruması (`src/app/renderExams.js`)**: `Boş Bırak ve Geç →` seçeneği eklendi; tamamlanmayan sınavlar kaydedilmez ve benzersiz `attemptId` + `savedToHistory` korumasıyla aynı sınav iki kez yazılmaz.
- **Başarı Oranı Formülü (`src/app/renderExams.js`, `src/services/assessmentService.js`)**: `Doğru / Cevaplanmış × 100` formülüyle hesaplanan `accuracyPct` ve `Doğru / Toplam × 100` ile hesaplanan `scorePct` birbirinden ayrıldı; hiç sınav çözülmediğinde `%100` yerine `null` (*"Henüz yeterli veri yok"*) gösterilir.

### Gelişim Ekranı, Hatalı Konular ve Kişisel Öneriler
- **En Çok Hata Yapılan Konular ve Gelişim (`src/services/assessmentService.js`, `src/app/renderProgress.js`)**: Soruların gerçek `category` etiketlerine göre konu bazlı doğru/yanlış/boş ve başarı yüzdeleri, seviye bazlı (`A1`–`B2`) başarı, 7 ve 30 günlük gerçek çalışma süresi, önceki sınavlara göre trend ve tıklanabilir hatalı soru inceleme / yeniden çözme listesi eklendi.

### Soru Havuzu ve Çok Cihazlı Bulut Senkronizasyonu
- **10.000 Soru Denetimi (`data/questions/{a1,a2,b1,b2}.json`, `scripts/validate-questions.mjs`)**: 22 sorudaki ham `` `n `` karakterleri temizlendi; 10.000 sorunun benzersiz ID, içerik, seçenek ve cevap bütünlüğü doğrulandı.
- **Çapraz Cihaz Union Merge (`src/services/storageService.js`, `api/progress.js`, `supabase/schema.sql`)**: Cihazlar arası eşzamanlı veya çevrimdışı güncellemelerde verilerin üzerine yazılarak kaybolmasını önlemek için sınavlar `id` bazında birleştirilir (`mergeProgressRecords` / `mergeServerProgress`), günlük/haftalık çalışma süreleri `Math.max` ile korunur ve çevrimdışı bekleyen kayıtlar bağlantı geldiğinde sunucuya aktarılır.

---

## [2.0.0] — Kapsamlı Platform Yenilemesi
### Kaldırılanlar
- Üst kısımdaki **"3 gün"** seri göstergesi kaldırıldı.
- **"Akıllı Tahta Modu"** düğmesi, modu ve tüm akıllı tahta uyumu tanıtım metinleri kaldırıldı.
- **"Eşinle / Arkadaşınla Paylaş"** özelliği kaldırıldı.
- Kullanıcıların soru ekleyip sildiği **"Soru Bankası Yönetimi"** arayüzü kaldırıldı.

### Eklenenler ve Geliştirilenler
- **Modüler Mimari**: Monolitik tek-dosya HTML yerine `index.html`, `src/styles/app.css`, `src/main.js`, `src/app/*`, `src/services/*`, `src/data/*` ve ayrı seviye JSON dosyaları (`data/questions/{a1,a2,b1,b2}.json`) oluşturuldu.
- **10.000 Soru Havuzu**: A1 (1.000), A2 (1.000), B1 (3.000) ve B2 (5.000) soruları üretildi ve doğrulamaya bağlandı.
- **Öğrenci Hesabı ve Güvenli Giriş**: Profil fotoğrafı yükleme, hesap bazlı veri izolasyonu, şifre değiştirme/doğum tarihi doğrulamalı sıfırlama ve Supabase Auth + Postgres şeması (`supabase/schema.sql`) eklendi.
- **PWA & Capacitor Android Hazırlığı**: `manifest.webmanifest`, `sw.js`, uygulama ikonları (`icons/`), `package.json`, `vite.config.js`, `capacitor.config.ts` eklendi.
