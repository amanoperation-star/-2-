import React, { useState, useEffect, useRef } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle,
  RefreshCw,
  Sparkles,
  Volume2,
  Square,
  Play,
  Mic,
  Shield,
  Home,
  Settings,
  Sunrise,
  Moon,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Clock,
} from 'lucide-react';
import { DAILY_ADHIKAR } from '../utils/islamicData';
import { DhikrItem, PrayerTimeData, UserSettings } from '../types';
import {
  adhanPlayer,
  getAdhkarSourcesForPeriod,
  getAdhkarSourceLabel,
  resolveValidAdhkarReciterForPeriod,
  AudioPlayerState,
  ActiveAudioType,
} from '../utils/audioAdhan';
import {
  SHORT_ADHKAR_SHEIKHS,
  ShortAdhkarSheikhId,
  hasExactShortClipForSheikh,
  resolveShortDhikrClip,
} from '../utils/shortAdhkarAudio';
import { PostPrayerTasbihModal } from './PostPrayerTasbihModal';
import { loadJumuahSalawatProgress } from '../utils/jumuahData';
import { HisnAlMuslimSection } from './HisnAlMuslimSection';

interface AdhkarSectionProps {
  settings?: UserSettings;
  onUpdateSettings?: (newSettings: Partial<UserSettings>) => void;
  onNavigateHome?: () => void;
  prayerTimes?: PrayerTimeData;
  openSchedulePanel?: boolean;
  onOpenScheduledAdhkarModal?: (period: 'morning' | 'evening') => void;
}

const shiftTime24 = (
  baseTimeStr: string | undefined,
  offsetMinutes: number,
  fallback: string
): string => {
  if (!baseTimeStr || !baseTimeStr.includes(':')) return fallback;
  const [hRaw, mRaw] = baseTimeStr.split(':').map(Number);
  if (Number.isNaN(hRaw) || Number.isNaN(mRaw)) return fallback;
  const total = (((hRaw * 60 + mRaw + offsetMinutes) % (24 * 60)) + 24 * 60) % (24 * 60);
  const nh = Math.floor(total / 60);
  const nm = total % 60;
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
};

const formatTime12Ar = (timeStr?: string): string => {
  if (!timeStr || !timeStr.includes(':')) return '--:--';
  const [hRaw, mRaw] = timeStr.split(':').map(Number);
  if (Number.isNaN(hRaw) || Number.isNaN(mRaw)) return '--:--';
  const suffix = hRaw >= 12 ? 'م' : 'ص';
  const h12 = hRaw % 12 === 0 ? 12 : hRaw % 12;
  return `${h12.toString().padStart(2, '0')}:${mRaw.toString().padStart(2, '0')} ${suffix}`;
};

export const AdhkarSection: React.FC<AdhkarSectionProps> = ({
  settings,
  onUpdateSettings,
  onNavigateHome,
  prayerTimes,
  openSchedulePanel = false,
  onOpenScheduledAdhkarModal,
}) => {
  const [adhkarList] = useState<DhikrItem[]>(() =>
    DAILY_ADHIKAR.filter((item) => item.category !== 'after_prayer')
  );
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [activeTabMode, setActiveTabMode] = useState<'daily' | 'hisn'>('daily');
  const [activeCategory, setActiveCategory] = useState<'all' | 'morning' | 'evening'>(() =>
    new Date().getHours() >= 15 ? 'evening' : 'morning'
  );
  const [isSchedulePanelOpen, setIsSchedulePanelOpen] = useState<boolean>(openSchedulePanel);
  const [morningAdhkarEnabled, setMorningAdhkarEnabled] = useState<boolean>(
    settings?.morningAdhkarEnabled ?? true
  );
  const [eveningAdhkarEnabled, setEveningAdhkarEnabled] = useState<boolean>(
    settings?.eveningAdhkarEnabled ?? true
  );
  const [morningTime, setMorningTime] = useState<string>(settings?.morningAdhkarTime || '06:00');
  const [eveningTime, setEveningTime] = useState<string>(settings?.eveningAdhkarTime || '17:00');
  const [adhkarAutoPlayAudio, setAdhkarAutoPlayAudio] = useState<boolean>(
    settings?.adhkarAutoPlayAudio ?? true
  );
  const [galleryPeriodTab, setGalleryPeriodTab] = useState<'morning' | 'evening'>(() =>
    new Date().getHours() >= 15 ? 'evening' : 'morning'
  );
  const [previewingSchedulePeriod, setPreviewingSchedulePeriod] = useState<
    'morning' | 'evening' | null
  >(null);
  const [selectedMorningReciter, setSelectedMorningReciter] = useState<string>(() =>
    resolveValidAdhkarReciterForPeriod(
      settings?.morningAdhkarReciter || settings?.adhkarReciter,
      'morning',
      false
    )
  );
  const [selectedEveningReciter, setSelectedEveningReciter] = useState<string>(() =>
    resolveValidAdhkarReciterForPeriod(
      settings?.eveningAdhkarReciter || settings?.adhkarReciter,
      'evening',
      false
    )
  );
  const [audioMode, setAudioMode] = useState<'short' | 'full'>('short');
  const [selectedShortSheikh, setSelectedShortSheikh] = useState<ShortAdhkarSheikhId>(() => {
    if (typeof window === 'undefined') return 'rotate';
    const saved = localStorage.getItem('adhkar_short_sheikh') as ShortAdhkarSheikhId | null;
    if (saved && SHORT_ADHKAR_SHEIKHS.some((s) => s.id === saved)) {
      return saved;
    }
    localStorage.setItem('adhkar_short_sheikh', 'rotate');
    return 'rotate';
  });
  const [playerState, setPlayerState] = useState<AudioPlayerState>('idle');
  const [activeAudioType, setActiveAudioType] = useState<ActiveAudioType>('none');
  const [currentlyPlayingDhikrId, setCurrentlyPlayingDhikrId] = useState<string | null>(null);
  const [playingSheikhName, setPlayingSheikhName] = useState<string | null>(null);
  const [isSequentialShortPlaying, setIsSequentialShortPlaying] = useState<boolean>(false);
  const [isTasbihModalOpen, setIsTasbihModalOpen] = useState<boolean>(false);
  const [tasbihInitialPurpose, setTasbihInitialPurpose] = useState<'post_prayer' | 'jumuah_salawat'>(
    'jumuah_salawat'
  );
  const [salawatSummary, setSalawatSummary] = useState(() => loadJumuahSalawatProgress());
  const schedulePanelRef = useRef<HTMLDivElement | null>(null);

  const sequentialStateRef = useRef({
    active: false,
    currentId: null as string | null,
    items: [] as DhikrItem[],
    sheikhId: 'rotate' as ShortAdhkarSheikhId,
  });

  const isJumuahActive =
    new Date().getDay() === 5 ||
    (typeof window !== 'undefined' && localStorage.getItem('jumuah_preview_mode') === 'true');

  const baseFilteredAdhkar =
    activeCategory === 'all'
      ? adhkarList
      : adhkarList.filter(
          (item) => item.category === activeCategory || item.category === 'general'
        );

  // When a specific Sheikh is chosen, place cards recited by that Sheikh first
  // so changing the Sheikh in the dropdown immediately updates the top cards & playback order.
  const filteredAdhkar =
    selectedShortSheikh === 'rotate'
      ? baseFilteredAdhkar
      : [...baseFilteredAdhkar].sort((a, b) => {
          const aMatch = hasExactShortClipForSheikh(a.id, selectedShortSheikh) ? 0 : 1;
          const bMatch = hasExactShortClipForSheikh(b.id, selectedShortSheikh) ? 0 : 1;
          return aMatch - bMatch;
        });

  const matchingSheikhCardsCount =
    selectedShortSheikh === 'rotate'
      ? filteredAdhkar.length
      : filteredAdhkar.filter((it) => hasExactShortClipForSheikh(it.id, selectedShortSheikh)).length;

  useEffect(() => {
    sequentialStateRef.current.active = isSequentialShortPlaying;
    sequentialStateRef.current.currentId = currentlyPlayingDhikrId;
    sequentialStateRef.current.items = filteredAdhkar;
    sequentialStateRef.current.sheikhId = selectedShortSheikh;
  }, [isSequentialShortPlaying, currentlyPlayingDhikrId, filteredAdhkar, selectedShortSheikh]);

  useEffect(() => {
    const unsub = adhanPlayer.subscribe({
      onStateChange: (st, type) => {
        setPlayerState(st);
        setActiveAudioType(type);
        if (st === 'idle') {
          setPreviewingSchedulePeriod(null);
          if (!sequentialStateRef.current.active) {
            setCurrentlyPlayingDhikrId(null);
            setPlayingSheikhName(null);
          }
        }
      },
      onAdhkarEnded: () => {
        if (!sequentialStateRef.current.active) return;
        const list = sequentialStateRef.current.items;
        const idx = list.findIndex((it) => it.id === sequentialStateRef.current.currentId);
        const nextItem = idx >= 0 && idx + 1 < list.length ? list[idx + 1] : null;
        if (nextItem) {
          setCurrentlyPlayingDhikrId(nextItem.id);
          void adhanPlayer
            .playShortDhikrClip(nextItem.id, sequentialStateRef.current.sheikhId, nextItem.text)
            .then(({ sheikhNameAr }) => {
              setPlayingSheikhName(sheikhNameAr);
            });
        } else {
          setIsSequentialShortPlaying(false);
          setCurrentlyPlayingDhikrId(null);
          setPlayingSheikhName(null);
        }
      },
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (openSchedulePanel) {
      setActiveTabMode('daily');
      setIsSchedulePanelOpen(true);
    }
  }, [openSchedulePanel]);

  useEffect(() => {
    setMorningAdhkarEnabled(settings?.morningAdhkarEnabled ?? true);
    setEveningAdhkarEnabled(settings?.eveningAdhkarEnabled ?? true);
    setMorningTime(settings?.morningAdhkarTime || '06:00');
    setEveningTime(settings?.eveningAdhkarTime || '17:00');
    setAdhkarAutoPlayAudio(settings?.adhkarAutoPlayAudio ?? true);
  }, [
    settings?.morningAdhkarEnabled,
    settings?.eveningAdhkarEnabled,
    settings?.morningAdhkarTime,
    settings?.eveningAdhkarTime,
    settings?.adhkarAutoPlayAudio,
  ]);

  useEffect(() => {
    setSelectedMorningReciter(
      resolveValidAdhkarReciterForPeriod(
        settings?.morningAdhkarReciter || settings?.adhkarReciter,
        'morning',
        false
      )
    );
  }, [settings?.morningAdhkarReciter, settings?.adhkarReciter]);

  useEffect(() => {
    setSelectedEveningReciter(
      resolveValidAdhkarReciterForPeriod(
        settings?.eveningAdhkarReciter || settings?.adhkarReciter,
        'evening',
        false
      )
    );
  }, [settings?.eveningAdhkarReciter, settings?.adhkarReciter]);

  useEffect(() => {
    if (
      settings?.adhkarShortSheikh &&
      SHORT_ADHKAR_SHEIKHS.some((s) => s.id === settings.adhkarShortSheikh)
    ) {
      setSelectedShortSheikh(settings.adhkarShortSheikh as ShortAdhkarSheikhId);
    }
  }, [settings?.adhkarShortSheikh]);

  const getEffectiveFullPeriod = (): 'morning' | 'evening' => {
    if (activeCategory === 'evening') return 'evening';
    if (activeCategory === 'morning') return 'morning';
    return new Date().getHours() >= 15 ? 'evening' : 'morning';
  };

  const handleMorningReciterChange = (reciterId: string) => {
    const validId = resolveValidAdhkarReciterForPeriod(reciterId, 'morning', false);
    setSelectedMorningReciter(validId);
    if (onUpdateSettings) {
      onUpdateSettings({ morningAdhkarReciter: validId });
    }
    if (
      !currentlyPlayingDhikrId &&
      activeAudioType === 'adhkar' &&
      (playerState === 'playing' || playerState === 'loading') &&
      getEffectiveFullPeriod() === 'morning'
    ) {
      setPlayingSheikhName(getAdhkarSourceLabel(validId, 'morning'));
      adhanPlayer.playAdhkar(validId, 'أذكار الصباح المباركة', 'morning');
    }
  };

  const handleEveningReciterChange = (reciterId: string) => {
    const validId = resolveValidAdhkarReciterForPeriod(reciterId, 'evening', false);
    setSelectedEveningReciter(validId);
    if (onUpdateSettings) {
      onUpdateSettings({ eveningAdhkarReciter: validId });
    }
    if (
      !currentlyPlayingDhikrId &&
      activeAudioType === 'adhkar' &&
      (playerState === 'playing' || playerState === 'loading') &&
      getEffectiveFullPeriod() === 'evening'
    ) {
      setPlayingSheikhName(getAdhkarSourceLabel(validId, 'evening'));
      adhanPlayer.playAdhkar(validId, 'أذكار المساء المباركة', 'evening');
    }
  };

  const handleShortSheikhChange = (sheikhId: ShortAdhkarSheikhId) => {
    setSelectedShortSheikh(sheikhId);
    if (typeof window !== 'undefined') {
      localStorage.setItem('adhkar_short_sheikh', sheikhId);
    }
    if (onUpdateSettings) {
      onUpdateSettings({ adhkarShortSheikh: sheikhId });
    }

    // If short-clip audio is currently active on a card or sequential player,
    // immediately switch the active voice to the newly selected Sheikh.
    if (
      activeAudioType === 'adhkar' &&
      (playerState === 'playing' || playerState === 'loading') &&
      currentlyPlayingDhikrId
    ) {
      const nextList =
        sheikhId === 'rotate'
          ? baseFilteredAdhkar
          : [...baseFilteredAdhkar].sort((a, b) => {
              const aMatch = hasExactShortClipForSheikh(a.id, sheikhId) ? 0 : 1;
              const bMatch = hasExactShortClipForSheikh(b.id, sheikhId) ? 0 : 1;
              return aMatch - bMatch;
            });

      const currentItem = nextList.find((it) => it.id === currentlyPlayingDhikrId);
      const targetItem =
        currentItem && (sheikhId === 'rotate' || hasExactShortClipForSheikh(currentItem.id, sheikhId))
          ? currentItem
          : nextList[0];

      if (targetItem) {
        setCurrentlyPlayingDhikrId(targetItem.id);
        void adhanPlayer
          .playShortDhikrClip(targetItem.id, sheikhId, targetItem.text)
          .then(({ sheikhNameAr }) => {
            setPlayingSheikhName(sheikhNameAr);
          });
      }
    }
  };

  const handleIncrement = (id: string, maxCount: number) => {
    adhanPlayer.playChime();
    setCounts((prev) => {
      const current = prev[id] || 0;
      if (current < maxCount) {
        return { ...prev, [id]: current + 1 };
      }
      return prev;
    });
  };

  const handleReset = (id: string) => {
    setCounts((prev) => ({ ...prev, [id]: 0 }));
  };

  const handleToggleFullAdhkarAudio = () => {
    setIsSequentialShortPlaying(false);
    setCurrentlyPlayingDhikrId(null);
    if (
      (playerState === 'playing' || playerState === 'loading') &&
      activeAudioType === 'adhkar' &&
      !currentlyPlayingDhikrId
    ) {
      adhanPlayer.stop();
      setPlayingSheikhName(null);
    } else {
      const period = getEffectiveFullPeriod();
      const targetReciter =
        period === 'evening' ? selectedEveningReciter : selectedMorningReciter;
      const sampleText =
        period === 'evening' ? 'أذكار المساء المباركة' : 'أذكار الصباح المباركة';
      setPlayingSheikhName(getAdhkarSourceLabel(targetReciter, period));
      adhanPlayer.playAdhkar(targetReciter, sampleText, period);
    }
  };

  const handleToggleSequentialShortAudio = () => {
    if (isSequentialShortPlaying && (playerState === 'playing' || playerState === 'loading')) {
      setIsSequentialShortPlaying(false);
      setCurrentlyPlayingDhikrId(null);
      setPlayingSheikhName(null);
      adhanPlayer.stop();
      return;
    }
    const firstItem = filteredAdhkar[0];
    if (!firstItem) return;
    setIsSequentialShortPlaying(true);
    setCurrentlyPlayingDhikrId(firstItem.id);
    void adhanPlayer
      .playShortDhikrClip(firstItem.id, selectedShortSheikh, firstItem.text)
      .then(({ sheikhNameAr }) => {
        setPlayingSheikhName(sheikhNameAr);
      });
  };

  const handlePlayIndividualDhikr = (item: DhikrItem) => {
    setIsSequentialShortPlaying(false);
    if (
      currentlyPlayingDhikrId === item.id &&
      (playerState === 'playing' || playerState === 'loading') &&
      activeAudioType === 'adhkar'
    ) {
      adhanPlayer.stop();
      setCurrentlyPlayingDhikrId(null);
      setPlayingSheikhName(null);
    } else {
      setCurrentlyPlayingDhikrId(item.id);
      void adhanPlayer
        .playShortDhikrClip(item.id, selectedShortSheikh, item.text)
        .then(({ sheikhNameAr }) => {
          setPlayingSheikhName(sheikhNameAr);
        });
    }
  };

  const completedItemsCount = filteredAdhkar.filter(
    (item) => (counts[item.id] || 0) >= item.count
  ).length;
  const totalRepsTarget = filteredAdhkar.reduce((sum, item) => sum + item.count, 0);
  const completedRepsCount = filteredAdhkar.reduce(
    (sum, item) => sum + Math.min(counts[item.id] || 0, item.count),
    0
  );
  const overallProgressPercent =
    totalRepsTarget > 0 ? Math.round((completedRepsCount / totalRepsTarget) * 100) : 0;

  const handleResetCategory = () => {
    setCounts((prev) => {
      const next = { ...prev };
      for (const item of filteredAdhkar) {
        next[item.id] = 0;
      }
      return next;
    });
  };

  const morningSources = getAdhkarSourcesForPeriod('morning', false);
  const eveningSources = getAdhkarSourcesForPeriod('evening', false);
  const currentMorningReciterLabel = getAdhkarSourceLabel(selectedMorningReciter, 'morning');
  const currentEveningReciterLabel = getAdhkarSourceLabel(selectedEveningReciter, 'evening');
  const currentShortSheikhInfo =
    SHORT_ADHKAR_SHEIKHS.find((s) => s.id === selectedShortSheikh) || SHORT_ADHKAR_SHEIKHS[0];

  const getCategoryLabel = (category: DhikrItem['category']) => {
    switch (category) {
      case 'morning':
        return 'أذكار الصباح';
      case 'evening':
        return 'أذكار المساء';
      default:
        return 'ذكر عام';
    }
  };

  const morningPresets = [
    {
      id: 'after_fajr',
      label: 'بعد الفجر بـ ١٥ د',
      time: shiftTime24(prayerTimes?.fajr, 15, '05:30'),
    },
    {
      id: 'at_sunrise',
      label: 'عند الشروق',
      time: shiftTime24(prayerTimes?.sunrise, 0, '06:15'),
    },
    {
      id: 'after_sunrise',
      label: 'بعد الشروق بـ ١٥ د',
      time: shiftTime24(prayerTimes?.sunrise, 15, '06:30'),
    },
    {
      id: 'default_morning',
      label: '٠٦:٠٠ ص (افتراضي)',
      time: '06:00',
    },
  ];

  const eveningPresets = [
    {
      id: 'after_asr',
      label: 'بعد العصر بـ ٣٠ د',
      time: shiftTime24(prayerTimes?.asr, 30, '15:45'),
    },
    {
      id: 'before_maghrib',
      label: 'قبل المغرب بـ ٣٠ د',
      time: shiftTime24(prayerTimes?.maghrib, -30, '17:00'),
    },
    {
      id: 'at_maghrib',
      label: 'عند المغرب',
      time: shiftTime24(prayerTimes?.maghrib, 0, '17:30'),
    },
    {
      id: 'default_evening',
      label: '٠٥:٠٠ م (افتراضي)',
      time: '17:00',
    },
  ];

  const handleToggleScheduleAudioPreview = (period: 'morning' | 'evening', reciterId: string) => {
    setIsSequentialShortPlaying(false);
    setCurrentlyPlayingDhikrId(null);
    if (
      (playerState === 'playing' || playerState === 'loading') &&
      activeAudioType === 'adhkar' &&
      previewingSchedulePeriod === period
    ) {
      adhanPlayer.stop();
      setPreviewingSchedulePeriod(null);
      setPlayingSheikhName(null);
    } else {
      setPreviewingSchedulePeriod(period);
      setPlayingSheikhName(getAdhkarSourceLabel(reciterId, period));
      const label = period === 'morning' ? 'أذكار الصباح المباركة' : 'أذكار المساء المباركة';
      adhanPlayer.playAdhkar(reciterId, label, period);
    }
  };

  const handleResetAdhkarDefaults = () => {
    setMorningAdhkarEnabled(true);
    setEveningAdhkarEnabled(true);
    setMorningTime('06:00');
    setEveningTime('17:00');
    setAdhkarAutoPlayAudio(true);
    setSelectedMorningReciter('alafasy_adhkar');
    setSelectedEveningReciter('alafasy_adhkar');
    setSelectedShortSheikh('rotate');
    if (typeof window !== 'undefined') {
      localStorage.setItem('adhkar_short_sheikh', 'rotate');
    }
    onUpdateSettings?.({
      morningAdhkarEnabled: true,
      eveningAdhkarEnabled: true,
      morningAdhkarTime: '06:00',
      eveningAdhkarTime: '17:00',
      adhkarAutoPlayAudio: true,
      adhkarReciter: 'alafasy_adhkar',
      morningAdhkarReciter: 'alafasy_adhkar',
      eveningAdhkarReciter: 'alafasy_adhkar',
      adhkarShortSheikh: 'rotate',
    });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5 animate-fade-in">
      <PostPrayerTasbihModal
        isOpen={isTasbihModalOpen}
        onClose={() => setIsTasbihModalOpen(false)}
        prayerNameAr={isJumuahActive ? 'الجمعة' : 'الصلاة'}
        isJumuahMode={isJumuahActive}
        initialPurpose={tasbihInitialPurpose}
        onSalawatProgressChange={(count, target) =>
          setSalawatSummary((prev) => ({ ...prev, count, target }))
        }
      />

      {/* Top Header Card — Mobile-Safe Royal Emerald & Gold Mihrab */}
      <div
        style={{
          background: 'linear-gradient(145deg, #0E231C 0%, #06130F 100%)',
          border: '1px solid rgba(212, 175, 55, 0.35)',
        }}
        className="theme-keep-light relative overflow-hidden rounded-[26px] p-4 sm:p-6 shadow-[0_16px_42px_rgba(0,0,0,0.45)] space-y-4"
      >
        <div
          className="pointer-events-none absolute -top-12 -left-12 w-44 h-44 rounded-full bg-[#D4AF37]/10 blur-2xl"
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-center justify-between gap-2 flex-wrap">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#10B981]">
            <BookOpen className="w-4 h-4 shrink-0" />
            <span className="truncate">حصن المسلم وأذكار الصباح والمساء</span>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={() => {
                setActiveTabMode('daily');
                setIsSchedulePanelOpen((prev) => !prev);
              }}
              aria-expanded={isSchedulePanelOpen}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl border font-bold text-xs shadow-sm transition-all flex items-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D884] ${
                isSchedulePanelOpen
                  ? 'bg-[#07382E] border-[#F3D06B] text-[#F3D06B]'
                  : 'bg-[#040D0A]/85 border-[#D4AF37]/40 hover:border-[#F3D06B] text-[#F3D06B]'
              }`}
              title="ضبط مواعيد أذكار الصباح والمساء والقارئ المفضل"
            >
              <Settings className="w-3.5 h-3.5 shrink-0" />
              <span>مواعيد وقراء الصباح والمساء</span>
              <span className="hidden sm:inline font-mono text-[10px] text-emerald-300 opacity-90">
                ({morningAdhkarEnabled ? formatTime12Ar(morningTime) : 'متوقف'} ·{' '}
                {eveningAdhkarEnabled ? formatTime12Ar(eveningTime) : 'متوقف'})
              </span>
              {isSchedulePanelOpen ? (
                <ChevronUp className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 shrink-0" />
              )}
            </button>

            {onNavigateHome && (
              <button
                type="button"
                onClick={onNavigateHome}
                style={{
                  background: 'linear-gradient(135deg, #F3D06B 0%, #D4AF37 100%)',
                }}
                className="min-h-[44px] px-3.5 py-2 rounded-xl text-[#060B09] font-extrabold text-xs shadow-sm hover:brightness-105 active:scale-95 transition-all flex items-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D884]"
                title="العودة السريعة إلى الصفحة الرئيسية (المواقيت)"
              >
                <Home className="w-3.5 h-3.5 shrink-0" />
                <span>الرئيسية</span>
              </button>
            )}
          </div>
        </div>

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-white font-amiri text-right">
            الأذكار اليومية وموسوعة حصن المسلم
          </h2>

          {/* Mobile-Safe 2-Column Tab Switcher (Never overflows horizontally) */}
          <div className="grid grid-cols-2 gap-1.5 bg-[#040D0A] p-1.5 rounded-2xl border border-[#D4AF37]/25 w-full lg:w-auto shrink-0">
            <button
              type="button"
              onClick={() => setActiveTabMode('daily')}
              className={`min-h-[44px] px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeTabMode === 'daily'
                  ? 'bg-gradient-to-l from-[#10B981] to-[#059669] text-[#03120E] shadow-md font-extrabold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>الأذكار اليومية</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTabMode('hisn')}
              className={`min-h-[44px] px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeTabMode === 'hisn'
                  ? 'bg-gradient-to-l from-[#10B981] to-[#059669] text-[#03120E] shadow-md font-extrabold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Shield className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>حصن المسلم</span>
            </button>
          </div>
        </div>
      </div>

      {activeTabMode === 'hisn' ? (
        <HisnAlMuslimSection />
      ) : (
        <div className="theme-keep-light space-y-5">
          {/* Integrated Collapsible Morning & Evening Adhkar Schedule & Reciters Panel */}
          {isSchedulePanelOpen && (
            <div
              ref={schedulePanelRef}
              dir="rtl"
              style={{
                background: 'linear-gradient(155deg, #071E17 0%, #04120D 100%)',
                border: '1px solid rgba(207, 166, 50, 0.42)',
              }}
              className="rounded-[24px] p-4 sm:p-6 shadow-[0_16px_42px_rgba(0,0,0,0.45)] space-y-5 text-right animate-fade-in"
            >
              <div className="flex items-center justify-between flex-wrap gap-3 pb-3 border-b border-[#CFA632]/20">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#F6D884] to-[#CFA632] flex items-center justify-center text-[#04120D] shadow-lg shrink-0">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg sm:text-xl font-bold font-amiri text-[#F6D884]">
                      ❖ مواعيد وإعدادات أذكار الصباح والمساء ❖
                    </h3>
                    <p className="text-xs text-slate-300">
                      اضبط توقيت التنبيه وقارئ الصباح وقارئ المساء بشكل مستقل — تُحفظ التغييرات تلقائياً وفورياً
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={handleResetAdhkarDefaults}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#04120D] border border-[#CFA632]/40 text-[#F6D884] hover:bg-[#0A241C] text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D884]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>استعادة الافتراضي</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsSchedulePanelOpen(false)}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#04120D] border border-[#34D399]/35 text-[#34D399] hover:bg-[#0A241C] text-xs font-bold flex items-center gap-1 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D884]"
                  >
                    <ChevronUp className="w-4 h-4" />
                    <span>طي اللوحة</span>
                  </button>
                </div>
              </div>

              {/* Morning & Evening Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Morning Card */}
                <div className="p-4 sm:p-5 rounded-2xl bg-[#04120D]/85 border border-[#CFA632]/35 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-[#CFA632]/45 flex items-center justify-center text-[#F6D884] shrink-0">
                        <Sunrise className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-base font-bold text-[#F6D884] font-amiri">أذكار الصباح</h4>
                        <span className="text-[11px] text-slate-300 tabular-nums">
                          {morningAdhkarEnabled ? `مفعّلة · ${formatTime12Ar(morningTime)}` : 'متوقفة مؤقتاً'}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={morningAdhkarEnabled}
                      aria-label="تفعيل تنبيه أذكار الصباح"
                      onClick={() => {
                        const next = !morningAdhkarEnabled;
                        setMorningAdhkarEnabled(next);
                        onUpdateSettings?.({ morningAdhkarEnabled: next });
                      }}
                      className={`relative w-12 h-7 rounded-full transition-colors shrink-0 border cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D884] ${
                        morningAdhkarEnabled
                          ? 'bg-[#34D399] border-emerald-300'
                          : 'bg-slate-800 border-slate-600'
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                          morningAdhkarEnabled ? 'left-1' : 'right-1'
                        }`}
                      />
                    </button>
                  </div>

                  <div className={`space-y-3 transition-opacity ${morningAdhkarEnabled ? 'opacity-100' : 'opacity-50 pointer-events-none'}`}>
                    <label className="block space-y-1.5">
                      <span className="text-xs font-bold text-slate-200 flex items-center justify-between">
                        <span>وقت التنبيه والتشغيل الصباحي:</span>
                        <span className="font-mono tabular-nums text-[#F6D884]">{formatTime12Ar(morningTime)}</span>
                      </span>
                      <input
                        type="time"
                        dir="ltr"
                        value={morningTime}
                        onChange={(e) => {
                          const val = e.target.value || '06:00';
                          setMorningTime(val);
                          onUpdateSettings?.({ morningAdhkarTime: val });
                        }}
                        className="w-full min-h-[44px] bg-[#071E17] border border-[#CFA632]/40 rounded-xl px-4 py-2 text-sm font-mono font-bold text-white focus:outline-none focus:border-[#F6D884]"
                      />
                    </label>

                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold text-[#F6D884]">اختصارات سريعة حسب مواقيت اليوم:</div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {morningPresets.map((preset) => {
                          const active = morningTime === preset.time;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => {
                                setMorningTime(preset.time);
                                onUpdateSettings?.({ morningAdhkarTime: preset.time });
                              }}
                              className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-[11px] font-bold transition-all text-right flex items-center justify-between gap-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D884] ${
                                active
                                  ? 'bg-[#0A241C] border-[#F6D884] text-[#F6D884]'
                                  : 'bg-[#071E17] border-[#CFA632]/20 text-slate-300 hover:border-[#CFA632]/50'
                              }`}
                            >
                              <span className="truncate">{preset.label}</span>
                              <span className="font-mono tabular-nums text-[10px] opacity-80 shrink-0">{preset.time}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <label className="block space-y-1.5">
                      <span className="text-[11px] font-bold text-[#F6D884] block">
                        الشيخ القارئ لأذكار الصباح:
                      </span>
                      <select
                        value={selectedMorningReciter}
                        onChange={(e) => handleMorningReciterChange(e.target.value)}
                        className="w-full min-h-[44px] bg-[#071E17] border border-[#CFA632]/35 rounded-xl px-3 py-2 text-xs text-slate-100 font-semibold focus:outline-none focus:border-[#F6D884] text-right cursor-pointer"
                      >
                        {morningSources.map((src) => (
                          <option key={src.id} value={src.id}>
                            {src.morningLabelAr || src.nameAr}
                          </option>
                        ))}
                      </select>
                    </label>

                    <div className="flex flex-col sm:flex-row gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleScheduleAudioPreview('morning', selectedMorningReciter)}
                        className={`flex-1 min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D884] ${
                          (playerState === 'playing' || playerState === 'loading') &&
                          activeAudioType === 'adhkar' &&
                          previewingSchedulePeriod === 'morning'
                            ? 'bg-rose-600 border-rose-500 text-white'
                            : 'bg-[#0A241C] border-[#CFA632]/40 text-[#F6D884] hover:bg-[#0E3126]'
                        }`}
                      >
                        {(playerState === 'playing' || playerState === 'loading') &&
                        activeAudioType === 'adhkar' &&
                        previewingSchedulePeriod === 'morning' ? (
                          <>
                            <Square className="w-3.5 h-3.5 fill-current" />
                            <span>إيقاف الصباح</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>استماع للصباح</span>
                          </>
                        )}
                      </button>

                      {onOpenScheduledAdhkarModal && (
                        <button
                          type="button"
                          onClick={() => onOpenScheduledAdhkarModal('morning')}
                          className="min-h-[44px] px-3 py-2 rounded-xl border border-[#F6D884]/50 bg-[#0A241C] hover:bg-[#0E3126] text-[#F6D884] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D884]"
                        >
                          <Sparkles className="w-3.5 h-3.5 shrink-0" />
                          <span>معاينة النافذة</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Evening Card */}
                <div className="p-4 sm:p-5 rounded-2xl bg-[#04120D]/85 border border-[#CFA632]/35 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-400/40 flex items-center justify-center text-sky-300 shrink-0">
                        <Moon className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-base font-bold text-[#F6D884] font-amiri">أذكار المساء</h4>
                        <span className="text-[11px] text-slate-300 tabular-nums">
                          {eveningAdhkarEnabled ? `مفعّلة · ${formatTime12Ar(eveningTime)}` : 'متوقفة مؤقتاً'}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={eveningAdhkarEnabled}
                      aria-label="تفعيل تنبيه أذكار المساء"
                      onClick={() => {
                        const next = !eveningAdhkarEnabled;
                        setEveningAdhkarEnabled(next);
                        onUpdateSettings?.({ eveningAdhkarEnabled: next });
                      }}
                      className={`relative w-12 h-7 rounded-full transition-colors shrink-0 border cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D884] ${
                        eveningAdhkarEnabled
                          ? 'bg-[#34D399] border-emerald-300'
                          : 'bg-slate-800 border-slate-600'
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                          eveningAdhkarEnabled ? 'left-1' : 'right-1'
                        }`}
                      />
                    </button>
                  </div>

                  <div className={`space-y-3 transition-opacity ${eveningAdhkarEnabled ? 'opacity-100' : 'opacity-50 pointer-events-none'}`}>
                    <label className="block space-y-1.5">
                      <span className="text-xs font-bold text-slate-200 flex items-center justify-between">
                        <span>وقت التنبيه والتشغيل المسائي:</span>
                        <span className="font-mono tabular-nums text-[#F6D884]">{formatTime12Ar(eveningTime)}</span>
                      </span>
                      <input
                        type="time"
                        dir="ltr"
                        value={eveningTime}
                        onChange={(e) => {
                          const val = e.target.value || '17:00';
                          setEveningTime(val);
                          onUpdateSettings?.({ eveningAdhkarTime: val });
                        }}
                        className="w-full min-h-[44px] bg-[#071E17] border border-[#CFA632]/40 rounded-xl px-4 py-2 text-sm font-mono font-bold text-white focus:outline-none focus:border-[#F6D884]"
                      />
                    </label>

                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold text-[#F6D884]">اختصارات سريعة حسب مواقيت اليوم:</div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {eveningPresets.map((preset) => {
                          const active = eveningTime === preset.time;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => {
                                setEveningTime(preset.time);
                                onUpdateSettings?.({ eveningAdhkarTime: preset.time });
                              }}
                              className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-[11px] font-bold transition-all text-right flex items-center justify-between gap-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D884] ${
                                active
                                  ? 'bg-[#0A241C] border-[#F6D884] text-[#F6D884]'
                                  : 'bg-[#071E17] border-[#CFA632]/20 text-slate-300 hover:border-[#CFA632]/50'
                              }`}
                            >
                              <span className="truncate">{preset.label}</span>
                              <span className="font-mono tabular-nums text-[10px] opacity-80 shrink-0">{preset.time}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <label className="block space-y-1.5">
                      <span className="text-[11px] font-bold text-sky-300 block">
                        الشيخ القارئ لأذكار المساء:
                      </span>
                      <select
                        value={selectedEveningReciter}
                        onChange={(e) => handleEveningReciterChange(e.target.value)}
                        className="w-full min-h-[44px] bg-[#071E17] border border-[#CFA632]/35 rounded-xl px-3 py-2 text-xs text-slate-100 font-semibold focus:outline-none focus:border-[#F6D884] text-right cursor-pointer"
                      >
                        {eveningSources.map((src) => (
                          <option key={src.id} value={src.id}>
                            {src.eveningLabelAr || src.nameAr}
                          </option>
                        ))}
                      </select>
                    </label>

                    <div className="flex flex-col sm:flex-row gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleScheduleAudioPreview('evening', selectedEveningReciter)}
                        className={`flex-1 min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D884] ${
                          (playerState === 'playing' || playerState === 'loading') &&
                          activeAudioType === 'adhkar' &&
                          previewingSchedulePeriod === 'evening'
                            ? 'bg-rose-600 border-rose-500 text-white'
                            : 'bg-[#0A241C] border-[#CFA632]/40 text-[#F6D884] hover:bg-[#0E3126]'
                        }`}
                      >
                        {(playerState === 'playing' || playerState === 'loading') &&
                        activeAudioType === 'adhkar' &&
                        previewingSchedulePeriod === 'evening' ? (
                          <>
                            <Square className="w-3.5 h-3.5 fill-current" />
                            <span>إيقاف المساء</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>استماع للمساء</span>
                          </>
                        )}
                      </button>

                      {onOpenScheduledAdhkarModal && (
                        <button
                          type="button"
                          onClick={() => onOpenScheduledAdhkarModal('evening')}
                          className="min-h-[44px] px-3 py-2 rounded-xl border border-sky-400/50 bg-[#072b38] hover:bg-[#0b3c4d] text-sky-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D884]"
                        >
                          <Sparkles className="w-3.5 h-3.5 shrink-0" />
                          <span>معاينة النافذة</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Auto-Play Toggle */}
              <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-[#04120D]/85 border border-[#CFA632]/25">
                <div className="space-y-0.5 text-right">
                  <div className="text-xs sm:text-sm font-bold text-white">
                    تشغيل التلاوة الصوتية تلقائياً عند حلول وقت الأذكار
                  </div>
                  <div className="text-[11px] text-slate-300">
                    عند الإيقاف، يظهر إشعار وبطاقة تنبيه فقط في الموعد المحدد دون تشغيل الصوت تلقائياً
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={adhkarAutoPlayAudio}
                  aria-label="تشغيل التلاوة الصوتية تلقائياً عند حلول وقت الأذكار"
                  onClick={() => {
                    const next = !adhkarAutoPlayAudio;
                    setAdhkarAutoPlayAudio(next);
                    onUpdateSettings?.({ adhkarAutoPlayAudio: next });
                  }}
                  className={`relative w-12 h-7 rounded-full transition-colors shrink-0 border cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D884] ${
                    adhkarAutoPlayAudio
                      ? 'bg-[#34D399] border-emerald-300'
                      : 'bg-slate-800 border-slate-600'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                      adhkarAutoPlayAudio ? 'left-1' : 'right-1'
                    }`}
                  />
                </button>
              </div>

              {/* Independent Morning & Evening Full Wird Sheikhs Catalog */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[#04120D]/85 border border-[#CFA632]/30 space-y-3.5">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <h4 className="text-sm sm:text-base font-bold text-[#F6D884] font-amiri">
                      كتالوج شيوخ الوِرد الكامل (اختيار مستقل للصباح والمساء)
                    </h4>
                    <div className="text-[11px] text-slate-300 flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                      <span>
                        الصباح: <strong className="text-[#34D399]">{currentMorningReciterLabel}</strong>
                      </span>
                      <span aria-hidden="true" className="text-[#CFA632]/50">·</span>
                      <span>
                        المساء: <strong className="text-sky-300">{currentEveningReciterLabel}</strong>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5 bg-[#071E17] p-1.5 rounded-2xl border border-[#CFA632]/25">
                  <button
                    type="button"
                    onClick={() => setGalleryPeriodTab('morning')}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D884] ${
                      galleryPeriodTab === 'morning'
                        ? 'bg-gradient-to-l from-[#F6D884] to-[#CFA632] text-[#04120D] font-extrabold shadow-sm'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Sunrise className="w-4 h-4 shrink-0" />
                    <span>شيوخ أذكار الصباح</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setGalleryPeriodTab('evening')}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D884] ${
                      galleryPeriodTab === 'evening'
                        ? 'bg-gradient-to-l from-[#34D399] to-[#059669] text-[#04120D] font-extrabold shadow-sm'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Moon className="w-4 h-4 shrink-0" />
                    <span>شيوخ أذكار المساء</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(galleryPeriodTab === 'evening' ? eveningSources : morningSources).map((reciter) => {
                    const activeId =
                      galleryPeriodTab === 'evening' ? selectedEveningReciter : selectedMorningReciter;
                    const isSelected = activeId === reciter.id;
                    const displayName =
                      galleryPeriodTab === 'evening'
                        ? reciter.eveningLabelAr || reciter.nameAr
                        : reciter.morningLabelAr || reciter.nameAr;
                    return (
                      <button
                        key={`${galleryPeriodTab}-${reciter.id}`}
                        type="button"
                        onClick={() =>
                          galleryPeriodTab === 'evening'
                            ? handleEveningReciterChange(reciter.id)
                            : handleMorningReciterChange(reciter.id)
                        }
                        className={`min-h-[48px] p-3 rounded-xl border text-right transition-all flex items-center justify-between gap-2.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D884] ${
                          isSelected
                            ? 'bg-gradient-to-br from-[#0A241C] to-[#061812] border-[#F6D884] ring-1 ring-[#CFA632]/45'
                            : 'bg-[#071E17] border-[#CFA632]/20 hover:border-[#CFA632]/50'
                        }`}
                      >
                        <span className="text-xs font-bold text-slate-100 leading-snug">{displayName}</span>
                        <span
                          className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                            isSelected ? 'border-[#F6D884] bg-[#F6D884]/25' : 'border-slate-600'
                          }`}
                        >
                          {isSelected && <span className="w-2 h-2 rounded-full bg-[#F6D884]" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Unified Sleek Mihrab Console: Category Filter + Daily Progress + Sheikh Audio Player */}
          <div
            style={{
              background: 'linear-gradient(155deg, #0D201A 0%, #07130F 100%)',
              border: '1px solid rgba(212, 175, 55, 0.3)',
            }}
            className="rounded-[24px] p-4 sm:p-5 shadow-[0_14px_38px_rgba(0,0,0,0.4)] space-y-4"
          >
            {/* Row 1: 3-Column Segmented Categories (Zero clipping on mobile) */}
            <div className="grid grid-cols-3 gap-1.5 bg-[#040D0A] p-1.5 rounded-2xl border border-[#D4AF37]/20">
              {[
                { key: 'morning' as const, label: 'أذكار الصباح' },
                { key: 'evening' as const, label: 'أذكار المساء' },
                { key: 'all' as const, label: 'جميع الأذكار' },
              ].map((tab) => {
                const isActive = activeCategory === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveCategory(tab.key)}
                    className={`min-h-[42px] px-2 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 whitespace-nowrap truncate cursor-pointer ${
                      isActive
                        ? 'bg-gradient-to-l from-[#F3D06B] to-[#D4AF37] text-[#060B09] shadow-sm font-extrabold'
                        : 'text-slate-300 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Row 2: Daily Progress Strip */}
            <div className="space-y-2 px-0.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-right">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm text-slate-300">
                  <span className="font-bold text-white">الإنجاز اليومي</span>
                  <span aria-hidden="true" className="text-[#D4AF37]/50">
                    ·
                  </span>
                  <span className="tabular-nums">
                    اكتمل <strong className="text-[#F3D06B] font-bold">{completedItemsCount}</strong> من{' '}
                    <strong className="text-white font-bold">{filteredAdhkar.length}</strong>
                  </span>
                  <span aria-hidden="true" className="text-[#D4AF37]/50">
                    ·
                  </span>
                  <span className="tabular-nums text-slate-400">
                    {completedRepsCount} / {totalRepsTarget} تسبيحة
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  {completedRepsCount > 0 && (
                    <button
                      type="button"
                      onClick={handleResetCategory}
                      className="px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      تصفير القسم
                    </button>
                  )}
                  <span
                    className={`text-sm font-extrabold tabular-nums ${
                      overallProgressPercent === 100 ? 'text-[#10B981]' : 'text-[#F3D06B]'
                    }`}
                  >
                    {overallProgressPercent}%
                  </span>
                </div>
              </div>

              <div
                className="w-full h-2 rounded-full bg-[#040D0A] border border-[#D4AF37]/15 overflow-hidden"
                role="progressbar"
                aria-valuenow={overallProgressPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="نسبة إنجاز الأذكار اليومية"
              >
                <div
                  className={`h-full rounded-full transition-all duration-300 ease-out ${
                    overallProgressPercent === 100
                      ? 'bg-[#10B981]'
                      : 'bg-gradient-to-l from-[#10B981] via-[#34D399] to-[#F3D06B]'
                  }`}
                  style={{ width: `${overallProgressPercent}%` }}
                />
              </div>
            </div>

            {/* Row 3: Real Sheikh Audio Console (Short Clips per Dhikr OR Full Wird) */}
            <div className="pt-3 border-t border-[#D4AF37]/15 space-y-3">
              {/* Compact 2-Mode Audio Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#040D0A] border border-[#D4AF37]/20">
                  <button
                    type="button"
                    onClick={() => setAudioMode('short')}
                    className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                      audioMode === 'short'
                        ? 'bg-[#10B981] text-[#03120E] font-extrabold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    مقاطع قصيرة (بصوت المشايخ)
                  </button>
                  <button
                    type="button"
                    onClick={() => setAudioMode('full')}
                    className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                      audioMode === 'full'
                        ? 'bg-[#10B981] text-[#03120E] font-extrabold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    الوِرد الكامل
                  </button>
                </div>

                {playingSheikhName && (playerState === 'playing' || playerState === 'loading') && activeAudioType === 'adhkar' && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#10B981]/15 border border-[#10B981]/45 text-[11px] font-bold text-[#10B981]">
                    <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
                    <span>يُتلى الآن: {playingSheikhName}</span>
                  </span>
                )}
              </div>

              {audioMode === 'short' ? (
                <div className="space-y-2">
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-[#040D0A] border border-[#D4AF37]/30 flex items-center justify-center shrink-0">
                        <Mic className="w-4 h-4 text-[#F3D06B]" />
                      </div>
                      <select
                        value={selectedShortSheikh}
                        onChange={(e) =>
                          handleShortSheikhChange(e.target.value as ShortAdhkarSheikhId)
                        }
                        aria-label="اختيار الشيخ للمقاطع القصيرة"
                        className="flex-1 min-w-0 min-h-[44px] bg-[#040D0A] border border-[#D4AF37]/30 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-100 font-semibold focus:outline-none focus:border-[#F3D06B] text-right cursor-pointer"
                      >
                        {SHORT_ADHKAR_SHEIKHS.map((sh) => (
                          <option key={sh.id} value={sh.id}>
                            {sh.nameAr}
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={handleToggleSequentialShortAudio}
                      style={
                        isSequentialShortPlaying &&
                        (playerState === 'playing' || playerState === 'loading')
                          ? undefined
                          : {
                              background:
                                'linear-gradient(135deg, #F3D06B 0%, #D4AF37 55%, #B89124 100%)',
                            }
                      }
                      className={`min-h-[44px] flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-extrabold text-xs sm:text-sm transition-all duration-200 shrink-0 whitespace-nowrap cursor-pointer active:scale-[0.98] ${
                        isSequentialShortPlaying &&
                        (playerState === 'playing' || playerState === 'loading')
                          ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-md ring-2 ring-rose-400/35'
                          : 'text-[#060B09] shadow-[0_6px_18px_rgba(212,175,55,0.22)] hover:brightness-105'
                      }`}
                    >
                      {isSequentialShortPlaying &&
                      (playerState === 'playing' || playerState === 'loading') ? (
                        <>
                          <Square className="w-3.5 h-3.5 fill-current shrink-0" />
                          <span>إيقاف المقاطع</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                          <span>تشغيل المقاطع القصيرة</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="text-[11px] text-slate-300 text-right leading-relaxed px-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                    <span className="text-[#F3D06B] font-bold">
                      {currentShortSheikhInfo.nameAr}
                    </span>
                    <span aria-hidden="true" className="text-[#D4AF37]/50">
                      ·
                    </span>
                    <span className="text-slate-400">
                      {selectedShortSheikh === 'rotate'
                        ? currentShortSheikhInfo.subtitleAr
                        : `متاح بصوته في ${matchingSheikhCardsCount} من ${filteredAdhkar.length} ذكر (تظهر في المقدمة)`}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {activeCategory === 'all' ? (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <div
                            className="w-10 h-10 rounded-xl bg-[#040D0A] border border-amber-400/35 flex items-center justify-center shrink-0"
                            title="قارئ أذكار الصباح"
                          >
                            <Sunrise className="w-4 h-4 text-[#F3D06B]" />
                          </div>
                          <div className="flex-1 min-w-0 space-y-1">
                            <span className="block text-[10px] font-bold text-[#F3D06B] text-right">
                              قارئ أذكار الصباح
                            </span>
                            <select
                              value={selectedMorningReciter}
                              onChange={(e) => handleMorningReciterChange(e.target.value)}
                              aria-label="اختيار قارئ أذكار الصباح"
                              className="w-full min-w-0 min-h-[44px] bg-[#040D0A] border border-[#D4AF37]/30 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-100 font-semibold focus:outline-none focus:border-[#F3D06B] text-right cursor-pointer"
                            >
                              {morningSources.map((src) => (
                                <option key={src.id} value={src.id}>
                                  {src.morningLabelAr || src.nameAr}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 min-w-0">
                          <div
                            className="w-10 h-10 rounded-xl bg-[#040D0A] border border-sky-400/35 flex items-center justify-center shrink-0"
                            title="قارئ أذكار المساء"
                          >
                            <Moon className="w-4 h-4 text-sky-300" />
                          </div>
                          <div className="flex-1 min-w-0 space-y-1">
                            <span className="block text-[10px] font-bold text-sky-300 text-right">
                              قارئ أذكار المساء
                            </span>
                            <select
                              value={selectedEveningReciter}
                              onChange={(e) => handleEveningReciterChange(e.target.value)}
                              aria-label="اختيار قارئ أذكار المساء"
                              className="w-full min-w-0 min-h-[44px] bg-[#040D0A] border border-[#D4AF37]/30 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-100 font-semibold focus:outline-none focus:border-[#F3D06B] text-right cursor-pointer"
                            >
                              {eveningSources.map((src) => (
                                <option key={src.id} value={src.id}>
                                  {src.eveningLabelAr || src.nameAr}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div className="text-[11px] text-slate-400 text-right flex flex-wrap items-center gap-x-1.5 gap-y-0.5 px-0.5">
                          <span>
                            الصباح: <strong className="text-[#F3D06B]">{currentMorningReciterLabel}</strong>
                          </span>
                          <span aria-hidden="true" className="text-[#D4AF37]/50">
                            ·
                          </span>
                          <span>
                            المساء: <strong className="text-sky-300">{currentEveningReciterLabel}</strong>
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={handleToggleFullAdhkarAudio}
                          style={
                            !currentlyPlayingDhikrId &&
                            (playerState === 'playing' || playerState === 'loading') &&
                            activeAudioType === 'adhkar'
                              ? undefined
                              : {
                                  background:
                                    'linear-gradient(135deg, #F3D06B 0%, #D4AF37 55%, #B89124 100%)',
                                }
                          }
                          className={`min-h-[44px] flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-extrabold text-xs sm:text-sm transition-all duration-200 shrink-0 whitespace-nowrap cursor-pointer active:scale-[0.98] ${
                            !currentlyPlayingDhikrId &&
                            (playerState === 'playing' || playerState === 'loading') &&
                            activeAudioType === 'adhkar'
                              ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-md ring-2 ring-rose-400/35'
                              : 'text-[#060B09] shadow-[0_6px_18px_rgba(212,175,55,0.22)] hover:brightness-105'
                          }`}
                        >
                          {!currentlyPlayingDhikrId &&
                          (playerState === 'playing' || playerState === 'loading') &&
                          activeAudioType === 'adhkar' ? (
                            <>
                              <Square className="w-3.5 h-3.5 fill-current shrink-0" />
                              <span>إيقاف التلاوة</span>
                            </>
                          ) : (
                            <>
                              <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                              <span>تشغيل الوِرد الكامل</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <div
                            className={`w-10 h-10 rounded-xl bg-[#040D0A] border flex items-center justify-center shrink-0 ${
                              activeCategory === 'evening'
                                ? 'border-sky-400/35'
                                : 'border-[#D4AF37]/30'
                            }`}
                          >
                            {activeCategory === 'evening' ? (
                              <Moon className="w-4 h-4 text-sky-300" />
                            ) : (
                              <Sunrise className="w-4 h-4 text-[#F3D06B]" />
                            )}
                          </div>
                          <select
                            value={
                              activeCategory === 'evening'
                                ? selectedEveningReciter
                                : selectedMorningReciter
                            }
                            onChange={(e) =>
                              activeCategory === 'evening'
                                ? handleEveningReciterChange(e.target.value)
                                : handleMorningReciterChange(e.target.value)
                            }
                            aria-label={
                              activeCategory === 'evening'
                                ? 'اختيار قارئ أذكار المساء الكاملة'
                                : 'اختيار قارئ أذكار الصباح الكاملة'
                            }
                            className="flex-1 min-w-0 min-h-[44px] bg-[#040D0A] border border-[#D4AF37]/30 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-100 font-semibold focus:outline-none focus:border-[#F3D06B] text-right cursor-pointer"
                          >
                            {(activeCategory === 'evening' ? eveningSources : morningSources).map(
                              (src) => (
                                <option key={src.id} value={src.id}>
                                  {activeCategory === 'evening'
                                    ? src.eveningLabelAr || src.nameAr
                                    : src.morningLabelAr || src.nameAr}
                                </option>
                              )
                            )}
                          </select>
                        </div>

                        <button
                          type="button"
                          onClick={handleToggleFullAdhkarAudio}
                          style={
                            !currentlyPlayingDhikrId &&
                            (playerState === 'playing' || playerState === 'loading') &&
                            activeAudioType === 'adhkar'
                              ? undefined
                              : {
                                  background:
                                    'linear-gradient(135deg, #F3D06B 0%, #D4AF37 55%, #B89124 100%)',
                                }
                          }
                          className={`min-h-[44px] flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-extrabold text-xs sm:text-sm transition-all duration-200 shrink-0 whitespace-nowrap cursor-pointer active:scale-[0.98] ${
                            !currentlyPlayingDhikrId &&
                            (playerState === 'playing' || playerState === 'loading') &&
                            activeAudioType === 'adhkar'
                              ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-md ring-2 ring-rose-400/35'
                              : 'text-[#060B09] shadow-[0_6px_18px_rgba(212,175,55,0.22)] hover:brightness-105'
                          }`}
                        >
                          {!currentlyPlayingDhikrId &&
                          (playerState === 'playing' || playerState === 'loading') &&
                          activeAudioType === 'adhkar' ? (
                            <>
                              <Square className="w-3.5 h-3.5 fill-current shrink-0" />
                              <span>إيقاف التلاوة</span>
                            </>
                          ) : (
                            <>
                              <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                              <span>
                                {activeCategory === 'evening'
                                  ? 'تشغيل أذكار المساء'
                                  : 'تشغيل أذكار الصباح'}
                              </span>
                            </>
                          )}
                        </button>
                      </div>

                      <div className="text-[11px] text-slate-400 text-right truncate px-0.5">
                        {activeCategory === 'evening' ? 'قارئ أذكار المساء' : 'قارئ أذكار الصباح'} ·{' '}
                        <span className={activeCategory === 'evening' ? 'text-sky-300' : 'text-[#F3D06B]'}>
                          {activeCategory === 'evening'
                            ? currentEveningReciterLabel
                            : currentMorningReciterLabel}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Adhkar Cards Grid with SVG Circular Progress Ring & Tap-to-Count */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredAdhkar.map((item, idx) => {
              const currentCount = counts[item.id] || 0;
              const isCompleted = currentCount >= item.count;
              const remaining = Math.max(0, item.count - currentCount);
              const progressRatio = item.count > 0 ? Math.min(1, currentCount / item.count) : 1;
              const isThisDhikrPlaying =
                currentlyPlayingDhikrId === item.id &&
                (playerState === 'playing' || playerState === 'loading') &&
                activeAudioType === 'adhkar';
              const cardClipPreview = resolveShortDhikrClip(item.id, selectedShortSheikh, idx);

              const radius = 23;
              const circumference = 2 * Math.PI * radius;
              const dashOffset = circumference * (1 - progressRatio);

              return (
                <div
                  key={item.id}
                  role="button"
                  tabIndex={0}
                  aria-disabled={isCompleted}
                  aria-label={`${item.text} - ${currentCount} من ${item.count}`}
                  onClick={() => {
                    if (!isCompleted) {
                      handleIncrement(item.id, item.count);
                    }
                  }}
                  onKeyDown={(e) => {
                    if ((e.key === 'Enter' || e.key === ' ') && !isCompleted) {
                      e.preventDefault();
                      handleIncrement(item.id, item.count);
                    }
                  }}
                  style={{
                    background: isCompleted
                      ? 'linear-gradient(155deg, #0C2B20 0%, #061812 100%)'
                      : 'linear-gradient(155deg, #10241D 0%, #081410 100%)',
                    border: isCompleted
                      ? '1px solid rgba(16, 185, 129, 0.55)'
                      : '1px solid rgba(212, 175, 55, 0.3)',
                  }}
                  className={`group relative overflow-hidden rounded-[22px] p-5 sm:p-6 transition-all duration-200 flex flex-col justify-between text-right select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F3D06B] ${
                    isCompleted
                      ? 'shadow-[0_10px_28px_rgba(16,185,129,0.12)] cursor-default'
                      : 'shadow-[0_12px_32px_rgba(0,0,0,0.35)] hover:border-[#D4AF37]/60 active:scale-[0.99] cursor-pointer'
                  }`}
                >
                  {/* Soft ambient corner glow */}
                  <div
                    className={`pointer-events-none absolute -top-8 -left-8 w-28 h-28 rounded-full blur-2xl ${
                      isCompleted ? 'bg-[#10B981]/15' : 'bg-[#D4AF37]/10'
                    }`}
                    aria-hidden="true"
                  />

                  <div className="relative z-10 flex flex-col">
                    {/* Card Header: Unboxed Index + Category & Audio + Circular SVG Ring */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-300 pt-1">
                        <span className="tabular-nums font-extrabold text-[#F3D06B]">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span aria-hidden="true" className="text-[#D4AF37]/50">
                          ·
                        </span>
                        <span>{getCategoryLabel(item.category)}</span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handlePlayIndividualDhikr(item);
                          }}
                          className={`min-h-[40px] px-3 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 border whitespace-nowrap cursor-pointer ${
                            isThisDhikrPlaying
                              ? 'bg-[#10B981]/20 border-[#10B981] text-[#10B981]'
                              : 'bg-[#040D0A] hover:bg-[#091D16] border-[#D4AF37]/30 text-[#F3D06B]'
                          }`}
                          title={
                            cardClipPreview
                              ? `استماع بصوت ${cardClipPreview.sheikhNameAr}`
                              : 'استماع لهذا الذكر'
                          }
                        >
                          {isThisDhikrPlaying ? (
                            <Square className="w-3.5 h-3.5 fill-current shrink-0" />
                          ) : (
                            <Volume2 className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>{isThisDhikrPlaying ? 'إيقاف' : 'استماع'}</span>
                        </button>

                        {/* Circular Progress Ring per Dhikr */}
                        <div
                          className="relative w-[54px] h-[54px] flex items-center justify-center shrink-0"
                          title={`التقدم: ${currentCount} من ${item.count}`}
                        >
                          <svg
                            className="w-full h-full -rotate-90"
                            viewBox="0 0 54 54"
                            aria-hidden="true"
                          >
                            <circle
                              cx="27"
                              cy="27"
                              r={radius}
                              fill="none"
                              stroke={isCompleted ? 'rgba(16,185,129,0.2)' : 'rgba(212,175,55,0.16)'}
                              strokeWidth="4"
                            />
                            <circle
                              cx="27"
                              cy="27"
                              r={radius}
                              fill="none"
                              stroke={isCompleted ? '#10B981' : '#F3D06B'}
                              strokeWidth="4"
                              strokeLinecap="round"
                              strokeDasharray={circumference}
                              strokeDashoffset={dashOffset}
                              className="transition-all duration-300 ease-out"
                            />
                          </svg>
                          <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
                            {isCompleted ? (
                              <Check className="w-5 h-5 text-[#10B981] stroke-[2.75]" />
                            ) : (
                              <>
                                <span className="text-xs font-extrabold text-white tabular-nums">
                                  {currentCount}
                                </span>
                                <span className="text-[10px] text-slate-400 tabular-nums">
                                  /{item.count}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Dhikr Arabic Text */}
                    <p className="mt-4 text-xl md:text-2xl font-bold text-white font-amiri leading-[1.95] text-right">
                      {item.text}
                    </p>

                    {/* Real Sheikh Short Clip Label & Virtue Footnote */}
                    {(cardClipPreview || item.virtue) && (
                      <div className="mt-4 pt-3 border-t border-[#D4AF37]/15 space-y-1.5">
                        {item.virtue && (
                          <p className="text-xs text-slate-300/90 leading-relaxed">
                            {item.virtue}
                          </p>
                        )}
                        {cardClipPreview && (() => {
                          const isExactSelectedSheikh =
                            selectedShortSheikh === 'rotate' ||
                            hasExactShortClipForSheikh(item.id, selectedShortSheikh);
                          return (
                            <p
                              className={`text-[11px] font-semibold flex items-center gap-1.5 ${
                                isExactSelectedSheikh ? 'text-[#10B981]/95' : 'text-amber-300/85'
                              }`}
                            >
                              <Mic className="w-3 h-3 shrink-0" />
                              <span>
                                {isThisDhikrPlaying && playingSheikhName
                                  ? `يُتلى الآن بصوت ${playingSheikhName}`
                                  : isExactSelectedSheikh
                                  ? `مقطع قصير بصوت ${cardClipPreview.sheikhNameAr}`
                                  : `متاح بصوت بديل: ${cardClipPreview.sheikhNameAr}`}
                              </span>
                            </p>
                          );
                        })()}
                      </div>
                    )}
                  </div>

                  {/* Card Footer */}
                  <div className="relative z-10 flex items-center justify-between gap-3 mt-5 pt-4 border-t border-[#D4AF37]/15">
                    <div className="text-xs font-semibold tabular-nums">
                      {isCompleted ? (
                        <span className="inline-flex items-center gap-1.5 text-[#10B981] font-bold">
                          <CheckCircle className="w-4 h-4 shrink-0" />
                          <span>تم بحمد الله</span>
                        </span>
                      ) : (
                        <span className="text-slate-300">
                          المتبقي: <strong className="text-[#F3D06B]">{remaining}</strong> · اضغط للعدّ
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleReset(item.id);
                        }}
                        title="إعادة التعيين"
                        aria-label="إعادة تعيين العداد"
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#040D0A] border border-[#D4AF37]/25 text-slate-300 hover:text-white hover:border-[#D4AF37]/60 transition-colors cursor-pointer"
                      >
                        <RefreshCw className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!isCompleted) {
                            handleIncrement(item.id, item.count);
                          }
                        }}
                        disabled={isCompleted}
                        style={
                          isCompleted
                            ? undefined
                            : {
                                background:
                                  'linear-gradient(135deg, #F3D06B 0%, #D4AF37 55%, #B89124 100%)',
                              }
                        }
                        className={`min-h-[44px] px-5 py-2.5 rounded-xl font-extrabold text-xs sm:text-sm transition-all duration-200 whitespace-nowrap ${
                          isCompleted
                            ? 'bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/40 cursor-not-allowed'
                            : 'text-[#060B09] shadow-[0_6px_18px_rgba(212,175,55,0.22)] hover:brightness-105 active:scale-95 cursor-pointer'
                        }`}
                      >
                        {isCompleted ? 'مكتمل' : 'تسبيح (+1)'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Sleek Interactive Tasbih & Friday Salawat Wird Banner */}
          <div
            style={{
              background: 'linear-gradient(145deg, #0D221B 0%, #06130F 100%)',
              border: '1px solid rgba(212, 175, 55, 0.4)',
            }}
            className="rounded-[24px] p-5 md:p-6 shadow-[0_14px_38px_rgba(0,0,0,0.4)] flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
          >
            <div className="space-y-1 text-right">
              <div className="flex items-center gap-2 text-xs font-bold text-[#F3D06B]">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>
                  {isJumuahActive
                    ? 'مسبحة وِرد الصلاة على النبي ﷺ الخاصة بيوم الجمعة'
                    : 'المسبحة الشرقية الواقعية وخاتم التسبيح الإلكتروني'}
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold font-amiri text-white">
                وِرد الصلاة على النبي ﷺ (الإبراهيمية والمختصرة) — هدف ١٠٠ أو ١٠٠٠
              </h3>
              <p className="text-xs text-slate-300">
                إنجازك اليوم:{' '}
                <strong className="text-[#F3D06B] font-mono tabular-nums">
                  {salawatSummary.count} / {salawatSummary.target}
                </strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto shrink-0">
              <button
                type="button"
                onClick={() => {
                  setTasbihInitialPurpose('jumuah_salawat');
                  setIsTasbihModalOpen(true);
                }}
                style={{
                  background: 'linear-gradient(135deg, #F3D06B 0%, #D4AF37 55%, #B89124 100%)',
                }}
                className="min-h-[44px] flex-1 md:flex-initial px-5 py-2.5 rounded-xl text-[#060B09] font-extrabold text-xs sm:text-sm hover:brightness-105 active:scale-95 transition-all shadow-md whitespace-nowrap cursor-pointer"
              >
                فتح مسبحة وِرد الجمعة ﷺ
              </button>
              <button
                type="button"
                onClick={() => {
                  setTasbihInitialPurpose('post_prayer');
                  setIsTasbihModalOpen(true);
                }}
                className="min-h-[44px] flex-1 md:flex-initial px-4 py-2.5 rounded-xl bg-[#040D0A] border border-[#D4AF37]/35 hover:border-[#F3D06B] text-[#F3D06B] font-bold text-xs transition-all whitespace-nowrap cursor-pointer"
              >
                أذكار ما بعد الصلاة
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
