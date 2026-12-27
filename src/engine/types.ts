export type ResidentState =
  | 'SLEEP'
  | 'BREW_DRINK'
  | 'COOK'
  | 'EAT'
  | 'READ'
  | 'WATCH_TV'
  | 'STRETCH'
  | 'WINDOW_GAZE';

export type PetState =
  | 'NAP_HEARTH'
  | 'NAP_SUNBEAM'
  | 'KITCHEN_SUPERVISE'
  | 'FOLLOW_RESIDENT'
  | 'WINDOW_WATCH'
  | 'GROOM_STRETCH';

export type FollowTarget = 'none' | 'resident' | 'pet';

export type SlotName =
  | 'bed'
  | 'stove'
  | 'counter'
  | 'table'
  | 'couch'
  | 'armchair'
  | 'window';

export type TimeMode = 'LIVE' | 'SCRUB';

export interface SoftNeeds {
  energy: number;
  hunger: number;
  comfort: number;
  leisure: number;
}

export interface PetNeeds {
  energy: number;
  hunger: number;
  curiosity: number;
  coziness: number;
}

export interface TvSession {
  title: string;
  episodeMinutes: number;
  minutesRemaining: number;
}

export interface ReadingSession {
  title: string;
  author: string;
  currentPage: number;
  totalPages: number;
  progressPct: number;
  sessionTargetMinutes: number;
  sessionElapsedMinutes: number;
}

export interface GeoCoordinates {
  lat: number;
  lon: number;
  timezone: string;
}

export interface WeatherData {
  temperatureF: number;
  condition: string;
  weatherCode: number;
  cloudCover: number;
  isRaining: boolean;
  isSnowing: boolean;
  isFallback: boolean;
  fetchedAtMs: number;
}

export interface SunEnvironment {
  azimuthRad: number;
  altitudeRad: number;
  altitudeDeg: number;
  sunPosition: [number, number, number];
  sunColor: string;
  sunIntensity: number;
  moonPosition: [number, number, number];
  moonIntensity: number;
  ambientColor: string;
  ambientIntensity: number;
  skyTopColor: string;
  skyHorizonColor: string;
  skyBottomColor: string;
  nightFactor: number;
  goldenHourFactor: number;
  lampsOn: boolean;
  localHourFloat: number;
  formattedTime: string;
  dateForSun: Date;
}
