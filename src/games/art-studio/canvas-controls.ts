import type { ArtPoint } from './types';

interface ActivePointer {
  x: number;
  y: number;
}

export interface CanvasTransform {
  scale: number;
  x: number;
  y: number;
}

export interface CanvasControlsOptions {
  minScale?: number;
  maxScale?: number;
  onGestureChange?: (active: boolean) => void;
  onTransformChange?: (transform: CanvasTransform) => void;
}

export class CanvasControls {
  private readonly pointers = new Map<number, ActivePointer>();
  private scale: number;
  private x = 0;
  private y = 0;
  private gestureActive = false;
  private lastDistance = 0;
  private lastCenter: ArtPoint | null = null;
  private detachHandler: (() => void) | null = null;
  private readonly minScale: number;
  private readonly maxScale: number;

  constructor(
    private readonly viewport: HTMLElement,
    private readonly surface: HTMLElement,
    private readonly options: CanvasControlsOptions = {}
  ) {
    this.minScale = options.minScale ?? 0.5;
    this.maxScale = options.maxScale ?? 3.25;
    this.scale = Math.min(this.maxScale, Math.max(this.minScale, 1));
  }

  get isGestureActive(): boolean {
    return this.gestureActive;
  }

  get pointerCount(): number {
    return this.pointers.size;
  }

  get transform(): CanvasTransform {
    return { scale: this.scale, x: this.x, y: this.y };
  }

  attach(): () => void {
    if (this.detachHandler) return this.detachHandler;
    this.viewport.addEventListener('pointerdown', this.onPointerDown, { passive: false });
    this.viewport.addEventListener('pointermove', this.onPointerMove, { passive: false });
    this.viewport.addEventListener('pointerup', this.onPointerEnd);
    this.viewport.addEventListener('pointercancel', this.onPointerEnd);
    this.viewport.addEventListener('lostpointercapture', this.onPointerEnd);
    this.viewport.addEventListener('wheel', this.onWheel, { passive: false });
    this.detachHandler = () => this.detach();
    this.applyTransform();
    return this.detachHandler;
  }

  detach(): void {
    this.viewport.removeEventListener('pointerdown', this.onPointerDown);
    this.viewport.removeEventListener('pointermove', this.onPointerMove);
    this.viewport.removeEventListener('pointerup', this.onPointerEnd);
    this.viewport.removeEventListener('pointercancel', this.onPointerEnd);
    this.viewport.removeEventListener('lostpointercapture', this.onPointerEnd);
    this.viewport.removeEventListener('wheel', this.onWheel);
    this.pointers.clear();
    this.setGestureActive(false);
    this.detachHandler = null;
  }

  cancelActivePointers(): void {
    const activePointerIds = [...this.pointers.keys()];
    this.pointers.clear();
    this.lastDistance = 0;
    this.lastCenter = null;
    this.setGestureActive(false);
    for (const pointerId of activePointerIds) {
      try {
        this.viewport.releasePointerCapture?.(pointerId);
      } catch {
        // The browser may already have released this pointer during suspension.
      }
    }
  }

  reset(): void {
    this.scale = 1;
    this.x = 0;
    this.y = 0;
    this.applyTransform();
  }

  zoomBy(factor: number): void {
    if (!Number.isFinite(factor) || factor <= 0) return;
    this.scale = Math.min(this.maxScale, Math.max(this.minScale, this.scale * factor));
    this.applyTransform();
  }

  private readonly onPointerDown = (event: PointerEvent): void => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    this.viewport.setPointerCapture?.(event.pointerId);
    if (this.pointers.size === 2) {
      this.setGestureActive(true);
      this.updatePinchBaseline();
      event.preventDefault();
    } else if (this.pointers.size > 2) {
      this.setGestureActive(true);
      event.preventDefault();
    }
  };

  private readonly onPointerMove = (event: PointerEvent): void => {
    if (!this.pointers.has(event.pointerId)) return;
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (this.pointers.size < 2) return;
    event.preventDefault();

    const current = [...this.pointers.values()];
    const first = current[0];
    const second = current[1];
    if (!first || !second) return;

    const distance = Math.max(1, Math.hypot(second.x - first.x, second.y - first.y));
    const center = { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 };
    if (this.lastDistance > 0 && this.lastCenter) {
      const previousScale = this.scale;
      const nextScale = Math.min(this.maxScale, Math.max(this.minScale, previousScale * distance / this.lastDistance));
      const ratio = nextScale / previousScale;
      const rect = this.viewport.getBoundingClientRect();
      const localX = this.lastCenter.x - rect.left - rect.width / 2;
      const localY = this.lastCenter.y - rect.top - rect.height / 2;
      this.x = (this.x + localX) * ratio - localX + (center.x - this.lastCenter.x);
      this.y = (this.y + localY) * ratio - localY + (center.y - this.lastCenter.y);
      this.scale = nextScale;
      this.applyTransform();
    }
    this.lastDistance = distance;
    this.lastCenter = center;
  };

  private readonly onPointerEnd = (event: PointerEvent): void => {
    this.pointers.delete(event.pointerId);
    if (this.pointers.size < 2) {
      this.lastDistance = 0;
      this.lastCenter = null;
    }
    if (this.pointers.size === 0) this.setGestureActive(false);
    else if (this.pointers.size === 1) this.setGestureActive(false);
  };

  private readonly onWheel = (event: WheelEvent): void => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    this.zoomBy(event.deltaY < 0 ? 1.08 : 0.92);
  };

  private updatePinchBaseline(): void {
    const current = [...this.pointers.values()];
    const first = current[0];
    const second = current[1];
    if (!first || !second) return;
    this.lastDistance = Math.max(1, Math.hypot(second.x - first.x, second.y - first.y));
    this.lastCenter = { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 };
  }

  private setGestureActive(active: boolean): void {
    if (this.gestureActive === active) return;
    this.gestureActive = active;
    this.options.onGestureChange?.(active);
  }

  private applyTransform(): void {
    this.surface.style.transform = `translate3d(${this.x}px, ${this.y}px, 0) scale(${this.scale})`;
    this.options.onTransformChange?.(this.transform);
  }
}
