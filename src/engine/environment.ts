import { getPosition } from 'suncalc';
import type {
  GeoCoordinates,
  SunEnvironment,
  WeatherData,
} from './types';

interface LocalDateParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

const weatherCache = new Map<string, WeatherData>();
const WEATHER_TTL_MS = 30 * 60 * 1000;

function getLocalParts(date: Date, timezone: string): LocalDateParts {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const parts = formatter.formatToParts(date);
  const lookup: Record<string, number> = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      lookup[part.type] = Number.parseInt(part.value, 10);
    }
  }
  return {
    year: lookup.year ?? date.getUTCFullYear(),
    month: lookup.month ?? date.getUTCMonth() + 1,
    day: lookup.day ?? date.getUTCDate(),
    hour: (lookup.hour ?? 0) % 24,
    minute: lookup.minute ?? 0,
    second: lookup.second ?? 0,
  };
}

export function getLocalHourFloat(date: Date, timezone: string): number {
  const p = getLocalParts(date, timezone);
  return p.hour + p.minute / 60 + p.second / 3600;
}

export function formatHourFloat(hourFloat: number): string {
  const normalized = ((hourFloat % 24) + 24) % 24;
  const totalMinutes = Math.floor(normalized * 60);
  const h24 = Math.floor(totalMinutes / 60) % 24;
  const m = totalMinutes % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${m.toString().padStart(2, '0')} ${period}`;
}

/**
 * Converts a target wall-clock hour (0..24) in an IANA timezone into an exact UTC Date
 * for SunCalc calculations on the current local calendar day.
 */
export function buildDateForLocalHour(
  timezone: string,
  targetHourFloat: number,
  referenceDate: Date = new Date(),
): Date {
  const clamped = Math.max(0, Math.min(23.999, targetHourFloat));
  const targetH = Math.floor(clamped);
  const remainingMinutes = (clamped - targetH) * 60;
  const targetM = Math.floor(remainingMinutes);
  const targetS = Math.floor((remainingMinutes - targetM) * 60);

  const refLocal = getLocalParts(referenceDate, timezone);
  const targetWallUtc = Date.UTC(
    refLocal.year,
    refLocal.month - 1,
    refLocal.day,
    targetH,
    targetM,
    targetS,
  );

  let guess = new Date(targetWallUtc);
  for (let i = 0; i < 2; i++) {
    const guessLocal = getLocalParts(guess, timezone);
    const guessWallUtc = Date.UTC(
      guessLocal.year,
      guessLocal.month - 1,
      guessLocal.day,
      guessLocal.hour,
      guessLocal.minute,
      guessLocal.second,
    );
    const diffMs = targetWallUtc - guessWallUtc;
    if (diffMs === 0) break;
    guess = new Date(guess.getTime() + diffMs);
  }
  return guess;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = Number.parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (v: number) =>
    Math.round(Math.max(0, Math.min(255, v)))
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function lerpColor(a: string, b: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  return rgbToHex(
    ar + (br - ar) * clamped,
    ag + (bg - ag) * clamped,
    ab + (bb - ab) * clamped,
  );
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function computeSunEnvironment(
  geo: GeoCoordinates,
  timeMode: 'LIVE' | 'SCRUB',
  scrubHour: number,
  weather?: WeatherData,
  now: Date = new Date(),
): SunEnvironment {
  const localHourFloat =
    timeMode === 'LIVE' ? getLocalHourFloat(now, geo.timezone) : scrubHour;
  const dateForSun =
    timeMode === 'LIVE'
      ? now
      : buildDateForLocalHour(geo.timezone, scrubHour, now);

  const pos = getPosition(dateForSun, geo.lat, geo.lon);
  const altitudeDeg = pos.altitude;
  const altitudeRad = (pos.altitude * Math.PI) / 180;
  const azimuthRad = (pos.azimuth * Math.PI) / 180;

  const radius = 19;
  const cosAlt = Math.cos(altitudeRad);
  const sunX = radius * cosAlt * Math.sin(azimuthRad);
  const sunY = Math.max(1.8, radius * Math.sin(altitudeRad));
  const sunZ = -radius * cosAlt * Math.cos(azimuthRad);

  // Moonlight positioned opposite-ish high angle at night
  const moonPosition: [number, number, number] = [-sunX * 0.65, 14, -sunZ * 0.65 + 4];

  const dayFactor = smoothstep(-4, 14, altitudeDeg);
  const nightFactor = 1 - smoothstep(-8, 4, altitudeDeg);
  const goldenHourFactor =
    smoothstep(-5, 3, altitudeDeg) * (1 - smoothstep(4, 16, altitudeDeg));

  const cloudDampen = weather ? 1 - (weather.cloudCover / 100) * 0.45 : 1;

  // Sky gradient colors across night -> twilight -> golden hour -> crisp day
  let skyTopColor: string;
  let skyHorizonColor: string;
  let skyBottomColor: string;

  if (altitudeDeg < -6) {
    const t = smoothstep(-18, -6, altitudeDeg);
    skyTopColor = lerpColor('#070b17', '#131d38', t);
    skyHorizonColor = lerpColor('#0f172b', '#2b3556', t);
    skyBottomColor = lerpColor('#060912', '#10182b', t);
  } else if (altitudeDeg < 4) {
    const t = smoothstep(-6, 4, altitudeDeg);
    skyTopColor = lerpColor('#131d38', '#335d96', t);
    skyHorizonColor = lerpColor('#524066', '#f29f67', t);
    skyBottomColor = lerpColor('#161b30', '#4f405e', t);
  } else if (altitudeDeg < 18) {
    const t = smoothstep(4, 18, altitudeDeg);
    skyTopColor = lerpColor('#335d96', '#4a88cf', t);
    skyHorizonColor = lerpColor('#f29f67', '#b9dcf2', t);
    skyBottomColor = lerpColor('#57526c', '#7fa8c9', t);
  } else {
    skyTopColor = '#4a88cf';
    skyHorizonColor = '#b9dcf2';
    skyBottomColor = '#7fa8c9';
  }

  if (weather && weather.cloudCover > 40) {
    const overcastMix = ((weather.cloudCover - 40) / 60) * 0.45 * dayFactor;
    skyTopColor = lerpColor(skyTopColor, '#7a8ea3', overcastMix);
    skyHorizonColor = lerpColor(skyHorizonColor, '#a9b7c4', overcastMix);
  }

  const sunColor =
    altitudeDeg < 10
      ? lerpColor('#ff844b', '#ffd599', smoothstep(-2, 10, altitudeDeg))
      : lerpColor('#ffd599', '#fff6e4', smoothstep(10, 25, altitudeDeg));

  const sunIntensity =
    smoothstep(-1, 12, altitudeDeg) * 1.95 * cloudDampen;

  const moonIntensity = (1 - smoothstep(-8, -1, altitudeDeg)) * 0.44;

  const ambientColor = lerpColor(
    '#2a3659',
    lerpColor('#ffb884', '#dce9f7', smoothstep(2, 18, altitudeDeg)),
    dayFactor,
  );
  const ambientIntensity = 0.28 + dayFactor * 0.42;

  const lampsOn = altitudeDeg < 6;

  return {
    azimuthRad,
    altitudeRad,
    altitudeDeg,
    sunPosition: [sunX, sunY, sunZ],
    sunColor,
    sunIntensity,
    moonPosition,
    moonIntensity,
    ambientColor,
    ambientIntensity,
    skyTopColor,
    skyHorizonColor,
    skyBottomColor,
    nightFactor,
    goldenHourFactor,
    lampsOn,
    localHourFloat,
    formattedTime: formatHourFloat(localHourFloat),
    dateForSun,
  };
}

function interpretWmoCode(code: number): {
  condition: string;
  isRaining: boolean;
  isSnowing: boolean;
} {
  if (code === 0) return { condition: 'Clear', isRaining: false, isSnowing: false };
  if (code === 1 || code === 2)
    return { condition: 'Partly Cloudy', isRaining: false, isSnowing: false };
  if (code === 3) return { condition: 'Overcast', isRaining: false, isSnowing: false };
  if (code === 45 || code === 48)
    return { condition: 'Misty Fog', isRaining: false, isSnowing: false };
  if (code >= 51 && code <= 57)
    return { condition: 'Drizzle', isRaining: true, isSnowing: false };
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82))
    return { condition: 'Rain', isRaining: true, isSnowing: false };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86)
    return { condition: 'Snow', isRaining: false, isSnowing: true };
  if (code >= 95)
    return { condition: 'Stormy', isRaining: true, isSnowing: false };
  return { condition: 'Breezy', isRaining: false, isSnowing: false };
}

export function getFallbackWeather(skinId: string, geo: GeoCoordinates): WeatherData {
  // Mild seasonal fallback aligned with latitude
  const isNorthernCool = geo.lat > 44;
  return {
    temperatureF: isNorthernCool ? 46 : 63,
    condition: isNorthernCool ? 'Misty Pines' : 'Mild Breeze',
    weatherCode: isNorthernCool ? 2 : 1,
    cloudCover: isNorthernCool ? 45 : 18,
    isRaining: false,
    isSnowing: false,
    isFallback: true,
    fetchedAtMs: Date.now() - (skinId ? 0 : 0),
  };
}

export async function fetchSkinWeather(
  skinId: string,
  geo: GeoCoordinates,
): Promise<WeatherData> {
  const cached = weatherCache.get(skinId);
  if (cached && Date.now() - cached.fetchedAtMs < WEATHER_TTL_MS) {
    return cached;
  }

  const url = `https://api.open-meteo.com/v1/forecast?latitude=${geo.lat}&longitude=${geo.lon}&current=temperature_2m,weather_code,cloud_cover&temperature_unit=fahrenheit`;

  try {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 7000);
    const response = await fetch(url, { signal: controller.signal });
    window.clearTimeout(timeout);

    if (!response.ok) {
      throw new Error(`Open-Meteo HTTP ${response.status}`);
    }

    const data = (await response.json()) as {
      current?: {
        temperature_2m?: number;
        weather_code?: number;
        cloud_cover?: number;
      };
    };

    const current = data.current;
    if (!current || typeof current.temperature_2m !== 'number') {
      throw new Error('Missing current weather payload');
    }

    const code = typeof current.weather_code === 'number' ? current.weather_code : 0;
    const interpreted = interpretWmoCode(code);
    const weather: WeatherData = {
      temperatureF: Math.round(current.temperature_2m),
      condition: interpreted.condition,
      weatherCode: code,
      cloudCover:
        typeof current.cloud_cover === 'number' ? current.cloud_cover : 20,
      isRaining: interpreted.isRaining,
      isSnowing: interpreted.isSnowing,
      isFallback: false,
      fetchedAtMs: Date.now(),
    };
    weatherCache.set(skinId, weather);
    return weather;
  } catch {
    const fallback = cached ?? getFallbackWeather(skinId, geo);
    weatherCache.set(skinId, fallback);
    return fallback;
  }
}
