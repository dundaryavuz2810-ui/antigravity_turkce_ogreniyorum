export const READING_PASSAGES = [
  {
    id: 'rd-a1-1',
    level: 'A1',
    genre: 'Günlük Yaşam',
    title: 'Mahalledeki Pazar Günü',
    text: 'Her pazar sabahı annemle semt pazarına gidiyoruz. Pazarda taze domates, salatalık, elma ve portakal alıyoruz. Satıcılar çok güler yüzlü ve yardımsever. Alışverişten sonra eve dönüyoruz ve birlikte kahvaltı hazırlıyoruz. Öğleden sonra babam çay demliyor, biz de balkonda oturup sohbet ediyoruz.',
    questions: [
      { prompt: 'Yazar pazara kiminle ve ne zaman gidiyor?', options: ['Pazar sabahı annesiyle', 'Cumartesi akşamı arkadaşıyla', 'Pazartesi öğleden sonra babasıyla', 'Cuma gecesi kardeşiyle'], answer: 'Pazar sabahı annesiyle', explanation: 'İlk cümlede "Her pazar sabahı annemle semt pazarına gidiyoruz" yazıyor.' },
      { prompt: 'Pazardan döndükten sonra aile evde ne yapıyor?', options: ['Kahvaltı hazırlayıp balkonda çay içiyor', 'Hemen uyuyor', 'Sinemaya gidiyor', 'Ders çalışıyor'], answer: 'Kahvaltı hazırlayıp balkonda çay içiyor', explanation: 'Eve dönüp kahvaltı hazırlıyor ve balkonda çay eşliğinde sohbet ediyorlar.' }
    ]
  },
  {
    id: 'rd-a2-1',
    level: 'A2',
    genre: 'Kısa Hikâye',
    title: 'Kayıp Anahtar',
    text: 'Dün akşam işten döndüğümde çantamda evin anahtarını bulamadım. Önce çok telaşlandım ve bütün ceplerime tekrar baktım. Sonra iş yerindeki arkadaşımı aradım. Neyse ki anahtarımı masamın üzerinde unutmuşum. Ertesi sabah arkadaşım anahtarı bana getirdi ve o gece annemde misafir oldum.',
    questions: [
      { prompt: 'Yazar anahtarı nerede unutmuş?', options: ['İş yerindeki masasının üzerinde', 'Otobüs durağında', 'Marketin kasasında', 'Parktaki bankta'], answer: 'İş yerindeki masasının üzerinde', explanation: 'Metinde "anahtarımı masamın üzerinde unutmuşum" deniyor.' },
      { prompt: 'Yazar o gece nerede kalmış?', options: ['Annesinde', 'Otelde', 'Ofiste', 'Komşusunda'], answer: 'Annesinde', explanation: 'Son cümlede "o gece annemde misafir oldum" yer alıyor.' }
    ]
  },
  {
    id: 'rd-b1-1',
    level: 'B1',
    genre: 'Kültür ve Sanat',
    title: 'Anadolu’da Misafirperverlik ve Kahve Kültürü',
    text: 'Türk kültüründe kahve yalnızca bir içecek değil, aynı zamanda dostluğun ve saygının simgesidir. "Bir fincan kahvenin kırk yıl hatırı vardır" atasözü bu yaklaşımı güzelce özetler. Geleneksel Türk kahvesi ağır ateşte pişirilir ve yanında genellikle bir bardak su ile küçük bir lokum ikram edilir. Su, kahveden önce içilerek damağı temizler; böylece kahvenin tadı daha net alınır. Günümüzde hızlı yaşam temposuna rağmen insanlar hâlâ özel sohbetler için kahve molaları vermeyi sürdürmektedir.',
    questions: [
      { prompt: 'Metne göre kahvenin yanında verilen suyun temel amacı nedir?', options: ['Kahvenin tadını daha iyi alabilmek için damağı temizlemek', 'Kahveyi soğutmak', 'Sadece süs olarak masayı doldurmak', 'Lokumun yerine geçmek'], answer: 'Kahvenin tadını daha iyi alabilmek için damağı temizlemek', explanation: 'Metinde suyun kahveden önce içilerek damağı temizlediği açıklanıyor.' },
      { prompt: 'Metindeki "sürdürmektedir" fiili hangi anlamdadır?', options: ['Devam ettirmektedir', 'Yasaklamaktadır', 'Unutmaktadır', 'Ertelemektedir'], answer: 'Devam ettirmektedir', explanation: 'Sürdürmek bir alışkanlığı veya durumu devam ettirmek demektir.' }
    ]
  },
  {
    id: 'rd-b1-2',
    level: 'B1',
    genre: 'Bilgilendirici Metin',
    title: 'Zaman Yönetiminde Pomodoro Tekniği',
    text: 'Birçok öğrenci ya da çalışan uzun süre masa başında oturmasına rağmen beklediği verimi alamadığından şikâyet eder. Dikkat bilimcilerine göre insan zihni kesintisiz odaklanmayı sonsuza dek sürdüremez. Bu noktada 25 dakika tam odaklanma ve 5 dakika kısa mola düzenine dayanan teknik oldukça etkilidir. Dört oturumdan sonra verilen 15 dakikalık uzun ara zihni tazeler. Böylece kişi yorulmadan günde altmış dakika veya daha fazla nitelikli çalışma yapabilir.',
    questions: [
      { prompt: 'Metne göre kısa molaların temel faydası nedir?', options: ['Odaklanmayı koruyarak zihni dinlendirmek', 'Çalışma süresini tamamen iptal etmek', 'Sosyal medyada daha çok vakit geçirmek', 'Uykuyu geciktirmek'], answer: 'Odaklanmayı koruyarak zihni dinlendirmek', explanation: 'Kısa molalar dikkat dağılmadan zihnin tazelenmesini sağlar.' },
      { prompt: 'Metinde kaç odaklanma oturumundan sonra uzun ara önerilmektedir?', options: ['Dört', 'İki', 'Altı', 'On'], answer: 'Dört', explanation: '"Dört oturumdan sonra verilen 15 dakikalık uzun ara" ifadesi geçer.' }
    ]
  },
  {
    id: 'rd-b2-1',
    level: 'B2',
    genre: 'Bilim ve Teknoloji',
    title: 'Dijital Çağda Bilgi Kirliliği ve Medya Okuryazarlığı',
    text: 'İnternet ve sosyal medya sayesinde bilgiye saniyeler içinde ulaşabilmek modern yaşamın en büyük kolaylıklarından biridir. Ancak bilgi miktarındaki bu hızlı artış, doğru ile yanlışın ayırt edilmesini güçleştiren bir bilgi kirliliğini de beraberinde getirmiştir. Çarpıcı başlıklarla paylaşılan içerikler çoğu zaman kaynak doğrulaması yapılmadan milyonlarca kişiye yayılmaktadır. Bu nedenle eleştirel medya okuryazarlığı çağımızın zorunlu bir becerisi hâline gelmiştir. Bireylerin karşılaştıkları bir haberi paylaşmadan önce kaynağın güvenilirliğini, tarihini ve bilimsel dayanağını sorgulaması sağlıklı bir toplum iletişimi açısından hayati önem taşır.',
    questions: [
      { prompt: 'Yazar neden "eleştirel medya okuryazarlığını" zorunlu bir beceri olarak görmektedir?', options: ['Kaynak kontrolü yapılmadan yayılan yanlış bilgileri ayırt edebilmek için', 'İnternet hızını ölçmek için', 'Sosyal medya hesap sayısını artırmak için', 'Basılı gazeteleri tamamen kapatmak için'], answer: 'Kaynak kontrolü yapılmadan yayılan yanlış bilgileri ayırt edebilmek için', explanation: 'Bilgi kirliliği karşısında haberlerin kaynağını, tarihini ve dayanağını sorgulamak gerekir.' },
      { prompt: 'Metinde geçen "beraberinde getirmek" deyiminin bağlamdaki anlamı nedir?', options: ['Bir gelişmenin doğal sonucu olarak başka bir durumu ortaya çıkarmak', 'Çantada eşya taşımak', 'Bir misafiri eve davet etmek', 'Eski bir kuralı yürürlükten kaldırmak'], answer: 'Bir gelişmenin doğal sonucu olarak başka bir durumu ortaya çıkarmak', explanation: 'Hızlı bilgi artışı, sonucu olarak bilgi kirliliğini de doğurmuştur.' }
    ]
  },
  {
    id: 'rd-b2-2',
    level: 'B2',
    genre: 'Toplumsal Konular ve Fikir Yazısı',
    title: 'Şehirlerde Yeşil Alanların Toplumsal Rolü',
    text: 'Büyük kentler çoğunlukla ekonomik fırsatlar ve kültürel canlılıkla anılsa da betonlaşmanın artması bireylerin ruhsal ve fiziksel sağlığını olumsuz etkileyebilmektedir. Oysa mahalle ölçeğinde tasarlanmış parklar, yürüyüş koridorları ve ortak bahçeler yalnızca çevresel ısıyı düşürmekle kalmaz; aynı zamanda farklı yaş gruplarından insanların bir araya geldiği demokratik kamusal alanlar yaratır. Kent yöneticilerinin yalnızca ulaşım ve konut projelerine değil, erişilebilir yeşil alanlara da öncelik vermesi toplumsal esenlik için vazgeçilmezdir.',
    questions: [
      { prompt: 'Yazar yeşil alanların çevre dışındaki hangi katkısını vurgulamaktadır?', options: ['Farklı yaş gruplarının buluştuğu sosyal ve kamusal alan oluşturmasını', 'Alışveriş merkezlerinin gelirini artırmasını', 'Bina yüksekliklerini çoğaltmasını', 'Özel araç trafiğini hızlandırmasını'], answer: 'Farklı yaş gruplarının buluştuğu sosyal ve kamusal alan oluşturmasını', explanation: 'Metinde parkların farklı yaş gruplarını bir araya getiren demokratik kamusal alanlar yarattığı belirtilir.' },
      { prompt: 'Metne göre "toplumsal esenlik" için yöneticiler ne yapmalıdır?', options: ['Erişilebilir yeşil alanlara konut ve ulaşım kadar öncelik vermelidir', 'Tüm parkları otoparka dönüştürmelidir', 'Sadece şehir merkezindeki caddeleri genişletmelidir', 'Konut projelerini tamamen durdurmalıdır'], answer: 'Erişilebilir yeşil alanlara konut ve ulaşım kadar öncelik vermelidir', explanation: 'Son cümlede kent yöneticilerinin erişilebilir yeşil alanlara öncelik vermesinin vazgeçilmez olduğu vurgulanır.' }
    ]
  }
];

export const WRITING_TASKS = [
  {
    id: 'wrt-1',
    level: 'A1',
    typeLabel: 'Cümle Kurma',
    title: 'Günlük Rutin Cümleleri Kurma',
    prompt: 'Sabah kalkış saatiniz, kahvaltınız ve gün içinde yaptığınız iki etkinlik hakkında en az 4 kurallı Türkçe cümle yazın.',
    minWords: 20,
    starters: ['Her sabah saat ... kalkarım.', 'Kahvaltıda genellikle ... yerim.', 'Öğleden sonra ... giderim.'],
    expectedConnectors: ['sonra', 've', 'ama']
  },
  {
    id: 'wrt-2',
    level: 'A2',
    typeLabel: 'Paragraf Yazma',
    title: 'Sevdiğiniz Bir Mevsimi Tanıtma',
    prompt: 'En sevdiğiniz mevsimi, o mevsimde havanın nasıl olduğunu ve neler yapmaktan hoşlandığınızı tek bir düzenli paragrafta anlatın.',
    minWords: 45,
    starters: ['En sevdiğim mevsim ... çünkü...', 'Bu mevsimde havalar...', 'Özellikle hafta sonları...'],
    expectedConnectors: ['çünkü', 'ayrıca', 've']
  },
  {
    id: 'wrt-3',
    level: 'A2',
    typeLabel: 'E-posta Yazma',
    title: 'Kurstan İzin / Bilgi E-postası',
    prompt: 'Türkçe kursundaki öğretmeninize yarınki derse katılamayacağınızı bildiren ve ders notlarını rica eden kısa, nazik bir e-posta yazın.',
    minWords: 40,
    starters: ['Sayın Öğretmenim,', 'Yarınki derse ... nedeniyle katılamayacağım.', 'Mümkünse ders notlarını paylaşabilir misiniz?', 'Saygılarımla,'],
    expectedConnectors: ['nedeniyle', 'için', 'ancak']
  },
  {
    id: 'wrt-4',
    level: 'B1',
    typeLabel: 'Günlük Yazma',
    title: 'Unutulmaz Bir Günün Günlüğü',
    prompt: 'Bugün veya yakın zamanda yaşadığınız güzel ya da öğretici bir günü samimi bir günlük formatında anlatın.',
    minWords: 65,
    starters: ['Sevgili Günlük,', 'Bugün benim için oldukça farklı bir gündü...', 'O an kendime şunu söyledim:'],
    expectedConnectors: ['ancak', 'sonunda', 'çünkü']
  },
  {
    id: 'wrt-5',
    level: 'B1',
    typeLabel: 'Olay Anlatma',
    title: 'Beklenmedik Bir Yolculuk Anısı',
    prompt: 'Bir yolculuk sırasında karşılaştığınız küçük bir aksiliği ve bu sorunu nasıl çözdüğünüzü zaman sırasına göre anlatın.',
    minWords: 80,
    starters: ['Geçen ay ... giderken ilginç bir durum yaşadım.', 'İlk başta biraz endişelendim ancak...', 'Neyse ki sonunda...'],
    expectedConnectors: ['önce', 'ardından', 'ancak', 'sonunda']
  },
  {
    id: 'wrt-6',
    level: 'B1',
    typeLabel: 'Fikir Belirtme',
    title: 'Dil Öğreniminde Teknoloji Kullanımı',
    prompt: 'Akıllı telefon uygulamalarının ve çevrim içi platformların yabancı dil öğrenimindeki rolü hakkında kendi görüşünüzü gerekçeleriyle yazın.',
    minWords: 90,
    starters: ['Bana göre dijital uygulamalar dil öğreniminde...', 'Bunun en önemli nedeni...', 'Öte yandan yalnızca uygulamaya bağlı kalmak...'],
    expectedConnectors: ['bence', 'çünkü', 'öte yandan', 'örneğin']
  },
  {
    id: 'wrt-7',
    level: 'B2',
    typeLabel: 'Kısa Kompozisyon',
    title: 'Toplu Taşıma ve Çevre Bilinci',
    prompt: 'Giriş, gelişme ve sonuç bölümlerinden oluşan; bireysel araç kullanımı yerine toplu taşımanın teşvik edilmesini ele alan kısa bir kompozisyon yazın.',
    minWords: 120,
    starters: ['Modern şehirlerin en önemli sorunlarından biri...', 'İlk olarak çevresel açıdan...', 'Sonuç olarak sürdürülebilir bir kent yaşamı için...'],
    expectedConnectors: ['ilk olarak', 'buna karşın', 'dolayısıyla', 'sonuç olarak']
  },
  {
    id: 'wrt-8',
    level: 'B2',
    typeLabel: 'B2 Tartışma Yazısı',
    title: 'Yapay Zekâ Eğitimde Fırsat Eşitliğini Artırır mı?',
    prompt: 'Konunun hem olumlu hem olumsuz yönlerini nesnel biçimde tartışıp kendi savunduğunuz tezi kanıtlarıyla sunan B2 düzeyinde bir görüş yazısı yazın.',
    minWords: 150,
    starters: ['Son yıllarda yapay zekânın eğitim alanına entegrasyonu hararetli tartışmalara yol açmaktadır.', 'Destekleyen görüşe göre...', 'Eleştirenler ise şu noktaya dikkat çekmektedir:', 'Tüm bu etkenler değerlendirildiğinde...'],
    expectedConnectors: ['ancak', 'öte yandan', 'buna rağmen', 'dolayısıyla', 'sonuç olarak']
  }
];
