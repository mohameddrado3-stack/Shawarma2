import type { PixelRect } from './history';

export interface FloodFillResult {
  data: Uint8ClampedArray;
  bounds: PixelRect;
}

export function computeFloodFill(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  x: number,
  y: number,
  replacement: readonly [number, number, number, number],
  tolerance: number
): FloodFillResult | null {
  if (
    !Number.isSafeInteger(width) || !Number.isSafeInteger(height) ||
    width <= 0 || height <= 0 ||
    data.length !== width * height * 4 ||
    !Number.isSafeInteger(x) || !Number.isSafeInteger(y) ||
    x < 0 || y < 0 || x >= width || y >= height ||
    replacement.length !== 4 || !replacement.every(channel => Number.isFinite(channel))
  ) return null;

  const start = (y * width + x) * 4;
  const target = [data[start]!, data[start + 1]!, data[start + 2]!, data[start + 3]!];
  const fill = replacement.map(channel => Math.max(0, Math.min(255, Math.round(channel))));
  if (target.every((channel, index) => Math.abs(channel - fill[index]!) <= 1)) return null;

  const safeTolerance = Number.isFinite(tolerance) ? Math.max(0, Math.min(255, tolerance)) : 0;
  const pixelCount = width * height;
  const visited = new Uint8Array(Math.ceil(pixelCount / 8));
  let queue = new Int32Array(Math.min(pixelCount, 4096));
  let readIndex = 0;
  let writeIndex = 0;

  const matches = (pixelIndex: number): boolean => {
    const offset = pixelIndex * 4;
    return (
      Math.abs(data[offset]! - target[0]!) <= safeTolerance &&
      Math.abs(data[offset + 1]! - target[1]!) <= safeTolerance &&
      Math.abs(data[offset + 2]! - target[2]!) <= safeTolerance &&
      Math.abs(data[offset + 3]! - target[3]!) <= safeTolerance
    );
  };

  const enqueue = (pixelIndex: number): void => {
    const byteIndex = pixelIndex >> 3;
    const bit = 1 << (pixelIndex & 7);
    if ((visited[byteIndex]! & bit) !== 0 || !matches(pixelIndex)) return;
    visited[byteIndex] = visited[byteIndex]! | bit;
    if (writeIndex >= queue.length && queue.length < pixelCount) {
      const nextLength = Math.min(pixelCount, Math.max(64, queue.length * 2));
      const expanded = new Int32Array(nextLength);
      expanded.set(queue);
      queue = expanded;
    }
    queue[writeIndex++] = pixelIndex;
  };

  enqueue(y * width + x);
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  while (readIndex < writeIndex) {
    const pixelIndex = queue[readIndex++]!;
    const offset = pixelIndex * 4;
    data[offset] = fill[0]!;
    data[offset + 1] = fill[1]!;
    data[offset + 2] = fill[2]!;
    data[offset + 3] = fill[3]!;

    const px = pixelIndex % width;
    const py = Math.floor(pixelIndex / width);
    minX = Math.min(minX, px);
    minY = Math.min(minY, py);
    maxX = Math.max(maxX, px);
    maxY = Math.max(maxY, py);

    if (px > 0) enqueue(pixelIndex - 1);
    if (px < width - 1) enqueue(pixelIndex + 1);
    if (py > 0) enqueue(pixelIndex - width);
    if (py < height - 1) enqueue(pixelIndex + width);
  }

  if (maxX < minX || maxY < minY) return null;
  return {
    data,
    bounds: { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 }
  };
}
