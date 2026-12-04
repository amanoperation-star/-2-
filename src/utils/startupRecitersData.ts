import { StartupReciterId, StartupReciterMode } from '../types';
import { cacheAudioUrl, resolvePlayableAudioUrl } from './offlineAudioManager';

export interface SplashAyah {
  verseCode: string; // SSSAAA e.g. '002152'
  globalNumber: number;
  surahNameAr: string;
  ayahNumberAr: string;
  textAr: string;
}

export interface StartupReciterProfile {
  id: StartupReciterId;
  nameAr: string;
  styleAr: string;
  everyayahFolder: string;
  islamicNetworkEdition?: string;
}

export const STARTUP_RECITER_STORAGE_KEY = 'startup_reciter_mode';
const SPLASH_AYAH_STORAGE_KEY = 'mihrab_splash_ayah_idx_v1';
const SPLASH_RECITER_ROTATE_IDX_KEY = 'mihrab_splash_reciter_idx_v1';

export const STARTUP_SPLASH_AYAHS: SplashAyah[] = [
  {
    verseCode: '002152',
    globalNumber: 159,
    surahNameAr: 'البقرة',
    ayahNumberAr: '١٥٢',
    textAr: 'فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ',
  },
  {
    verseCode: '013028',
    globalNumber: 1735,
    surahNameAr: 'الرعد',
    ayahNumberAr: '٢٨',
    textAr: 'الَّذِينَ آمَنُوا وَتَطْمَئِنُّ قُلُوبُهُم بِذِكْرِ اللَّهِ ۗ أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
  },
  {
    verseCode: '018010',
    globalNumber: 2150,
    surahNameAr: 'الكهف',
    ayahNumberAr: '١٠',
    textAr: 'إِذْ أَوَى الْفِتْيَةُ إِلَى الْكَهْفِ فَقَالُوا رَبَّنَا آتِنَا مِن لَّدُنكَ رَحْمَةً وَهَيِّئْ لَنَا مِنْ أَمْرِنَا رَشَدًا',
  },
  {
    verseCode: '003008',
    globalNumber: 301,
    surahNameAr: 'آل عمران',
    ayahNumberAr: '٨',
    textAr: 'رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِن لَّدُنكَ رَحْمَةً ۚ إِنَّكَ أَنتَ الْوَهَّابُ',
  },
  {
    verseCode: '002186',
    globalNumber: 193,
    surahNameAr: 'البقرة',
    ayahNumberAr: '١٨٦',
    textAr: 'وَإِذَا سَأَلَكَ عِبَادِي عَنِّي فَإِنِّي قَرِيبٌ ۖ أُجِيبُ دَعْوَةَ الدَّاعِ إِذَا دَعَانِ ۖ فَلْيَسْتَجِيبُوا لِي وَلْيُؤْمِنُوا بِي لَعَلَّهُمْ يَرْشُدُونَ',
  },
  {
    verseCode: '025074',
    globalNumber: 2929,
    surahNameAr: 'الفرقان',
    ayahNumberAr: '٧٤',
    textAr: 'وَالَّذِينَ يَقُولُونَ رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا',
  },
  {
    verseCode: '094005',
    globalNumber: 6095,
    surahNameAr: 'الشرح',
    ayahNumberAr: '٥',
    textAr: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا',
  },
];

export const STARTUP_RECITERS: StartupReciterProfile[] = [
  {
    id: 'mishary',
    nameAr: 'الشيخ مشاري راشد العفاسي',
    styleAr: 'تلاوة ندية خاشعة',
    everyayahFolder: 'Alafasy_128kbps',
    islamicNetworkEdition: 'ar.alafasy',
  },
  {
    id: 'dosari',
    nameAr: 'الشيخ ياسر الدوسري',
    styleAr: 'تلاوة مؤثرة خاشعة',
    everyayahFolder: 'Yasser_Ad-Dussary_128kbps',
  },
  {
    id: 'muaiqly',
    nameAr: 'الشيخ ماهر المعيقلي',
    styleAr: 'تلاوة هادئة متقنة',
    everyayahFolder: 'MaherAlMuaiqly128kbps',
  },
  {
    id: 'abdulbasit',
    nameAr: 'الشيخ عبد الباسط عبد الصمد',
    styleAr: 'تلاوة مرتلة خاشعة',
    everyayahFolder: 'Abdul_Basit_Murattal_192kbps',
    islamicNetworkEdition: 'ar.abdulbasitmurattal',
  },
  {
    id: 'minshawi',
    nameAr: 'الشيخ محمد صديق المنشاوي',
    styleAr: 'تلاوة مرتلة باكية',
    everyayahFolder: 'Minshawy_Murattal_128kbps',
    islamicNetworkEdition: 'ar.minshawi',
  },
  {
    id: 'qatami',
    nameAr: 'الشيخ ناصر القطامي',
    styleAr: 'تلاوة شجية عذبة',
    everyayahFolder: 'Nasser_Alqatami_128kbps',
  },
  {
    id: 'husary',
    nameAr: 'الشيخ محمود خليل الحصري',
    styleAr: 'تلاوة مجوّدة رصينة',
    everyayahFolder: 'Husary_128kbps',
    islamicNetworkEdition: 'ar.husary',
  },
  {
    id: 'ghamdi',
    nameAr: 'الشيخ سعد الغامدي',
    styleAr: 'تلاوة هادئة صافية',
    everyayahFolder: 'Ghamadi_40kbps',
  },
  {
    id: 'abbad',
    nameAr: 'الشيخ فارس عباد',
    styleAr: 'تلاوة ندية مؤثرة',
    everyayahFolder: 'Fares_Abbad_64kbps',
  },
];

const STARTUP_RECITER_IDS = new Set<string>(STARTUP_RECITERS.map((r) => r.id));

export function normalizeStartupReciterMode(mode?: string | null): StartupReciterMode {
  if (!mode || mode === 'rotate') return 'rotate';
  if (STARTUP_RECITER_IDS.has(mode)) {
    return mode as StartupReciterId;
  }
  return 'rotate';
}

export function getStartupReciterById(id: StartupReciterId): StartupReciterProfile {
  return STARTUP_RECITERS.find((r) => r.id === id) || STARTUP_RECITERS[0];
}

export function selectNextSplashAyah(): { ayah: SplashAyah; index: number } {
  if (typeof window === 'undefined') {
    return { ayah: STARTUP_SPLASH_AYAHS[0], index: 0 };
  }
  try {
    const raw = localStorage.getItem(SPLASH_AYAH_STORAGE_KEY);
    const prevIdx = raw !== null ? Number(raw) : -1;
    const nextIdx =
      Number.isInteger(prevIdx) && prevIdx >= 0
        ? (prevIdx + 1) % STARTUP_SPLASH_AYAHS.length
        : 0;
    localStorage.setItem(SPLASH_AYAH_STORAGE_KEY, String(nextIdx));
    return { ayah: STARTUP_SPLASH_AYAHS[nextIdx] || STARTUP_SPLASH_AYAHS[0], index: nextIdx };
  } catch {
    return { ayah: STARTUP_SPLASH_AYAHS[0], index: 0 };
  }
}

export function selectStartupReciter(
  mode: StartupReciterMode = 'rotate'
): { reciter: StartupReciterProfile; index: number } {
  const normalized = normalizeStartupReciterMode(mode);
  if (normalized !== 'rotate') {
    const idx = STARTUP_RECITERS.findIndex((r) => r.id === normalized);
    const safeIdx = idx >= 0 ? idx : 0;
    return { reciter: STARTUP_RECITERS[safeIdx], index: safeIdx };
  }

  if (typeof window === 'undefined') {
    return { reciter: STARTUP_RECITERS[0], index: 0 };
  }

  try {
    const raw = localStorage.getItem(SPLASH_RECITER_ROTATE_IDX_KEY);
    const prevIdx = raw !== null ? Number(raw) : -1;
    const nextIdx =
      Number.isInteger(prevIdx) && prevIdx >= 0
        ? (prevIdx + 1) % STARTUP_RECITERS.length
        : 0;
    localStorage.setItem(SPLASH_RECITER_ROTATE_IDX_KEY, String(nextIdx));
    return { reciter: STARTUP_RECITERS[nextIdx] || STARTUP_RECITERS[0], index: nextIdx };
  } catch {
    return { reciter: STARTUP_RECITERS[0], index: 0 };
  }
}

export function buildStartupAyahAudioUrls(
  reciter: StartupReciterProfile,
  ayah: SplashAyah
): string[] {
  const urls: string[] = [
    `https://everyayah.com/data/${reciter.everyayahFolder}/${ayah.verseCode}.mp3`,
  ];
  if (reciter.islamicNetworkEdition) {
    urls.push(
      `https://cdn.islamic.network/quran/audio/128/${reciter.islamicNetworkEdition}/${ayah.globalNumber}.mp3`
    );
  }
  return urls;
}

export async function resolveStartupAyahPlayableUrls(
  reciter: StartupReciterProfile,
  ayah: SplashAyah
): Promise<string[]> {
  const rawUrls = buildStartupAyahAudioUrls(reciter, ayah);
  const resolved = await Promise.all(
    rawUrls.map((url) => resolvePlayableAudioUrl(url).catch(() => url))
  );
  return resolved;
}

export function prewarmNextStartupAyahInBackground(
  mode: StartupReciterMode,
  currentAyahIdx: number,
  currentReciterIdx: number
): void {
  if (typeof window === 'undefined' || !navigator.onLine) return;
  const nextAyah =
    STARTUP_SPLASH_AYAHS[(currentAyahIdx + 1) % STARTUP_SPLASH_AYAHS.length] ||
    STARTUP_SPLASH_AYAHS[0];
  const normalized = normalizeStartupReciterMode(mode);
  const nextReciter =
    normalized === 'rotate'
      ? STARTUP_RECITERS[(currentReciterIdx + 1) % STARTUP_RECITERS.length] || STARTUP_RECITERS[0]
      : getStartupReciterById(normalized);

  const candidates = buildStartupAyahAudioUrls(nextReciter, nextAyah);
  if (candidates.length === 0) return;

  window.setTimeout(() => {
    if (navigator.onLine) {
      void cacheAudioUrl(candidates[0]);
    }
  }, 1500);
}
