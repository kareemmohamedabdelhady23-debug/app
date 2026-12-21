/* AURA Quran — Verified Surahs & Reciters Catalog */
window.AURA_DATA = {
  // Complete 114 Surahs metadata (instant startup before live API enrichment)
  surahs: [
    [1,"الفاتحة","Al-Fatihah","Meccan",7],[2,"البقرة","Al-Baqarah","Medinan",286],[3,"آل عمران","Aal-E-Imran","Medinan",200],[4,"النساء","An-Nisa","Medinan",176],
    [5,"المائدة","Al-Maidah","Medinan",120],[6,"الأنعام","Al-Anam","Meccan",165],[7,"الأعراف","Al-Araf","Meccan",206],[8,"الأنفال","Al-Anfal","Medinan",75],
    [9,"التوبة","At-Tawbah","Medinan",129],[10,"يونس","Yunus","Meccan",109],[11,"هود","Hud","Meccan",123],[12,"يوسف","Yusuf","Meccan",111],
    [13,"الرعد","Ar-Rad","Medinan",43],[14,"إبراهيم","Ibrahim","Meccan",52],[15,"الحجر","Al-Hijr","Meccan",99],[16,"النحل","An-Nahl","Meccan",128],
    [17,"الإسراء","Al-Isra","Meccan",111],[18,"الكهف","Al-Kahf","Meccan",110],[19,"مريم","Maryam","Meccan",98],[20,"طه","Taha","Meccan",135],
    [21,"الأنبياء","Al-Anbiya","Meccan",112],[22,"الحج","Al-Hajj","Medinan",78],[23,"المؤمنون","Al-Muminun","Meccan",118],[24,"النور","An-Nur","Medinan",64],
    [25,"الفرقان","Al-Furqan","Meccan",77],[26,"الشعراء","Ash-Shuara","Meccan",227],[27,"النمل","An-Naml","Meccan",93],[28,"القصص","Al-Qasas","Meccan",88],
    [29,"العنكبوت","Al-Ankabut","Meccan",69],[30,"الروم","Ar-Rum","Meccan",60],[31,"لقمان","Luqman","Meccan",34],[32,"السجدة","As-Sajdah","Meccan",30],
    [33,"الأحزاب","Al-Ahzab","Medinan",73],[34,"سبأ","Saba","Meccan",54],[35,"فاطر","Fatir","Meccan",45],[36,"يس","Ya-Sin","Meccan",83],
    [37,"الصافات","As-Saffat","Meccan",182],[38,"ص","Sad","Meccan",88],[39,"الزمر","Az-Zumar","Meccan",75],[40,"غافر","Ghafir","Meccan",85],
    [41,"فصلت","Fussilat","Meccan",54],[42,"الشورى","Ash-Shura","Meccan",53],[43,"الزخرف","Az-Zukhruf","Meccan",89],[44,"الدخان","Ad-Dukhan","Meccan",59],
    [45,"الجاثية","Al-Jathiyah","Meccan",37],[46,"الأحقاف","Al-Ahqaf","Meccan",35],[47,"محمد","Muhammad","Medinan",38],[48,"الفتح","Al-Fath","Medinan",29],
    [49,"الحجرات","Al-Hujurat","Medinan",18],[50,"ق","Qaf","Meccan",45],[51,"الذاريات","Adh-Dhariyat","Meccan",60],[52,"الطور","At-Tur","Meccan",49],
    [53,"النجم","An-Najm","Meccan",62],[54,"القمر","Al-Qamar","Meccan",55],[55,"الرحمن","Ar-Rahman","Medinan",78],[56,"الواقعة","Al-Waqiah","Meccan",96],
    [57,"الحديد","Al-Hadid","Medinan",29],[58,"المجادلة","Al-Mujadila","Medinan",22],[59,"الحشر","Al-Hashr","Medinan",24],[60,"الممتحنة","Al-Mumtahanah","Medinan",13],
    [61,"الصف","As-Saff","Medinan",14],[62,"الجمعة","Al-Jumuah","Medinan",11],[63,"المنافقون","Al-Munafiqun","Medinan",11],[64,"التغابن","At-Taghabun","Medinan",18],
    [65,"الطلاق","At-Talaq","Medinan",12],[66,"التحريم","At-Tahrim","Medinan",12],[67,"الملك","Al-Mulk","Meccan",30],[68,"القلم","Al-Qalam","Meccan",52],
    [69,"الحاقة","Al-Haqqah","Meccan",52],[70,"المعارج","Al-Maarij","Meccan",44],[71,"نوح","Nuh","Meccan",28],[72,"الجن","Al-Jinn","Meccan",28],
    [73,"المزمل","Al-Muzzammil","Meccan",20],[74,"المدثر","Al-Muddaththir","Meccan",56],[75,"القيامة","Al-Qiyamah","Meccan",40],[76,"الإنسان","Al-Insan","Medinan",31],
    [77,"المرسلات","Al-Mursalat","Meccan",50],[78,"النبأ","An-Naba","Meccan",40],[79,"النازعات","An-Naziat","Meccan",46],[80,"عبس","Abasa","Meccan",42],
    [81,"التكوير","At-Takwir","Meccan",29],[82,"الانفطار","Al-Infitar","Meccan",19],[83,"المطففين","Al-Mutaffifin","Meccan",36],[84,"الانشقاق","Al-Inshiqaq","Meccan",25],
    [85,"البروج","Al-Buruj","Meccan",22],[86,"الطارق","At-Tariq","Meccan",17],[87,"الأعلى","Al-Ala","Meccan",19],[88,"الغاشية","Al-Ghashiyah","Meccan",26],
    [89,"الفجر","Al-Fajr","Meccan",30],[90,"البلد","Al-Balad","Meccan",20],[91,"الشمس","Ash-Shams","Meccan",15],[92,"الليل","Al-Layl","Meccan",21],
    [93,"الضحى","Ad-Duha","Meccan",11],[94,"الشرح","Ash-Sharh","Meccan",8],[95,"التين","At-Tin","Meccan",8],[96,"العلق","Al-Alaq","Meccan",19],
    [97,"القدر","Al-Qadr","Meccan",5],[98,"البينة","Al-Bayyinah","Medinan",8],[99,"الزلزلة","Az-Zalzalah","Medinan",8],[100,"العاديات","Al-Adiyat","Meccan",11],
    [101,"القارعة","Al-Qariah","Meccan",11],[102,"التكاثر","At-Takathur","Meccan",8],[103,"العصر","Al-Asr","Meccan",3],[104,"الهمزة","Al-Humazah","Meccan",9],
    [105,"الفيل","Al-Fil","Meccan",5],[106,"قريش","Quraysh","Meccan",4],[107,"الماعون","Al-Maun","Meccan",7],[108,"الكوثر","Al-Kawthar","Meccan",3],
    [109,"الكافرون","Al-Kafirun","Meccan",6],[110,"النصر","An-Nasr","Medinan",3],[111,"المسد","Al-Masad","Meccan",5],[112,"الإخلاص","Al-Ikhlas","Meccan",4],
    [113,"الفلق","Al-Falaq","Meccan",5],[114,"الناس","An-Nas","Meccan",6]
  ].map(([number, name, en, type, ayahs]) => ({ number, name, en, type, ayahs })),

  // Verified MP3Quran direct servers — Yasser Al-Dosari featured #1
  reciters: [
    {
      id: 'yasser',
      name: 'ياسر الدوسري',
      short: 'ياسر الدوسري',
      server: 'https://server11.mp3quran.net/yasser/',
      badge: 'المميز',
      color: 'linear-gradient(135deg,#FF3B6B 0%,#C044FF 55%,#8B5CF6 100%)'
    },
    {
      id: 'afs',
      name: 'مشاري راشد العفاسي',
      short: 'مشاري العفاسي',
      server: 'https://server8.mp3quran.net/afs/',
      color: 'linear-gradient(135deg,#EC4899,#6366F1)'
    },
    {
      id: 'basit',
      name: 'عبد الباسط عبد الصمد',
      short: 'عبد الباسط',
      server: 'https://server8.mp3quran.net/basit/',
      color: 'linear-gradient(135deg,#14B8A6,#3B82F6)'
    },
    {
      id: 'minsh',
      name: 'محمد صديق المنشاوي',
      short: 'المنشاوي',
      server: 'https://server10.mp3quran.net/minsh/',
      color: 'linear-gradient(135deg,#F59E0B,#EF4444)'
    },
    {
      id: 'jbrl',
      name: 'محمد جبريل',
      short: 'محمد جبريل',
      server: 'https://server8.mp3quran.net/jbrl/',
      color: 'linear-gradient(135deg,#10B981,#06B6D4)'
    }
  ],

  reciterColors: [
    'linear-gradient(135deg,#FF3B6B,#8B5CF6)',
    'linear-gradient(135deg,#14B8A6,#3B82F6)',
    'linear-gradient(135deg,#F59E0B,#EF4444)',
    'linear-gradient(135deg,#EC4899,#6366F1)',
    'linear-gradient(135deg,#10B981,#06B6D4)',
    'linear-gradient(135deg,#A855F7,#F43F5E)'
  ],

  quickPickNums: [1, 2, 18, 36, 55, 67],

  collections: [
    { title: 'مختارات ياسر الدوسري', sub: 'الكهف، مريم، يوسف، الرحمن', bg: 'linear-gradient(135deg,#FF3B6B,#8B5CF6)', reciterId: 'yasser', surahs: [18, 19, 12, 55, 67, 1] },
    { title: 'سور قبل النوم', sub: 'الملك، السجدة، الإخلاص', bg: 'linear-gradient(135deg,#4F46E5,#7C3AED)', surahs: [67, 32, 112, 113, 114] },
    { title: 'السكينة والرقية', sub: 'الفاتحة، البقرة، يس', bg: 'linear-gradient(135deg,#0D9488,#0891B2)', surahs: [1, 2, 36, 55, 112, 113, 114] },
    { title: 'نور يوم الجمعة', sub: 'الكهف، الجمعة، الواقعة', bg: 'linear-gradient(135deg,#E11D48,#F97316)', surahs: [18, 62, 55, 56] },
    { title: 'قصار السور', sub: 'جزء عم كامل', bg: 'linear-gradient(135deg,#9333EA,#EC4899)', surahs: Array.from({length:37},(_,i)=>78+i) },
    { title: 'السور الطوال', sub: 'البقرة، آل عمران، النساء', bg: 'linear-gradient(135deg,#2563EB,#7C3AED)', surahs: [2, 3, 4, 5, 6, 7] }
  ],

  eqBands: [31, 63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000],
  eqPresets: {
    'خاشع': [2, 3, 2, 0, 1, 2, 3, 2, 1, 0],
    'افتراضي': [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    'Bass Boost': [5, 4, 3, 1, 0, 0, 1, 1, 0, 0],
    'واضح': [-2, -1, 0, 1, 2, 3, 4, 3, 2, 1],
    'ليلي': [-2, -1, 1, 2, 1, 1, 0, -1, -2, -3]
  }
};
