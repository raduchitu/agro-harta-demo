import { describe, expect, it } from 'vitest';
import { COUNTIES, countyByCode } from '@/domain/counties';

describe('counties', () => {
  it('are the 41 counties and Bucharest, each once', () => {
    expect(COUNTIES).toHaveLength(42);
    expect(new Set(COUNTIES).size).toBe(42);
  });

  it.each([
    ['DB', 'Dâmbovița'],
    ['B', 'București'],
    ['XX', undefined],
    // A property that every object inherits is not a county.
    ['constructor', undefined],
  ])('for the code %s give %s', (code, name) => {
    expect(countyByCode(code)).toBe(name);
  });
});
