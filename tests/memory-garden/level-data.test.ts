import { describe, expect, it } from 'vitest';
import {
  getMemoryGardenLevel,
  getMemoryPairCount,
  MEMORY_AUDIT_STAGE_COUNT,
  MEMORY_MAX_STAGE,
  MEMORY_STAGE_RAMP_END,
  MEMORY_SYMBOLS,
  validateMemoryGardenLevel,
  validateMemoryGardenStages
} from '../../src/games/memory-garden/level-data';

describe('Memory Garden stage data', () => {
  it('audits every generated level, card, pair, symbol and layout in the first 100 stages', () => {
    expect(validateMemoryGardenStages()).toEqual([]);
    for (let stage = 1; stage <= MEMORY_AUDIT_STAGE_COUNT; stage++) {
      const level = getMemoryGardenLevel(stage);
      expect(level.id).toBe(stage);
      expect(level.pairCount).toBe(Math.min(12, 4 + Math.floor((stage - 1) / 2)));
      expect(level.layoutVariant).toBe((stage - 1) % 4);
      expect(level.cards).toHaveLength(level.pairCount * 2);
      expect(new Set(level.cards.map(card => card.id)).size).toBe(level.cards.length);
      expect(new Set(level.cards.map(card => card.pairId)).size).toBe(level.pairCount);
      expect(new Set(level.cards.map(card => card.symbol)).size).toBe(level.pairCount);
      expect(level.cards.every(card => MEMORY_SYMBOLS.includes(card.symbol as typeof MEMORY_SYMBOLS[number]))).toBe(true);
      expect(validateMemoryGardenLevel(level)).toEqual([]);
    }
  });

  it('adds one pair every two stages until the 18-stage ramp reaches 12 pairs', () => {
    for (let stage = 1; stage <= MEMORY_STAGE_RAMP_END; stage++) {
      expect(getMemoryPairCount(stage)).toBe(Math.min(12, 4 + Math.floor((stage - 1) / 2)));
    }
    expect(getMemoryPairCount(17)).toBe(12);
    expect(getMemoryPairCount(18)).toBe(12);
    expect(getMemoryPairCount(19)).toBe(12);
    expect(getMemoryPairCount(20)).toBe(12);
  });

  it('creates deterministic and distinct layouts for the audited stage range', () => {
    const signatures = new Set<string>();
    for (let stage = 1; stage <= MEMORY_AUDIT_STAGE_COUNT; stage++) {
      const first = getMemoryGardenLevel(stage);
      const second = getMemoryGardenLevel(stage);
      expect(first).toEqual(second);
      signatures.add(first.cards.map(card => `${card.pairId}:${card.symbol}`).join('|'));
    }
    expect(signatures.size).toBe(MEMORY_AUDIT_STAGE_COUNT);
  });

  it('supports the documented maximum and rejects stages beyond it', () => {
    expect(getMemoryGardenLevel(MEMORY_MAX_STAGE).id).toBe(MEMORY_MAX_STAGE);
    expect(() => getMemoryGardenLevel(MEMORY_MAX_STAGE + 1)).toThrow();
    expect(() => getMemoryPairCount(MEMORY_MAX_STAGE + 1)).toThrow();
  });

  it('validates all 10,000 supported bonus stages without duplicate layouts', () => {
    expect(validateMemoryGardenStages(MEMORY_MAX_STAGE)).toEqual([]);
  }, 15_000);

  it('rejects invalid stage numbers', () => {
    expect(() => getMemoryGardenLevel(0)).toThrow();
    expect(() => getMemoryGardenLevel(1.5)).toThrow();
  });
});
