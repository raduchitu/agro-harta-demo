import i18next from 'i18next';
import { describe, expect, it } from 'vitest';
import '@/app/i18n';
import type { AttributeValue } from '@/domain/types';
import { cellText, warningTexts } from '@/features/shp-import/importPreview';

const t = i18next.getFixedT('ro', 'shpImport');

describe('the warnings of the preview', () => {
  it('are absent for a file with a known system and all boundaries', () => {
    expect(warningTexts({ crsSource: 'prj', skippedRows: 0 }, t)).toEqual([]);
  });

  it('say that Stereo 70 was assumed', () => {
    const [warning, ...others] = warningTexts({ crsSource: 'assumed-stereo70', skippedRows: 0 }, t);
    expect(warning).toContain('S-a presupus sistemul Stereo 70');
    expect(others).toEqual([]);
  });

  it('say that the system is not verified', () => {
    const [warning, ...others] = warningTexts({ crsSource: 'unverified-prj', skippedRows: 0 }, t);
    expect(warning).toContain('sistem de coordonate neverificat');
    expect(others).toEqual([]);
  });

  it.each([
    [1, '1 rând fără contur a fost omis.'],
    [3, '3 rânduri fără contur au fost omise.'],
    [25, '25 de rânduri fără contur au fost omise.'],
  ])('name the %i rows without a boundary', (skippedRows, text) => {
    expect(warningTexts({ crsSource: 'prj', skippedRows }, t)).toEqual([text]);
  });

  it('come together when several apply', () => {
    expect(warningTexts({ crsSource: 'assumed-stereo70', skippedRows: 1 }, t)).toHaveLength(2);
  });
});

describe('a cell of the preview', () => {
  it.each<[string, AttributeValue | undefined, boolean, string]>([
    ['a blank date', null, true, '–'],
    ['a blank number', null, false, '–'],
    ['an empty text', '', false, '–'],
    ['no value', undefined, false, '–'],
    ['a date', '2026-03-15', true, '15.03.2026'],
    ['a text that looks like a date', '2026-03-15', false, '2026-03-15'],
    ['a year', 2026, false, '2026'],
    ['a number with many decimals', 12.34567, false, '12,34567'],
    ['zero', 0, false, '0'],
    ['yes', true, false, 'Da'],
    ['no', false, false, 'Nu'],
    ['a text', 'Însurăței', false, 'Însurăței'],
  ])('shows %s', (_name, value, isDate, text) => {
    expect(cellText(value, isDate, t)).toBe(text);
  });
});
