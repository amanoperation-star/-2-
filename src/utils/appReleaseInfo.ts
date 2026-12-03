import { isLikelyAndroidTvDevice, isNativeAndroidApp } from './nativeAndroidBridge';

export type AppFeatureCategoryId =
  | 'all'
  | 'prayers_adhan'
  | 'quiet_audio'
  | 'quran_khatma'
  | 'adhkar_sunan'
  | 'smart_android';

export interface AppFeatureCategory {
  id: AppFeatureCategoryId;
  labelAr: string;
}

export interface AppFeatureItem {
  id: string;
  category: Exclude<AppFeatureCategoryId, 'all'>;
  titleAr: string;
  descriptionAr: string;
}

export interface ReleaseChangelogSection {
  groupAr: string;
  itemsAr: string[];
}

export interface AppReleaseEntry {
  version: string;
  buildCode: number;
  releaseDateIso: string;
  releaseDateAr: string;
  titleAr: string;
  summaryAr: string;
  sections: ReleaseChangelogSection[];
}

export const APP_SEEN_VERSION_STORAGE_KEY = 'mihrab_seen_app_version_v1';

export const APP_RELEASE_INFO = {
  appNameAr: 'مِحراب · مواقيت الصلاة والأذان',
  appNameEn: 'Al-Mawaqeet Mihrab',
  packageId: 'com.almawaqeet.mihrab',
  version: '1.0.0',
  buildCode: 1,
  releaseDateIso: '2026-12-02',
  releaseDateAr: '2 ديسمبر 2026',
  titleAr: 'الإصدار الرسمي الأول · السكون والتناغم الصوتي',
  highlightsAr: [
    'قسم وضع السكون الشامل على الشاشة الرئيسية مع تفعيل فوري وجدولة النوم والعمل.',
    'منع تداخل الأصوات بالكامل وتأجيل الصلاة على النبي ﷺ حول وقت الأذان والدعاء.',
    'مُرافق الختمة اليومية، سورة الكهف، المصحف الكامل، ومتتبع الصلوات والسنن الرواتب.',
    'دعم منبهات الأندرويد الدقيقة في الخلفية والعمل بدون إنترنت (PWA) مع وضع العرض.',
  ],
} as const;

export const APP_FEATURE_CATEGORIES: AppFeatureCategory[] = [
  { id: 'all', labelAr: 'كل المميزات' },
  { id: 'prayers_adhan', labelAr: 'الصلاة والأذان' },
  { id: 'quiet_audio', labelAr: 'وضع السكون والأصوات' },
  { id: 'quran_khatma', labelAr: 'القرآن والختمة' },
  { id: 'adhkar_sunan', labelAr: 'الأذكار والسنن' },
  { id: 'smart_android', labelAr: 'الواجهة والأندرويد' },
];

export const APP_FEATURES: AppFeatureItem[] = [
  {
    id: 'astronomical_prayer_times',
    category: 'prayers_adhan',
    titleAr: 'حساب مواقيت الصلاة الفلكية بدقة',
    descriptionAr:
      'عرض المواقيت الستة بتوقيت مدينتك أو موقعك التلقائي (GPS) مع دعم هيئات الحساب العالمية والمذهب الحنفي وضبط الدقائق يدوياً.',
  },
  {
    id: 'fullscreen_adhan_voices',
    category: 'prayers_adhan',
    titleAr: 'شاشة الأذان الكاملة وأشهر المؤذنين',
    descriptionAr:
      'أذان مخصص للفجر وبقية الصلوات بأصوات الحرمين ومصر والشام، مع انتقال تلقائي لدعاء ما بعد الأذان وخلفيات مساجد متحركة.',
  },
  {
    id: 'pre_adhan_and_iqama',
    category: 'prayers_adhan',
    titleAr: 'تنبيه ما قبل الأذان وإقامة الصلاة',
    descriptionAr:
      'تذكير للاستعداد والوضوء قبل دخول الوقت، يتبعه أذان الإقامة بأصوات أئمة الحرمين الشريفين مع تخصيص مدة الإقامة لكل صلاة.',
  },
  {
    id: 'prayer_tracker_steadfastness',
    category: 'prayers_adhan',
    titleAr: 'متابعة ما بعد الصلاة وسِجلّ الاستقامة',
    descriptionAr:
      'بطاقة تفقد سريع بعد كل صلاة (الفرض، الأذكار، الوِرد، والسنن الرواتب) مع خريطة التزام حرارية لمتابعة الثبات اليومي.',
  },
  {
    id: 'qibla_and_prayer_helpers',
    category: 'prayers_adhan',
    titleAr: 'بوصلة القبلة وأدلة الاستخارة والسهو',
    descriptionAr:
      'تحديد اتجاه القبلة بدقة مع مساعد صلاة الاستخارة والحاجة ودليل أحكام سجود السهو بخطوات مبسطة.',
  },
  {
    id: 'quiet_mode_instant_hub',
    category: 'quiet_audio',
    titleAr: 'وضع السكون الشامل على الشاشة الرئيسية',
    descriptionAr:
      'تفعيل أو إيقاف فوري بضغطة واحدة، مع مؤقت سريع وجدولة تلقائية لأوقات النوم والعمل واستثناءات مرنة كأذان الفجر فقط.',
  },
  {
    id: 'no_audio_overlap_engine',
    category: 'quiet_audio',
    titleAr: 'نظام منع تداخل الأصوات الموحّد',
    descriptionAr:
      'تنسيق ذكي يضمن عدم تشغيل صوتين معاً في أي لحظة، وإيقاف التذكير الجانبي تلقائياً فور بدء الأذان أو الدعاء أو التلاوة.',
  },
  {
    id: 'salawat_adhan_sync',
    category: 'quiet_audio',
    titleAr: 'تنسيق الصلاة على النبي ﷺ حول الأذان',
    descriptionAr:
      'حماية نافذة الأذان بمنع التذكير قبل الصلاة بخمس دقائق وحتى انتهاء الدعاء، وإخفاء الإشعار تلقائياً مع تأجيله لما بعد الأذان.',
  },
  {
    id: 'meeting_silent_mode',
    category: 'quiet_audio',
    titleAr: 'المؤذن الصامت للمكاتب والاجتماعات',
    descriptionAr:
      'كتم الصوتيات مع إبقاء التنبيه البصري والاهتزاز الهادئ عند دخول وقت الصلاة أثناء العمل أو الاجتماعات.',
  },
  {
    id: 'full_quran_and_tafsir',
    category: 'quran_khatma',
    titleAr: 'مصحف التلاوة (٦٠٤ صفحات) والتفسير',
    descriptionAr:
      'غلاف تفاعلي ثلاثي الأبعاد يفتح إلى صفحات مصحف المدينة الكاملة بتقليب يميناً ويساراً، مع الورق الكريمي الدافئ والوضع الليلي وحفظ الوقوف.',
  },
  {
    id: 'daily_khatma_companion',
    category: 'quran_khatma',
    titleAr: 'مُرافق الختمة اليومية (30 أو 60 يوماً)',
    descriptionAr:
      'توزيع صفحات الختمة تلقائياً على الصلوات الخمس مع قارئ وِرد مستقل لكل صلاة وتتبع نسبة الإنجاز اليومية.',
  },
  {
    id: 'surah_kahf_jumuah',
    category: 'quran_khatma',
    titleAr: 'مُرافق سورة الكهف وسنن يوم الجمعة',
    descriptionAr:
      'تجربة متكاملة يوم الجمعة تجمع قراءة سورة الكهف والاستماع لها وعدّاد الصلاة على النبي ﷺ ورادار التبكير للجمعة.',
  },
  {
    id: 'hifz_commute_qada_hub',
    category: 'quran_khatma',
    titleAr: 'مُرافق الحفظ ووِرد الطريق والرقية والقضاء',
    descriptionAr:
      'تنظيم حفظ ومراجعة القرآن بتكرار الآيات، واستثمار وقت المواصلات بالأوراد الصوتية، وقسم الرقية الشرعية وجدولة قضاء الفوائت.',
  },
  {
    id: 'hisn_and_scheduled_adhkar',
    category: 'adhkar_sunan',
    titleAr: 'أذكار الصباح والمساء وحصن المسلم المستقلان',
    descriptionAr:
      'تبويب مستقل لأذكار الصباح والمساء مع القراءة والاستماع والمواعيد الآلية، وتبويب خاص لموسوعة حصن المسلم والأذكار العامة وتسابيح ما بعد الصلاة.',
  },
  {
    id: 'last_third_qiyam_sanctuary',
    category: 'adhkar_sunan',
    titleAr: 'خلوة الثلث الأخير من الليل والقيام',
    descriptionAr:
      'حساب فلكي لبداية الثلث الأخير والعد التنازلي للفجر مع آيات قيام الليل الصوتية وتذكير صلاة الوتر والسحور.',
  },
  {
    id: 'duha_and_fasting_tools',
    category: 'adhkar_sunan',
    titleAr: 'ركن الضحى والشروق وحاسبة الصيام',
    descriptionAr:
      'متابعة وقت الإشراق والضحى وآياته الصوتية مع تذكير بأيام الصيام المستحبة (الاثنين والخميس والأيام البيض).',
  },
  {
    id: 'asma_allah_and_periodic',
    category: 'adhkar_sunan',
    titleAr: 'أسماء الله الحسنى والتذكير الدوري',
    descriptionAr:
      'استماع وتأمل أسماء الله الحسنى بتزامن صوتي وبصري وجدولة يومية أو دورية، إلى جانب تذكيرات الآيات والأحاديث الهادئة.',
  },
  {
    id: 'themes_backgrounds_standby',
    category: 'smart_android',
    titleAr: 'المظاهر التلقائية ووضع العرض والمنضدة',
    descriptionAr:
      'تبديل تلقائي بين ثيمات النهار والليل حسب الشمس، وخلفيات مساجد حية، وشاشة عرض أفقية للمنضدة أو المنزل والمصلى.',
  },
  {
    id: 'offline_pwa_audio_cache',
    category: 'smart_android',
    titleAr: 'العمل بدون إنترنت وتخزين الصوتيات',
    descriptionAr:
      'تطبيق ويب تقدمي (PWA) يحفظ الأذان والأذكار والآيات محلياً لضمان تشغيل الصوت حتى عند انقطاع الشبكة.',
  },
  {
    id: 'native_android_alarms_widgets',
    category: 'smart_android',
    titleAr: 'منبّهات الأندرويد الدقيقة والودجات',
    descriptionAr:
      'جدولة فائقة الدقة في الخلفية مع شاشات أذان وإقامة وودجات للشاشة الرئيسية وشاشة القفل وتنبيهات مستقرة.',
  },
];

export const CHANGELOG_RELEASES: AppReleaseEntry[] = [
  {
    version: '1.0.0',
    buildCode: 1,
    releaseDateIso: '2026-12-02',
    releaseDateAr: '2 ديسمبر 2026',
    titleAr: 'الإصدار الرسمي الأول · السكون والتناغم الصوتي',
    summaryAr:
      'انطلاقة الإصدار الموحّد لتطبيق مِحراب بكل أدوات المواقيت والعبادات اليومية مع معالجة شاملة لتداخل الأصوات وإدارة الهدوء.',
    sections: [
      {
        groupAr: 'مزايا جديدة في هذا الإصدار',
        itemsAr: [
          'إطلاق بطاقة «وضع السكون» على الشاشة الرئيسية للتفعيل بضغطة واحدة مع لوحة المؤقت والجدولة والاستثناءات.',
          'نظام تنسيق الصلاة على النبي ﷺ حول الأذان: إخفاء فوري عند بدء الأذان وتأجيل تلقائي لما بعد الدعاء.',
          'مركز إصدار التطبيق ودليل المميزات الشامل وسجل التحديثات مع نسخ تفاصيل البناء والجهاز.',
        ],
      },
      {
        groupAr: 'تحسينات الصوت ومنع التداخل',
        itemsAr: [
          'توحيد إدارة القنوات الصوتية لمنع تداخل الأذان مع القرآن أو الأذكار أو أسماء الله الحسنى أو منبهات الضحى والقيام.',
          'تحسين التبديل التلقائي بين تلاوة المتصفح والملفات الصوتية المحفوظة محلياً بدون بقايا صوتية.',
        ],
      },
      {
        groupAr: 'تحسينات الأندرويد والخلفية',
        itemsAr: [
          'حماية منبهات الخلفية والنافذة العائمة في الأندرويد من قطع صوت الأذان أو أسماء الله أو تلاوة الثلث الأخير.',
          'إعادة جدولة التنبيهات المؤجلة تلقائياً بعد انتهاء الأذان والدعاء بسلاسة.',
        ],
      },
    ],
  },
];

export function hasSeenLatestRelease(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(APP_SEEN_VERSION_STORAGE_KEY) === APP_RELEASE_INFO.version;
  } catch {
    return true;
  }
}

export function markLatestReleaseSeen(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(APP_SEEN_VERSION_STORAGE_KEY, APP_RELEASE_INFO.version);
  } catch {
    // ignore storage quota errors
  }
}

export interface DiagnosticDetailRow {
  labelAr: string;
  value: string;
}

export function getRuntimeModeAr(): string {
  if (typeof window === 'undefined') return 'متصفح ويب';
  if (isNativeAndroidApp()) {
    return isLikelyAndroidTvDevice()
      ? 'تطبيق أندرويد (Android TV)'
      : 'تطبيق أندرويد الأصلي (APK)';
  }
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)')?.matches ||
    (window.navigator as Navigator & { standalone?: boolean })?.standalone === true;
  return isStandalone ? 'تطبيق ويب مثبت (PWA)' : 'متصفح ويب';
}

function getBrowserAndOsSummary(): string {
  if (typeof navigator === 'undefined') return 'غير معروف';
  const ua = navigator.userAgent || '';
  let os = 'نظام غير محدد';
  if (/Android/i.test(ua)) {
    const match = ua.match(/Android\s([\d.]+)/i);
    os = match ? `Android ${match[1]}` : 'Android';
  } else if (/iPhone|iPad|iPod/i.test(ua)) {
    os = 'iOS / iPadOS';
  } else if (/Windows NT/i.test(ua)) {
    os = 'Windows';
  } else if (/Mac OS X/i.test(ua)) {
    os = 'macOS';
  } else if (/Linux/i.test(ua)) {
    os = 'Linux';
  }

  let browser = 'WebView';
  if (/Edg\//i.test(ua)) browser = 'Edge';
  else if (/Chrome\//i.test(ua) && !/wv\)/i.test(ua)) browser = 'Chrome';
  else if (/Firefox\//i.test(ua)) browser = 'Firefox';
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = 'Safari';

  return `${os} · ${browser}`;
}

export function collectDeviceAndBuildDetails(): DiagnosticDetailRow[] {
  const screenSize =
    typeof window !== 'undefined' ? `${window.innerWidth} × ${window.innerHeight}` : '--';
  const timeZone = (() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || '--';
    } catch {
      return '--';
    }
  })();
  const notifState = (() => {
    if (typeof window === 'undefined') return '--';
    if (isNativeAndroidApp()) return 'يدار عبر نظام أندرويد';
    if (!('Notification' in window)) return 'غير مدعومة في هذا المتصفح';
    if (Notification.permission === 'granted') return 'مفعّلة';
    if (Notification.permission === 'denied') return 'مرفوضة من المتصفح';
    return 'بانتظار السماح';
  })();
  const onlineState =
    typeof navigator !== 'undefined'
      ? navigator.onLine
        ? 'متصل بالشبكة'
        : 'وضع عدم الاتصال'
      : '--';

  return [
    { labelAr: 'رقم الإصدار', value: `v${APP_RELEASE_INFO.version}` },
    { labelAr: 'كود البناء', value: `#${APP_RELEASE_INFO.buildCode}` },
    {
      labelAr: 'تاريخ الإصدار',
      value: `${APP_RELEASE_INFO.releaseDateAr} (${APP_RELEASE_INFO.releaseDateIso})`,
    },
    { labelAr: 'معرّف الحزمة', value: APP_RELEASE_INFO.packageId },
    { labelAr: 'بيئة التشغيل', value: getRuntimeModeAr() },
    { labelAr: 'النظام والمتصفح', value: getBrowserAndOsSummary() },
    { labelAr: 'أبعاد الشاشة', value: screenSize },
    { labelAr: 'المنطقة الزمنية', value: timeZone },
    { labelAr: 'حالة الإشعارات', value: notifState },
    { labelAr: 'الاتصال', value: onlineState },
  ];
}

export function buildCopyableReleaseSummary(): string {
  const rows = collectDeviceAndBuildDetails();
  const lines = [
    `${APP_RELEASE_INFO.appNameAr} (${APP_RELEASE_INFO.appNameEn})`,
    `العنوان: ${APP_RELEASE_INFO.titleAr}`,
    '---',
    ...rows.map((r) => `${r.labelAr}: ${r.value}`),
  ];
  return lines.join('\n');
}

export async function copyTextWithFallback(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // fall through to textarea fallback
    }
  }
  if (typeof document === 'undefined') return false;
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
