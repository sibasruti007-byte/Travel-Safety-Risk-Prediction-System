/**
 * Mapping between ISO 3166-1 alpha-2 codes and US Department of State
 * cadataapi.state.gov country tags (which largely follow FIPS 10-4 / custom tags).
 */
export const ISO_TO_STATE_DEPT_TAG = {
  AF: 'AF',
  AL: 'AL',
  DZ: 'AG',
  AR: 'AR',
  AU: 'AS',
  AT: 'AU',
  BS: 'BF',
  BD: 'BG',
  BE: 'BE',
  BZ: 'BH',
  BO: 'BL',
  BR: 'BR',
  BG: 'BU',
  KH: 'CB',
  CA: 'CA',
  CL: 'CI',
  CN: 'CH',
  CO: 'CO',
  CR: 'CS',
  HR: 'HR',
  CU: 'CU',
  CY: 'CY',
  CZ: 'EZ',
  DK: 'DA',
  DO: 'DR',
  EC: 'EC',
  EG: 'EG',
  SV: 'ES',
  EE: 'EN',
  ET: 'ET',
  FI: 'FI',
  FR: 'FR',
  DE: 'GM',
  GH: 'GH',
  GR: 'GR',
  GT: 'GT',
  HT: 'HA',
  HN: 'HO',
  HU: 'HU',
  IS: 'IC',
  IN: 'IN',
  ID: 'ID',
  IR: 'IR',
  IQ: 'IZ',
  IE: 'EI',
  IL: 'IS',
  IT: 'IT',
  JM: 'JM',
  JP: 'JA',
  JO: 'JO',
  KZ: 'KZ',
  KE: 'KE',
  KR: 'KS',
  KW: 'KU',
  LA: 'LA',
  LV: 'LG',
  LB: 'LE',
  LT: 'LH',
  MY: 'MY',
  MX: 'MX',
  MA: 'MO',
  MM: 'BM',
  NP: 'NP',
  NL: 'NL',
  NZ: 'NZ',
  NI: 'NU',
  NG: 'NI',
  NO: 'NO',
  OM: 'MU',
  PK: 'PK',
  PA: 'PM',
  PY: 'PA',
  PE: 'PE',
  PH: 'RP',
  PL: 'PL',
  PT: 'PO',
  QA: 'QA',
  RO: 'RO',
  RU: 'RS',
  SA: 'SA',
  RS: 'RI',
  SG: 'SN',
  SK: 'LO',
  SI: 'SI',
  ZA: 'SF',
  ES: 'SP',
  LK: 'CE',
  SE: 'SW',
  CH: 'SZ',
  SY: 'SY',
  TW: 'TW',
  TH: 'TH',
  TR: 'TU',
  UA: 'UP',
  AE: 'AE',
  GB: 'UK',
  US: 'US',
  UY: 'UY',
  UZ: 'UZ',
  VE: 'VE',
  VN: 'VM',
  YE: 'YM',
  ZW: 'ZI',
};

export const STATE_DEPT_TAG_TO_ISO = Object.fromEntries(
  Object.entries(ISO_TO_STATE_DEPT_TAG).map(([iso, tag]) => [tag, iso])
);

export function isoToStateDeptTag(isoCode) {
  if (!isoCode) return null;
  const upper = String(isoCode).trim().toUpperCase();
  return ISO_TO_STATE_DEPT_TAG[upper] || upper;
}

export function stateDeptTagToIso(tag) {
  if (!tag) return null;
  const upper = String(tag).trim().toUpperCase();
  return STATE_DEPT_TAG_TO_ISO[upper] || upper;
}

function normalizeText(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Matches a US State Dept advisory record to a destination using explicit tag mapping first,
 * then ISO code, then country name prefix in the advisory Title.
 */
export function findAdvisoryForCountry(advisories, { isoCode, countryName, stateDeptTag } = {}) {
  if (!Array.isArray(advisories) || advisories.length === 0) return null;

  const expectedTag = (stateDeptTag || isoToStateDeptTag(isoCode) || '').toUpperCase();
  const normalizedCountry = normalizeText(countryName);

  // 1. Exact Category / tag match (cadataapi uses Category array like ["JA"])
  if (expectedTag) {
    const tagMatch = advisories.find((item) => {
      const cats = Array.isArray(item.Category)
        ? item.Category.map((c) => String(c).toUpperCase())
        : item.Category
          ? [String(item.Category).toUpperCase()]
          : [];
      return cats.includes(expectedTag);
    });
    if (tagMatch) return tagMatch;
  }

  // 2. Fallback: title prefix ("Japan - Level 1: Exercise Normal Precautions")
  if (normalizedCountry) {
    return (
      advisories.find((item) => {
        const title = normalizeText(item.Title);
        return (
          title.startsWith(`${normalizedCountry} `) ||
          title === normalizedCountry ||
          title.includes(` ${normalizedCountry} `)
        );
      }) || null
    );
  }

  return null;
}
