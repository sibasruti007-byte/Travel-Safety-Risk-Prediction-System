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
});
