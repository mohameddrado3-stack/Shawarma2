import { describe, expect, it } from 'vitest';
import {
  clampPixelRect,
  estimatePixelSnapshotBytes,
  getPixelRectFromPoints,
  trimLayerHistories,
  type LayerHistory,
  type PixelSnapshot
} from '../../src/games/art-studio/history';

function snapshot(sequence: number, bytes: number): PixelSnapshot {
  return { x: 0, y: 0, width: 1, height: 1, data: new Uint8ClampedArray(bytes), sequence };
}

describe('Art Studio regional history', () => {
  it('computes a padded dirty rectangle and clamps it to the canvas', () => {
    expect(getPixelRectFromPoints(
      [{ x: 10.2, y: 20.4 }, { x: 18.1, y: 26.8 }],
      4, 100, 80
    )).toEqual({ x: 6, y: 16, width: 17, height: 15 });
    expect(getPixelRectFromPoints([{ x: 1, y: 1 }, { x: 4, y: 4 }], 8, 10, 10))
      .toEqual({ x: 0, y: 0, width: 10, height: 10 });
    expect(getPixelRectFromPoints([], 4, 100, 100)).toBeNull();
  });

  it('rejects regions outside the canvas and clamps partial regions', () => {
    expect(clampPixelRect({ x: 90, y: 90, width: 20, height: 20 }, 100, 100))
      .toEqual({ x: 90, y: 90, width: 10, height: 10 });
    expect(clampPixelRect({ x: 120, y: 0, width: 4, height: 4 }, 100, 100)).toBeNull();
  });

  it('estimates raw pixel memory', () => {
    expect(estimatePixelSnapshotBytes(snapshot(1, 4096))).toBe(4096);
  });

  it('trims the oldest entries across layers by sequence', () => {
    const first: LayerHistory = { undo: [snapshot(1, 8), snapshot(3, 8)], redo: [] };
    const second: LayerHistory = { undo: [snapshot(2, 8)], redo: [snapshot(4, 8)] };
    trimLayerHistories(new Map([['a', first], ['b', second]]), 3, 1024);
    expect([...first.undo, ...first.redo, ...second.undo, ...second.redo].map(entry => entry.sequence).sort())
      .toEqual([2, 3, 4]);
  });

  it('trims entries to stay under the raw-memory budget', () => {
    const history: LayerHistory = { undo: [snapshot(1, 9), snapshot(2, 9), snapshot(3, 9)], redo: [] };
    trimLayerHistories(new Map([['layer', history]]), 10, 18);
    expect(history.undo.map(entry => entry.sequence)).toEqual([2, 3]);
  });
});
