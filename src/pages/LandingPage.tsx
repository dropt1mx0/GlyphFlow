import React, { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Languages,
  Link2,
} from "lucide-react";
import { DemoSceneId, Language, RenderConfig } from "../types";
import { getDictionary } from "../i18n";
import { DEFAULT_CONFIG, GlyphRenderer } from "../engine/glyphEngine";
import { renderDemoScene } from "../engine/demoScenes";
import { PixelMascot } from "../components/PixelMascot";

interface LandingPageProps {
  language: Language;
  onToggleLanguage: () => void;
  onOpenStudio: (presetDemo?: DemoSceneId, initialUrl?: string) => void;
}

const PREVIEW_CONFIG: RenderConfig = {
  ...DEFAULT_CONFIG,
  fontSize: 18,
  resolutionWidth: 800,
  resolutionHeight: 450,
  bgColor: "#000000",
  glow: 0.55,
  shapeMatch: 0.88,
  detailMix: 0.45,
};

export const LandingPage: React.FC<LandingPageProps> = ({
  language,
  onToggleLanguage,
  onOpenStudio,
}) => {
  const dict = getDictionary(language);
  const t = dict.landing;

  const [demoScene, setDemoScene] = useState<DemoSceneId>("dancer");
  const [quickUrl, setQuickUrl] = useState("");

  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const demoBufferRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<GlyphRenderer | null>(null);
  const sceneRef = useRef<DemoSceneId>(demoScene);
  sceneRef.current = demoScene;

  useEffect(() => {
    if (!rendererRef.current) {
      rendererRef.current = new GlyphRenderer();
    }
    if (!demoBufferRef.current) {
      const c = document.createElement("canvas");
      c.width = 480;
      c.height = 270;
      demoBufferRef.current = c;
    }

    let rafId = 0;
    let clock = 0;
    let lastNow = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastNow) / 1000);
      lastNow = now;
      clock += dt;

      const display = previewCanvasRef.current;
      const buf = demoBufferRef.current;
      const renderer = rendererRef.current;

      if (display && buf && renderer) {
        const ctx = buf.getContext("2d");
        if (ctx) {
          renderDemoScene(ctx, buf.width, buf.height, sceneRef.current, clock);
          renderer.render(
            buf,
            buf.width,
            buf.height,
            display,
            PREVIEW_CONFIG,
            `landing:${sceneRef.current}`,
            false
          );
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const demoOptions: Array<{ id: DemoSceneId; label: string }> = [
    { id: "dancer", label: dict.demos.dancer },
    { id: "cybercore", label: dict.demos.cybercore },
    { id: "eclipse", label: dict.demos.eclipse },
    { id: "portrait", label: dict.demos.portrait },
  ];

  const handleQuickUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = quickUrl.trim();
    if (!cleaned) {
      onOpenStudio(demoScene);
      return;
    }
    onOpenStudio(demoScene, cleaned);
  };

  return (
    <div className="min-h-screen w-full bg-[#0a0a0c] text-[#f4f4f5] flex flex-col">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 h-14 bg-[#0a0a0c]/90 backdrop-blur-md border-b border-white/[0.06]">
        <div className="max-w-6xl mx-auto h-full px-6 flex items-center justify-between gap-4">
          <a
            href="#top"
            className="flex items-center gap-2.5 text-sm font-semibold text-white tracking-tight"
          >
            <PixelMascot size={20} />
            <span>{dict.brandName}</span>
            <span className="text-[10px] font-mono text-[#8a8a93] px-1.5 py-0.5 rounded bg-white/[0.04] border border-white/[0.06]">
              v1.0
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-[#8a8a93]">
            <a href="#features" className="hover:text-white transition-colors">
              {t.nav.features}
            </a>
            <a href="#engine" className="hover:text-white transition-colors">
              {t.nav.engine}
            </a>
            <a href="#sources" className="hover:text-white transition-colors">
              {t.nav.sources}
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleLanguage}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-transparent hover:bg-white/[0.06] border border-white/[0.07] text-[11px] font-mono text-[#8a8a93] hover:text-white transition-colors cursor-pointer"
            >
              <Languages className="w-3.5 h-3.5" />
              <span className="uppercase font-semibold">{language}</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenStudio(demoScene)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-white hover:bg-zinc-200 text-black text-xs font-semibold transition-colors cursor-pointer"
            >
              <span>{t.nav.openStudio}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Section */}
        <section className="max-w-6xl mx-auto px-6 pt-16 pb-20 border-b border-white/[0.06]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Editorial Copy Column */}
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-white/[0.04] border border-white/[0.08] text-[11px] font-mono text-[#8a8a93]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#a855f7]" />
                <span>{t.hero.badge}</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-bold tracking-[-0.03em] leading-[1.08] text-white">
                {t.hero.titleLine1}{" "}
                <br />
                <span className="text-[#8a8a93]">{t.hero.titleLine2}</span>
              </h1>

              <p className="text-sm sm:text-base text-[#8a8a93] leading-relaxed max-w-xl">
                {t.hero.subtitle}
              </p>

              {/* Primary & Secondary Actions */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onOpenStudio(demoScene)}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white hover:bg-zinc-200 text-black text-xs font-semibold transition-colors cursor-pointer"
                >
                  <span>{t.hero.ctaStudio}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <a
                  href="#engine"
                  className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#141418] hover:bg-[#1c1c22] border border-white/[0.08] text-[#e4e4e7] text-xs font-medium transition-colors"
                >
                  <span>{t.hero.ctaEngine}</span>
                </a>
              </div>

              {/* Direct URL Jump into Studio */}
              <form
                onSubmit={handleQuickUrlSubmit}
                className="flex items-center gap-2 bg-[#101014] border border-white/[0.08] focus-within:border-white/25 rounded-lg p-1.5 max-w-xl transition-colors"
              >
                <Link2 className="w-4 h-4 text-[#8a8a93] ml-1.5 shrink-0" />
                <input
                  type="url"
                  value={quickUrl}
                  onChange={(e) => setQuickUrl(e.target.value)}
                  placeholder={t.hero.quickUrlPlaceholder}
                  className="flex-1 bg-transparent border-none outline-none text-xs text-white placeholder-[#8a8a93]/70 font-mono min-w-0"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-md bg-white/[0.08] hover:bg-white/[0.14] text-white text-xs font-medium transition-colors cursor-pointer shrink-0"
                >
                  {t.hero.quickUrlBtn}
                </button>
              </form>
            </div>

            {/* Live Engine Interactive Preview Column */}
            <div className="lg:col-span-6 space-y-3">
              <div className="flex items-center justify-between text-[11px] font-mono text-[#8a8a93]">
                <span>{t.hero.livePreviewLabel}</span>
                <button
                  type="button"
                  onClick={() => onOpenStudio(demoScene)}
                  className="inline-flex items-center gap-1 text-[#e4e4e7] hover:text-white transition-colors cursor-pointer"
                >
                  <span>{t.hero.openInStudio}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="w-full aspect-video rounded-xl bg-[#000000] border border-white/[0.08] overflow-hidden flex items-center justify-center">
                <canvas
                  ref={previewCanvasRef}
                  className="w-full h-full object-contain"
                />
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {demoOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDemoScene(opt.id)}
                    className={`py-1.5 px-2 rounded-md text-[11px] border text-center transition-colors cursor-pointer ${
                      demoScene === opt.id
                        ? "bg-white/[0.1] border-white/25 text-white font-medium"
                        : "bg-transparent hover:bg-white/[0.04] border-white/[0.07] text-[#8a8a93] hover:text-white"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Core Technical Features */}
        <section id="features" className="max-w-6xl mx-auto px-6 py-20 border-b border-white/[0.06]">
          <div className="max-w-2xl mb-12 space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              {t.features.heading}
            </h2>
            <p className="text-sm text-[#8a8a93] leading-relaxed">
              {t.features.subheading}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 border border-white/[0.08] rounded-xl overflow-hidden divide-y md:divide-y-0 md:divide-x divide-white/[0.06]">
            {t.features.items.map((item, idx) => (
              <div
                key={item.code}
                className={`p-7 bg-[#0d0d10] flex flex-col justify-between gap-6 ${
                  idx >= 2 ? "md:border-t md:border-white/[0.06]" : ""
                }`}
              >
                <div className="space-y-2.5">
                  <div className="text-[11px] font-mono text-[#8a8a93]">
                    {item.code}
                  </div>
                  <h3 className="text-base font-semibold text-white">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#8a8a93] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
                <div className="pt-4 border-t border-white/[0.06] text-[11px] font-mono text-[#e4e4e7]">
                  {item.meta}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 4-Step Processing Pipeline */}
        <section id="engine" className="max-w-6xl mx-auto px-6 py-20 border-b border-white/[0.06]">
          <div className="max-w-2xl mb-12 space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              {t.pipeline.heading}
            </h2>
            <p className="text-sm text-[#8a8a93] leading-relaxed">
              {t.pipeline.subheading}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {t.pipeline.steps.map((step) => (
              <div
                key={step.num}
                className="pt-4 border-t border-white/[0.12] space-y-2"
              >
                <div className="font-mono text-xs text-[#a855f7] font-semibold">
                  {step.num}
                </div>
                <h3 className="text-sm font-semibold text-white">
                  {step.title}
                </h3>
                <p className="text-xs text-[#8a8a93] leading-relaxed">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Supported Inputs & Outputs */}
        <section id="sources" className="max-w-6xl mx-auto px-6 py-20 border-b border-white/[0.06]">
          <div className="max-w-2xl mb-10 space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              {t.sources.heading}
            </h2>
            <p className="text-sm text-[#8a8a93] leading-relaxed">
              {t.sources.subheading}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="border border-white/[0.08] rounded-xl bg-[#0d0d10] p-6 space-y-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#8a8a93]">
                {t.sources.inputsTitle}
              </div>
              <ul className="space-y-2.5">
                {t.sources.inputs.map((line) => (
                  <li
                    key={line}
                    className="flex items-center gap-2.5 text-xs sm:text-sm text-[#e4e4e7]"
                  >
                    <Check className="w-3.5 h-3.5 text-[#8a8a93] shrink-0" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border border-white/[0.08] rounded-xl bg-[#0d0d10] p-6 space-y-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#8a8a93]">
                {t.sources.outputsTitle}
              </div>
              <ul className="space-y-2.5">
                {t.sources.outputs.map((line) => (
                  <li
                    key={line}
                    className="flex items-center gap-2.5 text-xs sm:text-sm text-[#e4e4e7]"
                  >
                    <Check className="w-3.5 h-3.5 text-[#8a8a93] shrink-0" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Final Studio CTA */}
        <section className="max-w-6xl mx-auto px-6 py-20">
          <div className="border border-white/[0.08] rounded-xl bg-[#0d0d10] px-6 py-10 sm:px-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="space-y-1.5">
              <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                {t.footerCta.title}
              </h2>
              <p className="text-xs sm:text-sm text-[#8a8a93]">
                {t.footerCta.subtitle}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onOpenStudio(demoScene)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white hover:bg-zinc-200 text-black text-xs font-semibold transition-colors cursor-pointer shrink-0"
            >
              <span>{t.footerCta.button}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/[0.06] py-8">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8a8a93]">
          <div className="flex items-center gap-2">
            <PixelMascot size={18} />
            <span className="font-semibold text-[#e4e4e7]">{dict.brandName}</span>
            <span>·</span>
            <span>{t.footerCta.footnote}</span>
          </div>

          <button
            type="button"
            onClick={() => onOpenStudio(demoScene)}
            className="text-xs font-medium text-[#e4e4e7] hover:text-white transition-colors cursor-pointer"
          >
            {t.nav.openStudio} →
          </button>
        </div>
      </footer>
    </div>
  );
};
