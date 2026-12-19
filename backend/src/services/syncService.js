import { evaluateGdacsForDestination, fetchGdacsGlobalEvents } from '../adapters/gdacsAdapter.js';
import { fetchWeatherRisk } from '../adapters/openMeteoAdapter.js';
import { fetchReliefWebForDestination } from '../adapters/reliefWebAdapter.js';
import {
  evaluateStateDeptForDestination,
  fetchStateDeptAdvisoriesGlobal,
  fetchStateDeptCountryInfo,
} from '../adapters/stateDeptAdapter.js';
import { fetchUsgsEarthquakeRisk } from '../adapters/usgsAdapter.js';
import { evaluateWhoDonForDestination, fetchWhoDonGlobal } from '../adapters/whoDonAdapter.js';
import { isoToStateDeptTag } from '../config/countryCodeMap.js';
import { FEED_TTL_MS } from '../config/riskRules.js';
import { computeDestinationRisk } from './riskEngine.js';

export const DEFAULT_DESTINATIONS = [
  {
    id: 'dest-tokyo',
    slug: 'tokyo-japan',
    name: 'Tokyo',
    countryName: 'Japan',
    isoCode: 'JP',
    stateDeptTag: 'JA',
    latitude: 35.6762,
    longitude: 139.6503,
    timezone: 'Asia/Tokyo',
    isFeatured: true,
    emergencyContactsJson: {
      sourceName: 'Japan National Tourism Organization / US State Dept',
      sourceUrl:
        'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Japan.html',
      contacts: [
        { label: 'Police', number: '110' },
        { label: 'Fire & Ambulance', number: '119' },
        { label: 'Japan Visitor Hotline (24/7)', number: '+81-50-3816-2787' },
      ],
    },
    safetyChecklistJson: [
      'Register your itinerary with your embassy or consulate before departure.',
      'Install an official earthquake and tsunami alert app (e.g., JNTO Safety Tips).',
      'Save local emergency numbers (110 Police, 119 Medical/Fire).',
    ],
  },
  {
    id: 'dest-lisbon',
    slug: 'lisbon-portugal',
    name: 'Lisbon',
    countryName: 'Portugal',
    isoCode: 'PT',
    stateDeptTag: 'PO',
    latitude: 38.7223,
    longitude: -9.1393,
    timezone: 'Europe/Lisbon',
    isFeatured: true,
    emergencyContactsJson: {
      sourceName: 'European 112 / US State Dept',
      sourceUrl:
        'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Portugal.html',
      contacts: [
        { label: 'General Emergency (Police, Fire, Medical)', number: '112' },
        { label: 'SNS 24 Health Line', number: '808 24 24 24' },
      ],
    },
    safetyChecklistJson: [
      'Save 112 for EU-wide police, fire, and medical emergencies.',
      'Watch belongings on crowded trams and transit corridors.',
      'Check regional heat and wildfire notices during dry summer months.',
    ],
  },
  {
    id: 'dest-reykjavik',
    slug: 'reykjavik-iceland',
    name: 'Reykjavik',
    countryName: 'Iceland',
    isoCode: 'IS',
    stateDeptTag: 'IC',
    latitude: 64.1466,
    longitude: -21.9426,
    timezone: 'Atlantic/Reykjavik',
    isFeatured: true,
    emergencyContactsJson: {
      sourceName: 'Icelandic 112 / SafeTravel.is',
      sourceUrl:
        'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Iceland.html',
      contacts: [{ label: 'National Emergency Line', number: '112' }],
    },
    safetyChecklistJson: [
      'Check SafeTravel.is and Icelandic Met Office road/weather advisories before driving.',
      'Review volcanic activity alerts before visiting Reykjanes or highland areas.',
      'Pack windproof, waterproof layers for rapid weather shifts.',
    ],
  },
  {
    id: 'dest-london',
    slug: 'london-united-kingdom',
    name: 'London',
    countryName: 'United Kingdom',
    isoCode: 'GB',
    stateDeptTag: 'UK',
    latitude: 51.5072,
    longitude: -0.1276,
    timezone: 'Europe/London',
    isFeatured: true,
    emergencyContactsJson: {
      sourceName: 'UK Government / US State Dept',
      sourceUrl:
        'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/UnitedKingdom.html',
      contacts: [
        { label: 'Emergency Services (Police, Fire, Ambulance)', number: '999' },
        { label: 'European Standard Emergency', number: '112' },
        { label: 'NHS Non-Emergency Medical', number: '111' },
      ],
    },
    safetyChecklistJson: [
      'Save 999 and 112 for UK emergency dispatch and 111 for NHS medical advice.',
      'Check UK ETA/passport entry validity before departure.',
      'Monitor Transport for London (TfL) notices and severe wind/flood warnings.',
    ],
  },
  {
    id: 'dest-bangkok',
    slug: 'bangkok-thailand',
    name: 'Bangkok',
    countryName: 'Thailand',
    isoCode: 'TH',
    stateDeptTag: 'TH',
    latitude: 13.7563,
    longitude: 100.5018,
    timezone: 'Asia/Bangkok',
    isFeatured: true,
    emergencyContactsJson: {
      sourceName: 'Tourism Authority of Thailand / US State Dept',
      sourceUrl:
        'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages/Thailand.html',
      contacts: [
        { label: 'Tourist Police (English)', number: '1155' },
        { label: 'Police', number: '191' },
        { label: 'Medical Emergency', number: '1669' },
      ],
    },
    safetyChecklistJson: [
      'Save Tourist Police (1155) and Medical Emergency (1669) in your phone.',
      'Verify recommended vaccinations, dengue precautions, and water safety before arrival.',
      'Monitor monsoon flood advisories and heat-index guidance.',
    ],
  },
  {
    id: 'dest-new-york',
    slug: 'new-york-united-states',
    name: 'New York',
    countryName: 'United States',
    isoCode: 'US',
    stateDeptTag: 'US',
    latitude: 40.7128,
    longitude: -74.006,
    timezone: 'America/New_York',
    isFeatured: true,
    emergencyContactsJson: {
      sourceName: 'NYC Emergency Management / USA.gov',
      sourceUrl: 'https://www.nyc.gov/site/em/index.page',
      contacts: [
        { label: 'Emergency (Police, Fire, Medical)', number: '911' },
        { label: 'NYC Non-Emergency & City Info', number: '311' },
      ],
    },
    safetyChecklistJson: [
      'Register for Notify NYC alerts for severe weather and transit disruptions.',
      'Keep emergency contacts (911 emergency, 311 city services) accessible offline.',
      'Verify health insurance coverage for US emergency medical care.',
    ],
  },
];

export function createSyncService({ db, config, fetchImpl = fetch }) {
  // In-memory TTL cache for global feeds and snapshot evaluation when DB is not yet configured
  const memoryCache = {
    globalFeeds: {
      GDACS: { data: null, fetchedAt: 0, error: null },
      STATE_DEPT: { data: null, fetchedAt: 0, error: null },
      WHO_DON: { data: null, fetchedAt: 0, error: null },
    },
    snapshots: new Map(), // key -> { computedAt, payload }
    destinations: new Map(DEFAULT_DESTINATIONS.map((d) => [d.slug, d])),
    countryInfo: new Map(),
  };

  const hasDb = () =>
    Boolean(config?.DATABASE_URL) && !/<[^>]+>/.test(String(config.DATABASE_URL));
  let dbCooldownUntil = 0;

  async function runDbSafely(fn, fallback = null) {
    if (!hasDb() || Date.now() < dbCooldownUntil) {
      return fallback;
    }
    let timer;
    try {
      const timeoutPromise = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('DB operation timed out')), 1500);
      });
      return await Promise.race([fn(), timeoutPromise]);
    } catch {
      dbCooldownUntil = Date.now() + 60_000;
      return fallback;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function logFeedSync(source, status, recordsFetched, errorMessage, durationMs) {
    void runDbSafely(() =>
      db.feedSyncLog.create({
        data: {
          source,
          status,
          recordsFetched,
          errorMessage: errorMessage ? String(errorMessage).slice(0, 500) : null,
          durationMs,
        },
      })
    );
  }

  async function getGlobalFeed(key, ttlMs, fetcher) {
    const entry = memoryCache.globalFeeds[key];
    if (entry.data && Date.now() - entry.fetchedAt < ttlMs) {
      return entry.data;
    }
    if (entry.inFlight) {
      return entry.inFlight;
    }

    const start = Date.now();
    entry.inFlight = (async () => {
      try {
        const data = await fetcher();
        entry.data = data;
        entry.fetchedAt = Date.now();
        entry.error = null;
        const count = data.features?.length ?? data.advisories?.length ?? data.items?.length ?? 0;
        logFeedSync(key, 'OK', count, null, Date.now() - start);
        return data;
      } catch (err) {
        entry.error = err.message;
        logFeedSync(key, 'ERROR', 0, err.message, Date.now() - start);
        return entry.data || null;
      } finally {
        entry.inFlight = null;
      }
    })();

    return entry.inFlight;
  }

  async function evaluateAndCacheDestination(destination, { startDate, endDate, forceRefresh = false } = {}) {
    const cacheKey = `${destination.slug}:${startDate || ''}:${endDate || ''}`;
    const cachedMem = memoryCache.snapshots.get(cacheKey);
    const SNAPSHOT_TTL_MS = 15 * 60 * 1000;

    if (!forceRefresh && cachedMem && Date.now() - cachedMem.computedAt < SNAPSHOT_TTL_MS) {
      return cachedMem.payload;
    }

    const [weatherResult, gdacsGlobal, usgsResult, stateDeptGlobal, whoGlobal, reliefWebResult] =
      await Promise.all([
        fetchWeatherRisk(
          {
            latitude: destination.latitude,
            longitude: destination.longitude,
            destinationName: destination.name,
            startDate,
            endDate,
          },
          { fetchImpl }
        ),
        getGlobalFeed('GDACS', FEED_TTL_MS.GDACS, () => fetchGdacsGlobalEvents({ fetchImpl })),
        fetchUsgsEarthquakeRisk(
          { latitude: destination.latitude, longitude: destination.longitude },
          { fetchImpl }
        ),
        getGlobalFeed('STATE_DEPT', FEED_TTL_MS.STATE_DEPT, () =>
          fetchStateDeptAdvisoriesGlobal({ fetchImpl })
        ),
        getGlobalFeed('WHO_DON', FEED_TTL_MS.WHO_DON, () => fetchWhoDonGlobal({ fetchImpl })),
        fetchReliefWebForDestination(
          { countryName: destination.countryName, appname: config?.RELIEFWEB_APPNAME },
          { fetchImpl }
        ),
      ]);

    const gdacsResult = evaluateGdacsForDestination(gdacsGlobal, {
      latitude: destination.latitude,
      longitude: destination.longitude,
      countryName: destination.countryName,
    });
    const stateDeptResult = evaluateStateDeptForDestination(stateDeptGlobal, {
      isoCode: destination.isoCode,
      countryName: destination.countryName,
      stateDeptTag: destination.stateDeptTag || isoToStateDeptTag(destination.isoCode),
    });
    const whoDonResult = evaluateWhoDonForDestination(whoGlobal, {
      countryName: destination.countryName,
    });

    const isPersistedDest = /^[a-f\d]{24}$/i.test(destination.id || '');
    let overrides = [];
    if (isPersistedDest) {
      overrides = await runDbSafely(
        () =>
          db.severityOverride.findMany({
            where: { destinationId: destination.id, active: true },
          }),
        []
      );
    }

    const computed = computeDestinationRisk({
      weatherResult,
      gdacsResult,
      usgsResult,
      stateDeptResult,
      whoDonResult,
      reliefWebResult,
      overrides,
    });

    const payload = {
      ...computed,
      recordedAt: new Date().toISOString(),
    };

    memoryCache.snapshots.set(cacheKey, { computedAt: Date.now(), payload });

    // Persist snapshot & alerts to MongoDB when DB is configured and this is a standard (non-dated) refresh
    if (!startDate && !endDate && isPersistedDest) {
      await runDbSafely(async () => {
        await db.riskSnapshot.create({
          data: {
            destinationId: destination.id,
            overallScore: computed.overallScore,
            overallLevel: computed.overallLevel,
            weatherLevel: computed.weatherLevel,
            disasterLevel: computed.disasterLevel,
            healthLevel: computed.healthLevel,
            politicalLevel: computed.politicalLevel,
            weatherScore: computed.weatherScore,
            disasterScore: computed.disasterScore,
            healthScore: computed.healthScore,
            politicalScore: computed.politicalScore,
            factorsJson: computed.factors,
            dataCompleteness: computed.dataCompleteness,
            forecastSummaryJson: computed.weatherMetrics,
          },
        });

        for (const alert of computed.alerts) {
          await db.alert.upsert({
            where: {
              source_externalId_destinationId: {
                source: alert.source,
                externalId: alert.externalId,
                destinationId: destination.id,
              },
            },
            update: {
              severity: alert.severity,
              title: alert.title,
              summary: alert.summary,
              sourceUrl: alert.sourceUrl,
              lastUpdatedAt: new Date(alert.lastUpdatedAt),
            },
            create: {
              destinationId: destination.id,
              externalId: alert.externalId,
              source: alert.source,
              category: alert.category,
              severity: alert.severity,
              title: alert.title,
              summary: alert.summary,
              sourceUrl: alert.sourceUrl,
              publishedAt: new Date(alert.publishedAt),
              lastUpdatedAt: new Date(alert.lastUpdatedAt),
            },
          });
        }
      });
    }

    return payload;
  }

  async function getSafetyDetails(destination) {
    const tag = destination.stateDeptTag || isoToStateDeptTag(destination.isoCode);
    if (tag && !memoryCache.countryInfo.has(tag)) {
      const info = await fetchStateDeptCountryInfo(
        { isoCode: destination.isoCode, stateDeptTag: tag },
        { fetchImpl }
      );
      memoryCache.countryInfo.set(tag, info);
    }

    return {
      emergencyContacts: destination.emergencyContactsJson || null,
      safetyChecklist: destination.safetyChecklistJson || [],
      stateDeptCountryInfo: tag ? memoryCache.countryInfo.get(tag) || null : null,
    };
  }

  async function getGlobalFeedsSnapshot() {
    const [gdacsGlobal, stateDeptGlobal, whoGlobal] = await Promise.all([
      getGlobalFeed('GDACS', FEED_TTL_MS.GDACS, () => fetchGdacsGlobalEvents({ fetchImpl })),
      getGlobalFeed('STATE_DEPT', FEED_TTL_MS.STATE_DEPT, () =>
        fetchStateDeptAdvisoriesGlobal({ fetchImpl })
      ),
      getGlobalFeed('WHO_DON', FEED_TTL_MS.WHO_DON, () => fetchWhoDonGlobal({ fetchImpl })),
    ]);
    return { gdacsGlobal, stateDeptGlobal, whoGlobal };
  }

  return {
    memoryCache,
    runDbSafely,
    evaluateAndCacheDestination,
    getSafetyDetails,
    getGlobalFeedsSnapshot,
  };
}
