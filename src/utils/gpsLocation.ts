import { CalculationMethodId, CityLocation } from '../types';
import { CITIES } from './prayerCalculator';

export const KAABA_COORDINATES = {
  lat: 21.4225,
  lng: 39.8262,
};

export const GPS_CUSTOM_LOCATION_ID = 'gps_custom';
export const GPS_CUSTOM_LOCATION_STORAGE_KEY = 'mihrab_custom_location';
export const GPS_AUTO_LOCATION_STORAGE_KEY = 'mihrab_auto_location';

const toRad = (deg: number): number => (deg * Math.PI) / 180;

export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const earthRadiusKm = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(earthRadiusKm * c);
}

export function calculateDistanceToMakkahKm(lat: number, lng: number): number {
  return calculateDistanceKm(lat, lng, KAABA_COORDINATES.lat, KAABA_COORDINATES.lng);
}

export function findNearestCity(
  lat: number,
  lng: number,
  cities: CityLocation[] = CITIES
): { city: CityLocation; distanceKm: number } {
  let bestCity = cities[0];
  let bestDist = Number.POSITIVE_INFINITY;

  for (const city of cities) {
    const dist = calculateDistanceKm(lat, lng, city.lat, city.lng);
    if (dist < bestDist) {
      bestDist = dist;
      bestCity = city;
    }
  }

  return { city: bestCity, distanceKm: Math.round(bestDist) };
}

export function suggestCalculationMethod(
  country: string,
  timezone: string,
  lat: number,
  lng: number
): CalculationMethodId {
  const lowerCountry = country.toLowerCase();
  const lowerTz = timezone.toLowerCase();

  if (
    lowerCountry.includes('saudi') ||
    lowerTz.includes('riyadh') ||
    (lat >= 16 && lat <= 32.5 && lng >= 34.5 && lng <= 55.7)
  ) {
    return 'umm_alqura';
  }
  if (lowerCountry.includes('egypt') || lowerTz.includes('cairo')) {
    return 'egypt';
  }
  if (lowerCountry.includes('uae') || lowerTz.includes('dubai')) {
    return 'dubai';
  }
  if (lowerCountry.includes('qatar') || lowerTz.includes('qatar')) {
    return 'qatar';
  }
  if (lowerCountry.includes('kuwait') || lowerTz.includes('kuwait')) {
    return 'kuwait';
  }
  if (lowerCountry.includes('turkey') || lowerTz.includes('istanbul')) {
    return 'turkey';
  }
  if (
    lowerCountry.includes('usa') ||
    lowerCountry.includes('canada') ||
    lowerTz.startsWith('america/') ||
    lng < -30
  ) {
    return 'isna';
  }
  if (
    lowerCountry.includes('pakistan') ||
    lowerCountry.includes('india') ||
    lowerTz.includes('karachi') ||
    lowerTz.includes('kolkata') ||
    lowerTz.includes('dhaka')
  ) {
    return 'karachi';
  }

  return 'mwl';
}

export function saveCustomGpsLocation(location: CityLocation | null, autoEnabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(GPS_AUTO_LOCATION_STORAGE_KEY, String(autoEnabled));
    if (location && location.id === GPS_CUSTOM_LOCATION_ID) {
      localStorage.setItem(GPS_CUSTOM_LOCATION_STORAGE_KEY, JSON.stringify(location));
    } else if (!autoEnabled) {
      localStorage.removeItem(GPS_CUSTOM_LOCATION_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function loadSavedCustomGpsLocation(): CityLocation | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(GPS_CUSTOM_LOCATION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CityLocation>;
    if (
      parsed &&
      parsed.id === GPS_CUSTOM_LOCATION_ID &&
      typeof parsed.lat === 'number' &&
      typeof parsed.lng === 'number' &&
      typeof parsed.timezone === 'string' &&
      typeof parsed.nameAr === 'string'
    ) {
      return parsed as CityLocation;
    }
  } catch {
    // ignore invalid JSON
  }
  return null;
}

export function loadInitialLocation(cities: CityLocation[] = CITIES): CityLocation {
  if (typeof window === 'undefined') return cities[0];
  const savedCityId = localStorage.getItem('mihrab_city_id');
  if (savedCityId === GPS_CUSTOM_LOCATION_ID) {
    const custom = loadSavedCustomGpsLocation();
    if (custom) return custom;
  }
  return (savedCityId && cities.find((c) => c.id === savedCityId)) || cities[0];
}

export interface GpsDetectionResult {
  location: CityLocation;
  suggestedMethod: CalculationMethodId;
  matchedCityNameAr: string;
  matchedDistanceKm: number;
  isCustomCoordinates: boolean;
  messageAr: string;
}

export async function detectCurrentGpsLocation(
  options: { timeoutMs?: number } = {}
): Promise<GpsDetectionResult> {
  if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
    throw new Error(
      'خدمة تحديد الموقع (GPS) غير متاحة على هذا الجهاز — يمكنك اختيار المدينة يدوياً من القائمة.'
    );
  }

  const position = await new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: options.timeoutMs ?? 12000,
      maximumAge: 60000,
    });
  }).catch((err: GeolocationPositionError | Error) => {
    if (err && 'code' in err) {
      if (err.code === 1) {
        throw new Error(
          'تم رفض إذن الموقع الجغرافي — فعّل صلاحية الموقع من إعدادات الجهاز أو اختر مدينتك يدوياً.'
        );
      }
      if (err.code === 2) {
        throw new Error(
          'تعذّر التقاط إشارة الموقع حالياً — تأكد من تفعيل GPS أو اختر المدينة يدوياً.'
        );
      }
      if (err.code === 3) {
        throw new Error(
          'انتهت مهلة البحث عن الموقع — حاول مجدداً في مكان مفتوح أو اختر مدينتك يدوياً.'
        );
      }
    }
    throw new Error('تعذّر تحديد الموقع عبر GPS حالياً — يمكنك اختيار المدينة يدوياً.');
  });

  const lat = Number(position.coords.latitude.toFixed(5));
  const lng = Number(position.coords.longitude.toFixed(5));
  const { city: nearestCity, distanceKm } = findNearestCity(lat, lng, CITIES);

  let deviceTimezone = '';
  try {
    deviceTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch {
    deviceTimezone = '';
  }
  const resolvedTimezone = deviceTimezone || nearestCity.timezone;

  // If user is within 35 km of a catalog city, snap cleanly to that city's official profile
  if (distanceKm <= 35) {
    const suggestedMethod = suggestCalculationMethod(
      nearestCity.country,
      nearestCity.timezone,
      lat,
      lng
    );
    return {
      location: nearestCity,
      suggestedMethod,
      matchedCityNameAr: nearestCity.nameAr,
      matchedDistanceKm: distanceKm,
      isCustomCoordinates: false,
      messageAr: `تم تحديد موقعك تلقائياً: ${nearestCity.nameAr} (${nearestCity.countryAr})`,
    };
  }

  const nearKnownCountry = distanceKm <= 450;
  const customLocation: CityLocation = {
    id: GPS_CUSTOM_LOCATION_ID,
    name: nearKnownCountry ? `Near ${nearestCity.name} (GPS)` : 'Current GPS Location',
    nameAr: nearKnownCountry ? `موقعي الحالي (قرب ${nearestCity.nameAr})` : 'موقعي الحالي (GPS)',
    country: nearKnownCountry ? nearestCity.country : 'GPS',
    countryAr: nearKnownCountry
      ? nearestCity.countryAr
      : `${lat.toFixed(2)}°، ${lng.toFixed(2)}°`,
    lat,
    lng,
    timezone: resolvedTimezone,
  };

  const suggestedMethod = suggestCalculationMethod(
    customLocation.country,
    resolvedTimezone,
    lat,
    lng
  );

  return {
    location: customLocation,
    suggestedMethod,
    matchedCityNameAr: customLocation.nameAr,
    matchedDistanceKm: distanceKm,
    isCustomCoordinates: true,
    messageAr: `تم ضبط إحداثيات GPS بدقة (${customLocation.nameAr})`,
  };
}
