import { describe, expect, it } from 'vitest';
import { MemoryGardenGame } from '../../src/games/memory-garden/memory-garden';

describe('Memory Garden input lifecycle guards', () => {
  it('locks input while paused or disposed and unlocks it only while active', () => {
    type Probe = {
      paused: boolean;
      disposed: boolean;
      mismatchTimer: number | null;
      previewTimer: number | null;
      isInputLocked(): boolean;
    };
    const game = Object.create(MemoryGardenGame.prototype) as Probe;
    Object.assign(game, { paused: true, disposed: false, mismatchTimer: null, previewTimer: null });
    expect(game.isInputLocked()).toBe(true);
    game.paused = false;
    game.disposed = true;
    expect(game.isInputLocked()).toBe(true);
    game.disposed = false;
    expect(game.isInputLocked()).toBe(false);
  });
});
