import React, { useRef } from "react";
import { GripVertical } from "lucide-react";
import { Dictionary } from "../i18n";

interface SplitCompareOverlayProps {
  splitPct: number;
  onChangeSplit: (pct: number) => void;
  dict: Dictionary;
}

export const SplitCompareOverlay: React.FC<SplitCompareOverlayProps> = ({
  splitPct,
  onChangeSplit,
  dict,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const updateFromClientX = (clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / Math.max(1, rect.width)) * 100;
    onChangeSplit(Math.max(4, Math.min(96, pct)));
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={(e) => {
        draggingRef.current = true;
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        updateFromClientX(e.clientX);
      }}
      onPointerMove={(e) => {
        if (draggingRef.current) {
          updateFromClientX(e.clientX);
        }
      }}
      onPointerUp={(e) => {
        draggingRef.current = false;
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      }}
      className="absolute inset-0 z-10 cursor-ew-resize select-none"
    >
      {/* Left Label */}
      <div className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-[#0a0a0c]/85 border border-white/[0.1] text-[11px] font-mono text-[#e4e4e7] pointer-events-none">
        {dict.compare.original}
      </div>

      {/* Right Label */}
      <div className="absolute top-3 right-3 px-2.5 py-1 rounded-md bg-[#0a0a0c]/85 border border-white/[0.18] text-[11px] font-mono text-white pointer-events-none">
        {dict.compare.glyphOutput}
      </div>

      {/* Hairline Divider & Knob */}
      <div
        className="absolute top-0 bottom-0 w-px bg-white/75 pointer-events-none"
        style={{ left: `${splitPct}%` }}
      >
        <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-[#141418] border border-white/30 flex items-center justify-center">
          <GripVertical className="w-3.5 h-3.5 text-white" />
        </div>
      </div>

      {/* Bottom Hint */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-[#0a0a0c]/80 border border-white/[0.08] text-[11px] text-[#8a8a93] pointer-events-none">
        {dict.compare.dragHint}
      </div>
    </div>
  );
};
