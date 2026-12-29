import { computeFloodFill } from './flood-fill';

interface FillRequest {
  buffer: ArrayBuffer;
  width: number;
  height: number;
  x: number;
  y: number;
  replacement: [number, number, number, number];
  tolerance: number;
}

const workerScope = self as unknown as {
  onmessage: ((event: MessageEvent<FillRequest>) => void) | null;
  postMessage: (message: unknown, transfer?: Transferable[]) => void;
};

workerScope.onmessage = event => {
  const request = event.data;
  if (!request || !(request.buffer instanceof ArrayBuffer)) {
    workerScope.postMessage(null);
    return;
  }
  try {
    const result = computeFloodFill(
      new Uint8ClampedArray(request.buffer),
      request.width,
      request.height,
      request.x,
      request.y,
      request.replacement,
      request.tolerance
    );
    if (!result) {
      workerScope.postMessage(null);
      return;
    }
    workerScope.postMessage({ buffer: result.data.buffer, bounds: result.bounds }, [result.data.buffer]);
  } catch {
    workerScope.postMessage(null);
  }
};
