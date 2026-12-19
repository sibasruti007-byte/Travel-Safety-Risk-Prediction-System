/**
 * Mapping between ISO 3166-1 alpha-2 codes and US Department of State
 * cadataapi.state.gov country tags (which largely follow FIPS 10-4 / custom tags).
 */
export const ISO_TO_STATE_DEPT_TAG = {
  AF: 'AF',
  AL: 'AL',
  DZ: 'AG',
  AD: 'AN',
  AO: 'AO',
  AI: 'AV',
  AQ: 'AY',
  AG: 'AC',
  AR: 'AR',
  AM: 'AM',
  AW: 'AA',
  AU: 'AS',
  AT: 'AU',
  AZ: 'AJ',
  BS: 'BF',
  BH: 'BA',
  BD: 'BG',
  BY: 'BO',
  BE: 'BE',
  BZ: 'BH',
  BJ: 'BN',
  BM: 'BD',
  BO: 'BL',
  BA: 'BK',
  BW: 'BC',
  BR: 'BR',
  BN: 'BX',
  BG: 'BU',
  BF: 'UV',
  BI: 'BY',
  KH: 'CB',
  CM: 'CM',
  CA: 'CA',
  KY: 'CJ',
  CF: 'CT',
  TD: 'CD',
  CL: 'CI',
  CN: 'CH',
  CO: 'CO',
  KM: 'CN',
  CG: 'CF',
  CD: 'CG',
  CR: 'CS',
  HR: 'HR',
  CU: 'CU',
  CW: 'UC',
  CY: 'CY',
  CZ: 'EZ',
  DK: 'DA',
  DM: 'DO',
  DO: 'DR',
  EC: 'EC',
  EG: 'EG',
  SV: 'ES',
  GQ: 'EK',
  EE: 'EN',
  ET: 'ET',
  FI: 'FI',
  FR: 'FR',
  GF: 'A2',
  PF: 'FP',
  GA: 'GB',
  GM: 'GA',
  GE: 'GG',
  DE: 'GM',
  GH: 'GH',
  GR: 'GR',
  GD: 'GJ',
  GT: 'GT',
  GN: 'GV',
  GY: 'GY',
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
  KI: 'KR',
  KP: 'KN',
  KR: 'KS',
  XK: 'KV',
  KW: 'KU',
  LA: 'LA',
  LV: 'LG',
  LB: 'LE',
  LS: 'LT',
  LR: 'LI',
  LY: 'LY',
  LI: 'LS',
  LT: 'LH',
  MG: 'MA',
  MW: 'MI',
  MY: 'MY',
  ML: 'ML',
  MH: 'RM',
  MR: 'MR',
  MU: 'MP',
  MX: 'MX',
  MC: 'MN',
  MN: 'MG',
  ME: 'MJ',
  MA: 'MO',
  MZ: 'MZ',
  MM: 'BM',
  NA: 'WA',
  NP: 'NP',
  NL: 'NL',
  NZ: 'NZ',
  NI: 'NU',
  NE: 'NG',
  NG: 'NI',
  NO: 'NO',
  OM: 'MU',
  PK: 'PK',
  PW: 'PS',
  PA: 'PM',
  PG: 'PP',
  PY: 'PA',
  PE: 'PE',
  PH: 'RP',
  PL: 'PL',
  PT: 'PO',
  QA: 'QA',
  RO: 'RO',
  RU: 'RS',
  RW: 'RW',
  BL: 'NT',
  KN: 'SC',
  LC: 'ST',
  SA: 'SA',
  SN: 'SG',
  RS: 'RI',
  SC: 'SE',
  SL: 'SL',
  SG: 'SN',
  SK: 'LO',
  SI: 'SI',
  SB: 'BP',
  SO: 'SO',
  ZA: 'SF',
  SS: 'OD',
  ES: 'SP',
  LK: 'CE',
  SD: 'SU',
  SR: 'NS',
  SE: 'SW',
  CH: 'SZ',
  SY: 'SY',
  TW: 'TW',
  TJ: 'TI',
  TZ: 'TZ',
  TH: 'TH',
  TG: 'TO',
  TO: 'TA',
  TT: 'TD',
  TN: 'TS',
  TR: 'TU',
  TM: 'TX',
  TC: 'TK',
  UG: 'UG',
  UA: 'UP',
  AE: 'AE',
  GB: 'UK',
  US: 'US',
  UY: 'UY',
  UZ: 'UZ',
  VU: 'NH',
  VE: 'VE',
  VN: 'VM',
  YE: 'YM',
  ZM: 'ZA',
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
 * Matches a US State Dept advisory record to a destination safely.
 * Prioritizes normalized country name title matching first so colliding FIPS/ISO codes
 * (e.g., BM Bermuda vs Burma, BY Belarus vs Burundi, KN Saint Kitts vs North Korea) never cross-match,
 * then falls back to explicitly mapped State Dept tags.
 */
export function findAdvisoryForCountry(advisories, { isoCode, countryName, stateDeptTag } = {}) {
  if (!Array.isArray(advisories) || advisories.length === 0) return null;

  const upperIso = isoCode ? String(isoCode).trim().toUpperCase() : '';
  const mappedTag = stateDeptTag
    ? String(stateDeptTag).trim().toUpperCase()
    : upperIso && ISO_TO_STATE_DEPT_TAG[upperIso]
      ? ISO_TO_STATE_DEPT_TAG[upperIso]
      : '';
  const normalizedCountry = normalizeText(countryName);

  // 1. Exact title prefix match ("Japan - Level 1...", "Bermuda - Level 1...")
  if (normalizedCountry) {
    const titleMatch = advisories.find((item) => {
      const title = normalizeText(item.Title);
      return (
        title.startsWith(`${normalizedCountry} `) ||
        title === normalizedCountry
      );
    });
    if (titleMatch) return titleMatch;
  }

  // 2. Explicit mapped State Dept Category tag match (e.g. MM -> BM for "Burma")
  if (mappedTag) {
    const tagMatch = advisories.find((item) => {
      const cats = Array.isArray(item.Category)
        ? item.Category.map((c) => String(c).toUpperCase())
        : item.Category
          ? [String(item.Category).toUpperCase()]
          : [];
      return cats.includes(mappedTag);
    });
    if (tagMatch) return tagMatch;
  }

  // 3. Fallback: substring country name match inside advisory Title
  if (normalizedCountry) {
    return (
      advisories.find((item) => normalizeText(item.Title).includes(` ${normalizedCountry} `)) ||
      null
    );
  }

  return null;
}
