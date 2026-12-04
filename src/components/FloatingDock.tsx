import React from "react";
import {
  Play,
  Pause,
  RotateCcw,
  Minus,
  Plus,
  Volume2,
  VolumeX,
} from "lucide-react";
import { MediaSourceKind, RenderStats } from "../types";
import { Dictionary } from "../i18n";

interface FloatingDockProps {
  sourceKind: MediaSourceKind;
  isPlaying: boolean;
  isMuted: boolean;
  playbackRate: number;
  currentTime: number;
  duration: number;
  fontSize: number;
  stats: RenderStats | null;
  onTogglePlay: () => void;
  onRestart: () => void;
  onSeek: (timeSec: number) => void;
  onToggleMute: () => void;
  onCycleSpeed: () => void;
  onAdjustFontSize: (delta: number) => void;
  fullWidth?: boolean;
  dict: Dictionary;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "00:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export const FloatingDock: React.FC<FloatingDockProps> = ({
  sourceKind,
  isPlaying,
  isMuted,
  playbackRate,
  currentTime,
  duration,
  fontSize,
  stats,
  onTogglePlay,
  onRestart,
  onSeek,
  onToggleMute,
  onCycleSpeed,
  onAdjustFontSize,
  fullWidth = false,
  dict,
}) => {
  const showTimeline = sourceKind === "video" && duration > 0;
  const canPause = sourceKind === "video" || sourceKind === "demo";

  return (
    <div className={fullWidth ? "w-full shrink-0 z-20" : "px-4 pb-3 pt-1 shrink-0 z-20 w-full"}>
      <div
        className={`${
          fullWidth ? "w-full" : "max-w-6xl mx-auto"
        } bg-[#101014] border border-white/[0.08] rounded-xl px-3.5 py-2 space-y-2`}
      >
        {/* Video Scrubber Row */}
        {showTimeline && (
          <div className="flex items-center gap-3 pb-1.5 border-b border-white/[0.06]">
            <span className="font-mono text-[11px] text-[#8a8a93] w-11 shrink-0">
              {formatTime(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={duration}
              step={0.05}
              value={currentTime}
              onChange={(e) => onSeek(parseFloat(e.target.value))}
              className="studio-slider flex-1"
            />
            <span className="font-mono text-[11px] text-[#8a8a93] w-11 text-right shrink-0">
              {formatTime(duration)}
            </span>
            <button
              type="button"
              onClick={onCycleSpeed}
              className="px-2 py-0.5 rounded bg-white/[0.04] border border-white/[0.08] font-mono text-[11px] text-[#e4e4e7] hover:bg-white/[0.08] cursor-pointer"
            >
              {playbackRate}x
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className="p-1 rounded bg-white/[0.04] border border-white/[0.08] text-[#8a8a93] hover:text-white cursor-pointer"
            >
              {isMuted ? (
                <VolumeX className="w-3.5 h-3.5" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-white" />
              )}
            </button>
          </div>
        )}

        {/* Minimalist Playback Row */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {canPause && (
              <>
                <button
                  type="button"
                  onClick={onTogglePlay}
                  className="w-7 h-7 rounded-lg bg-white hover:bg-zinc-200 text-black flex items-center justify-center transition-colors cursor-pointer"
                  title={isPlaying ? dict.dock.pause : dict.dock.play}
                >
                  {isPlaying ? (
                    <Pause className="w-3.5 h-3.5 fill-current" />
                  ) : (
                    <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={onRestart}
                  className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-[#8a8a93] hover:text-white transition-colors cursor-pointer"
                  title={dict.dock.restart}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </>
            )}

            {/* Compact Glyph Scale Stepper */}
            <div className="flex items-center gap-1 bg-white/[0.03] border border-white/[0.07] rounded-lg px-1.5 py-0.5">
              <span className="text-[11px] text-[#8a8a93] px-1">
                {dict.dock.glyphSizeLabel}
              </span>
              <button
                type="button"
                onClick={() => onAdjustFontSize(-2)}
                className="p-1 rounded hover:bg-white/[0.08] text-[#8a8a93] hover:text-white cursor-pointer"
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="font-mono text-[11px] font-medium text-[#f4f4f5] px-1 min-w-[36px] text-center">
                {fontSize}px
              </span>
              <button
                type="button"
                onClick={() => onAdjustFontSize(2)}
                className="p-1 rounded hover:bg-white/[0.08] text-[#8a8a93] hover:text-white cursor-pointer"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Monochrome Telemetry */}
          {stats && (
            <div className="flex items-center gap-2 text-[11px] font-mono text-[#8a8a93]">
              <span>
                {stats.cols}×{stats.rows}
              </span>
              <span className="text-white/20">·</span>
              <span>{Math.round(stats.fps)} fps</span>
              {stats.resolvedInvert && (
                <>
                  <span className="text-white/20">·</span>
                  <span className="text-[#e4e4e7]">INV</span>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
