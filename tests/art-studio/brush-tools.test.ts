import { describe, expect, it } from 'vitest';
import {
  createBrushStyle,
  defaultBrushSettings,
  getPressureWidth,
  normalizeBrushSettings,
  restoreBrushSettings,
  smoothStrokePoint
} from '../../src/games/art-studio/brush-tools';

describe('Art Studio brush tools', () => {
  it('starts with a usable pencil configuration', () => {
    expect(defaultBrushSettings()).toEqual({
      tool: 'pencil',
      color: '#303044',
      size: 5,
      opacity: 1,
      stabilization: 0.25
    });
  });

  it('restores saved brush settings safely and defaults corrupted values', () => {
    expect(restoreBrushSettings({
      tool: 'thick-brush',
      color: '#123456',
      size: 32,
      opacity: 0.6,
      stabilization: 0.8
    })).toEqual({
      tool: 'thick-brush',
      color: '#123456',
      size: 32,
      opacity: 0.6,
      stabilization: 0.8
    });
    expect(restoreBrushSettings(null)).toEqual(defaultBrushSettings());
    expect(restoreBrushSettings('not-an-object')).toEqual(defaultBrushSettings());
    expect(restoreBrushSettings({ tool: 'unknown', size: Infinity })).toEqual(defaultBrushSettings());
  });

  it('uses eraser compositing for the eraser tool', () => {
    const style = createBrushStyle({
      tool: 'eraser',
      color: '#ff0000',
      size: 10,
      opacity: 0.4
    });
    expect(style.composite).toBe('destination-out');
    expect(style.width).toBeGreaterThan(10);
    expect(style.opacity).toBe(1);
  });

  it('provides distinct marker and airbrush paint behavior', () => {
    const marker = createBrushStyle({
      tool: 'marker', color: '#ff6600', size: 20, opacity: 1
    });
    expect(marker.composite).toBe('multiply');
    expect(marker.width).toBe(36);
    expect(marker.opacity).toBe(0.58);
    expect(marker.shadowBlur).toBe(0);

    const airbrush = createBrushStyle({
      tool: 'airbrush', color: '#55aadd', size: 20, opacity: 1
    });
    expect(airbrush.composite).toBe('source-over');
    expect(airbrush.width).toBe(29);
    expect(airbrush.opacity).toBe(0.48);
    expect(airbrush.shadowBlur).toBe(19);
  });

  it('normalizes invalid and out-of-range brush settings', () => {
    expect(normalizeBrushSettings({
      tool: 'unknown' as never,
      color: 'red',
      size: 1000,
      opacity: -4
    })).toEqual({
      tool: 'pencil',
      color: '#303044',
      size: 96,
      opacity: 0,
      stabilization: 0.25
    });
  });

  it('smooths jitter while retaining the stylus pressure value', () => {
    expect(smoothStrokePoint({ x: 10, y: 20 }, { x: 30, y: 40, pressure: 0.8 }, 0.5))
      .toEqual({ x: 22.8, y: 32.8, pressure: 0.8 });
    expect(smoothStrokePoint({ x: 0, y: 0 }, { x: 10, y: 10 }, -1))
      .toEqual({ x: 10, y: 10 });
    const highlyStabilized = smoothStrokePoint({ x: 0, y: 0 }, { x: 10, y: 10 }, 5);
    expect(highlyStabilized.x).toBeCloseTo(2.8);
    expect(highlyStabilized.y).toBeCloseTo(2.8);
  });

  it('maps stylus pressure to a safe variable brush width', () => {
    expect(getPressureWidth(10, 0)).toBe(2.5);
    expect(getPressureWidth(10, 0.5)).toBe(8.75);
    expect(getPressureWidth(10, 1)).toBe(15);
    expect(getPressureWidth(10, 4)).toBe(15);
  });

  it('keeps a valid color and clamps brush size and opacity', () => {
    expect(normalizeBrushSettings({
      tool: 'soft-brush',
      color: '#aabbcc',
      size: 0,
      opacity: 2
    })).toEqual({
      tool: 'soft-brush',
      color: '#aabbcc',
      size: 1,
      opacity: 1,
      stabilization: 0.25
    });
  });
});