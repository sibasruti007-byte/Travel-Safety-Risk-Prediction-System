import { findAdvisoryForCountry, isoToStateDeptTag } from '../config/countryCodeMap.js';
import { STATE_DEPT_LEVEL_MAP } from '../config/riskRules.js';
import { fetchJsonWithTimeout, stripHtml } from './baseAdapter.js';

const ADVISORIES_URL = 'https://cadataapi.state.gov/api/TravelAdvisories';
const COUNTRY_INFO_URL = 'https://cadataapi.state.gov/api/CountryTravelInformation';

const RISK_INDICATOR_PATTERNS = [
  { label: 'Crime', pattern: /\b(violent crime|crime|robbery|theft|assault|carjacking)\b/i },
  { label: 'Terrorism', pattern: /\b(terrorism|terrorist)\b/i },
  { label: 'Civil Unrest', pattern: /\b(civil unrest|demonstrations?|protests?|strikes?|curfews?)\b/i },
  { label: 'Armed Conflict', pattern: /\b(armed conflict|war|military|hostilities|crossfire)\b/i },
  { label: 'Kidnapping', pattern: /\b(kidnapping|kidnap|hostage)\b/i },
  { label: 'Wrongful Detention', pattern: /\b(wrongful detention|arbitrary arrest|arbitrary detention)\b/i },
  { label: 'Health', pattern: /\b(health|disease|outbreak|medical infrastructure)\b/i },
  { label: 'Natural Disaster', pattern: /\b(earthquake|tsunami|volcan|hurricane|typhoon|flood|cyclone|wildfire)\b/i },
];

export function parseAdvisoryLevelNumber(title) {
  const match = String(title || '').match(/Level\s+([1-4])/i);
  return match ? Number(match[1]) : null;
}

export function extractPoliticalRiskIndicators(summaryText) {
  const text = String(summaryText || '');
  if (!text) return [];
  return RISK_INDICATOR_PATTERNS.filter((entry) => entry.pattern.test(text)).map(
    (entry) => entry.label
  );
}

export async function fetchStateDeptAdvisoriesGlobal({ fetchImpl = fetch } = {}) {
  const data = await fetchJsonWithTimeout(ADVISORIES_URL, { fetchImpl });
  const list = Array.isArray(data) ? data : [];
  return {
    fetchedAt: new Date().toISOString(),
    sourceUrl: 'https://travel.state.gov/content/travel/en/traveladvisories/traveladvisories.html',
    advisories: list,
  };
}

export function evaluateStateDeptForDestination(
  globalFeed,
  { isoCode, countryName, stateDeptTag }
) {
  const fallbackUrl =
    'https://travel.state.gov/content/travel/en/traveladvisories/traveladvisories.html';

  if (!globalFeed || !Array.isArray(globalFeed.advisories)) {
    return {
      source: 'STATE_DEPT',
      sourceName: 'US Department of State Travel Advisories',
      status: 'ERROR',
      lastUpdated: null,
      sourceUrl: fallbackUrl,
      category: 'POLITICAL',
      rawLevelSignal: 'UNKNOWN',
      score: null,
      alerts: [],
      metrics: { advisoryLevel: null },
      error: 'US State Department advisory feed unavailable',
    };
  }

  const matched = findAdvisoryForCountry(globalFeed.advisories, {
    isoCode,
    countryName,
    stateDeptTag,
  });

  if (!matched) {
    const isUsDomestic = String(isoCode || '').toUpperCase() === 'US';
    return {
      source: 'STATE_DEPT',
      sourceName: 'US Department of State Travel Advisories',
      status: 'OK',
      lastUpdated: globalFeed.fetchedAt,
      sourceUrl: fallbackUrl,
      category: 'POLITICAL',
      rawLevelSignal: 'UNKNOWN',
      score: null,
      alerts: [],
      metrics: {
        advisoryLevel: null,
        riskIndicators: [],
        advisorySummary: null,
        reason: isUsDomestic
          ? 'Domestic US territory — US State Dept issues international travel advisories only; confirm with FEMA, NWS, and local authorities.'
          : `No matching State Dept advisory found for ${countryName || isoCode}`,
      },
      error: null,
    };
  }

  const levelNum = parseAdvisoryLevelNumber(matched.Title);
  const mapped = levelNum ? STATE_DEPT_LEVEL_MAP[levelNum] : null;
  const rawLevelSignal = mapped ? mapped.level : 'UNKNOWN';
  const score = mapped ? mapped.score : null;
  const sourceUrl = matched.Link || fallbackUrl;
  const updatedAt = matched.Updated
    ? new Date(matched.Updated).toISOString()
    : matched.Published
      ? new Date(matched.Published).toISOString()
      : globalFeed.fetchedAt;

  const fullSummary = stripHtml(matched.Summary);
  const riskIndicators = extractPoliticalRiskIndicators(fullSummary);
  const summary = fullSummary.slice(0, 1200);
  const shortSummary = fullSummary.slice(0, 240);

  const alerts = [
    {
      externalId: `state-dept-${matched.id || isoToStateDeptTag(isoCode) || countryName}`,
      source: 'STATE_DEPT',
      category: 'POLITICAL',
      severity: rawLevelSignal,
      title: matched.Title || `Travel Advisory for ${countryName}`,
      summary: summary || mapped?.label || 'Official US Department of State travel advisory.',
      sourceUrl,
      publishedAt: matched.Published ? new Date(matched.Published).toISOString() : updatedAt,
      lastUpdatedAt: updatedAt,
    },
  ];

  return {
    source: 'STATE_DEPT',
    sourceName: 'US Department of State Travel Advisories',
    status: 'OK',
    lastUpdated: updatedAt,
    sourceUrl,
    category: 'POLITICAL',
    rawLevelSignal,
    score,
    alerts,
    metrics: {
      advisoryLevel: levelNum,
      advisoryLabel: mapped?.label || matched.Title,
      advisoryTitle: matched.Title || null,
      riskIndicators,
      advisorySummary: shortSummary || null,
      fullAdvisorySummary: summary || null,
      matchedTag: Array.isArray(matched.Category) ? matched.Category[0] : matched.Category || null,
    },
    error: null,
  };
}

export async function fetchStateDeptCountryInfo({ isoCode, stateDeptTag }, { fetchImpl = fetch } = {}) {
  const tag = (stateDeptTag || isoToStateDeptTag(isoCode) || '').toUpperCase();
  if (!tag) return null;

  try {
    const data = await fetchJsonWithTimeout(`${COUNTRY_INFO_URL}/${encodeURIComponent(tag)}`, {
      fetchImpl,
    });
    const record = Array.isArray(data) ? data[0] : data;
    if (!record) return null;

    return {
      sourceName: 'US Department of State Country Travel Information',
      sourceUrl:
        record.url ||
        'https://travel.state.gov/content/travel/en/international-travel/International-Travel-Country-Information-Pages.html',
      geopoliticalArea: record.geopoliticalarea || null,
      destinationDescription: stripHtml(record.destination_description || '').slice(0, 600) || null,
      embassyInfo:
        stripHtml(record.travel_embassyAndConsulate || record.embassy_location_and_contact_info || '').slice(
          0,
          800
        ) || null,
      safetyNotes: stripHtml(record.safety_and_security || '').slice(0, 900) || null,
      localLaws: stripHtml(record.local_laws_and_special_circumstances || '').slice(0, 900) || null,
      entryExit: stripHtml(record.entry_exit_requirements || '').slice(0, 900) || null,
      transportation: stripHtml(record.travel_transportation || '').slice(0, 700) || null,
      healthNotes: stripHtml(record.health || '').slice(0, 900) || null,
      lastUpdated: record.last_update_date || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}
