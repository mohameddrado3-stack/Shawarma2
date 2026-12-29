export type ArtTool =
  | 'pencil'
  | 'soft-brush'
  | 'thick-brush'
  | 'marker'
  | 'airbrush'
  | 'eraser'
  | 'fill'
  | 'eyedropper'
  | 'line'
  | 'rectangle'
  | 'ellipse'
  | 'gradient'
  | 'text';

export type BrushTool = Extract<ArtTool, 'pencil' | 'soft-brush' | 'thick-brush' | 'marker' | 'airbrush' | 'eraser'>;
export type ShapeTool = Extract<ArtTool, 'line' | 'rectangle' | 'ellipse' | 'gradient'>;

export interface ArtPoint {
  x: number;
  y: number;
  pressure?: number;
}

export interface BrushSettings {
  color: string;
  size: number;
  opacity: number;
  stabilization?: number | undefined;
  tool: BrushTool;
}

export type LayerBlendMode = 'source-over' | 'multiply' | 'screen' | 'overlay';

export interface LayerView {
  id: string;
  name: string;
  visible: boolean;
  opacity: number;
  blendMode: LayerBlendMode;
  active: boolean;
}

export interface SavedLayer {
  id: string;
  name: string;
  visible: boolean;
  opacity: number;
  blendMode?: LayerBlendMode | undefined;
  bitmap: Blob;
}

export interface SavedArtProject {
  schemaVersion: 1;
  id: string;
  name: string;
  width: number;
  height: number;
  activeLayerId: string;
  layers: SavedLayer[];
  thumbnail: Blob;
  createdAt: number;
  updatedAt: number;
}

export type CanvasPreset = 'square' | 'portrait' | 'landscape' | 'custom';

export const CANVAS_PRESETS: Record<Exclude<CanvasPreset, 'custom'>, { width: number; height: number }> = {
  square: { width: 1024, height: 1024 },
  portrait: { width: 960, height: 1280 },
  landscape: { width: 1280, height: 960 }
};

export const MAX_CANVAS_DIMENSION = 2048;
export const MIN_CANVAS_DIMENSION = 256;
export const MAX_LAYERS = 12;
export const MAX_LAYER_IMAGE_BYTES = 32 * 1024 * 1024;
export const MAX_PROJECT_IMAGE_BYTES = 96 * 1024 * 1024;
export const MAX_PROJECT_THUMBNAIL_BYTES = 2 * 1024 * 1024;

export const MAX_LAYER_PIXEL_BYTES = 64 * 1024 * 1024;

export const MAX_HISTORY_BYTES = 32 * 1024 * 1024;
export const MAX_ART_STUDIO_MEMORY_BYTES = 104 * 1024 * 1024;
