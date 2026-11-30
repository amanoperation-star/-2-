// Weather service using Open-Meteo API (free, reliable, no API key required)

export interface HourlyForecastItem {
  timeIso: string;
  hourLabelAr: string;
  temperature: number; // Celsius
  weatherCode: number;
  descriptionAr: string;
  iconType: WeatherData['iconType'];
  humidity: number;
  precipitationProbability: number;
  windSpeed: number;
  isDay: boolean;
}

export interface DailyForecastItem {
  dateIso: string;
  dayNameAr: string;
  dateLabelAr: string;
  weatherCode: number;
  descriptionAr: string;
  iconType: WeatherData['iconType'];
  tempMax: number;
  tempMin: number;
  precipitationProbMax: number;
  uvIndexMax: number;
  windSpeedMax: number;
  sunrise: string;
  sunset: string;
}

export interface WeatherData {
  temperature: number; // in Celsius
  feelsLike: number; // apparent temperature in Celsius
  weatherCode: number;
  descriptionAr: string;
  iconType: 'sun' | 'cloud-sun' | 'cloud' | 'rain' | 'storm' | 'snow' | 'fog';
  windSpeed: number; // km/h
  windDirectionDeg: number;
  windDirectionAr: string;
  windGusts: number; // km/h
  humidity: number; // %
  pressure: number; // hPa
  cloudCover: number; // %
  precipitation: number; // mm
  uvIndex: number;
  isDay: boolean;
  cityId: string;
  updatedAt: string;
  updatedAtMs: number;
  isFallback?: boolean;
  hourly: HourlyForecastItem[];
  daily: DailyForecastItem[];
}

export function getWeatherDetails(
  code: number,
  isDay: boolean = true
): { descriptionAr: string; iconType: WeatherData['iconType'] } {
  switch (code) {
    case 0:
      return {
        descriptionAr: isDay ? 'صافٍ مشمس' : 'سماء صافية',
        iconType: isDay ? 'sun' : 'cloud-sun',
      };
    case 1:
      return {
        descriptionAr: isDay ? 'صحو بوجه عام' : 'صافي غالباً',
        iconType: 'cloud-sun',
      };
    case 2:
      return {
        descriptionAr: 'غائم جزئياً',
        iconType: 'cloud-sun',
      };
    case 3:
      return {
        descriptionAr: 'غائم كلياً',
        iconType: 'cloud',
      };
    case 45:
    case 48:
      return {
        descriptionAr: 'ضباب وأجواء باردة',
        iconType: 'fog',
      };
    case 51:
    case 53:
    case 55:
    case 56:
    case 57:
      return {
        descriptionAr: 'رذاذ خفيف',
        iconType: 'rain',
      };
    case 61:
    case 63:
    case 65:
    case 66:
    case 67:
      return {
        descriptionAr: 'أمطار خيرة مباركة',
        iconType: 'rain',
      };
    case 71:
    case 73:
    case 75:
    case 77:
    case 85:
    case 86:
      return {
        descriptionAr: 'تساقط ثلوج',
        iconType: 'snow',
      };
    case 80:
    case 81:
    case 82:
      return {
        descriptionAr: 'زخات مطر',
        iconType: 'rain',
      };
    case 95:
    case 96:
    case 99:
      return {
        descriptionAr: 'عواصف رعدية وأمطار',
        iconType: 'storm',
      };
    default:
      return {
        descriptionAr: 'معتدل ومستقر',
        iconType: isDay ? 'sun' : 'cloud-sun',
      };
  }
}

export function getWindDirectionAr(deg?: number): string {
  if (typeof deg !== 'number' || !Number.isFinite(deg)) return 'متغيرة';
  const normalized = ((deg % 360) + 360) % 360;
  const directions = [
    'شمالية',
    'شمالية شرقية',
    'شرقية',
    'جنوبية شرقية',
    'جنوبية',
    'جنوبية غربية',
    'غربية',
    'شمالية غربية',
  ];
  return directions[Math.round(normalized / 45) % 8];
}

export function formatTemp(tempC: number, unit: 'C' | 'F'): string {
  const val = unit === 'F' ? Math.round((tempC * 9) / 5 + 32) : Math.round(tempC);
  return `${val}°${unit}`;
}

export function getUvLabelAr(uv?: number): { label: string; tone: 'low' | 'mod' | 'high' } {
  const val = Math.round(uv ?? 0);
  if (val <= 2) return { label: `منخفض (${val})`, tone: 'low' };
  if (val <= 5) return { label: `معتدل (${val})`, tone: 'mod' };
  if (val <= 7) return { label: `مرتفع (${val})`, tone: 'high' };
  return { label: `مرتفع جداً (${val})`, tone: 'high' };
}

export function getWeatherPrayerGuidanceAr(weather: WeatherData): {
  titleAr: string;
  bodyAr: string;
  duaAr?: string;
} {
  if (weather.iconType === 'storm') {
    return {
      titleAr: 'تنبيه أمطار ورعد',
      bodyAr: 'يُسنّ الدعاء عند الرعد ونزول المطر والاحتياط أثناء التوجه للمسجد.',
      duaAr: 'سُبْحَانَ الَّذِي يُسَبِّحُ الرَّعْدُ بِحَمْدِهِ وَالْمَلَائِكَةُ مِنْ خِيفَتِهِ، اللَّهُمَّ صَيِّباً نَافِعاً.',
    };
  }
  if (weather.iconType === 'rain' || weather.precipitation > 0.2) {
    return {
      titleAr: 'سنة الدعاء عند نزول المطر',
      bodyAr: 'نزول الغيث من أوقات إجابة الدعاء، احرص على الذكر والدعاء قبل وبعد الصلوات.',
      duaAr: 'اللَّهُمَّ صَيِّباً نَافِعاً.',
    };
  }
  if (weather.windSpeed >= 30) {
    return {
      titleAr: 'نشاط ملحوظ في الرياح',
      bodyAr: 'تشتد سرعة الرياح حالياً، ويُستحب ترديد دعاء الريح المأثور.',
      duaAr: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ خَيْرَهَا، وَخَيْرَ مَا فِيهَا، وَخَيْرَ مَا أُرْسِلَتْ بِهِ، وَأَعُوذُ بِكَ مِنْ شَرِّهَا.',
    };
  }
  if (weather.temperature <= 14) {
    return {
      titleAr: 'أجواء باردة نسبياً',
      bodyAr: 'تنخفض درجات الحرارة خاصةً قبيل الفجر وبعد العشاء؛ احرص على التدفئة عند الخروج للصلاة.',
    };
  }
  if (weather.temperature >= 35) {
    return {
      titleAr: 'أجواء حارة نهاراً',
      bodyAr: 'اشرب كمية كافية من الماء وتجنب التعرض المباشر للشمس عند التوجه لصلاة الظهر والعصر.',
    };
  }
  return {
    titleAr: 'أجواء مناسبة للصلاة والمشي للمسجد',
    bodyAr: 'درجات الحرارة مستقرة وملائمة للخروج إلى الصلوات وذكر الله.',
  };
}

function formatHourLabelAr(isoString: string, index: number): string {
  if (index === 0) return 'الآن';
  const timePart = isoString.split('T')[1] || '';
  const hourNum = Number.parseInt(timePart.split(':')[0] || '0', 10);
  if (!Number.isFinite(hourNum)) return timePart;
  const period = hourNum >= 12 ? 'م' : 'ص';
  const h12 = hourNum % 12 === 0 ? 12 : hourNum % 12;
  return `${h12} ${period}`;
}

function formatShortTimeFromIso(isoString: string): string {
  const timePart = isoString.split('T')[1];
  if (!timePart) return '--:--';
  const [hStr, mStr] = timePart.split(':');
  const h = Number.parseInt(hStr || '0', 10);
  const m = Number.parseInt(mStr || '0', 10);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return timePart;
  const period = h >= 12 ? 'م' : 'ص';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

function formatDayNameAr(dateIso: string, index: number): { dayNameAr: string; dateLabelAr: string } {
  const [y, m, d] = dateIso.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const dateLabelAr = `${d}/${m}`;
  if (index === 0) return { dayNameAr: 'اليوم', dateLabelAr };
  if (index === 1) return { dayNameAr: 'غداً', dateLabelAr };
  try {
    return {
      dayNameAr: dt.toLocaleDateString('ar-EG', { weekday: 'long' }),
      dateLabelAr,
    };
  } catch {
    return { dayNameAr: dateIso, dateLabelAr };
  }
}

const weatherCache = new Map<string, { data: WeatherData; timestamp: number }>();
const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
const STORAGE_CACHE_KEY = 'mihrab_weather_cache_v2';

function readPersistedWeather(cacheKey: string): WeatherData | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, WeatherData>;
    const hit = parsed[cacheKey];
    if (hit && typeof hit.temperature === 'number') {
      return hit;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function writePersistedWeather(cacheKey: string, data: WeatherData): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(STORAGE_CACHE_KEY);
    const parsed: Record<string, WeatherData> = raw ? JSON.parse(raw) : {};
    const keys = Object.keys(parsed);
    if (keys.length >= 10) {
      delete parsed[keys[0]];
    }
    parsed[cacheKey] = data;
    window.localStorage.setItem(STORAGE_CACHE_KEY, JSON.stringify(parsed));
  } catch {
    // ignore quota errors
  }
}

export async function fetchWeather(
  lat: number,
  lng: number,
  cityId: string,
  forceRefresh: boolean = false
): Promise<WeatherData> {
  const cacheKey = `${lat.toFixed(2)},${lng.toFixed(2)}`;
  const cached = weatherCache.get(cacheKey);

  if (!forceRefresh && cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.data;
  }

  try {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = controller ? window.setTimeout(() => controller.abort(), 10000) : null;

    const params = new URLSearchParams({
      latitude: String(lat),
      longitude: String(lng),
      current:
        'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m',
      hourly:
        'temperature_2m,relative_humidity_2m,weather_code,precipitation_probability,wind_speed_10m,uv_index,is_day',
      daily:
        'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,uv_index_max,wind_speed_10m_max',
      timezone: 'auto',
      forecast_days: '7',
    });

    const url = `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
    const res = await fetch(url, { signal: controller?.signal, cache: 'no-store' });
    if (timeoutId !== null) window.clearTimeout(timeoutId);

    if (!res.ok) {
      throw new Error(`Weather API returned ${res.status}`);
    }

    const json = await res.json();
    const current = json.current || json.current_weather;
    if (!current) {
      throw new Error('Weather API response missing current block');
    }

    const weatherCode = Number(current.weather_code ?? current.weathercode ?? 0);
    const isDay = Number(current.is_day ?? 1) === 1;
    const { descriptionAr, iconType } = getWeatherDetails(weatherCode, isDay);

    const hourlyBlock = json.hourly || {};
    const hourlyTimes: string[] = Array.isArray(hourlyBlock.time) ? hourlyBlock.time : [];
    const currentIsoPrefix = typeof current.time === 'string' ? current.time.slice(0, 13) : '';
    let startHourIdx = hourlyTimes.findIndex((t) => t.startsWith(currentIsoPrefix));
    if (startHourIdx < 0) startHourIdx = 0;

    const hourly: HourlyForecastItem[] = [];
    for (let offset = 0; offset < 24 && startHourIdx + offset < hourlyTimes.length; offset++) {
      const idx = startHourIdx + offset;
      const hCode = Number(hourlyBlock.weather_code?.[idx] ?? weatherCode);
      const hIsDay =
        typeof hourlyBlock.is_day?.[idx] === 'number'
          ? hourlyBlock.is_day[idx] === 1
          : isDay;
      const hDetails = getWeatherDetails(hCode, hIsDay);
      hourly.push({
        timeIso: hourlyTimes[idx],
        hourLabelAr: formatHourLabelAr(hourlyTimes[idx], offset),
        temperature: Math.round(Number(hourlyBlock.temperature_2m?.[idx] ?? current.temperature_2m ?? 22)),
        weatherCode: hCode,
        descriptionAr: hDetails.descriptionAr,
        iconType: hDetails.iconType,
        humidity: Math.round(Number(hourlyBlock.relative_humidity_2m?.[idx] ?? current.relative_humidity_2m ?? 50)),
        precipitationProbability: Math.round(Number(hourlyBlock.precipitation_probability?.[idx] ?? 0)),
        windSpeed: Math.round(Number(hourlyBlock.wind_speed_10m?.[idx] ?? current.wind_speed_10m ?? 10)),
        isDay: hIsDay,
      });
    }

    const dailyBlock = json.daily || {};
    const dailyTimes: string[] = Array.isArray(dailyBlock.time) ? dailyBlock.time : [];
    const daily: DailyForecastItem[] = dailyTimes.slice(0, 7).map((dateIso, idx) => {
      const dCode = Number(dailyBlock.weather_code?.[idx] ?? weatherCode);
      const dDetails = getWeatherDetails(dCode, true);
      const { dayNameAr, dateLabelAr } = formatDayNameAr(dateIso, idx);
      return {
        dateIso,
        dayNameAr,
        dateLabelAr,
        weatherCode: dCode,
        descriptionAr: dDetails.descriptionAr,
        iconType: dDetails.iconType,
        tempMax: Math.round(Number(dailyBlock.temperature_2m_max?.[idx] ?? current.temperature_2m ?? 24)),
        tempMin: Math.round(Number(dailyBlock.temperature_2m_min?.[idx] ?? current.temperature_2m ?? 16)),
        precipitationProbMax: Math.round(Number(dailyBlock.precipitation_probability_max?.[idx] ?? 0)),
        uvIndexMax: Math.round(Number(dailyBlock.uv_index_max?.[idx] ?? 0)),
        windSpeedMax: Math.round(Number(dailyBlock.wind_speed_10m_max?.[idx] ?? current.wind_speed_10m ?? 12)),
        sunrise: formatShortTimeFromIso(dailyBlock.sunrise?.[idx] || ''),
        sunset: formatShortTimeFromIso(dailyBlock.sunset?.[idx] || ''),
      };
    });

    const windDeg = Number(current.wind_direction_10m ?? current.winddirection ?? 0);
    const currentUv = Number(hourlyBlock.uv_index?.[startHourIdx] ?? daily[0]?.uvIndexMax ?? 0);

    const weatherData: WeatherData = {
      temperature: Math.round(Number(current.temperature_2m ?? current.temperature ?? 22)),
      feelsLike: Math.round(Number(current.apparent_temperature ?? current.temperature_2m ?? 22)),
      weatherCode,
      descriptionAr,
      iconType,
      windSpeed: Math.round(Number(current.wind_speed_10m ?? current.windspeed ?? 10)),
      windDirectionDeg: windDeg,
      windDirectionAr: getWindDirectionAr(windDeg),
      windGusts: Math.round(Number(current.wind_gusts_10m ?? current.wind_speed_10m ?? 12)),
      humidity: Math.round(Number(current.relative_humidity_2m ?? hourly[0]?.humidity ?? 50)),
      pressure: Math.round(Number(current.pressure_msl ?? 1013)),
      cloudCover: Math.round(Number(current.cloud_cover ?? 0)),
      precipitation: Number(current.precipitation ?? 0),
      uvIndex: Math.round(currentUv),
      isDay,
      cityId,
      updatedAt: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
      updatedAtMs: Date.now(),
      isFallback: false,
      hourly,
      daily,
    };

    weatherCache.set(cacheKey, { data: weatherData, timestamp: Date.now() });
    writePersistedWeather(cacheKey, weatherData);
    return weatherData;
  } catch (err) {
    console.warn('Weather fetch error:', err);
    if (cached?.data) {
      return { ...cached.data, isFallback: true };
    }
    const persisted = readPersistedWeather(cacheKey);
    if (persisted) {
      return { ...persisted, isFallback: true };
    }
    const baseTemp = lat < 25 ? 28 : 20;
    return {
      temperature: baseTemp,
      feelsLike: baseTemp,
      weatherCode: 0,
      descriptionAr: 'أجواء معتدلة وصافية',
      iconType: 'sun',
      windSpeed: 12,
      windDirectionDeg: 0,
      windDirectionAr: 'شمالية',
      windGusts: 16,
      humidity: 55,
      pressure: 1014,
      cloudCover: 15,
      precipitation: 0,
      uvIndex: 3,
      isDay: true,
      cityId,
      updatedAt: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
      updatedAtMs: Date.now(),
      isFallback: true,
      hourly: [],
      daily: [],
    };
  }
}
