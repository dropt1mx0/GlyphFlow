import { Language } from "./types";

export interface LandingDictionary {
  nav: {
    features: string;
    engine: string;
    sources: string;
    openStudio: string;
    backHome: string;
  };
  hero: {
    badge: string;
    titleLine1: string;
    titleLine2: string;
    subtitle: string;
    ctaStudio: string;
    ctaEngine: string;
    quickUrlPlaceholder: string;
    quickUrlBtn: string;
    livePreviewLabel: string;
    openInStudio: string;
  };
  features: {
    heading: string;
    subheading: string;
    items: Array<{
      code: string;
      title: string;
      desc: string;
      meta: string;
    }>;
  };
  pipeline: {
    heading: string;
    subheading: string;
    steps: Array<{
      num: string;
      title: string;
      desc: string;
    }>;
  };
  sources: {
    heading: string;
    subheading: string;
    inputsTitle: string;
    outputsTitle: string;
    inputs: string[];
    outputs: string[];
  };
  footerCta: {
    title: string;
    subtitle: string;
    button: string;
    footnote: string;
  };
}

export interface Dictionary {
  brandName: string;
  brandSubtitle: string;
  landing: LandingDictionary;
  nav: {
    stage: string;
    compare: string;
    matrix: string;
    loadMedia: string;
    webcam: string;
    stopWebcam: string;
    fullscreen: string;
    exitFullscreen: string;
    ready: string;
    rendering: string;
    recording: string;
  };
  sidebar: {
    presetsTitle: string;
    sourceTitle: string;
    demoScenes: string;
    uploadFile: string;
    typographyTitle: string;
    silhouetteTitle: string;
    colorTitle: string;
    fontSize: string;
    charset: string;
    customChars: string;
    spacing: string;
    fitMode: string;
    shapeMatch: string;
    detailMix: string;
    threshold: string;
    contrast: string;
    gamma: string;
    edgeSlashes: string;
    edgeThreshold: string;
    edgeBoost: string;
    invertMode: string;
    isolateBg: string;
    colorMode: string;
    bgColor: string;
    glow: string;
    underlay: string;
    quantize4Bit: string;
    resetDefaults: string;
  };
  presets: {
    largeSilhouette: string;
    cinemaDetail: string;
    decompflowAmber: string;
    binaryMatrix: string;
    neonOutline: string;
  };
  demos: {
    dancer: string;
    cybercore: string;
    eclipse: string;
    portrait: string;
  };
  dock: {
    play: string;
    pause: string;
    restart: string;
    exportPng: string;
    exportSvg: string;
    exportTxt: string;
    exportVideo: string;
    stopExportVideo: string;
    copyMatrix: string;
    copied: string;
    dropHint: string;
    dropSubhint: string;
    glyphSizeLabel: string;
    gridLabel: string;
    urlPlaceholder: string;
    urlSubmit: string;
    urlPaste: string;
    urlResolving: string;
    noWatermarkBadge: string;
    slideLabel: string;
  };
  compare: {
    original: string;
    glyphOutput: string;
    dragHint: string;
  };
  matrix: {
    title: string;
    subtitle: string;
    copyText: string;
    downloadTxt: string;
    downloadSvg: string;
    topGlyphs: string;
    activeCells: string;
  };
  common: {
    auto: string;
    off: string;
    on: string;
    contain: string;
    cover: string;
    compact: string;
    balanced: string;
    wide: string;
    sourceColor: string;
    decompflowColor: string;
    cyanColor: string;
    matrixColor: string;
    monoColor: string;
    customColor: string;
  };
}

const ru: Dictionary = {
  brandName: "GlyphFlow",
  brandSubtitle: "Студия крупных цифр и символов",
  landing: {
    nav: {
      features: "Возможности",
      engine: "Алгоритм",
      sources: "Источники",
      openStudio: "Открыть студию",
      backHome: "На главную",
    },
    hero: {
      badge: "Video & Image → Large Digits & Symbols",
      titleLine1: "Крупные цифры и символы.",
      titleLine2: "Точный силуэт любого медиа.",
      subtitle:
        "Превращайте видео, фото, GIF, камеру и ссылки из соцсетей без водяных знаков в крупную типографическую графику (10–48px) с сохранением контуров и деталей изображения.",
      ctaStudio: "Открыть студию",
      ctaEngine: "Как работает движок",
      quickUrlPlaceholder: "Вставьте ссылку TikTok / Instagram / YouTube и сразу откройте в студии...",
      quickUrlBtn: "Рендерить",
      livePreviewLabel: "Живое превью движка",
      openInStudio: "Открыть сцену в студии",
    },
    features: {
      heading: "Архитектура крупного силуэта",
      subheading:
        "Обычный ASCII-рендер размывает границы при большом кегле. GlyphFlow анализирует структуру кадра на суб-уровне.",
      items: [
        {
          code: "01 / SHAPE MATCH 3×3",
          title: "Крупный кегль без ступенек",
          desc: "Каждая ячейка сэмплируется в сетке 3×3 и сопоставляется с матрицей штрихов цифр 0–9 и символов, повторяя точные изгибы силуэта.",
          meta: "10px — 48px",
        },
        {
          code: "02 / PICTURE & EDGES",
          title: "Прорисовка картинки и контуров",
          desc: "Градиентный детектор (gx, gy) подчёркивает границы символами -/|\\, а режим Detail Mix переносит цвет и светотень внутрь крупных знаков.",
          meta: "Sub-glyph color",
        },
        {
          code: "03 / NO-WATERMARK LINKS",
          title: "Ссылки из соцсетей без водяных знаков",
          desc: "Встроенный локальный прокси извлекает чистые потоки из TikTok, Instagram, YouTube, X, Pinterest, Reddit и прямых CDN-ссылок без CORS.",
          meta: "TikTok · IG · YT · X",
        },
        {
          code: "04 / VECTOR & VIDEO",
          title: "Векторный и видео-экспорт",
          desc: "Сохраняйте результат в PNG, масштабируемый векторный SVG, текстовую матрицу TXT или записывайте WebM-видео со звуком прямо из браузера.",
          meta: "PNG · SVG · TXT · WebM",
        },
      ],
    },
    pipeline: {
      heading: "Пайплайн обработки кадра",
      subheading: "Полный цикл в реальном времени до 60 FPS прямо в браузере.",
      steps: [
        {
          num: "01",
          title: "Загрузка или URL",
          desc: "Drag & Drop видео/фото, веб-камера или ссылка из соцсети без водяного знака.",
        },
        {
          num: "02",
          title: "Изоляция и 3×3 сэмплинг",
          desc: "Автоматическое отделение однотонного фона, авто-инверсия и суб-пиксельная карта яркости.",
        },
        {
          num: "03",
          title: "Подбор цифр и контуров",
          desc: "Сравнение локальной геометрии с атласом глифов, слэши границ и цветокоррекция.",
        },
        {
          num: "04",
          title: "Композитинг и экспорт",
          desc: "Сравнение до/после, копирование матрицы текста и выгрузка в PNG, SVG или видео.",
        },
      ],
    },
    sources: {
      heading: "Совместимые источники и форматы",
      subheading: "Работает с локальными файлами, потоками камеры и публичными ссылками.",
      inputsTitle: "Входные источники",
      outputsTitle: "Экспорт результата",
      inputs: [
        "Видео: MP4, WebM, MOV, M4V",
        "Изображения: PNG, JPG, WebP, GIF",
        "TikTok (видео без водяного знака и фото)",
        "YouTube / Shorts, Instagram, X, Reddit, Pinterest",
        "Живой поток с веб-камеры",
      ],
      outputs: [
        "PNG-снимок в полном разрешении (1280×720)",
        "Векторный SVG с цветными глифами",
        "Текстовая матрица .TXT и копирование в буфер",
        "Запись видеопотока .WebM с аудиодорожкой",
      ],
    },
    footerCta: {
      title: "Перейти в рабочую студию",
      subtitle: "Загрузите видео, картинку или вставьте ссылку — движок уже готов.",
      button: "Открыть GlyphFlow Studio",
      footnote: "GlyphFlow Studio — локальная обработка медиа и крупная символьная графика.",
    },
  },
  nav: {
    stage: "Сцена",
    compare: "Сравнение",
    matrix: "Матрица",
    loadMedia: "Загрузить видео / фото",
    webcam: "Камера",
    stopWebcam: "Стоп камера",
    fullscreen: "На весь экран",
    exitFullscreen: "Выйти (Esc)",
    ready: "готов",
    rendering: "рендер",
    recording: "запись видео",
  },
  sidebar: {
    presetsTitle: "Быстрые пресеты",
    sourceTitle: "Источник медиа",
    demoScenes: "Демо-силуэты",
    uploadFile: "Выбрать видео / GIF / фото",
    typographyTitle: "Крупные цифры и символы",
    silhouetteTitle: "Силуэт и детализация",
    colorTitle: "Палитра и свечение",
    fontSize: "Размер символов",
    charset: "Набор символов",
    customChars: "Свои символы",
    spacing: "Плотность сетки",
    fitMode: "Масштаб кадра",
    shapeMatch: "Точность силуэта (3×3)",
    detailMix: "Прорисовка картинки",
    threshold: "Порог фона",
    contrast: "Контрастность",
    gamma: "Гамма / Яркость",
    edgeSlashes: "Контурные слэши (-/|\\)",
    edgeThreshold: "Чувствительность границ",
    edgeBoost: "Подсветка силуэта",
    invertMode: "Инверсия светлого фона",
    isolateBg: "Изоляция однотонного фона",
    colorMode: "Режим цвета",
    bgColor: "Цвет фона",
    glow: "Неоновое свечение (Bloom)",
    underlay: "Подложка силуэта",
    quantize4Bit: "4-bit палитра (как в CLI)",
    resetDefaults: "Сбросить настройки",
  },
  presets: {
    largeSilhouette: "Крупный силуэт",
    cinemaDetail: "Кино-детали",
    decompflowAmber: "Оранж стиль",
    binaryMatrix: "Бинарный код",
    neonOutline: "Контур линий",
  },
  demos: {
    dancer: "Танцор",
    cybercore: "Кибер-ядро",
    eclipse: "Затмение",
    portrait: "Портрет",
  },
  dock: {
    play: "Воспроизвести",
    pause: "Пауза",
    restart: "В начало (Space)",
    exportPng: "PNG кадр",
    exportSvg: "SVG вектор",
    exportTxt: "TXT матрица",
    exportVideo: "Запись видео",
    stopExportVideo: "Стоп и скачать",
    copyMatrix: "Копировать текст",
    copied: "Скопировано!",
    dropHint: "Перетащите видео, GIF или картинку сюда",
    dropSubhint: "MP4, WebM, MOV, GIF, PNG, JPG, WebP — обработка прямо в браузере",
    glyphSizeLabel: "Кегль",
    gridLabel: "Сетка",
    urlPlaceholder: "URL видео или фото (TikTok, IG, YT, X)...",
    urlSubmit: "Открыть",
    urlPaste: "Вставить",
    urlResolving: "Загрузка...",
    noWatermarkBadge: "Без водяного знака",
    slideLabel: "Слайд",
  },
  compare: {
    original: "Оригинал",
    glyphOutput: "Цифры и символы",
    dragHint: "Потяните разделитель влево или вправо",
  },
  matrix: {
    title: "Текстовая матрица кадра",
    subtitle: "Живой снимок сетки цифр и символов с распределением глифов",
    copyText: "Копировать текст",
    downloadTxt: "Скачать .TXT",
    downloadSvg: "Скачать .SVG",
    topGlyphs: "Частые символы",
    activeCells: "Активных ячеек",
  },
  common: {
    auto: "Авто",
    off: "Выкл",
    on: "Вкл",
    contain: "Вписать",
    cover: "Заполнить",
    compact: "Плотно",
    balanced: "Баланс",
    wide: "Широко",
    sourceColor: "Цвет видео/фото",
    decompflowColor: "DecompFlow Оранж",
    cyanColor: "Кибер Циан",
    matrixColor: "Изумруд Сигнал",
    monoColor: "Монохром",
    customColor: "Свой цвет",
  },
};

const en: Dictionary = {
  brandName: "GlyphFlow",
  brandSubtitle: "Large Digit & Symbol Studio",
  landing: {
    nav: {
      features: "Features",
      engine: "Pipeline",
      sources: "Sources",
      openStudio: "Open Studio",
      backHome: "Overview",
    },
    hero: {
      badge: "Video & Image → Large Digits & Symbols",
      titleLine1: "Large digits & symbols.",
      titleLine2: "Sharp silhouettes of any media.",
      subtitle:
        "Turn videos, photos, GIFs, webcam feeds, and watermark-free social links into bold typographic art (10–48px) that preserves crisp outlines and picture detail.",
      ctaStudio: "Launch Studio",
      ctaEngine: "How It Works",
      quickUrlPlaceholder: "Paste a TikTok / Instagram / YouTube link to open directly in Studio...",
      quickUrlBtn: "Render",
      livePreviewLabel: "Live Engine Preview",
      openInStudio: "Open in Studio",
    },
    features: {
      heading: "Built for large-scale legibility",
      subheading:
        "Standard ASCII grids break down at large font sizes. GlyphFlow evaluates sub-cell structure to keep silhouettes unmistakable.",
      items: [
        {
          code: "01 / SHAPE MATCH 3×3",
          title: "Large Glyphs Without Stair-Stepping",
          desc: "Each cell is sampled on a 3×3 sub-grid and matched against the stroke geometry of digits 0–9 and symbols so curves stay smooth.",
          meta: "10px — 48px",
        },
        {
          code: "02 / PICTURE & EDGES",
          title: "Picture Detail & Contour Detection",
          desc: "Gradient detection (gx, gy) sharpens borders with -/|\\ slashes while Detail Mix projects source colors and shading inside large glyphs.",
          meta: "Sub-glyph color",
        },
        {
          code: "03 / NO-WATERMARK LINKS",
          title: "Watermark-Free Social Media Links",
          desc: "Built-in local resolver extracts clean streams from TikTok, Instagram, YouTube, X, Pinterest, Reddit, and direct CDN URLs without CORS errors.",
          meta: "TikTok · IG · YT · X",
        },
        {
          code: "04 / VECTOR & VIDEO",
          title: "Vector, Text & Video Export",
          desc: "Export full-resolution PNG stills, scalable SVG vector grids, plain TXT character art, or WebM recordings with audio.",
          meta: "PNG · SVG · TXT · WebM",
        },
      ],
    },
    pipeline: {
      heading: "Frame Processing Pipeline",
      subheading: "Real-time execution up to 60 FPS directly in the browser.",
      steps: [
        {
          num: "01",
          title: "Ingest or URL",
          desc: "Drop local video/images, enable webcam, or paste a watermark-free social link.",
        },
        {
          num: "02",
          title: "Isolation & 3×3 Sampling",
          desc: "Automatic uniform background isolation, auto-invert, and sub-cell luminance mapping.",
        },
        {
          num: "03",
          title: "Shape & Edge Selection",
          desc: "Matches local geometry to the pre-baked glyph atlas with contour slashes and color mapping.",
        },
        {
          num: "04",
          title: "Inspect & Export",
          desc: "Interactive split comparison, live character matrix, and PNG / SVG / TXT / WebM output.",
        },
      ],
    },
    sources: {
      heading: "Supported Sources & Exports",
      subheading: "Works with local files, camera streams, and public social links.",
      inputsTitle: "Media Inputs",
      outputsTitle: "Export Formats",
      inputs: [
        "Video: MP4, WebM, MOV, M4V",
        "Images: PNG, JPG, WebP, GIF",
        "TikTok (watermark-free video & slideshows)",
        "YouTube / Shorts, Instagram, X, Reddit, Pinterest",
        "Live Webcam stream",
      ],
      outputs: [
        "Full-resolution PNG still (1280×720)",
        "Scalable color vector SVG",
        "Raw .TXT matrix & clipboard copy",
        "Browser-recorded .WebM video with audio",
      ],
    },
    footerCta: {
      title: "Ready to open the Studio",
      subtitle: "Load any footage, photo, or social link — everything runs live.",
      button: "Open GlyphFlow Studio",
      footnote: "GlyphFlow Studio — real-time large digit & symbol media workstation.",
    },
  },
  nav: {
    stage: "Stage",
    compare: "Split Compare",
    matrix: "Matrix",
    loadMedia: "Load Video / Photo",
    webcam: "Webcam",
    stopWebcam: "Stop Cam",
    fullscreen: "Fullscreen",
    exitFullscreen: "Exit (Esc)",
    ready: "ready",
    rendering: "live",
    recording: "recording",
  },
  sidebar: {
    presetsTitle: "Quick Presets",
    sourceTitle: "Media Source",
    demoScenes: "Demo Silhouettes",
    uploadFile: "Pick Video / GIF / Image",
    typographyTitle: "Large Digits & Symbols",
    silhouetteTitle: "Silhouette & Picture Detail",
    colorTitle: "Palette & Bloom",
    fontSize: "Glyph Size",
    charset: "Glyph Charset",
    customChars: "Custom Characters",
    spacing: "Grid Density",
    fitMode: "Frame Fit",
    shapeMatch: "Silhouette Shape Match (3×3)",
    detailMix: "Picture Detail Mix",
    threshold: "Background Cutoff",
    contrast: "Contrast",
    gamma: "Gamma / Gain",
    edgeSlashes: "Contour Edge Slashes (-/|\\)",
    edgeThreshold: "Edge Sensitivity",
    edgeBoost: "Silhouette Edge Glow",
    invertMode: "Bright BG Invert",
    isolateBg: "Isolate Uniform BG",
    colorMode: "Color Mode",
    bgColor: "Background",
    glow: "Pyramid Bloom Glow",
    underlay: "Silhouette Ghost Underlay",
    quantize4Bit: "4-bit Quantized Color",
    resetDefaults: "Reset Defaults",
  },
  presets: {
    largeSilhouette: "Large Silhouette",
    cinemaDetail: "Cinema Detail",
    decompflowAmber: "Amber Style",
    binaryMatrix: "Binary Code",
    neonOutline: "Contour Line",
  },
  demos: {
    dancer: "Dancer",
    cybercore: "Cyber Core",
    eclipse: "Eclipse",
    portrait: "Portrait",
  },
  dock: {
    play: "Play",
    pause: "Pause",
    restart: "Restart (Space)",
    exportPng: "PNG Still",
    exportSvg: "SVG Vector",
    exportTxt: "TXT Grid",
    exportVideo: "Export Video",
    stopExportVideo: "Stop & Save",
    copyMatrix: "Copy Text",
    copied: "Copied!",
    dropHint: "Drop any video, GIF or image here",
    dropSubhint: "MP4, WebM, MOV, GIF, PNG, JPG, WebP — 100% local in-browser",
    glyphSizeLabel: "Glyph",
    gridLabel: "Grid",
    urlPlaceholder: "Paste video or image URL (TikTok, IG, YT, X)...",
    urlSubmit: "Load",
    urlPaste: "Paste",
    urlResolving: "Resolving...",
    noWatermarkBadge: "No Watermark",
    slideLabel: "Item",
  },
  compare: {
    original: "Original Media",
    glyphOutput: "Digits & Symbols",
    dragHint: "Drag divider left or right to inspect silhouette fidelity",
  },
  matrix: {
    title: "Live Character Matrix",
    subtitle: "Current frame digit & symbol grid with glyph distribution telemetry",
    copyText: "Copy Text",
    downloadTxt: "Download .TXT",
    downloadSvg: "Download .SVG",
    topGlyphs: "Dominant Glyphs",
    activeCells: "Active Cells",
  },
  common: {
    auto: "Auto",
    off: "Off",
    on: "On",
    contain: "Contain",
    cover: "Cover",
    compact: "Compact",
    balanced: "Balanced",
    wide: "Wide",
    sourceColor: "Source RGB",
    decompflowColor: "DecompFlow Orange",
    cyanColor: "Cyber Cyan",
    matrixColor: "Emerald Matrix",
    monoColor: "Monochrome",
    customColor: "Custom Tint",
  },
};

export function getDictionary(lang: Language): Dictionary {
  return lang === "ru" ? ru : en;
}
