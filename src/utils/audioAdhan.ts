// Audio player for Real MP3 Adhan, Fajr special tone, Dua After Adhan, and Pre-Adhan chime
import { resolvePlayableAudioUrl } from './offlineAudioManager';
import {
  SHORT_DHIKR_AUDIO_MAP,
  ShortAdhkarSheikhId,
  resolveShortDhikrClip,
} from './shortAdhkarAudio';

export interface AdhanAudioSource {
  id: string;
  nameAr: string;
  nameEn: string;
  khushuTagAr?: string;
  approxSizeMb?: number;
  isFajrSpecial?: boolean;
  urls: string[]; // List of URLs to try in order (local, cdn, fallback mirrors)
}

export const ADHAN_SOURCES: Record<string, AdhanAudioSource> = {
  makkah: {
    id: 'makkah',
    nameAr: 'أذان مكة المكرمة (الشيخ علي ملا - الحرم المكي)',
    nameEn: 'Makkah Al-Mukarramah - Sheikh Ali Mullah',
    khushuTagAr: 'المقام الحجازي العريق · هيبة الحرم المكي',
    approxSizeMb: 0.7,
    urls: [
      '/audio/adhan-makkah.mp3',
      'https://media.assabile.com/assabile/adhan_3435370/54944191e2e2.mp3',
    ],
  },
  madinah: {
    id: 'madinah',
    nameAr: 'أذان المدينة المنورة (المسجد النبوي الشريف)',
    nameEn: 'Madinah Al-Munawwarah - Prophet Mosque',
    khushuTagAr: 'سكينة المسجد النبوي · نبرة مدنية هادئة',
    approxSizeMb: 0.4,
    urls: [
      '/audio/adhan-madinah.mp3',
      'https://media.assabile.com/assabile/adhan_3435370/b30ca9a3e115.mp3',
    ],
  },
  islam_sobhi: {
    id: 'islam_sobhi',
    nameAr: 'أذان الشيخ إسلام صبحي (نبرة خاشعة مؤثرة)',
    nameEn: 'Sheikh Islam Sobhi (Reverent)',
    khushuTagAr: 'نبرة عذبة خاشعة تلامس القلوب',
    approxSizeMb: 3.4,
    urls: [
      '/audio/adhan-islam-sobhi.mp3',
      'https://raw.githubusercontent.com/mohsalvi/adhan-audio/main/general/islam-sobhi-01.mp3',
      'https://archive.org/download/A.S.I.S/Adhan_Sheikh-Islam-Sobhi.mp3',
    ],
  },
  mansour_salmi: {
    id: 'mansour_salmi',
    nameAr: 'أذان الشيخ منصور السالمي (صوت شجي خاشع)',
    nameEn: 'Sheikh Mansour Al-Salmi (Emotional)',
    khushuTagAr: 'أداء شجيّ رقيق يبعث الرقّة والخشوع',
    approxSizeMb: 1.6,
    urls: [
      '/audio/adhan-mansour-salmi.mp3',
    ],
  },
  ahmad_nufais: {
    id: 'ahmad_nufais',
    nameAr: 'أذان الشيخ أحمد النفيس (خشوع وهدوء آسر)',
    nameEn: 'Sheikh Ahmad Al-Nufais',
    khushuTagAr: 'تؤدة وخشوع عميق ونقاء صوتي هادئ',
    approxSizeMb: 3.3,
    urls: [
      '/audio/adhan-ahmad-nufais.mp3',
      'https://raw.githubusercontent.com/mohsalvi/adhan-audio/main/general/ahmad-al-nafees-01.mp3',
      'https://raw.githubusercontent.com/DBChoco/Muezzin/master/ressources/audio/Adhan%20-%20Ahmed%20Al-Nufais.mp3',
    ],
  },
  toubar: {
    id: 'toubar',
    nameAr: 'أذان الشيخ نصر الدين طوبار (مقام روحاني خاشع)',
    nameEn: 'Sheikh Nasreddine Toubar',
    khushuTagAr: 'أداء روحاني مهيب يوقظ القلب للذكر',
    approxSizeMb: 4.0,
    urls: [
      '/audio/adhan-toubar.mp3',
      'https://raw.githubusercontent.com/Kiwifu/adhan-mp3/main/Nasreddine_Toubar_(%D9%86%D8%B5%D8%B1_%D8%A7%D9%84%D8%AF%D9%8A%D9%86_%D8%B7%D9%88%D8%A8%D8%A7%D8%B1).mp3',
    ],
  },
  husary: {
    id: 'husary',
    nameAr: 'أذان الشيخ محمود خليل الحصري (خشوع ورصانة مصرية)',
    nameEn: 'Sheikh Mahmoud Khalil Al-Husary',
    khushuTagAr: 'رصانة وتجويد متقن على طريقة كبار القرّاء',
    approxSizeMb: 0.3,
    urls: [
      '/audio/adhan-husary.mp3',
      'https://media.assabile.com/assabile/adhan_3435370/cdb24a4bd658.mp3',
      'https://raw.githubusercontent.com/Kiwifu/adhan-mp3/main/Mahmoud_Khalil_Al_Hussary_-_Cairo_(%D9%85%D8%AD%D9%85%D9%88%D8%AF_%D8%AE%D9%84%D9%8A%D9%84_%D8%A7%D9%84%D8%AD%D8%B5%D8%B1%D9%8A_-_%D8%A7%D9%84%D9%82%D8%A7%D9%87%D8%B1%D8%A9).mp3',
    ],
  },
  zahrani: {
    id: 'zahrani',
    nameAr: 'أذان الشيخ منصور الزهراني (صوت شجي خاشع)',
    nameEn: 'Sheikh Mansour Al-Zahrani',
    khushuTagAr: 'نبرة حزينة هادئة ومؤثرة في النفوس',
    approxSizeMb: 0.7,
    urls: [
      '/audio/adhan-zahrani.mp3',
      'https://raw.githubusercontent.com/Kiwifu/adhan-mp3/main/Mansur_Al_Zahrane_-_HQ_(%D9%85%D9%86%D8%B5%D9%88%D8%B1_%D8%A7%D9%84%D8%B2%D9%87%D8%B1%D8%A7%D9%86%D9%8A).mp3',
      'https://raw.githubusercontent.com/mohsalvi/adhan-audio/main/general/mansour-al-zahrani-01.mp3',
    ],
  },
  kazabri: {
    id: 'kazabri',
    nameAr: 'أذان الشيخ عمر القزابري (نبرة مغربية خاشعة)',
    nameEn: 'Sheikh Omar Al-Kazabri',
    khushuTagAr: 'خشوع مغربي أصيل بصوت جهوري نديّ',
    approxSizeMb: 1.8,
    urls: [
      '/audio/adhan-kazabri.mp3',
      'https://raw.githubusercontent.com/Kiwifu/adhan-mp3/main/Omar_Al_Kazabri_(%D8%B9%D9%85%D8%B1_%D8%A7%D9%84%D9%82%D8%B2%D8%A7%D8%A8%D8%B1%D9%8A).mp3',
    ],
  },
  utaybi: {
    id: 'utaybi',
    nameAr: 'أذان الشيخ سلمان العتيبي (صوت هادئ مطمئن)',
    nameEn: 'Sheikh Salman Al-Utaybi',
    khushuTagAr: 'نبرة هادئة شجية تبعث الطمأنينة',
    approxSizeMb: 3.6,
    urls: [
      '/audio/adhan-utaybi.mp3',
      'https://raw.githubusercontent.com/mohsalvi/adhan-audio/main/general/salman-al-utaybi-01.mp3',
    ],
  },
  yamani: {
    id: 'yamani',
    nameAr: 'أذان الشيخ وديع اليمني (نبرة رقيقة خاشعة)',
    nameEn: 'Sheikh Wadi Al-Yamani',
    khushuTagAr: 'صوت دافئ خاشع بأداء سلس هادئ',
    approxSizeMb: 3.1,
    urls: [
      '/audio/adhan-yamani.mp3',
      'https://raw.githubusercontent.com/Kiwifu/adhan-mp3/main/Wadi_Al_Yamani_(%D9%88%D8%AF%D9%8A%D8%B9_%D8%A7%D9%84%D9%8A%D9%85%D9%86%D9%8A).mp3',
    ],
  },
  naqshabandi: {
    id: 'naqshabandi',
    nameAr: 'أذان الشيخ سيد النقشبندي (مقام خشوع روحاني)',
    nameEn: 'Sheikh Sayed Al-Naqshabandi',
    khushuTagAr: 'خشوع كلاسيكي مهيب من روائع التراث',
    approxSizeMb: 2.1,
    urls: [
      '/audio/adhan-naqshabandi.mp3',
      'https://raw.githubusercontent.com/Kiwifu/adhan-mp3/main/Sheikh_Al_Naqshbandi_(%D8%A7%D9%84%D8%B4%D9%8A%D8%AE_%D8%A7%D9%84%D9%86%D9%82%D8%B4%D8%A8%D9%86%D8%AF%D9%89).mp3',
    ],
  },
  abdulbasit: {
    id: 'abdulbasit',
    nameAr: 'أذان الشيخ عبد الباسط عبد الصمد (مقام الصبا الخاشع)',
    nameEn: 'Sheikh Abdulbasit Abdulsamad',
    khushuTagAr: 'مقام الصبا الحزين الخاشع',
    approxSizeMb: 4.3,
    urls: [
      '/audio/adhan-abdulbasit.mp3',
      'https://media.assabile.com/assabile/adhan_3435370/566852c1d145.mp3',
    ],
  },
  mishary: {
    id: 'mishary',
    nameAr: 'أذان الشيخ مشاري راشد العفاسي',
    nameEn: 'Sheikh Mishary Rashid Alafasy',
    khushuTagAr: 'نقاء صوتي وخشوع متزن',
    approxSizeMb: 1.0,
    urls: [
      '/audio/adhan-mishary.mp3',
      'https://media.assabile.com/assabile/adhan_3435370/b45e93f1efb3.mp3',
    ],
  },
  dosari: {
    id: 'dosari',
    nameAr: 'أذان الشيخ ياسر الدوسري',
    nameEn: 'Sheikh Yasser Al-Dosari',
    khushuTagAr: 'أداء مؤثر بقوة وخشوع الحرم',
    approxSizeMb: 1.4,
    urls: [
      '/audio/adhan-dosari.mp3',
      'https://media.assabile.com/assabile/adhan_3435370/f5370aa1a7e2.mp3',
    ],
  },
  nasir: {
    id: 'nasir',
    nameAr: 'أذان الشيخ ناصر القطامي',
    nameEn: 'Sheikh Nasser Al-Qatami',
    khushuTagAr: 'نبرة شجية مألوفة للخشوع',
    approxSizeMb: 2.1,
    urls: [
      '/audio/adhan-nasir.mp3',
      'https://media.assabile.com/assabile/adhan_3435370/6f509ec934a4.mp3',
    ],
  },
  minshawi: {
    id: 'minshawi',
    nameAr: 'أذان الشيخ محمد صديق المنشاوي',
    nameEn: 'Sheikh Mohamed Siddiq El-Minshawi',
    khushuTagAr: 'الصوت الباكي الخاشع الخالد',
    approxSizeMb: 3.8,
    urls: [
      '/audio/adhan-minshawi.mp3',
      'https://media.assabile.com/assabile/adhan_3435370/a2b25725149e.mp3',
    ],
  },
  egypt: {
    id: 'egypt',
    nameAr: 'أذان مصر (الشيخ محمد رفعت - أذان الإذاعة المصرية)',
    nameEn: 'Egypt - Sheikh Mohamed Rifat',
    khushuTagAr: 'الأذان التراثي الخاشع الخالد',
    approxSizeMb: 0.4,
    urls: [
      '/audio/adhan-egypt.mp3',
      'https://media.assabile.com/assabile/adhan_3435370/d8a3a72860e8.mp3',
    ],
  },
};

// Dedicated Full-Length Fajr Adhan Sources (أذان صلاة الفجر المستقل الكامل)
export const FAJR_ADHAN_SOURCES: Record<string, AdhanAudioSource> = {
  fajr_makkah: {
    id: 'fajr_makkah',
    nameAr: 'أذان فجر الحرم المكي كامل (الصلاة خير من النوم)',
    nameEn: 'Fajr Adhan Makkah Al-Haram (Full)',
    khushuTagAr: 'الحرم المكي · الصلاة خير من النوم',
    approxSizeMb: 4.1,
    isFajrSpecial: true,
    urls: [
      '/audio/adhan-fajr-makkah.mp3',
      '/audio/adhan-fajr.mp3',
      'https://media.assabile.com/assabile/adhan_3435370/518b4e081437.mp3',
    ],
  },
  fajr_madinah: {
    id: 'fajr_madinah',
    nameAr: 'أذان فجر المسجد النبوي بالمدينة المنورة كامل (الصلاة خير من النوم)',
    nameEn: 'Fajr Adhan Madinah Prophet Mosque (Full)',
    khushuTagAr: 'المسجد النبوي · الصلاة خير من النوم',
    approxSizeMb: 0.6,
    isFajrSpecial: true,
    urls: [
      '/audio/adhan-fajr-madinah.mp3',
      'https://media.assabile.com/assabile/adhan_3435370/efc564e3b1d2.mp3',
    ],
  },
  fajr_toubar: {
    id: 'fajr_toubar',
    nameAr: 'أذان الفجر الخاشع بصوت الشيخ نصر الدين طوبار (الصلاة خير من النوم)',
    nameEn: 'Fajr Adhan Sheikh Nasreddine Toubar (Full)',
    khushuTagAr: 'نداء سحري روحاني خاشع · ٤ دقائق',
    approxSizeMb: 4.4,
    isFajrSpecial: true,
    urls: [
      '/audio/adhan-fajr-toubar.mp3',
      'https://raw.githubusercontent.com/Kiwifu/adhan-mp3/main/Fajr_Adhan_by_Nasreddine_Toubar_(%D8%A7%D8%B0%D8%A7%D9%86_%D8%A7%D9%84%D9%81%D8%AC%D8%B1_%D8%A8%D8%B5%D9%88%D8%AA_%D9%86%D8%B5%D8%B1_%D8%A7%D9%84%D8%AF%D9%8A%D9%86_%D8%B7%D9%88%D8%A8%D8%A7%D8%B1).mp3',
    ],
  },
  fajr_zahrani: {
    id: 'fajr_zahrani',
    nameAr: 'أذان الفجر الشجي بصوت الشيخ منصور الزهراني (الصلاة خير من النوم)',
    nameEn: 'Fajr Adhan Sheikh Mansour Al-Zahrani (Full)',
    khushuTagAr: 'نبرة فجر شجية مؤثرة توقظ القلوب',
    approxSizeMb: 1.0,
    isFajrSpecial: true,
    urls: [
      '/audio/adhan-fajr-zahrani.mp3',
      'https://raw.githubusercontent.com/mohsalvi/adhan-audio/main/fajr/mansour-al-zahrani-fajr-01.mp3',
    ],
  },
  fajr_abdulbasit: {
    id: 'fajr_abdulbasit',
    nameAr: 'أذان الفجر كامل بصوت الشيخ عبد الباسط عبد الصمد',
    nameEn: 'Fajr Adhan Sheikh Abdulbasit Abdulsamad (Full)',
    khushuTagAr: 'مقام الصبا الفجري الخاشع',
    approxSizeMb: 1.4,
    isFajrSpecial: true,
    urls: [
      '/audio/adhan-fajr-abdulbasit.mp3',
      'https://media.assabile.com/assabile/adhan_3435370/1125f640d83b.mp3',
    ],
  },
  fajr_dosari: {
    id: 'fajr_dosari',
    nameAr: 'أذان بصوت الشيخ ياسر الدوسري (التسجيل المعتمد)',
    nameEn: 'Adhan Sheikh Yasser Al-Dosari',
    khushuTagAr: 'نبرة خاشعة مهيبة للفجر',
    approxSizeMb: 1.4,
    isFajrSpecial: true,
    urls: [
      '/audio/adhan-fajr-dosari.mp3',
      '/audio/adhan-dosari.mp3',
      'https://media.assabile.com/assabile/adhan_3435370/f5370aa1a7e2.mp3',
    ],
  },
  fajr_mishary: {
    id: 'fajr_mishary',
    nameAr: 'أذان الفجر كامل بصوت الشيخ مشاري راشد العفاسي',
    nameEn: 'Fajr Adhan Sheikh Mishary Alafasy (Full)',
    khushuTagAr: 'أذان الفجر بالكويت · نبرة هادئة',
    approxSizeMb: 2.3,
    isFajrSpecial: true,
    urls: [
      '/audio/adhan-fajr-mishary.mp3',
      'https://media.assabile.com/assabile/adhan_3435370/b91e1c5095cd.mp3',
    ],
  },
};

export function getAdhanSource(reciterId: string = 'makkah', prayerKey?: string): AdhanAudioSource {
  if (prayerKey === 'fajr' || reciterId.startsWith('fajr_')) {
    if (FAJR_ADHAN_SOURCES[reciterId]) return FAJR_ADHAN_SOURCES[reciterId];
    const mappedFajrId = `fajr_${reciterId}`;
    if (FAJR_ADHAN_SOURCES[mappedFajrId]) return FAJR_ADHAN_SOURCES[mappedFajrId];
    return ADHAN_SOURCES[reciterId] || FAJR_ADHAN_SOURCES.fajr_makkah;
  }
  return ADHAN_SOURCES[reciterId] || FAJR_ADHAN_SOURCES[reciterId] || ADHAN_SOURCES.makkah;
}

// Dua After Adhan Audio Sources (100% genuine, distinct verified Sheikh recordings)
export const DUA_SOURCES: Record<string, AdhanAudioSource> = {
  shaarawy: {
    id: 'shaarawy',
    nameAr: 'دعاء ما بعد الأذان بصوت الشيخ محمد متولي الشعراوي (كامل)',
    nameEn: 'Sheikh Mohamed Metwally El-Shaarawy (Dua After Adhan)',
    urls: [
      '/audio/dua-shaarawy.mp3',
      'https://archive.org/download/Islamic_Tape-258_uP_bY_mUSLEm/sharawy_doaa_24.mp3',
      'https://archive.org/download/sharawy_doaa_24/sharawy_doaa_24.mp3',
    ],
  },
  alafasy_dua: {
    id: 'alafasy_dua',
    nameAr: 'دعاء ما بعد الأذان بصوت الشيخ مشاري راشد العفاسي',
    nameEn: 'Sheikh Mishary Rashid Alafasy (Dua After Adhan)',
    urls: [
      '/audio/dua-alafasy.mp3',
      '/audio/dua-shaarawy.mp3',
      '/audio/dua-after-adhan.mp3',
    ],
  },
  ghamdi_dua: {
    id: 'ghamdi_dua',
    nameAr: 'أذكار ودعاء سماع الأذان بصوت الشيخ سعد الغامدي',
    nameEn: 'Sheikh Saad Al-Ghamdi (Adhan Adhkar & Dua)',
    urls: [
      '/audio/dua-ghamdi.mp3',
      'https://archive.org/download/ad3ya-ghamedi_up-by-ayoub-islam/Adkr67.mp3',
      '/audio/dua-shaarawy.mp3',
      '/audio/dua-after-adhan.mp3',
    ],
  },
  durayhim_dua: {
    id: 'durayhim_dua',
    nameAr: 'دعاء ما بعد الأذان بصوت الشيخ حمد الدريهم (اللهم رب هذه الدعوة التامة)',
    nameEn: 'Sheikh Hamad Al-Durayhim (Dua After Adhan)',
    urls: [
      '/audio/dua-durayhim.mp3',
      'https://archive.org/download/2_20250602_20250602_1135/adkar_be3d_adan/4.mp3',
      'https://www.hisnmuslim.com/audio/ar/25.mp3',
      'https://ar.assabile.com/media/dua/025.mp3',
      '/audio/dua-shaarawy.mp3',
      '/audio/dua-after-adhan.mp3',
    ],
  },
  sharif: {
    id: 'sharif',
    nameAr: 'دعاء الأذان الشريف (اللهم رب هذه الدعوة التامة — تسجيل واضح)',
    nameEn: 'Dua Al-Adhan Sharif (Clear Recitation)',
    urls: [
      '/audio/dua-after-adhan.mp3',
      'https://archive.org/download/daily_duaas/7_upon_hearing_the_adhan.mp3',
    ],
  },
};

export function getDuaSource(duaId: string = 'shaarawy'): AdhanAudioSource {
  return (duaId && DUA_SOURCES[duaId]) ? DUA_SOURCES[duaId] : DUA_SOURCES.shaarawy;
}

export type AdhkarPeriod = 'morning' | 'evening';

export interface AdhkarAudioSource extends AdhanAudioSource {
  periods: AdhkarPeriod[];
  morningUrls: string[];
  eveningUrls: string[];
  morningLabelAr?: string;
  eveningLabelAr?: string;
}

// Adhkar Morning & Evening Sheikh Audio Sources (Strictly Separated Streams & Curated Lists)
export const ADHKAR_SOURCES: Record<string, AdhkarAudioSource> = {
  alafasy_adhkar: {
    id: 'alafasy_adhkar',
    nameAr: 'الشيخ مشاري راشد العفاسي',
    morningLabelAr: 'الشيخ مشاري راشد العفاسي (أذكار الصباح)',
    eveningLabelAr: 'الشيخ مشاري راشد العفاسي (أذكار المساء)',
    nameEn: 'Sheikh Mishary Rashid Alafasy',
    periods: ['morning', 'evening'],
    morningUrls: [
      '/audio/adhkar-sabah-alafasy.mp3',
      'https://archive.org/download/adkar-Morning-Evening/athkar_03.mp3',
      '/audio/adhkar-sabah.mp3',
    ],
    eveningUrls: [
      '/audio/adhkar-masaa-alafasy.mp3',
      'https://archive.org/download/adkar-Morning-Evening/athkar_04.mp3',
      '/audio/adhkar-masaa.mp3',
    ],
    urls: [
      '/audio/adhkar-sabah-alafasy.mp3',
      '/audio/adhkar-masaa-alafasy.mp3',
    ],
  },
  abbad_adhkar: {
    id: 'abbad_adhkar',
    nameAr: 'الشيخ فارس عباد',
    morningLabelAr: 'الشيخ فارس عباد (أذكار الصباح شجية)',
    eveningLabelAr: 'الشيخ فارس عباد (أذكار المساء شجية)',
    nameEn: 'Sheikh Fares Abbad',
    periods: ['morning', 'evening'],
    morningUrls: [
      '/audio/adhkar-sabah-abbad.mp3',
      'https://archive.org/download/adkar-Morning-Evening/athkar_05.mp3',
      '/audio/adhkar-sabah.mp3',
    ],
    eveningUrls: [
      '/audio/adhkar-masaa-abbad.mp3',
      'https://archive.org/download/adkar-Morning-Evening/athkar_06.mp3',
      '/audio/adhkar-masaa.mp3',
    ],
    urls: [
      '/audio/adhkar-sabah-abbad.mp3',
      '/audio/adhkar-masaa-abbad.mp3',
    ],
  },
  jibreel_adhkar: {
    id: 'jibreel_adhkar',
    nameAr: 'الشيخ محمد جبريل',
    morningLabelAr: 'الشيخ محمد جبريل (أذكار الصباح)',
    eveningLabelAr: 'الشيخ محمد جبريل (أذكار المساء)',
    nameEn: 'Sheikh Mohamed Jibreel',
    periods: ['morning', 'evening'],
    morningUrls: [
      'https://archive.org/download/adkar-Morning-Evening/athkar_07.mp3',
      '/audio/adhkar-sabah.mp3',
    ],
    eveningUrls: [
      'https://archive.org/download/adkar-Morning-Evening/athkar_08.mp3',
      '/audio/adhkar-masaa.mp3',
    ],
    urls: [
      'https://archive.org/download/adkar-Morning-Evening/athkar_07.mp3',
      'https://archive.org/download/adkar-Morning-Evening/athkar_08.mp3',
    ],
  },
  qatami_adhkar: {
    id: 'qatami_adhkar',
    nameAr: 'الشيخ ناصر القطامي',
    morningLabelAr: 'الشيخ ناصر القطامي (نبرة صباحية هادئة)',
    eveningLabelAr: 'الشيخ ناصر القطامي (نبرة مسائية شجية)',
    nameEn: 'Sheikh Nasser Al-Qatami',
    periods: ['morning', 'evening'],
    morningUrls: [
      '/audio/adhkar-qatami.mp3',
      'https://archive.org/download/adkar-Morning-Evening/athkar_02.mp3',
      '/audio/adhkar-sabah.mp3',
    ],
    eveningUrls: [
      '/audio/adhkar-qatami.mp3',
      'https://archive.org/download/adkar-Morning-Evening/athkar_02.mp3',
      '/audio/adhkar-masaa.mp3',
    ],
    urls: [
      '/audio/adhkar-qatami.mp3',
      'https://archive.org/download/adkar-Morning-Evening/athkar_02.mp3',
    ],
  },
  ghamdi_adhkar: {
    id: 'ghamdi_adhkar',
    nameAr: 'الشيخ سعد الغامدي',
    morningLabelAr: 'الشيخ سعد الغامدي (أذكار الصباح خاشعة)',
    eveningLabelAr: 'الشيخ سعد الغامدي (أذكار وأدعية مسائية هادئة)',
    nameEn: 'Sheikh Saad Al-Ghamdi',
    periods: ['morning', 'evening'],
    morningUrls: [
      'https://archive.org/download/20250607_20250607_1005/%D8%A3%D8%B0%D9%83%D8%A7%D8%B1%20%D8%A7%D9%84%D8%B5%D8%A8%D8%A7%D8%AD%20%D9%84%D9%84%D8%B4%D9%8A%D8%AE%20%D8%B3%D8%B9%D8%AF%20%D8%A7%D9%84%D8%BA%D8%A7%D9%85%D8%AF%D9%8A.mp3',
      '/audio/adhkar-sabah.mp3',
    ],
    eveningUrls: [
      'https://archive.org/download/ad3iya-ghamidi/ad3iya-ghamidi.mp3',
      '/audio/adhkar-masaa.mp3',
    ],
    urls: [
      'https://archive.org/download/20250607_20250607_1005/%D8%A3%D8%B0%D9%83%D8%A7%D8%B1%20%D8%A7%D9%84%D8%B5%D8%A8%D8%A7%D8%AD%20%D9%84%D9%84%D8%B4%D9%8A%D8%AE%20%D8%B3%D8%B9%D8%AF%20%D8%A7%D9%84%D8%BA%D8%A7%D9%85%D8%AF%D9%8A.mp3',
      'https://archive.org/download/ad3iya-ghamidi/ad3iya-ghamidi.mp3',
    ],
  },
  idris_abkar_adhkar: {
    id: 'idris_abkar_adhkar',
    nameAr: 'الشيخ إدريس أبكر (أذكار الصباح)',
    morningLabelAr: 'الشيخ إدريس أبكر (أذكار الصباح خاشعة)',
    nameEn: 'Sheikh Idris Abkar',
    periods: ['morning'],
    morningUrls: [
      'https://archive.org/download/adkar-Morning-Evening/athkar_27.mp3',
      '/audio/adhkar-sabah.mp3',
    ],
    eveningUrls: [],
    urls: [
      'https://archive.org/download/adkar-Morning-Evening/athkar_27.mp3',
    ],
  },
  otaibi_adhkar: {
    id: 'otaibi_adhkar',
    nameAr: 'الشيخ سلمان العتيبي',
    morningLabelAr: 'الشيخ سلمان العتيبي (أذكار الصباح)',
    eveningLabelAr: 'الشيخ سلمان العتيبي (أذكار المساء)',
    nameEn: 'Sheikh Salman Al-Otaibi',
    periods: ['morning', 'evening'],
    morningUrls: [
      'https://archive.org/download/adkar-Morning-Evening/athkar_21.mp3',
      '/audio/adhkar-sabah.mp3',
    ],
    eveningUrls: [
      'https://archive.org/download/adkar-Morning-Evening/athkar_22.mp3',
      '/audio/adhkar-masaa.mp3',
    ],
    urls: [
      'https://archive.org/download/adkar-Morning-Evening/athkar_21.mp3',
      'https://archive.org/download/adkar-Morning-Evening/athkar_22.mp3',
    ],
  },
  muaiqly_adhkar: {
    id: 'muaiqly_adhkar',
    nameAr: 'الشيخ ماهر المعيقلي (إمام الحرم المكي)',
    morningLabelAr: 'الشيخ ماهر المعيقلي (وِرد الصباح)',
    eveningLabelAr: 'الشيخ ماهر المعيقلي (وِرد المساء)',
    nameEn: 'Sheikh Maher Al-Muaiqly',
    periods: ['morning', 'evening'],
    morningUrls: [
      'https://archive.org/download/adkar-Morning-Evening/athkar_25.mp3',
      '/audio/adhkar-sabah.mp3',
    ],
    eveningUrls: [
      'https://archive.org/download/adkar-Morning-Evening/athkar_25.mp3',
      '/audio/adhkar-masaa.mp3',
    ],
    urls: [
      'https://archive.org/download/adkar-Morning-Evening/athkar_25.mp3',
    ],
  },
  speech_synth: {
    id: 'speech_synth',
    nameAr: 'النطق الصوتي العربي الفصيح (الذكي المباشر)',
    morningLabelAr: 'النطق الصوتي الفصيح لأذكار الصباح',
    eveningLabelAr: 'النطق الصوتي الفصيح لأذكار المساء',
    nameEn: 'Smart Speech Synthesis',
    periods: ['morning', 'evening'],
    morningUrls: [],
    eveningUrls: [],
    urls: [],
  },
};

export function getAdhkarSourcesForPeriod(
  period: AdhkarPeriod,
  includeSpeechSynth: boolean = true
): AdhkarAudioSource[] {
  return Object.values(ADHKAR_SOURCES).filter((src) => {
    if (!includeSpeechSynth && src.id === 'speech_synth') return false;
    return src.periods.includes(period);
  });
}

export function resolveValidAdhkarReciterForPeriod(
  reciterId: string | undefined,
  period: AdhkarPeriod,
  allowSpeechSynth: boolean = true
): string {
  if (reciterId && ADHKAR_SOURCES[reciterId]) {
    const candidate = ADHKAR_SOURCES[reciterId];
    if (candidate.periods.includes(period) && (allowSpeechSynth || candidate.id !== 'speech_synth')) {
      return candidate.id;
    }
  }
  return 'alafasy_adhkar';
}

export function getAdhkarSourceLabel(reciterId: string | undefined, period: AdhkarPeriod): string {
  const validId = resolveValidAdhkarReciterForPeriod(reciterId, period, true);
  const src = ADHKAR_SOURCES[validId] || ADHKAR_SOURCES.alafasy_adhkar;
  if (period === 'morning') return src.morningLabelAr || src.nameAr;
  return src.eveningLabelAr || src.nameAr;
}

export type SalawatSheikhVoiceId =
  | 'mishary'
  | 'dosari'
  | 'muaiqly'
  | 'abdulbasit'
  | 'minshawi'
  | 'qatami'
  | 'husary'
  | 'ghamdi'
  | 'abbad'
  | 'naqshabandi_radio';

export type SalawatVoiceModeOption = 'rotate' | SalawatSheikhVoiceId;

export interface SalawatVoiceProfile {
  id: SalawatSheikhVoiceId;
  nameAr: string;
  styleAr: string;
  formulaAr: string;
  urls: string[];
  pitch: number;
  rate: number;
  chimeNotes: [number, number];
  voiceIndexHint: number;
  preferredLocaleKeywords: string[];
}

export const SALAWAT_SHEIKH_VOICES: SalawatVoiceProfile[] = [
  {
    id: 'mishary',
    nameAr: 'الشيخ مشاري راشد العفاسي',
    styleAr: 'تلاوة حقيقية لآية الصلاة على النبي ﷺ',
    formulaAr: '﴿إِنَّ اللَّهَ وَمَلَائِكَتَهُ يُصَلُّونَ عَلَى النَّبِيِّ ۚ يَا أَيُّهَا الَّذِينَ آمَنُوا صَلُّوا عَلَيْهِ وَسَلِّمُوا تَسْلِيمًا﴾',
    urls: [
      '/audio/salawat-mishary.mp3',
      'https://everyayah.com/data/Alafasy_128kbps/033056.mp3',
    ],
    pitch: 0.94,
    rate: 0.83,
    chimeNotes: [523.25, 659.25],
    voiceIndexHint: 0,
    preferredLocaleKeywords: ['kw', 'sa', 'majed', 'tarik', 'male'],
  },
  {
    id: 'dosari',
    nameAr: 'الشيخ ياسر الدوسري',
    styleAr: 'تلاوة حقيقية خاشعة لآية الصلاة على النبي ﷺ',
    formulaAr: '﴿إِنَّ اللَّهَ وَمَلَائِكَتَهُ يُصَلُّونَ عَلَى النَّبِيِّ ۚ يَا أَيُّهَا الَّذِينَ آمَنُوا صَلُّوا عَلَيْهِ وَسَلِّمُوا تَسْلِيمًا﴾',
    urls: [
      '/audio/salawat-dosari.mp3',
      'https://everyayah.com/data/Yasser_Ad-Dussary_128kbps/033056.mp3',
    ],
    pitch: 0.88,
    rate: 0.81,
    chimeNotes: [440.0, 554.37],
    voiceIndexHint: 1,
    preferredLocaleKeywords: ['sa', 'ae', 'tarik', 'hamed'],
  },
  {
    id: 'muaiqly',
    nameAr: 'الشيخ ماهر المعيقلي',
    styleAr: 'تلاوة حقيقية ندية لآية الصلاة على النبي ﷺ',
    formulaAr: '﴿إِنَّ اللَّهَ وَمَلَائِكَتَهُ يُصَلُّونَ عَلَى النَّبِيِّ ۚ يَا أَيُّهَا الَّذِينَ آمَنُوا صَلُّوا عَلَيْهِ وَسَلِّمُوا تَسْلِيمًا﴾',
    urls: [
      '/audio/salawat-muaiqly.mp3',
      'https://everyayah.com/data/MaherAlMuaiqly128kbps/033056.mp3',
    ],
    pitch: 0.92,
    rate: 0.82,
    chimeNotes: [493.88, 659.25],
    voiceIndexHint: 2,
    preferredLocaleKeywords: ['sa', 'naayf', 'hamed', 'arabic'],
  },
  {
    id: 'abdulbasit',
    nameAr: 'الشيخ عبد الباسط عبد الصمد',
    styleAr: 'تلاوة مرتلة خاشعة لآية الصلاة على النبي ﷺ',
    formulaAr: '﴿إِنَّ اللَّهَ وَمَلَائِكَتَهُ يُصَلُّونَ عَلَى النَّبِيِّ ۚ يَا أَيُّهَا الَّذِينَ آمَنُوا صَلُّوا عَلَيْهِ وَسَلِّمُوا تَسْلِيمًا﴾',
    urls: [
      '/audio/salawat-abdulbasit.mp3',
      'https://everyayah.com/data/Abdul_Basit_Murattal_192kbps/033056.mp3',
    ],
    pitch: 0.9,
    rate: 0.8,
    chimeNotes: [440.0, 587.33],
    voiceIndexHint: 3,
    preferredLocaleKeywords: ['eg', 'egypt', 'arabic'],
  },
  {
    id: 'minshawi',
    nameAr: 'الشيخ محمد صديق المنشاوي',
    styleAr: 'تلاوة مرتلة باكية لآية الصلاة على النبي ﷺ',
    formulaAr: '﴿إِنَّ اللَّهَ وَمَلَائِكَتَهُ يُصَلُّونَ عَلَى النَّبِيِّ ۚ يَا أَيُّهَا الَّذِينَ آمَنُوا صَلُّوا عَلَيْهِ وَسَلِّمُوا تَسْلِيمًا﴾',
    urls: [
      '/audio/salawat-minshawi.mp3',
      'https://everyayah.com/data/Minshawy_Murattal_128kbps/033056.mp3',
    ],
    pitch: 0.89,
    rate: 0.8,
    chimeNotes: [392.0, 523.25],
    voiceIndexHint: 4,
    preferredLocaleKeywords: ['eg', 'egypt', 'arabic'],
  },
  {
    id: 'qatami',
    nameAr: 'الشيخ ناصر القطامي',
    styleAr: 'تلاوة شجية مؤثرة لآية الصلاة على النبي ﷺ',
    formulaAr: '﴿إِنَّ اللَّهَ وَمَلَائِكَتَهُ يُصَلُّونَ عَلَى النَّبِيِّ ۚ يَا أَيُّهَا الَّذِينَ آمَنُوا صَلُّوا عَلَيْهِ وَسَلِّمُوا تَسْلِيمًا﴾',
    urls: [
      '/audio/salawat-qatami.mp3',
      'https://everyayah.com/data/Nasser_Alqatami_128kbps/033056.mp3',
    ],
    pitch: 0.91,
    rate: 0.82,
    chimeNotes: [493.88, 659.25],
    voiceIndexHint: 5,
    preferredLocaleKeywords: ['sa', 'arabic'],
  },
  {
    id: 'husary',
    nameAr: 'الشيخ محمود خليل الحصري',
    styleAr: 'تلاوة متقنة رصينة لآية الصلاة على النبي ﷺ',
    formulaAr: '﴿إِنَّ اللَّهَ وَمَلَائِكَتَهُ يُصَلُّونَ عَلَى النَّبِيِّ ۚ يَا أَيُّهَا الَّذِينَ آمَنُوا صَلُّوا عَلَيْهِ وَسَلِّمُوا تَسْلِيمًا﴾',
    urls: [
      '/audio/salawat-husary.mp3',
      'https://everyayah.com/data/Husary_128kbps/033056.mp3',
    ],
    pitch: 0.9,
    rate: 0.81,
    chimeNotes: [440.0, 554.37],
    voiceIndexHint: 6,
    preferredLocaleKeywords: ['eg', 'egypt', 'arabic'],
  },
  {
    id: 'ghamdi',
    nameAr: 'الشيخ سعد الغامدي',
    styleAr: 'تلاوة هادئة عذبة لآية الصلاة على النبي ﷺ',
    formulaAr: '﴿إِنَّ اللَّهَ وَمَلَائِكَتَهُ يُصَلُّونَ عَلَى النَّبِيِّ ۚ يَا أَيُّهَا الَّذِينَ آمَنُوا صَلُّوا عَلَيْهِ وَسَلِّمُوا تَسْلِيمًا﴾',
    urls: [
      '/audio/salawat-ghamdi.mp3',
      'https://everyayah.com/data/Ghamadi_40kbps/033056.mp3',
    ],
    pitch: 0.93,
    rate: 0.83,
    chimeNotes: [523.25, 659.25],
    voiceIndexHint: 7,
    preferredLocaleKeywords: ['sa', 'arabic'],
  },
  {
    id: 'abbad',
    nameAr: 'الشيخ فارس عباد',
    styleAr: 'تلاوة ندية خاشعة لآية الصلاة على النبي ﷺ',
    formulaAr: '﴿إِنَّ اللَّهَ وَمَلَائِكَتَهُ يُصَلُّونَ عَلَى النَّبِيِّ ۚ يَا أَيُّهَا الَّذِينَ آمَنُوا صَلُّوا عَلَيْهِ وَسَلِّمُوا تَسْلِيمًا﴾',
    urls: [
      '/audio/salawat-abbad.mp3',
      'https://everyayah.com/data/Fares_Abbad_64kbps/033056.mp3',
    ],
    pitch: 0.91,
    rate: 0.82,
    chimeNotes: [493.88, 659.25],
    voiceIndexHint: 8,
    preferredLocaleKeywords: ['ye', 'sa', 'arabic'],
  },
  {
    id: 'naqshabandi_radio',
    nameAr: 'الشيخ سيد النقشبندي (صيغة إذاعة القرآن)',
    styleAr: 'اللهم صلِّ على سيدنا محمد وعلى آله وصحبه وسلم',
    formulaAr: 'اللَّهُمَّ صَلِّ عَلَى سَيِّدِنَا مُحَمَّدٍ وَعَلَى آلِهِ وَصَحْبِهِ وَسَلِّمْ (بصوت الشيخ النقشبندي — إذاعة القرآن الكريم)',
    urls: [
      '/audio/salawat-naqshabandi-radio.mp3',
      'https://archive.org/download/K.I.S.S1/%D8%A7%D9%84%D9%84%D9%87%D9%85%20%D8%B5%D9%84%D9%8A%20%D9%88%D8%B3%D9%84%D9%85%20%D8%B9%D9%84%D9%89%20%D9%86%D8%A8%D9%8A%D9%86%D8%A7%20%D9%85%D8%AD%D9%85%D8%AF100%D9%85%D8%B1%D9%87%20%D9%85%D9%83%D8%B1%D8%B1%D9%87%20%20%20%D8%A8%D8%B5%D9%88%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D8%B4%D8%A8%D9%86%D8%AF%D9%8A.mp3',
    ],
    pitch: 0.9,
    rate: 0.82,
    chimeNotes: [392.0, 523.25],
    voiceIndexHint: 9,
    preferredLocaleKeywords: ['eg', 'egypt', 'arabic'],
  },
];

export function normalizeSalawatVoiceMode(mode: string | null | undefined): SalawatVoiceModeOption {
  if (!mode || mode === 'rotate') return 'rotate';
  const match = SALAWAT_SHEIKH_VOICES.find((v) => v.id === mode);
  return match ? match.id : 'rotate';
}

export interface AsmaAllahVoiceProfile {
  id: 'radio_tv' | 'calm_sheikh';
  nameAr: string;
  shortNameAr: string;
  styleAr: string;
  urls: string[];
  introOffsetSec: number;
  outroOffsetSec: number;
  expectedDurationSec: number;
}

export type AsmaAllahVoiceModeOption = 'rotate' | AsmaAllahVoiceProfile['id'];

export const ASMA_ALLAH_VOICES: AsmaAllahVoiceProfile[] = [
  {
    id: 'radio_tv',
    nameAr: 'الإذاعة والتلفزيون المصري (الشيوخ الأربعة)',
    shortNameAr: 'الإذاعة والتلفزيون',
    styleAr: 'التسجيل الإذاعي والتلفزيوني الكلاسيكي الخالد',
    urls: [
      '/audio/asma-radio-tv.mp3',
      'https://archive.org/download/Ebtehalat_Ramadan/%D8%A3%D8%B3%D9%85%D8%A7%D8%A1%20%D8%A7%D9%84%D9%84%D9%87%20%D8%A7%D9%84%D8%AD%D8%B3%D9%86%D9%89%20-%20%20%D8%A7%D9%84%D8%B4%D9%8A%D9%88%D8%AE%20%D8%A7%D9%84%D8%A3%D8%B1%D8%A8%D8%B9%D8%A9.mp3',
    ],
    introOffsetSec: 11,
    outroOffsetSec: 5,
    expectedDurationSec: 202.2,
  },
  {
    id: 'calm_sheikh',
    nameAr: 'الشيخ مشاري راشد العفاسي (صوت هادئ ومريح)',
    shortNameAr: 'الشيخ مشاري العفاسي',
    styleAr: 'أداء روحي هادئ ومريح للقلب',
    urls: [
      '/audio/asma-calm-sheikh.mp3',
      'https://archive.org/download/way2sona_20160320_1800/32-Asmaallahalhosna.mp3',
    ],
    introOffsetSec: 12,
    outroOffsetSec: 6,
    expectedDurationSec: 286.6,
  },
];

export function getAvailableAsmaAllahVoices(): AsmaAllahVoiceProfile[] {
  return ASMA_ALLAH_VOICES.filter(
    (voice) =>
      Array.isArray(voice.urls) &&
      voice.urls.some((url) => typeof url === 'string' && url.trim().length > 0)
  );
}

export function normalizeAsmaAllahVoiceMode(mode: string | null | undefined): AsmaAllahVoiceModeOption {
  if (mode === 'radio_tv' || mode === 'calm_sheikh') return mode;
  return 'rotate';
}

export function getAsmaAllahVoiceProfile(id: string | null | undefined): AsmaAllahVoiceProfile {
  const available = getAvailableAsmaAllahVoices();
  const pool = available.length > 0 ? available : ASMA_ALLAH_VOICES;
  return pool.find((v) => v.id === id) || pool[0];
}

export function computeActiveAsmaNameNumber(
  currentTimeSec: number,
  durationSec: number,
  introOffsetSec: number = 11,
  outroOffsetSec: number = 5
): number {
  const safeDuration = Number.isFinite(durationSec) && durationSec > 20 ? durationSec : 202;
  const safeIntro = Math.max(0, Math.min(safeDuration * 0.2, introOffsetSec));
  const safeOutro = Math.max(0, Math.min(safeDuration * 0.15, outroOffsetSec));
  const effectiveSpan = Math.max(10, safeDuration - safeIntro - safeOutro);
  const elapsedInNames = Math.max(0, currentTimeSec - safeIntro);
  if (elapsedInNames <= 0) return 1;
  const progress = Math.min(0.9999, elapsedInNames / effectiveSpan);
  return Math.max(1, Math.min(99, Math.floor(progress * 99) + 1));
}

export function computeAsmaSeekRatioForName(
  nameNumber: number,
  durationSec: number,
  introOffsetSec: number = 11,
  outroOffsetSec: number = 5
): number {
  const safeDuration = Number.isFinite(durationSec) && durationSec > 20 ? durationSec : 202;
  const safeIntro = Math.max(0, Math.min(safeDuration * 0.2, introOffsetSec));
  const safeOutro = Math.max(0, Math.min(safeDuration * 0.15, outroOffsetSec));
  const effectiveSpan = Math.max(10, safeDuration - safeIntro - safeOutro);
  const clampedName = Math.max(1, Math.min(99, Math.round(nameNumber)));
  const targetSec = safeIntro + ((clampedName - 1) / 99) * effectiveSpan;
  return Math.max(0, Math.min(0.99, targetSec / safeDuration));
}

export function computeAsmaNameTimeWindowSec(
  nameNumber: number,
  durationSec: number,
  introOffsetSec: number = 11,
  outroOffsetSec: number = 5
): { startSec: number; endSec: number; durationSec: number } {
  const safeDuration = Number.isFinite(durationSec) && durationSec > 20 ? durationSec : 202;
  const safeIntro = Math.max(0, Math.min(safeDuration * 0.2, introOffsetSec));
  const safeOutro = Math.max(0, Math.min(safeDuration * 0.15, outroOffsetSec));
  const effectiveSpan = Math.max(10, safeDuration - safeIntro - safeOutro);
  const clampedName = Math.max(1, Math.min(99, Math.round(nameNumber)));
  const startSec = safeIntro + ((clampedName - 1) / 99) * effectiveSpan;
  const endSec =
    clampedName >= 99
      ? safeDuration - safeOutro
      : safeIntro + (clampedName / 99) * effectiveSpan;
  return {
    startSec,
    endSec: Math.max(startSec + 0.5, endSec),
    durationSec: safeDuration,
  };
}

export interface PreAdhanVoiceProfile {
  id: 'mishary' | 'dosari' | 'muaiqly' | 'minshawi' | 'abdulbasit' | 'qatami';
  nameAr: string;
  styleAr: string;
  verseAr: string;
  urls: string[];
}

export const PRE_ADHAN_SHEIKH_VOICES: PreAdhanVoiceProfile[] = [
  {
    id: 'mishary',
    nameAr: 'الشيخ مشاري راشد العفاسي',
    styleAr: 'تلاوة خاشعة للاستعداد للصلاة (البقرة: ٢٣٨)',
    verseAr: '﴿حَافِظُوا عَلَى الصَّلَوَاتِ وَالصَّلَاةِ الْوُسْطَىٰ وَقُومُوا لِلَّهِ قَانِتِينَ﴾',
    urls: [
      '/audio/prayer-alert-mishary.mp3',
      'https://everyayah.com/data/Alafasy_128kbps/002238.mp3',
    ],
  },
  {
    id: 'dosari',
    nameAr: 'الشيخ ياسر الدوسري',
    styleAr: 'نبرة ندية مؤثرة للاستعداد للصلاة (البقرة: ٢٣٨)',
    verseAr: '﴿حَافِظُوا عَلَى الصَّلَوَاتِ وَالصَّلَاةِ الْوُسْطَىٰ وَقُومُوا لِلَّهِ قَانِتِينَ﴾',
    urls: [
      '/audio/prayer-alert-dosari.mp3',
      'https://everyayah.com/data/Yasser_Ad-Dussary_128kbps/002238.mp3',
    ],
  },
  {
    id: 'muaiqly',
    nameAr: 'الشيخ ماهر المعيقلي',
    styleAr: 'تلاوة الحرم المكي الهادئة (البقرة: ٢٣٨)',
    verseAr: '﴿حَافِظُوا عَلَى الصَّلَوَاتِ وَالصَّلَاةِ الْوُسْطَىٰ وَقُومُوا لِلَّهِ قَانِتِينَ﴾',
    urls: [
      '/audio/prayer-alert-muaiqly.mp3',
      'https://everyayah.com/data/MaherAlMuaiqly128kbps/002238.mp3',
    ],
  },
  {
    id: 'minshawi',
    nameAr: 'الشيخ محمد صديق المنشاوي',
    styleAr: 'تلاوة خاشعة مهيبة (البقرة: ٢٣٨)',
    verseAr: '﴿حَافِظُوا عَلَى الصَّلَوَاتِ وَالصَّلَاةِ الْوُسْطَىٰ وَقُومُوا لِلَّهِ قَانِتِينَ﴾',
    urls: [
      '/audio/prayer-alert-minshawi.mp3',
      'https://everyayah.com/data/Minshawy_Murattal_128kbps/002238.mp3',
    ],
  },
  {
    id: 'abdulbasit',
    nameAr: 'الشيخ عبد الباسط عبد الصمد',
    styleAr: 'نبرة ذهبية أصيلة (البقرة: ٢٣٨)',
    verseAr: '﴿حَافِظُوا عَلَى الصَّلَوَاتِ وَالصَّلَاةِ الْوُسْطَىٰ وَقُومُوا لِلَّهِ قَانِتِينَ﴾',
    urls: [
      '/audio/prayer-alert-abdulbasit.mp3',
      'https://everyayah.com/data/Abdul_Basit_Murattal_192kbps/002238.mp3',
    ],
  },
  {
    id: 'qatami',
    nameAr: 'الشيخ ناصر القطامي',
    styleAr: 'صوت شجي هادئ للوضوء والصلاة (البقرة: ٢٣٨)',
    verseAr: '﴿حَافِظُوا عَلَى الصَّلَوَاتِ وَالصَّلَاةِ الْوُسْطَىٰ وَقُومُوا لِلَّهِ قَانِتِينَ﴾',
    urls: [
      '/audio/prayer-alert-qatami.mp3',
      'https://everyayah.com/data/Nasser_Alqatami_128kbps/002238.mp3',
    ],
  },
];

export interface IqamaVoiceProfile {
  id: 'basnawi' | 'hadrawi' | 'majed_abbas' | 'madinah_haram' | 'faisal_labban' | 'makkah_classic';
  nameAr: string;
  styleAr: string;
  urls: string[];
}

export const IQAMA_SHEIKH_VOICES: IqamaVoiceProfile[] = [
  {
    id: 'basnawi',
    nameAr: 'الشيخ أحمد بصنوي (الحرم المكي)',
    styleAr: 'إقامة صلاة الفجر من المسجد الحرام بمكة المكرمة',
    urls: [
      '/audio/iqama-basnawi.mp3',
      'https://archive.org/download/IqamaMakkahFajr3111434SheikhAhmadBasnawi/Iqama%20-%20Makkah%20Fajr%20%5B3-11-1434%5D%20Sheikh%20Ahmad%20Basnawi.mp3',
    ],
  },
  {
    id: 'hadrawi',
    nameAr: 'الشيخ فاروق حضراوي (الحرم المكي)',
    styleAr: 'نداء الإقامة الخاشع من الحرم المكي الشريف',
    urls: [
      '/audio/iqama-hadrawi.mp3',
      'https://archive.org/download/IqamaMakkahIsha1111434SheikhFaroukHadrawi/Iqama%20-%20Makkah%20Isha%20%5B1-11-1434%5D%20Sheikh%20Farouk%20Hadrawi.mp3',
    ],
  },
  {
    id: 'majed_abbas',
    nameAr: 'الشيخ ماجد العباس (الحرم المكي)',
    styleAr: 'إقامة ندية مهيبة من المسجد الحرام',
    urls: [
      '/audio/iqama-majed-abbas.mp3',
      'https://archive.org/download/IqamaMakkahIsha3111434SheikhMajedAbbas/Iqama%20-%20Makkah%20Isha%20%5B3-11-1434%5D%20Sheikh%20Majed%20Abbas.mp3',
    ],
  },
  {
    id: 'madinah_haram',
    nameAr: 'إقامة المسجد النبوي الشريف (المدينة المنورة)',
    styleAr: 'تسجيل خاشع مؤثر من الحرم النبوي الشريف',
    urls: [
      '/audio/iqama-madinah.m4a',
      'https://archive.org/download/1420_20220701/' +
        encodeURIComponent('اجمل صوت في اقامة الصلاة سوف تسمعه ما شاء الله المسجد النبوي عام 1420 هجري.m4a'),
    ],
  },
  {
    id: 'faisal_labban',
    nameAr: 'الشيخ فيصل اللبان',
    styleAr: 'إقامة واضحة بنبرة روحانية هادئة',
    urls: [
      '/audio/iqama-faisal-labban.mp3',
      'https://archive.org/download/1981439i./fl.mp3',
    ],
  },
  {
    id: 'makkah_classic',
    nameAr: 'إقامة الحرمين المأثورة (التسجيل الكلاسيكي)',
    styleAr: 'صيغة الإقامة الكاملة بصوت واضح ومباشر',
    urls: [
      '/audio/iqama-classic.mp3',
      'https://archive.org/download/iqamah_athan/iqamah.mp3',
    ],
  },
];

export type AudioPlayerState = 'idle' | 'loading' | 'playing' | 'paused' | 'error';
export type ActiveAudioType = 'none' | 'adhan' | 'dua' | 'adhkar' | 'pre_adhan_reminder' | 'salawat' | 'iqama' | 'qiyam_verse' | 'asma_allah';

export interface AudioPlayerListener {
  onStateChange?: (state: AudioPlayerState, audioType: ActiveAudioType) => void;
  onProgress?: (currentTime: number, duration: number, percentage: number) => void;
  onAsmaProgress?: (currentTime: number, duration: number, activeNameNumber: number, profile: AsmaAllahVoiceProfile) => void;
  onError?: (errorMessage: string, isFatal: boolean, audioType?: ActiveAudioType) => void;
  onUnlocked?: () => void;
  onAdhanEnded?: (prayerKey?: string) => void;
  onDuaEnded?: () => void;
  onAdhkarEnded?: () => void;
  onAsmaEnded?: () => void;
}

class AdhanPlayerManager {
  private audio: HTMLAudioElement | null = null;
  private audioCtx: AudioContext | null = null;
  private isUnlocked: boolean = false;
  private isMutedState: boolean = false;
  private state: AudioPlayerState = 'idle';
  private activeType: ActiveAudioType = 'none';
  private currentReciter: string = 'makkah';
  private currentPrayerKey: string = 'dhuhr';
  private currentUrlIndex: number = 0;
  private currentReciterUrls: string[] = [];
  private listeners: Set<AudioPlayerListener> = new Set();
  private duration: number = 0;
  private currentTime: number = 0;
  private lastError: string | null = null;
  private autoDuaEnabled: boolean = true;
  private duaReciter: string = 'sharif';
  private salawatRotationIndex: number = 0;
  private salawatTimeoutId: number | null = null;
  private salawatAudio: HTMLAudioElement | null = null;
  private salawatBlobCache: Map<string, string> = new Map();
  private salawatPlayNonce: number = 0;
  private preAdhanRotationIndex: number = 0;
  private preAdhanAudio: HTMLAudioElement | null = null;
  private preAdhanPlayNonce: number = 0;
  private iqamaRotationIndex: number = 0;
  private iqamaAudio: HTMLAudioElement | null = null;
  private iqamaPlayNonce: number = 0;
  private shortDhikrRotationIndex: number = 0;
  private fallbackDhikrText: string | null = null;
  private audioPlayNonce: number = 0;
  private speechPlayNonce: number = 0;
  private synthTimeoutId: number | null = null;
  private synthOscillators: OscillatorNode[] = [];
  private salawatChimeOscillators: OscillatorNode[] = [];
  private lastFailedAttemptKey: string | null = null;
  private urlRetryTimeoutId: number | null = null;
  private skipNextAutoCache: boolean = false;
  private autoDuaTimeoutId: number | null = null;
  private suppressNextAutoDua: boolean = false;
  private qiyamAudio: HTMLAudioElement | null = null;
  private qiyamPlayNonce: number = 0;
  private qiyamUrlSets: string[][] = [];
  private qiyamChunkIndex: number = 0;
  private qiyamFallbackText: string = '';
  private qiyamOnEndedCallback: (() => void) | null = null;
  private asmaAudio: HTMLAudioElement | null = null;
  private asmaPlayNonce: number = 0;
  private asmaRotationIndex: number = 0;
  private currentAsmaProfile: AsmaAllahVoiceProfile = ASMA_ALLAH_VOICES[0];
  private autoplayBlocked: boolean = false;

  constructor() {
    if (typeof window !== 'undefined') {
      this.initAudioElement();
      this.initSalawatAudioElement();
      this.initPreAdhanAudioElement();
      this.initIqamaAudioElement();
      this.initQiyamAudioElement();
      this.initAsmaAudioElement();
      if ('speechSynthesis' in window) {
        window.speechSynthesis.getVoices();
      }
    }
  }

  private initIqamaAudioElement() {
    if (this.iqamaAudio) {
      this.iqamaAudio.pause();
      this.iqamaAudio.src = '';
    }
    this.iqamaAudio = new Audio();
    this.iqamaAudio.preload = 'auto';

    this.iqamaAudio.addEventListener('play', () => {
      if (!this.iqamaAudio?.src || this.iqamaAudio.src.startsWith('data:audio/wav')) return;
      if (this.activeType === 'iqama') {
        this.setState('playing', 'iqama');
      }
    });

    this.iqamaAudio.addEventListener('ended', () => {
      if (!this.iqamaAudio?.src || this.iqamaAudio.src.startsWith('data:audio/wav')) return;
      if (this.activeType === 'iqama' && this.state === 'playing') {
        this.setState('idle', 'none');
      }
    });

    this.iqamaAudio.addEventListener('error', () => {
      if (!this.iqamaAudio?.src || this.iqamaAudio.src.startsWith('data:audio/wav')) return;
      if (this.activeType === 'iqama' && this.state === 'playing') {
        this.setState('idle', 'none');
      }
    });
  }

  private initPreAdhanAudioElement() {
    if (this.preAdhanAudio) {
      this.preAdhanAudio.pause();
      this.preAdhanAudio.src = '';
    }
    this.preAdhanAudio = new Audio();
    this.preAdhanAudio.preload = 'auto';

    this.preAdhanAudio.addEventListener('play', () => {
      if (!this.preAdhanAudio?.src || this.preAdhanAudio.src.startsWith('data:audio/wav')) return;
      if (this.activeType === 'pre_adhan_reminder') {
        this.setState('playing', 'pre_adhan_reminder');
      }
    });

    this.preAdhanAudio.addEventListener('ended', () => {
      if (!this.preAdhanAudio?.src || this.preAdhanAudio.src.startsWith('data:audio/wav')) return;
      if (this.activeType === 'pre_adhan_reminder' && this.state === 'playing') {
        this.setState('idle', 'none');
      }
    });

    this.preAdhanAudio.addEventListener('error', () => {
      if (!this.preAdhanAudio?.src || this.preAdhanAudio.src.startsWith('data:audio/wav')) return;
      if (this.activeType === 'pre_adhan_reminder' && this.state === 'playing') {
        this.setState('idle', 'none');
      }
    });
  }

  private initSalawatAudioElement() {
    if (this.salawatAudio) {
      this.salawatAudio.pause();
      this.salawatAudio.src = '';
    }
    this.salawatAudio = new Audio();
    this.salawatAudio.preload = 'auto';

    this.salawatAudio.addEventListener('play', () => {
      if (!this.salawatAudio?.src || this.salawatAudio.src.startsWith('data:audio/wav')) return;
      if (this.activeType === 'salawat') {
        this.setState('playing', 'salawat');
      }
    });

    this.salawatAudio.addEventListener('ended', () => {
      if (!this.salawatAudio?.src || this.salawatAudio.src.startsWith('data:audio/wav')) return;
      if (this.activeType === 'salawat' && this.state === 'playing') {
        this.setState('idle', 'none');
      }
    });

    this.salawatAudio.addEventListener('error', () => {
      if (!this.salawatAudio?.src || this.salawatAudio.src.startsWith('data:audio/wav')) return;
      if (this.activeType === 'salawat' && this.state === 'playing') {
        this.setState('idle', 'none');
      }
    });
  }

  public setAutoDua(enabled: boolean, reciter: string = 'shaarawy') {
    this.autoDuaEnabled = enabled;
    this.duaReciter = getDuaSource(reciter).id;
  }

  private initAudioElement() {
    if (this.audio) {
      this.audio.pause();
      this.audio.src = '';
    }
    this.audio = new Audio();
    this.audio.preload = 'auto';

    this.audio.addEventListener('timeupdate', () => {
      if (!this.audio) return;
      this.currentTime = this.audio.currentTime;
      this.duration = this.audio.duration || 0;
      const percentage = this.duration > 0 ? (this.currentTime / this.duration) * 100 : 0;
      this.notifyProgress(this.currentTime, this.duration, percentage);
    });

    this.audio.addEventListener('play', () => {
      if (this.audio?.src?.startsWith('data:audio/wav')) return;
      this.setState('playing', this.activeType);
    });

    this.audio.addEventListener('pause', () => {
      if (this.audio?.src?.startsWith('data:audio/wav')) return;
      if (this.state !== 'loading' && this.state !== 'error' && this.state !== 'idle') {
        this.setState('paused', this.activeType);
      }
    });

    this.audio.addEventListener('ended', () => {
      if (this.audio?.src?.startsWith('data:audio/wav')) return;
      const finishedType = this.activeType;
      const finishedPrayerKey = this.currentPrayerKey;
      this.setState('idle', 'none');
      this.notifyProgress(0, 0, 0);

      if (finishedType === 'adhan') {
        const shouldAutoPlayDua = this.autoDuaEnabled && !this.suppressNextAutoDua;
        this.suppressNextAutoDua = false;
        this.listeners.forEach((l) => l.onAdhanEnded?.(finishedPrayerKey));
        // Automatically play Dua After Adhan only if enabled, not suppressed, and no listener already started Dua
        if (shouldAutoPlayDua && this.activeType !== 'dua') {
          if (this.autoDuaTimeoutId !== null) {
            window.clearTimeout(this.autoDuaTimeoutId);
          }
          this.autoDuaTimeoutId = window.setTimeout(() => {
            this.autoDuaTimeoutId = null;
            if (this.activeType === 'none' || this.state === 'idle') {
              void this.playDua(this.duaReciter);
            }
          }, 1000);
        } else if (!shouldAutoPlayDua && this.activeType !== 'dua' && typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('mihrab_adhan_session_finished', {
              detail: { prayerKey: finishedPrayerKey, stage: 'adhan' },
            })
          );
        }
      } else if (finishedType === 'dua') {
        this.listeners.forEach((l) => l.onDuaEnded?.());
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('mihrab_adhan_session_finished', {
              detail: { prayerKey: finishedPrayerKey, stage: 'dua' },
            })
          );
        }
      } else if (finishedType === 'adhkar') {
        this.listeners.forEach((l) => l.onAdhkarEnded?.());
      }
    });

    this.audio.addEventListener('error', (e) => {
      const currentSrc = this.audio?.getAttribute('src') || this.audio?.src || '';
      if (
        !currentSrc ||
        currentSrc.startsWith('data:audio/wav') ||
        this.state === 'idle' ||
        this.activeType === 'none'
      ) {
        return;
      }
      console.warn('Audio playback error on URL:', this.audio?.src, e);
      this.handleUrlFailure('Audio element error', this.audioPlayNonce, this.currentUrlIndex);
    });
  }

  public subscribe(listener: AudioPlayerListener): () => void {
    this.listeners.add(listener);
    if (listener.onStateChange) listener.onStateChange(this.state, this.activeType);
    if (listener.onProgress) {
      const pct = this.duration > 0 ? (this.currentTime / this.duration) * 100 : 0;
      listener.onProgress(this.currentTime, this.duration, pct);
    }
    return () => {
      this.listeners.delete(listener);
    };
  }

  private setState(newState: AudioPlayerState, audioType: ActiveAudioType = this.activeType) {
    this.state = newState;
    this.activeType = audioType;
    if (newState === 'playing') {
      this.lastError = null;
    }
    this.listeners.forEach((l) => l.onStateChange?.(newState, audioType));
  }

  private notifyProgress(currentTime: number, duration: number, percentage: number) {
    this.listeners.forEach((l) => l.onProgress?.(currentTime, duration, percentage));
  }

  private notifyError(
    message: string,
    isFatal: boolean,
    audioType: ActiveAudioType = this.activeType
  ) {
    this.lastError = message;
    this.listeners.forEach((l) => l.onError?.(message, isFatal, audioType));
  }

  // Pre-unlock audio permission for autoplay/adhan/pre-adhan/iqama/salawat without browser blocking
  public async unlockAudio(): Promise<boolean> {
    try {
      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioContextClass) {
        if (!this.audioCtx) {
          this.audioCtx = new AudioContextClass();
        }
        if (this.audioCtx.state === 'suspended') {
          await this.audioCtx.resume();
        }
        const buffer = this.audioCtx.createBuffer(1, 1, 22050);
        const source = this.audioCtx.createBufferSource();
        source.buffer = buffer;
        source.connect(this.audioCtx.destination);
        source.start(0);
      }

      if (!this.audio) this.initAudioElement();
      if (!this.preAdhanAudio) this.initPreAdhanAudioElement();
      if (!this.iqamaAudio) this.initIqamaAudioElement();
      if (!this.salawatAudio) this.initSalawatAudioElement();
      if (!this.qiyamAudio) this.initQiyamAudioElement();
      if (!this.asmaAudio) this.initAsmaAudioElement();

      const silentWav =
        'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';
      const elementsToPrime = [
        this.audio,
        this.preAdhanAudio,
        this.iqamaAudio,
        this.salawatAudio,
        this.qiyamAudio,
        this.asmaAudio,
      ];

      const isElementBusy = (el: HTMLAudioElement): boolean => {
        if (!el.paused && el.src && !el.src.startsWith('data:audio/wav')) {
          return true;
        }
        const activeOrLoading = this.state === 'loading' || this.state === 'playing';
        if (!activeOrLoading) return false;
        if (
          el === this.audio &&
          (this.activeType === 'adhan' || this.activeType === 'dua' || this.activeType === 'adhkar')
        ) {
          return true;
        }
        if (el === this.salawatAudio && this.activeType === 'salawat') return true;
        if (el === this.preAdhanAudio && this.activeType === 'pre_adhan_reminder') return true;
        if (el === this.iqamaAudio && this.activeType === 'iqama') return true;
        if (el === this.qiyamAudio && this.activeType === 'qiyam_verse') return true;
        if (el === this.asmaAudio && this.activeType === 'asma_allah') return true;
        return false;
      };

      for (const el of elementsToPrime) {
        if (!el || isElementBusy(el)) continue;
        try {
          el.src = silentWav;
          el.load();
          const playPromise = el.play();
          if (playPromise !== undefined) {
            await playPromise;
            if (!isElementBusy(el) && el.src.startsWith('data:audio/wav')) {
              el.pause();
              el.currentTime = 0;
            }
          }
        } catch {
          // ignore individual element prime error
        }
      }

      this.isUnlocked = true;
      this.listeners.forEach((l) => l.onUnlocked?.());
      return true;
    } catch (err: unknown) {
      console.warn('Audio unlock warning:', err);
      this.isUnlocked = true;
      this.listeners.forEach((l) => l.onUnlocked?.());
      return true;
    }
  }

  public getIsUnlocked(): boolean {
    return this.isUnlocked;
  }

  public getState(): AudioPlayerState {
    return this.state;
  }

  public getActiveType(): ActiveAudioType {
    return this.activeType;
  }

  public getLastError(): string | null {
    return this.lastError;
  }

  public isAutoplayBlocked(): boolean {
    return this.autoplayBlocked;
  }

  public pauseCurrentAudio(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
    }
    if (this.audio && !this.audio.paused) {
      this.audio.pause();
      this.setState('paused', this.activeType);
    }
  }

  public async resumeCurrentAudio(): Promise<'playing' | 'blocked' | 'error'> {
    if (!this.audio || !this.audio.src || this.audio.src.startsWith('data:audio/wav')) {
      return 'error';
    }
    try {
      this.audio.muted = this.isMutedState;
      this.audio.volume = this.isMutedState ? 0 : 0.92;
      const playPromise = this.audio.play();
      if (playPromise !== undefined) {
        await playPromise;
      }
      this.autoplayBlocked = false;
      this.isUnlocked = true;
      this.setState('playing', this.activeType);
      return 'playing';
    } catch (err: unknown) {
      const errName = err instanceof Error ? err.name : '';
      if (errName === 'NotAllowedError') {
        this.autoplayBlocked = true;
        this.setState('paused', this.activeType);
        return 'blocked';
      }
      return 'error';
    }
  }

  public seekCurrentAudio(ratio: number): void {
    if (!this.audio || !Number.isFinite(this.audio.duration) || this.audio.duration <= 0) return;
    const clamped = Math.max(0, Math.min(1, ratio));
    this.audio.currentTime = clamped * this.audio.duration;
    this.currentTime = this.audio.currentTime;
    this.duration = this.audio.duration;
    this.notifyProgress(this.currentTime, this.duration, clamped * 100);
  }

  private stopAdhanSynth(): void {
    if (this.synthTimeoutId !== null) {
      window.clearTimeout(this.synthTimeoutId);
      this.synthTimeoutId = null;
    }
    if (this.synthOscillators.length > 0) {
      for (const osc of this.synthOscillators) {
        try {
          osc.stop();
        } catch {
          // ignore already stopped oscillator
        }
        try {
          osc.disconnect();
        } catch {
          // ignore disconnect errors
        }
      }
      this.synthOscillators = [];
    }
  }

  private stopSalawatChime(): void {
    if (this.salawatChimeOscillators.length > 0) {
      for (const osc of this.salawatChimeOscillators) {
        try {
          osc.stop();
        } catch {
          // ignore already stopped oscillator
        }
        try {
          osc.disconnect();
        } catch {
          // ignore disconnect errors
        }
      }
      this.salawatChimeOscillators = [];
    }
  }

  private stopOtherStreamsFor(source: ActiveAudioType): void {
    this.stopAdhanSynth();
    this.stopSalawatChime();
    this.speechPlayNonce++;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
      }
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('mihrab_stop_background_media', { detail: { source } })
      );
    }
    if (source !== 'adhan' && source !== 'dua') {
      if (this.autoDuaTimeoutId !== null) {
        window.clearTimeout(this.autoDuaTimeoutId);
        this.autoDuaTimeoutId = null;
      }
    }
    if (source !== 'adhan' && source !== 'dua' && source !== 'adhkar') {
      this.audioPlayNonce++;
      if (this.urlRetryTimeoutId !== null) {
        window.clearTimeout(this.urlRetryTimeoutId);
        this.urlRetryTimeoutId = null;
      }
      if (this.audio && !this.audio.paused) {
        this.audio.pause();
        this.audio.currentTime = 0;
      }
    }
    if (source !== 'salawat') {
      this.salawatPlayNonce++;
      if (this.salawatTimeoutId !== null) {
        window.clearTimeout(this.salawatTimeoutId);
        this.salawatTimeoutId = null;
      }
      if (this.salawatAudio && !this.salawatAudio.paused) {
        this.salawatAudio.pause();
        this.salawatAudio.currentTime = 0;
      }
    }
    if (source !== 'pre_adhan_reminder') {
      this.preAdhanPlayNonce++;
      if (this.preAdhanAudio && !this.preAdhanAudio.paused) {
        this.preAdhanAudio.pause();
        this.preAdhanAudio.currentTime = 0;
      }
    }
    if (source !== 'iqama') {
      this.iqamaPlayNonce++;
      if (this.iqamaAudio && !this.iqamaAudio.paused) {
        this.iqamaAudio.pause();
        this.iqamaAudio.currentTime = 0;
      }
    }
    if (source !== 'qiyam_verse') {
      this.qiyamPlayNonce++;
      this.qiyamOnEndedCallback = null;
      if (this.qiyamAudio && !this.qiyamAudio.paused) {
        this.qiyamAudio.pause();
        this.qiyamAudio.currentTime = 0;
      }
    }
    if (source !== 'asma_allah') {
      this.asmaPlayNonce++;
      if (this.asmaAudio && !this.asmaAudio.paused) {
        this.asmaAudio.pause();
        this.asmaAudio.currentTime = 0;
      }
    }
  }

  // Play real MP3 Adhan with automatic fallback
  public async playAdhan(
    reciterId: string = 'makkah',
    prayerKey: string = 'dhuhr',
    boostVolume: boolean = false,
    options?: { skipAutoCache?: boolean; disableAutoDua?: boolean }
  ): Promise<void> {
    if (this.autoDuaTimeoutId !== null) {
      window.clearTimeout(this.autoDuaTimeoutId);
      this.autoDuaTimeoutId = null;
    }
    this.stopOtherStreamsFor('adhan');
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('mihrab_adhan_started', { detail: { prayerKey } })
      );
    }

    if (this.urlRetryTimeoutId !== null) {
      window.clearTimeout(this.urlRetryTimeoutId);
      this.urlRetryTimeoutId = null;
    }
    const source = getAdhanSource(reciterId, prayerKey);
    this.audioPlayNonce++;
    this.lastFailedAttemptKey = null;
    this.activeType = 'adhan';
    this.currentPrayerKey = prayerKey;
    this.currentReciter = source.id;
    this.currentReciterUrls = [...source.urls];
    this.currentUrlIndex = 0;
    this.lastError = null;
    this.skipNextAutoCache = Boolean(options?.skipAutoCache);
    this.suppressNextAutoDua = Boolean(options?.disableAutoDua);

    if (!this.audio) {
      this.initAudioElement();
    }
    if (this.audio) {
      this.audio.volume = boostVolume ? 1.0 : 0.9;
    }

    await this.tryPlayCurrentUrl();
  }

  // Play Dua After Adhan
  public async playDua(duaId: string = 'shaarawy'): Promise<void> {
    if (this.autoDuaTimeoutId !== null) {
      window.clearTimeout(this.autoDuaTimeoutId);
      this.autoDuaTimeoutId = null;
    }
    this.stopOtherStreamsFor('dua');
    if (this.urlRetryTimeoutId !== null) {
      window.clearTimeout(this.urlRetryTimeoutId);
      this.urlRetryTimeoutId = null;
    }
    const source = getDuaSource(duaId);
    this.audioPlayNonce++;
    this.lastFailedAttemptKey = null;
    this.activeType = 'dua';
    this.currentReciter = source.id;
    this.currentReciterUrls = [...source.urls];
    this.currentUrlIndex = 0;
    this.lastError = null;
    this.skipNextAutoCache = false;
    this.suppressNextAutoDua = false;

    if (!this.audio) {
      this.initAudioElement();
    }
    if (this.audio) {
      this.audio.volume = 0.9;
    }

    await this.tryPlayCurrentUrl();
  }

  // Play Adhkar Morning / Evening Audio Recitation (Strictly separated Sabah vs Masaa streams)
  public async playAdhkar(
    reciterId: string = 'alafasy_adhkar',
    sampleText?: string,
    period: 'morning' | 'evening' | 'general' = 'general'
  ): Promise<'playing' | 'blocked' | 'fallback'> {
    if (this.urlRetryTimeoutId !== null) {
      window.clearTimeout(this.urlRetryTimeoutId);
      this.urlRetryTimeoutId = null;
    }
    this.stopOtherStreamsFor('adhkar');
    const resolvedPeriod: AdhkarPeriod = period === 'evening' ? 'evening' : 'morning';
    const validId = resolveValidAdhkarReciterForPeriod(reciterId, resolvedPeriod, true);
    const source = ADHKAR_SOURCES[validId] || ADHKAR_SOURCES.alafasy_adhkar;
    this.audioPlayNonce++;
    this.lastFailedAttemptKey = null;
    this.skipNextAutoCache = false;
    this.autoplayBlocked = false;
    this.activeType = 'adhkar';
    this.currentReciter = source.id;
    this.fallbackDhikrText = sampleText || null;
    this.lastError = null;

    const periodUrls =
      period === 'morning'
        ? source.morningUrls
        : period === 'evening'
          ? source.eveningUrls
          : [...source.morningUrls, ...source.eveningUrls];

    if (source.id === 'speech_synth' || periodUrls.length === 0) {
      const adhkarText =
        period === 'evening'
          ? sampleText ||
            'أذكار المساء: أمسينا وأمسى الملك لله، والحمد لله، لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير. اللهم إني أسألك خير ما في هذه الليلة وخير ما بعدها'
          : sampleText ||
            'أذكار الصباح: أصبحنا وأصبح الملك لله، والحمد لله، لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير. اللهم إني أسألك خير ما في هذا اليوم وخير ما بعده';
      this.speakTextWithSpeechSynthesis(adhkarText, 'adhkar');
      return 'fallback';
    }

    this.currentReciterUrls = [...periodUrls];
    this.currentUrlIndex = 0;

    if (!this.audio) {
      this.initAudioElement();
    }
    if (this.audio) {
      this.audio.muted = this.isMutedState;
      this.audio.volume = this.isMutedState ? 0 : 0.92;
    }

    return this.tryPlayCurrentUrl();
  }

  // Play Individual Short Dhikr MP3 by Real Sheikh (with multi-sheikh/mirror fallback)
  public async playShortDhikrClip(
    dhikrId: string,
    preferredSheikhId: ShortAdhkarSheikhId = 'rotate',
    fallbackText?: string
  ): Promise<{ sheikhNameAr: string }> {
    if (this.urlRetryTimeoutId !== null) {
      window.clearTimeout(this.urlRetryTimeoutId);
      this.urlRetryTimeoutId = null;
    }
    this.stopOtherStreamsFor('adhkar');
    const rotationIdx = this.shortDhikrRotationIndex++;
    const primaryChoice = resolveShortDhikrClip(dhikrId, preferredSheikhId, rotationIdx);
    const allChoices = SHORT_DHIKR_AUDIO_MAP[dhikrId] || [];

    this.audioPlayNonce++;
    this.lastFailedAttemptKey = null;
    this.skipNextAutoCache = false;
    this.activeType = 'adhkar';
    this.fallbackDhikrText = fallbackText || null;
    this.lastError = null;

    if (!primaryChoice && allChoices.length === 0) {
      if (fallbackText) {
        this.speakTextWithSpeechSynthesis(fallbackText, 'adhkar');
      }
      return { sheikhNameAr: 'النطق العربي الفصيح' };
    }

    const orderedUrls: string[] = [];
    if (primaryChoice) {
      orderedUrls.push(...primaryChoice.urls);
    }
    for (const choice of allChoices) {
      if (choice !== primaryChoice) {
        for (const u of choice.urls) {
          if (!orderedUrls.includes(u)) orderedUrls.push(u);
        }
      }
    }

    this.currentReciter = primaryChoice?.sheikhNameAr || 'الشيخ حمد الدريهم';
    this.currentReciterUrls = orderedUrls;
    this.currentUrlIndex = 0;

    if (!this.audio) {
      this.initAudioElement();
    }
    if (this.audio) {
      this.audio.volume = 0.95;
    }

    void this.tryPlayCurrentUrl();
    return {
      sheikhNameAr: primaryChoice?.sheikhNameAr || 'الشيخ حمد الدريهم',
    };
  }

  // Speak arbitrary text with Speech Synthesis
  public speakTextWithSpeechSynthesis(text: string, category: ActiveAudioType = 'adhkar'): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.notifyError('تقنية النطق الصوتي غير متوفرة في المتصفح', true);
      return;
    }

    const speechNonce = ++this.speechPlayNonce;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'ar-SA';
      utterance.rate = 0.85;
      utterance.pitch = 1.0;
      utterance.volume = this.isMutedState ? 0 : 1.0;

      const voices = window.speechSynthesis.getVoices();
      const arabicVoice = voices.find((v) => v.lang.startsWith('ar') || v.name.toLowerCase().includes('arabic'));
      if (arabicVoice) {
        utterance.voice = arabicVoice;
      }

      this.setState('playing', category);

      utterance.onend = () => {
        if (speechNonce !== this.speechPlayNonce) return;
        this.setState('idle', 'none');
      };

      utterance.onerror = (e) => {
        if (speechNonce !== this.speechPlayNonce) return;
        console.warn('Speech synthesis error:', e);
        this.setState('idle', 'none');
      };

      window.speechSynthesis.speak(utterance);
    } catch (err) {
      if (speechNonce !== this.speechPlayNonce) return;
      console.warn('Speech synthesis exception:', err);
      this.setState('idle', 'none');
    }
  }

  // Soft 2-note spiritual chime tailored per Sheikh voice before Salawat
  private playSalawatChime(notes: [number, number]): void {
    try {
      this.stopSalawatChime();
      if (this.isMutedState) return;
      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!this.audioCtx && AudioContextClass) {
        this.audioCtx = new AudioContextClass();
      }
      if (!this.audioCtx) return;
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume();
      }

      const ctx = this.audioCtx;
      const now = ctx.currentTime;
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.22);

        gain.gain.setValueAtTime(0.001, now + idx * 0.22);
        gain.gain.linearRampToValueAtTime(0.11, now + idx * 0.22 + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.22 + 0.65);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + idx * 0.22);
        osc.stop(now + idx * 0.22 + 0.65);
        this.salawatChimeOscillators.push(osc);
      });
    } catch {
      // Ignore Web Audio failures gracefully
    }
  }

  // Pick a distinct Salawat voice profile (supporting 'rotate' across multiple Sheikhs)
  public selectSalawatVoice(voiceModeOrId: string = 'rotate'): SalawatVoiceProfile {
    const normalized = normalizeSalawatVoiceMode(voiceModeOrId);
    if (normalized === 'rotate') {
      const profile = SALAWAT_SHEIKH_VOICES[this.salawatRotationIndex % SALAWAT_SHEIKH_VOICES.length];
      this.salawatRotationIndex = (this.salawatRotationIndex + 1) % SALAWAT_SHEIKH_VOICES.length;
      return profile;
    }
    return (
      SALAWAT_SHEIKH_VOICES.find((v) => v.id === normalized) || SALAWAT_SHEIKH_VOICES[0]
    );
  }

  // Speak Salawat upon the Prophet (ﷺ) via real Sheikh MP3 recordings with mirror fallback
  public playSalawat(
    voiceModeOrId: string = 'rotate',
    options?: { isAutoTrigger?: boolean }
  ): SalawatVoiceProfile | null {
    const isAuto = options?.isAutoTrigger ?? false;

    const hasActiveSalawatElement = Boolean(
      this.salawatAudio &&
        !this.salawatAudio.paused &&
        this.salawatAudio.src &&
        !this.salawatAudio.src.startsWith('data:audio/wav')
    );
    const hasActiveAuxElement = Boolean(
      (this.asmaAudio && !this.asmaAudio.paused && this.asmaAudio.src && !this.asmaAudio.src.startsWith('data:audio/wav')) ||
        (this.qiyamAudio && !this.qiyamAudio.paused && this.qiyamAudio.src && !this.qiyamAudio.src.startsWith('data:audio/wav')) ||
        (this.preAdhanAudio && !this.preAdhanAudio.paused && this.preAdhanAudio.src && !this.preAdhanAudio.src.startsWith('data:audio/wav')) ||
        (this.iqamaAudio && !this.iqamaAudio.paused && this.iqamaAudio.src && !this.iqamaAudio.src.startsWith('data:audio/wav'))
    );

    // Never interrupt an active Adhan, Dua, Adhkar, Asma, Qiyam, Iqama, Pre-Adhan, or ongoing Salawat on auto-trigger
    if (
      isAuto &&
      (hasActiveSalawatElement ||
        hasActiveAuxElement ||
        ((this.state === 'playing' || this.state === 'loading') &&
          (this.activeType === 'adhan' ||
            this.activeType === 'dua' ||
            this.activeType === 'adhkar' ||
            this.activeType === 'salawat' ||
            this.activeType === 'iqama' ||
            this.activeType === 'pre_adhan_reminder' ||
            this.activeType === 'qiyam_verse' ||
            this.activeType === 'asma_allah')))
    ) {
      return null;
    }
    if (isAuto && this.isMutedState) {
      return null;
    }

    this.stopOtherStreamsFor('salawat');
    const profile = this.selectSalawatVoice(voiceModeOrId);
    const nonce = ++this.salawatPlayNonce;

    if (this.salawatTimeoutId !== null) {
      window.clearTimeout(this.salawatTimeoutId);
      this.salawatTimeoutId = null;
    }

    if (!this.salawatAudio) {
      this.initSalawatAudioElement();
    } else {
      // Immediately halt any previously playing Salawat Sheikh before async URL resolution
      this.salawatAudio.pause();
      this.salawatAudio.currentTime = 0;
    }

    this.activeType = 'salawat';
    this.setState('loading', 'salawat');

    void this.loadAndPlaySalawatAudio(profile, nonce, isAuto);
    return profile;
  }

  private async loadAndPlaySalawatAudio(
    profile: SalawatVoiceProfile,
    nonce: number,
    isAuto: boolean
  ): Promise<void> {
    if (!this.salawatAudio || nonce !== this.salawatPlayNonce) return;

    this.activeType = 'salawat';
    this.setState('loading', 'salawat');

    for (const url of profile.urls) {
      if (nonce !== this.salawatPlayNonce || !this.salawatAudio) return;
      try {
        const resolvedUrl = await resolvePlayableAudioUrl(url);
        if (nonce !== this.salawatPlayNonce || !this.salawatAudio) return;
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
        this.salawatAudio.pause();
        this.salawatAudio.currentTime = 0;
        this.salawatAudio.src = resolvedUrl;
        this.salawatAudio.muted = this.isMutedState;
        this.salawatAudio.volume = this.isMutedState ? 0 : 1.0;
        await this.salawatAudio.play();
        if (nonce !== this.salawatPlayNonce) {
          this.salawatAudio.pause();
          this.salawatAudio.currentTime = 0;
          return;
        }
        this.setState('playing', 'salawat');
        this.isUnlocked = true;
        return;
      } catch (err) {
        if (nonce !== this.salawatPlayNonce) return;
        const errName = err instanceof Error ? err.name : '';
        if (errName === 'NotAllowedError' && isAuto) {
          this.setState('idle', 'none');
          return;
        }
        console.warn(`Failed playing Salawat MP3 [${url}]:`, err);
      }
    }

    if (nonce !== this.salawatPlayNonce) return;
    this.speakSalawatWithWebSpeech(profile, isAuto, nonce);
  }

  private speakSalawatWithWebSpeech(
    profile: SalawatVoiceProfile,
    isAuto: boolean,
    salawatNonce: number = this.salawatPlayNonce
  ): void {
    if (salawatNonce !== this.salawatPlayNonce) return;
    this.playSalawatChime(profile.chimeNotes);

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      if (!isAuto) {
        this.notifyError('تقنية النطق الصوتي غير متوفرة في المتصفح', true);
      }
      if (salawatNonce === this.salawatPlayNonce) {
        this.setState('idle', 'none');
      }
      return;
    }

    const speechNonce = ++this.speechPlayNonce;
    try {
      const voices = window.speechSynthesis.getVoices();
      const arabicVoices = voices.filter(
        (v) => v.lang.toLowerCase().startsWith('ar') || v.name.toLowerCase().includes('arabic')
      );

      if (arabicVoices.length === 0) {
        if (!isAuto) {
          this.notifyError(
            'لم يتم العثور على صوت عربي في المتصفح أو خدمة الصوت السحابية غير مفعلة حالياً.',
            false
          );
        }
        if (salawatNonce === this.salawatPlayNonce) {
          this.setState('idle', 'none');
        }
        return;
      }

      if (salawatNonce !== this.salawatPlayNonce || speechNonce !== this.speechPlayNonce) return;
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(profile.formulaAr);
      utterance.lang = 'ar-SA';
      utterance.rate = profile.rate;
      utterance.pitch = profile.pitch;
      utterance.volume = this.isMutedState ? 0 : 1.0;

      const keywordMatch = arabicVoices.find((v) =>
        profile.preferredLocaleKeywords.some(
          (kw) => v.lang.toLowerCase().includes(kw) || v.name.toLowerCase().includes(kw)
        )
      );
      const indexedVoice = arabicVoices[profile.voiceIndexHint % arabicVoices.length];
      utterance.voice = arabicVoices.length > 1 ? indexedVoice : keywordMatch || arabicVoices[0];

      this.setState('playing', 'salawat');

      utterance.onend = () => {
        if (speechNonce !== this.speechPlayNonce || salawatNonce !== this.salawatPlayNonce) return;
        if (this.activeType === 'salawat') {
          this.setState('idle', 'none');
        }
      };

      utterance.onerror = () => {
        if (speechNonce !== this.speechPlayNonce || salawatNonce !== this.salawatPlayNonce) return;
        if (this.activeType === 'salawat') {
          this.setState('idle', 'none');
        }
      };

      window.speechSynthesis.speak(utterance);
    } catch (err) {
      if (speechNonce !== this.speechPlayNonce || salawatNonce !== this.salawatPlayNonce) return;
      console.warn('Salawat speech fallback error:', err);
      this.setState('idle', 'none');
    }
  }

  public selectPreAdhanVoice(voiceModeOrId: string = 'rotate'): PreAdhanVoiceProfile {
    if (voiceModeOrId === 'rotate') {
      let currentIdx = this.preAdhanRotationIndex;
      if (typeof window !== 'undefined') {
        try {
          const savedIdx = Number(localStorage.getItem('mihrab_pre_adhan_rotate_idx'));
          if (Number.isInteger(savedIdx) && savedIdx >= 0) {
            currentIdx = savedIdx;
          }
        } catch {
          // Ignore storage read errors
        }
      }
      const profile =
        PRE_ADHAN_SHEIKH_VOICES[currentIdx % PRE_ADHAN_SHEIKH_VOICES.length];
      const nextIdx = (currentIdx + 1) % PRE_ADHAN_SHEIKH_VOICES.length;
      this.preAdhanRotationIndex = nextIdx;
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('mihrab_pre_adhan_rotate_idx', String(nextIdx));
        } catch {
          // Ignore storage write errors
        }
      }
      return profile;
    }
    return (
      PRE_ADHAN_SHEIKH_VOICES.find((v) => v.id === voiceModeOrId) ||
      PRE_ADHAN_SHEIKH_VOICES[0]
    );
  }

  // Play real Sheikh recitation for pre-adhan prayer preparation alert with gentle chime fallback
  public playPreAdhanReminderSound(
    voiceModeOrId: string = 'rotate',
    options?: { isAutoTrigger?: boolean }
  ): PreAdhanVoiceProfile | null {
    const isAuto = options?.isAutoTrigger ?? false;

    if (
      isAuto &&
      (this.state === 'playing' || this.state === 'loading') &&
      (this.activeType === 'adhan' || this.activeType === 'dua' || this.activeType === 'iqama')
    ) {
      return null;
    }
    if (isAuto && this.isMutedState) {
      return null;
    }

    const profile = this.selectPreAdhanVoice(voiceModeOrId);
    const nonce = ++this.preAdhanPlayNonce;

    if (!this.preAdhanAudio) {
      this.initPreAdhanAudioElement();
    }

    void this.loadAndPlayPreAdhanAudio(profile, nonce);
    return profile;
  }

  private async loadAndPlayPreAdhanAudio(
    profile: PreAdhanVoiceProfile,
    nonce: number
  ): Promise<void> {
    if (!this.preAdhanAudio) return;

    // Pause any overlapping lower-priority audio cleanly before playing prayer preparation alert
    this.stopOtherStreamsFor('pre_adhan_reminder');

    this.activeType = 'pre_adhan_reminder';
    this.setState('loading', 'pre_adhan_reminder');

    for (const url of profile.urls) {
      if (nonce !== this.preAdhanPlayNonce || !this.preAdhanAudio) return;
      try {
        const resolvedUrl = await resolvePlayableAudioUrl(url);
        if (nonce !== this.preAdhanPlayNonce || !this.preAdhanAudio) return;
        this.preAdhanAudio.pause();
        this.preAdhanAudio.currentTime = 0;
        this.preAdhanAudio.src = resolvedUrl;
        this.preAdhanAudio.muted = this.isMutedState;
        this.preAdhanAudio.volume = this.isMutedState ? 0 : 1.0;
        await this.preAdhanAudio.play();
        if (nonce === this.preAdhanPlayNonce) {
          this.setState('playing', 'pre_adhan_reminder');
          this.isUnlocked = true;
        }
        return;
      } catch (err) {
        console.warn(`Failed playing pre-Adhan Sheikh MP3 [${url}]:`, err);
      }
    }

    if (nonce !== this.preAdhanPlayNonce) return;
    this.playPreAdhanChimeFallback();
  }

  public selectIqamaVoice(voiceModeOrId: string = 'rotate'): IqamaVoiceProfile {
    if (voiceModeOrId === 'rotate') {
      const profile =
        IQAMA_SHEIKH_VOICES[this.iqamaRotationIndex % IQAMA_SHEIKH_VOICES.length];
      this.iqamaRotationIndex =
        (this.iqamaRotationIndex + 1) % IQAMA_SHEIKH_VOICES.length;
      return profile;
    }
    return (
      IQAMA_SHEIKH_VOICES.find((v) => v.id === voiceModeOrId) ||
      IQAMA_SHEIKH_VOICES[0]
    );
  }

  // Play real Sheikh Iqama audio recording with mirror & speech fallbacks
  public playIqamaSound(
    voiceModeOrId: string = 'rotate',
    options?: { isAutoTrigger?: boolean }
  ): IqamaVoiceProfile | null {
    const isAuto = options?.isAutoTrigger ?? false;

    if (
      isAuto &&
      (this.state === 'playing' || this.state === 'loading') &&
      (this.activeType === 'adhan' || this.activeType === 'dua')
    ) {
      return null;
    }
    if (isAuto && this.isMutedState) {
      return null;
    }

    const profile = this.selectIqamaVoice(voiceModeOrId);
    const nonce = ++this.iqamaPlayNonce;

    if (!this.iqamaAudio) {
      this.initIqamaAudioElement();
    }

    void this.loadAndPlayIqamaAudio(profile, nonce, isAuto);
    return profile;
  }

  private async loadAndPlayIqamaAudio(
    profile: IqamaVoiceProfile,
    nonce: number,
    isAuto: boolean
  ): Promise<void> {
    if (!this.iqamaAudio) return;

    this.stopOtherStreamsFor('iqama');

    this.activeType = 'iqama';
    this.setState('loading', 'iqama');

    for (const url of profile.urls) {
      if (nonce !== this.iqamaPlayNonce || !this.iqamaAudio) return;
      try {
        const resolvedUrl = await resolvePlayableAudioUrl(url);
        if (nonce !== this.iqamaPlayNonce || !this.iqamaAudio) return;
        this.iqamaAudio.pause();
        this.iqamaAudio.currentTime = 0;
        this.iqamaAudio.src = resolvedUrl;
        this.iqamaAudio.muted = this.isMutedState;
        this.iqamaAudio.volume = this.isMutedState ? 0 : 1.0;
        await this.iqamaAudio.play();
        if (nonce === this.iqamaPlayNonce) {
          this.setState('playing', 'iqama');
          this.isUnlocked = true;
        }
        return;
      } catch (err) {
        console.warn(`Failed playing Iqama Sheikh recording [${url}]:`, err);
      }
    }

    if (nonce !== this.iqamaPlayNonce) return;
    if (!isAuto) {
      this.notifyError(
        `تعذّر تشغيل ملف الإقامة لـ (${profile.nameAr}). تم تفعيل النطق الصوتي العربي الفصيح كبديل فوري.`,
        false
      );
    }
    this.speakTextWithSpeechSynthesis(
      'اللَّهُ أَكْبَرُ اللَّهُ أَكْبَرُ، أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ، أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ، حَيَّ عَلَى الصَّلَاةِ، حَيَّ عَلَى الْفَلَاحِ، قَدْ قَامَتِ الصَّلَاةُ قَدْ قَامَتِ الصَّلَاةُ، اللَّهُ أَكْبَرُ اللَّهُ أَكْبَرُ، لَا إِلَهَ إِلَّا اللَّهُ',
      'iqama'
    );
  }

  private playPreAdhanChimeFallback(): void {
    try {
      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!this.audioCtx && AudioContextClass) {
        this.audioCtx = new AudioContextClass();
      }
      if (!this.audioCtx) {
        this.setState('idle', 'none');
        return;
      }
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume();
      }

      const ctx = this.audioCtx;
      const now = ctx.currentTime;

      const bellFrequencies = [349.23, 440.0, 523.25];
      bellFrequencies.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.4);

        gain.gain.setValueAtTime(0.001, now + idx * 0.4);
        gain.gain.linearRampToValueAtTime(0.2, now + idx * 0.4 + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.4 + 1.2);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + idx * 0.4);
        osc.stop(now + idx * 0.4 + 1.2);
      });
      this.setState('idle', 'none');
    } catch (e) {
      console.warn('Pre-adhan reminder audio error:', e);
      this.setState('idle', 'none');
    }
  }

  public playPeriodicChime(volumeMultiplier = 0.5): void {
    try {
      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!this.audioCtx && AudioContextClass) {
        this.audioCtx = new AudioContextClass();
      }
      if (!this.audioCtx) return;
      if (this.audioCtx.state === 'suspended') {
        void this.audioCtx.resume().catch(() => {});
      }

      const ctx = this.audioCtx;
      const now = ctx.currentTime;
      const safeVol = Math.max(0.05, Math.min(0.35, volumeMultiplier * 0.22));
      const notes = [523.25, 659.25];

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const startAt = now + idx * 0.16;

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startAt);

        gain.gain.setValueAtTime(0.001, startAt);
        gain.gain.linearRampToValueAtTime(safeVol, startAt + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.65);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(startAt);
        osc.stop(startAt + 0.68);
      });
    } catch {
      // ignore audio autoplay restriction
    }
  }

  private async tryPlayCurrentUrl(): Promise<'playing' | 'blocked' | 'fallback'> {
    const nonce = this.audioPlayNonce;
    const urlIndex = this.currentUrlIndex;
    if (!this.audio || urlIndex >= this.currentReciterUrls.length) {
      this.fallbackToSynthesizer();
      return 'fallback';
    }

    const rawUrl = this.currentReciterUrls[urlIndex];
    this.setState('loading', this.activeType);

    try {
      const targetUrl = await resolvePlayableAudioUrl(rawUrl, {
        skipAutoCache: this.skipNextAutoCache,
      });
      if (!this.audio || nonce !== this.audioPlayNonce) return 'fallback';
      this.audio.pause();
      this.audio.src = targetUrl;
      this.audio.load();

      const playPromise = this.audio.play();
      if (playPromise !== undefined) {
        await playPromise;
        if (nonce !== this.audioPlayNonce) return 'fallback';
        this.autoplayBlocked = false;
        this.lastError = null;
        this.setState('playing', this.activeType);
        this.isUnlocked = true;
      }
      return 'playing';
    } catch (err: unknown) {
      if (nonce !== this.audioPlayNonce) return 'fallback';
      const errName = err instanceof Error ? err.name : '';
      if (errName === 'AbortError') {
        return 'fallback';
      }
      if (errName === 'NotAllowedError') {
        this.autoplayBlocked = true;
        this.setState('paused', this.activeType);
        return 'blocked';
      }
      const errorMsg = err instanceof Error ? err.message : String(err);
      console.warn(`Failed loading audio url [${rawUrl}]:`, errorMsg);
      this.handleUrlFailure(errorMsg, nonce, urlIndex);
      return 'fallback';
    }
  }

  private handleUrlFailure(
    reason?: string,
    expectedNonce?: number,
    expectedUrlIndex?: number
  ) {
    if (expectedNonce !== undefined && expectedNonce !== this.audioPlayNonce) {
      return;
    }
    if (expectedUrlIndex !== undefined && expectedUrlIndex !== this.currentUrlIndex) {
      return;
    }
    const attemptKey = `${this.audioPlayNonce}:${this.currentUrlIndex}`;
    if (this.lastFailedAttemptKey === attemptKey) {
      return;
    }
    this.lastFailedAttemptKey = attemptKey;

    if (this.urlRetryTimeoutId !== null) {
      window.clearTimeout(this.urlRetryTimeoutId);
      this.urlRetryTimeoutId = null;
    }

    this.currentUrlIndex++;
    if (this.currentUrlIndex < this.currentReciterUrls.length) {
      const retryNonce = this.audioPlayNonce;
      console.warn(
        `Switching silently to backup audio mirror [${this.currentReciterUrls[this.currentUrlIndex]}] after:`,
        reason || 'load failure'
      );
      this.urlRetryTimeoutId = window.setTimeout(() => {
        this.urlRetryTimeoutId = null;
        if (retryNonce === this.audioPlayNonce) {
          void this.tryPlayCurrentUrl();
        }
      }, 120);
    } else {
      const audioLabel = this.getActiveAudioLabel();
      const currentType = this.activeType;

      if (currentType === 'dua') {
        this.notifyError(
          `تعذّر تحميل ملف MP3 لدعاء الأذان. تم تفعيل النطق الصوتي العربي المباشر كبديل موثوق.`,
          false,
          currentType
        );
        this.speakDuaWithSpeechSynthesis();
      } else if (currentType === 'adhkar') {
        this.notifyError(
          `تعذّر تحميل الملف الصوتي لـ (${audioLabel}). تم تفعيل النطق الصوتي العربي المباشر كبديل موثوق.`,
          false,
          currentType
        );
        this.speakTextWithSpeechSynthesis(
          this.fallbackDhikrText ||
            'أَسْتَغْفِرُ اللهَ، أَسْتَغْفِرُ اللهَ، أَسْتَغْفِرُ اللهَ، اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ تَبَارَكْتَ يَا ذَا الجَلَالِ وَالإِكْرَامِ',
          'adhkar'
        );
      } else {
        this.notifyError(
          `تعذّر الاتصال بخوادم MP3 لـ (${audioLabel}). تم تشغيل الصوت النغمي المدمج كبديل فوري.`,
          true,
          currentType
        );
        this.fallbackToSynthesizer();
      }
    }
  }

  private getActiveAudioLabel(): string {
    if (this.activeType === 'dua') return getDuaSource(this.currentReciter).nameAr;
    if (this.activeType === 'adhkar') return 'أذكار الصباح والمساء';
    return (
      FAJR_ADHAN_SOURCES[this.currentReciter]?.nameAr ||
      ADHAN_SOURCES[this.currentReciter]?.nameAr ||
      'الأذان'
    );
  }

  // Web Speech API fallback for Arabic Dua
  public speakDuaWithSpeechSynthesis(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.notifyError('تقنية النطق الصوتي غير متوفرة في المتصفح', true);
      this.listeners.forEach((l) => l.onDuaEnded?.());
      return;
    }

    const speechNonce = ++this.speechPlayNonce;
    try {
      window.speechSynthesis.cancel();
      const duaText =
        'اللَّهُمَّ رَبَّ هَذِهِ الدَّعْوَةِ التَّامَّةِ، وَالصَّلَاةِ الْقَائِمَةِ، آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ، وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ';
      const utterance = new SpeechSynthesisUtterance(duaText);
      utterance.lang = 'ar-SA';
      utterance.rate = 0.85; // calm, spiritual pace
      utterance.pitch = 0.95;
      utterance.volume = this.isMutedState ? 0 : 1.0;

      const voices = window.speechSynthesis.getVoices();
      const arabicVoice = voices.find((v) => v.lang.startsWith('ar') || v.name.toLowerCase().includes('arabic'));
      if (arabicVoice) {
        utterance.voice = arabicVoice;
      }

      this.setState('playing', 'dua');

      utterance.onend = () => {
        if (speechNonce !== this.speechPlayNonce) return;
        this.setState('idle', 'none');
        this.listeners.forEach((l) => l.onDuaEnded?.());
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('mihrab_adhan_session_finished', {
              detail: { prayerKey: this.currentPrayerKey, stage: 'dua' },
            })
          );
        }
      };

      utterance.onerror = (e) => {
        if (speechNonce !== this.speechPlayNonce) return;
        console.warn('Speech synthesis error:', e);
        this.setState('idle', 'none');
        this.listeners.forEach((l) => l.onDuaEnded?.());
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('mihrab_adhan_session_finished', {
              detail: { prayerKey: this.currentPrayerKey, stage: 'dua' },
            })
          );
        }
      };

      window.speechSynthesis.speak(utterance);
    } catch (err) {
      if (speechNonce !== this.speechPlayNonce) return;
      console.warn('Speech synthesis exception:', err);
      this.setState('idle', 'none');
      this.listeners.forEach((l) => l.onDuaEnded?.());
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('mihrab_adhan_session_finished', {
            detail: { prayerKey: this.currentPrayerKey, stage: 'dua' },
          })
        );
      }
    }
  }

  // Skip directly from Adhan to Dua
  public skipToDua(duaId: string = 'shaarawy'): void {
    this.stopAdhanSynth();
    if (this.audio) {
      this.audio.pause();
      this.audio.currentTime = 0;
    }
    this.playDua(duaId);
  }

  // Toggle Mute / Unmute
  public toggleMute(): boolean {
    this.isMutedState = !this.isMutedState;
    if (this.audio) {
      this.audio.muted = this.isMutedState;
    }
    if (this.salawatAudio) {
      this.salawatAudio.muted = this.isMutedState;
    }
    if (this.preAdhanAudio) {
      this.preAdhanAudio.muted = this.isMutedState;
    }
    if (this.iqamaAudio) {
      this.iqamaAudio.muted = this.isMutedState;
    }
    if (this.qiyamAudio) {
      this.qiyamAudio.muted = this.isMutedState;
    }
    if (this.asmaAudio) {
      this.asmaAudio.muted = this.isMutedState;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window && this.isMutedState) {
      this.speechPlayNonce++;
      window.speechSynthesis.cancel();
    }
    return this.isMutedState;
  }

  public isMuted(): boolean {
    return this.isMutedState;
  }

  private fallbackToSynthesizer() {
    try {
      this.stopAdhanSynth();
      const synthNonce = this.audioPlayNonce;
      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!this.audioCtx && AudioContextClass) {
        this.audioCtx = new AudioContextClass();
      }
      if (this.audioCtx && this.audioCtx.state === 'suspended') {
        this.audioCtx.resume();
      }
      if (!this.audioCtx) {
        this.setState('error', 'none');
        return;
      }

      this.setState('playing', this.activeType);
      const ctx = this.audioCtx;
      const now = ctx.currentTime;
      const notes = [293.66, 329.63, 369.99, 392.0, 440.0, 493.88, 554.37, 587.33];
      const sequence = [
        { note: 4, duration: 1.2 },
        { note: 4, duration: 0.6 },
        { note: 3, duration: 0.6 },
        { note: 2, duration: 1.5 },
        { note: 0, duration: 2.2 },
        { note: 2, duration: 0.8 },
        { note: 4, duration: 0.8 },
        { note: 5, duration: 1.2 },
        { note: 4, duration: 2.0 },
        { note: 3, duration: 0.8 },
        { note: 2, duration: 0.8 },
        { note: 1, duration: 0.8 },
        { note: 0, duration: 3.0 },
      ];

      let t = now;
      sequence.forEach((item) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(notes[item.note], t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.3, t + 0.15);
        gain.gain.exponentialRampToValueAtTime(0.001, t + item.duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + item.duration);
        this.synthOscillators.push(osc);
        t += item.duration + 0.1;
      });

      const totalDuration = (t - now) * 1000;
      this.synthTimeoutId = window.setTimeout(() => {
        this.synthTimeoutId = null;
        this.synthOscillators = [];
        if (synthNonce !== this.audioPlayNonce) return;
        const finishedType = this.activeType;
        const finishedPrayerKey = this.currentPrayerKey;
        this.setState('idle', 'none');
        if (finishedType === 'adhan') {
          const shouldAutoPlayDua = this.autoDuaEnabled && !this.suppressNextAutoDua;
          this.suppressNextAutoDua = false;
          this.listeners.forEach((l) => l.onAdhanEnded?.(finishedPrayerKey));
          if (shouldAutoPlayDua && this.activeType !== 'dua') {
            if (this.autoDuaTimeoutId !== null) {
              window.clearTimeout(this.autoDuaTimeoutId);
            }
            this.autoDuaTimeoutId = window.setTimeout(() => {
              this.autoDuaTimeoutId = null;
              if (this.activeType === 'none' || this.state === 'idle') {
                void this.playDua(this.duaReciter);
              }
            }, 1000);
          } else if (!shouldAutoPlayDua && this.activeType !== 'dua' && typeof window !== 'undefined') {
            window.dispatchEvent(
              new CustomEvent('mihrab_adhan_session_finished', {
                detail: { prayerKey: finishedPrayerKey, stage: 'adhan' },
              })
            );
          }
        }
      }, totalDuration);
    } catch (e) {
      console.error('Synthesizer failed:', e);
      this.setState('error', 'none');
    }
  }

  private initQiyamAudioElement() {
    if (this.qiyamAudio) {
      this.qiyamAudio.pause();
      this.qiyamAudio.src = '';
    }
    this.qiyamAudio = new Audio();
    this.qiyamAudio.preload = 'auto';

    this.qiyamAudio.addEventListener('play', () => {
      if (this.activeType === 'qiyam_verse' && this.qiyamAudio?.src && !this.qiyamAudio.src.startsWith('data:audio/wav')) {
        this.setState('playing', 'qiyam_verse');
      }
    });

    this.qiyamAudio.addEventListener('ended', () => {
      if (this.activeType !== 'qiyam_verse') return;
      if (this.qiyamAudio?.src?.startsWith('data:audio/wav')) return;
      if (this.qiyamChunkIndex + 1 < this.qiyamUrlSets.length) {
        this.qiyamChunkIndex++;
        void this.playNextQiyamChunk(this.qiyamPlayNonce);
      } else {
        this.setState('idle', 'none');
        this.qiyamOnEndedCallback?.();
      }
    });

    this.qiyamAudio.addEventListener('error', () => {
      if (this.qiyamAudio?.src?.startsWith('data:audio/wav')) return;
      if (this.activeType === 'qiyam_verse' && this.state === 'playing') {
        this.setState('idle', 'none');
      }
    });
  }

  private async playNextQiyamChunk(nonce: number): Promise<'playing' | 'blocked' | 'error'> {
    if (!this.qiyamAudio || nonce !== this.qiyamPlayNonce) return 'error';
    const candidateUrls = this.qiyamUrlSets[this.qiyamChunkIndex];
    if (!candidateUrls || candidateUrls.length === 0) return 'error';

    let sawBlocked = false;

    for (const rawUrl of candidateUrls) {
      if (nonce !== this.qiyamPlayNonce || !this.qiyamAudio) return 'error';
      try {
        const resolvedUrl = await resolvePlayableAudioUrl(rawUrl);
        if (nonce !== this.qiyamPlayNonce || !this.qiyamAudio) return 'error';
        this.qiyamAudio.pause();
        this.qiyamAudio.currentTime = 0;
        this.qiyamAudio.src = resolvedUrl;
        this.qiyamAudio.load();
        await this.qiyamAudio.play();
        if (nonce !== this.qiyamPlayNonce) return 'error';
        this.isUnlocked = true;
        this.autoplayBlocked = false;
        this.setState('playing', 'qiyam_verse');
        return 'playing';
      } catch (err: unknown) {
        if (nonce !== this.qiyamPlayNonce) return 'error';
        const errName = err instanceof Error ? err.name : '';
        if (errName === 'NotAllowedError') {
          sawBlocked = true;
          break;
        }
        console.warn(`Qiyam verse candidate failed [${rawUrl}]:`, err);
      }
    }

    if (sawBlocked) {
      this.autoplayBlocked = true;
      this.setState('paused', 'qiyam_verse');
      return 'blocked';
    }

    // All MP3 candidates failed — speak cleanly with Arabic Web Speech API if available
    if (
      this.qiyamFallbackText &&
      typeof window !== 'undefined' &&
      'speechSynthesis' in window
    ) {
      const speechNonce = ++this.speechPlayNonce;
      try {
        window.speechSynthesis.cancel();
        const cleanVerseText = this.qiyamFallbackText.replace(/[﴿﴾۝۩]/g, '').trim();
        const utterance = new SpeechSynthesisUtterance(cleanVerseText);
        utterance.lang = 'ar-SA';
        utterance.rate = 0.82;
        utterance.pitch = 1.0;
        utterance.volume = this.isMutedState ? 0 : 1.0;
        const voices = window.speechSynthesis.getVoices();
        const arabicVoice = voices.find(
          (v) => v.lang.toLowerCase().startsWith('ar') || v.name.toLowerCase().includes('arabic')
        );
        if (arabicVoice) {
          utterance.voice = arabicVoice;
        }
        this.setState('playing', 'qiyam_verse');
        utterance.onend = () => {
          if (nonce === this.qiyamPlayNonce && speechNonce === this.speechPlayNonce) {
            this.setState('idle', 'none');
            this.qiyamOnEndedCallback?.();
          }
        };
        utterance.onerror = () => {
          if (nonce === this.qiyamPlayNonce && speechNonce === this.speechPlayNonce) {
            this.setState('idle', 'none');
          }
        };
        window.speechSynthesis.speak(utterance);
        return 'playing';
      } catch {
        // fall through to gentle alarm fallback
      }
    }

    this.setState('error', 'none');
    return 'error';
  }

  public async playQiyamRecitation(
    urlsOrSets: string[] | string[][],
    volume: number = 0.85,
    onEnded?: () => void,
    fallbackText?: string
  ): Promise<'playing' | 'blocked' | 'error'> {
    if (typeof window === 'undefined' || urlsOrSets.length === 0) return 'error';
    const normalizedSets: string[][] = Array.isArray(urlsOrSets[0])
      ? (urlsOrSets as string[][]).filter((s) => s.length > 0)
      : (urlsOrSets as string[]).map((u) => [u]);
    if (normalizedSets.length === 0) return 'error';

    this.stop();
    window.dispatchEvent(
      new CustomEvent('mihrab_stop_background_media', { detail: { source: 'qiyam_verse' } })
    );
    if (!this.qiyamAudio) {
      this.initQiyamAudioElement();
    }
    if (!this.qiyamAudio) return 'error';

    this.qiyamPlayNonce++;
    const nonce = this.qiyamPlayNonce;
    this.qiyamUrlSets = normalizedSets;
    this.qiyamChunkIndex = 0;
    this.qiyamFallbackText = fallbackText || '';
    this.qiyamOnEndedCallback = onEnded || null;
    this.activeType = 'qiyam_verse';
    this.setState('loading', 'qiyam_verse');
    this.qiyamAudio.volume = Math.max(0.15, Math.min(1, volume));
    this.qiyamAudio.muted = this.isMutedState;

    return this.playNextQiyamChunk(nonce);
  }

  public pauseQiyamRecitation(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
    }
    if (this.qiyamAudio && this.activeType === 'qiyam_verse') {
      this.qiyamAudio.pause();
      this.setState('paused', 'qiyam_verse');
    }
  }

  public async resumeQiyamRecitation(): Promise<'playing' | 'blocked' | 'error'> {
    if (!this.qiyamAudio) return 'error';
    if (!this.qiyamAudio.src || this.qiyamAudio.src.startsWith('data:audio/wav')) {
      if (this.qiyamUrlSets.length > 0) {
        this.activeType = 'qiyam_verse';
        return this.playNextQiyamChunk(this.qiyamPlayNonce);
      }
      return 'error';
    }
    this.activeType = 'qiyam_verse';
    try {
      await this.qiyamAudio.play();
      this.isUnlocked = true;
      this.autoplayBlocked = false;
      this.setState('playing', 'qiyam_verse');
      return 'playing';
    } catch (err: unknown) {
      const errName = err instanceof Error ? err.name : '';
      if (errName === 'NotAllowedError') {
        this.autoplayBlocked = true;
        return 'blocked';
      }
      return 'error';
    }
  }

  public stopQiyamRecitation(): void {
    this.qiyamPlayNonce++;
    this.qiyamOnEndedCallback = null;
    if (this.qiyamAudio) {
      this.qiyamAudio.pause();
      this.qiyamAudio.currentTime = 0;
    }
    if (this.activeType === 'qiyam_verse') {
      this.setState('idle', 'none');
    }
  }

  private initAsmaAudioElement() {
    if (this.asmaAudio) {
      this.asmaAudio.pause();
      this.asmaAudio.src = '';
    }
    this.asmaAudio = new Audio();
    this.asmaAudio.preload = 'auto';

    const emitAsmaProgress = () => {
      if (!this.asmaAudio || this.activeType !== 'asma_allah') return;
      if (this.asmaAudio.src?.startsWith('data:audio/wav')) return;
      const cur = this.asmaAudio.currentTime || 0;
      const dur =
        Number.isFinite(this.asmaAudio.duration) && this.asmaAudio.duration > 0
          ? this.asmaAudio.duration
          : this.currentAsmaProfile.expectedDurationSec;
      const activeNum = computeActiveAsmaNameNumber(
        cur,
        dur,
        this.currentAsmaProfile.introOffsetSec,
        this.currentAsmaProfile.outroOffsetSec
      );
      this.listeners.forEach((l) =>
        l.onAsmaProgress?.(cur, dur, activeNum, this.currentAsmaProfile)
      );
    };

    this.asmaAudio.addEventListener('timeupdate', emitAsmaProgress);
    this.asmaAudio.addEventListener('loadedmetadata', emitAsmaProgress);
    this.asmaAudio.addEventListener('durationchange', emitAsmaProgress);

    this.asmaAudio.addEventListener('play', () => {
      if (this.activeType === 'asma_allah' && !this.asmaAudio?.src?.startsWith('data:audio/wav')) {
        this.setState('playing', 'asma_allah');
      }
    });

    this.asmaAudio.addEventListener('pause', () => {
      if (this.asmaAudio?.src?.startsWith('data:audio/wav')) return;
      if (this.activeType === 'asma_allah' && this.state === 'playing') {
        this.setState('paused', 'asma_allah');
      }
    });

    this.asmaAudio.addEventListener('ended', () => {
      if (this.asmaAudio?.src?.startsWith('data:audio/wav')) return;
      if (this.activeType === 'asma_allah') {
        this.setState('idle', 'none');
        this.listeners.forEach((l) => l.onAsmaEnded?.());
      }
    });

    this.asmaAudio.addEventListener('error', () => {
      if (this.asmaAudio?.src?.startsWith('data:audio/wav')) return;
      if (this.activeType === 'asma_allah' && this.state === 'playing') {
        this.setState('idle', 'none');
      }
    });
  }

  public playAsmaFallbackTone(volume: number = 0.75): boolean {
    if (this.isMutedState) return false;
    try {
      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!this.audioCtx && AudioContextClass) {
        this.audioCtx = new AudioContextClass();
      }
      if (!this.audioCtx) return false;
      if (this.audioCtx.state === 'suspended') {
        void this.audioCtx.resume();
      }
      const ctx = this.audioCtx;
      const now = ctx.currentTime;
      const safeVol = Math.max(0.05, Math.min(0.28, volume * 0.22));
      const notes = [440, 554.37, 659.25];
      notes.forEach((freq, idx) => {
        const startAt = now + idx * 0.24;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startAt);
        gain.gain.setValueAtTime(0.0001, startAt);
        gain.gain.linearRampToValueAtTime(safeVol, startAt + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.95);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startAt);
        osc.stop(startAt + 1.0);
      });
      return true;
    } catch {
      return false;
    }
  }

  public selectAsmaAllahVoice(voiceModeOrId: string = 'rotate'): AsmaAllahVoiceProfile {
    const available = getAvailableAsmaAllahVoices();
    const pool = available.length > 0 ? available : ASMA_ALLAH_VOICES;
    const normalized = normalizeAsmaAllahVoiceMode(voiceModeOrId);
    if (normalized === 'rotate') {
      const profile = pool[this.asmaRotationIndex % pool.length];
      this.asmaRotationIndex = (this.asmaRotationIndex + 1) % pool.length;
      return profile;
    }
    return pool.find((v) => v.id === normalized) || pool[0];
  }

  public getCurrentAsmaProfile(): AsmaAllahVoiceProfile {
    return this.currentAsmaProfile;
  }

  public getAsmaPlaybackSnapshot(): {
    currentTime: number;
    duration: number;
    activeNameNumber: number;
    profile: AsmaAllahVoiceProfile;
  } {
    const dur =
      this.asmaAudio && Number.isFinite(this.asmaAudio.duration) && this.asmaAudio.duration > 0
        ? this.asmaAudio.duration
        : this.currentAsmaProfile.expectedDurationSec;
    const cur = this.asmaAudio && this.activeType === 'asma_allah' ? this.asmaAudio.currentTime || 0 : 0;
    return {
      currentTime: cur,
      duration: dur,
      activeNameNumber: computeActiveAsmaNameNumber(
        cur,
        dur,
        this.currentAsmaProfile.introOffsetSec,
        this.currentAsmaProfile.outroOffsetSec
      ),
      profile: this.currentAsmaProfile,
    };
  }

  public async playAsmaAllah(
    voiceModeOrId: string = 'rotate',
    options?: { isAutoTrigger?: boolean; volume?: number; startNameNumber?: number }
  ): Promise<{ status: 'playing' | 'blocked' | 'error' | 'fallback_tone'; profile: AsmaAllahVoiceProfile }> {
    const isAuto = options?.isAutoTrigger ?? false;
    const available = getAvailableAsmaAllahVoices();
    const profile = this.selectAsmaAllahVoice(voiceModeOrId);

    if (
      isAuto &&
      (this.state === 'playing' || this.state === 'loading') &&
      (this.activeType === 'adhan' ||
        this.activeType === 'dua' ||
        this.activeType === 'iqama' ||
        this.activeType === 'pre_adhan_reminder' ||
        this.activeType === 'salawat' ||
        this.activeType === 'adhkar' ||
        this.activeType === 'qiyam_verse' ||
        this.activeType === 'asma_allah')
    ) {
      return { status: 'blocked', profile };
    }

    const vol = typeof options?.volume === 'number' ? Math.max(0.2, Math.min(1, options.volume)) : 0.92;

    if (available.length === 0 || !profile || !Array.isArray(profile.urls) || profile.urls.length === 0) {
      this.stop();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('mihrab_stop_background_media', { detail: { source: 'asma_allah' } })
        );
      }
      const tonePlayed = this.playAsmaFallbackTone(vol);
      this.setState('idle', 'none');
      this.notifyError('لا يتوفر مصدر صوتي مرتبط؛ تم تشغيل نغمة Web Audio كبديل أخير', false, 'asma_allah');
      return { status: tonePlayed ? 'fallback_tone' : 'error', profile };
    }

    this.stop();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('mihrab_stop_background_media', { detail: { source: 'asma_allah' } })
      );
    }
    if (!this.asmaAudio) {
      this.initAsmaAudioElement();
    }
    if (!this.asmaAudio) {
      const tonePlayed = this.playAsmaFallbackTone(vol);
      return { status: tonePlayed ? 'fallback_tone' : 'error', profile };
    }

    const nonce = ++this.asmaPlayNonce;
    this.currentAsmaProfile = profile;
    this.activeType = 'asma_allah';
    this.setState('loading', 'asma_allah');
    this.asmaAudio.muted = this.isMutedState;
    this.asmaAudio.volume = this.isMutedState ? 0 : vol;

    let sawBlocked = false;

    for (const rawUrl of profile.urls) {
      if (nonce !== this.asmaPlayNonce || !this.asmaAudio) {
        return { status: 'error', profile };
      }
      try {
        const resolvedUrl = await resolvePlayableAudioUrl(rawUrl);
        if (nonce !== this.asmaPlayNonce || !this.asmaAudio) {
          return { status: 'error', profile };
        }
        this.asmaAudio.pause();
        this.asmaAudio.src = resolvedUrl;
        this.asmaAudio.load();

        const startName = options?.startNameNumber;
        if (typeof startName === 'number' && startName >= 1 && startName <= 99) {
          const targetRatio = computeAsmaSeekRatioForName(
            startName,
            profile.expectedDurationSec,
            profile.introOffsetSec,
            profile.outroOffsetSec
          );
          this.asmaAudio.currentTime = targetRatio * profile.expectedDurationSec;
        } else {
          this.asmaAudio.currentTime = 0;
        }

        await this.asmaAudio.play();
        if (nonce !== this.asmaPlayNonce) {
          return { status: 'error', profile };
        }
        if (
          typeof startName === 'number' &&
          startName >= 1 &&
          startName <= 99 &&
          Number.isFinite(this.asmaAudio.duration) &&
          this.asmaAudio.duration > 20
        ) {
          const exactRatio = computeAsmaSeekRatioForName(
            startName,
            this.asmaAudio.duration,
            profile.introOffsetSec,
            profile.outroOffsetSec
          );
          this.asmaAudio.currentTime = exactRatio * this.asmaAudio.duration;
        }
        this.isUnlocked = true;
        this.autoplayBlocked = false;
        this.setState('playing', 'asma_allah');
        const snap = this.getAsmaPlaybackSnapshot();
        this.listeners.forEach((l) =>
          l.onAsmaProgress?.(snap.currentTime, snap.duration, snap.activeNameNumber, profile)
        );
        return { status: 'playing', profile };
      } catch (err: unknown) {
        if (nonce !== this.asmaPlayNonce) {
          return { status: 'error', profile };
        }
        const errName = err instanceof Error ? err.name : '';
        if (errName === 'NotAllowedError') {
          sawBlocked = true;
          break;
        }
        console.warn(`Asma ul Husna candidate failed [${rawUrl}]:`, err);
      }
    }

    if (sawBlocked) {
      this.autoplayBlocked = true;
      this.setState('paused', 'asma_allah');
      return { status: 'blocked', profile };
    }

    const tonePlayed = !isAuto && this.playAsmaFallbackTone(vol);
    if (!isAuto) {
      this.notifyError(
        tonePlayed
          ? 'تعذّر تشغيل المصدر الصوتي؛ تم تشغيل نغمة Web Audio كبديل أخير'
          : 'تعذّر تشغيل تلاوة أسماء الله الحسنى حالياً',
        false,
        'asma_allah'
      );
    }
    this.setState('idle', 'none');
    return { status: tonePlayed ? 'fallback_tone' : 'error', profile };
  }

  public pauseAsmaAllah(): void {
    if (this.asmaAudio && this.activeType === 'asma_allah') {
      this.asmaAudio.pause();
      this.setState('paused', 'asma_allah');
    }
  }

  public async resumeAsmaAllah(): Promise<'playing' | 'blocked' | 'error' | 'fallback_tone'> {
    if (!this.asmaAudio || !this.asmaAudio.src || this.asmaAudio.src.startsWith('data:audio/wav')) {
      const res = await this.playAsmaAllah(this.currentAsmaProfile.id, { isAutoTrigger: false });
      return res.status;
    }
    this.activeType = 'asma_allah';
    this.asmaAudio.muted = this.isMutedState;
    try {
      await this.asmaAudio.play();
      this.isUnlocked = true;
      this.autoplayBlocked = false;
      this.setState('playing', 'asma_allah');
      return 'playing';
    } catch (err: unknown) {
      const errName = err instanceof Error ? err.name : '';
      if (errName === 'NotAllowedError') {
        this.autoplayBlocked = true;
        this.setState('paused', 'asma_allah');
        return 'blocked';
      }
      const tonePlayed = this.playAsmaFallbackTone();
      return tonePlayed ? 'fallback_tone' : 'error';
    }
  }

  public seekAsmaAllah(ratio: number): void {
    if (!this.asmaAudio) return;
    const dur =
      Number.isFinite(this.asmaAudio.duration) && this.asmaAudio.duration > 0
        ? this.asmaAudio.duration
        : this.currentAsmaProfile.expectedDurationSec;
    if (dur <= 0) return;
    const clamped = Math.max(0, Math.min(0.995, ratio));
    this.asmaAudio.currentTime = clamped * dur;
    const activeNum = computeActiveAsmaNameNumber(
      this.asmaAudio.currentTime,
      dur,
      this.currentAsmaProfile.introOffsetSec,
      this.currentAsmaProfile.outroOffsetSec
    );
    this.listeners.forEach((l) =>
      l.onAsmaProgress?.(this.asmaAudio?.currentTime || 0, dur, activeNum, this.currentAsmaProfile)
    );
  }

  public seekAsmaAllahToName(nameNumber: number): void {
    const dur =
      this.asmaAudio && Number.isFinite(this.asmaAudio.duration) && this.asmaAudio.duration > 0
        ? this.asmaAudio.duration
        : this.currentAsmaProfile.expectedDurationSec;
    const ratio = computeAsmaSeekRatioForName(
      nameNumber,
      dur,
      this.currentAsmaProfile.introOffsetSec,
      this.currentAsmaProfile.outroOffsetSec
    );
    this.seekAsmaAllah(ratio);
  }

  public stopSalawat(): void {
    this.salawatPlayNonce++;
    this.stopSalawatChime();
    if (this.salawatTimeoutId !== null) {
      window.clearTimeout(this.salawatTimeoutId);
      this.salawatTimeoutId = null;
    }
    if (this.salawatAudio) {
      this.salawatAudio.pause();
      this.salawatAudio.currentTime = 0;
    }
    if (this.activeType === 'salawat') {
      this.speechPlayNonce++;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      this.setState('idle', 'none');
    }
  }

  public stopAsmaAllah(): void {
    this.asmaPlayNonce++;
    if (this.asmaAudio) {
      this.asmaAudio.pause();
      this.asmaAudio.currentTime = 0;
    }
    if (this.activeType === 'asma_allah') {
      this.setState('idle', 'none');
    }
  }

  public isCurrentlyPlayingAdhanOrDua(prayerKey?: string): boolean {
    const isAdhanOrDua = this.activeType === 'adhan' || this.activeType === 'dua';
    if (!isAdhanOrDua) return false;
    const activeState = this.state === 'playing' || this.state === 'loading';
    if (!activeState) return false;
    if (this.activeType === 'adhan' && prayerKey && this.currentPrayerKey !== prayerKey) {
      return false;
    }
    return true;
  }

  public getCurrentAdhanSnapshot(): {
    state: AudioPlayerState;
    activeType: ActiveAudioType;
    currentTime: number;
    duration: number;
    progress: number;
    isMuted: boolean;
    prayerKey: string;
  } {
    const cur = this.audio ? this.audio.currentTime || this.currentTime : this.currentTime;
    const dur =
      this.audio && Number.isFinite(this.audio.duration) && this.audio.duration > 0
        ? this.audio.duration
        : this.duration;
    const pct = dur > 0 ? Math.min(100, Math.max(0, (cur / dur) * 100)) : 0;
    return {
      state: this.state,
      activeType: this.activeType,
      currentTime: cur,
      duration: dur,
      progress: pct,
      isMuted: this.isMutedState,
      prayerKey: this.currentPrayerKey,
    };
  }

  public stop(): void {
    this.audioPlayNonce++;
    this.speechPlayNonce++;
    this.stopAdhanSynth();
    this.stopSalawatChime();
    this.lastFailedAttemptKey = null;
    this.salawatPlayNonce++;
    this.preAdhanPlayNonce++;
    this.iqamaPlayNonce++;
    this.qiyamPlayNonce++;
    this.asmaPlayNonce++;
    this.autoplayBlocked = false;
    this.qiyamOnEndedCallback = null;
    this.suppressNextAutoDua = false;
    if (this.urlRetryTimeoutId !== null) {
      window.clearTimeout(this.urlRetryTimeoutId);
      this.urlRetryTimeoutId = null;
    }
    if (this.autoDuaTimeoutId !== null) {
      window.clearTimeout(this.autoDuaTimeoutId);
      this.autoDuaTimeoutId = null;
    }
    if (this.salawatTimeoutId !== null) {
      window.clearTimeout(this.salawatTimeoutId);
      this.salawatTimeoutId = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (this.audio) {
      this.audio.pause();
      this.audio.currentTime = 0;
    }
    if (this.salawatAudio) {
      this.salawatAudio.pause();
      this.salawatAudio.currentTime = 0;
    }
    if (this.preAdhanAudio) {
      this.preAdhanAudio.pause();
      this.preAdhanAudio.currentTime = 0;
    }
    if (this.iqamaAudio) {
      this.iqamaAudio.pause();
      this.iqamaAudio.currentTime = 0;
    }
    if (this.qiyamAudio) {
      this.qiyamAudio.pause();
      this.qiyamAudio.currentTime = 0;
    }
    if (this.asmaAudio) {
      this.asmaAudio.pause();
      this.asmaAudio.currentTime = 0;
    }
    this.setState('idle', 'none');
    this.notifyProgress(0, 0, 0);
  }

  public togglePlayPause(reciterId?: string, prayerKey: string = 'dhuhr'): void {
    if (this.state === 'playing') {
      this.stop();
    } else {
      this.playAdhan(reciterId || this.currentReciter, prayerKey);
    }
  }

  public playChime(): void {
    try {
      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!this.audioCtx && AudioContextClass) {
        this.audioCtx = new AudioContextClass();
      }
      if (!this.audioCtx) return;
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume();
      }
      const ctx = this.audioCtx;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(1046.5, now + 0.4);

      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.5);
    } catch {
      // Ignore
    }
  }

  public playGentleFadeInAlarm(): void {
    try {
      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!this.audioCtx && AudioContextClass) {
        this.audioCtx = new AudioContextClass();
      }
      if (!this.audioCtx) return;
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume();
      }
      const ctx = this.audioCtx;
      const now = ctx.currentTime;
      const notes = [392.0, 440.0, 523.25, 659.25];
      notes.forEach((freq, idx) => {
        const startAt = now + idx * 0.9;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startAt);
        const peak = 0.03 + idx * 0.045;
        gain.gain.setValueAtTime(0.001, startAt);
        gain.gain.linearRampToValueAtTime(peak, startAt + 0.55);
        gain.gain.exponentialRampToValueAtTime(0.001, startAt + 1.3);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startAt);
        osc.stop(startAt + 1.35);
      });
    } catch {
      // Ignore
    }
  }
}

export const adhanPlayer = new AdhanPlayerManager();

export interface AppSheikhOption {
  id: string;
  nameAr: string;
  nameEn: string;
  khushuTagAr?: string;
  category: 'fajr' | 'regular';
  isFajrSpecial?: boolean;
}

export interface AppSheikhsRegistry {
  fajr: AppSheikhOption[];
  regular: AppSheikhOption[];
}

export function buildAppSheikhsRegistry(): AppSheikhsRegistry {
  return {
    fajr: Object.values(FAJR_ADHAN_SOURCES).map((src) => ({
      id: src.id,
      nameAr: src.nameAr,
      nameEn: src.nameEn,
      khushuTagAr: src.khushuTagAr,
      category: 'fajr',
      isFajrSpecial: Boolean(src.isFajrSpecial),
    })),
    regular: Object.values(ADHAN_SOURCES).map((src) => ({
      id: src.id,
      nameAr: src.nameAr,
      nameEn: src.nameEn,
      khushuTagAr: src.khushuTagAr,
      category: 'regular',
      isFajrSpecial: false,
    })),
  };
}

export function syncAppSheikhsToWindow(): AppSheikhsRegistry {
  const registry = buildAppSheikhsRegistry();
  if (typeof window !== 'undefined') {
    const win = window as unknown as { APP_SHEIKHS?: AppSheikhsRegistry };
    if (!win.APP_SHEIKHS) {
      win.APP_SHEIKHS = registry;
    }
  }
  return registry;
}

export function getAppSheikhsFromWindow(): AppSheikhsRegistry {
  if (typeof window === 'undefined') {
    return { fajr: [], regular: [] };
  }
  const win = window as unknown as {
    APP_SHEIKHS?: AppSheikhsRegistry | AppSheikhOption[];
  };
  const raw = win.APP_SHEIKHS;
  if (!raw) {
    return { fajr: [], regular: [] };
  }
  if (Array.isArray(raw)) {
    const fajr = raw.filter((s) => s.category === 'fajr' || s.isFajrSpecial || s.id.startsWith('fajr_'));
    const regular = raw.filter((s) => s.category !== 'fajr' && !s.isFajrSpecial && !s.id.startsWith('fajr_'));
    return {
      fajr: fajr.length > 0 ? fajr : raw,
      regular: regular.length > 0 ? regular : raw,
    };
  }
  return {
    fajr: Array.isArray(raw.fajr) ? raw.fajr : [],
    regular: Array.isArray(raw.regular) ? raw.regular : [],
  };
}

export function resolvePrayerReciter(
  settings: { adhanReciter?: string; fajrAdhanReciter?: string; prayerReciters?: Record<string, string> },
  prayerKey: string
): string {
  const perPrayer = settings.prayerReciters?.[prayerKey];
  if (perPrayer && (ADHAN_SOURCES[perPrayer] || FAJR_ADHAN_SOURCES[perPrayer])) {
    return perPrayer;
  }
  if (prayerKey === 'fajr') {
    return settings.fajrAdhanReciter || 'fajr_makkah';
  }
  return settings.adhanReciter || 'makkah';
}

syncAppSheikhsToWindow();

