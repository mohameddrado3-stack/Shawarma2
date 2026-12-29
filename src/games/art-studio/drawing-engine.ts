import { createBrushStyle, getPressureWidth, smoothStrokePoint } from './brush-tools';
import { hexToRgba, sampleCanvasColor } from './color-picker';
import { computeFloodFill, type FloodFillResult } from './flood-fill';
import { LayersManager } from './layers-manager';
import { clampPixelRect, getPixelRectFromPoints, trimLayerHistories, type LayerHistory, type PixelRect, type PixelSnapshot } from './history';
import { fitImageIntoCanvas } from './image-import';
import type { ArtPoint, ArtTool, BrushSettings, ShapeTool } from './types';

interface StrokeGesture {
  layerId: string;
  points: ArtPoint[];
  settings: BrushSettings;
}
interface ShapeGesture {
  layerId: string;
  start: ArtPoint;
  end: ArtPoint;
  settings: BrushSettings;
  tool: ShapeTool;
  filled: boolean;
}
const FILL_TOLERANCE = 26;

export class DrawingEngine {
  private stroke: StrokeGesture | null = null;
  private shape: ShapeGesture | null = null;
  private committing = false;
  private previewFrame = 0;
  private readonly histories = new Map<string, LayerHistory>();
  private historySequence = 0;
  private fillWorker: Worker | null = null;
  private fillAbortController: AbortController | null = null;
  private destroyed = false;
  private readonly compositeContext: CanvasRenderingContext2D;
  private readonly previewContext: CanvasRenderingContext2D;

  constructor(
    readonly layers: LayersManager,
    readonly compositeCanvas: HTMLCanvasElement,
    readonly previewCanvas: HTMLCanvasElement
  ) {
    compositeCanvas.width = layers.width;
    compositeCanvas.height = layers.height;
    previewCanvas.width = layers.width;
    previewCanvas.height = layers.height;
    const composite = compositeCanvas.getContext('2d');
    const preview = previewCanvas.getContext('2d');
    if (!composite || !preview) throw new Error('تعذر تشغيل مساحة الرسم');
    this.compositeContext = composite;
    this.previewContext = preview;
    this.render();
  }

  get toolInProgress(): boolean {
    return this.stroke !== null || this.shape !== null || this.committing;
  }

  get activeLayerId(): string {
    return this.layers.activeLayer.id;
  }

  beginStroke(point: ArtPoint, settings: BrushSettings): void {
    if (this.toolInProgress) return;
    const layer = this.layers.activeLayer;
    this.stroke = {
      layerId: layer.id,
      points: [this.clampPoint(point)],
      settings: { ...settings }
    };
    this.schedulePreview('stroke');
  }

  appendStroke(point: ArtPoint): void {
    if (!this.stroke) return;
    const raw = this.clampPoint(point);
    const previous = this.stroke.points[this.stroke.points.length - 1];
    const next = previous
      ? this.clampPoint(smoothStrokePoint(previous, raw, this.stroke.settings.stabilization ?? 0))
      : raw;
    if (previous && Math.hypot(next.x - previous.x, next.y - previous.y) < 0.35) return;
    this.stroke.points.push(next);
    this.schedulePreview('stroke');
  }

  async finishStroke(): Promise<boolean> {
    const gesture = this.stroke;
    if (!gesture) return false;
    this.stroke = null;
    this.committing = true;
    this.cancelPreviewFrame();
    this.clearPreview();
    try {
      const layer = this.layers.getLayer(gesture.layerId);
      if (!layer) return false;
      const context = layer.canvas.getContext('2d');
      if (!context) return false;
      const style = createBrushStyle(gesture.settings);
      const bounds = getPixelRectFromPoints(
        gesture.points,
        style.width * 0.75 + style.shadowBlur * 2 + 3,
        layer.canvas.width,
        layer.canvas.height
      );
      const snapshot = bounds ? this.captureRegion(layer.canvas, bounds) : null;
      if (!snapshot) return false;
      this.pushUndo(gesture.layerId, snapshot);
      this.drawStroke(context, gesture.points, gesture.settings);
      this.render();
      return true;
    } finally {
      this.committing = false;
    }
  }

  beginShape(tool: ShapeTool, start: ArtPoint, settings: BrushSettings, filled = false): void {
    if (this.toolInProgress) return;
    const layer = this.layers.activeLayer;
    const point = this.clampPoint(start);
    this.shape = {
      layerId: layer.id,
      start: point,
      end: point,
      settings: { ...settings },
      tool,
      filled: filled && tool !== 'line'
    };
    this.schedulePreview('shape');
  }

  updateShape(point: ArtPoint): void {
    if (!this.shape) return;
    this.shape.end = this.clampPoint(point);
    this.schedulePreview('shape');
  }

  async finishShape(): Promise<boolean> {
    const gesture = this.shape;
    if (!gesture) return false;
    this.shape = null;
    this.committing = true;
    this.cancelPreviewFrame();
    this.clearPreview();
    try {
      const layer = this.layers.getLayer(gesture.layerId);
      const context = layer?.canvas.getContext('2d');
      if (!layer || !context) return false;
      const style = createBrushStyle({ ...gesture.settings, tool: 'pencil' });
      const bounds: PixelRect | null = gesture.tool === 'gradient'
        ? { x: 0, y: 0, width: layer.canvas.width, height: layer.canvas.height }
        : getPixelRectFromPoints(
            [gesture.start, gesture.end],
            style.width / 2 + 3,
            layer.canvas.width,
            layer.canvas.height
          );
      const snapshot = bounds ? this.captureRegion(layer.canvas, bounds) : null;
      if (!snapshot) return false;
      this.pushUndo(gesture.layerId, snapshot);
      this.drawShape(context, gesture.tool, gesture.start, gesture.end, gesture.settings, gesture.filled);
      this.render();
      return true;
    } finally {
      this.committing = false;
    }
  }

  cancelGesture(): void {
    this.stroke = null;
    this.shape = null;
    this.cancelPreviewFrame();
    this.clearPreview();
  }

  cancelPendingWork(): void {
    this.cancelGesture();
    this.fillAbortController?.abort();
    this.fillAbortController = null;
    this.fillWorker?.terminate();
    this.fillWorker = null;
  }

  destroy(): void {
    this.destroyed = true;
    this.cancelPendingWork();
  }

  async fill(point: ArtPoint, color: string, opacity = 1, tolerance = FILL_TOLERANCE): Promise<boolean> {
    if (this.toolInProgress) return false;
    const layer = this.layers.activeLayer;
    const context = layer.canvas.getContext('2d', { willReadFrequently: true });
    if (!context) return false;
    this.committing = true;
    const controller = new AbortController();
    this.fillAbortController = controller;
    try {
      const image = context.getImageData(0, 0, layer.canvas.width, layer.canvas.height);
      const fill = hexToRgba(color, opacity);
      const result = await this.computeFloodFill(
        image.data,
        layer.canvas.width,
        layer.canvas.height,
        Math.floor(point.x),
        Math.floor(point.y),
        [fill.r, fill.g, fill.b, Math.round(fill.a * 255)],
        tolerance,
        controller.signal
      );
      if (!result || controller.signal.aborted || this.destroyed) return false;
      const snapshot = this.captureRegion(layer.canvas, result.bounds);
      if (!snapshot) return false;
      this.pushUndo(layer.id, snapshot);
      const updated = new ImageData(result.data as Uint8ClampedArray<ArrayBuffer>, layer.canvas.width, layer.canvas.height);
      context.putImageData(updated, 0, 0);
      this.render();
      return true;
    } finally {
      if (this.fillAbortController === controller) this.fillAbortController = null;
      this.committing = false;
    }
  }

  async importImage(
    source: CanvasImageSource,
    imageWidth: number,
    imageHeight: number
  ): Promise<boolean> {
    if (this.toolInProgress) return false;
    const layer = this.layers.activeLayer;
    const context = layer.canvas.getContext('2d');
    const placement = fitImageIntoCanvas(imageWidth, imageHeight, layer.canvas.width, layer.canvas.height);
    if (!context || !placement) return false;
    const bounds = clampPixelRect({
      x: Math.floor(placement.x),
      y: Math.floor(placement.y),
      width: Math.ceil(placement.width),
      height: Math.ceil(placement.height)
    }, layer.canvas.width, layer.canvas.height);
    if (!bounds) return false;

    this.committing = true;
    try {
      const snapshot = this.captureRegion(layer.canvas, bounds);
      if (!snapshot) return false;
      context.save();
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = 'high';
      try {
        context.drawImage(source, placement.x, placement.y, placement.width, placement.height);
      } catch {
        return false;
      } finally {
        context.restore();
      }
      this.pushUndo(layer.id, snapshot);
      this.render();
      return true;
    } finally {
      this.committing = false;
    }
  }

  async addText(
    point: ArtPoint,
    text: string,
    color: string,
    opacity: number,
    requestedSize: number
  ): Promise<boolean> {
    if (this.toolInProgress) return false;
    const value = text.trim().slice(0, 400);
    if (!value) return false;
    const layer = this.layers.activeLayer;
    const context = layer.canvas.getContext('2d');
    if (!context) return false;

    const x = Math.min(layer.canvas.width - 1, Math.max(0, point.x));
    const y = Math.min(layer.canvas.height - 1, Math.max(0, point.y));
    const fontSize = Math.min(256, Math.max(12, Number.isFinite(requestedSize) ? requestedSize : 20));
    const lineHeight = fontSize * 1.3;
    const maxWidth = Math.max(1, layer.canvas.width - x);
    const normalizedOpacity = Math.min(1, Math.max(0, Number.isFinite(opacity) ? opacity : 1));

    this.committing = true;
    context.save();
    try {
      context.font = `600 ${fontSize}px Tahoma, sans-serif`;
      const lines: string[] = [];
      for (const paragraph of value.split(/\\r?\\n/)) {
        const words = paragraph.split(/\\s+/).filter(Boolean);
        if (words.length === 0) {
          lines.push('');
          continue;
        }
        let line = '';
        for (const word of words) {
          const candidate = line ? `${line} ${word}` : word;
          if (line && context.measureText(candidate).width > maxWidth) {
            lines.push(line);
            line = word;
          } else {
            line = candidate;
          }
        }
        if (line) lines.push(line);
      }

      const availableLines = Math.max(0, Math.floor((layer.canvas.height - y) / lineHeight));
      const visibleLines = lines.slice(0, availableLines);
      if (visibleLines.length === 0) return false;
      const width = Math.min(maxWidth, Math.ceil(Math.max(...visibleLines.map(line =>
        context.measureText(line).width
      ))) + 4);
      const height = Math.min(layer.canvas.height - y, Math.ceil(visibleLines.length * lineHeight) + 4);
      const bounds = clampPixelRect({ x, y, width, height }, layer.canvas.width, layer.canvas.height);
      if (!bounds) return false;
      const snapshot = this.captureRegion(layer.canvas, bounds);
      if (!snapshot) return false;

      context.font = `600 ${fontSize}px Tahoma, sans-serif`;
      context.textBaseline = 'top';
      context.textAlign = 'left';
      context.fillStyle = color;
      context.globalAlpha = normalizedOpacity;
      visibleLines.forEach((line, index) => {
        context.fillText(line, x, y + index * lineHeight, maxWidth);
      });
      this.pushUndo(layer.id, snapshot);
      this.render();
      return true;
    } finally {
      context.restore();
      this.committing = false;
    }
  }

  async clearActiveLayer(): Promise<void> {
    if (this.toolInProgress) return;
    const layer = this.layers.activeLayer;
    const context = layer.canvas.getContext('2d');
    if (!context) return;
    this.committing = true;
    try {
      const snapshot = this.captureRegion(layer.canvas, {
        x: 0, y: 0, width: layer.canvas.width, height: layer.canvas.height
      });
      if (!snapshot) return;
      this.pushUndo(layer.id, snapshot);
      context.clearRect(0, 0, layer.canvas.width, layer.canvas.height);
      this.render();
    } finally {
      this.committing = false;
    }
  }

  async undo(): Promise<boolean> {
    if (this.toolInProgress) return false;
    const layer = this.layers.activeLayer;
    const history = this.historyFor(layer.id);
    const previous = history.undo.pop();
    if (!previous) return false;
    this.committing = true;
    try {
      const current = this.captureRegion(layer.canvas, previous);
      if (!current) {
        history.undo.push(previous);
        return false;
      }
      this.pushHistoryEntry(history.redo, current);
      this.restoreSnapshot(layer.canvas, previous);
      this.render();
      return true;
    } finally {
      this.committing = false;
    }
  }

  async redo(): Promise<boolean> {
    if (this.toolInProgress) return false;
    const layer = this.layers.activeLayer;
    const history = this.historyFor(layer.id);
    const next = history.redo.pop();
    if (!next) return false;
    this.committing = true;
    try {
      const current = this.captureRegion(layer.canvas, next);
      if (!current) {
        history.redo.push(next);
        return false;
      }
      this.pushHistoryEntry(history.undo, current);
      this.restoreSnapshot(layer.canvas, next);
      this.render();
      return true;
    } finally {
      this.committing = false;
    }
  }

  canUndo(): boolean {
    return this.historyFor(this.layers.activeLayer.id).undo.length > 0;
  }

  canRedo(): boolean {
    return this.historyFor(this.layers.activeLayer.id).redo.length > 0;
  }

  clearHistory(layerId: string): void {
    this.histories.delete(layerId);
  }

  render(): void {
    this.layers.drawComposite(this.compositeContext);
  }

  sampleColor(point: ArtPoint): string | null {
    return sampleCanvasColor(this.compositeContext, point.x, point.y);
  }

  private schedulePreview(kind: 'stroke' | 'shape'): void {
    if (this.previewFrame) return;
    this.previewFrame = requestAnimationFrame(() => {
      this.previewFrame = 0;
      if (kind === 'stroke') this.renderStrokePreview();
      else this.renderShapePreview();
    });
  }

  private cancelPreviewFrame(): void {
    if (!this.previewFrame) return;
    cancelAnimationFrame(this.previewFrame);
    this.previewFrame = 0;
  }

  private renderStrokePreview(): void {
    this.clearPreview();
    if (!this.stroke) return;
    this.drawStroke(this.previewContext, this.stroke.points, this.stroke.settings);
  }

  private renderShapePreview(): void {
    this.clearPreview();
    if (!this.shape) return;
    this.drawShape(
      this.previewContext,
      this.shape.tool,
      this.shape.start,
      this.shape.end,
      this.shape.settings,
      this.shape.filled
    );
  }

  private clearPreview(): void {
    this.previewContext.clearRect(0, 0, this.previewCanvas.width, this.previewCanvas.height);
  }

  private drawStroke(
    context: CanvasRenderingContext2D,
    points: ArtPoint[],
    settings: BrushSettings
  ): void {
    if (points.length === 0) return;
    const style = createBrushStyle(settings);
    context.save();
    context.globalCompositeOperation = style.composite;
    context.globalAlpha = style.opacity;
    context.strokeStyle = style.color;
    context.fillStyle = style.color;
    context.lineWidth = style.width;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.shadowColor = settings.tool === 'soft-brush' || settings.tool === 'airbrush' ? style.color : 'transparent';
    context.shadowBlur = style.shadowBlur;

    const hasPressure = points.some(point => point.pressure !== undefined);
    if (points.length === 1) {
      const width = hasPressure ? getPressureWidth(style.width, points[0]!.pressure ?? 0.5) : style.width;
      context.beginPath();
      context.arc(points[0]!.x, points[0]!.y, width / 2, 0, Math.PI * 2);
      context.fill();
      context.restore();
      return;
    }

    if (hasPressure) {
      // Pressure-aware segments are individually stroked with round caps so
      // stylus pressure changes the line weight without breaking continuity.
      for (let index = 1; index < points.length; index++) {
        const previous = points[index - 1]!;
        const current = points[index]!;
        const pressure = ((previous.pressure ?? 0.5) + (current.pressure ?? 0.5)) / 2;
        context.lineWidth = getPressureWidth(style.width, pressure);
        context.beginPath();
        context.moveTo(previous.x, previous.y);
        context.lineTo(current.x, current.y);
        context.stroke();
      }
      context.restore();
      return;
    }

    context.beginPath();
    context.moveTo(points[0]!.x, points[0]!.y);
    for (let index = 1; index < points.length - 1; index++) {
      const current = points[index]!;
      const next = points[index + 1]!;
      const midX = (current.x + next.x) / 2;
      const midY = (current.y + next.y) / 2;
      context.quadraticCurveTo(current.x, current.y, midX, midY);
    }
    const last = points[points.length - 1]!;
    context.lineTo(last.x, last.y);
    context.stroke();
    context.restore();
  }

  private drawShape(
    context: CanvasRenderingContext2D,
    tool: ShapeTool,
    start: ArtPoint,
    end: ArtPoint,
    settings: BrushSettings,
    filled = false
  ): void {
    const style = createBrushStyle({ ...settings, tool: 'pencil' });
    const left = Math.min(start.x, end.x);
    const top = Math.min(start.y, end.y);
    const width = Math.abs(end.x - start.x);
    const height = Math.abs(end.y - start.y);

    context.save();
    context.globalAlpha = Math.min(1, Math.max(0, settings.opacity));
    context.strokeStyle = settings.color;
    context.lineWidth = style.width;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    if (tool === 'gradient') {
      const deltaX = end.x - start.x;
      const deltaY = end.y - start.y;
      const safeEnd = Math.hypot(deltaX, deltaY) < 1
        ? { x: end.x, y: end.y + 1 }
        : end;
      const color = hexToRgba(settings.color, settings.opacity);
      const gradient = context.createLinearGradient(start.x, start.y, safeEnd.x, safeEnd.y);
      gradient.addColorStop(0, `rgba(${color.r}, ${color.g}, ${color.b}, ${color.a})`);
      gradient.addColorStop(1, `rgba(${color.r}, ${color.g}, ${color.b}, 0)`);
      context.globalAlpha = 1;
      context.fillStyle = gradient;
      context.fillRect(0, 0, context.canvas.width, context.canvas.height);
      context.restore();
      return;
    }

    context.beginPath();

    if (tool === 'line') {
      context.moveTo(start.x, start.y);
      context.lineTo(end.x, end.y);
    } else if (tool === 'rectangle') {
      context.rect(left, top, width, height);
    } else {
      context.ellipse(left + width / 2, top + height / 2, Math.max(0.5, width / 2), Math.max(0.5, height / 2), 0, 0, Math.PI * 2);
    }
    if (filled && tool !== 'line') context.fill();
    context.stroke();
    context.restore();
  }

  private async computeFloodFill(
    data: Uint8ClampedArray,
    width: number,
    height: number,
    x: number,
    y: number,
    replacement: readonly [number, number, number, number],
    tolerance: number,
    signal: AbortSignal
  ): Promise<FloodFillResult | null> {
    if (signal.aborted || this.destroyed) return null;

    if (typeof Worker === 'undefined') {
      return computeFloodFill(data, width, height, x, y, replacement, tolerance);
    }

    let worker: Worker;
    try {
      worker = new Worker(new URL('./flood-fill.worker.ts', import.meta.url), { type: 'module' });
    } catch {
      return computeFloodFill(data, width, height, x, y, replacement, tolerance);
    }
    this.fillWorker = worker;

    return new Promise(resolve => {
      let settled = false;
      const timeout = globalThis.setTimeout(() => finish(null), 15_000);
      const onAbort = (): void => finish(null);

      const finish = (result: FloodFillResult | null): void => {
        if (settled) return;
        settled = true;
        globalThis.clearTimeout(timeout);
        signal.removeEventListener('abort', onAbort);
        worker.terminate();
        if (this.fillWorker === worker) this.fillWorker = null;
        resolve(result);
      };

      worker.onmessage = (event: MessageEvent<unknown>): void => {
        const value = event.data;
        if (!value || typeof value !== 'object') {
          finish(null);
          return;
        }
        const payload = value as { buffer?: unknown; bounds?: unknown };
        if (!(payload.buffer instanceof ArrayBuffer) || !payload.bounds || typeof payload.bounds !== 'object') {
          finish(null);
          return;
        }
        const bounds = payload.bounds as PixelRect;
        if (![bounds.x, bounds.y, bounds.width, bounds.height].every(Number.isSafeInteger) ||
            bounds.x < 0 || bounds.y < 0 || bounds.width <= 0 || bounds.height <= 0 ||
            bounds.x + bounds.width > width || bounds.y + bounds.height > height) {
          finish(null);
          return;
        }
        if (payload.buffer.byteLength !== width * height * 4) {
          finish(null);
          return;
        }
        finish({ data: new Uint8ClampedArray(payload.buffer), bounds });
      };
      worker.onerror = () => finish(null);
      signal.addEventListener('abort', onAbort, { once: true });
      if (signal.aborted) {
        finish(null);
        return;
      }
      try {
        worker.postMessage({
          buffer: data.buffer,
          width,
          height,
          x,
          y,
          replacement: [...replacement],
          tolerance
        }, [data.buffer]);
      } catch {
        finish(null);
      }
    });
  }

  private captureRegion(canvas: HTMLCanvasElement, rect: PixelRect): PixelSnapshot | null {
    const context = canvas.getContext('2d');
    const bounds = clampPixelRect(rect, canvas.width, canvas.height);
    if (!context || !bounds) return null;
    const image = context.getImageData(bounds.x, bounds.y, bounds.width, bounds.height);
    return { ...bounds, data: new Uint8ClampedArray(image.data), sequence: ++this.historySequence };
  }

  private restoreSnapshot(canvas: HTMLCanvasElement, snapshot: PixelSnapshot): void {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('تعذر استرجاع الطبقة');
    const image = context.createImageData(snapshot.width, snapshot.height);
    image.data.set(snapshot.data);
    context.putImageData(image, snapshot.x, snapshot.y);
  }

  private pushUndo(layerId: string, snapshot: PixelSnapshot): void {
    const history = this.historyFor(layerId);
    history.redo = [];
    this.pushHistoryEntry(history.undo, snapshot);
  }

  private pushHistoryEntry(target: PixelSnapshot[], snapshot: PixelSnapshot): void {
    target.push(snapshot);
    trimLayerHistories(this.histories);
  }

  private historyFor(layerId: string): LayerHistory {
    let history = this.histories.get(layerId);
    if (!history) {
      history = { undo: [], redo: [] };
      this.histories.set(layerId, history);
    }
    return history;
  }

  private clampPoint(point: ArtPoint): ArtPoint {
    const result: ArtPoint = {
      x: Math.min(this.layers.width - 1, Math.max(0, point.x)),
      y: Math.min(this.layers.height - 1, Math.max(0, point.y))
    };
    if (point.pressure !== undefined && Number.isFinite(point.pressure)) {
      result.pressure = Math.min(1, Math.max(0, point.pressure));
    }
    return result;
  }
}
