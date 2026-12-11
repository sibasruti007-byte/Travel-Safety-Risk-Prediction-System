import { HEALTH_THRESHOLDS } from '../config/riskRules.js';
import { fetchJsonWithTimeout, stripHtml } from './baseAdapter.js';

const WHO_DON_URL = 'https://www.who.int/api/news/diseaseoutbreaknews';

export async function fetchWhoDonGlobal({ fetchImpl = fetch } = {}) {
  const url = `${WHO_DON_URL}?$orderby=${encodeURIComponent('PublicationDate desc')}&$top=40`;
  const data = await fetchJsonWithTimeout(url, { fetchImpl });
  const items = Array.isArray(data?.value) ? data.value : Array.isArray(data) ? data : [];
  return {
    fetchedAt: new Date().toISOString(),
    sourceUrl: 'https://www.who.int/emergencies/disease-outbreak-news',
    items,
  };
}

export function evaluateWhoDonForDestination(globalFeed, { countryName }) {
  const baseUrl = 'https://www.who.int/emergencies/disease-outbreak-news';
  if (!globalFeed || !Array.isArray(globalFeed.items)) {
    return {
      source: 'WHO_DON',
      sourceName: 'WHO Disease Outbreak News',
      status: 'ERROR',
      lastUpdated: null,
      sourceUrl: baseUrl,
      category: 'HEALTH',
      rawLevelSignal: 'UNKNOWN',
      score: null,
      alerts: [],
      metrics: { outbreakCount: 0 },
      error: 'WHO Disease Outbreak News feed unavailable',
    };
  }

  const cutoffMs = Date.now() - HEALTH_THRESHOLDS.LOOKBACK_DAYS * 24 * 60 * 60 * 1000;
  const countryLower = String(countryName || '').trim().toLowerCase();
  const alerts = [];
  let maxScore = 10;

  if (countryLower) {
    for (const item of globalFeed.items) {
      const pubDate = item.PublicationDate ? new Date(item.PublicationDate) : null;
      if (pubDate && !Number.isNaN(pubDate.getTime()) && pubDate.getTime() < cutoffMs) {
        continue;
      }

      const title = String(item.Title || '');
      const overview = stripHtml(item.Overview || '');
      const assessment = stripHtml(item.Assessment || '');
      const haystack = `${title} ${overview}`.toLowerCase();

      if (haystack.includes(countryLower)) {
        const riskText = `${title} ${assessment}`.toLowerCase();
        const isHigh = HEALTH_THRESHOLDS.HIGH_RISK_KEYWORDS.some((kw) => riskText.includes(kw));
        const severity = isHigh ? 'HIGH' : 'MODERATE';
        const score = isHigh ? 78 : 48;
        if (score > maxScore) maxScore = score;

        const itemUrl = item.ItemDefaultUrl
          ? `https://www.who.int${item.ItemDefaultUrl}`
          : baseUrl;

        alerts.push({
          externalId: `who-don-${item.DonId || item.UrlName || title.slice(0, 24)}`,
          source: 'WHO_DON',
          category: 'HEALTH',
          severity,
          title: title || 'WHO Disease Outbreak Notice',
          summary: (overview || assessment || 'WHO Disease Outbreak News update.').slice(0, 380),
          sourceUrl: itemUrl,
          publishedAt: pubDate ? pubDate.toISOString() : globalFeed.fetchedAt,
          lastUpdatedAt: item.LastModified
            ? new Date(item.LastModified).toISOString()
            : globalFeed.fetchedAt,
        });
      }
    }
  }

  const rawLevelSignal = maxScore >= 67 ? 'HIGH' : maxScore >= 34 ? 'MODERATE' : 'LOW';
  return {
    source: 'WHO_DON',
    sourceName: 'WHO Disease Outbreak News',
    status: 'OK',
    lastUpdated: globalFeed.fetchedAt,
    sourceUrl: baseUrl,
    category: 'HEALTH',
    rawLevelSignal,
    score: maxScore,
    alerts,
    metrics: {
      outbreakCount: alerts.length,
      lookbackDays: HEALTH_THRESHOLDS.LOOKBACK_DAYS,
    },
    error: null,
  };
}
