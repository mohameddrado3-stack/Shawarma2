import { describe, expect, it } from 'vitest';
import { SafeStorage } from '../../src/core/storage';
import { getMemoryBestRecord, getMemoryBestStarsByMode, saveMemoryBestRecord } from '../../src/games/memory-garden/record-store';
import type { MemoryBestRecord } from '../../src/games/memory-garden/types';

function createMemoryStorage(): Storage {
  const values = new Map<string, string>();
  return {
    get length() { return values.size; },
    clear: () => values.clear(),
    getItem: (key: string) => values.get(key) ?? null,
    key: (index: number) => [...values.keys()][index] ?? null,
    removeItem: (key: string) => { values.delete(key); },
    setItem: (key: string, value: string) => { values.set(key, String(value)); }
  } as Storage;
}

describe('Memory Garden best records', () => {
  it('stores and reads independent records by stage and mode', () => {
    const store = new SafeStorage(createMemoryStorage());
    const normal: MemoryBestRecord = { stage: 1, mode: 'normal', stars: 3, attempts: 5, elapsedMs: 0 };
    const timed: MemoryBestRecord = { stage: 1, mode: 'timed', stars: 2, attempts: 7, elapsedMs: 43000 };

    expect(saveMemoryBestRecord(normal, store).isNewBest).toBe(true);
    expect(saveMemoryBestRecord(timed, store).isNewBest).toBe(true);
    expect(getMemoryBestRecord(1, 'normal', store)).toEqual(normal);
    expect(getMemoryBestRecord(1, 'timed', store)).toEqual(timed);
  });

  it('keeps the best normal attempt count and prioritizes stars', () => {
    const store = new SafeStorage(createMemoryStorage());
    const first: MemoryBestRecord = { stage: 2, mode: 'normal', stars: 2, attempts: 8, elapsedMs: 0 };
    saveMemoryBestRecord(first, store);

    const worse = saveMemoryBestRecord({ ...first, attempts: 10 }, store);
    expect(worse.isNewBest).toBe(false);
    expect(worse.record.attempts).toBe(8);

    const better = saveMemoryBestRecord({ ...first, stars: 3, attempts: 12 }, store);
    expect(better.isNewBest).toBe(true);
    expect(better.record.stars).toBe(3);
    expect(better.record.attempts).toBe(12);

    const faster = saveMemoryBestRecord({ ...first, stars: 3, attempts: 7 }, store);
    expect(faster.record.attempts).toBe(7);
  });

  it('keeps normal and timed stage stars separate for their own stage maps', () => {
    const store = new SafeStorage(createMemoryStorage());
    saveMemoryBestRecord({ stage: 4, mode: 'normal', stars: 3, attempts: 5, elapsedMs: 0 }, store);
    saveMemoryBestRecord({ stage: 4, mode: 'timed', stars: 1, attempts: 8, elapsedMs: 90_000 }, store);
    expect(getMemoryBestStarsByMode('normal', store)).toEqual({ '4': 3 });
    expect(getMemoryBestStarsByMode('timed', store)).toEqual({ '4': 1 });
  });

  it('keeps the fastest timed run when star ratings are equal', () => {
    const store = new SafeStorage(createMemoryStorage());
    const first: MemoryBestRecord = { stage: 3, mode: 'timed', stars: 2, attempts: 9, elapsedMs: 62000 };
    saveMemoryBestRecord(first, store);
    expect(saveMemoryBestRecord({ ...first, elapsedMs: 70000 }, store).isNewBest).toBe(false);
    const improved = saveMemoryBestRecord({ ...first, elapsedMs: 55000 }, store);
    expect(improved.isNewBest).toBe(true);
    expect(improved.record.elapsedMs).toBe(55000);
  });
});
