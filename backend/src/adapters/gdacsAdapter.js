import { DISASTER_THRESHOLDS } from '../config/riskRules.js';
import { fetchJsonWithTimeout, haversineKm, stripHtml } from './baseAdapter.js';

const GDACS_SEARCH_URL = 'https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH';

function mapGdacsAlertLevel(level) {
  const lower = String(level || '').toLowerCase();
  if (lower === 'red') return { severity: 'HIGH', score: 85 };
  if (lower === 'orange') return { severity: 'MODERATE', score: 55 };
  return { severity: 'LOW', score: 20 };
}

export async function fetchGdacsGlobalEvents({ fetchImpl = fetch } = {}) {
  const toDate = new Date();
  const fromDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const fmt = (d) => d.toISOString().slice(0, 10);
  const url = `${GDACS_SEARCH_URL}?eventlist=EQ;TC;FL;VO;WF;DR&fromdate=${fmt(fromDate)}&todate=${fmt(toDate)}&pagesize=100`;

  const data = await fetchJsonWithTimeout(url, { fetchImpl });
  const features = Array.isArray(data.features) ? data.features : [];
  return {
    fetchedAt: new Date().toISOString(),
    sourceUrl: 'https://www.gdacs.org/',
    features,
  };
}

export function evaluateGdacsForDestination(globalFeed, { latitude, longitude, countryName }) {
  const sourceUrl = 'https://www.gdacs.org/';
  if (!globalFeed || !Array.isArray(globalFeed.features)) {
    return {
      source: 'GDACS',
      sourceName: 'GDACS Global Disasters',
      status: 'ERROR',
      lastUpdated: null,
      sourceUrl,
      category: 'DISASTER',
      rawLevelSignal: 'UNKNOWN',
      score: null,
      alerts: [],
      metrics: { matchedCount: 0 },
      error: 'GDACS feed unavailable',
    };
  }

  const normalizedCountry = String(countryName || '').trim().toLowerCase();
  const matched = [];

  for (const feature of globalFeed.features) {
    const props = feature.properties || {};
    const coords = feature.geometry?.coordinates;
    const evLon = Array.isArray(coords) ? Number(coords[0]) : null;
    const evLat = Array.isArray(coords) ? Number(coords[1]) : null;
    const distanceKm =
      evLat !== null && evLon !== null && !Number.isNaN(evLat) && !Number.isNaN(evLon)
        ? haversineKm(latitude, longitude, evLat, evLon)
        : null;

    const eventCountry = String(props.country || '').toLowerCase();
    const countryMatches = Boolean(normalizedCountry && eventCountry.includes(normalizedCountry));
    const withinRadius = distanceKm !== null && distanceKm <= DISASTER_THRESHOLDS.SEARCH_RADIUS_KM;

    if (countryMatches || withinRadius) {
      const { severity, score } = mapGdacsAlertLevel(props.alertlevel);
      matched.push({
        externalId: `gdacs-${props.eventtype || 'EV'}-${props.eventid || feature.id}`,
        source: 'GDACS',
        category: 'DISASTER',
        severity,
        score,
        title: stripHtml(props.name || props.htmldescription || `${props.eventtype} Event`),
        summary: stripHtml(
          props.description ||
            `${props.eventtype || 'Disaster'} alert (${props.alertlevel || 'Green'}) in ${props.country || 'region'}`
        ),
        sourceUrl: props.url?.report || sourceUrl,
        publishedAt: props.fromdate ? new Date(props.fromdate).toISOString() : globalFeed.fetchedAt,
        lastUpdatedAt: props.todate ? new Date(props.todate).toISOString() : globalFeed.fetchedAt,
        latitude: evLat !== null && !Number.isNaN(evLat) ? evLat : null,
        longitude: evLon !== null && !Number.isNaN(evLon) ? evLon : null,
        distanceKm: distanceKm !== null ? Math.round(distanceKm) : null,
      });
    }
  }

  const maxScore = matched.length > 0 ? Math.max(...matched.map((m) => m.score)) : 10;
  const rawLevelSignal = maxScore >= 67 ? 'HIGH' : maxScore >= 34 ? 'MODERATE' : 'LOW';

  return {
    source: 'GDACS',
    sourceName: 'GDACS Global Disasters',
    status: 'OK',
    lastUpdated: globalFeed.fetchedAt,
    sourceUrl,
    category: 'DISASTER',
    rawLevelSignal,
    score: maxScore,
    alerts: matched.map(({ score: _s, ...alert }) => alert),
    metrics: { matchedCount: matched.length },
    error: null,
  };
}
