import { describe, expect, it, vi } from 'vitest';
import { CanvasControls } from '../../src/games/art-studio/canvas-controls';

describe('CanvasControls lifecycle', () => {
  it('releases captured pointers and clears pinch state on suspension', () => {
    const handlers = new Map<string, EventListener>();
    const viewport = {
      addEventListener: vi.fn((type: string, handler: EventListener) => handlers.set(type, handler)),
      removeEventListener: vi.fn(),
      setPointerCapture: vi.fn(),
      releasePointerCapture: vi.fn()
    } as unknown as HTMLElement;
    const surface = { style: {} } as HTMLElement;
    const controls = new CanvasControls(viewport, surface);

    controls.attach();
    const pointerDown = handlers.get('pointerdown') as unknown as (event: PointerEvent) => void;
    pointerDown({
      pointerType: 'touch', button: 0, pointerId: 1, clientX: 10, clientY: 20,
      preventDefault: vi.fn()
    } as unknown as PointerEvent);
    pointerDown({
      pointerType: 'touch', button: 0, pointerId: 2, clientX: 40, clientY: 50,
      preventDefault: vi.fn()
    } as unknown as PointerEvent);

    expect(controls.pointerCount).toBe(2);
    expect(controls.isGestureActive).toBe(true);

    controls.cancelActivePointers();

    expect(controls.pointerCount).toBe(0);
    expect(controls.isGestureActive).toBe(false);
    expect(viewport.releasePointerCapture).toHaveBeenCalledTimes(2);
  });
});
