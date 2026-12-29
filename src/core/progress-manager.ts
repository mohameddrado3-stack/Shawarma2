import { storage, type SafeStorage } from './storage';
import type { GameId } from '../data/games';
import { GAME_STAGE_LIMITS } from '../data/game-limits';

export interface GameProgress {
  visited: boolean;
  unlockedStage: number;
  completedStages: number[];
  bestStars: Record<string, number>;
}
export interface ProgressState {
  schemaVersion: 1;
  games: Record<GameId, GameProgress>;
}
const GAME_IDS: GameId[] = ['art-studio', 'memory-garden'];
const BASE_STAGE_TARGETS: Partial<Record<GameId, number>> = {
  'art-studio': 20,
  'memory-garden': 18
};
const BASE_STAGE_TARGET_COUNT = Object.values(BASE_STAGE_TARGETS).reduce((sum, count) => sum + (count ?? 0), 0);
const freshGameProgress = (): GameProgress => ({ visited: false, unlockedStage: 1, completedStages: [], bestStars: {} });
const freshState = (): ProgressState => ({
  schemaVersion: 1,
  games: Object.fromEntries(GAME_IDS.map(id => [id, freshGameProgress()])) as Record<GameId, GameProgress>
});

function getNextContiguousStage(completedStages: readonly number[], maximum: number): number {
  const completed = new Set(completedStages);
  let next = 1;
  while (next <= maximum && completed.has(next)) next++;
  return Math.min(maximum + 1, next);
}

function normalizeProgress(value: unknown): ProgressState {
  const fallback = freshState();
  if (!value || typeof value !== 'object' || Array.isArray(value)) return fallback;
  const candidate = value as Partial<ProgressState>;
  if (candidate.schemaVersion !== 1 || !candidate.games || typeof candidate.games !== 'object') return fallback;

  for (const id of GAME_IDS) {
    const game = candidate.games[id] as Partial<GameProgress> | undefined;
    if (!game || !Array.isArray(game.completedStages)) {
      fallback.games[id] = freshGameProgress();
      continue;
    }

    const maximum = GAME_STAGE_LIMITS[id];
    const candidateCompletedStages = [...new Set(
      game.completedStages.filter((n): n is number =>
        Number.isSafeInteger(n) && n > 0 && n <= maximum
      )
    )].sort((a, b) => a - b);
    // A later completion cannot remain visible beyond the first unfinished stage.
    // This prevents corrupt or stale records from showing a locked stage as completed.
    const unlockedStage = getNextContiguousStage(candidateCompletedStages, maximum);
    const completedStages = candidateCompletedStages.filter(stage => stage < unlockedStage);
    const bestStars: Record<string, number> = {};
    if (game.bestStars && typeof game.bestStars === 'object' && !Array.isArray(game.bestStars)) {
      for (const [stage, stars] of Object.entries(game.bestStars)) {
        const stageNumber = Number(stage);
        if (
          Number.isSafeInteger(stageNumber) &&
          stageNumber > 0 &&
          stageNumber <= maximum &&
          completedStages.includes(stageNumber) &&
          Number.isInteger(stars) &&
          typeof stars === 'number' &&
          stars >= 1 &&
          stars <= 3
        ) {
          bestStars[stage] = stars;
        }
      }
    }

    fallback.games[id] = {
      visited: Boolean(game.visited) || completedStages.length > 0,
      // The contiguous completion record is authoritative; never trust a saved unlock
      // pointer that skips unfinished levels or points beyond the actual game content.
      unlockedStage,
      completedStages,
      bestStars
    };
  }
  return fallback;
}

export class ProgressManager {
  private state: ProgressState;

  constructor(private readonly store: Pick<SafeStorage, 'get' | 'set'> = storage) {
    this.state = normalizeProgress(this.store.get<unknown>('progress', null));
  }

  getGame(id: GameId): GameProgress {
    const game = this.state.games[id];
    return {
      visited: game.visited,
      unlockedStage: game.unlockedStage,
      completedStages: [...game.completedStages],
      bestStars: { ...game.bestStars }
    };
  }

  getCompletedCount(): number {
    return GAME_IDS.reduce((sum, id) => sum + this.state.games[id].completedStages.length, 0);
  }

  getBaseCompletedCount(): number {
    return GAME_IDS.reduce((sum, id) => {
      const target = BASE_STAGE_TARGETS[id];
      if (target === undefined) return sum;
      return sum + Math.min(target, this.state.games[id].completedStages.filter(stage => stage <= target).length);
    }, 0);
  }

  getBaseStageTargetCount(): number {
    return BASE_STAGE_TARGET_COUNT;
  }

  getUnlockedCount(): number {
    return GAME_IDS.filter(id => this.state.games[id].visited).length;
  }

  markVisited(id: GameId): void {
    if (this.state.games[id].visited) return;
    this.state.games[id].visited = true;
    this.persist();
  }

  completeStage(id: GameId, stage: number, stars?: number): void {
    const game = this.state.games[id];
    if (
      !Number.isSafeInteger(stage) ||
      stage < 1 ||
      stage > GAME_STAGE_LIMITS[id] ||
      stage > game.unlockedStage
    ) return;

    game.visited = true;
    if (!game.completedStages.includes(stage)) game.completedStages.push(stage);
    game.completedStages.sort((a, b) => a - b);
    game.unlockedStage = getNextContiguousStage(game.completedStages, GAME_STAGE_LIMITS[id]);
    if (stars !== undefined && Number.isFinite(stars)) {
      const key = String(stage);
      const award = Math.min(3, Math.max(1, Math.trunc(stars)));
      game.bestStars[key] = Math.max(game.bestStars[key] ?? 0, award);
    }
    this.persist();
  }

  private persist(): void {
    this.store.set('progress', this.state);
  }
}

export const progress = new ProgressManager();
