export const LISTENING_MODULES = [
  // A1
  {
    id: 'lst-a1-1',
    level: 'A1',
    genre: 'Günlük Diyalog',
    title: 'Sabah Kahvaltısı ve Kafe Siparişi',
    speakerCount: 2,
    durationLabel: '~45 sn',
    lines: [
      { speaker: 'Garson', text: 'Günaydın, hoş geldiniz! Ne almak istersiniz?' },
      { speaker: 'Zeynep', text: 'Günaydın! Bir beyaz peynirli tost ve bir bardak sıcak çay alabilir miyim?' },
      { speaker: 'Garson', text: 'Tabii. Çayınız şekerli mi, şekersiz mi olsun?' },
      { speaker: 'Zeynep', text: 'Şekersiz olsun lütfen. Bir de küçük şişe su rica ediyorum.' },
      { speaker: 'Garson', text: 'Hemen hazırlıyorum, toplam yüz kırk lira.' }
    ],
    questions: [
      { prompt: 'Zeynep kahvaltıda ne yemek istiyor?', options: ['Beyaz peynirli tost', 'Menemen', 'Simit ve börek', 'Çorba'], answer: 'Beyaz peynirli tost', explanation: 'Zeynep "Bir beyaz peynirli tost ve bir bardak sıcak çay" istedi.' },
      { prompt: 'Zeynep çayını nasıl içiyor?', options: ['Şekersiz', 'İki şekerli', 'Sütlü', 'Limonlu'], answer: 'Şekersiz', explanation: 'Zeynep "Şekersiz olsun lütfen" dedi.' },
      { prompt: 'Doğru / Yanlış: Toplam hesap yüz kırk liradır.', options: ['Doğru', 'Yanlış'], answer: 'Doğru', explanation: 'Garson hesabın toplam yüz kırk lira olduğunu söyledi.' }
    ]
  },
  {
    id: 'lst-a1-2',
    level: 'A1',
    genre: 'Günlük Diyalog',
    title: 'Otobüs Durağında Yol Tarifi',
    speakerCount: 2,
    durationLabel: '~40 sn',
    lines: [
      { speaker: 'Mert', text: 'Affedersiniz, en yakın eczane nerede acaba?' },
      { speaker: 'Yolcu', text: 'Şu caddeden düz gidin. İkinci sokaktan sağa dönün.' },
      { speaker: 'Mert', text: 'Çok uzak mı? Yürüyerek gidebilir miyim?' },
      { speaker: 'Yolcu', text: 'Hayır, çok yakın. Yürüyerek yaklaşık üç dakika sürer. Marketin tam karşısında.' },
      { speaker: 'Mert', text: 'Çok teşekkür ederim, iyi günler!' }
    ],
    questions: [
      { prompt: 'Mert nereye gitmek istiyor?', options: ['Eczaneye', 'Markete', 'Hastaneye', 'Bankaya'], answer: 'Eczaneye', explanation: 'Mert en yakın eczanenin yerini sordu.' },
      { prompt: 'Eczane tam olarak nerededir?', options: ['Marketin karşısında', 'Okulun arkasında', 'Parkın içinde', 'İstasyonun yanında'], answer: 'Marketin karşısında', explanation: 'Yolcu "Marketin tam karşısında" diyerek tarif etti.' }
    ]
  },
  {
    id: 'lst-a1-3',
    level: 'A1',
    genre: 'Kısa Hikâye',
    title: 'Pazar Günü Rutinim',
    speakerCount: 1,
    durationLabel: '~45 sn',
    lines: [
      { speaker: 'Anlatıcı', text: 'Benim adım Emre. Hafta içi her gün sabah yedide kalkıyorum ve işe gidiyorum.' },
      { speaker: 'Anlatıcı', text: 'Ama pazar günleri biraz geç uyanıyorum. Saat dokuzda ailemle uzun bir kahvaltı yapıyorum.' },
      { speaker: 'Anlatıcı', text: 'Öğleden sonra sahilde yürüyüşe çıkıyoruz ve akşam evde film izliyoruz.' }
    ],
    questions: [
      { prompt: 'Ana Fikir: Bu kayıt ne hakkındadır?', options: ['Emre’nin hafta sonu ve hafta içi düzeni', 'Yeni bir iş ilanı', 'Bir sinema bileti fiyatı', 'Hava durumu raporu'], answer: 'Emre’nin hafta sonu ve hafta içi düzeni', explanation: 'Emre hem hafta içi işe gidiş saatini hem de pazar günü yaptıklarını anlatıyor.' },
      { prompt: 'Emre pazar günleri saat kaçta kahvaltı yapıyor?', options: ['Dokuzda', 'Yedide', 'Sekizde', 'Onda'], answer: 'Dokuzda', explanation: 'Metinde "Saat dokuzda ailemle uzun bir kahvaltı yapıyorum" ifadesi yer alıyor.' }
    ]
  },

  // A2
  {
    id: 'lst-a2-1',
    level: 'A2',
    genre: 'Günlük Diyalog',
    title: 'Doktor Randevusu',
    speakerCount: 2,
    durationLabel: '~55 sn',
    lines: [
      { speaker: 'Doktor', text: 'Hoş geldiniz Can Bey, şikâyetiniz nedir?' },
      { speaker: 'Can', text: 'İki gündür boğazım ağrıyor ve biraz ateşim var.' },
      { speaker: 'Doktor', text: 'Öksürük de var mı? Dışarıda ince mi giyindiniz?' },
      { speaker: 'Can', text: 'Evet, dün akşam yağmurda şemsiyesiz kaldım ve biraz üşüdüm.' },
      { speaker: 'Doktor', text: 'Anladım. Endişelenmeyin, hafif bir soğuk algınlığı. İki gün dinlenin, bol ılık su için ve yazdığım ilaçları yemekten sonra alın.' }
    ],
    questions: [
      { prompt: 'Can Bey’in şikâyeti ne zamandan beri devam ediyor?', options: ['İki gündür', 'Bir haftadır', 'Sadece bu sabah', 'Bir aydır'], answer: 'İki gündür', explanation: 'Can "İki gündür boğazım ağrıyor" dedi.' },
      { prompt: 'Doktor Can Bey’e ne önerdi?', options: ['Dinlenmek, ılık su içmek ve yemekten sonra ilaç almak', 'Acilen ameliyat olmak', 'Soğuk su içmek ve spor yapmak', 'Hiç ilaç kullanmamak'], answer: 'Dinlenmek, ılık su içmek ve yemekten sonra ilaç almak', explanation: 'Doktor iki gün dinlenme, ılık su ve yemek sonrası ilaç önerdi.' },
      { prompt: 'Kelime: Diyalogda geçen "soğuk algınlığı" ne anlama gelir?', options: ['Üşütmeye bağlı hafif hastalık', 'Kırık kol', 'Alerji testi', 'Diş ağrısı'], answer: 'Üşütmeye bağlı hafif hastalık', explanation: 'Soğuk algınlığı günlük yaşamda üşütme/nezle anlamına gelir.' }
    ]
  },
  {
    id: 'lst-a2-2',
    level: 'A2',
    genre: 'Röportaj',
    title: 'Şehir Kütüphanesinde Mini Röportaj',
    speakerCount: 2,
    durationLabel: '~60 sn',
    lines: [
      { speaker: 'Muhabir', text: 'Merhaba! Kütüphaneye haftada kaç kez geliyorsunuz?' },
      { speaker: 'Selin', text: 'Genellikle haftada üç kez, özellikle okuldan sonra geliyorum.' },
      { speaker: 'Muhabir', text: 'Evde çalışmak yerine neden burayı tercih ediyorsunuz?' },
      { speaker: 'Selin', text: 'Çünkü burası çok sessiz, dikkatim dağılmıyor ve istediğim kaynak kitapları hemen bulabiliyorum.' },
      { speaker: 'Muhabir', text: 'Çok teşekkürler, iyi çalışmalar!' }
    ],
    questions: [
      { prompt: 'Konuşmacının Amacı: Muhabir bu röportajı neden yapıyor?', options: ['Öğrencilerin kütüphane tercihini öğrenmek için', 'Kitap satmak için', 'Kütüphanenin kapanış saatini sormak için', 'Üyelik ücreti toplamak için'], answer: 'Öğrencilerin kütüphane tercihini öğrenmek için', explanation: 'Muhabir kaç kez gelindiğini ve neden buranın tercih edildiğini soruyor.' },
      { prompt: 'Selin kütüphaneyi neden seviyor?', options: ['Sessiz olduğu ve kaynak kitaplara kolay ulaşıldığı için', 'İçeride ücretsiz kahve verildiği için', 'Arkadaşlarıyla sohbet etmek için', 'Evine çok uzak olduğu için'], answer: 'Sessiz olduğu ve kaynak kitaplara kolay ulaşıldığı için', explanation: 'Selin sessizlik ve kaynaklara kolay erişimi vurguladı.' }
    ]
  },
  {
    id: 'lst-a2-3',
    level: 'A2',
    genre: 'Haber Bülteni',
    title: 'Hafta Sonu Hava Durumu ve Etkinlik Duyurusu',
    speakerCount: 1,
    durationLabel: '~50 sn',
    lines: [
      { speaker: 'Spiker', text: 'İyi akşamlar sevgili dinleyiciler. Yarın sabah Marmara Bölgesi’nde hafif yağmur bekleniyor.' },
      { speaker: 'Spiker', text: 'Ancak cumartesi öğleden sonra güneş açacak ve sıcaklık yirmi iki dereceye çıkacak.' },
      { speaker: 'Spiker', text: 'Belediye parkındaki açık hava kitap fuarı pazar akşamına kadar ücretsiz olarak ziyaret edilebilecek.' }
    ],
    questions: [
      { prompt: 'Cumartesi öğleden sonra hava nasıl olacak?', options: ['Güneşli ve yirmi iki derece', 'Karlı ve sıfırın altında', 'Şiddetli fırtınalı', 'Bütün gün yağmurlu'], answer: 'Güneşli ve yirmi iki derece', explanation: 'Cumartesi öğleden sonra güneş açacağı ve sıcaklığın 22 dereceye çıkacağı belirtildi.' },
      { prompt: 'Doğru / Yanlış: Kitap fuarına giriş ücretlidir.', options: ['Yanlış', 'Doğru'], answer: 'Yanlış', explanation: 'Fuarın ücretsiz ziyaret edilebileceği duyuruldu.' }
    ]
  },

  // B1
  {
    id: 'lst-b1-1',
    level: 'B1',
    genre: 'Haber',
    title: 'Büyük Şehirlerde Bisiklet Yolları Genişliyor',
    speakerCount: 1,
    durationLabel: '~75 sn',
    lines: [
      { speaker: 'Spiker', text: 'Son yıllarda artan trafik yoğunluğunu azaltmak amacıyla birçok belediye yeni bisiklet yolları inşa ediyor.' },
      { speaker: 'Spiker', text: 'Geçen yıl yapılan bir araştırmaya göre, güvenli bisiklet şeridi bulunan mahallelerde kısa mesafe araç kullanımı yüzde on sekiz oranında düştü.' },
      { speaker: 'Spiker', text: 'Uzmanlar, toplu taşıma duraklarıyla bisiklet parklarının entegre edilmesinin bu alışkanlığı daha da kalıcı hâle getireceğini belirtiyor.' }
    ],
    questions: [
      { prompt: 'Ana Fikir: Bu haberin temel konusu nedir?', options: ['Bisiklet yollarının trafik yoğunluğunu azaltmadaki etkisi', 'Otomobil fiyatlarındaki yıllık artış', 'Metro istasyonlarının gece kapanması', 'Turistik otellerin doluluk oranı'], answer: 'Bisiklet yollarının trafik yoğunluğunu azaltmadaki etkisi', explanation: 'Haber bisiklet şeritlerinin araç kullanımını azaltmasını ve toplu taşımayla uyumunu anlatıyor.' },
      { prompt: 'Detay: Güvenli bisiklet şeridi olan mahallelerde kısa mesafe araç kullanımı nasıl değişti?', options: ['Yüzde on sekiz azaldı', 'Yüzde elli arttı', 'Hiç değişmedi', 'Tamamen yasaklandı'], answer: 'Yüzde on sekiz azaldı', explanation: 'Araştırmaya göre kısa mesafe araç kullanımı %18 düştü.' },
      { prompt: 'Kelime: Metindeki "entegre edilmek" ifadesinin anlamı nedir?', options: ['Uyumlu şekilde birleştirilmek', 'Tamamen iptal edilmek', 'Yüksek fiyata satılmak', 'Gizlice taşınmak'], answer: 'Uyumlu şekilde birleştirilmek', explanation: 'Entegre etmek, iki sistemi birbiriyle uyumlu ve bağlantılı hâle getirmektir.' }
    ]
  },
  {
    id: 'lst-b1-2',
    level: 'B1',
    genre: 'Röportaj',
    title: 'Uzaktan Çalışma Deneyimi',
    speakerCount: 2,
    durationLabel: '~80 sn',
    lines: [
      { speaker: 'Sunucu', text: 'Deniz Hanım, iki yıldır evden çalışıyorsunuz. Sizce uzaktan çalışmanın en büyük avantajı ve zorluğu nedir?' },
      { speaker: 'Deniz', text: 'En büyük avantajı elbette yolda kaybettiğim iki saati kendime ve aileme ayırabilmem. Ayrıca sabahları daha zinde başlıyorum.' },
      { speaker: 'Deniz', text: 'Öte yandan mesai ile özel yaşam arasındaki sınırı korumak bazen zorlaşıyor. Akşam bilgisayarı kapatmazsam iş hiç bitmiyor gibi geliyor.' },
      { speaker: 'Deniz', text: 'Bu yüzden çalışma odamı belirledim ve saat altıda mutlaka yürüyüşe çıkarak günü resmen bitiriyorum.' }
    ],
    questions: [
      { prompt: 'Deniz Hanım uzaktan çalışmada hangi zorluktan söz ediyor?', options: ['İş ve özel hayat dengesini korumanın zorlaşmasından', 'Ofisteki gürültünün aşırı artmasından', 'Yolda uzun saatler trafikte kalmaktan', 'Maaşının düzenli yatmamasından'], answer: 'İş ve özel hayat dengesini korumanın zorlaşmasından', explanation: 'Mesai ile özel yaşam sınırını korumanın zorlaştığını belirtti.' },
      { prompt: 'Deniz Hanım bu soruna nasıl bir çözüm bulmuş?', options: ['Ayrı çalışma alanı oluşturup saat altıda yürüyüşe çıkmış', 'Gece yarısına kadar çalışmaya devam etmiş', 'Bilgisayarı tamamen satmış', 'Haftada yedi gün ofise gitmiş'], answer: 'Ayrı çalışma alanı oluşturup saat altıda yürüyüşe çıkmış', explanation: 'Çalışma odasını ayırıp saat 18.00’de yürüyüşle günü sonlandırıyor.' }
    ]
  },
  {
    id: 'lst-b1-3',
    level: 'B1',
    genre: 'Tartışma',
    title: 'Kağıt Kitap mı, E-Kitap mı?',
    speakerCount: 2,
    durationLabel: '~75 sn',
    lines: [
      { speaker: 'Kerem', text: 'Ben hâlâ basılı kitapları tercih ediyorum. Sayfaların dokusu ve altını kalemle çizebilmek okuduklarımı daha kolay hatırlamamı sağlıyor.' },
      { speaker: 'Aylin', text: 'Haklısın ama seyahat ederken yanında dört beş kitap taşımak imkânsız. E-kitap okuyucuyla tek cihazda yüzlerce kaynağa ulaşabiliyorum.' },
      { speaker: 'Kerem', text: 'Aslında ikisi de duruma göre avantajlı. Evde basılı kitap, yolculukta dijital kitap en mantıklı denge olabilir.' }
    ],
    questions: [
      { prompt: 'Kerem basılı kitapları neden tercih ediyor?', options: ['Sayfa dokusu ve not alabilmenin hafızayı desteklemesi nedeniyle', 'Ücretsiz oldukları için', 'Yolculukta çok hafif oldukları için', 'Ekran ışığının daha parlak olması için'], answer: 'Sayfa dokusu ve not alabilmenin hafızayı desteklemesi nedeniyle', explanation: 'Kerem altını çizmenin ve sayfa dokusunun hatırlamayı kolaylaştırdığını söyledi.' },
      { prompt: 'Konuşmacılar sohbetin sonunda nasıl bir ortak noktaya varıyor?', options: ['Her iki formatın farklı durumlarda avantajlı olduğuna', 'Kağıt kitapların yasaklanması gerektiğine', 'Yolculukta hiç kitap okunmaması gerektiğine', 'E-kitapların tamamen işe yaramaz olduğuna'], answer: 'Her iki formatın farklı durumlarda avantajlı olduğuna', explanation: 'Kerem evde basılı, yolculukta dijital kitabın mantıklı bir denge olduğunu belirtiyor.' }
    ]
  },

  // B2
  {
    id: 'lst-b2-1',
    level: 'B2',
    genre: 'Akademik Konuşma',
    title: 'Dil Öğreniminde Aralıklı Tekrar ve Aktif Kullanım',
    speakerCount: 1,
    durationLabel: '~95 sn',
    lines: [
      { speaker: 'Prof. Aksoy', text: 'Dil edinimi araştırmaları, bir kerede saatlerce ezber yapmanın kalıcı öğrenme sağlamadığını açıkça ortaya koymaktadır.' },
      { speaker: 'Prof. Aksoy', text: 'Bunun yerine zihnin unutmaya yaklaştığı anlarda yapılan aralıklı tekrarlar ve öğrenilen yapıların aktif konuşmada kullanılması uzun süreli belleği güçlendirir.' },
      { speaker: 'Prof. Aksoy', text: 'Dolayısıyla her gün altmış dakikalık dengeli çalışma; kelime, dil bilgisi, dinleme ve üretici konuşma pratiklerini birleştirdiğinde verimi en üst düzeye taşır.' }
    ],
    questions: [
      { prompt: 'Konuşmacının Ana Tezi: Kalıcı dil öğrenimini en çok ne destekler?', options: ['Aralıklı tekrarlar ile öğrenilen yapıların konuşmada aktif kullanılması', 'Sadece sınavdan bir gece önce saatlerce ezber yapmak', 'Dinleme ve konuşma etkinliklerini tamamen ertelemek', 'Yalnızca dil bilgisi kurallarını okuyup hiç pratik yapmamak'], answer: 'Aralıklı tekrarlar ile öğrenilen yapıların konuşmada aktif kullanılması', explanation: 'Konuşmacı aralıklı tekrar ve aktif üretici kullanımın uzun süreli belleği güçlendirdiğini savunuyor.' },
      { prompt: 'Kelime / Nüans: Konuşmada geçen "ortaya koymak" ifadesi hangi anlamda kullanılmıştır?', options: ['Araştırma ve kanıtla görünür kılmak', 'Eşyayı masanın üzerine bırakmak', 'Bir konuyu gizlemek', 'İtirazı geri çekmek'], answer: 'Araştırma ve kanıtla görünür kılmak', explanation: 'Akademik bağlamda "ortaya koymak", bilimsel bulguyu kanıtlarıyla göstermek demektir.' },
      { prompt: 'Doğru / Yanlış: Konuşmacıya göre günlük dört beceriyi birleştiren düzenli çalışma tek seferlik ezberden daha verimlidir.', options: ['Doğru', 'Yanlış'], answer: 'Doğru', explanation: 'Son cümlede dört beceriyi birleştiren günlük 60 dakikalık çalışmanın verimi zirveye taşıdığı vurgulanır.' }
    ]
  },
  {
    id: 'lst-b2-2',
    level: 'B2',
    genre: 'Tartışma',
    title: 'Yapay Zekâ ve Mesleklerin Dönüşümü',
    speakerCount: 2,
    durationLabel: '~95 sn',
    lines: [
      { speaker: 'Moderatör', text: 'Yapay zekâ araçlarının yaygınlaşması iş gücü piyasasını nasıl etkileyecek?' },
      { speaker: 'Dr. Kaya', text: 'Rutin veri girişi ve standart çeviri gibi görevlerin otomasyona geçeceğini öngörüyoruz. Ancak bu durum mutlaka işsizlik anlamına gelmiyor; eleştirel düşünme, etik denetim ve yaratıcı problem çözme becerilerine olan talep artıyor.' },
      { speaker: 'Moderatör', text: 'Peki eğitim kurumları çalışanları ve öğrencileri bu dönüşüme nasıl hazırlamalı?' },
      { speaker: 'Dr. Kaya', text: 'Ezberci yaklaşımdan vazgeçip yaşam boyu öğrenme alışkanlığını teşvik eden, teknolojiyi araç olarak kullanabilen bireyler yetiştirmek zorundayız.' }
    ],
    questions: [
      { prompt: 'Dr. Kaya’ya göre hangi becerilerin önemi giderek artacaktır?', options: ['Eleştirel düşünme, etik denetim ve yaratıcı problem çözme', 'Sadece hızlı klavye kullanımı', 'Rutin veri kopyalama', 'Değişime tamamen kapalı kalma'], answer: 'Eleştirel düşünme, etik denetim ve yaratıcı problem çözme', explanation: 'Dr. Kaya otomasyona geçmeyen insani ve analitik becerilere talebin arttığını belirtti.' },
      { prompt: 'Konuşmacının Amacı: Dr. Kaya eğitim kurumlarına ne çağrısında bulunuyor?', options: ['Ezber yerine yaşam boyu öğrenme ve teknoloji okuryazarlığına odaklanmalarına', 'Tüm teknolojik araçların sınıflardan çıkarılmasına', 'Ders sürelerinin on dakikaya indirilmesine', 'Üniversite eğitiminin tamamen kaldırılmasına'], answer: 'Ezber yerine yaşam boyu öğrenme ve teknoloji okuryazarlığına odaklanmalarına', explanation: 'Ezbercilikten uzaklaşıp yaşam boyu öğrenmeyi teşvik etmeyi vurguladı.' }
    ]
  },
  {
    id: 'lst-b2-3',
    level: 'B2',
    genre: 'Kısa Hikâye / Deneme',
    title: 'Şehir Gürültüsünden Uzakta Bir Hafta',
    speakerCount: 1,
    durationLabel: '~90 sn',
    lines: [
      { speaker: 'Anlatıcı', text: 'Yıllardır büyükşehir temposuna o kadar alışmıştım ki telefonum bildirim vermediğinde kendimi bir şeyi kaçırmış gibi hissediyordum.' },
      { speaker: 'Anlatıcı', text: 'Geçen sonbahar internet bağlantısının zayıf olduğu küçük bir dağ köyünde bir hafta geçirdim. İlk iki gün huzursuz olsam da üçüncü günden itibaren zamanın ne kadar yavaş ve berrak aktığını fark ettim.' },
      { speaker: 'Anlatıcı', text: 'Döndüğümde hızından ödün vermeyen şehre karşı artık farklı bir mesafem vardı: Sürekli ulaşılabilir olmanın değil, gerçekten anın içinde kalabilmenin değerini öğrenmiştim.' }
    ],
    questions: [
      { prompt: 'Anlatıcı köydeki ilk iki gün neden huzursuz hissetmiştir?', options: ['Büyükşehir temposuna ve sürekli dijital bildirimlere alışkın olduğu için', 'Köydeki yemekleri beğenmediği için', 'Otobüse yetişemediği için', 'Çalışma arkadaşlarıyla tartıştığı için'], answer: 'Büyükşehir temposuna ve sürekli dijital bildirimlere alışkın olduğu için', explanation: 'Telefon bildirimlerine ve hızlı tempoya bağımlılığı nedeniyle ilk iki gün zorlanmıştır.' },
      { prompt: 'Metnin sonunda anlatıcının ulaştığı temel farkındalık nedir?', options: ['Sürekli ulaşılabilir olmaktansa anın içinde kalabilmenin daha değerli olduğu', 'Bir daha asla şehre dönmemek gerektiği', 'Teknolojinin insan sağlığına her zaman zarar verdiği', 'Köy yaşamının şehirdekinden daha gürültülü olduğu'], answer: 'Sürekli ulaşılabilir olmaktansa anın içinde kalabilmenin daha değerli olduğu', explanation: 'Son cümlede anın içinde kalabilmenin değerini öğrendiğini ifade eder.' }
    ]
  }
];
