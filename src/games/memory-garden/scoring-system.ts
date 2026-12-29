import type { MemoryMode } from './types';

export interface MemoryStarThresholds {
  normalThreeStarAttempts: number;
  normalTwoStarAttempts: number;
  timedThreeStarMs: number;
  timedTwoStarMs: number;
}

export function getMemoryStarThresholds(pairCount: number): MemoryStarThresholds {
  if (!Number.isInteger(pairCount) || pairCount < 4 || pairCount > 12) {
    throw new RangeError('عدد الأزواج غير صحيح.');
  }
  return {
    normalThreeStarAttempts: pairCount + Math.max(1, Math.floor(pairCount / 4)),
    normalTwoStarAttempts: Math.ceil(pairCount * 1.75),
    timedThreeStarMs: (pairCount * 7 + 10) * 1000,
    timedTwoStarMs: (pairCount * 12 + 20) * 1000
  };
}

export function getMemoryTimedLimitMs(pairCount: number): number {
  const limits = getMemoryStarThresholds(pairCount);
  return limits.timedTwoStarMs + 30_000;
}

export function calculateMemoryStars(
  mode: MemoryMode,
  pairCount: number,
  attempts: number,
  elapsedMs: number
): 1 | 2 | 3 {
  const safeAttempts = Number.isSafeInteger(attempts) ? Math.max(0, attempts) : Number.MAX_SAFE_INTEGER;
  const safeElapsed = Number.isFinite(elapsedMs) ? Math.max(0, elapsedMs) : Number.MAX_SAFE_INTEGER;
  const limits = getMemoryStarThresholds(pairCount);

  if (mode === 'normal') {
    if (safeAttempts <= limits.normalThreeStarAttempts) return 3;
    if (safeAttempts <= limits.normalTwoStarAttempts) return 2;
    return 1;
  }
  if (safeElapsed <= limits.timedThreeStarMs) return 3;
  if (safeElapsed <= limits.timedTwoStarMs) return 2;
  return 1;
}
