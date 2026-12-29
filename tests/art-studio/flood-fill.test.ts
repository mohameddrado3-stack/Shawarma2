import { describe, expect, it } from 'vitest';
import { computeFloodFill } from '../../src/games/art-studio/flood-fill';

function makeBorderedCanvas(): Uint8ClampedArray {
  const width = 5;
  const height = 5;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const offset = (y * width + x) * 4;
      const border = x === 0 || y === 0 || x === width - 1 || y === height - 1;
      data[offset] = border ? 0 : 255;
      data[offset + 1] = border ? 0 : 255;
      data[offset + 2] = border ? 0 : 255;
      data[offset + 3] = 255;
    }
  }
  return data;
}

describe('Art Studio flood fill engine', () => {
  it('fills only a connected region and returns its exact bounds', () => {
    const data = makeBorderedCanvas();
    const result = computeFloodFill(data, 5, 5, 2, 2, [255, 0, 0, 255], 0);
    expect(result?.bounds).toEqual({ x: 1, y: 1, width: 3, height: 3 });
    expect(result?.data[(2 * 5 + 2) * 4]).toBe(255);
    expect(result?.data[(2 * 5 + 2) * 4 + 1]).toBe(0);
    expect(result?.data[(0 * 5 + 2) * 4]).toBe(0);
  });

  it('uses tolerance and protects non-matching neighboring pixels', () => {
    const data = makeBorderedCanvas();
    const near = (1 * 5 + 2) * 4;
    data[near] = 240;
    const result = computeFloodFill(data, 5, 5, 2, 2, [0, 128, 255, 255], 20);
    expect(result?.bounds).toEqual({ x: 1, y: 1, width: 3, height: 3 });
    expect(result?.data[near]).toBe(0);
    expect(result?.data[near + 1]).toBe(128);
  });

  it('returns null for invalid coordinates, invalid buffers and identical colors', () => {
    expect(computeFloodFill(new Uint8ClampedArray(16), 2, 2, 3, 0, [0, 0, 0, 255], 0)).toBeNull();
    expect(computeFloodFill(new Uint8ClampedArray(8), 2, 2, 0, 0, [0, 0, 0, 255], 0)).toBeNull();
    const data = new Uint8ClampedArray([12, 34, 56, 255]);
    expect(computeFloodFill(data, 1, 1, 0, 0, [12, 34, 56, 255], 0)).toBeNull();
  });
});
