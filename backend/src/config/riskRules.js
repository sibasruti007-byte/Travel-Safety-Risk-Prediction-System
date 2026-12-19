/**
 * Explainable Rule-Based Travel Risk Configuration (NO AI/ML).
 * Single source of truth for category weights, thresholds, and scoring rules.
 */

export const RISK_WEIGHTS = {
  POLITICAL: 30,
  WEATHER: 25,
  DISASTER: 25,
  HEALTH: 20,
};

export const LEVEL_THRESHOLDS = {
  LOW_MAX: 33,
  MODERATE_MAX: 66,
};

export const LEVEL_RANK = {
  UNKNOWN: 0,
  LOW: 1,
  MODERATE: 2,
  HIGH: 3,
};

export const FEED_TTL_MS = {
  OPEN_METEO: 3 * 60 * 60 * 1000, // 3 hours
  GDACS: 6 * 60 * 60 * 1000, // 6 hours
  USGS: 6 * 60 * 60 * 1000, // 6 hours
  STATE_DEPT: 24 * 60 * 60 * 1000, // 24 hours
  WHO_DON: 24 * 60 * 60 * 1000, // 24 hours
  RELIEFWEB: 12 * 60 * 60 * 1000, // 12 hours
};

export const STATE_DEPT_LEVEL_MAP = {
  1: { level: 'LOW', score: 15, label: 'Level 1: Exercise Normal Precautions' },
  2: { level: 'MODERATE', score: 50, label: 'Level 2: Exercise Increased Caution' },
  3: { level: 'HIGH', score: 75, label: 'Level 3: Reconsider Travel' },
  4: { level: 'HIGH', score: 95, label: 'Level 4: Do Not Travel' },
};

// WMO Weather interpretation codes (Open-Meteo)
export const SEVERE_WMO_CODES_HIGH = new Set([65, 67, 75, 82, 86, 95, 96, 99]);
export const MODERATE_WMO_CODES = new Set([55, 57, 63, 66, 73, 77, 81, 85]);

export const WEATHER_THRESHOLDS = {
  WIND_GUST_HIGH_KMH: 75,
  WIND_GUST_MODERATE_KMH: 50,
  PRECIP_HIGH_MM: 50,
  PRECIP_MODERATE_MM: 20,
  TEMP_HIGH_C: 40,
  TEMP_MODERATE_HOT_C: 35,
  TEMP_LOW_EXTREME_C: -15,
  TEMP_MODERATE_COLD_C: -5,
};

export const DISASTER_THRESHOLDS = {
  SEARCH_RADIUS_KM: 350,
  EARTHQUAKE_LOOKBACK_DAYS: 14,
  QUAKE_HIGH_MAG: 6.0,
  QUAKE_MODERATE_MAG: 4.5,
};

export const HEALTH_THRESHOLDS = {
  LOOKBACK_DAYS: 90,
  HIGH_RISK_KEYWORDS: [
    'high risk',
    'ebola',
    'marburg',
    'lassa',
    'mpox',
    'cholera',
    'yellow fever',
    'mers-cov',
    'avian influenza',
    'pandemic',
    'public health emergency',
  ],
};

export function scoreToLevel(score) {
  if (score === null || score === undefined || Number.isNaN(score)) return 'UNKNOWN';
  if (score <= LEVEL_THRESHOLDS.LOW_MAX) return 'LOW';
  if (score <= LEVEL_THRESHOLDS.MODERATE_MAX) return 'MODERATE';
  return 'HIGH';
}
