# ANTIGRAVITY ANA GELİŞTİRME TALİMATI
## TÜRKÇE ÖĞRENİYORUM – A1/A2 Türkçe Öğrenme Platformu
### Web + PWA + Android (Capacitor) tek kod tabanı

Sen kıdemli bir full-stack geliştirici, mobil uygulama geliştiricisi, UX/UI tasarımcısı ve test mühendisi gibi çalışacaksın. Bu klasördeki `index.html`, mevcut uygulamanın TEK VE ASIL KAYNAK DOSYASIDIR. Önce dosyayı baştan sona incele, bütün JavaScript fonksiyonlarını, veri yapılarını, ekranları ve kullanıcı akışlarını çıkar. Dosyayı görmeden varsayım yapma. Mevcut işlevleri anlamadan silme veya yeniden yazma.

## 1. PROJENİN ANA HEDEFİ

Mevcut “TÜRKÇE ÖĞRENİYORUM” A1/A2 platformunu:
1. Bilgisayarda web sitesi olarak,
2. Android telefon ve tabletlerde kurulabilir PWA olarak,
3. Aynı kaynak kodundan derlenebilen Android uygulaması (APK/AAB) olarak,
4. Akıllı tahta ve geniş ekranlarda sunum/öğretim aracı olarak

çalışır hâle getir.

**Temel mimari kararı:** Tek uygulama, tek kod tabanı, ortak arayüz ve ortak iş mantığı. Web, PWA ve Android için birbirinden bağımsız üç uygulama üretme. Web sürümünü Vercel gibi statik barındırma ortamında yayınlanabilir tut. Android tarafında Capacitor kullan. PWA ve Capacitor Android sürümleri aynı web uygulamasını kullansın.

Kullanıcı Antigravity'de bu klasörü açarak projeyi geliştirecek. Sen yalnızca öneri sunma; dosyaları gerçekten oluştur, düzenle, gerekli bağımlılıkları kur, uygulamayı çalıştır, test et ve sorunları gider. Her aşamada mevcut çalışan özellikleri koru.

## 2. MEVCUT DOSYAYI KORUMA VE ÖN ANALİZ

`index.html` içindeki mevcut içerik ve özellikleri başlangıç noktası kabul et. Özellikle aşağıdaki yapıları koru ve çalıştıklarını doğrula:

- Uygulama adı: **TÜRKÇE ÖĞRENİYORUM**
- Türkçe arayüz ve Türkçe karakter desteği.
- A1 ve A2 seviyeleri.
- 30 öğrenme kategorisi.
- Dinamik soru bankası üretimi ve benzersiz soru kimlikleri.
- Kelime bilgisi, dil bilgisi, okuma, dinleme, konuşma, yazma ve sınav çalışmaları.
- Çoktan seçmeli, doğru/yanlış, boşluk doldurma, eşleştirme, cümle sıralama, resimli soru ve okuma anlama türleri.
- Şimdiki zaman (-yor), geçmiş zaman (-di/-miş), gelecek zaman (-acak/-ecek), zamirler, iyelik ekleri, durum ekleri, sayılar, tarihler ve saatler.
- Türkçe karakter normalizasyonu ve esnek cevap kontrolü.
- Sınav süresi, soru geçişleri, cevap kaydı, sınavı bitirme, sonuç ekranı, doğru/yanlış/boş sayıları ve kategori bazlı sonuçlar.
- Dinleme diyalogları, sesli okuma, metin gösterme ve dinleme soruları.
- Mikrofonla konuşma tanıma (tarayıcı destekliyorsa), yazıyla cevap verme alternatifi ve konuşma geri bildirimi.
- Kelime kartları, öğrenildi/tekrar edilmeli/zor gibi kelime durumları.
- Gelişim ekranı, geçmiş sınavlar, toplam cevaplanan soru, çalışma süresi, günlük hedef, seri ve rozetler.
- Profil/öğrenci adı.
- Yönetim alanı, soru arama/filtreleme ve özel soru ekleme/düzenleme/silme işlevleri varsa bunların korunması.
- JSON yedek dışa aktarma ve içe aktarma.
- Uygulama bağlantısını paylaşma.
- Akıllı tahta modu, tam ekran, büyük yazı ve geniş dokunmatik alanlar.
- Var olan SVG çizimleri, kelime görselleri, açıklamalar ve örnekler.

Önemli: Kaynakta “1.050+ soru” hedefi yazıyor. Gerçek üretilen soru sayısını uygulama içinde hesapla ve göster. Sayı 1.050'nin altında ise gerçeğe aykırı biçimde 1.050+ yazma; soru üretimini güvenilir ve benzersiz olacak şekilde tamamla. Tekrarlanan veya dil bilgisi bakımından hatalı soruları tespit et. Mevcut içerikleri sessizce kaybetme.

## 3. ÖNCE DENETİM, SONRA UYGULAMA

İlk olarak:
- Tüm dosyayı ve tüm fonksiyonları incele.
- Ekran/sekme listesini çıkar.
- Kullanıcı akışlarını çıkar.
- Kullanılan tarayıcı API'lerini belirle.
- Verinin nerede ve nasıl saklandığını belirle.
- Çalışmayan, eksik, hatalı veya yalnızca belirli tarayıcılarda çalışan özellikleri tespit et.
- Tespitlerini `PROJECT_AUDIT.md` dosyasına yaz.
- Sonra düzeltmeleri uygula.

Mevcut dosya tek HTML içinde JavaScript, CSS, Tailwind CDN ve Google Fonts kullanıyor. Gerekli olduğunda projeyi düzenli bir Vite tabanlı yapıya dönüştür; ancak geçiş sırasında hiçbir özelliği kaybetme. Önerilen yapı:

```text
/
├── index.html
├── package.json
├── vite.config.js
├── capacitor.config.ts
├── public/
│   ├── manifest.webmanifest
│   ├── sw.js
│   ├── icons/
│   │   ├── icon-192.png
│   │   ├── icon-512.png
│   │   └── maskable-512.png
│   └── ...
├── src/
│   ├── main.js
│   ├── styles/
│   ├── app/
│   ├── data/
│   ├── services/
│   └── utils/
├── android/                 # Capacitor tarafından oluşturulacak
├── tests/
├── README.md
├── PROJECT_AUDIT.md
└── .gitignore
```

Bu yapı öneridir; mevcut kodu analiz ettikten sonra daha uygun bir yapı seçebilirsin. Gereksiz karmaşıklık oluşturma. Backend, veritabanı veya kullanıcı hesabı sistemini kendiliğinden ekleme.

## 4. WEB SİTESİ GEREKSİNİMLERİ

- `npm install` ve `npm run dev` ile yerel geliştirme açılmalı.
- `npm run build` hatasız üretim derlemesi yapmalı.
- Üretim çıktısı Vercel'de yayınlanabilmeli.
- Vercel için gerekli ayarları ve `vercel.json` ihtiyacını değerlendir; gerekmiyorsa gereksiz dosya ekleme.
- Sayfa yenilendiğinde uygulama doğru açılmalı.
- Tüm sekmeler, butonlar, formlar, modallar, filtreler ve sınav akışları çalışmalı.
- Tarayıcı konsolunda kritik hata olmamalı.
- Harici CDN bağımlılıklarını mümkün olduğunca kaldır. Tailwind kullanılacaksa üretim derlemesine dahil et; yalnızca CDN üzerinden çalışan bir yapı bırakma.
- Google Fonts yüklenemezse sistem yazı tipleriyle okunabilir görünüm korunmalı.
- Türkçe karakterler, emoji ve SVG'ler bozulmamalı.
- Klavye ile kullanım, odak görünürlüğü ve erişilebilir etiketler sağlanmalı.

## 5. PWA GEREKSİNİMLERİ

Uygulama Android Chrome üzerinden “Ana ekrana ekle / Uygulamayı yükle” ile kurulabilmeli.

Gerekli özellikler:
- Doğru `manifest.webmanifest`.
- Uygulama adı: TÜRKÇE ÖĞRENİYORUM.
- Kısa ad: Türkçe Öğreniyorum.
- `display: standalone`.
- Uygun tema ve arka plan renkleri.
- 192x192 ve 512x512 PNG ikonlar; mümkünse maskable ikon.
- HTTPS üzerinde service worker kaydı.
- Uygulamanın temel arayüzü ve gerekli statik dosyaları çevrimdışı açılabilmeli.
- Önbellek stratejisi sürüm kontrollü olmalı; yeni sürüm yayınlandığında eski dosyalar temizlenmeli.
- Güncelleme bulunduğunda kullanıcıya anlaşılır “Yeni sürüm hazır” bildirimi sun; kullanıcı çalışmasını kaybetmeden yenileyebilsin.
- Çevrimdışı kullanımda internet gerektiren özellikler için açık uyarı göster.
- PWA kurulumu desteklenmeyen tarayıcıda uygulama normal web sitesi olarak çalışmaya devam etmeli.
- Service worker kayıt hatası uygulamanın açılmasını engellememeli.

## 6. ANDROID UYGULAMASI – CAPACITOR

Capacitor ile aynı web uygulamasından Android projesi oluştur.

- Güncel ve birbiriyle uyumlu kararlı Capacitor paketlerini kullan.
- `capacitor.config.ts` doğru `appId`, `appName` ve `webDir` değerleriyle oluştur.
- `appId` için örnek: `com.turkceogreniyorum.app`. Uygunsa kullan; değiştirirsen README'de belirt.
- Android projesini oluştur ve `npx cap sync android` çalıştır.
- Android Studio'da açılabilir proje üret.
- Android telefon ve tablet ekranlarına uyumlu olsun.
- Durum çubuğu, gezinme çubuğu, güvenli alanlar ve ekran yönü doğru ele alınsın.
- Geri tuşu davranışı mantıklı olsun: önce açık modal/ekran kapansın, aktif sınav varsa kullanıcı uyarılsın; uygulama beklenmedik şekilde kapanmasın.
- Klavye açıldığında metin alanları görünür kalsın ve ekran taşmasın.
- Dokunma hedefleri yeterince büyük olsun.
- Uygulama simgesi ve açılış ekranı oluştur.
- Gereksiz izin isteme.
- Mikrofon izni yalnızca konuşma özelliği kullanıcı tarafından başlatıldığında istenmeli.
- Mikrofon reddedilirse yazılı cevap yöntemi kullanılabilmeli.
- Web ve Android'de ortak kod ve ortak tasarım kullan.
- Android uygulaması çevrimdışı temel öğrenme işlevlerini sürdürebilmeli.

Komutları README'ye yaz:
- Android platformunu ekleme
- Web derlemesi
- Capacitor senkronizasyonu
- Android Studio'da açma
- Debug APK üretme
- Release APK/AAB üretme ve imzalama

Android SDK/Android Studio/Java ortamı mevcut değilse bunu açıkça raporla; APK üretildiğini iddia etme. Bu durumda Android projesini ve çalıştırılabilir derleme talimatlarını hazırla.

## 7. VERİ KAYDI, YEDEKLEME VE CİHAZLAR ARASI DURUM

Mevcut uygulama `localStorage` kullanıyor. Bu, aynı tarayıcı/uygulama kurulumunda veri saklar; web tarayıcısı ile Android uygulaması arasında kendiliğinden eşitlenmez. Bu gerçeği kullanıcıya açıkça anlat.

İstenen davranış:
- Mevcut öğrenci ilerlemesi kaybolmamalı.
- Var olan `STORE_KEY` ve veri alanları için sürümlü veri şeması/migrasyon mekanizması oluştur.
- Eski `localStorage` verisini okuyup yeni yapıya güvenli şekilde aktar.
- İlk kurulumda sahte örnek sınav sonuçları, uydurma çalışma dakikaları veya önceden kazanılmış rozetler gerçek öğrenci verisi gibi gösterilmesin. Mevcut örnek/demo verilerini güvenli biçimde ayır; kullanıcının gerçek kayıtlarını silme.
- Her önemli değişiklikte veri kaydı güvenilir olmalı.
- JSON dışa aktarma ve içe aktarma korunmalı, doğrulanmalı ve hatalı dosyada veri bozulmamalı.
- İçe aktarmadan önce mevcut verinin üzerine yazılacağı kullanıcıya açıklanmalı ve yedek önerilmeli.
- İçe aktarılan veride alan doğrulaması ve boyut kontrolü yapılmalı.
- Sınav devam ederken sayfa yenilenirse mümkünse sınav durumu geri yüklenebilmeli; en azından kayıp riski kullanıcıya bildirilmeli.
- Tarihler yerel saat dilimine uygun hesaplanmalı. UTC tarihinden kaynaklanan gün kayması olmasın.
- Günlük çalışma sayacı yalnızca uygulama açık ve gerçekten aktifken ilerlesin; arka planda veya uygulama kapalıyken dakika eklemesin.
- Günlük seri, gerçek çalışma yapılan günlere göre hesaplansın; uygulamayı açmak tek başına çalışma sayılmasın.
- Çoklu sekme ve eşzamanlı kayıt çakışmaları güvenli ele alınsın.

İlk sürümde kullanıcı hesabı/backend olmadan yerel kayıt + dışa/içe aktarma yaklaşımını koru. Kullanıcı onayı olmadan üçüncü taraf bulut servisine veri gönderme. İleride cihazlar arası senkronizasyon eklemek için veri katmanını servis olarak soyutla; fakat backend'i bu görev kapsamında kendiliğinden kurma.

## 8. SES, DİNLEME VE KONUŞMA

Mevcut Web Speech API kullanımını incele ve iyileştir:
- Türkçe seslendirme dili `tr-TR` olmalı.
- Cihazda Türkçe ses yoksa uygun ve anlaşılır geri bildirim ver.
- Seslendirme başlat/durdur kontrolleri olmalı.
- Sayfa/sekme değişiminde gereksiz ses devam etmemeli.
- Konuşma tanıma desteklenmeyen cihazlarda yazılı yanıt alternatifi daima görünür olmalı.
- Mikrofon izni reddi, bağlantı kesilmesi, sessiz ortam, tanıma hatası gibi durumlarda uygulama çökmemeli.
- Konuşma tanıma sonucunu “yapay zekâ tarafından kusursuz değerlendirme” diye sunma. Mevcut anahtar kelime ve örnek cümle tabanlı geri bildirimin sınırlarını kullanıcıya dürüstçe göster.
- Dinleme etkinliklerinde ses, tekrar hakkı, transkript ve soru yanıtları doğru çalışmalı.
- Sınav ve alıştırma modlarının ses tekrar limitleri korunmalı.

## 9. TASARIM VE KULLANICI DENEYİMİ

Mevcut renk kimliğini ve öğrenme odaklı tasarım dilini geliştir; tamamen farklı bir ürüne dönüştürme.

- Modern, sade, güven veren, eğitim odaklı arayüz.
- Telefon: tek sütun, alt gezinme veya kolay erişilen menü, parmakla rahat kullanım.
- Tablet: dengeli iki sütun ve uygun boşluklar.
- Bilgisayar: geniş ekranı verimli kullanan içerik alanı.
- Akıllı tahta: büyük yazılar, büyük butonlar, yüksek kontrast, geniş dokunma alanları ve tam ekran.
- 320 px genişlikten büyük masaüstü ekranlara kadar yatay taşma olmamalı.
- Metinler kesilmemeli, butonlar ekran dışına çıkmamalı.
- Renk tek başına doğru/yanlış göstergesi olmamalı; ikon/metin de kullanılmalı.
- Hareket azaltma tercihi (`prefers-reduced-motion`) dikkate alınmalı.
- Yükleniyor, boş durum, hata ve başarı durumları tasarlanmalı.
- Öğrenci adı ve kişisel veriler gereksiz yere ekranda/URL'de gösterilmemeli.
- Arayüzün tüm metinleri Türkçe ve yazım kurallarına uygun olmalı.

## 10. EĞİTİMSEL İÇERİK VE SORU KALİTESİ

- A1 ve A2 ayrımı tutarlı olmalı.
- Soru, seçenek, doğru cevap ve açıklama birbiriyle uyumlu olmalı.
- Aynı sorunun farklı kimlikle tekrar eklenmesini engelle.
- Çoktan seçmeli sorularda doğru seçenek mutlaka seçenekler içinde bulunmalı.
- Yanlış seçenekler doğru cevabın aynısı olmamalı.
- Eşleştirme ve cümle sıralama cevap kontrolleri doğru çalışmalı.
- Türkçe büyük/küçük harf ve karakter karşılaştırmaları korunmalı.
- Esnek yazım toleransı yanlış cevapları doğru kabul edecek kadar geniş olmamalı.
- Açıklamalar öğrencinin seviyesine uygun, kısa ve öğretici olmalı.
- Soru bankasındaki dil bilgisi ve yazım hatalarını tespit et; düzeltmeleri raporla.
- Mevcut soru içeriğini topluca silme veya rastgele değiştirme.
- Kategori ve seviye filtreleri tüm ekranlarda tutarlı çalışmalı.

## 11. GÜVENLİK VE KOD KALİTESİ

- `innerHTML` ile kullanıcıdan gelen metin basılırken XSS riskini önle; mevcut `escapeHtml` fonksiyonunu değerlendir ve gereken yerlerde uygula.
- Kullanıcı girdilerini doğrula.
- JSON içe aktarma sırasında güvenilmeyen içeriği çalıştırma.
- Hassas bilgi veya öğrenci verisini konsola yazma.
- Gereksiz izin veya takip/analitik ekleme.
- Bağımlılıkları makul seviyede tut; kullanılmayan paketleri ekleme.
- Kodda hataları sessizce yutan boş `catch` bloklarını kritik işlemlerde anlamlı hata yönetimiyle değiştir.
- Uygulama hatalarında kullanıcıya Türkçe, anlaşılır mesaj göster.
- Kod okunabilir ve bakımı kolay olsun.
- Büyük bir yeniden yazım gerekiyorsa önce mevcut işlevlerin eşdeğer testlerini oluştur.

## 12. TEST VE KABUL KRİTERLERİ

Aşağıdaki senaryoları gerçekten çalıştır ve sonucu raporla:

### Web
1. Uygulama yerel geliştirme sunucusunda açılıyor.
2. Üretim derlemesi başarılı.
3. Ana sayfa ve sekmeler açılıyor.
4. Sınav başlatılıyor, cevaplanıyor, bitiriliyor ve sonuç kaydediliyor.
5. Sınav geçmişi ve gelişim ekranı doğru güncelleniyor.
6. Kelime öğrenme/tekrar durumu kaydediliyor.
7. Dinleme ve seslendirme çalışıyor veya desteklenmeyen durum doğru açıklanıyor.
8. Konuşma özelliği desteklenmiyorsa yazılı alternatif çalışıyor.
9. JSON yedeği indiriliyor ve geri yükleniyor.
10. Sayfa yenilenince kayıtlar korunuyor.
11. Yönetim alanındaki soru işlemleri çalışıyor.
12. Akıllı tahta modu açılıp kapanıyor.

### PWA
1. Manifest tarayıcı tarafından okunuyor.
2. Service worker başarıyla kaydoluyor.
3. Kurulum kriterleri karşılanıyor.
4. Uygulama çevrimdışı açılıyor.
5. Yeni sürüm önbellek güncellemesi veri kaybı oluşturmuyor.

### Mobil ve Android
1. 320 px, 360 px, 390 px ve tablet genişliklerinde görünüm kontrolü.
2. Ekran yatay/dikey kullanımında taşma yok.
3. Dokunma hedefleri yeterli.
4. Klavye açıldığında giriş alanları kullanılabiliyor.
5. Android geri tuşu davranışı test ediliyor.
6. Mikrofon izni verilmediğinde uygulama çalışmaya devam ediyor.
7. Capacitor Android projesi senkronize ediliyor.
8. APK üretilebiliyorsa debug APK gerçekten derleniyor.

Otomatik test altyapısı gerekiyorsa uygun ve hafif bir araç kur. En azından kritik işlevler için test ekle. Yapılmayan testleri yapılmış gibi gösterme.

## 13. TESLİM EDİLECEKLER

Bu klasörde aşağıdakileri hazırla:
- Çalışan web uygulaması kaynak kodu.
- PWA manifest ve service worker.
- Capacitor yapılandırması.
- Android platform projesi (ortam elveriyorsa).
- Uygulama ikonları.
- `README.md`: Türkçe, adım adım kurulum ve çalıştırma kılavuzu.
- `PROJECT_AUDIT.md`: ilk dosyanın analizi ve bulunan sorunlar.
- `CHANGELOG.md`: yapılan değişiklikler.
- `TEST_REPORT.md`: testler ve sonuçları.
- `.gitignore`.
- Gerekli test dosyaları.

README'de özellikle şu komutları ve açıklamaları ver:
- Web geliştirme sunucusunu başlatma.
- Web üretim derlemesi alma.
- Vercel'de yayınlama.
- PWA'yı Android telefona yükleme.
- Android Studio projesini açma.
- Android debug APK oluşturma.
- İmzalı release APK/AAB oluşturma.
- Uygulama sürümünü güncelleme.
- Öğrenci verisini yedekleme ve geri yükleme.

## 14. ÇALIŞMA YÖNTEMİ

Bu işi şu sırayla tamamla:
1. `index.html` dosyasını baştan sona incele.
2. Mevcut özellik envanterini ve riskleri `PROJECT_AUDIT.md` içine yaz.
3. Çalışan sürümün yedeğini proje içinde güvenli şekilde koru; ancak gereksiz ikinci kopyaları dağıtım çıktısına dahil etme.
4. Proje altyapısını kur.
5. Mevcut uygulamayı yeni yapıya taşı ve özellik eşitliğini doğrula.
6. Mobil tasarımı ve erişilebilirliği düzelt.
7. Veri migrasyonu ve yedeklemeyi güvenceye al.
8. PWA özelliklerini ekle.
9. Capacitor Android entegrasyonunu yap.
10. Testleri çalıştır, bulunan hataları düzelt.
11. README, changelog ve test raporunu tamamla.

Her aşamada:
- Önce dosyaları incele, sonra değiştir.
- Çalışan işlevleri koru.
- Belirsiz bir noktada veri kaybı yaratacak varsayım yapma.
- Gerekirse kararını kısa bir notla belgele.
- Bir hata oluştuğunda yalnızca hata mesajını yazıp bırakma; nedenini araştırıp düzelt.
- Kullanıcıdan onay almadan ücretli servis, API anahtarı, backend, üyelik veya abonelik ekleme.
- Gerçekten tamamlanmayan özelliği tamamlandı diye işaretleme.

## 15. SON KABUL ŞARTI

İş bittiğinde bana Türkçe olarak şu özeti ver:
1. Neler değiştirildi?
2. Hangi mevcut özellikler korundu?
3. Web sürümü nasıl çalıştırılır ve Vercel'e nasıl yüklenir?
4. PWA telefona nasıl kurulur?
5. Android APK nasıl oluşturulur?
6. Hangi testler başarıyla geçti?
7. Hangi özellikler cihaz/tarayıcı desteğine bağlı?
8. Hangi işler ortam eksikliği nedeniyle tamamlanamadı?
9. Öğrenci ilerlemesi web ve Android arasında otomatik eşitleniyor mu? Eşitlenmiyorsa nasıl aktarılır?

**En önemli kural:** Mevcut `index.html` dosyasını yalnızca örnek olarak görme; bu uygulamanın mevcut ürün temelidir. İçeriği, soru bankasını, Türkçe metinleri, ekranları ve özellikleri koruyarak gerçek, kullanılabilir, test edilmiş bir web + PWA + Android uygulamasına dönüştür. Önce analiz et, sonra uygula. Sadece plan veya kod parçacığı üretip işi bitmiş sayma.
