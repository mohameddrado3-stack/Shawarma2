import { storage } from '../../core/storage';
import { MEMORY_TOOL_USES } from './level-data';
import { getMemoryTimedLimitMs } from './scoring-system';
import type { MemoryGardenLevel, MemoryMode, MemorySession } from './types';

const SESSION_PREFIX = 'memory-garden:session:';

export function createMemorySession(level: MemoryGardenLevel, mode: MemoryMode): MemorySession {
  return {
    schemaVersion: 1,
    stage: level.id,
    mode,
    matchedPairIds: [],
    revealedCardIds: [],
    attempts: 0,
    elapsedMs: 0,
    timerStarted: false,
    hintsRemaining: MEMORY_TOOL_USES,
    quickPeeksRemaining: MEMORY_TOOL_USES,
    freezeTimeRemaining: mode === 'timed' ? MEMORY_TOOL_USES : 0,
    freezeMs: 0,
    complete: false,
    failed: false
  };
}

function boundedInteger(value: unknown, fallback: number, maximum: number): number {
  return Number.isSafeInteger(value)
    ? Math.max(0, Math.min(maximum, value as number))
    : fallback;
}

export function normalizeMemorySession(
  value: unknown,
  level: MemoryGardenLevel,
  mode: MemoryMode
): MemorySession {
  const fresh = createMemorySession(level, mode);
  if (!value || typeof value !== 'object' || Array.isArray(value)) return fresh;
  const saved = value as Partial<MemorySession>;
  if (saved.schemaVersion !== 1 || saved.stage !== level.id || saved.mode !== mode) return fresh;

  const validPairIds = new Set(level.cards.map(card => card.pairId));
  const matchedPairIds = [...new Set(
    Array.isArray(saved.matchedPairIds)
      ? saved.matchedPairIds.filter((id): id is number => Number.isInteger(id) && validPairIds.has(id))
      : []
  )].sort((a, b) => a - b);
  const matched = new Set(matchedPairIds);
  const rawRevealed = Array.isArray(saved.revealedCardIds) ? saved.revealedCardIds : [];
  const validCardIds = new Set(level.cards.filter(card => !matched.has(card.pairId)).map(card => card.id));
  const revealedCardIds = rawRevealed.length === 1 && typeof rawRevealed[0] === 'number' && Number.isInteger(rawRevealed[0]) && validCardIds.has(rawRevealed[0])
    ? [rawRevealed[0] as number]
    : [];

  const elapsedMs = typeof saved.elapsedMs === 'number' && Number.isFinite(saved.elapsedMs)
    ? Math.max(0, Math.min(saved.elapsedMs, 7 * 24 * 60 * 60 * 1000))
    : 0;

  const complete = matchedPairIds.length === level.pairCount;
  const failed = !complete && mode === 'timed' && (
    Boolean(saved.failed) || elapsedMs >= getMemoryTimedLimitMs(level.pairCount)
  );

  return {
    schemaVersion: 1,
    stage: level.id,
    mode,
    matchedPairIds,
    revealedCardIds,
    attempts: boundedInteger(saved.attempts, 0, 1_000_000),
    elapsedMs,
    timerStarted: mode === 'timed' && !failed && !complete && Boolean(saved.timerStarted),
    hintsRemaining: Math.min(MEMORY_TOOL_USES, boundedInteger(saved.hintsRemaining, MEMORY_TOOL_USES, MEMORY_TOOL_USES)),
    quickPeeksRemaining: Math.min(MEMORY_TOOL_USES, boundedInteger(saved.quickPeeksRemaining, MEMORY_TOOL_USES, MEMORY_TOOL_USES)),
    freezeTimeRemaining: mode === 'timed' ? Math.min(MEMORY_TOOL_USES, boundedInteger(saved.freezeTimeRemaining, MEMORY_TOOL_USES, MEMORY_TOOL_USES)) : 0,
    freezeMs: mode === 'timed' ? Math.min(10_000, boundedInteger(saved.freezeMs, 0, 10_000)) : 0,
    complete,
    failed
  };
}

export function loadMemorySession(level: MemoryGardenLevel, mode: MemoryMode): MemorySession {
  const key = memorySessionKey(level.id, mode);
  return normalizeMemorySession(storage.get<unknown>(key, null), level, mode);
}

export function saveMemorySession(session: MemorySession): boolean {
  return storage.set(memorySessionKey(session.stage, session.mode), session);
}

export function memorySessionKey(stage: number, mode: MemoryMode): string {
  return SESSION_PREFIX + mode + ':' + stage;
}
