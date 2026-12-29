export type MemoryMode = 'normal' | 'timed';

export interface MemoryCard {
  id: number;
  pairId: number;
  symbol: string;
}

export interface MemoryGardenLevel {
  id: number;
  pairCount: number;
  cards: MemoryCard[];
  layoutVariant: number;
}

export interface MatchSnapshot {
  revealedIds: number[];
  matchedPairIds: number[];
  attempts: number;
  phase: 'ready' | 'one-open' | 'resolving' | 'complete';
}

export interface MemorySession {
  schemaVersion: 1;
  stage: number;
  mode: MemoryMode;
  matchedPairIds: number[];
  revealedCardIds: number[];
  attempts: number;
  elapsedMs: number;
  timerStarted: boolean;
  hintsRemaining: number;
  quickPeeksRemaining: number;
  freezeTimeRemaining: number;
  freezeMs: number;
  complete: boolean;
  failed: boolean;
}

export interface MemoryBestRecord {
  stage: number;
  mode: MemoryMode;
  stars: 1 | 2 | 3;
  attempts: number;
  elapsedMs: number;
}
