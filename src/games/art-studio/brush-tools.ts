import type { ArtPoint, BrushSettings, BrushTool } from './types';

export interface BrushStyle {
  color: string;
  width: number;
  opacity: number;
  composite: GlobalCompositeOperation;
  shadowBlur: number;
}

export const BRUSH_PRESETS: Array<{ id: BrushTool; label: string; description: string }> = [
  { id: 'pencil', label: 'قلم رصاص', description: 'خط واضح ورفيع' },
  { id: 'soft-brush', label: 'فرشاة ناعمة', description: 'حواف ناعمة' },
  { id: 'thick-brush', label: 'فرشاة سميكة', description: 'خط عريض' },
  { id: 'marker', label: 'قلم ماركر', description: 'لون واضح بطبقات شفافة' },
  { id: 'airbrush', label: 'بخاخ', description: 'رذاذ ناعم وحواف منتشرة' },
  { id: 'eraser', label: 'ممحاة', description: 'مسح من الطبقة الحالية' }
];

export function defaultBrushSettings(): BrushSettings {
  return {
    tool: 'pencil',
    color: '#303044',
    size: 5,
    opacity: 1,
    stabilization: 0.25
  };
}

export function createBrushStyle(settings: BrushSettings): BrushStyle {
  const size = Math.min(96, Math.max(1, settings.size));
  const opacity = Math.min(1, Math.max(0, settings.opacity));
  switch (settings.tool) {
    case 'pencil':
      return { color: settings.color, width: Math.max(1, size * 0.42), opacity, composite: 'source-over', shadowBlur: 0 };
    case 'soft-brush':
      return { color: settings.color, width: size, opacity: opacity * 0.72, composite: 'source-over', shadowBlur: size * 0.32 };
    case 'thick-brush':
      return { color: settings.color, width: size * 1.55, opacity, composite: 'source-over', shadowBlur: 0 };
    case 'marker':
      return { color: settings.color, width: size * 1.8, opacity: opacity * 0.58, composite: 'multiply', shadowBlur: 0 };
    case 'airbrush':
      return { color: settings.color, width: size * 1.45, opacity: opacity * 0.48, composite: 'source-over', shadowBlur: size * 0.95 };
    case 'eraser':
      return { color: '#000000', width: size * 1.5, opacity: 1, composite: 'destination-out', shadowBlur: 0 };
  }
}

export function smoothStrokePoint(previous: ArtPoint, next: ArtPoint, stabilization = 0): ArtPoint {
  const amount = Number.isFinite(stabilization) ? Math.min(1, Math.max(0, stabilization)) : 0;
  const response = 1 - amount * 0.72;
  const point: ArtPoint = {
    x: previous.x + (next.x - previous.x) * response,
    y: previous.y + (next.y - previous.y) * response
  };
  if (next.pressure !== undefined && Number.isFinite(next.pressure)) {
    point.pressure = Math.min(1, Math.max(0, next.pressure));
  }
  return point;
}

export function getPressureWidth(baseWidth: number, pressure: number): number {
  const safeWidth = Number.isFinite(baseWidth) ? Math.max(0, baseWidth) : 0;
  const safePressure = Number.isFinite(pressure) ? Math.min(1, Math.max(0, pressure)) : 0.5;
  return safeWidth * (0.25 + safePressure * 1.25);
}

export function restoreBrushSettings(value: unknown): BrushSettings {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return defaultBrushSettings();
  return normalizeBrushSettings(value as Partial<BrushSettings>);
}

export function normalizeBrushSettings(settings: Partial<BrushSettings>): BrushSettings {
  const fallback = defaultBrushSettings();
  const validTools: BrushTool[] = ['pencil', 'soft-brush', 'thick-brush', 'marker', 'airbrush', 'eraser'];
  return {
    tool: settings.tool && validTools.includes(settings.tool) ? settings.tool : fallback.tool,
    color: typeof settings.color === 'string' && /^#[0-9a-f]{6}$/i.test(settings.color) ? settings.color : fallback.color,
    size: typeof settings.size === 'number' && Number.isFinite(settings.size)
      ? Math.min(96, Math.max(1, settings.size))
      : fallback.size,
    opacity: typeof settings.opacity === 'number' && Number.isFinite(settings.opacity)
      ? Math.min(1, Math.max(0, settings.opacity))
      : fallback.opacity,
    stabilization: typeof settings.stabilization === 'number' && Number.isFinite(settings.stabilization)
      ? Math.min(1, Math.max(0, settings.stabilization))
      : fallback.stabilization
  };
}
