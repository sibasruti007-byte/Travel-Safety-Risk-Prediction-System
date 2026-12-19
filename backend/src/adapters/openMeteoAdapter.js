import {
  MODERATE_WMO_CODES,
  SEVERE_WMO_CODES_HIGH,
  WEATHER_THRESHOLDS,
} from '../config/riskRules.js';
import { fetchJsonWithTimeout } from './baseAdapter.js';

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

const WMO_LABELS = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Fog',
  48: 'Depositing rime fog',
  51: 'Light drizzle',
  53: 'Moderate drizzle',
  55: 'Dense drizzle',
  61: 'Slight rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  66: 'Light freezing rain',
  67: 'Heavy freezing rain',
  71: 'Slight snow',
  73: 'Moderate snow',
  75: 'Heavy snow',
  77: 'Snow grains',
  80: 'Slight rain showers',
  81: 'Moderate rain showers',
  82: 'Violent rain showers',
  85: 'Slight snow showers',
  86: 'Heavy snow showers',
  95: 'Thunderstorm',
  96: 'Thunderstorm with slight hail',
  99: 'Thunderstorm with heavy hail',
};

export async function searchLocations(query, { count = 15, fetchImpl = fetch } = {}) {
  const trimmed = String(query || '').trim();
  if (trimmed.length < 2) return [];

  const url = `${GEOCODING_URL}?name=${encodeURIComponent(trimmed)}&count=${count}&language=en&format=json`;
  const data = await fetchJsonWithTimeout(url, { fetchImpl });
  if (!Array.isArray(data.results)) return [];

  return data.results.map((item) => ({
    externalId: String(item.id),
    name: item.name,
    countryName: item.country || item.admin1 || 'Unknown',
    isoCode: (item.country_code || '').toUpperCase(),
    latitude: item.latitude,
    longitude: item.longitude,
    timezone: item.timezone || 'UTC',
    admin1: item.admin1 || null,
    featureCode: item.feature_code || null,
    population: item.population || 0,
  }));
}

export async function fetchWeatherRisk(
  { latitude, longitude, destinationName, startDate, endDate },
  { fetchImpl = fetch } = {}
) {
  const sourceUrl = `https://open-meteo.com/en/docs#latitude=${latitude}&longitude=${longitude}`;
  const url =
    `${FORECAST_URL}?latitude=${encodeURIComponent(latitude)}&longitude=${encodeURIComponent(longitude)}` +
    `&current=temperature_2m,weather_code,wind_gusts_10m,precipitation` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_gusts_10m_max` +
    `&forecast_days=16&timezone=auto`;

  try {
    const data = await fetchJsonWithTimeout(url, { fetchImpl });
    const nowIso = new Date().toISOString();
    const daily = data.daily || {};
    const dates = Array.isArray(daily.time) ? daily.time : [];

    // Filter forecast days to trip window if provided and overlapping the 16-day horizon
    const startStr = startDate ? new Date(startDate).toISOString().slice(0, 10) : null;
    const endStr = endDate ? new Date(endDate).toISOString().slice(0, 10) : null;

    let selectedIndices = [];
    const hasWindow = Boolean(startStr || endStr);
    if (hasWindow) {
      selectedIndices = dates
        .map((d, idx) => ({ d, idx }))
        .filter(({ d }) => (!startStr || d >= startStr) && (!endStr || d <= endStr))
        .map(({ idx }) => idx);
    }

    const usedTripWindow = Boolean(hasWindow && selectedIndices.length > 0);
    if (selectedIndices.length === 0) {
      // Default to next 7 days for current destination outlook
      selectedIndices = dates.slice(0, 7).map((_, idx) => idx);
    }

    const forecastDays = selectedIndices.map((i) => ({
      date: dates[i],
      weatherCode: daily.weather_code?.[i] ?? null,
      weatherLabel: WMO_LABELS[daily.weather_code?.[i]] || 'Weather update',
      tempMaxC: daily.temperature_2m_max?.[i] ?? null,
      tempMinC: daily.temperature_2m_min?.[i] ?? null,
      precipMm: daily.precipitation_sum?.[i] ?? 0,
      windGustMaxKmh: daily.wind_gusts_10m_max?.[i] ?? 0,
    }));

    const current = data.current || {};
    const maxWindKmh = Math.max(
      current.wind_gusts_10m ?? 0,
      ...forecastDays.map((d) => d.windGustMaxKmh ?? 0)
    );
    const maxPrecipMm = Math.max(0, ...forecastDays.map((d) => d.precipMm ?? 0));
    const maxTempC = Math.max(
      current.temperature_2m ?? -99,
      ...forecastDays.map((d) => d.tempMaxC ?? -99)
    );
    const minTempC = Math.min(
      current.temperature_2m ?? 99,
      ...forecastDays.map((d) => d.tempMinC ?? 99)
    );
    const allCodes = [current.weather_code, ...forecastDays.map((d) => d.weatherCode)].filter(
      (c) => c !== null && c !== undefined
    );

    const reasons = [];
    let score = 12;

    if (allCodes.some((c) => SEVERE_WMO_CODES_HIGH.has(c))) {
      score = Math.max(score, 78);
      const code = allCodes.find((c) => SEVERE_WMO_CODES_HIGH.has(c));
      reasons.push(`Severe weather forecast (${WMO_LABELS[code] || `WMO ${code}`})`);
    } else if (allCodes.some((c) => MODERATE_WMO_CODES.has(c))) {
      score = Math.max(score, 48);
      const code = allCodes.find((c) => MODERATE_WMO_CODES.has(c));
      reasons.push(`Moderate adverse weather (${WMO_LABELS[code] || `WMO ${code}`})`);
    }

    if (maxWindKmh >= WEATHER_THRESHOLDS.WIND_GUST_HIGH_KMH) {
      score = Math.max(score, 76);
      reasons.push(`Strong wind gusts up to ${Math.round(maxWindKmh)} km/h`);
    } else if (maxWindKmh >= WEATHER_THRESHOLDS.WIND_GUST_MODERATE_KMH) {
      score = Math.max(score, 46);
      reasons.push(`Elevated wind gusts up to ${Math.round(maxWindKmh)} km/h`);
    }

    if (maxPrecipMm >= WEATHER_THRESHOLDS.PRECIP_HIGH_MM) {
      score = Math.max(score, 74);
      reasons.push(`Heavy daily precipitation up to ${Math.round(maxPrecipMm)} mm`);
    } else if (maxPrecipMm >= WEATHER_THRESHOLDS.PRECIP_MODERATE_MM) {
      score = Math.max(score, 45);
      reasons.push(`Notable daily rainfall up to ${Math.round(maxPrecipMm)} mm`);
    }

    if (maxTempC >= WEATHER_THRESHOLDS.TEMP_HIGH_C) {
      score = Math.max(score, 75);
      reasons.push(`Extreme heat forecast up to ${Math.round(maxTempC)}°C`);
    } else if (maxTempC >= WEATHER_THRESHOLDS.TEMP_MODERATE_HOT_C) {
      score = Math.max(score, 45);
      reasons.push(`High heat forecast up to ${Math.round(maxTempC)}°C`);
    }

    if (minTempC <= WEATHER_THRESHOLDS.TEMP_LOW_EXTREME_C) {
      score = Math.max(score, 74);
      reasons.push(`Extreme cold forecast down to ${Math.round(minTempC)}°C`);
    } else if (minTempC <= WEATHER_THRESHOLDS.TEMP_MODERATE_COLD_C) {
      score = Math.max(score, 42);
      reasons.push(`Sub-freezing conditions down to ${Math.round(minTempC)}°C`);
    }

    if (reasons.length === 0) {
      reasons.push(
        `No severe weather thresholds triggered (${Math.round(current.temperature_2m ?? maxTempC)}°C, max gusts ${Math.round(maxWindKmh)} km/h)`
      );
    }

    const rawLevelSignal = score >= 67 ? 'HIGH' : score >= 34 ? 'MODERATE' : 'LOW';
    const alerts =
      rawLevelSignal !== 'LOW'
        ? [
            {
              externalId: `open-meteo-${latitude}-${longitude}-${dates[0] || 'now'}`,
              source: 'OPEN_METEO',
              category: 'WEATHER',
              severity: rawLevelSignal,
              title: `Weather Advisory for ${destinationName || 'Destination'}`,
              summary: reasons.join('; '),
              sourceUrl,
              publishedAt: nowIso,
              lastUpdatedAt: nowIso,
            },
          ]
        : [];

    return {
      source: 'OPEN_METEO',
      sourceName: 'Open-Meteo Weather & Forecast',
      status: 'OK',
      lastUpdated: nowIso,
      sourceUrl,
      category: 'WEATHER',
      rawLevelSignal,
      score,
      alerts,
      metrics: {
        currentTempC: current.temperature_2m ?? null,
        currentWeatherLabel: WMO_LABELS[current.weather_code] || 'Current conditions',
        maxWindKmh: Math.round(maxWindKmh),
        maxPrecipMm: Math.round(maxPrecipMm * 10) / 10,
        maxTempC: maxTempC > -90 ? Math.round(maxTempC) : null,
        minTempC: minTempC < 90 ? Math.round(minTempC) : null,
        usedTripWindow,
        forecastDays,
        reasons,
      },
      error: null,
    };
  } catch (err) {
    return {
      source: 'OPEN_METEO',
      sourceName: 'Open-Meteo Weather & Forecast',
      status: 'ERROR',
      lastUpdated: null,
      sourceUrl,
      category: 'WEATHER',
      rawLevelSignal: 'UNKNOWN',
      score: null,
      alerts: [],
      metrics: { reasons: ['Weather feed unavailable'] },
      error: err.message,
    };
  }
}
