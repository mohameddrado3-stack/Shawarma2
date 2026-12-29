/** Stars and falling snow on one canvas behind every screen.
 *
 *  Cheap on purpose: it stops when the tab is hidden, it never animates under
 *  `prefers-reduced-motion`, and the pixel ratio is capped at 2 so a dense phone
 *  is not rendering four times the pixels for no visible gain.
 */

type Star = { x: number; y: number; r: number; base: number; phase: number; speed: number };
type Flake = {
  x: number;
  y: number;
  r: number;
  vy: number;
  sway: number;
  swayPhase: number;
  drift: number;
  alpha: number;
};

export type SkyHandle = { stop: () => void };

const reducedMotion = (): boolean =>
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function startSky(canvas: HTMLCanvasElement): SkyHandle {
  const ctx = canvas.getContext('2d');
  if (!ctx) return { stop: () => {} };

  const reduced = reducedMotion();
  let width = 0;
  let height = 0;
  let stars: Star[] = [];
  let flakes: Flake[] = [];
  let raf = 0;
  let running = true;
  let last = 0;

  const random = (min: number, max: number): number => min + Math.random() * (max - min);

  function spawnFlake(anywhere: boolean): Flake {
    return {
      x: random(-20, width + 20),
      y: anywhere ? random(-height, height) : random(-40, -6),
      r: random(0.9, 2.9),
      vy: random(14, 42),
      sway: random(6, 20),
      swayPhase: random(0, Math.PI * 2),
      drift: random(-6, 6),
      alpha: random(0.25, 0.85),
    };
  }

  function build(): void {
    width = window.innerWidth;
    height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);

    const starCount = Math.round(Math.min(110, Math.max(46, (width * height) / 7000)));
    stars = Array.from({ length: starCount }, () => ({
      x: random(0, width),
      y: random(0, height * 0.9),
      r: random(0.4, 1.5),
      base: random(0.18, 0.72),
      phase: random(0, Math.PI * 2),
      speed: random(0.0006, 0.0021),
    }));

    const flakeCount = Math.round(Math.min(90, Math.max(30, (width * height) / 9000)));
    flakes = Array.from({ length: flakeCount }, () => spawnFlake(true));
  }

  function draw(time: number): void {
    ctx!.clearRect(0, 0, width, height);

    for (const star of stars) {
      ctx!.globalAlpha = reduced ? star.base : star.base * (0.62 + 0.38 * Math.sin(time * star.speed + star.phase));
      ctx!.fillStyle = '#dff1ff';
      ctx!.beginPath();
      ctx!.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx!.fill();
    }

    ctx!.fillStyle = '#eaf6ff';
    for (const flake of flakes) {
      const sway = reduced ? 0 : Math.sin(time * 0.0011 + flake.swayPhase) * flake.sway;
      ctx!.globalAlpha = flake.alpha;
      ctx!.beginPath();
      ctx!.arc(flake.x + sway, flake.y, flake.r, 0, Math.PI * 2);
      ctx!.fill();
    }

    ctx!.globalAlpha = 1;
  }

  function step(time: number): void {
    if (!running) return;
    const dt = last === 0 ? 16 : Math.min(64, time - last);
    last = time;
    for (let i = 0; i < flakes.length; i += 1) {
      const flake = flakes[i];
      if (!flake) continue;
      flake.y += (flake.vy * dt) / 1000;
      flake.x += (flake.drift * dt) / 1000;
      if (flake.y - flake.r > height + 10) flakes[i] = spawnFlake(false);
    }
    draw(time);
    raf = window.requestAnimationFrame(step);
  }

  function onResize(): void {
    build();
    draw(performance.now());
  }

  function onVisibility(): void {
    if (document.hidden) {
      running = false;
      window.cancelAnimationFrame(raf);
    } else if (!reduced) {
      running = true;
      last = 0;
      raf = window.requestAnimationFrame(step);
    }
  }

  build();
  draw(performance.now());
  if (!reduced) {
    raf = window.requestAnimationFrame(step);
    window.addEventListener('visibilitychange', onVisibility);
  }
  window.addEventListener('resize', onResize);

  return {
    stop(): void {
      running = false;
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('visibilitychange', onVisibility);
    },
  };
}

/** Mounts the sky on document.body so a screen re-render cannot wipe it. */
export function mountSky(): SkyHandle {
  const existing = document.querySelector<HTMLCanvasElement>('#sky-canvas');
  if (existing) return { stop: () => {} };

  const sky = document.createElement('div');
  sky.className = 'sky';
  sky.setAttribute('aria-hidden', 'true');
  const canvas = document.createElement('canvas');
  canvas.className = 'sky-canvas';
  canvas.id = 'sky-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(sky, canvas);
  return startSky(canvas);
}
