# Türkçe Öğreniyorum — Kapsamlı Web + PWA + Android Platformu

A1, A2, B1 ve B2 seviyelerinde **10.000 doğrulanmış soru**, **Konuşma Akademisi**, **Dinleme–Okuma–Yazma Atölyeleri**, **60 dakikalık aktif günlük çalışma sayacı** ve **öğrenci hesap bazlı veri izolasyonu** sunan tek kod tabanlı Türkçe öğrenme platformu.

## Öne Çıkan Özellikler

1. **Sade ve Modern Arayüz**
   - Gereksiz göstergeler (*"3 gün"*, *"Akıllı Tahta Modu"*, *"Eşinle Paylaş"*, kullanıcı tarafından soru ekleme/silme) tamamen kaldırıldı.
   - Sağ üst köşede **Profilim** menüsü (profil fotoğrafı/baş harfler, öğrenci adı, hesap ayarları, gelişim ve çıkış).
   - Masaüstü, tablet ve mobil (Android dahil) için tam uyumlu responsive tasarım (`src/styles/app.css`, harici CDN gerektirmez).

2. **Öğrenci Profili, Güvenli Kimlik Doğrulama ve İzolasyon**
   - Kayıt alanları: Adı, Soyadı, Kullanıcı adı, E-posta adresi, Şifre, Şifre tekrarı, Profil fotoğrafı yükleme (PNG/JPG/WebP, maksimum 2 MB).
   - Kullanıcı adı veya e-posta + şifre ile giriş.
   - Şifreler hiçbir zaman düz metin olarak saklanmaz (yerelde Web Crypto `PBKDF2-SHA256` tuzlanmış özetleme; `VITE_SUPABASE_URL` ve `VITE_SUPABASE_ANON_KEY` tanımlandığında Supabase Auth + Postgres RLS + Storage).
   - Her öğrencinin ilerlemesi, sınav sonuçları, yanlışları, kelimeleri, konuşma ve yazma kayıtları hesabına göre tamamen izole saklanır (`turkce_ogreniyorum_user_${userId}_v2`). Eski tek-dosya sürümdeki (`turkce_ogreniyorum_html_v1`) veriler yalnızca öğrencinin açık onayıyla hesabına aktarılabilir.

3. **Günlük 60 Dakika Çalışma Hedefi (Aktif Süre Takibi)**
   - 4 × 15 dakikalık modül: **Kelime Öğrenme**, **Dil Bilgisi**, **Dinleme ve Okuma**, **Konuşma Pratiği**.
   - Sekme arka plana alındığında veya 45 saniye işlem yapılmadığında sayaç otomatik duraklatılır.
   - Yerel saat dilimine göre 7 günlük grafik ve 60 dakika tamamlandığında tebrik bildirimi.

4. **10.000 Soruluk Modüler Soru Havuzu**
   - `data/questions/a1.json`: **1.000 soru**
   - `data/questions/a2.json`: **1.000 soru**
   - `data/questions/b1.json`: **3.000 soru**
   - `data/questions/b2.json`: **5.000 soru**
   - Uygulama açılışında tüm JSON dosyaları otomatik olarak sayı, tekrar ve cevap anahtarı yönünden doğrulanır.

5. **Konuşma Akademisi, Dinleme, Okuma ve Yazma**
   - **Konuşma Akademisi**: 15 günlük konuşma senaryosu, mikrofon/metin destekli sesli yanıt değerlendirmesi, 5–6+ turlu karşılıklı diyalog simülasyonları, 7 akıcı konuşma egzersizi (1 dakikalık zamanlayıcı dahil) ve telaffuz çalışmaları.
   - **Dinleme ve Okuma**: A1–B2 seviyelerinde diyalog, haber, röportaj, hikâye, tartışma ve akademik konuşmalar (`speechSynthesis tr-TR` + metin dökümü alternatifi).
   - **Yazma Atölyesi**: Cümle kurmadan B2 tartışma yazısına 8 görev türü ve anında Türkçe geri bildirim.

---

## Kurulum ve Çalıştırma

### 1. Statik Yerel Önizleme (Build gerektirmeden hemen çalışır)
Uygulama tarayıcı uyumlu ES Modülleri kullandığı için herhangi bir statik sunucuyla doğrudan açılabilir (ör. `http://localhost:4173/`).

### 2. Node.js / Vite Üretim Derlemesi
Node.js (v18+) kurulu bir bilgisayarda:
```bash
npm install
npm run validate:questions   # 10.000 soruyu doğrular
npm run dev                  # Vite geliştirme sunucusu
npm run build                # dist/ üretim çıktısı oluşturur
```

### 3. Supabase Kurulumu (Cihazlar Arası Senkronizasyon ve Bulut Kimlik Doğrulama)
1. Supabase projenizde `supabase/schema.sql` dosyasını SQL Editor üzerinden çalıştırın (tablolar, `resolve_login_email` fonksiyonu, RLS kuralları ve `avatars` storage bucket kurallarını oluşturur).
2. `.env.example` dosyasını `.env` olarak kopyalayıp kendi proje bilgilerinizi girin (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`). Hiçbir gizli `service_role` anahtarını istemci koduna koymayın.

### 4. Android (Capacitor) Paketi Oluşturma
Android Studio ve Android SDK kurulu bir ortamda:
```bash
npm install
npm run build
npx cap sync android
npx cap open android
```
Android Studio açıldığında **Build > Generate Signed Bundle / APK** üzerinden APK veya Play Store AAB çıktısı alabilirsiniz.
