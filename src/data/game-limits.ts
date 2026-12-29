import type { GameId } from './games';

/** Single source of truth for the two active games' stage bounds. */
export const GAME_STAGE_LIMITS = {
  'art-studio': 20,
  'memory-garden': 10_000
} satisfies Record<GameId, number>;
