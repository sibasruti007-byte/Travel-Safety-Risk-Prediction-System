import { fetchJsonWithTimeout } from './baseAdapter.js';

export async function fetchReliefWebForDestination({ countryName, appname }, { fetchImpl = fetch } = {}) {
  const sourceUrl = 'https://reliefweb.int/disasters';
  if (!appname) {
    return {
      source: 'RELIEFWEB',
      sourceName: 'ReliefWeb Disasters',
      status: 'DISABLED',
      lastUpdated: null,
      sourceUrl,
      category: 'DISASTER',
      rawLevelSignal: 'UNKNOWN',
      score: null,
      alerts: [],
      metrics: { disabled: true },
      error: null,
    };
  }

  try {
    const url = `https://api.reliefweb.int/v1/disasters?appname=${encodeURIComponent(appname)}&filter[field]=country.name&filter[value]=${encodeURIComponent(countryName)}&limit=5`;
    const data = await fetchJsonWithTimeout(url, { fetchImpl });
    const nowIso = new Date().toISOString();
    const items = Array.isArray(data?.data) ? data.data : [];
    const alerts = items.map((d) => ({
      externalId: `reliefweb-${d.id}`,
      source: 'RELIEFWEB',
      category: 'DISASTER',
      severity: 'MODERATE',
      title: d.fields?.name || 'ReliefWeb Disaster Notice',
      summary: `Active ReliefWeb disaster listing for ${countryName}.`,
      sourceUrl: d.fields?.url || sourceUrl,
      publishedAt: d.fields?.date?.created || nowIso,
      lastUpdatedAt: d.fields?.date?.changed || nowIso,
    }));

    return {
      source: 'RELIEFWEB',
      sourceName: 'ReliefWeb Disasters',
      status: 'OK',
      lastUpdated: nowIso,
      sourceUrl,
      category: 'DISASTER',
      rawLevelSignal: alerts.length > 0 ? 'MODERATE' : 'LOW',
      score: alerts.length > 0 ? 48 : 10,
      alerts,
      metrics: { count: alerts.length },
      error: null,
    };
  } catch (err) {
    return {
      source: 'RELIEFWEB',
      sourceName: 'ReliefWeb Disasters',
      status: 'ERROR',
      lastUpdated: null,
      sourceUrl,
      category: 'DISASTER',
      rawLevelSignal: 'UNKNOWN',
      score: null,
      alerts: [],
      metrics: {},
      error: err.message,
    };
  }
}
