import React from "react";
import {
  PanelLeft,
  ChevronRight,
  Monitor,
  SplitSquareHorizontal,
  Grid3x3,
  Maximize2,
  Minimize2,
  Languages,
  Image as ImageIcon,
  FileCode2,
  FileText,
  Video,
  Square,
} from "lucide-react";
import { Language, MediaSourceKind, StudioView } from "../types";
import { Dictionary } from "../i18n";
import { PixelMascot } from "./PixelMascot";

interface BreadcrumbsBarProps {
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  activeView: StudioView;
  onChangeView: (view: StudioView) => void;
  sourceName: string;
  sourceKind: MediaSourceKind;
  isRecording: boolean;
  recordingSeconds: number;
  isFullscreen: boolean;
  language: Language;
  onToggleLanguage: () => void;
  onToggleFullscreen: () => void;
  onExportPng: () => void;
  onExportSvg: () => void;
  onExportTxt: () => void;
  onToggleRecordVideo: () => void;
  onNavigateHome: () => void;
  dict: Dictionary;
}

export const BreadcrumbsBar: React.FC<BreadcrumbsBarProps> = ({
  sidebarOpen,
  onToggleSidebar,
  activeView,
  onChangeView,
  sourceName,
  sourceKind,
  isRecording,
  recordingSeconds,
  isFullscreen,
  language,
  onToggleLanguage,
  onToggleFullscreen,
  onExportPng,
  onExportSvg,
  onExportTxt,
  onToggleRecordVideo,
  onNavigateHome,
  dict,
}) => {
  return (
    <header className="h-12 bg-[#0a0a0c] border-b border-white/[0.06] flex items-center justify-between px-3.5 select-none shrink-0 z-30">
      {/* Left: Sidebar Toggle + Purple Mascot Logo + Breadcrumb */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onToggleSidebar}
          className={`p-1.5 rounded-md transition-colors shrink-0 cursor-pointer ${
            sidebarOpen
              ? "text-white bg-white/[0.07]"
              : "text-[#8a8a93] hover:text-white hover:bg-white/[0.05]"
          }`}
          aria-label="Toggle sidebar"
          title="Toggle sidebar"
        >
          <PanelLeft className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 text-xs truncate">
          <button
            type="button"
            onClick={onNavigateHome}
            className="flex items-center gap-2 hover:opacity-80 transition-opacity cursor-pointer shrink-0"
            title={dict.landing.nav.backHome}
          >
            <PixelMascot size={19} />
            <span className="font-semibold text-[#f4f4f5] tracking-tight">
              {dict.brandName}
            </span>
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-[#8a8a93] shrink-0" />
          <span className="text-[#8a8a93] font-mono text-[11px] truncate max-w-[190px]">
            {sourceName}
          </span>
          <span className="hidden lg:inline-flex text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-white/[0.04] border border-white/[0.06] text-[#8a8a93]">
            {sourceKind}
          </span>
        </div>
      </div>

      {/* Center: Monochrome Segmented View Switcher */}
      <div className="flex items-center gap-0.5 bg-[#141418] p-0.5 rounded-lg border border-white/[0.07]">
        <button
          type="button"
          onClick={() => onChangeView("stage")}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
            activeView === "stage"
              ? "bg-white/[0.11] text-white"
              : "text-[#8a8a93] hover:text-[#f4f4f5]"
          }`}
        >
          <Monitor className="w-3.5 h-3.5" />
          <span>{dict.nav.stage}</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeView("compare")}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
            activeView === "compare"
              ? "bg-white/[0.11] text-white"
              : "text-[#8a8a93] hover:text-[#f4f4f5]"
          }`}
        >
          <SplitSquareHorizontal className="w-3.5 h-3.5" />
          <span>{dict.nav.compare}</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeView("matrix")}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
            activeView === "matrix"
              ? "bg-white/[0.11] text-white"
              : "text-[#8a8a93] hover:text-[#f4f4f5]"
          }`}
        >
          <Grid3x3 className="w-3.5 h-3.5" />
          <span>{dict.nav.matrix}</span>
        </button>
      </div>

      {/* Right: Utility + Export Controls */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onToggleLanguage}
          className="flex items-center gap-1 px-2 py-1 rounded-md bg-transparent hover:bg-white/[0.06] text-[11px] text-[#8a8a93] hover:text-white border border-white/[0.06] transition-colors cursor-pointer font-mono"
          title="RU / EN"
        >
          <Languages className="w-3.5 h-3.5" />
          <span className="font-semibold uppercase">{language}</span>
        </button>

        <button
          type="button"
          onClick={onToggleFullscreen}
          className="p-1.5 rounded-md bg-transparent hover:bg-white/[0.06] border border-white/[0.06] text-[#8a8a93] hover:text-white transition-colors cursor-pointer"
          title={isFullscreen ? dict.nav.exitFullscreen : dict.nav.fullscreen}
        >
          {isFullscreen ? (
            <Minimize2 className="w-3.5 h-3.5" />
          ) : (
            <Maximize2 className="w-3.5 h-3.5" />
          )}
        </button>

        <div className="h-4 w-px bg-white/[0.08] mx-1" />

        <button
          type="button"
          onClick={onExportPng}
          title={dict.dock.exportPng}
          className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#141418] hover:bg-[#1c1c22] border border-white/[0.08] text-[11px] font-medium text-[#e4e4e7] transition-colors cursor-pointer"
        >
          <ImageIcon className="w-3 h-3 text-[#8a8a93]" />
          <span>PNG</span>
        </button>

        <button
          type="button"
          onClick={onExportSvg}
          title={dict.dock.exportSvg}
          className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#141418] hover:bg-[#1c1c22] border border-white/[0.08] text-[11px] font-medium text-[#e4e4e7] transition-colors cursor-pointer"
        >
          <FileCode2 className="w-3 h-3 text-[#8a8a93]" />
          <span>SVG</span>
        </button>

        <button
          type="button"
          onClick={onExportTxt}
          title={dict.dock.exportTxt}
          className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#141418] hover:bg-[#1c1c22] border border-white/[0.08] text-[11px] font-medium text-[#e4e4e7] transition-colors cursor-pointer"
        >
          <FileText className="w-3 h-3 text-[#8a8a93]" />
          <span>TXT</span>
        </button>

        <button
          type="button"
          onClick={onToggleRecordVideo}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
            isRecording
              ? "bg-rose-500 hover:bg-rose-600 text-white"
              : "bg-white hover:bg-zinc-200 text-black"
          }`}
        >
          {isRecording ? (
            <>
              <Square className="w-3 h-3 fill-current" />
              <span>
                {dict.dock.stopExportVideo} ({recordingSeconds}s)
              </span>
            </>
          ) : (
            <>
              <Video className="w-3.5 h-3.5" />
              <span>{dict.dock.exportVideo}</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
};
