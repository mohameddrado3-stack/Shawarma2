import { describe, expect, it } from 'vitest';
import { getMemoryGardenLevel } from '../../src/games/memory-garden/level-data';
import { MatchingEngine } from '../../src/games/memory-garden/matching-engine';

describe('MatchingEngine', () => {
  it('reveals one card without counting an attempt', () => {
    const engine = new MatchingEngine(getMemoryGardenLevel(1).cards);
    const card = getMemoryGardenLevel(1).cards[0]!;
    expect(engine.tap(card.id)).toEqual({ kind: 'first', cardId: card.id });
    expect(engine.snapshot().attempts).toBe(0);
    expect(engine.snapshot().revealedIds).toEqual([card.id]);
  });

  it('ignores repeat taps and blocks input while a mismatch is resolving', () => {
    const cards = getMemoryGardenLevel(1).cards;
    const engine = new MatchingEngine(cards);
    const first = cards[0]!;
    const otherPair = cards.find(card => card.pairId !== first.pairId)!;

    expect(engine.tap(first.id).kind).toBe('first');
    expect(engine.tap(first.id).kind).toBe('ignored');
    expect(engine.tap(otherPair.id).kind).toBe('mismatch');
    expect(engine.tap(cards.find(card => card.id !== first.id && card.id !== otherPair.id)!.id).kind).toBe('ignored');
    expect(engine.snapshot().attempts).toBe(1);
    expect(engine.resolveMismatch()).toBe(true);
    expect(engine.snapshot().revealedIds).toEqual([]);
  });

  it('matches pairs and enters the complete state only after every pair is found', () => {
    const cards = getMemoryGardenLevel(1).cards;
    const engine = new MatchingEngine(cards);
    for (let pairId = 0; pairId < 4; pairId++) {
      const pair = cards.filter(card => card.pairId === pairId);
      expect(engine.tap(pair[0]!.id).kind).toBe('first');
      const result = engine.tap(pair[1]!.id);
      expect(result.kind).toBe(pairId === 3 ? 'complete' : 'match');
    }
    expect(engine.isComplete).toBe(true);
    expect(engine.tap(cards[0]!.id).kind).toBe('ignored');
  });

  it('restores matched pairs and one safely revealed card', () => {
    const cards = getMemoryGardenLevel(2).cards;
    const engine = new MatchingEngine(cards);
    const first = cards.find(card => card.pairId !== 0)!;
    engine.restore({ matchedPairIds: [0], revealedIds: [first.id], attempts: 7, phase: 'ready' });
    expect(engine.snapshot().matchedPairIds).toEqual([0]);
    expect(engine.snapshot().revealedIds).toEqual([first.id]);
    expect(engine.snapshot().attempts).toBe(7);
  });
});
