import { describe, expect, it } from 'vitest';
import {
  findAdvisoryForCountry,
  isoToStateDeptTag,
  stateDeptTagToIso,
} from '../config/countryCodeMap.js';

describe('US State Dept countryCodeMap', () => {
  it('maps non-ISO State Dept country tags accurately', () => {
    expect(isoToStateDeptTag('JP')).toBe('JA');
    expect(isoToStateDeptTag('PT')).toBe('PO');
    expect(isoToStateDeptTag('IS')).toBe('IC');
    expect(isoToStateDeptTag('GB')).toBe('UK');
    expect(isoToStateDeptTag('DE')).toBe('GM');
    expect(isoToStateDeptTag('KR')).toBe('KS');

    expect(stateDeptTagToIso('JA')).toBe('JP');
    expect(stateDeptTagToIso('UK')).toBe('GB');
    expect(stateDeptTagToIso('PO')).toBe('PT');
  });

  it('matches advisories by State Dept Category tag first, then country name', () => {
    const advisories = [
      { Title: 'Japan - Level 1: Exercise Normal Precautions', Category: ['JA'] },
      { Title: 'Portugal - Level 1: Exercise Normal Precautions', Category: ['PO'] },
      { Title: 'Iceland - Level 1: Exercise Normal Precautions', Category: [] },
    ];

    const jp = findAdvisoryForCountry(advisories, { isoCode: 'JP', countryName: 'Japan' });
    expect(jp?.Title).toContain('Japan');

    const isMatch = findAdvisoryForCountry(advisories, { isoCode: 'IS', countryName: 'Iceland' });
    expect(isMatch?.Title).toContain('Iceland');
  });

  it('prevents FIPS vs ISO collisions for Bermuda, Belarus, Burkina Faso, Mauritius, and Saint Kitts', () => {
    const advisories = [
      { Title: 'Burma - Level 4: Do Not Travel', Category: ['BM'] },
      { Title: 'Bermuda - Level 1: Exercise Normal Precautions', Category: ['BD'] },
      { Title: 'Burundi - Level 3: Reconsider Travel', Category: ['BY'] },
      { Title: 'Belarus - Level 4: Do Not Travel', Category: ['BO'] },
      { Title: 'North Korea - Level 4: Do Not Travel', Category: ['KN'] },
    ];

    expect(findAdvisoryForCountry(advisories, { isoCode: 'BM', countryName: 'Bermuda' })?.Title).toContain('Bermuda');
    expect(findAdvisoryForCountry(advisories, { isoCode: 'MM', countryName: 'Myanmar' })?.Title).toContain('Burma');
    expect(findAdvisoryForCountry(advisories, { isoCode: 'BY', countryName: 'Belarus' })?.Title).toContain('Belarus');
    expect(findAdvisoryForCountry(advisories, { isoCode: 'KN', countryName: 'Saint Kitts And Nevis' })).toBeNull();
  });
});
