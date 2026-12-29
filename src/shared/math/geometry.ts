export interface Point2D { x: number; y: number; }

export function distance(a: Point2D, b: Point2D): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function clamp(value: number, min: number, max: number): number {
  if (min > max) throw new Error('Minimum cannot be greater than maximum');
  return Math.min(max, Math.max(min, value));
}

export function midpoint(a: Point2D, b: Point2D): Point2D {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}
