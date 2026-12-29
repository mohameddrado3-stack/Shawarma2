import { describe, expect, it } from 'vitest';
import { fitImageIntoCanvas, isSafeImageDimensions, isSupportedImageFile } from '../../src/games/art-studio/image-import';

describe('Art Studio image import placement', () => {
  it('fits large images inside the canvas without changing aspect ratio', () => {
    const placement = fitImageIntoCanvas(4000, 2000, 1000, 1000);
    expect(placement).toEqual({ x: 0, y: 250, width: 1000, height: 500 });
  });

  it('centers smaller images without upscaling them', () => {
    expect(fitImageIntoCanvas(400, 200, 1000, 800)).toEqual({
      x: 300, y: 300, width: 400, height: 200
    });
  });

  it('rejects invalid dimensions', () => {
    expect(fitImageIntoCanvas(0, 200, 1000, 800)).toBeNull();
    expect(fitImageIntoCanvas(400, 200, Infinity, 800)).toBeNull();
  });
});


describe('Art Studio image import validation', () => {
  it('accepts supported image MIME types and extension-only browser files', () => {
    expect(isSupportedImageFile({ name: 'photo.png', type: 'image/png', size: 1024 })).toBe(true);
    expect(isSupportedImageFile({ name: 'photo.webp', type: '', size: 1024 })).toBe(true);
    expect(isSupportedImageFile({ name: 'photo.jpeg', type: '', size: 1024 })).toBe(true);
  });

  it('rejects unsupported, empty and oversized files', () => {
    expect(isSupportedImageFile({ name: 'document.svg', type: 'image/svg+xml', size: 1024 })).toBe(false);
    expect(isSupportedImageFile({ name: 'photo.png', type: '', size: 0 })).toBe(false);
    expect(isSupportedImageFile({ name: 'photo.png', type: 'image/png', size: 12 * 1024 * 1024 + 1 })).toBe(false);
  });

  it('limits decoded dimensions before placing the image on the canvas', () => {
    expect(isSafeImageDimensions(4000, 4000)).toBe(true);
    expect(isSafeImageDimensions(5000, 5000)).toBe(false);
    expect(isSafeImageDimensions(0, 50)).toBe(false);
    expect(isSafeImageDimensions(10.5, 10)).toBe(false);
  });
});
