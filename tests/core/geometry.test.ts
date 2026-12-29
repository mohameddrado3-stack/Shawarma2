import { describe, expect, it } from 'vitest';
import { clamp, distance, midpoint } from '../../src/shared/math/geometry';

describe('shared geometry helpers', () => {
  it('calculates distance between points', () => {
    expect(distance({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5);
  });

  it('calculates a midpoint', () => {
    expect(midpoint({ x: 2, y: 4 }, { x: 8, y: 10 })).toEqual({ x: 5, y: 7 });
  });

  it('clamps values and validates bounds', () => {
    expect(clamp(12, 0, 10)).toBe(10);
    expect(clamp(-2, 0, 10)).toBe(0);
    expect(clamp(6, 0, 10)).toBe(6);
    expect(() => clamp(1, 5, 2)).toThrow();
  });
});