export interface PixelRect {
  x: number;
  y: number;
  width: number;
  height: number;
}
export interface PixelSnapshot extends PixelRect {
  data: Uint8ClampedArray;
  sequence: number;
}
export interface LayerHistory {
  undo: PixelSnapshot[];
  redo: PixelSnapshot[];
}
export const MAX_HISTORY_ENTRIES = 40;
import { MAX_HISTORY_BYTES } from './types';
export { MAX_HISTORY_BYTES } from './types';

export function getPixelRectFromPoints(
  points: readonly { x: number; y: number }[],
  padding: number,
  canvasWidth: number,
  canvasHeight: number
): PixelRect | null {
  if (points.length === 0 || !Number.isSafeInteger(canvasWidth) || !Number.isSafeInteger(canvasHeight) || canvasWidth <= 0 || canvasHeight <= 0) return null;
  const safePadding = Number.isFinite(padding) ? Math.max(0, padding) : 0;
  const minX = Math.min(...points.map(point => point.x));
  const minY = Math.min(...points.map(point => point.y));
  const maxX = Math.max(...points.map(point => point.x));
  const maxY = Math.max(...points.map(point => point.y));
  if (![minX, minY, maxX, maxY].every(Number.isFinite)) return null;
  const x = Math.max(0, Math.floor(minX - safePadding));
  const y = Math.max(0, Math.floor(minY - safePadding));
  const right = Math.min(canvasWidth, Math.floor(maxX + safePadding) + 1);
  const bottom = Math.min(canvasHeight, Math.floor(maxY + safePadding) + 1);
  if (right <= x || bottom <= y) return null;
  return { x, y, width: right - x, height: bottom - y };
}

export function clampPixelRect(rect: PixelRect, canvasWidth: number, canvasHeight: number): PixelRect | null {
  if (![rect.x, rect.y, rect.width, rect.height, canvasWidth, canvasHeight].every(Number.isFinite) ||
      canvasWidth <= 0 || canvasHeight <= 0 || rect.width <= 0 || rect.height <= 0) return null;
  const x = Math.max(0, Math.floor(rect.x));
  const y = Math.max(0, Math.floor(rect.y));
  const right = Math.min(canvasWidth, Math.ceil(rect.x + rect.width));
  const bottom = Math.min(canvasHeight, Math.ceil(rect.y + rect.height));
  if (right <= x || bottom <= y) return null;
  return { x, y, width: right - x, height: bottom - y };
}

export function estimatePixelSnapshotBytes(snapshot: Pick<PixelSnapshot, 'data'>): number {
  return snapshot.data.byteLength;
}

export function trimLayerHistories(
  histories: ReadonlyMap<string, LayerHistory>,
  maxEntries = MAX_HISTORY_ENTRIES,
  maxBytes = MAX_HISTORY_BYTES
): void {
  const safeMaxEntries = Number.isSafeInteger(maxEntries) ? Math.max(0, maxEntries) : MAX_HISTORY_ENTRIES;
  const safeMaxBytes = Number.isFinite(maxBytes) ? Math.max(0, maxBytes) : MAX_HISTORY_BYTES;
  const collect = (): Array<{ stack: PixelSnapshot[]; index: number; entry: PixelSnapshot }> => {
    const result: Array<{ stack: PixelSnapshot[]; index: number; entry: PixelSnapshot }> = [];
    for (const history of histories.values()) {
      for (const stack of [history.undo, history.redo]) {
        stack.forEach((entry, index) => result.push({ stack, index, entry }));
      }
    }
    return result;
  };
  let entries = collect();
  const totalBytes = (): number => entries.reduce((sum, item) => sum + estimatePixelSnapshotBytes(item.entry), 0);
  while (entries.length > safeMaxEntries || totalBytes() > safeMaxBytes) {
    if (entries.length === 0) break;
    let oldest = entries[0]!;
    for (const item of entries) if (item.entry.sequence < oldest.entry.sequence) oldest = item;
    oldest.stack.splice(oldest.index, 1);
    entries = collect();
  }
}
