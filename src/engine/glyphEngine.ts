import {
  CellSpacing,
  ColorMode,
  GridSnapshot,
  RenderConfig,
  RenderStats,
} from "../types";
import { CHARSET_PRESETS } from "./charsets";

interface GlyphEntry {
  char: string;
  alpha: Uint8Array; // cw * ch
  density: number; // 0..1 raw ink coverage
  densityNorm: number; // 0..1 normalized across ramp
  shapeVec: Float32Array; // 9 sub-zones normalized 0..1
}

export interface GlyphAtlas {
  fontSize: number;
  spacing: CellSpacing;
  charsetKey: string;
  cw: number;
  ch: number;
  ramp: GlyphEntry[];
  edges: [GlyphEntry, GlyphEntry, GlyphEntry, GlyphEntry]; // -, /, |, \
  allGlyphs: GlyphEntry[];
}

export const DEFAULT_CONFIG: RenderConfig = {
  fontSize: 22,
  charsetId: "digits-symbols",
  customChars: ".:-=+*~^<>1723546908%#$@",
  useEdgeSlashes: true,
  edgeThreshold: 0.2,
  edgeBoost: 0.55,
  shapeMatch: 0.84,
  detailMix: 0.45,
  threshold: 0.16,
  contrast: 1.28,
  gamma: 1.05,
  invert: "auto",
  isolateBg: "auto",
  colorMode: "source",
  customColor: "#a855f7",
  quantize4Bit: false,
  bgColor: "#000000",
  glow: 0.72,
  underlay: 0.0,
  fitMode: "contain",
  spacing: "balanced",
  resolutionWidth: 1280,
  resolutionHeight: 720,
};

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.padEnd(6, "0").slice(0, 6);
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [168, 85, 247];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function measureCellMetrics(fontSize: number, spacing: CellSpacing): { cw: number; ch: number } {
  const scale = spacing === "compact" ? [0.6, 1.0] : spacing === "wide" ? [0.74, 1.24] : [0.66, 1.12];
  return {
    cw: Math.max(6, Math.round(fontSize * scale[0])),
    ch: Math.max(8, Math.round(fontSize * scale[1])),
  };
}

function rasterizeGlyph(
  ctx: CanvasRenderingContext2D,
  char: string,
  cw: number,
  ch: number,
  fontSize: number
): GlyphEntry {
  ctx.clearRect(0, 0, cw, ch);
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 ${fontSize}px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(char, cw * 0.5, ch * 0.54);

  const img = ctx.getImageData(0, 0, cw, ch).data;
  const alpha = new Uint8Array(cw * ch);
  const zones = new Float32Array(9);
  const zoneCounts = new Float32Array(9);
  let totalAlpha = 0;

  for (let y = 0; y < ch; y++) {
    const zy = Math.min(2, Math.floor((y * 3) / ch));
    for (let x = 0; x < cw; x++) {
      const a = img[(y * cw + x) * 4 + 3];
      alpha[y * cw + x] = a;
      totalAlpha += a;
      const zx = Math.min(2, Math.floor((x * 3) / cw));
      const zi = zy * 3 + zx;
      zones[zi] += a / 255;
      zoneCounts[zi] += 1;
    }
  }

  let maxZone = 1e-4;
  for (let i = 0; i < 9; i++) {
    zones[i] = zoneCounts[i] > 0 ? zones[i] / zoneCounts[i] : 0;
    if (zones[i] > maxZone) maxZone = zones[i];
  }
  for (let i = 0; i < 9; i++) {
    zones[i] = zones[i] / maxZone;
  }

  const density = totalAlpha / (255 * cw * ch);
  return {
    char,
    alpha,
    density,
    densityNorm: density,
    shapeVec: zones,
  };
}

export function buildGlyphAtlas(config: RenderConfig): GlyphAtlas {
  const preset = CHARSET_PRESETS.find((p) => p.id === config.charsetId) ?? CHARSET_PRESETS[0];
  const rawChars =
    config.charsetId === "custom"
      ? config.customChars.trim() || preset.chars
      : preset.chars;

  const rampChars = Array.from(new Set(rawChars.replace(/\s+/g, "").split("")));
  if (rampChars.length === 0) rampChars.push(".", "1", "7", "8");

  const edgeStr = preset.edgeChars.length >= 4 ? preset.edgeChars : "-/|\\";
  const edgeChars: [string, string, string, string] = [
    edgeStr[0],
    edgeStr[1],
    edgeStr[2],
    edgeStr[3],
  ];

  const { cw, ch } = measureCellMetrics(config.fontSize, config.spacing);
  const tile = document.createElement("canvas");
  tile.width = cw;
  tile.height = ch;
  const ctx = tile.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    throw new Error("Unable to initialize 2D glyph atlas context");
  }

  const rampEntries = rampChars.map((chStr) =>
    rasterizeGlyph(ctx, chStr, cw, ch, config.fontSize)
  );

  // Sort preset ramps strictly by measured optical ink coverage so shading is monotonic
  if (config.charsetId !== "custom") {
    rampEntries.sort((a, b) => a.density - b.density);
  }

  const minD = rampEntries[0].density;
  const maxD = Math.max(minD + 1e-4, rampEntries[rampEntries.length - 1].density);
  for (let i = 0; i < rampEntries.length; i++) {
    rampEntries[i].densityNorm =
      rampEntries.length > 1
        ? lerp(
            i / (rampEntries.length - 1),
            (rampEntries[i].density - minD) / (maxD - minD),
            0.55
          )
        : 0.5;
  }

  const edgeEntries = edgeChars.map((chStr) => {
    const existing = rampEntries.find((e) => e.char === chStr);
    return existing ?? rasterizeGlyph(ctx, chStr, cw, ch, config.fontSize);
  }) as [GlyphEntry, GlyphEntry, GlyphEntry, GlyphEntry];

  const allGlyphs = [...rampEntries];
  for (const e of edgeEntries) {
    if (!allGlyphs.includes(e)) allGlyphs.push(e);
  }

  return {
    fontSize: config.fontSize,
    spacing: config.spacing,
    charsetKey: `${config.charsetId}:${rawChars}`,
    cw,
    ch,
    ramp: rampEntries,
    edges: edgeEntries,
    allGlyphs,
  };
}

function mapPaletteColor(
  r: number,
  g: number,
  b: number,
  light: number,
  mode: ColorMode,
  customRgb: [number, number, number]
): [number, number, number] {
  if (mode === "source") {
    return [r, g, b];
  }
  if (mode === "decompflow") {
    // Burnt ember -> #f97316 orange -> #fde047 warm highlight -> crisp white
    if (light < 0.35) {
      const t = light / 0.35;
      return [Math.round(lerp(90, 249, t)), Math.round(lerp(30, 115, t)), Math.round(lerp(12, 22, t))];
    }
    if (light < 0.78) {
      const t = (light - 0.35) / 0.43;
      return [Math.round(lerp(249, 253, t)), Math.round(lerp(115, 200, t)), Math.round(lerp(22, 68, t))];
    }
    const t = (light - 0.78) / 0.22;
    return [Math.round(lerp(253, 255, t)), Math.round(lerp(200, 247, t)), Math.round(lerp(68, 237, t))];
  }
  if (mode === "cyan") {
    if (light < 0.5) {
      const t = light / 0.5;
      return [Math.round(lerp(12, 56, t)), Math.round(lerp(74, 189, t)), Math.round(lerp(110, 248, t))];
    }
    const t = (light - 0.5) / 0.5;
    return [Math.round(lerp(56, 224, t)), Math.round(lerp(189, 242, t)), Math.round(lerp(248, 254, t))];
  }
  if (mode === "matrix") {
    if (light < 0.55) {
      const t = light / 0.55;
      return [Math.round(lerp(18, 34, t)), Math.round(lerp(83, 197, t)), Math.round(lerp(45, 94, t))];
    }
    const t = (light - 0.55) / 0.45;
    return [Math.round(lerp(34, 220, t)), Math.round(lerp(197, 252, t)), Math.round(lerp(94, 231, t))];
  }
  if (mode === "monochrome") {
    const v = Math.round(lerp(95, 248, light));
    return [v, v, Math.min(255, v + 4)];
  }

  // Custom tint ramped cleanly from dark hue up to bright highlight
  const gain = 0.35 + light * 0.95;
  const whiteLift = light > 0.8 ? ((light - 0.8) / 0.2) * 0.45 : 0;
  return [
    Math.min(255, Math.round(lerp(customRgb[0] * gain, 255, whiteLift))),
    Math.min(255, Math.round(lerp(customRgb[1] * gain, 255, whiteLift))),
    Math.min(255, Math.round(lerp(customRgb[2] * gain, 255, whiteLift))),
  ];
}

export class GlyphRenderer {
  private sampleCanvas: HTMLCanvasElement;
  private sampleCtx: CanvasRenderingContext2D;
  private glyphCanvas: HTMLCanvasElement;
  private glyphCtx: CanvasRenderingContext2D;
  private detailCanvas: HTMLCanvasElement;
  private detailCtx: CanvasRenderingContext2D;
  private bloomPyramid: HTMLCanvasElement[] = [];

  private glyphImageData: ImageData | null = null;
  private atlas: GlyphAtlas | null = null;
  private lockedAutoInvert: boolean | null = null;
  private lastSourceKey = "";

  // Scratch typed buffers reused across frames to eliminate GC pressure
  private subL = new Float32Array(0);
  private cellL = new Float32Array(0);
  private cellCodes = new Uint16Array(0);
  private cellColors = new Uint8ClampedArray(0);
  private localShape = new Float32Array(9);

  constructor() {
    this.sampleCanvas = document.createElement("canvas");
    this.glyphCanvas = document.createElement("canvas");
    this.detailCanvas = document.createElement("canvas");

    const sCtx = this.sampleCanvas.getContext("2d", { willReadFrequently: true });
    const gCtx = this.glyphCanvas.getContext("2d");
    const dCtx = this.detailCanvas.getContext("2d");
    if (!sCtx || !gCtx || !dCtx) {
      throw new Error("Could not create offscreen rendering contexts");
    }
    this.sampleCtx = sCtx;
    this.glyphCtx = gCtx;
    this.detailCtx = dCtx;

    for (let i = 0; i < 5; i++) {
      this.bloomPyramid.push(document.createElement("canvas"));
    }
  }

  public resetAutoInvert(sourceKey: string): void {
    if (sourceKey !== this.lastSourceKey) {
      this.lockedAutoInvert = null;
      this.lastSourceKey = sourceKey;
    }
  }

  private ensureAtlas(config: RenderConfig): GlyphAtlas {
    const charsetKey = `${config.charsetId}:${
      config.charsetId === "custom" ? config.customChars : ""
    }`;
    if (
      !this.atlas ||
      this.atlas.fontSize !== config.fontSize ||
      this.atlas.spacing !== config.spacing ||
      this.atlas.charsetKey !== charsetKey
    ) {
      this.atlas = buildGlyphAtlas(config);
    }
    return this.atlas;
  }

  private computeMediaRect(
    srcW: number,
    srcH: number,
    dstW: number,
    dstH: number,
    fitMode: "contain" | "cover"
  ): { dx: number; dy: number; dw: number; dh: number } {
    if (srcW <= 0 || srcH <= 0) return { dx: 0, dy: 0, dw: dstW, dh: dstH };
    const srcRatio = srcW / srcH;
    const dstRatio = dstW / dstH;
    const useWidth = fitMode === "contain" ? srcRatio > dstRatio : srcRatio < dstRatio;
    const dw = useWidth ? dstW : dstH * srcRatio;
    const dh = useWidth ? dstW / srcRatio : dstH;
    return {
      dx: (dstW - dw) * 0.5,
      dy: (dstH - dh) * 0.5,
      dw,
      dh,
    };
  }

  public render(
    source: CanvasImageSource,
    srcWidth: number,
    srcHeight: number,
    displayCanvas: HTMLCanvasElement,
    config: RenderConfig,
    sourceKey: string,
    captureSnapshot = false
  ): { stats: RenderStats; snapshot: GridSnapshot | null } {
    const t0 = performance.now();
    this.resetAutoInvert(sourceKey);

    const atlas = this.ensureAtlas(config);
    const targetW = config.resolutionWidth;
    const targetH = config.resolutionHeight;
    if (displayCanvas.width !== targetW || displayCanvas.height !== targetH) {
      displayCanvas.width = targetW;
      displayCanvas.height = targetH;
    }

    const cols = Math.max(8, Math.floor(targetW / atlas.cw));
    const rows = Math.max(6, Math.floor(targetH / atlas.ch));
    const gridW = cols * atlas.cw;
    const gridH = rows * atlas.ch;
    const offsetX = Math.floor((targetW - gridW) * 0.5);
    const offsetY = Math.floor((targetH - gridH) * 0.5);

    const subW = cols * 3;
    const subH = rows * 3;
    if (this.sampleCanvas.width !== subW || this.sampleCanvas.height !== subH) {
      this.sampleCanvas.width = subW;
      this.sampleCanvas.height = subH;
    }

    const sampleRect = this.computeMediaRect(srcWidth, srcHeight, subW, subH, config.fitMode);
    this.sampleCtx.fillStyle = "#000000";
    this.sampleCtx.fillRect(0, 0, subW, subH);
    this.sampleCtx.drawImage(
      source,
      sampleRect.dx,
      sampleRect.dy,
      sampleRect.dw,
      sampleRect.dh
    );
    const sampleData = this.sampleCtx.getImageData(0, 0, subW, subH).data;

    // Resize typed buffers if grid dimensions changed
    const totalSub = subW * subH;
    const totalCells = rows * cols;
    if (this.subL.length !== totalSub) {
      this.subL = new Float32Array(totalSub);
    }
    if (this.cellL.length !== totalCells) {
      this.cellL = new Float32Array(totalCells);
      this.cellCodes = new Uint16Array(totalCells);
      this.cellColors = new Uint8ClampedArray(totalCells * 3);
    }

    // Shrink 1px inside fractional draw bounds so antialiased black letterbox edges are ignored
    const minSubX = Math.max(0, Math.ceil(sampleRect.dx));
    const maxSubX = Math.min(subW - 1, Math.floor(sampleRect.dx + sampleRect.dw) - 1);
    const minSubY = Math.max(0, Math.ceil(sampleRect.dy));
    const maxSubY = Math.min(subH - 1, Math.floor(sampleRect.dy + sampleRect.dh) - 1);

    // Resolve auto-invert & uniform background isolation from inset media perimeter
    let sumLum = 0;
    let lumSamples = 0;
    let bR = 0;
    let bG = 0;
    let bB = 0;
    let bCount = 0;
    const borderVals: number[] = [];
    const padX = Math.min(4, Math.floor((maxSubX - minSubX) * 0.1));
    const padY = Math.min(4, Math.floor((maxSubY - minSubY) * 0.1));

    for (let y = minSubY; y <= maxSubY; y++) {
      const onBorderY = y <= minSubY + padY || y >= maxSubY - padY;
      for (let x = minSubX; x <= maxSubX; x++) {
        const idx = (y * subW + x) * 4;
        const r = sampleData[idx];
        const g = sampleData[idx + 1];
        const b = sampleData[idx + 2];
        const l = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        this.subL[y * subW + x] = l;
        sumLum += l;
        lumSamples++;

        if (onBorderY || x <= minSubX + padX || x >= maxSubX - padX) {
          bR += r;
          bG += g;
          bB += b;
          bCount++;
          borderVals.push(l);
        }
      }
    }

    let bgR = 0;
    let bgG = 0;
    let bgB = 0;
    let isolateActive = false;
    if (bCount > 0 && config.isolateBg !== "off") {
      bgR = bR / bCount;
      bgG = bG / bCount;
      bgB = bB / bCount;
      const bgLum = (0.299 * bgR + 0.587 * bgG + 0.114 * bgB) / 255;
      let varSum = 0;
      for (let i = 0; i < borderVals.length; i++) {
        const d = borderVals[i] - bgLum;
        varSum += d * d;
      }
      const borderStd = Math.sqrt(varSum / borderVals.length);
      if (config.isolateBg === "on") {
        isolateActive = true;
      } else {
        // Auto-isolate when perimeter is a uniform colored/bright studio backdrop
        isolateActive = borderStd < 0.085 && bgLum > 0.14;
      }
    }

    let useInvert = false;
    if (config.invert === "on") {
      useInvert = true;
    } else if (config.invert === "auto") {
      if (this.lockedAutoInvert === null && lumSamples > 0) {
        const avgLum = sumLum / lumSamples;
        // Skip auto-invert if uniform colored backdrop is already being isolated
        this.lockedAutoInvert = !isolateActive && avgLum > 0.54;
      }
      useInvert = !isolateActive && (this.lockedAutoInvert ?? false);
    }

    // Condition sub-pixel luminance with invert, background isolation, contrast, and gamma
    const invGamma = 1 / Math.max(0.2, config.gamma);
    for (let y = 0; y < subH; y++) {
      const inY = y >= minSubY && y <= maxSubY;
      for (let x = 0; x < subW; x++) {
        const i = y * subW + x;
        if (!inY || x < minSubX || x > maxSubX) {
          this.subL[i] = 0;
          continue;
        }
        let l = this.subL[i];
        if (useInvert) l = 1 - l;

        if (isolateActive) {
          const pi = i * 4;
          const dr = (sampleData[pi] - bgR) / 255;
          const dg = (sampleData[pi + 1] - bgG) / 255;
          const db = (sampleData[pi + 2] - bgB) / 255;
          const colorDist = Math.sqrt((dr * dr + dg * dg + db * db) / 3);
          if (colorDist < 0.2) {
            this.subL[i] = 0;
            continue;
          }
          const maskGain = clamp01((colorDist - 0.2) / 0.18);
          l = clamp01(Math.max(l, colorDist) * maskGain);
        }

        l = clamp01((l - 0.02) * config.contrast);
        if (invGamma !== 1) l = Math.pow(l, invGamma);
        this.subL[i] = l;
      }
    }

    // Pass 1: compute per-cell luminance for smooth neighbor central differences
    for (let r = 0; r < rows; r++) {
      const sy0 = r * 3;
      for (let c = 0; c < cols; c++) {
        const sx0 = c * 3;
        let sum = 0;
        let maxV = 0;
        for (let dy = 0; dy < 3; dy++) {
          const rowOff = (sy0 + dy) * subW + sx0;
          for (let dx = 0; dx < 3; dx++) {
            const v = this.subL[rowOff + dx];
            sum += v;
            if (v > maxV) maxV = v;
          }
        }
        const mean = sum / 9;
        this.cellL[r * cols + c] = lerp(mean, maxV, 0.34 * config.shapeMatch);
      }
    }

    // Prepare glyph ImageData buffer
    if (
      !this.glyphImageData ||
      this.glyphCanvas.width !== gridW ||
      this.glyphCanvas.height !== gridH
    ) {
      this.glyphCanvas.width = gridW;
      this.glyphCanvas.height = gridH;
      this.detailCanvas.width = gridW;
      this.detailCanvas.height = gridH;
      this.glyphImageData = this.glyphCtx.createImageData(gridW, gridH);
    }

    const outBytes = this.glyphImageData.data;
    outBytes.fill(0);

    const customRgb = parseHexRgb(config.customColor);
    const ramp = atlas.ramp;
    const rampLen = ramp.length;
    const edgeSqThresh = config.edgeThreshold * config.edgeThreshold;
    const edgeStartCode = rampLen;
    const emptyCode = 65535;
    const counts = new Uint32Array(atlas.allGlyphs.length);
    let activeCells = 0;

    // Cell-level bounds so letterbox borders never trigger artificial edge slashes
    const minCellX = Math.floor(minSubX / 3);
    const maxCellX = Math.floor(maxSubX / 3);
    const minCellY = Math.floor(minSubY / 3);
    const maxCellY = Math.floor(maxSubY / 3);
    const bayer2x2 = [
      [-0.028, 0.022],
      [0.016, -0.022],
    ];

    // Pass 2: select large digit/symbol + colorize + blit glyph alpha
    for (let r = 0; r < rows; r++) {
      const sy0 = r * 3;
      const interiorY = r > minCellY && r < maxCellY;
      for (let c = 0; c < cols; c++) {
        const cellIdx = r * cols + c;
        const effectiveLight = this.cellL[cellIdx];

        if (effectiveLight <= config.threshold) {
          this.cellCodes[cellIdx] = emptyCode;
          continue;
        }

        const sx0 = c * 3;
        // Sample 3x3 sub-cells and luminance-weighted RGB so edges stay vivid
        let maxSub = 1e-4;
        let minSub = 1;
        let wr = 0;
        let wg = 0;
        let wb = 0;
        let wSum = 0;

        for (let dy = 0; dy < 3; dy++) {
          const rowIdx = (sy0 + dy) * subW + sx0;
          for (let dx = 0; dx < 3; dx++) {
            const si = rowIdx + dx;
            const lv = this.subL[si];
            this.localShape[dy * 3 + dx] = lv;
            if (lv > maxSub) maxSub = lv;
            if (lv < minSub) minSub = lv;

            const pi = si * 4;
            let pr = sampleData[pi];
            let pg = sampleData[pi + 1];
            let pb = sampleData[pi + 2];
            if (useInvert) {
              pr = 255 - pr;
              pg = 255 - pg;
              pb = 255 - pb;
            }
            const weight = 0.06 + lv * lv;
            wr += pr * weight;
            wg += pg * weight;
            wb += pb * weight;
            wSum += weight;
          }
        }

        const subGx =
          (this.localShape[2] +
            this.localShape[5] +
            this.localShape[8] -
            (this.localShape[0] + this.localShape[3] + this.localShape[6])) /
          3;
        const subGy =
          (this.localShape[6] +
            this.localShape[7] +
            this.localShape[8] -
            (this.localShape[0] + this.localShape[1] + this.localShape[2])) /
          3;

        const cellGx =
          c > minCellX && c < maxCellX
            ? (this.cellL[cellIdx + 1] - this.cellL[cellIdx - 1]) * 0.5
            : 0;
        const cellGy =
          r > minCellY && r < maxCellY
            ? (this.cellL[cellIdx + cols] - this.cellL[cellIdx - cols]) * 0.5
            : 0;

        const gx = lerp(cellGx, subGx, 0.45 + 0.35 * config.shapeMatch);
        const gy = lerp(cellGy, subGy, 0.45 + 0.35 * config.shapeMatch);
        const gradSq = gx * gx + gy * gy;

        let chosenGlyph: GlyphEntry;
        let chosenCode: number;
        const insideMediaInterior = interiorY && c > minCellX && c < maxCellX;
        const isEdge =
          config.useEdgeSlashes &&
          insideMediaInterior &&
          gradSq > edgeSqThresh &&
          effectiveLight > 0.06;

        if (isEdge) {
          const ax = Math.abs(gx);
          const ay = Math.abs(gy);
          let edgeSlot = 3; // "\"
          if (ax * 0.41421 > ay) {
            edgeSlot = 2; // "|"
          } else if (ax < ay * 0.41421) {
            edgeSlot = 0; // "-"
          } else if (gx * gy > 0) {
            edgeSlot = 1; // "/"
          }
          chosenGlyph = atlas.edges[edgeSlot];
          const inRamp = ramp.indexOf(chosenGlyph);
          chosenCode = inRamp >= 0 ? inRamp : edgeStartCode + edgeSlot;
        } else {
          // Normalize luminance + subtle Bayer micro-dither to prevent flat character blocks
          const rawRangeLum = clamp01(
            (effectiveLight - config.threshold) / Math.max(0.1, 1 - config.threshold)
          );
          const rangeLum = clamp01(rawRangeLum + bayer2x2[r & 1][c & 1]);
          const idealIdx = Math.min(
            rampLen - 1,
            Math.max(0, Math.round(rangeLum * (rampLen - 1)))
          );

          const localContrast = maxSub - minSub;
          if (config.shapeMatch <= 0.02 || localContrast < 0.14) {
            chosenCode = idealIdx;
            chosenGlyph = ramp[idealIdx];
          } else {
            for (let k = 0; k < 9; k++) {
              this.localShape[k] /= maxSub;
            }
            const window = Math.max(2, Math.round(rampLen * 0.28 * config.shapeMatch));
            const lo = Math.max(0, idealIdx - window);
            const hi = Math.min(rampLen - 1, idealIdx + window);
            const shapeW = 0.62 * config.shapeMatch * clamp01(localContrast * 2.2);
            const lumW = 1 - shapeW;

            let bestScore = Infinity;
            chosenCode = idealIdx;
            for (let idx = lo; idx <= hi; idx++) {
              const cand = ramp[idx];
              const lumDiff = Math.abs(cand.densityNorm - rangeLum);
              let sq = 0;
              const sv = cand.shapeVec;
              for (let k = 0; k < 9; k++) {
                const d = sv[k] - this.localShape[k];
                sq += d * d;
              }
              const shapeDiff = Math.sqrt(sq / 9);
              const score = lumW * lumDiff + shapeW * shapeDiff;
              if (score < bestScore) {
                bestScore = score;
                chosenCode = idx;
              }
            }
            chosenGlyph = ramp[chosenCode];
          }
        }

        this.cellCodes[cellIdx] = chosenCode;
        if (chosenCode < counts.length) counts[chosenCode]++;
        activeCells++;

        // Compute cell RGB color
        let cr = Math.min(255, Math.round((wr / wSum) * 1.08));
        let cg = Math.min(255, Math.round((wg / wSum) * 1.08));
        let cb = Math.min(255, Math.round((wb / wSum) * 1.08));

        [cr, cg, cb] = mapPaletteColor(
          cr,
          cg,
          cb,
          effectiveLight,
          config.colorMode,
          customRgb
        );

        if (isEdge && config.edgeBoost > 0) {
          const boost = 1 + config.edgeBoost * 0.48;
          cr = Math.min(255, Math.round(cr * boost));
          cg = Math.min(255, Math.round(cg * boost));
          cb = Math.min(255, Math.round(cb * boost));
        }

        if (config.quantize4Bit) {
          cr = Math.round(cr / 17) * 17;
          cg = Math.round(cg / 17) * 17;
          cb = Math.round(cb / 17) * 17;
        }

        this.cellColors[cellIdx * 3] = cr;
        this.cellColors[cellIdx * 3 + 1] = cg;
        this.cellColors[cellIdx * 3 + 2] = cb;

        // Blit pre-baked glyph alpha into grid ImageData
        const alphaBuf = chosenGlyph.alpha;
        const baseX = c * atlas.cw;
        const baseY = r * atlas.ch;
        for (let py = 0; py < atlas.ch; py++) {
          const dstRow = (baseY + py) * gridW + baseX;
          const srcRow = py * atlas.cw;
          for (let px = 0; px < atlas.cw; px++) {
            const a = alphaBuf[srcRow + px];
            if (a > 4) {
              const p = (dstRow + px) * 4;
              outBytes[p] = cr;
              outBytes[p + 1] = cg;
              outBytes[p + 2] = cb;
              outBytes[p + 3] = a;
            }
          }
        }
      }
    }

    this.glyphCtx.putImageData(this.glyphImageData, 0, 0);

    // Optional sub-glyph picture color/detail composite onto glyph strokes ONLY
    this.detailCtx.globalCompositeOperation = "copy";
    this.detailCtx.globalAlpha = 1;
    this.detailCtx.filter = "none";
    this.detailCtx.drawImage(this.glyphCanvas, 0, 0);

    if (config.detailMix > 0.01) {
      const detailRect = this.computeMediaRect(
        srcWidth,
        srcHeight,
        gridW,
        gridH,
        config.fitMode
      );
      this.detailCtx.globalCompositeOperation = "source-atop";
      this.detailCtx.filter = "none";
      if (config.colorMode === "source") {
        this.detailCtx.globalAlpha = config.detailMix;
      } else {
        this.detailCtx.globalAlpha = config.detailMix * 0.38;
      }
      this.detailCtx.drawImage(
        source,
        detailRect.dx,
        detailRect.dy,
        detailRect.dw,
        detailRect.dh
      );
      this.detailCtx.globalAlpha = 1;
      this.detailCtx.globalCompositeOperation = "source-over";
    }

    // Final stage composition
    const dCtx = displayCanvas.getContext("2d");
    if (!dCtx) {
      throw new Error("Display canvas 2D context unavailable");
    }

    dCtx.globalCompositeOperation = "source-over";
    dCtx.globalAlpha = 1;
    dCtx.fillStyle = config.bgColor;
    dCtx.fillRect(0, 0, targetW, targetH);

    if (config.underlay > 0.005) {
      const mediaRect = this.computeMediaRect(
        srcWidth,
        srcHeight,
        targetW,
        targetH,
        config.fitMode
      );
      dCtx.save();
      dCtx.globalAlpha = config.underlay;
      dCtx.drawImage(source, mediaRect.dx, mediaRect.dy, mediaRect.dw, mediaRect.dh);
      dCtx.restore();
    }

    dCtx.drawImage(this.detailCanvas, offsetX, offsetY);

    // 5-step area-filtered half-size pyramid bloom (prevents text row moiré striping)
    if (config.glow > 0.01) {
      let prev: HTMLCanvasElement = this.detailCanvas;
      let pw = gridW;
      let ph = gridH;
      const levels: HTMLCanvasElement[] = [];

      for (let i = 0; i < this.bloomPyramid.length; i++) {
        const nw = Math.max(2, Math.floor(pw / 2));
        const nh = Math.max(2, Math.floor(ph / 2));
        const levelCanvas = this.bloomPyramid[i];
        if (levelCanvas.width !== nw || levelCanvas.height !== nh) {
          levelCanvas.width = nw;
          levelCanvas.height = nh;
        }
        const lCtx = levelCanvas.getContext("2d");
        if (lCtx) {
          lCtx.clearRect(0, 0, nw, nh);
          lCtx.imageSmoothingEnabled = true;
          lCtx.imageSmoothingQuality = "high";
          lCtx.drawImage(prev, 0, 0, nw, nh);
        }
        levels.push(levelCanvas);
        prev = levelCanvas;
        pw = nw;
        ph = nh;
        if (nw <= 8 || nh <= 8) break;
      }

      dCtx.save();
      dCtx.globalCompositeOperation = "lighter";
      dCtx.imageSmoothingEnabled = true;
      dCtx.imageSmoothingQuality = "high";

      // Mid-tight glow + wide atmospheric halo from pyramid levels
      const midLevel = levels[Math.min(2, levels.length - 1)];
      const farLevel = levels[levels.length - 1];
      if (midLevel) {
        dCtx.globalAlpha = Math.min(1, config.glow * 0.42);
        dCtx.drawImage(midLevel, offsetX, offsetY, gridW, gridH);
      }
      if (farLevel && farLevel !== midLevel) {
        dCtx.globalAlpha = Math.min(1, config.glow * 0.68);
        dCtx.drawImage(farLevel, offsetX, offsetY, gridW, gridH);
      }
      dCtx.restore();
    }

    const frameTimeMs = performance.now() - t0;

    // Collect dominant glyphs telemetry
    const topGlyphs = atlas.allGlyphs
      .map((entry, idx) => ({ char: entry.char, count: counts[idx] }))
      .filter((item) => item.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 7);

    let snapshot: GridSnapshot | null = null;
    if (captureSnapshot) {
      const lines: string[] = [];
      for (let r = 0; r < rows; r++) {
        let line = "";
        for (let c = 0; c < cols; c++) {
          const code = this.cellCodes[r * cols + c];
          line += code === emptyCode ? " " : (atlas.allGlyphs[code]?.char ?? " ");
        }
        lines.push(line);
      }
      snapshot = {
        cols,
        rows,
        lines,
        chars: new Uint16Array(this.cellCodes),
        colors: new Uint8ClampedArray(this.cellColors),
        bgColor: config.bgColor,
        cellWidth: atlas.cw,
        cellHeight: atlas.ch,
        fontSize: config.fontSize,
        canvasWidth: targetW,
        canvasHeight: targetH,
      };
    }

    return {
      stats: {
        cols,
        rows,
        cellWidth: atlas.cw,
        cellHeight: atlas.ch,
        fps: frameTimeMs > 0 ? Math.min(240, 1000 / frameTimeMs) : 60,
        frameTimeMs,
        activeCells,
        resolvedInvert: useInvert,
        topGlyphs,
      },
      snapshot,
    };
  }

  public getCharForCode(code: number): string {
    if (!this.atlas || code === 65535) return " ";
    return this.atlas.allGlyphs[code]?.char ?? " ";
  }
}

export function buildSvgFromSnapshot(
  snapshot: GridSnapshot,
  renderer: GlyphRenderer
): string {
  const { cols, rows, chars, colors, bgColor, cellWidth, cellHeight, fontSize, canvasWidth, canvasHeight } =
    snapshot;
  const offsetX = (canvasWidth - cols * cellWidth) * 0.5;
  const offsetY = (canvasHeight - rows * cellHeight) * 0.5;

  const escXml = (s: string) =>
    s
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const nodes: string[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const code = chars[idx];
      if (code === 65535) continue;
      const ch = renderer.getCharForCode(code);
      if (ch === " ") continue;
      const ci = idx * 3;
      const fill = `rgb(${colors[ci]},${colors[ci + 1]},${colors[ci + 2]})`;
      const x = (offsetX + (c + 0.5) * cellWidth).toFixed(1);
      const y = (offsetY + (r + 0.54) * cellHeight).toFixed(1);
      nodes.push(`<text x="${x}" y="${y}" fill="${fill}">${escXml(ch)}</text>`);
    }
  }

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${canvasWidth} ${canvasHeight}" width="${canvasWidth}" height="${canvasHeight}">`,
    `  <rect width="100%" height="100%" fill="${escXml(bgColor)}" />`,
    `  <g font-family="JetBrains Mono, Consolas, monospace" font-weight="700" font-size="${fontSize}" text-anchor="middle" dominant-baseline="central">`,
    `    ${nodes.join("\n    ")}`,
    `  </g>`,
    `</svg>`,
  ].join("\n");
}
