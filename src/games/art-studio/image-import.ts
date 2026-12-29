export interface ImagePlacement {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function fitImageIntoCanvas(
  imageWidth: number,
  imageHeight: number,
  canvasWidth: number,
  canvasHeight: number
): ImagePlacement | null {
  if (
    ![imageWidth, imageHeight, canvasWidth, canvasHeight].every(value =>
      Number.isFinite(value) && value > 0
    )
  ) return null;

  const scale = Math.min(canvasWidth / imageWidth, canvasHeight / imageHeight, 1);
  const width = Math.max(1, imageWidth * scale);
  const height = Math.max(1, imageHeight * scale);
  return {
    x: (canvasWidth - width) / 2,
    y: (canvasHeight - height) / 2,
    width,
    height
  };
}

const IMAGE_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const IMAGE_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'webp']);

export function isSupportedImageFile(
  file: { name: string; type: string; size: number },
  maxBytes = 12 * 1024 * 1024
): boolean {
  if (!Number.isFinite(file.size) || file.size <= 0 || file.size > maxBytes) return false;
  if (IMAGE_MIME_TYPES.has(file.type.toLowerCase())) return true;
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  return file.type.trim() === '' && IMAGE_EXTENSIONS.has(extension);
}

export function isSafeImageDimensions(width: number, height: number, maxPixels = 16_000_000): boolean {
  return Number.isSafeInteger(width) && Number.isSafeInteger(height) &&
    width > 0 && height > 0 &&
    Number.isSafeInteger(maxPixels) && maxPixels > 0 &&
    width * height <= maxPixels;
}
