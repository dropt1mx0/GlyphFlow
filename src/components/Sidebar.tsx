import React from "react";
import {
  Upload,
  Camera,
  CameraOff,
  Link2,
  ClipboardPaste,
  ArrowUp,
  Loader2,
  ShieldCheck,
  X,
  AlertTriangle,
  RotateCcw,
} from "lucide-react";
import {
  CellSpacing,
  ColorMode,
  DemoSceneId,
  FitMode,
  InvertMode,
  IsolateBgMode,
  Language,
  MediaSourceKind,
  RenderConfig,
  ResolvedMediaItem,
} from "../types";
import { BG_SWATCHES, CHARSET_PRESETS } from "../engine/charsets";
import { Dictionary } from "../i18n";

export interface StudioPreset {
  id: string;
  labelKey: keyof Dictionary["presets"];
  patch: Partial<RenderConfig>;
}

export const STUDIO_PRESETS: StudioPreset[] = [
  {
    id: "large-silhouette",
    labelKey: "largeSilhouette",
    patch: {
      fontSize: 26,
      charsetId: "digits-symbols",
      shapeMatch: 0.9,
      detailMix: 0.35,
      threshold: 0.16,
      contrast: 1.32,
      useEdgeSlashes: true,
      edgeThreshold: 0.19,
      edgeBoost: 0.72,
      glow: 0.85,
      colorMode: "source",
      underlay: 0,
    },
  },
  {
    id: "cinema-detail",
    labelKey: "cinemaDetail",
    patch: {
      fontSize: 18,
      charsetId: "digits-symbols",
      shapeMatch: 0.82,
      detailMix: 0.78,
      threshold: 0.12,
      contrast: 1.18,
      useEdgeSlashes: true,
      edgeThreshold: 0.21,
      edgeBoost: 0.45,
      glow: 0.65,
      colorMode: "source",
      underlay: 0,
    },
  },
  {
    id: "binary-matrix",
    labelKey: "binaryMatrix",
    patch: {
      fontSize: 22,
      charsetId: "binary-telemetry",
      shapeMatch: 0.88,
      detailMix: 0.25,
      threshold: 0.18,
      contrast: 1.35,
      useEdgeSlashes: true,
      edgeThreshold: 0.2,
      edgeBoost: 0.6,
      glow: 0.9,
      colorMode: "matrix",
      bgColor: "#000000",
    },
  },
  {
    id: "neon-outline",
    labelKey: "neonOutline",
    patch: {
      fontSize: 24,
      charsetId: "pure-digits",
      shapeMatch: 0.94,
      detailMix: 0.2,
      threshold: 0.24,
      contrast: 1.45,
      useEdgeSlashes: true,
      edgeThreshold: 0.14,
      edgeBoost: 1.1,
      glow: 1.05,
      colorMode: "monochrome",
      bgColor: "#000000",
    },
  },
];

interface SidebarProps {
  isOpen: boolean;
  language: Language;
  config: RenderConfig;
  activePresetId: string | null;
  sourceKind: MediaSourceKind;
  activeDemo: DemoSceneId;
  isWebcamActive: boolean;
  urlInput: string;
  onChangeUrlInput: (val: string) => void;
  onSubmitUrl: (urlOverride?: string) => void;
  isResolvingUrl: boolean;
  urlError: string | null;
  onClearUrlError: () => void;
  resolvedPlatform: string | null;
  watermarkFree: boolean;
  carouselItems: ResolvedMediaItem[];
  carouselIndex: number;
  onSelectCarouselItem: (index: number) => void;
  onApplyPreset: (preset: StudioPreset) => void;
  onUpdateConfig: (patch: Partial<RenderConfig>) => void;
  onResetConfig: () => void;
  onSelectDemo: (scene: DemoSceneId) => void;
  onOpenFilePicker: () => void;
  onToggleWebcam: () => void;
  dict: Dictionary;
}

const SectionHeading: React.FC<{ title: string }> = ({ title }) => (
  <div className="text-[11px] font-semibold text-[#8a8a93] uppercase tracking-wider mb-2.5">
    {title}
  </div>
);

interface SliderControlProps {
  label: string;
  valueLabel: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
}

const SliderControl: React.FC<SliderControlProps> = ({
  label,
  valueLabel,
  value,
  min,
  max,
  step,
  onChange,
}) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between text-xs">
      <span className="text-[#8a8a93]">{label}</span>
      <span className="font-mono text-[11px] text-[#e4e4e7]">
        {valueLabel}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="studio-slider"
    />
  </div>
);

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  language,
  config,
  activePresetId,
  sourceKind,
  activeDemo,
  isWebcamActive,
  urlInput,
  onChangeUrlInput,
  onSubmitUrl,
  isResolvingUrl,
  urlError,
  onClearUrlError,
  resolvedPlatform,
  watermarkFree,
  carouselItems,
  carouselIndex,
  onSelectCarouselItem,
  onApplyPreset,
  onUpdateConfig,
  onResetConfig,
  onSelectDemo,
  onOpenFilePicker,
  onToggleWebcam,
  dict,
}) => {
  if (!isOpen) return null;

  const demoList: Array<{ id: DemoSceneId; label: string }> = [
    { id: "dancer", label: dict.demos.dancer },
    { id: "cybercore", label: dict.demos.cybercore },
    { id: "eclipse", label: dict.demos.eclipse },
    { id: "portrait", label: dict.demos.portrait },
  ];

  const colorModes: Array<{ id: ColorMode; label: string }> = [
    { id: "source", label: dict.common.sourceColor },
    { id: "decompflow", label: dict.common.decompflowColor },
    { id: "cyan", label: dict.common.cyanColor },
    { id: "matrix", label: dict.common.matrixColor },
    { id: "monochrome", label: dict.common.monoColor },
    { id: "custom", label: dict.common.customColor },
  ];

  const handlePasteClick = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text && text.trim()) {
        const cleaned = text.trim();
        onChangeUrlInput(cleaned);
        if (/^https?:\/\//i.test(cleaned)) {
          onSubmitUrl(cleaned);
        }
      }
    } catch {
      // Clipboard read may require manual paste
    }
  };

  return (
    <aside className="w-[308px] bg-[#0d0d10] border-r border-white/[0.06] flex flex-col shrink-0 h-full overflow-hidden select-none">
      <div className="flex-1 overflow-y-auto divide-y divide-white/[0.06]">
        {/* Section 1: Media Ingestion + Social URL + Demos */}
        <section className="px-4 py-4 space-y-3">
          <SectionHeading title={dict.sidebar.sourceTitle} />

          {/* File + Webcam Buttons */}
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={onOpenFilePicker}
              className="col-span-2 px-2.5 py-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.08] text-xs font-medium text-[#f4f4f5] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-[#8a8a93] shrink-0" />
              <span className="truncate">{dict.nav.loadMedia}</span>
            </button>

            <button
              type="button"
              onClick={onToggleWebcam}
              className={`px-2.5 py-2 rounded-lg text-xs font-medium border flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                isWebcamActive
                  ? "bg-white text-black border-white"
                  : "bg-white/[0.03] hover:bg-white/[0.07] border-white/[0.08] text-[#8a8a93] hover:text-white"
              }`}
            >
              {isWebcamActive ? (
                <CameraOff className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Camera className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="truncate">
                {isWebcamActive ? dict.nav.stopWebcam : dict.nav.webcam}
              </span>
            </button>
          </div>

          {/* Social URL Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSubmitUrl();
            }}
            className="flex items-center gap-1.5 bg-[#141418] border border-white/[0.08] focus-within:border-white/25 rounded-lg px-2 py-1.5 transition-colors"
          >
            <Link2 className="w-3.5 h-3.5 text-[#8a8a93] shrink-0" />
            <input
              type="url"
              value={urlInput}
              onChange={(e) => onChangeUrlInput(e.target.value)}
              onPaste={(e) => {
                const pasted = e.clipboardData.getData("text").trim();
                if (/^https?:\/\//i.test(pasted)) {
                  e.preventDefault();
                  onChangeUrlInput(pasted);
                  onSubmitUrl(pasted);
                }
              }}
              placeholder={dict.dock.urlPlaceholder}
              className="flex-1 bg-transparent border-none outline-none text-[11px] text-[#f4f4f5] placeholder-[#8a8a93]/70 font-mono min-w-0 select-text"
            />

            {urlInput && !isResolvingUrl && (
              <button
                type="button"
                onClick={() => onChangeUrlInput("")}
                className="p-0.5 text-[#8a8a93] hover:text-white cursor-pointer"
                aria-label="Clear URL"
              >
                <X className="w-3 h-3" />
              </button>
            )}

            <button
              type="button"
              onClick={handlePasteClick}
              className="p-1 rounded bg-white/[0.04] hover:bg-white/[0.09] text-[#8a8a93] hover:text-white cursor-pointer shrink-0"
              title={dict.dock.urlPaste}
            >
              <ClipboardPaste className="w-3 h-3" />
            </button>

            <button
              type="submit"
              disabled={!urlInput.trim() || isResolvingUrl}
              className={`p-1 rounded transition-colors shrink-0 ${
                isResolvingUrl
                  ? "bg-white/[0.1] text-white cursor-wait"
                  : urlInput.trim()
                  ? "bg-white hover:bg-zinc-200 text-black cursor-pointer"
                  : "bg-white/[0.04] text-[#8a8a93]/50 cursor-not-allowed"
              }`}
              title={dict.dock.urlSubmit}
            >
              {isResolvingUrl ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <ArrowUp className="w-3.5 h-3.5 stroke-[2.2]" />
              )}
            </button>
          </form>

          {resolvedPlatform && watermarkFree && (
            <div className="flex items-center gap-1.5 text-[11px] font-mono text-[#8a8a93]">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="truncate">
                {resolvedPlatform} · {dict.dock.noWatermarkBadge}
              </span>
            </div>
          )}

          {carouselItems.length > 1 && (
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
              {carouselItems.map((item, idx) => (
                <button
                  key={`${item.streamUrl}-${idx}`}
                  type="button"
                  onClick={() => onSelectCarouselItem(idx)}
                  className={`px-2 py-0.5 rounded font-mono text-[10px] border transition-colors cursor-pointer shrink-0 ${
                    idx === carouselIndex
                      ? "bg-white text-black border-white font-semibold"
                      : "bg-white/[0.03] border-white/[0.08] text-[#8a8a93] hover:text-white"
                  }`}
                >
                  #{idx + 1} · {item.kind === "video" ? "VID" : "IMG"}
                </button>
              ))}
            </div>
          )}

          {urlError && (
            <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-rose-950/40 border border-rose-500/30 text-rose-300 text-[11px]">
              <div className="flex items-center gap-1.5 min-w-0">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{urlError}</span>
              </div>
              <button
                type="button"
                onClick={onClearUrlError}
                className="text-rose-400 hover:text-rose-200 cursor-pointer shrink-0"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}

          {/* Demo Silhouettes 2x2 */}
          <div className="space-y-1.5 pt-1">
            <div className="text-[11px] text-[#8a8a93]">{dict.sidebar.demoScenes}</div>
            <div className="grid grid-cols-2 gap-1.5">
              {demoList.map((demo) => {
                const active = sourceKind === "demo" && activeDemo === demo.id;
                return (
                  <button
                    key={demo.id}
                    type="button"
                    onClick={() => onSelectDemo(demo.id)}
                    className={`px-2.5 py-1.5 rounded-md text-[11px] border text-center transition-colors cursor-pointer ${
                      active
                        ? "bg-white/[0.1] border-white/25 text-white font-medium"
                        : "bg-transparent hover:bg-white/[0.04] border-white/[0.07] text-[#8a8a93] hover:text-[#f4f4f5]"
                    }`}
                  >
                    {demo.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Section 2: Strict 2x2 Presets */}
        <section className="px-4 py-4">
          <SectionHeading title={dict.sidebar.presetsTitle} />
          <div className="grid grid-cols-2 gap-1.5">
            {STUDIO_PRESETS.map((preset) => {
              const active = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onApplyPreset(preset)}
                  className={`px-2.5 py-1.5 rounded-md text-[11px] border text-center whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? "bg-white/[0.1] border-white/25 text-white font-medium"
                      : "bg-transparent hover:bg-white/[0.04] border-white/[0.07] text-[#8a8a93] hover:text-[#f4f4f5]"
                  }`}
                >
                  {dict.presets[preset.labelKey]}
                </button>
              );
            })}
          </div>
        </section>

        {/* Section 3: Typography & Grid */}
        <section className="px-4 py-4 space-y-3.5">
          <SectionHeading title={dict.sidebar.typographyTitle} />

          <SliderControl
            label={dict.sidebar.fontSize}
            valueLabel={`${config.fontSize}px`}
            value={config.fontSize}
            min={10}
            max={48}
            step={1}
            onChange={(fontSize) => onUpdateConfig({ fontSize })}
          />

          <div className="space-y-1.5">
            <label className="text-xs text-[#8a8a93] block">
              {dict.sidebar.charset}
            </label>
            <select
              value={config.charsetId}
              onChange={(e) => onUpdateConfig({ charsetId: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-md bg-[#141418] border border-white/[0.08] focus:border-white/25 text-xs text-[#f4f4f5] outline-none font-mono"
            >
              {CHARSET_PRESETS.map((cs) => (
                <option key={cs.id} value={cs.id}>
                  {language === "ru" ? cs.labelRu : cs.labelEn}
                </option>
              ))}
            </select>
          </div>

          {config.charsetId === "custom" && (
            <div className="space-y-1">
              <label className="text-xs text-[#8a8a93] block">
                {dict.sidebar.customChars}
              </label>
              <input
                type="text"
                value={config.customChars}
                onChange={(e) => onUpdateConfig({ customChars: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-md bg-[#141418] border border-white/[0.08] focus:border-white/25 text-xs text-[#f4f4f5] font-mono outline-none"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <span className="text-[11px] text-[#8a8a93] block">
                {dict.sidebar.spacing}
              </span>
              <div className="flex bg-[#141418] p-0.5 rounded-md border border-white/[0.07]">
                {(["compact", "balanced", "wide"] as CellSpacing[]).map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => onUpdateConfig({ spacing: sp })}
                    className={`flex-1 py-1 rounded text-[10px] font-medium transition-colors cursor-pointer ${
                      config.spacing === sp
                        ? "bg-white/[0.11] text-white"
                        : "text-[#8a8a93] hover:text-white"
                    }`}
                  >
                    {dict.common[sp]}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-[11px] text-[#8a8a93] block">
                {dict.sidebar.fitMode}
              </span>
              <div className="flex bg-[#141418] p-0.5 rounded-md border border-white/[0.07]">
                {(["contain", "cover"] as FitMode[]).map((fit) => (
                  <button
                    key={fit}
                    type="button"
                    onClick={() => onUpdateConfig({ fitMode: fit })}
                    className={`flex-1 py-1 rounded text-[10px] font-medium transition-colors cursor-pointer ${
                      config.fitMode === fit
                        ? "bg-white/[0.11] text-white"
                        : "text-[#8a8a93] hover:text-white"
                    }`}
                  >
                    {dict.common[fit]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Section 4: Silhouette & Picture Detail */}
        <section className="px-4 py-4 space-y-3.5">
          <SectionHeading title={dict.sidebar.silhouetteTitle} />

          <SliderControl
            label={dict.sidebar.shapeMatch}
            valueLabel={`${Math.round(config.shapeMatch * 100)}%`}
            value={config.shapeMatch}
            min={0}
            max={1}
            step={0.02}
            onChange={(shapeMatch) => onUpdateConfig({ shapeMatch })}
          />

          <SliderControl
            label={dict.sidebar.detailMix}
            valueLabel={`${Math.round(config.detailMix * 100)}%`}
            value={config.detailMix}
            min={0}
            max={1}
            step={0.02}
            onChange={(detailMix) => onUpdateConfig({ detailMix })}
          />

          <SliderControl
            label={dict.sidebar.threshold}
            valueLabel={config.threshold.toFixed(2)}
            value={config.threshold}
            min={0}
            max={0.75}
            step={0.01}
            onChange={(threshold) => onUpdateConfig({ threshold })}
          />

          <SliderControl
            label={dict.sidebar.contrast}
            valueLabel={`${config.contrast.toFixed(2)}×`}
            value={config.contrast}
            min={0.6}
            max={2.6}
            step={0.05}
            onChange={(contrast) => onUpdateConfig({ contrast })}
          />

          <SliderControl
            label={dict.sidebar.gamma}
            valueLabel={config.gamma.toFixed(2)}
            value={config.gamma}
            min={0.5}
            max={2.0}
            step={0.05}
            onChange={(gamma) => onUpdateConfig({ gamma })}
          />

          <div className="pt-2 space-y-3 border-t border-white/[0.06]">
            <label className="flex items-center justify-between text-xs cursor-pointer">
              <span className="text-[#8a8a93] font-medium">
                {dict.sidebar.edgeSlashes}
              </span>
              <input
                type="checkbox"
                checked={config.useEdgeSlashes}
                onChange={(e) =>
                  onUpdateConfig({ useEdgeSlashes: e.target.checked })
                }
                className="accent-white w-3.5 h-3.5 cursor-pointer"
              />
            </label>

            {config.useEdgeSlashes && (
              <>
                <SliderControl
                  label={dict.sidebar.edgeThreshold}
                  valueLabel={config.edgeThreshold.toFixed(2)}
                  value={config.edgeThreshold}
                  min={0.05}
                  max={0.45}
                  step={0.01}
                  onChange={(edgeThreshold) => onUpdateConfig({ edgeThreshold })}
                />
                <SliderControl
                  label={dict.sidebar.edgeBoost}
                  valueLabel={`${Math.round(config.edgeBoost * 100)}%`}
                  value={config.edgeBoost}
                  min={0}
                  max={1.5}
                  step={0.05}
                  onChange={(edgeBoost) => onUpdateConfig({ edgeBoost })}
                />
              </>
            )}

            <div className="space-y-1">
              <span className="text-[11px] text-[#8a8a93] block">
                {dict.sidebar.invertMode}
              </span>
              <div className="flex bg-[#141418] p-0.5 rounded-md border border-white/[0.07]">
                {(["auto", "off", "on"] as InvertMode[]).map((inv) => (
                  <button
                    key={inv}
                    type="button"
                    onClick={() => onUpdateConfig({ invert: inv })}
                    className={`flex-1 py-1 rounded text-[10px] font-medium transition-colors cursor-pointer ${
                      config.invert === inv
                        ? "bg-white/[0.11] text-white"
                        : "text-[#8a8a93] hover:text-white"
                    }`}
                  >
                    {dict.common[inv]}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-[11px] text-[#8a8a93] block">
                {dict.sidebar.isolateBg}
              </span>
              <div className="flex bg-[#141418] p-0.5 rounded-md border border-white/[0.07]">
                {(["auto", "off", "on"] as IsolateBgMode[]).map((iso) => (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => onUpdateConfig({ isolateBg: iso })}
                    className={`flex-1 py-1 rounded text-[10px] font-medium transition-colors cursor-pointer ${
                      config.isolateBg === iso
                        ? "bg-white/[0.11] text-white"
                        : "text-[#8a8a93] hover:text-white"
                    }`}
                  >
                    {dict.common[iso]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Section 5: Palette & Optical Finish */}
        <section className="px-4 py-4 space-y-3.5">
          <SectionHeading title={dict.sidebar.colorTitle} />

          <div className="space-y-1.5">
            <label className="text-xs text-[#8a8a93] block">
              {dict.sidebar.colorMode}
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {colorModes.map((cm) => (
                <button
                  key={cm.id}
                  type="button"
                  onClick={() => onUpdateConfig({ colorMode: cm.id })}
                  className={`px-2 py-1.5 rounded-md text-[11px] border text-left truncate transition-colors cursor-pointer ${
                    config.colorMode === cm.id
                      ? "bg-white/[0.1] border-white/25 text-white font-medium"
                      : "bg-transparent border-white/[0.07] text-[#8a8a93] hover:text-white"
                  }`}
                >
                  {cm.label}
                </button>
              ))}
            </div>
            {config.colorMode === "custom" && (
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="color"
                  value={config.customColor}
                  onChange={(e) => onUpdateConfig({ customColor: e.target.value })}
                  className="w-7 h-6 rounded bg-transparent border border-white/[0.1] cursor-pointer"
                />
                <span className="font-mono text-xs text-[#8a8a93]">
                  {config.customColor}
                </span>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <span className="text-xs text-[#8a8a93] block">
              {dict.sidebar.bgColor}
            </span>
            <div className="flex items-center gap-1.5">
              {BG_SWATCHES.map((sw) => (
                <button
                  key={sw.hex}
                  type="button"
                  title={sw.label}
                  onClick={() => onUpdateConfig({ bgColor: sw.hex })}
                  className={`w-6 h-6 rounded border transition-transform cursor-pointer ${
                    config.bgColor.toLowerCase() === sw.hex
                      ? "border-white scale-105"
                      : "border-white/[0.12]"
                  }`}
                  style={{ backgroundColor: sw.hex }}
                />
              ))}
              <input
                type="color"
                value={config.bgColor}
                onChange={(e) => onUpdateConfig({ bgColor: e.target.value })}
                className="w-7 h-6 rounded bg-transparent border border-white/[0.1] cursor-pointer ml-auto"
              />
            </div>
          </div>

          <SliderControl
            label={dict.sidebar.glow}
            valueLabel={`${Math.round(config.glow * 100)}%`}
            value={config.glow}
            min={0}
            max={1.6}
            step={0.05}
            onChange={(glow) => onUpdateConfig({ glow })}
          />

          <SliderControl
            label={dict.sidebar.underlay}
            valueLabel={`${Math.round(config.underlay * 100)}%`}
            value={config.underlay}
            min={0}
            max={0.4}
            step={0.02}
            onChange={(underlay) => onUpdateConfig({ underlay })}
          />

          <label className="flex items-center justify-between text-xs cursor-pointer pt-2 border-t border-white/[0.06]">
            <span className="text-[#8a8a93]">{dict.sidebar.quantize4Bit}</span>
            <input
              type="checkbox"
              checked={config.quantize4Bit}
              onChange={(e) => onUpdateConfig({ quantize4Bit: e.target.checked })}
              className="accent-white w-3.5 h-3.5 cursor-pointer"
            />
          </label>

          <button
            type="button"
            onClick={onResetConfig}
            className="w-full py-2 mt-1 rounded-lg bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.08] text-xs text-[#8a8a93] hover:text-white flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{dict.sidebar.resetDefaults}</span>
          </button>
        </section>
      </div>
    </aside>
  );
};
