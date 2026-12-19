import { DISASTER_THRESHOLDS } from '../config/riskRules.js';
import { fetchJsonWithTimeout } from './baseAdapter.js';

const USGS_QUERY_URL = 'https://earthquake.usgs.gov/fdsnws/event/1/query';

export async function fetchUsgsEarthquakeRisk(
  { latitude, longitude, radiusKm = DISASTER_THRESHOLDS.SEARCH_RADIUS_KM },
  { fetchImpl = fetch } = {}
) {
  const startDate = new Date(
    Date.now() - DISASTER_THRESHOLDS.EARTHQUAKE_LOOKBACK_DAYS * 24 * 60 * 60 * 1000
  ).toISOString();

  const url =
    `${USGS_QUERY_URL}?format=geojson&starttime=${encodeURIComponent(startDate)}` +
    `&latitude=${encodeURIComponent(latitude)}&longitude=${encodeURIComponent(longitude)}` +
    `&maxradiuskm=${encodeURIComponent(radiusKm)}&minmagnitude=3.5&orderby=magnitude&limit=10`;

  const sourceUrl = 'https://earthquake.usgs.gov/earthquakes/map/';

  try {
    const data = await fetchJsonWithTimeout(url, { fetchImpl });
    const nowIso = new Date().toISOString();
    const features = Array.isArray(data.features) ? data.features : [];

    let maxMag = 0;
    const alerts = [];

    for (const f of features) {
      const props = f.properties || {};
      const mag = Number(props.mag ?? 0);
      if (mag > maxMag) maxMag = mag;

      const severity =
        mag >= DISASTER_THRESHOLDS.QUAKE_HIGH_MAG
          ? 'HIGH'
          : mag >= DISASTER_THRESHOLDS.QUAKE_MODERATE_MAG
            ? 'MODERATE'
            : 'LOW';

      if (mag >= DISASTER_THRESHOLDS.QUAKE_MODERATE_MAG) {
        const coords = Array.isArray(f.geometry?.coordinates) ? f.geometry.coordinates : [];
        alerts.push({
          externalId: `usgs-${f.id}`,
          source: 'USGS',
          category: 'DISASTER',
          severity,
          title: `M${mag.toFixed(1)} Earthquake — ${props.place || 'Near destination'}`,
          summary: `Recorded magnitude ${mag.toFixed(1)} earthquake within ${radiusKm} km radius.`,
          sourceUrl: props.url || sourceUrl,
          publishedAt: props.time ? new Date(props.time).toISOString() : nowIso,
          lastUpdatedAt: props.updated ? new Date(props.updated).toISOString() : nowIso,
          latitude: coords.length >= 2 ? Number(coords[1]) : null,
          longitude: coords.length >= 2 ? Number(coords[0]) : null,
          magnitude: mag,
        });
      }
    }

    const score =
      maxMag >= DISASTER_THRESHOLDS.QUAKE_HIGH_MAG
        ? 85
        : maxMag >= DISASTER_THRESHOLDS.QUAKE_MODERATE_MAG
          ? 52
          : 10;
    const rawLevelSignal = score >= 67 ? 'HIGH' : score >= 34 ? 'MODERATE' : 'LOW';

    return {
      source: 'USGS',
      sourceName: 'USGS Earthquake Catalog',
      status: 'OK',
      lastUpdated: nowIso,
      sourceUrl,
      category: 'DISASTER',
      rawLevelSignal,
      score,
      alerts,
      metrics: {
        quakeCount: features.length,
        maxMagnitude: maxMag || null,
      },
      error: null,
    };
  } catch (err) {
    return {
      source: 'USGS',
      sourceName: 'USGS Earthquake Catalog',
      status: 'ERROR',
      lastUpdated: null,
      sourceUrl,
      category: 'DISASTER',
      rawLevelSignal: 'UNKNOWN',
      score: null,
      alerts: [],
      metrics: { quakeCount: 0, maxMagnitude: null },
      error: err.message,
    };
  }
}
