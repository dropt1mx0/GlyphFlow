import React, { useCallback, useEffect, useRef, useState } from "react";
import { UploadCloud } from "lucide-react";
import {
  DemoSceneId,
  GridSnapshot,
  Language,
  MediaSourceKind,
  RenderConfig,
  RenderStats,
  ResolvedMediaItem,
  ResolveMediaResponse,
  StudioView,
} from "./types";
import { getDictionary } from "./i18n";
import {
  DEFAULT_CONFIG,
  GlyphRenderer,
  buildSvgFromSnapshot,
} from "./engine/glyphEngine";
import { renderDemoScene } from "./engine/demoScenes";
import { BreadcrumbsBar } from "./components/BreadcrumbsBar";
import { Sidebar, StudioPreset } from "./components/Sidebar";
import { FloatingDock } from "./components/FloatingDock";
import { SplitCompareOverlay } from "./components/SplitCompareOverlay";
import { MatrixView } from "./components/MatrixView";
import { LandingPage } from "./pages/LandingPage";

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

interface StudioAppProps {
  language: Language;
  onToggleLanguage: () => void;
  initialDemo?: DemoSceneId;
  initialUrl?: string | null;
  onClearInitialUrl: () => void;
  onNavigateHome: () => void;
}

export const StudioApp: React.FC<StudioAppProps> = ({
  language,
  onToggleLanguage,
  initialDemo = "dancer",
  initialUrl,
  onClearInitialUrl,
  onNavigateHome,
}) => {
  const dict = getDictionary(language);

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeView, setActiveView] = useState<StudioView>("stage");
  const [config, setConfig] = useState<RenderConfig>(DEFAULT_CONFIG);
  const [activePresetId, setActivePresetId] = useState<string | null>(
    "large-silhouette"
  );

  // Source state
  const [sourceKind, setSourceKind] = useState<MediaSourceKind>("demo");
  const [activeDemo, setActiveDemo] = useState<DemoSceneId>(initialDemo);
  const [sourceName, setSourceName] = useState<string>(`demo:${initialDemo}`);
  const [sourceKey, setSourceKey] = useState<string>(`demo:${initialDemo}`);
  const [globalDragOver, setGlobalDragOver] = useState(false);

  // Social media URL resolver state
  const [urlInput, setUrlInput] = useState("");
  const [isResolvingUrl, setIsResolvingUrl] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [resolvedPlatform, setResolvedPlatform] = useState<string | null>(null);
  const [watermarkFree, setWatermarkFree] = useState(false);
  const [carouselItems, setCarouselItems] = useState<ResolvedMediaItem[]>([]);
  const [carouselIndex, setCarouselIndex] = useState(0);

  // Playback state
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Split compare & telemetry
  const [splitPct, setSplitPct] = useState(50);
  const [stats, setStats] = useState<RenderStats | null>(null);
  const [matrixSnapshot, setMatrixSnapshot] = useState<GridSnapshot | null>(null);

  // Recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);

  // Refs for rendering pipeline
  const stageWrapperRef = useRef<HTMLDivElement>(null);
  const displayCanvasRef = useRef<HTMLCanvasElement>(null);
  const sourceStageCanvasRef = useRef<HTMLCanvasElement>(null);
  const demoBufferCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<GlyphRenderer | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const extraAudioRef = useRef<HTMLAudioElement | null>(null);
  const imageElRef = useRef<HTMLImageElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const webcamStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  // Live mutable refs for rAF loop
  const configRef = useRef(config);
  configRef.current = config;
  const sourceKindRef = useRef(sourceKind);
  sourceKindRef.current = sourceKind;
  const activeDemoRef = useRef(activeDemo);
  activeDemoRef.current = activeDemo;
  const sourceKeyRef = useRef(sourceKey);
  sourceKeyRef.current = sourceKey;
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;
  const activeViewRef = useRef(activeView);
  activeViewRef.current = activeView;

  const demoClockRef = useRef(0);
  const lastRafTimeRef = useRef(performance.now());
  const statsThrottleRef = useRef(0);
  const imageDirtyRef = useRef(true);

  useEffect(() => {
    imageDirtyRef.current = true;
  }, [config, sourceKind, sourceKey, activeView]);

  const stopWebcam = useCallback(() => {
    if (webcamStreamRef.current) {
      webcamStreamRef.current.getTracks().forEach((t) => t.stop());
      webcamStreamRef.current = null;
    }
  }, []);

  const stopExtraAudio = useCallback(() => {
    if (extraAudioRef.current) {
      extraAudioRef.current.pause();
      extraAudioRef.current.removeAttribute("src");
      extraAudioRef.current = null;
    }
  }, []);

  const clearMediaObjectUrl = useCallback(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }, []);

  const loadResolvedItem = useCallback(
    (item: ResolvedMediaItem, label: string) => {
      stopWebcam();
      stopExtraAudio();
      clearMediaObjectUrl();

      const key = `remote:${item.streamUrl}`;
      setSourceName(label);
      setSourceKey(key);

      if (item.kind === "video") {
        const video = videoElRef.current ?? document.createElement("video");
        videoElRef.current = video;
        video.dataset.usedFallback = "0";
        video.crossOrigin = "anonymous";
        video.srcObject = null;
        video.src = item.streamUrl;
        video.loop = true;
        video.muted = isMuted;
        video.playsInline = true;
        video.playbackRate = playbackRate;

        if (item.audioStreamUrl) {
          const audio = new Audio();
          audio.crossOrigin = "anonymous";
          audio.src = item.audioStreamUrl;
          audio.loop = true;
          audio.muted = isMuted;
          audio.playbackRate = playbackRate;
          extraAudioRef.current = audio;
          video.onplay = () => {
            audio.currentTime = video.currentTime;
            audio.play().catch(() => {});
          };
          video.onpause = () => audio.pause();
          video.onseeked = () => {
            audio.currentTime = video.currentTime;
          };
        } else {
          video.onplay = null;
          video.onpause = null;
          video.onseeked = null;
        }

        video.onloadedmetadata = () => {
          if (
            video.videoWidth === 0 &&
            item.fallbackStreamUrl &&
            video.dataset.usedFallback !== "1"
          ) {
            video.dataset.usedFallback = "1";
            video.src = item.fallbackStreamUrl;
            video.play().catch(() => {});
            return;
          }
          setDuration(video.duration || 0);
          setCurrentTime(0);
        };
        video.onerror = () => {
          setUrlError(
            language === "ru"
              ? "Не удалось декодировать видеопоток. Попробуйте другую ссылку."
              : "Failed to decode remote video stream."
          );
        };
        video.play().catch(() => {});
        setSourceKind("video");
        setIsPlaying(true);
      } else {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
          imageElRef.current = img;
          setSourceKind("image");
          setDuration(0);
          setCurrentTime(0);
          setIsPlaying(false);
          imageDirtyRef.current = true;
        };
        img.onerror = () => {
          setUrlError(
            language === "ru"
              ? "Не удалось загрузить изображение по ссылке."
              : "Failed to load remote image."
          );
        };
        img.src = item.streamUrl;
      }
    },
    [clearMediaObjectUrl, isMuted, language, playbackRate, stopExtraAudio, stopWebcam]
  );

  const handleSubmitUrl = useCallback(
    async (urlOverride?: string) => {
      const targetUrl = (urlOverride ?? urlInput).trim();
      if (!targetUrl) return;

      setIsResolvingUrl(true);
      setUrlError(null);
      try {
        const res = await fetch("/api/resolve", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: targetUrl }),
        });
        const ct = res.headers.get("content-type") || "";
        if (!ct.includes("application/json")) {
          if (/\.(png|jpe?g|webp|gif)(\?|$)/i.test(targetUrl)) {
            loadResolvedItem({ kind: "image", streamUrl: targetUrl }, targetUrl);
            return;
          }
          if (/\.(mp4|webm|mov)(\?|$)/i.test(targetUrl)) {
            loadResolvedItem({ kind: "video", streamUrl: targetUrl }, targetUrl);
            return;
          }
          throw new Error(
            language === "ru"
              ? "Парсер ссылок соцсетей работает при локальном запуске (npm run dev). На GitHub Pages загружайте файлы, камеру или Drag & Drop."
              : "Social link resolver runs on the local server (npm run dev). On static hosting, upload files, use webcam, or Drag & Drop."
          );
        }
        const data = (await res.json()) as ResolveMediaResponse & { error?: string };
        if (!res.ok || !data.items || data.items.length === 0) {
          throw new Error(data.error || "Unable to extract media from URL");
        }
        setResolvedPlatform(data.platform);
        setWatermarkFree(data.watermarkFree);
        setCarouselItems(data.items);
        setCarouselIndex(0);
        loadResolvedItem(data.items[0], `${data.platform}: ${data.title}`);
      } catch (err) {
        setUrlError(
          err instanceof Error ? err.message : "Failed to resolve media link"
        );
      } finally {
        setIsResolvingUrl(false);
      }
    },
    [language, loadResolvedItem, urlInput]
  );

  // Auto-resolve URL if user launched Studio directly with a pasted link from LandingPage
  useEffect(() => {
    if (initialUrl) {
      setUrlInput(initialUrl);
      handleSubmitUrl(initialUrl);
      onClearInitialUrl();
    }
  }, [handleSubmitUrl, initialUrl, onClearInitialUrl]);

  const handleSelectCarouselItem = useCallback(
    (idx: number) => {
      const item = carouselItems[idx];
      if (!item) return;
      setCarouselIndex(idx);
      const prefix = resolvedPlatform ? `${resolvedPlatform} #${idx + 1}` : `Slide #${idx + 1}`;
      loadResolvedItem(item, prefix);
    },
    [carouselItems, loadResolvedItem, resolvedPlatform]
  );

  const loadMediaFile = useCallback(
    (file: File) => {
      stopWebcam();
      stopExtraAudio();
      clearMediaObjectUrl();
      setResolvedPlatform(null);
      setWatermarkFree(false);
      setCarouselItems([]);
      setUrlError(null);

      const url = URL.createObjectURL(file);
      objectUrlRef.current = url;
      const key = `file:${file.name}:${file.size}:${Date.now()}`;
      setSourceName(file.name);
      setSourceKey(key);

      if (file.type.startsWith("video/")) {
        const video = videoElRef.current ?? document.createElement("video");
        videoElRef.current = video;
        video.removeAttribute("crossorigin");
        video.srcObject = null;
        video.onplay = null;
        video.onpause = null;
        video.onseeked = null;
        video.onerror = null;
        video.src = url;
        video.loop = true;
        video.muted = isMuted;
        video.playsInline = true;
        video.playbackRate = playbackRate;
        video.onloadedmetadata = () => {
          setDuration(video.duration || 0);
          setCurrentTime(0);
        };
        video.play().catch(() => {});
        setSourceKind("video");
        setIsPlaying(true);
      } else if (file.type.startsWith("image/")) {
        const img = new Image();
        img.onload = () => {
          imageElRef.current = img;
          setSourceKind("image");
          setDuration(0);
          setCurrentTime(0);
          setIsPlaying(false);
          imageDirtyRef.current = true;
        };
        img.src = url;
      }
    },
    [clearMediaObjectUrl, isMuted, playbackRate, stopExtraAudio, stopWebcam]
  );

  const handleSelectDemo = useCallback(
    (scene: DemoSceneId) => {
      stopWebcam();
      stopExtraAudio();
      setResolvedPlatform(null);
      setWatermarkFree(false);
      setCarouselItems([]);
      setUrlError(null);
      if (videoElRef.current) {
        videoElRef.current.pause();
      }
      setActiveDemo(scene);
      setSourceKind("demo");
      setSourceName(`demo:${scene}`);
      setSourceKey(`demo:${scene}`);
      setDuration(0);
      setCurrentTime(0);
      setIsPlaying(true);
    },
    [stopExtraAudio, stopWebcam]
  );

  const handleToggleWebcam = useCallback(async () => {
    if (sourceKind === "webcam") {
      stopWebcam();
      handleSelectDemo("dancer");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      stopExtraAudio();
      setResolvedPlatform(null);
      setWatermarkFree(false);
      setCarouselItems([]);
      webcamStreamRef.current = stream;
      const video = videoElRef.current ?? document.createElement("video");
      videoElRef.current = video;
      video.srcObject = stream;
      video.muted = true;
      video.playsInline = true;
      await video.play();
      setSourceKind("webcam");
      setSourceName("webcam:live");
      setSourceKey(`webcam:${Date.now()}`);
      setDuration(0);
      setIsPlaying(true);
    } catch (err) {
      console.error("Webcam unavailable:", err);
    }
  }, [handleSelectDemo, sourceKind, stopExtraAudio, stopWebcam]);

  // Global Ctrl+V paste listener for URLs anywhere outside inputs
  useEffect(() => {
    const onWindowPaste = (e: ClipboardEvent) => {
      const active = document.activeElement;
      if (
        active instanceof HTMLInputElement ||
        active instanceof HTMLTextAreaElement
      ) {
        return;
      }
      const text = e.clipboardData?.getData("text")?.trim();
      if (text && /^https?:\/\//i.test(text)) {
        e.preventDefault();
        setUrlInput(text);
        handleSubmitUrl(text);
      }
    };
    window.addEventListener("paste", onWindowPaste);
    return () => window.removeEventListener("paste", onWindowPaste);
  }, [handleSubmitUrl]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopWebcam();
      stopExtraAudio();
      clearMediaObjectUrl();
    };
  }, [clearMediaObjectUrl, stopExtraAudio, stopWebcam]);

  // Fullscreen listener
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    const el = stageWrapperRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }, []);

  // Keyboard shortcuts (Space: play/pause, F: fullscreen)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.code === "Space") {
        e.preventDefault();
        if (sourceKindRef.current === "video" && videoElRef.current) {
          if (videoElRef.current.paused) {
            videoElRef.current.play().catch(() => {});
            setIsPlaying(true);
          } else {
            videoElRef.current.pause();
            setIsPlaying(false);
          }
        } else if (sourceKindRef.current === "demo") {
          setIsPlaying((prev) => !prev);
        }
      } else if (e.key.toLowerCase() === "f") {
        handleToggleFullscreen();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleToggleFullscreen]);

  // Core 60fps render loop
  useEffect(() => {
    if (!rendererRef.current) {
      rendererRef.current = new GlyphRenderer();
    }
    if (!demoBufferCanvasRef.current) {
      const c = document.createElement("canvas");
      c.width = 640;
      c.height = 360;
      demoBufferCanvasRef.current = c;
    }

    let rafId = 0;
    const renderFrame = (now: number) => {
      const dt = Math.min(0.1, (now - lastRafTimeRef.current) / 1000);
      lastRafTimeRef.current = now;

      const displayCanvas = displayCanvasRef.current;
      const renderer = rendererRef.current;
      const cfg = configRef.current;

      if (displayCanvas && renderer) {
        let src: CanvasImageSource | null = null;
        let srcW = 640;
        let srcH = 360;

        if (sourceKindRef.current === "demo") {
          if (isPlayingRef.current) {
            demoClockRef.current += dt;
          }
          const demoCanvas = demoBufferCanvasRef.current!;
          const dCtx = demoCanvas.getContext("2d");
          if (dCtx) {
            renderDemoScene(
              dCtx,
              demoCanvas.width,
              demoCanvas.height,
              activeDemoRef.current,
              demoClockRef.current
            );
            src = demoCanvas;
            srcW = demoCanvas.width;
            srcH = demoCanvas.height;
          }
        } else if (
          (sourceKindRef.current === "video" ||
            sourceKindRef.current === "webcam") &&
          videoElRef.current &&
          videoElRef.current.readyState >= 2 &&
          videoElRef.current.videoWidth > 0 &&
          videoElRef.current.videoHeight > 0
        ) {
          src = videoElRef.current;
          srcW = videoElRef.current.videoWidth;
          srcH = videoElRef.current.videoHeight;
        } else if (
          sourceKindRef.current === "image" &&
          imageElRef.current &&
          imageElRef.current.complete &&
          imageElRef.current.naturalWidth > 0
        ) {
          src = imageElRef.current;
          srcW = imageElRef.current.naturalWidth;
          srcH = imageElRef.current.naturalHeight;
        }

        if (src) {
          if (sourceKindRef.current === "image" && !imageDirtyRef.current) {
            rafId = requestAnimationFrame(renderFrame);
            return;
          }
          imageDirtyRef.current = false;

          const wantSnapshot =
            activeViewRef.current === "matrix" && now - statsThrottleRef.current > 120;

          const { stats: frameStats, snapshot } = renderer.render(
            src,
            srcW,
            srcH,
            displayCanvas,
            cfg,
            sourceKeyRef.current,
            wantSnapshot
          );

          // Mirror raw fitted source into sourceStageCanvas when Split Compare is open
          if (
            activeViewRef.current === "compare" &&
            sourceStageCanvasRef.current
          ) {
            const sc = sourceStageCanvasRef.current;
            if (
              sc.width !== cfg.resolutionWidth ||
              sc.height !== cfg.resolutionHeight
            ) {
              sc.width = cfg.resolutionWidth;
              sc.height = cfg.resolutionHeight;
            }
            const sCtx = sc.getContext("2d");
            if (sCtx) {
              sCtx.fillStyle = cfg.bgColor;
              sCtx.fillRect(0, 0, sc.width, sc.height);
              const srcRatio = srcW / srcH;
              const dstRatio = sc.width / sc.height;
              const useW =
                cfg.fitMode === "contain"
                  ? srcRatio > dstRatio
                  : srcRatio < dstRatio;
              const dw = useW ? sc.width : sc.height * srcRatio;
              const dh = useW ? sc.width / srcRatio : sc.height;
              sCtx.drawImage(
                src,
                (sc.width - dw) * 0.5,
                (sc.height - dh) * 0.5,
                dw,
                dh
              );
            }
          }

          if (now - statsThrottleRef.current > 120) {
            statsThrottleRef.current = now;
            setStats(frameStats);
            if (snapshot) setMatrixSnapshot(snapshot);
            if (sourceKindRef.current === "video" && videoElRef.current) {
              setCurrentTime(videoElRef.current.currentTime);
            }
          }
        }
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Recording timer
  useEffect(() => {
    if (!isRecording) {
      setRecordingSeconds(0);
      return;
    }
    const id = setInterval(() => setRecordingSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [isRecording]);

  const handleUpdateConfig = (patch: Partial<RenderConfig>) => {
    setActivePresetId(null);
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleApplyPreset = (preset: StudioPreset) => {
    setActivePresetId(preset.id);
    setConfig((prev) => ({ ...prev, ...preset.patch }));
  };

  const handleResetConfig = () => {
    setActivePresetId("large-silhouette");
    setConfig(DEFAULT_CONFIG);
  };

  const captureCurrentSnapshot = (): GridSnapshot | null => {
    const renderer = rendererRef.current;
    const displayCanvas = displayCanvasRef.current;
    if (!renderer || !displayCanvas) return null;

    let src: CanvasImageSource | null = null;
    let w = 640;
    let h = 360;
    if (sourceKind === "demo" && demoBufferCanvasRef.current) {
      src = demoBufferCanvasRef.current;
      w = demoBufferCanvasRef.current.width;
      h = demoBufferCanvasRef.current.height;
    } else if (
      (sourceKind === "video" || sourceKind === "webcam") &&
      videoElRef.current
    ) {
      src = videoElRef.current;
      w = videoElRef.current.videoWidth || 640;
      h = videoElRef.current.videoHeight || 360;
    } else if (sourceKind === "image" && imageElRef.current) {
      src = imageElRef.current;
      w = imageElRef.current.naturalWidth || 640;
      h = imageElRef.current.naturalHeight || 360;
    }
    if (!src) return null;
    return renderer.render(src, w, h, displayCanvas, config, sourceKey, true)
      .snapshot;
  };

  const handleExportPng = () => {
    const canvas = displayCanvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, `glyphflow-${Date.now()}.png`);
    }, "image/png");
  };

  const handleExportTxt = () => {
    const snap = captureCurrentSnapshot() ?? matrixSnapshot;
    if (!snap) return;
    downloadBlob(
      new Blob([snap.lines.join("\n")], { type: "text/plain;charset=utf-8" }),
      `glyphflow-${Date.now()}.txt`
    );
  };

  const handleExportSvg = () => {
    const snap = captureCurrentSnapshot() ?? matrixSnapshot;
    const renderer = rendererRef.current;
    if (!snap || !renderer) return;
    const svg = buildSvgFromSnapshot(snap, renderer);
    downloadBlob(
      new Blob([svg], { type: "image/svg+xml;charset=utf-8" }),
      `glyphflow-${Date.now()}.svg`
    );
  };

  const handleToggleRecordVideo = () => {
    if (isRecording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      return;
    }

    const canvas = displayCanvasRef.current;
    if (!canvas || typeof canvas.captureStream !== "function") return;

    const stream = canvas.captureStream(30);
    if (sourceKind === "video") {
      const audioHost = (extraAudioRef.current || videoElRef.current) as
        | (HTMLMediaElement & { captureStream?: () => MediaStream })
        | null;
      const mediaStream = audioHost?.captureStream?.();
      if (mediaStream) {
        mediaStream.getAudioTracks().forEach((track) => stream.addTrack(track));
      }
    }

    const mimeOptions = [
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm",
    ];
    const mimeType =
      mimeOptions.find((m) => MediaRecorder.isTypeSupported(m)) ?? "";

    recordedChunksRef.current = [];
    const recorder = mimeType
      ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 6_000_000 })
      : new MediaRecorder(stream);

    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) recordedChunksRef.current.push(ev.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(recordedChunksRef.current, {
        type: mimeType || "video/webm",
      });
      downloadBlob(blob, `glyphflow-render-${Date.now()}.webm`);
    };

    mediaRecorderRef.current = recorder;
    recorder.start(250);
    setIsRecording(true);
  };

  const handleTogglePlay = () => {
    if (sourceKind === "video" && videoElRef.current) {
      if (videoElRef.current.paused) {
        videoElRef.current.play().catch(() => {});
        setIsPlaying(true);
      } else {
        videoElRef.current.pause();
        setIsPlaying(false);
      }
    } else if (sourceKind === "demo") {
      setIsPlaying((p) => !p);
    }
  };

  const handleRestart = () => {
    if (sourceKind === "video" && videoElRef.current) {
      videoElRef.current.currentTime = 0;
      if (extraAudioRef.current) extraAudioRef.current.currentTime = 0;
      setCurrentTime(0);
    } else if (sourceKind === "demo") {
      demoClockRef.current = 0;
    }
  };

  const handleSeek = (t: number) => {
    if (videoElRef.current) {
      videoElRef.current.currentTime = t;
      if (extraAudioRef.current) extraAudioRef.current.currentTime = t;
      setCurrentTime(t);
    }
  };

  const handleToggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    if (videoElRef.current) videoElRef.current.muted = next;
    if (extraAudioRef.current) extraAudioRef.current.muted = next;
  };

  const handleCycleSpeed = () => {
    const rates = [0.5, 1, 1.5, 2];
    const next = rates[(rates.indexOf(playbackRate) + 1) % rates.length];
    setPlaybackRate(next);
    if (videoElRef.current) videoElRef.current.playbackRate = next;
    if (extraAudioRef.current) extraAudioRef.current.playbackRate = next;
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setGlobalDragOver(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          setGlobalDragOver(false);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        setGlobalDragOver(false);
        const file = e.dataTransfer.files?.[0];
        if (file) {
          loadMediaFile(file);
          return;
        }
        const droppedText = e.dataTransfer.getData("text")?.trim();
        if (droppedText && /^https?:\/\//i.test(droppedText)) {
          setUrlInput(droppedText);
          handleSubmitUrl(droppedText);
        }
      }}
      className="h-screen w-screen flex flex-col bg-[#131418] text-[#f0f1f5] overflow-hidden relative"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*,image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) loadMediaFile(file);
          e.target.value = "";
        }}
      />
      <video
        ref={videoElRef}
        playsInline
        muted={isMuted}
        className="fixed bottom-0 right-0 w-px h-px opacity-0 pointer-events-none"
      />

      {/* Global Drag & Drop Overlay (Monochrome Linear style) */}
      {globalDragOver && (
        <div className="absolute inset-0 z-50 bg-[#0a0a0c]/90 backdrop-blur-sm flex flex-col items-center justify-center gap-3 border-2 border-dashed border-white/30 pointer-events-none">
          <UploadCloud className="w-10 h-10 text-white" />
          <h2 className="text-sm font-semibold text-white">
            {dict.dock.dropHint}
          </h2>
          <p className="text-xs text-[#8a8a93]">{dict.dock.dropSubhint}</p>
        </div>
      )}

      {/* Single Clean Top Navigation Bar with Export Actions */}
      <BreadcrumbsBar
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((s) => !s)}
        activeView={activeView}
        onChangeView={(v) => {
          if (v === "matrix") {
            const snap = captureCurrentSnapshot();
            if (snap) setMatrixSnapshot(snap);
          }
          setActiveView(v);
        }}
        sourceName={sourceName}
        sourceKind={sourceKind}
        isRecording={isRecording}
        recordingSeconds={recordingSeconds}
        isFullscreen={isFullscreen}
        language={language}
        onToggleLanguage={onToggleLanguage}
        onToggleFullscreen={handleToggleFullscreen}
        onExportPng={handleExportPng}
        onExportSvg={handleExportSvg}
        onExportTxt={handleExportTxt}
        onToggleRecordVideo={handleToggleRecordVideo}
        onNavigateHome={onNavigateHome}
        dict={dict}
      />

      {/* Two-Panel Desktop Tool Body */}
      <div className="flex-1 flex overflow-hidden min-w-0 min-h-0">
        <Sidebar
          isOpen={sidebarOpen}
          language={language}
          config={config}
          activePresetId={activePresetId}
          sourceKind={sourceKind}
          activeDemo={activeDemo}
          isWebcamActive={sourceKind === "webcam"}
          urlInput={urlInput}
          onChangeUrlInput={setUrlInput}
          onSubmitUrl={handleSubmitUrl}
          isResolvingUrl={isResolvingUrl}
          urlError={urlError}
          onClearUrlError={() => setUrlError(null)}
          resolvedPlatform={resolvedPlatform}
          watermarkFree={watermarkFree}
          carouselItems={carouselItems}
          carouselIndex={carouselIndex}
          onSelectCarouselItem={handleSelectCarouselItem}
          onApplyPreset={handleApplyPreset}
          onUpdateConfig={handleUpdateConfig}
          onResetConfig={handleResetConfig}
          onSelectDemo={handleSelectDemo}
          onOpenFilePicker={() => fileInputRef.current?.click()}
          onToggleWebcam={handleToggleWebcam}
          dict={dict}
        />

        {/* Main Workspace (#0A0A0C solid) + Width-Matched Playback Bar */}
        <main className="flex-1 flex flex-col overflow-hidden studio-workspace-bg min-w-0 min-h-0">
          {activeView === "matrix" && (
            <MatrixView
              snapshot={matrixSnapshot}
              stats={stats}
              onDownloadTxt={handleExportTxt}
              onDownloadSvg={handleExportSvg}
              dict={dict}
            />
          )}

          {/* Centered Player Column: Stage (#000000) & Minimalist Playback Bar */}
          <div
            className={
              activeView === "matrix"
                ? "w-full shrink-0"
                : "flex-1 flex flex-col items-center justify-center p-4 min-h-0 overflow-hidden"
            }
          >
            <div
              className={
                activeView === "matrix"
                  ? "w-full"
                  : "w-full max-w-[min(860px,calc((100vh-200px)*16/9))] flex flex-col gap-3 mx-auto"
              }
            >
              {/* Canvas Stage / Split Compare (#000000, 1px hairline border, zero glow) */}
              <div
                ref={stageWrapperRef}
                className={
                  activeView === "matrix"
                    ? "hidden"
                    : "relative w-full aspect-video rounded-xl bg-[#000000] border border-white/[0.08] overflow-hidden flex items-center justify-center"
                }
              >
                {/* Raw original media layer for Split Compare */}
                <canvas
                  ref={sourceStageCanvasRef}
                  className={`absolute inset-0 w-full h-full object-contain ${
                    activeView === "compare" ? "block" : "hidden"
                  }`}
                />

                {/* Rendered Large Digits & Symbols Canvas */}
                <canvas
                  ref={displayCanvasRef}
                  className="w-full h-full object-contain"
                  style={
                    activeView === "compare"
                      ? { clipPath: `inset(0 0 0 ${splitPct}%)` }
                      : undefined
                  }
                />

                {activeView === "compare" && (
                  <SplitCompareOverlay
                    splitPct={splitPct}
                    onChangeSplit={setSplitPct}
                    dict={dict}
                  />
                )}
              </div>

              {/* Minimalist Playback Controller stretched to exact player width */}
              <FloatingDock
                fullWidth={activeView !== "matrix"}
                sourceKind={sourceKind}
                isPlaying={isPlaying}
                isMuted={isMuted}
                playbackRate={playbackRate}
                currentTime={currentTime}
                duration={duration}
                fontSize={config.fontSize}
                stats={stats}
                onTogglePlay={handleTogglePlay}
                onRestart={handleRestart}
                onSeek={handleSeek}
                onToggleMute={handleToggleMute}
                onCycleSpeed={handleCycleSpeed}
                onAdjustFontSize={(delta) =>
                  handleUpdateConfig({
                    fontSize: Math.max(10, Math.min(48, config.fontSize + delta)),
                  })
                }
                dict={dict}
              />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

function isStudioLocation(): boolean {
  return (
    window.location.hash === "#/studio" ||
    window.location.pathname.replace(/\/+$/, "").endsWith("/studio")
  );
}

function isSubpathHost(): boolean {
  return (
    window.location.hostname.endsWith("github.io") ||
    (window.location.pathname !== "/" &&
      !window.location.pathname.startsWith("/studio"))
  );
}

export const App: React.FC = () => {
  const [language, setLanguage] = useState<Language>("ru");
  const [route, setRoute] = useState<"landing" | "studio">(() =>
    isStudioLocation() ? "studio" : "landing"
  );
  const [handoffDemo, setHandoffDemo] = useState<DemoSceneId>("dancer");
  const [handoffUrl, setHandoffUrl] = useState<string | null>(null);

  useEffect(() => {
    const syncRoute = () => {
      setRoute(isStudioLocation() ? "studio" : "landing");
    };
    window.addEventListener("popstate", syncRoute);
    window.addEventListener("hashchange", syncRoute);
    return () => {
      window.removeEventListener("popstate", syncRoute);
      window.removeEventListener("hashchange", syncRoute);
    };
  }, []);

  const handleOpenStudio = useCallback(
    (presetDemo?: DemoSceneId, initialUrl?: string) => {
      if (presetDemo) setHandoffDemo(presetDemo);
      if (initialUrl) setHandoffUrl(initialUrl);
      if (isSubpathHost()) {
        window.location.hash = "#/studio";
      } else if (!window.location.pathname.startsWith("/studio")) {
        window.history.pushState({}, "", "/studio");
      }
      setRoute("studio");
    },
    []
  );

  const handleNavigateHome = useCallback(() => {
    if (isSubpathHost()) {
      window.history.pushState({}, "", window.location.pathname);
    } else if (window.location.pathname !== "/") {
      window.history.pushState({}, "", "/");
    }
    setRoute("landing");
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguage((l) => (l === "ru" ? "en" : "ru"));
  }, []);

  if (route === "studio") {
    return (
      <StudioApp
        language={language}
        onToggleLanguage={toggleLanguage}
        initialDemo={handoffDemo}
        initialUrl={handoffUrl}
        onClearInitialUrl={() => setHandoffUrl(null)}
        onNavigateHome={handleNavigateHome}
      />
    );
  }

  return (
    <LandingPage
      language={language}
      onToggleLanguage={toggleLanguage}
      onOpenStudio={handleOpenStudio}
    />
  );
};
