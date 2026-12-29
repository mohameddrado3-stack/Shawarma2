import { describe, expect, it, vi } from 'vitest';
import { ArtStudio } from '../../src/games/art-studio/art-studio';

describe('Art Studio lifecycle', () => {
  it('finishes an active stroke and flushes the project when the app pauses', async () => {
    type Probe = {
      paused: boolean;
      destroyed: boolean;
      suppressDrawing: boolean;
      activePointerId: number | null;
      activeGesture: 'stroke' | 'shape' | null;
      drawingRevision: number;
      engine: { finishStroke(): Promise<boolean> };
      updateChallengeChecklistUi(): void;
      updateHistoryButtons(): void;
      markDirty(): void;
      flushAutosave(): Promise<void>;
      pause(): Promise<void>;
      resume(): void;
    };
    const game = Object.create(ArtStudio.prototype) as Probe;
    const finishStroke = vi.fn().mockResolvedValue(true);
    const markDirty = vi.fn();
    const flushAutosave = vi.fn().mockResolvedValue(undefined);
    Object.assign(game, {
      paused: false,
      destroyed: false,
      suppressDrawing: false,
      activePointerId: 12,
      activeGesture: 'stroke',
      drawingRevision: 0,
      engine: { finishStroke },
      updateChallengeChecklistUi: vi.fn(),
      updateHistoryButtons: vi.fn(),
      markDirty,
      flushAutosave
    });

    await game.pause();

    expect(finishStroke).toHaveBeenCalledOnce();
    expect(game.activePointerId).toBeNull();
    expect(game.activeGesture).toBeNull();
    expect(game.paused).toBe(true);
    expect(game.drawingRevision).toBe(1);
    expect(markDirty).toHaveBeenCalledOnce();
    expect(flushAutosave).toHaveBeenCalledOnce();

    game.resume();
    expect(game.paused).toBe(false);
    expect(game.suppressDrawing).toBe(false);
  });

  it('cancels unfinished engine work when no pointer gesture is active', async () => {
    type Probe = {
      paused: boolean;
      destroyed: boolean;
      activePointerId: number | null;
      activeGesture: null;
      engine: { cancelPendingWork(): void };
      flushAutosave(): Promise<void>;
      pause(): Promise<void>;
    };
    const game = Object.create(ArtStudio.prototype) as Probe;
    const cancelPendingWork = vi.fn();
    Object.assign(game, {
      paused: false,
      destroyed: false,
      activePointerId: null,
      activeGesture: null,
      engine: { cancelPendingWork },
      flushAutosave: vi.fn().mockResolvedValue(undefined)
    });

    await game.pause();
    expect(cancelPendingWork).toHaveBeenCalledOnce();
  });
});
