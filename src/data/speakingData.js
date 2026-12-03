// Konuşma Akademisi kapsamlı veri seti (A, B, C, D, E bölümleri)

export const SPEAKING_SCENARIOS = [
  {
    id: 'scn-1',
    level: 'A1',
    title: '1. Kendini Tanıtma',
    situation: 'Yeni başladığın Türkçe kursunda sınıf arkadaşlarına kendini tanıtıyorsun.',
    phrases: ['Merhaba, benim adım...', 'Ben ... ülkesinden / şehrinden geliyorum.', '... yaşındayım ve ... olarak çalışıyorum.', 'Türkçe öğrenmeyi çok seviyorum.'],
    modelReply: 'Merhaba, benim adım Leyla. Yirmi altı yaşındayım ve İzmir’de yaşıyorum. Mimar olarak çalışıyorum. Türkçe öğrenmeyi ve yeni insanlarla tanışmayı çok seviyorum.'
  },
  {
    id: 'scn-2',
    level: 'A1',
    title: '2. Yeni İnsanlarla Tanışma',
    situation: 'Bir kültür etkinliğinde yanındaki kişiyle tanışıp sohbet başlatıyorsun.',
    phrases: ['Tanıştığımıza çok memnun oldum.', 'Siz nerelisiniz?', 'Burada ne zamandır yaşıyorsunuz?', 'Görüşmek üzere, iyi günler!'],
    modelReply: 'Merhaba! Ben Kerem. Tanıştığımıza çok memnun oldum. Siz ne iş yapıyorsunuz ve bu semtte mi oturuyorsunuz?'
  },
  {
    id: 'scn-3',
    level: 'A1',
    title: '3. Alışveriş Yapma',
    situation: 'Mağazada bir kıyafetin bedenini, rengini ve fiyatını soruyorsun.',
    phrases: ['Affedersiniz, bunun orta bedeni var mı?', 'Fiyatı ne kadar?', 'Deneme kabini nerede?', 'Kartla ödeme yapabilir miyim?'],
    modelReply: 'Affedersiniz, bu mavi gömleğin orta bedeni var mı? Denemek istiyorum, kabin ne tarafta acaba? Fiyatı uygunsa kartla almak isterim.'
  },
  {
    id: 'scn-4',
    level: 'A1',
    title: '4. Restoranda Sipariş Verme',
    situation: 'Bir Türk restoranında garsonla konuşup sipariş veriyorsun.',
    phrases: ['Menüyü görebilir miyim?', 'Başlangıç olarak çorba istiyorum.', 'Acısız olabilir mi?', 'Hesabı rica edebilir miyim?'],
    modelReply: 'İyi akşamlar, menüyü görebilir miyim lütfen? Başlangıç için mercimek çorbası, ana yemek olarak da az acılı ızgara köfte ve ayran almak istiyorum.'
  },
  {
    id: 'scn-5',
    level: 'A2',
    title: '5. Doktorla Konuşma',
    situation: 'Aile sağlığı merkezinde şikâyetlerini doktora anlatıyorsun.',
    phrases: ['İki gündür başım ve boğazım ağrıyor.', 'Biraz ateşim var.', 'İlaçlara alerjim yok.', 'Günde kaç kez kullanmalıyım?'],
    modelReply: 'Merhaba doktor hanım. Dünden beri boğazımda ağrı ve hafif ateşim var. Herhangi bir ilaca alerjim yok. Yazdığınız ilacı yemeklerden önce mi sonra mı içmeliyim?'
  },
  {
    id: 'scn-6',
    level: 'A2',
    title: '6. Yol Tarifi İsteme',
    situation: 'Bilmediğin bir semtte metro istasyonuna veya müzeye ulaşmaya çalışıyorsun.',
    phrases: ['Affedersiniz, metro istasyonuna nasıl gidebilirim?', 'Buradan yürüyerek kaç dakika sürer?', 'Trafik ışığından sağa mı döneyim?', 'Çok yardımcı oldunuz, teşekkürler.'],
    modelReply: 'Affedersiniz, en yakın metro istasyonuna nasıl gidebilirim? Bu caddeden düz yürüyüp ikinci kavşaktan sola dönmem yeterli olur mu?'
  },
  {
    id: 'scn-7',
    level: 'A2',
    title: '7. Telefon Görüşmesi Yapma',
    situation: 'Bir kurs veya kargo firmasını telefonla arayıp bilgi alıyorsun.',
    phrases: ['Alo, iyi günler. ... hakkında bilgi almak istiyordum.', 'Sesinizi biraz kesik duyuyorum, tekrar eder misiniz?', 'Randevumu yarın saat üçe alabilir miyiz?', 'Teşekkür ederim, iyi çalışmalar.'],
    modelReply: 'İyi günler, ben Ahmet Yılmaz. Kargomun teslimat saati hakkında bilgi almak için aramıştım. Mümkünse teslimatı yarın öğleden sonraya alabilir miyiz?'
  },
  {
    id: 'scn-8',
    level: 'B1',
    title: '8. İş Görüşmesine Katılma',
    situation: 'Başvurduğun pozisyon için mülakatta kendini ve güçlü yönlerini anlatıyorsun.',
    phrases: ['Önceki işimde ... alanında üç yıl deneyim kazandım.', 'Ekip çalışmasına yatkınım ve sorumluluk almaktan çekinmem.', 'Bu kurumun vizyonu ilgimi çekti.', 'Zaman yönetiminde planlı çalışırım.'],
    modelReply: 'Önceki görevimde proje koordinasyonu alanında üç yıl çalıştım. Özellikle kriz anlarında sakin kalıp çözüm üretme konusunda güçlüyüm. Kurumunuzun yenilikçi yaklaşımına katkı sunmak istiyorum.'
  },
  {
    id: 'scn-9',
    level: 'B1',
    title: '9. Bir Sorunu Açıklama',
    situation: 'Aldığın üründe veya apartmanda yaşanan bir arızayı nazik ve net biçimde bildiriyorsun.',
    phrases: ['Maalesef şöyle bir sorunla karşılaştım...', 'Geçen hafta aldığım ürün çalışmıyor.', 'Bu durumun en kısa sürede çözülmesini rica ediyorum.', 'Değişim veya onarım yapılabilir mi?'],
    modelReply: 'Merhaba, geçen salı sipariş ettiğim kulaklığın sol tarafından hiç ses gelmiyor. Faturam yanımda; mümkünse ürün değişimi ya da teknik inceleme yapılmasını rica ediyorum.'
  },
  {
    id: 'scn-10',
    level: 'B1',
    title: '10. Fikir Belirtme',
    situation: 'İş veya okul toplantısında bir konu hakkında kendi düşünceni açıklıyorsun.',
    phrases: ['Bana göre / Bence...', 'Bu konuda şöyle düşünüyorum:', 'Bir yandan ... diğer yandan ...', 'Örnek vermek gerekirse...'],
    modelReply: 'Bence haftalık toplantıları otuz dakikayla sınırlandırmak çok daha verimli olur. Çünkü hem önemli kararlara odaklanırız hem de diğer işlere daha çok zaman kalır.'
  },
  {
    id: 'scn-11',
    level: 'B1',
    title: '11. Bir Olayı Anlatma',
    situation: 'Geçen hafta başına gelen ilginç veya beklenmedik bir olayı anlatıyorsun.',
    phrases: ['Geçen hafta başıma çok ilginç bir olay geldi.', 'Tam evden çıkacaktım ki...', 'Neyse ki sonunda her şey yoluna girdi.', 'O an gerçekten çok şaşırdım.'],
    modelReply: 'Geçen hafta tren istasyonuna giderken yağmura yakalandım ve şemsiyem bozuldu. Tam ıslanmak üzereyken bir esnaf bana geçici bir şemsiye verdi, ertesi gün geri götürüp teşekkür ettim.'
  },
  {
    id: 'scn-12',
    level: 'B1',
    title: '12. Geçmiş Deneyimlerden Bahsetme',
    situation: 'Daha önce katıldığın bir eğitim, yolculuk veya iş deneyimini paylaşıyorsun.',
    phrases: ['Daha önce ... konusunda deneyim kazanmıştım.', 'Başlangıçta biraz zorlandım ama zamanla alıştım.', 'Bu süreç bana ... öğretti.', 'Hayatımda unutamayacağım bir tecrübeydi.'],
    modelReply: 'İki yıl önce gönüllü bir çevre projesine katılmıştım. Başta farklı şehirlerden insanlarla uyum sağlamak zordu ama zamanla güçlü bir ekip olduk ve bana çok şey kattı.'
  },
  {
    id: 'scn-13',
    level: 'B1',
    title: '13. Gelecek Planlarını Anlatma',
    situation: 'Önümüzdeki bir yıl içindeki eğitim, kariyer ve dil hedeflerini paylaşıyorsun.',
    phrases: ['Önümüzdeki yıl ... yapmayı planlıyorum.', 'Hedefim Türkçeyi B2 düzeyinde akıcı konuşmak.', 'Bunun için her gün düzenli pratik yapacağım.', 'Umarım kısa sürede istediğim sonuca ulaşırım.'],
    modelReply: 'Gelecek yıl yüksek lisans başvurusu yapmayı planlıyorum. Bunun için öncelikle Türkçemi B2 seviyesine çıkarmak ve her gün altmış dakika düzenli çalışmak istiyorum.'
  },
  {
    id: 'scn-14',
    level: 'B2',
    title: '14. Bir Konuda Tartışma',
    situation: 'Yapay zekâ, şehir yaşamı veya uzaktan eğitim üzerine farklı bir görüşe saygıyla karşılık veriyorsun.',
    phrases: ['Söylediklerinize kısmen katılıyorum ancak...', 'Şu noktayı göz ardı etmemek gerekir:', 'Veriler incelendiğinde görülüyor ki...', 'Bu açıdan bakıldığında...'],
    modelReply: 'Görüşünüzün pratik yönüne kısmen katılıyorum; ancak teknolojik hız kadar etik kurallar da dikkate alınmalıdır. Aksi hâlde kısa vadeli kolaylık uzun vadeli sorunlar doğurabilir.'
  },
  {
    id: 'scn-15',
    level: 'B2',
    title: '15. Karşılıklı Sohbet Etme',
    situation: 'Bir arkadaşınla kültür, kitaplar ve güncel gelişmeler hakkında akıcı ve doğal bir sohbet yürütüyorsun.',
    phrases: ['Sahi mi? Bunu hiç duymamıştım!', 'Aslına bakarsan ben de benzer bir durum yaşadım.', 'Bu konuyu biraz daha açar mısın?', 'Gerçekten ufuk açıcı bir sohbet oldu.'],
    modelReply: 'Aslına bakarsan ben de son dönemde sesli kitap dinlemeye başladım. Başta alışamam sanıyordum ama yürüyüş yaparken dinlemek oldukça keyifli ve öğretici geliyor.'
  }
];

export const SPEAKING_QA_PROMPTS = [
  {
    id: 'sqa-1',
    level: 'A2',
    prompt: 'Boş zamanlarında neler yapmaktan hoşlanırsın? Neden?',
    keywords: ['çünkü', 'severim', 'hoşlan', 'için', 'kitap', 'spor', 'yürüyüş', 'müzik', 'arkadaş'],
    minWords: 12,
    modelAnswer: 'Boş zamanlarımda genellikle sahilde yürüyüş yapmaktan ve Türkçe hikâye kitapları okumaktan hoşlanırım. Çünkü hem dinleniyorum hem de günlük hayatta kullanabileceğim yeni kelimeler öğreniyorum.'
  },
  {
    id: 'sqa-2',
    level: 'B1',
    prompt: 'Bugüne kadar gittiğin veya görmek istediğin bir şehri anlat. Seni en çok ne etkiledi?',
    keywords: ['şehir', 'kültür', 'tarih', 'çünkü', 'bence', 'insan', 'yemek', 'etkile'],
    minWords: 18,
    modelAnswer: 'Geçen yaz Kapadokya’yı ziyaret etmiştim ve bölgenin doğal yapısı beni çok etkiledi. Sabah gün doğumunda balonları izlemek unutulmazdı; ayrıca yöresel yemekler de oldukça lezzetliydi.'
  },
  {
    id: 'sqa-3',
    level: 'B1',
    prompt: 'Yeni bir dil öğrenirken en çok hangi yöntem sana yardımcı oluyor? Açıkla.',
    keywords: ['pratik', 'dinle', 'konuş', 'tekrar', 'çünkü', 'düzenli', 'kelime', 'fark'],
    minWords: 18,
    modelAnswer: 'Bana göre yeni bir dil öğrenirken en etkili yöntem her gün kısa ama düzenli konuşma ve dinleme pratiği yapmaktır. Sadece kural ezberlemek yerine kelimeleri cümle içinde kullandığımda daha kalıcı oluyor.'
  },
  {
    id: 'sqa-4',
    level: 'B2',
    prompt: 'Uzaktan çalışmanın çalışanların verimliliği ve sosyal ilişkileri üzerindeki etkilerini nasıl değerlendiriyorsun?',
    keywords: ['ancak', 'buna karşın', 'verimlilik', 'denge', 'iletişim', 'avantaj', 'zorluk'],
    minWords: 24,
    modelAnswer: 'Uzaktan çalışma yolda geçen zamanı ortadan kaldırdığı için bireysel verimliliği artırabiliyor; ancak yüz yüze iletişimin azalması ekip bağlarını zayıflatabiliyor. Bu nedenle hibrit modelin en dengeli çözüm olduğunu düşünüyorum.'
  },
  {
    id: 'sqa-5',
    level: 'B2',
    prompt: 'Büyük şehirlerde toplu taşımanın güçlendirilmesi neden önemlidir? Somut önerilerle açıkla.',
    keywords: ['trafik', 'çevre', 'toplu taşıma', 'örneğin', 'dolayısıyla', 'çözüm', 'ulaşım'],
    minWords: 24,
    modelAnswer: 'Toplu taşımanın güçlendirilmesi yalnızca trafik sıkışıklığını azaltmakla kalmaz, aynı zamanda hava kirliliğini de önler. Örneğin metro ağlarının bisiklet yollarıyla entegre edilmesi insanları özel araç yerine toplu taşımaya teşvik edecektir.'
  }
];

export const DIALOGUE_SCENARIOS = [
  {
    id: 'dlg-tanisma',
    level: 'A2',
    title: 'Günlük Sohbet ve Tanışma',
    partnerName: 'Elif (Türkçe Partneri)',
    opening: 'Merhaba! Bugün nasılsınız? Gününüz nasıl geçiyor?',
    turns: [
      {
        matchAny: ['iyi', 'güzel', 'harika', 'teşekkür', 'fena değil', 'yorgun', 'yoğun'],
        reply: 'Bunu duyduğuma sevindim! Peki, bugün işten veya okuldan sonra neler yapmayı planlıyorsunuz?',
        fallback: 'Anladım, her günümüz farklı geçebiliyor. Peki, bugün işten ya da okuldan sonra boş zamanınızda ne yapmayı planlıyorsunuz?'
      },
      {
        matchAny: ['kitap', 'spor', 'yürüyüş', 'ev', 'dinlen', 'çalış', 'film', 'arkadaş', 'kahve', 'türkçe'],
        reply: 'Harika bir plan! Ben de akşamları yürüyüş yapıp kitap okumayı seviyorum. Bu arada ne zamandır Türkçe öğreniyorsunuz?',
        fallback: 'Kulağa güzel geliyor. Peki, ne zamandır Türkçe öğreniyorsunuz ve hangi seviyeyi hedefliyorsunuz?'
      },
      {
        matchAny: ['ay', 'yıl', 'hafta', 'gün', 'yeni', 'a1', 'a2', 'b1', 'b2', 'kurs'],
        reply: 'Düzenli çalışmaya devam ederseniz çok hızlı ilerlersiniz. Sizce Türkçede konuşurken en çok zorlandığınız konu hangisi?',
        fallback: 'Harika! Sizce Türkçede en çok hangi konuda pratik yapmaya ihtiyaç duyuyorsunuz: kelime, dil bilgisi mi yoksa telaffuz mu?'
      },
      {
        matchAny: ['ek', 'zaman', 'kelime', 'telaffuz', 'dinle', 'konuş', 'gramer', 'dil bilgisi', 'hızlı'],
        reply: 'Çok anlaşılır bir durum! Özellikle ekleri günlük cümleler içinde sesli tekrar etmek çok işe yarar. Hafta sonları genellikle nerelere gitmekten hoşlanırsınız?',
        fallback: 'Kesinlikle haklısınız, pratik yaptıkça çok kolaylaşır. Hafta sonları şehirde vakit geçirmek için nereleri tercih edersiniz?'
      },
      {
        matchAny: ['park', 'sahil', 'kafe', 'müze', 'sinema', 'ev', 'pazar', 'doğa', 'arkadaş'],
        reply: 'Çok keyifliymiş! Son olarak, Türk mutfağında en sevdiğiniz yemek veya içecek hangisi?',
        fallback: 'Ne güzel! Peki sohbeti kapatmadan önce sorayım: Türk yemekleri arasında favoriniz hangisi?'
      },
      {
        matchAny: ['çay', 'kahve', 'kebap', 'börek', 'çorba', 'baklava', 'pide', 'mantı', 'simit', 'menemen', 'köfte'],
        reply: 'Harika bir seçim! Bugünkü karşılıklı sohbetimiz çok akıcıydı. Bir sonraki turda görüşmek üzere, başarılar dilerim!',
        fallback: 'Afiyet olsun! Bugünkü karşılıklı diyaloğumuzu başarıyla tamamladınız. Türkçe pratiğinize böyle devam edin!'
      }
    ]
  },
  {
    id: 'dlg-is',
    level: 'B1',
    title: 'İş Görüşmesi Simülasyonu',
    partnerName: 'İnsan Kaynakları Uzmanı (Mert Bey)',
    opening: 'Hoş geldiniz. Görüşmeye başlamadan önce bize kısaca kendinizden ve önceki deneyiminizden bahseder misiniz?',
    turns: [
      {
        matchAny: ['çalış', 'deneyim', 'mezun', 'yıl', 'proje', 'ekip', 'öğrenci', 'mühendis', 'öğretmen', 'adım'],
        reply: 'Teşekkürler, oldukça değerli bir geçmişiniz var. Peki sizce ekibimize katabileceğiniz en güçlü yönünüz nedir?',
        fallback: 'Anlıyorum. Peki profesyonel yaşamda sizi diğer adaylardan ayıran en güçlü özelliğiniz nedir?'
      },
      {
        matchAny: ['plan', 'iletişim', 'sorumlu', 'çözüm', 'hızlı', 'uyum', 'sabır', 'ekip', 'analiz', 'düzen'],
        reply: 'Çok güzel. İş yerinde beklenmedik bir sorun veya zaman baskısı yaşadığınızda nasıl bir yol izlersiniz?',
        fallback: 'Ekip uyumu çok önemli. Yoğun bir teslim tarihi yaklaşırken beklenmedik bir sorun çıkarsa nasıl tepki verirsiniz?'
      },
      {
        matchAny: ['sakin', 'öncelik', 'konuş', 'plan', 'yardım', 'çöz', 'analiz', 'böl', 'adım'],
        reply: 'Oldukça yapıcı bir yaklaşım. Şirketimizde neden çalışmak istediğinizi kısaca paylaşır mısınız?',
        fallback: 'Profesyonel bir bakış açısı. Peki kurumumuzu tercih etmenizin temel nedeni nedir?'
      },
      {
        matchAny: ['geliş', 'vizyon', 'öğren', 'kariyer', 'başarı', 'değer', 'ekip', 'proje', 'katkı'],
        reply: 'Beş yıl sonra kendinizi kariyerinizde hangi konumda görmek istiyorsunuz?',
        fallback: 'Çok güzel. Uzun vadeli hedeflerinizi merak ediyorum: Beş yıl içinde nasıl bir rol üstlenmek istersiniz?'
      },
      {
        matchAny: ['yönet', 'uzman', 'lider', 'yüksek', 'kendimi', 'geliştir', 'deneyim', 'proje'],
        reply: 'Hedefleriniz çok net. Son olarak bize sormak istediğiniz bir soru var mı?',
        fallback: 'Harika. Görüşmemizi bitirmeden önce çalışma düzenimiz veya pozisyon hakkında sormak istediğiniz bir şey var mı?'
      },
      {
        matchAny: ['evet', 'saat', 'ekip', 'eğitim', 'hibrit', 'hayır', 'teşekkür', 'soru', 'ne zaman'],
        reply: 'Memnuniyetle yanıtlarız; ekibimiz haftada üç gün ofis, iki gün uzaktan hibrit düzenle çalışıyor ve sürekli eğitim desteği sunuyoruz. Katılımınız için çok teşekkür ederiz!',
        fallback: 'Bilgilendirmeniz için teşekkürler. Süreç hakkında en kısa sürede size dönüş yapacağız. Başarılı bir mülakat pratiğiydi!'
      }
    ]
  },
  {
    id: 'dlg-tartisma',
    level: 'B2',
    title: 'B2 Güncel Tartışma: Şehir Yaşamı ve Teknoloji',
    partnerName: 'Moderatör (Dr. Selin)',
    opening: 'Merhaba! Bugünkü B2 konuşma oturumumuzda şunu tartışıyoruz: Sizce dijital teknolojiler insanları birbirine yakınlaştırıyor mu, yoksa yalnızlaştırıyor mu?',
    turns: [
      {
        matchAny: ['yakın', 'yalnız', 'bence', 'hem', 'ancak', 'iletişim', 'ekran', 'sosyal', 'hızlı'],
        reply: 'İlginç bir tespit. Görüşünüzü günlük yaşamdan somut bir örnekle destekleyebilir misiniz?',
        fallback: 'Bu bakış açısını açalım lütfen. Günlük yaşamdan somut bir örnek verir misiniz?'
      },
      {
        matchAny: ['örneğin', 'mesela', 'aile', 'arkadaş', 'uzak', 'mesaj', 'telefon', 'toplantı', 'yüz yüze'],
        reply: 'Haklısınız, coğrafi mesafeleri aşsa da aynı odadaki sohbeti azaltabiliyor. Peki gençlerin sosyal medya kullanımını sınırlamak çözüm olur mu?',
        fallback: 'Çok yerinde bir örnek. Peki sizce zaman sınırı veya dijital detoks uygulamaları gerçekten kalıcı bir çözüm sağlar mı?'
      },
      {
        matchAny: ['çözüm', 'bilinç', 'sınır', 'eğitim', 'aile', 'farkındalık', 'yasak', 'denge'],
        reply: 'Yasaktan ziyade bilinç ve denge vurgusu önemli. Eğitim kurumları bu konuda nasıl bir sorumluluk üstlenmeli?',
        fallback: 'Anladım. Peki okulların veya iş yerlerinin dijital dengeyi korumak için nasıl adımlar atması gerekir?'
      },
      {
        matchAny: ['okul', 'ders', 'etkinlik', 'spor', 'sanat', 'mola', 'saat', 'rehber', 'atölye'],
        reply: 'Kesinlikle. Son olarak, önümüzdeki on yılda iletişim alışkanlıklarımızın nasıl değişeceğini öngörüyorsunuz?',
        fallback: 'Harika öneriler. Oturumu kapatırken şunu sormak isterim: Gelecek on yılda sizce iletişim nasıl dönüşecek?'
      },
      {
        matchAny: ['yapay zeka', 'sanal', 'yüz yüze', 'değer', 'denge', 'geliş', 'değiş', 'daha'],
        reply: 'Analitik, gerekçeli ve akıcı değerlendirmeniz için teşekkürler! B2 seviyesi tartışma turunu başarıyla tamamladınız.',
        fallback: 'Çok dengeli bir kapanış oldu! Gerekçeli ve bağlaçlı cümlelerinizle B2 tartışma pratiğini tamamladınız.'
      }
    ]
  }
];

export const FLUENCY_EXERCISES = [
  {
    id: 'flu-1',
    type: 'one_minute',
    level: 'B1',
    durationSeconds: 60,
    title: '1 Dakika Kesintisiz Konuşma',
    prompt: 'Konu: "Sağlıklı ve verimli bir gün geçirmek için sabah rutinimiz nasıl olmalı?" Süreyi başlatın ve duraksamadan fikirlerinizi paylaşın.',
    tips: ['Önce ana fikri söyleyin.', '"Öncelikle, ardından, bunun yanında, sonuç olarak" bağlaçlarını kullanın.', 'Kısa bir örnekle bitirin.']
  },
  {
    id: 'flu-2',
    type: 'describe_image',
    level: 'A2',
    durationSeconds: 60,
    svgKey: 'otobus',
    title: 'Görseli Anlatma',
    prompt: 'Ekrandaki otobüs görseline bakarak kimlerin otobüse bindiğini, nereye gittiklerini ve şehir ulaşımını anlatın.',
    tips: ['Görselin rengini ve detaylarını betimleyin.', 'Örnek cümle kurun: "Sabah işe giden yolcular durakta bekliyor..."']
  },
  {
    id: 'flu-3',
    type: 'event_narration',
    level: 'B1',
    durationSeconds: 75,
    title: 'Bir Olayı Başından Sonuna Anlatma',
    prompt: 'Unutamadığınız bir yolculuğu veya beklenmedik bir gününüzü başlangıç, gelişme ve sonuç sırasıyla anlatın.',
    tips: ['"İlk olarak...", "Tam o sırada...", "Neyse ki..." kalıplarını kullanın.', 'Geçmiş zaman eklerine (-di / -miş) dikkat edin.']
  },
  {
    id: 'flu-4',
    type: 'defend_opinion',
    level: 'B2',
    durationSeconds: 90,
    title: 'Bir Fikri Savunma',
    prompt: 'Konu: "Üniversite öğrencileri mezun olmadan önce mutlaka bir sosyal sorumluluk projesinde yer almalıdır." Bu görüşü nedenleriyle savunun.',
    tips: ['İki güçlü gerekçe sunun.', 'Karşı görüşe kısaca değinip kendi fikrinizi pekiştirin ("Her ne kadar... olsa da...").']
  },
  {
    id: 'flu-5',
    type: 'compare_options',
    level: 'B1',
    durationSeconds: 60,
    title: 'İki Seçenek Arasında Karşılaştırma',
    prompt: 'Konu: "Büyük bir metropolde yaşamak mı, yoksa sakin bir sahil kasabasında yaşamak mı?" İki seçeneğin avantajlarını karşılaştırın.',
    tips: ['"...ya göre daha...", "Öte yandan...", "Buna karşın..." yapıları kullanın.']
  },
  {
    id: 'flu-6',
    type: 'problem_solution',
    level: 'B2',
    durationSeconds: 75,
    title: 'Bir Problemi ve Çözümünü Açıklama',
    prompt: 'Konu: "Büyük şehirlerde gürültü ve trafik kirliliği." Bu sorunun nedenlerini ve uygulanabilir çözümlerini açıklayın.',
    tips: ['Sorunu net tanımlayın.', 'Çözüm önerilerini sıralayın: toplu taşıma, bisiklet yolları, yeşil alanlar.']
  },
  {
    id: 'flu-7',
    type: 'news_commentary',
    level: 'B2',
    durationSeconds: 75,
    title: 'Haber Hakkında Yorum Yapma',
    prompt: 'Haber Özeti: "Birçok kütüphane sınav dönemlerinde 24 saat açık kalma kararı aldı ve öğrencilere ücretsiz çay ikramı başlattı." Bu haberi değerlendirin.',
    tips: ['Kararın öğrenci başarısına ve fırsat eşitliğine etkisini yorumlayın.']
  }
];

export const PRONUNCIATION_DRILLS = [
  { id: 'prn-1', level: 'A1', text: 'Günaydın, nasılsınız? Çok iyiyim, teşekkür ederim.', focus: 'ğ (yumuşak g) uzatması ve "ı" ünlüsü' },
  { id: 'prn-2', level: 'A1', text: 'Bir fincan sıcak Türk kahvesi alabilir miyim?', focus: '"ç", "ü" ve soru eki vurgusu' },
  { id: 'prn-3', level: 'A2', text: 'Öğleden sonra yağmur yağacağı için şemsiyemi aldım.', focus: '"öğ", "ğ", "ş" seslerinin akıcı bağlantısı' },
  { id: 'prn-4', level: 'B1', text: 'Görüşlerinizi gerekçeleriyle açıklamanız iletişim gücünüzü artırır.', focus: 'Uzun ekli sözcüklerde ünlü uyumu ve vurgu' },
  { id: 'prn-5', level: 'B2', text: 'Sürdürülebilir çözümler üretebilmek için farklı bakış açılarını değerlendirmeliyiz.', focus: 'B2 akademik akıcılık ve duraklama noktaları' }
];
