import React, { useMemo, useState } from "react";
import { Copy, Check, Download, FileCode2, BarChart3 } from "lucide-react";
import { GridSnapshot, RenderStats } from "../types";
import { Dictionary } from "../i18n";

interface MatrixViewProps {
  snapshot: GridSnapshot | null;
  stats: RenderStats | null;
  onDownloadTxt: () => void;
  onDownloadSvg: () => void;
  dict: Dictionary;
}

export const MatrixView: React.FC<MatrixViewProps> = ({
  snapshot,
  stats,
  onDownloadTxt,
  onDownloadSvg,
  dict,
}) => {
  const [copied, setCopied] = useState(false);

  const textPayload = useMemo(
    () => (snapshot ? snapshot.lines.join("\n") : ""),
    [snapshot]
  );

  const coloredRows = useMemo(() => {
    if (!snapshot || snapshot.cols * snapshot.rows > 4000) return null;
    const { cols, rows, lines, colors } = snapshot;
    const result: Array<Array<{ text: string; color: string }>> = [];

    for (let r = 0; r < rows; r++) {
      const line = lines[r] || "";
      const spans: Array<{ text: string; color: string }> = [];
      let curColor = "";
      let buf = "";

      for (let c = 0; c < cols; c++) {
        const ch = line[c] ?? " ";
        const ci = (r * cols + c) * 3;
        const color =
          ch === " "
            ? "transparent"
            : `rgb(${colors[ci]},${colors[ci + 1]},${colors[ci + 2]})`;

        if (color === curColor) {
          buf += ch;
        } else {
          if (buf) spans.push({ text: buf, color: curColor });
          curColor = color;
          buf = ch;
        }
      }
      if (buf) spans.push({ text: buf, color: curColor });
      result.push(spans);
    }
    return result;
  }, [snapshot]);

  const handleCopy = async () => {
    if (!textPayload) return;
    await navigator.clipboard.writeText(textPayload);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden p-4 gap-3 max-w-6xl mx-auto w-full">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#101014] border border-white/[0.08] rounded-xl px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-[#f4f4f5]">{dict.matrix.title}</h2>
          <p className="text-xs text-[#8a8a93]">{dict.matrix.subtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#141418] hover:bg-[#1c1c22] border border-white/[0.08] text-xs font-medium text-[#e4e4e7] transition-colors cursor-pointer"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[#8a8a93]" />
            )}
            <span>{copied ? dict.dock.copied : dict.matrix.copyText}</span>
          </button>

          <button
            type="button"
            onClick={onDownloadTxt}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#141418] hover:bg-[#1c1c22] border border-white/[0.08] text-xs font-medium text-[#e4e4e7] transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#8a8a93]" />
            <span>{dict.matrix.downloadTxt}</span>
          </button>

          <button
            type="button"
            onClick={onDownloadSvg}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-zinc-200 text-xs font-semibold text-black transition-colors cursor-pointer"
          >
            <FileCode2 className="w-3.5 h-3.5" />
            <span>{dict.matrix.downloadSvg}</span>
          </button>
        </div>
      </div>

      {/* Telemetry & Distribution Strip */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="bg-[#101014] border border-white/[0.08] rounded-xl p-3 flex items-center justify-between">
            <span className="text-xs text-[#8a8a93]">{dict.matrix.activeCells}</span>
            <span className="font-mono text-sm font-semibold text-white">
              {stats.activeCells} / {stats.cols * stats.rows}
            </span>
          </div>

          <div className="md:col-span-2 bg-[#101014] border border-white/[0.08] rounded-xl p-3 flex items-center gap-3 overflow-x-auto">
            <div className="flex items-center gap-1.5 text-xs text-[#8a8a93] shrink-0">
              <BarChart3 className="w-3.5 h-3.5 text-[#8a8a93]" />
              <span>{dict.matrix.topGlyphs}:</span>
            </div>
            <div className="flex items-center gap-2">
              {stats.topGlyphs.map((g) => (
                <div
                  key={g.char}
                  className="px-2 py-0.5 rounded bg-white/[0.04] border border-white/[0.08] font-mono text-xs flex items-center gap-1.5"
                >
                  <span className="text-white font-semibold">{g.char}</span>
                  <span className="text-[#8a8a93] text-[10px]">{g.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Raw Large Monospace Matrix */}
      <div className="flex-1 bg-[#000000] border border-white/[0.08] rounded-xl p-4 overflow-auto select-text">
        {coloredRows ? (
          <pre className="font-mono-glyph text-[13px] leading-[1.15] whitespace-pre m-0 font-bold">
            {coloredRows.map((row, rIdx) => (
              <div key={rIdx}>
                {row.map((seg, sIdx) =>
                  seg.color === "transparent" ? (
                    seg.text
                  ) : (
                    <span key={sIdx} style={{ color: seg.color }}>
                      {seg.text}
                    </span>
                  )
                )}
              </div>
            ))}
          </pre>
        ) : (
          <pre className="font-mono-glyph text-[11px] leading-[1.1] text-[#f4f4f5] whitespace-pre m-0">
            {textPayload}
          </pre>
        )}
      </div>
    </div>
  );
};
