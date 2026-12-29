import { MAX_ART_STUDIO_MEMORY_BYTES, MAX_CANVAS_DIMENSION, MAX_HISTORY_BYTES, MAX_LAYERS, MAX_LAYER_IMAGE_BYTES, MAX_LAYER_PIXEL_BYTES, MAX_PROJECT_IMAGE_BYTES, MIN_CANVAS_DIMENSION } from './types';
import type { LayerBlendMode, LayerView, SavedLayer } from './types';

export interface CanvasLayer extends LayerView {
  canvas: HTMLCanvasElement;
}

const BLEND_MODES: LayerBlendMode[] = ['source-over', 'multiply', 'screen', 'overlay'];

export function normalizeLayerBlendMode(value: unknown): LayerBlendMode {
  return typeof value === 'string' && BLEND_MODES.includes(value as LayerBlendMode)
    ? value as LayerBlendMode
    : 'source-over';
}

function createId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `layer-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function makeCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function assertCanvasDimensions(width: number, height: number): void {
  if (!Number.isInteger(width) || !Number.isInteger(height) ||
    width < MIN_CANVAS_DIMENSION || height < MIN_CANVAS_DIMENSION ||
    width > MAX_CANVAS_DIMENSION || height > MAX_CANVAS_DIMENSION) {
    throw new Error('مقاس لوحة الرسم المحفوظة غير صالح.');
  }
}

function assertLayerMemoryBudget(width: number, height: number, layerCount: number): void {
  const pixelsPerLayer = width * height * 4;
  const layerBytes = pixelsPerLayer * layerCount;
  const requiredBytes = pixelsPerLayer * (layerCount + 2) + MAX_HISTORY_BYTES;
  if (!Number.isSafeInteger(requiredBytes) || layerBytes > MAX_LAYER_PIXEL_BYTES || requiredBytes > MAX_ART_STUDIO_MEMORY_BYTES) {
    throw new Error('حجم الذاكرة المطلوبة تجاوز حد الذاكرة الآمن. قللي عدد الطبقات أو اختاري مقاس لوحة أصغر.');
  }
}

async function assertPngMatchesCanvas(bitmap: Blob, width: number, height: number): Promise<void> {
  const header = new Uint8Array(await bitmap.slice(0, 24).arrayBuffer());
  const signature = [137, 80, 78, 71, 13, 10, 26, 10];
  const hasSignature = signature.every((byte, index) => header[index] === byte);
  const isHeaderChunk = header[12] === 73 && header[13] === 72 && header[14] === 68 && header[15] === 82;
  if (
    header.length < 24 ||
    !hasSignature ||
    !isHeaderChunk ||
    new DataView(header.buffer, header.byteOffset, header.byteLength).getUint32(8, false) !== 13 ||
    (bitmap.type && bitmap.type.toLowerCase() !== 'image/png')
  ) {
    throw new Error('ملف صورة إحدى الطبقات المحفوظة مش بصيغة PNG صالحة.');
  }
  const dimensions = new DataView(header.buffer, header.byteOffset, header.byteLength);
  if (dimensions.getUint32(16, false) !== width || dimensions.getUint32(20, false) !== height) {
    throw new Error('أبعاد صورة إحدى الطبقات مش مطابقة لمقاس لوحة الرسم.');
  }
}

export function canvasToBlob(canvas: HTMLCanvasElement, type = 'image/png', quality = 0.92): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => {
      if (blob) resolve(blob);
      else reject(new Error('تعذر تجهيز صورة الطبقة للحفظ'));
    }, type, quality);
  });
}

export class LayersManager {
  private layers: CanvasLayer[];
  private activeId: string;

  constructor(readonly width: number, readonly height: number) {
    assertCanvasDimensions(width, height);
    assertLayerMemoryBudget(width, height, 1);
    const first = this.createLayerRecord('الطبقة 1');
    this.layers = [first];
    this.activeId = first.id;
  }

  static async restore(width: number, height: number, saved: SavedLayer[], activeLayerId?: string): Promise<LayersManager> {
    assertCanvasDimensions(width, height);
    if (!Array.isArray(saved) || saved.length === 0 || saved.length > MAX_LAYERS) {
      throw new Error('عدد طبقات المشروع المحفوظ غير صالح.');
    }
    const rawLayerBytes = width * height * 4 * saved.length;
    if (!Number.isSafeInteger(rawLayerBytes) || rawLayerBytes > MAX_LAYER_PIXEL_BYTES) {
      throw new Error('حجم طبقات المشروع أكبر من حد الذاكرة الآمن.');
    }
    assertLayerMemoryBudget(width, height, saved.length);
    const ids = new Set<string>();
    let totalBytes = 0;
    for (const item of saved) {
      if (!item || typeof item.id !== 'string' || !item.id.trim() || ids.has(item.id) ||
        typeof item.name !== 'string' || !item.name.trim() || item.name.length > 32 ||
        typeof item.visible !== 'boolean' || !Number.isFinite(item.opacity) || item.opacity < 0 || item.opacity > 1 ||
        (item.blendMode !== undefined && !BLEND_MODES.includes(item.blendMode)) || !(item.bitmap instanceof Blob) || item.bitmap.size <= 0 || item.bitmap.size > MAX_LAYER_IMAGE_BYTES) {
        throw new Error('بيانات إحدى طبقات الرسمة المحفوظة غير صالحة.');
      }
      ids.add(item.id);
      totalBytes += item.bitmap.size;
      if (totalBytes > MAX_PROJECT_IMAGE_BYTES) throw new Error('حجم مشروع الرسم أكبر من الحد الآمن للتحميل.');
      await assertPngMatchesCanvas(item.bitmap, width, height);
    }
    const manager = new LayersManager(width, height);
    const firstLayer = manager.layers[0]!;
    manager.layers = [];

    for (const [index, item] of saved.entries()) {
      const layer = index === 0 ? firstLayer : manager.createLayerRecord(item.name, item.id);
      layer.id = item.id;
      layer.name = item.name;
      layer.visible = item.visible;
      layer.opacity = Math.min(1, Math.max(0, item.opacity));
      layer.blendMode = normalizeLayerBlendMode(item.blendMode);
      const bitmap = await createImageBitmap(item.bitmap);
      try {
        if (bitmap.width !== width || bitmap.height !== height) {
          throw new Error('أبعاد صورة إحدى الطبقات مش مطابقة لمقاس لوحة الرسم.');
        }
        const context = layer.canvas.getContext('2d');
        if (!context) throw new Error('المتصفح مش قادر يفتح مساحة الرسم');
        context.drawImage(bitmap, 0, 0, width, height);
      } finally {
        bitmap.close();
      }
      manager.layers.push(layer);
    }

    manager.activeId = manager.layers.some(layer => layer.id === activeLayerId)
      ? activeLayerId!
      : manager.layers[manager.layers.length - 1]!.id;
    return manager;
  }

  get count(): number {
    return this.layers.length;
  }

  get activeLayer(): CanvasLayer {
    const layer = this.layers.find(item => item.id === this.activeId);
    if (!layer) throw new Error('الطبقة النشطة مش موجودة');
    return layer;
  }

  getLayers(): LayerView[] {
    return this.layers.map(({ id, name, visible, opacity, blendMode }) => ({
      id, name, visible, opacity, blendMode, active: id === this.activeId
    }));
  }

  getLayer(id: string): CanvasLayer | null {
    return this.layers.find(layer => layer.id === id) ?? null;
  }

  setActive(id: string): boolean {
    if (!this.layers.some(layer => layer.id === id)) return false;
    this.activeId = id;
    return true;
  }

  addLayer(name?: string): CanvasLayer {
    if (this.layers.length >= MAX_LAYERS) throw new Error(`وصلنا للحد الأقصى للطبقات: ${MAX_LAYERS}`);
    assertLayerMemoryBudget(this.width, this.height, this.layers.length + 1);
    const layer = this.createLayerRecord(name?.trim() || `الطبقة ${this.layers.length + 1}`);
    const activeIndex = this.layers.findIndex(item => item.id === this.activeId);
    this.layers.splice(activeIndex + 1, 0, layer);
    this.activeId = layer.id;
    return layer;
  }

  duplicateLayer(id = this.activeId): CanvasLayer {
    if (this.layers.length >= MAX_LAYERS) throw new Error(`وصلنا للحد الأقصى للطبقات: ${MAX_LAYERS}`);
    assertLayerMemoryBudget(this.width, this.height, this.layers.length + 1);
    const sourceIndex = this.layers.findIndex(layer => layer.id === id);
    const source = this.layers[sourceIndex];
    if (!source) throw new Error('الطبقة المطلوب نسخها مش موجودة');
    const duplicate = this.createLayerRecord(`${source.name} - نسخة`);
    duplicate.visible = source.visible;
    duplicate.opacity = source.opacity;
    duplicate.blendMode = source.blendMode;
    const context = duplicate.canvas.getContext('2d');
    if (!context) throw new Error('تعذر نسخ محتوى الطبقة');
    context.drawImage(source.canvas, 0, 0);
    this.layers.splice(sourceIndex + 1, 0, duplicate);
    this.activeId = duplicate.id;
    return duplicate;
  }

  removeLayer(id = this.activeId): boolean {
    if (this.layers.length <= 1) return false;
    const index = this.layers.findIndex(layer => layer.id === id);
    if (index < 0) return false;
    const [removed] = this.layers.splice(index, 1);
    if (removed?.id === this.activeId) {
      this.activeId = this.layers[Math.max(0, index - 1)]!.id;
    }
    return true;
  }

  renameLayer(id: string, name: string): boolean {
    const normalized = name.trim().slice(0, 32);
    if (!normalized) return false;
    const layer = this.getLayer(id);
    if (!layer) return false;
    layer.name = normalized;
    return true;
  }

  setVisibility(id: string, visible: boolean): boolean {
    const layer = this.getLayer(id);
    if (!layer) return false;
    layer.visible = visible;
    return true;
  }

  setOpacity(id: string, opacity: number): boolean {
    const layer = this.getLayer(id);
    if (!layer || !Number.isFinite(opacity)) return false;
    layer.opacity = Math.min(1, Math.max(0, opacity));
    return true;
  }

  setBlendMode(id: string, blendMode: unknown): boolean {
    const layer = this.getLayer(id);
    if (!layer || !BLEND_MODES.includes(blendMode as LayerBlendMode)) return false;
    layer.blendMode = blendMode as LayerBlendMode;
    return true;
  }

  moveLayer(id: string, targetIndex: number): boolean {
    const from = this.layers.findIndex(layer => layer.id === id);
    if (from < 0 || !Number.isInteger(targetIndex) || targetIndex < 0 || targetIndex >= this.layers.length) return false;
    const [layer] = this.layers.splice(from, 1);
    if (!layer) return false;
    this.layers.splice(targetIndex, 0, layer);
    return true;
  }

  mergeActiveDown(): boolean {
    const upperIndex = this.layers.findIndex(layer => layer.id === this.activeId);
    if (upperIndex <= 0) return false;
    const lower = this.layers[upperIndex - 1]!;
    const upper = this.layers[upperIndex]!;
    // Flattening blended or translucent lower layers changes how pixels composite with layers beneath.
    if (lower.opacity !== 1 || lower.blendMode !== 'source-over' || upper.blendMode !== 'source-over') return false;
    const context = lower.canvas.getContext('2d');
    if (!context) throw new Error('تعذر دمج الطبقات');

    if (!lower.visible) context.clearRect(0, 0, this.width, this.height);
    if (upper.visible) {
      context.save();
      context.globalAlpha = upper.opacity;
      context.globalCompositeOperation = 'source-over';
      context.drawImage(upper.canvas, 0, 0);
      context.restore();
    }
    lower.visible = lower.visible || upper.visible;
    lower.opacity = 1;
    lower.name = (lower.name + ' + ' + upper.name).slice(0, 32);
    this.layers.splice(upperIndex, 1);
    this.activeId = lower.id;
    return true;
  }

  drawComposite(context: CanvasRenderingContext2D): void {
    context.clearRect(0, 0, this.width, this.height);
    for (const layer of this.layers) {
      if (!layer.visible || layer.opacity <= 0) continue;
      context.save();
      context.globalAlpha = layer.opacity;
      context.globalCompositeOperation = layer.blendMode;
      context.drawImage(layer.canvas, 0, 0);
      context.restore();
    }
  }

  async serialize(): Promise<SavedLayer[]> {
    const records: SavedLayer[] = [];
    for (const layer of this.layers) {
      records.push({
        id: layer.id,
        name: layer.name,
        visible: layer.visible,
        opacity: layer.opacity,
        blendMode: layer.blendMode,
        bitmap: await canvasToBlob(layer.canvas)
      });
    }
    return records;
  }

  private createLayerRecord(name: string, id = createId()): CanvasLayer {
    return {
      id,
      name,
      visible: true,
      opacity: 1,
      blendMode: 'source-over',
      active: false,
      canvas: makeCanvas(this.width, this.height)
    };
  }
}
