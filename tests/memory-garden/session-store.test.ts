import { describe, expect, it } from 'vitest';
import { getMemoryGardenLevel } from '../../src/games/memory-garden/level-data';
import { createMemorySession, normalizeMemorySession } from '../../src/games/memory-garden/session-store';

describe('Memory Garden session validation', () => {
  it('gives both modes two hints and two quick peeks, with freeze only in timed mode', () => {
    const level = getMemoryGardenLevel(1);
    const normal = createMemorySession(level, 'normal');
    const timed = createMemorySession(level, 'timed');
    expect(normal.hintsRemaining).toBe(2);
    expect(normal.quickPeeksRemaining).toBe(2);
    expect(normal.freezeTimeRemaining).toBe(0);
    expect(timed.hintsRemaining).toBe(2);
    expect(timed.quickPeeksRemaining).toBe(2);
    expect(timed.freezeTimeRemaining).toBe(2);
  });

  it('preserves safe progress and clamps tool counts', () => {
    const level = getMemoryGardenLevel(3);
    const card = level.cards.find(item => item.pairId === 2)!;
    const saved = {
      ...createMemorySession(level, 'timed'),
      matchedPairIds: [0, 0, 1, 99],
      revealedCardIds: [card.id],
      attempts: 9,
      elapsedMs: 12500,
      hintsRemaining: 50,
      quickPeeksRemaining: -2,
      freezeTimeRemaining: 1,
      freezeMs: 9000
    };
    const restored = normalizeMemorySession(saved, level, 'timed');
    expect(restored.matchedPairIds).toEqual([0, 1]);
    expect(restored.revealedCardIds).toEqual([card.id]);
    expect(restored.attempts).toBe(9);
    expect(restored.elapsedMs).toBe(12500);
    expect(restored.hintsRemaining).toBe(2);
    expect(restored.quickPeeksRemaining).toBe(0);
    expect(restored.freezeMs).toBe(9000);
  });

  it('drops a half-resolved pair and resets mismatched saves', () => {
    const level = getMemoryGardenLevel(1);
    const base = createMemorySession(level, 'timed');
    const restored = normalizeMemorySession({
      ...base,
      revealedCardIds: [level.cards[0]!.id, level.cards[1]!.id]
    }, level, 'timed');
    expect(restored.revealedCardIds).toEqual([]);
    expect(normalizeMemorySession({ ...base, stage: 20 }, level, 'timed')).toEqual(base);
  });

  it('keeps hint and quick-peek uses in normal mode while disabling time-only tools', () => {
    const level = getMemoryGardenLevel(1);
    const normal = normalizeMemorySession({
      ...createMemorySession(level, 'normal'),
      hintsRemaining: 2,
      quickPeeksRemaining: 2,
      freezeTimeRemaining: 2,
      freezeMs: 5000,
      timerStarted: true
    }, level, 'normal');
    expect(normal.hintsRemaining).toBe(2);
    expect(normal.quickPeeksRemaining).toBe(2);
    expect(normal.freezeTimeRemaining).toBe(0);
    expect(normal.freezeMs).toBe(0);
    expect(normal.timerStarted).toBe(false);
  });

  it('restores an expired timed challenge as failed and stops its timer', () => {
    const level = getMemoryGardenLevel(1);
    const saved = { ...createMemorySession(level, 'timed'), timerStarted: true, elapsedMs: 200_000 };
    const restored = normalizeMemorySession(saved, level, 'timed');
    expect(restored.failed).toBe(true);
    expect(restored.timerStarted).toBe(false);
    expect(restored.complete).toBe(false);
  });
});
