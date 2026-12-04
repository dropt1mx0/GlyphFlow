import { CharsetPreset } from "../types";

export const CHARSET_PRESETS: CharsetPreset[] = [
  {
    id: "digits-symbols",
    labelRu: "Цифры + Символы (Силуэт)",
    labelEn: "Digits + Symbols (Silhouette)",
    chars: ".:-=+*~^<>1723546908%#$@",
    edgeChars: "-/|\\",
    descriptionRu: "Крупные цифры 0–9 и структурные символы для точного контура",
    descriptionEn: "Large digits 0–9 paired with structural symbols for crisp contours",
  },
  {
    id: "pure-digits",
    labelRu: "Только цифры (0–9)",
    labelEn: "Digits Only (0–9)",
    chars: ".:1723546908",
    edgeChars: "-1|7",
    descriptionRu: "Выразительная числовая матрица по возрастанию визуальной плотности",
    descriptionEn: "Numeric matrix sorted strictly by optical ink weight",
  },
  {
    id: "binary-telemetry",
    labelRu: "Бинарный код (0 / 1 + Знаки)",
    labelEn: "Binary Telemetry (0 / 1 + Tech)",
    chars: ".:-+~=/\\|107498%#@",
    edgeChars: "-/|\\",
    descriptionRu: "Телеметрия DecompFlow: нули, единицы, слэши и операторы",
    descriptionEn: "DecompFlow telemetry look with 0/1, slashes, and operators",
  },
  {
    id: "cyber-symbols",
    labelRu: "Символы и операторы",
    labelEn: "Symbols & Operators",
    chars: "·:;!~+-=*/\\|<>?^%&#$@",
    edgeChars: "-/|\\",
    descriptionRu: "Высококонтрастная графика из пунктуации, стрелок и спецсимволов",
    descriptionEn: "High-contrast ASCII/symbol typography without digits",
  },
  {
    id: "custom",
    labelRu: "Свой набор символов",
    labelEn: "Custom Charset",
    chars: ".:-=+*1723546908%#$@",
    edgeChars: "-/|\\",
    descriptionRu: "Любые цифры и символы на ваш выбор",
    descriptionEn: "Define your own sequence of digits and symbols",
  },
];

export const BG_SWATCHES = [
  { label: "Obsidian", hex: "#09090b" },
  { label: "DecompFlow", hex: "#131418" },
  { label: "Pure Black", hex: "#000000" },
  { label: "Deep Navy", hex: "#0a1026" },
  { label: "Ember Dark", hex: "#180d07" },
];
