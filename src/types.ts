export type Language = "ru" | "en";

export type StudioView = "stage" | "compare" | "matrix";

export type MediaSourceKind = "demo" | "video" | "image" | "webcam";

export type DemoSceneId = "dancer" | "cybercore" | "eclipse" | "portrait";

export type ColorMode =
  | "source"
  | "decompflow"
  | "cyan"
  | "matrix"
  | "monochrome"
  | "custom";

export type InvertMode = "auto" | "off" | "on";

export type IsolateBgMode = "auto" | "off" | "on";

export type FitMode = "contain" | "cover";

export type CellSpacing = "compact" | "balanced" | "wide";

export interface CharsetPreset {
  id: string;
  labelRu: string;
  labelEn: string;
  chars: string;
  edgeChars: string; // ordered: horizontal, slash(/), vertical(|), backslash(\)
  descriptionRu: string;
  descriptionEn: string;
}

export interface RenderConfig {
  fontSize: number; // 10..48 px (default 22 for large legible digits/symbols)
  charsetId: string;
  customChars: string;
  useEdgeSlashes: boolean;
  edgeThreshold: number; // 0.05..0.50
  edgeBoost: number; // 0..1.5
  shapeMatch: number; // 0..1 (3x3 sub-cell structural matching)
  detailMix: number; // 0..1 (sub-glyph picture color/detail mix)
  threshold: number; // 0..0.85
  contrast: number; // 0.5..3.0
  gamma: number; // 0.5..2.0
  invert: InvertMode;
  isolateBg: IsolateBgMode;
  colorMode: ColorMode;
  customColor: string;
  quantize4Bit: boolean;
  bgColor: string;
  glow: number; // 0..1.6
  underlay: number; // 0..0.4
  fitMode: FitMode;
  spacing: CellSpacing;
  resolutionWidth: number;
  resolutionHeight: number;
}

export interface RenderStats {
  cols: number;
  rows: number;
  cellWidth: number;
  cellHeight: number;
  fps: number;
  frameTimeMs: number;
  activeCells: number;
  resolvedInvert: boolean;
  topGlyphs: Array<{ char: string; count: number }>;
}

export interface GridSnapshot {
  cols: number;
  rows: number;
  lines: string[];
  chars: Uint16Array;
  colors: Uint8ClampedArray; // r, g, b per cell
  bgColor: string;
  cellWidth: number;
  cellHeight: number;
  fontSize: number;
  canvasWidth: number;
  canvasHeight: number;
}

export interface ResolvedMediaItem {
  kind: "video" | "image";
  streamUrl: string;
  fallbackStreamUrl?: string;
  audioStreamUrl?: string;
  mimeType?: string;
  width?: number;
  height?: number;
}

export interface ResolveMediaResponse {
  platform: string;
  title: string;
  watermarkFree: boolean;
  items: ResolvedMediaItem[];
}
