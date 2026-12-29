import { storage, type SafeStorage } from '../../core/storage';
import type { MemoryBestRecord, MemoryMode } from './types';

type RecordState = {
  schemaVersion: 1;
  records: Record<string, MemoryBestRecord>;
};

const RECORD_KEY = 'memory-garden:records';

function readState(store: Pick<SafeStorage, 'get' | 'set'> = storage): RecordState {
  const raw = store.get<unknown>(RECORD_KEY, null);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { schemaVersion: 1, records: {} };
  const candidate = raw as Partial<RecordState>;
  if (candidate.schemaVersion !== 1 || !candidate.records || typeof candidate.records !== 'object' || Array.isArray(candidate.records)) {
    return { schemaVersion: 1, records: {} };
  }
  const records: Record<string, MemoryBestRecord> = {};
  for (const [key, value] of Object.entries(candidate.records)) {
    if (!value || typeof value !== 'object') continue;
    const item = value as Partial<MemoryBestRecord>;
    if (
      Number.isSafeInteger(item.stage) && item.stage! > 0 &&
      (item.mode === 'normal' || item.mode === 'timed') &&
      (item.stars === 1 || item.stars === 2 || item.stars === 3) &&
      Number.isSafeInteger(item.attempts) && item.attempts! >= 0 &&
      typeof item.elapsedMs === 'number' && Number.isFinite(item.elapsedMs) && item.elapsedMs >= 0
    ) records[key] = item as MemoryBestRecord;
  }
  return { schemaVersion: 1, records };
}

function recordKey(stage: number, mode: MemoryMode): string {
  return mode + ':' + stage;
}

export function getMemoryBestRecord(stage: number, mode: MemoryMode, store: Pick<SafeStorage, 'get' | 'set'> = storage): MemoryBestRecord | null {
  return readState(store).records[recordKey(stage, mode)] ?? null;
}

export function getMemoryBestStarsByMode(
  mode: MemoryMode,
  store: Pick<SafeStorage, 'get' | 'set'> = storage
): Record<string, number> {
  const stars: Record<string, number> = {};
  for (const record of Object.values(readState(store).records)) {
    if (record.mode === mode) stars[String(record.stage)] = record.stars;
  }
  return stars;
}

export function saveMemoryBestRecord(next: MemoryBestRecord, store: Pick<SafeStorage, 'get' | 'set'> = storage): { record: MemoryBestRecord; isNewBest: boolean } {
  const state = readState(store);
  const key = recordKey(next.stage, next.mode);
  const current = state.records[key];
  const isBetter = !current ||
    next.stars > current.stars ||
    (next.stars === current.stars && (
      next.mode === 'timed'
        ? next.elapsedMs < current.elapsedMs
        : next.attempts < current.attempts
    ));
  if (isBetter) state.records[key] = { ...next };
  store.set(RECORD_KEY, state);
  return { record: state.records[key] ?? next, isNewBest: isBetter };
}
