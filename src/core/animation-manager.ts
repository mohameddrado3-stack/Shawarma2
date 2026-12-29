export interface AnimationOptions {
  duration?: number;
  easing?: string;
  fill?: FillMode;
}

const reduceMotion = (): boolean =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export class AnimationManager {
  async animate(
    element: HTMLElement,
    keyframes: Keyframe[],
    options: AnimationOptions = {}
  ): Promise<void> {
    if (reduceMotion() || typeof element.animate !== 'function') return;
    const animation = element.animate(keyframes, {
      duration: options.duration ?? 220,
      easing: options.easing ?? 'cubic-bezier(.2,.8,.2,1)',
      fill: options.fill ?? 'both'
    });
    try {
      await animation.finished;
    } catch {
      // A replaced screen may cancel its animation; cancellation is expected.
    } finally {
      animation.cancel();
    }
  }

  async enter(element: HTMLElement): Promise<void> {
    await this.animate(element, [
      { opacity: 0, transform: 'translateY(8px)' },
      { opacity: 1, transform: 'translateY(0)' }
    ]);
  }

  async exit(element: HTMLElement): Promise<void> {
    await this.animate(element, [
      { opacity: 1, transform: 'translateY(0)' },
      { opacity: 0, transform: 'translateY(-5px)' }
    ], { duration: 150 });
  }
}

export const animations = new AnimationManager();