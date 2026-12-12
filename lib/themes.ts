import type { ThemeId } from "./types";

export interface AppTheme {
  id: ThemeId;
  name: string;
  shortName: string;
  isDark: boolean;
  pageBg: string;
  surfaceBg: string;
  surfaceElevated: string;
  surfaceHover: string;
  border: string;
  borderStrong: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentHover: string;
  accentSoft: string;
  accentText: string;
  danger: string;
  dangerSoft: string;
  boardFrame: string;
  boardFrameBorder: string;
  boardShadow: string;
  lightSquare: string;
  darkSquare: string;
  lightCoord: string;
  darkCoord: string;
  selectedSquare: string;
  lastMoveLight: string;
  lastMoveDark: string;
  hintSquare: string;
  hintArrow: string;
  legalDot: string;
  legalCaptureRing: string;
  checkGlow: string;
  clockActiveBg: string;
  clockActiveText: string;
  clockIdleBg: string;
  clockIdleText: string;
  swatch: [string, string, string];
  backdropBlur?: boolean;
}

export const THEMES: Record<ThemeId, AppTheme> = {
  walnut: {
    id: "walnut",
    name: "Walnut & Brass",
    shortName: "Walnut",
    isDark: true,
    pageBg:
      "radial-gradient(circle at 20% 15%, #2f1f14 0%, #1a110b 52%, #110b07 100%)",
    surfaceBg: "rgba(37, 25, 17, 0.92)",
    surfaceElevated: "rgba(52, 35, 24, 0.94)",
    surfaceHover: "rgba(74, 50, 34, 0.85)",
    border: "rgba(212, 162, 76, 0.18)",
    borderStrong: "rgba(212, 162, 76, 0.38)",
    textPrimary: "#f7efe1",
    textSecondary: "#d2bfa2",
    textMuted: "#988267",
    accent: "#d4a24c",
    accentHover: "#e2b45e",
    accentSoft: "rgba(212, 162, 76, 0.16)",
    accentText: "#1a110b",
    danger: "#ef4444",
    dangerSoft: "rgba(239, 68, 68, 0.18)",
    boardFrame: "linear-gradient(145deg, #4b301d 0%, #2c1a0f 100%)",
    boardFrameBorder: "rgba(212, 162, 76, 0.42)",
    boardShadow:
      "0 24px 60px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(212, 162, 76, 0.22)",
    lightSquare: "#f0dfc4",
    darkSquare: "#96613d",
    lightCoord: "#855231",
    darkCoord: "#f0dfc4",
    selectedSquare: "rgba(212, 162, 76, 0.56)",
    lastMoveLight: "rgba(230, 184, 72, 0.45)",
    lastMoveDark: "rgba(230, 184, 72, 0.42)",
    hintSquare: "rgba(56, 189, 248, 0.42)",
    hintArrow: "rgba(212, 162, 76, 0.88)",
    legalDot: "rgba(42, 24, 12, 0.28)",
    legalCaptureRing: "rgba(42, 24, 12, 0.34)",
    checkGlow: "rgba(225, 29, 48, 0.78)",
    clockActiveBg: "#d4a24c",
    clockActiveText: "#1a110b",
    clockIdleBg: "rgba(24, 15, 10, 0.72)",
    clockIdleText: "#cbb89d",
    swatch: ["#f0dfc4", "#96613d", "#d4a24c"],
  },

  emerald: {
    id: "emerald",
    name: "Emerald Club",
    shortName: "Emerald",
    isDark: true,
    pageBg:
      "radial-gradient(circle at 25% 12%, #1d2822 0%, #131815 55%, #0d110f 100%)",
    surfaceBg: "rgba(27, 35, 30, 0.94)",
    surfaceElevated: "rgba(37, 48, 41, 0.95)",
    surfaceHover: "rgba(50, 66, 56, 0.9)",
    border: "rgba(130, 179, 114, 0.16)",
    borderStrong: "rgba(130, 179, 114, 0.36)",
    textPrimary: "#f2f5f0",
    textSecondary: "#b8c7b7",
    textMuted: "#7d907e",
    accent: "#58b368",
    accentHover: "#6bc57a",
    accentSoft: "rgba(88, 179, 104, 0.16)",
    accentText: "#0b140d",
    danger: "#f87171",
    dangerSoft: "rgba(248, 113, 113, 0.18)",
    boardFrame: "linear-gradient(145deg, #2b382e 0%, #1a231c 100%)",
    boardFrameBorder: "rgba(118, 150, 86, 0.4)",
    boardShadow:
      "0 24px 60px rgba(0, 0, 0, 0.58), 0 0 0 1px rgba(118, 150, 86, 0.2)",
    lightSquare: "#eeeed2",
    darkSquare: "#769656",
    lightCoord: "#5e7a42",
    darkCoord: "#eeeed2",
    selectedSquare: "rgba(246, 246, 105, 0.62)",
    lastMoveLight: "rgba(245, 246, 130, 0.52)",
    lastMoveDark: "rgba(186, 202, 43, 0.56)",
    hintSquare: "rgba(56, 189, 248, 0.45)",
    hintArrow: "rgba(250, 204, 21, 0.88)",
    legalDot: "rgba(20, 34, 18, 0.25)",
    legalCaptureRing: "rgba(20, 34, 18, 0.32)",
    checkGlow: "rgba(239, 68, 68, 0.82)",
    clockActiveBg: "#58b368",
    clockActiveText: "#0b140d",
    clockIdleBg: "rgba(15, 21, 17, 0.72)",
    clockIdleText: "#adc0ae",
    swatch: ["#eeeed2", "#769656", "#58b368"],
  },

  obsidian: {
    id: "obsidian",
    name: "Midnight Obsidian",
    shortName: "Obsidian",
    isDark: true,
    pageBg:
      "radial-gradient(circle at 18% 12%, #1d2445 0%, #0d1020 50%, #070912 100%)",
    surfaceBg: "rgba(19, 25, 44, 0.78)",
    surfaceElevated: "rgba(30, 39, 66, 0.84)",
    surfaceHover: "rgba(44, 57, 94, 0.82)",
    border: "rgba(129, 140, 248, 0.18)",
    borderStrong: "rgba(129, 140, 248, 0.4)",
    textPrimary: "#f1f5f9",
    textSecondary: "#b4c0d9",
    textMuted: "#7382a3",
    accent: "#818cf8",
    accentHover: "#99a3fb",
    accentSoft: "rgba(129, 140, 248, 0.18)",
    accentText: "#090c1a",
    danger: "#fb7185",
    dangerSoft: "rgba(251, 113, 133, 0.18)",
    boardFrame: "linear-gradient(145deg, #222b49 0%, #12172b 100%)",
    boardFrameBorder: "rgba(129, 140, 248, 0.34)",
    boardShadow:
      "0 26px 64px rgba(3, 5, 16, 0.72), 0 0 36px rgba(99, 102, 241, 0.14)",
    lightSquare: "#c7d2e6",
    darkSquare: "#4d5d82",
    lightCoord: "#3f4f73",
    darkCoord: "#d7e0f2",
    selectedSquare: "rgba(129, 140, 248, 0.56)",
    lastMoveLight: "rgba(129, 140, 248, 0.38)",
    lastMoveDark: "rgba(165, 180, 252, 0.36)",
    hintSquare: "rgba(52, 211, 153, 0.44)",
    hintArrow: "rgba(129, 140, 248, 0.9)",
    legalDot: "rgba(15, 23, 42, 0.3)",
    legalCaptureRing: "rgba(15, 23, 42, 0.38)",
    checkGlow: "rgba(244, 63, 94, 0.85)",
    clockActiveBg: "#818cf8",
    clockActiveText: "#090c1a",
    clockIdleBg: "rgba(11, 15, 29, 0.78)",
    clockIdleText: "#a5b4cf",
    swatch: ["#c7d2e6", "#4d5d82", "#818cf8"],
    backdropBlur: true,
  },

  cyberpunk: {
    id: "cyberpunk",
    name: "Cyberpunk Neon",
    shortName: "Cyber",
    isDark: true,
    pageBg:
      "radial-gradient(circle at 18% 15%, #1c1038 0%, #090614 52%, #04030a 100%)",
    surfaceBg: "rgba(16, 11, 32, 0.86)",
    surfaceElevated: "rgba(27, 19, 52, 0.9)",
    surfaceHover: "rgba(42, 28, 76, 0.9)",
    border: "rgba(0, 245, 212, 0.2)",
    borderStrong: "rgba(255, 46, 151, 0.48)",
    textPrimary: "#f0fdff",
    textSecondary: "#b8b4dc",
    textMuted: "#7973a6",
    accent: "#00f5d4",
    accentHover: "#48ffe7",
    accentSoft: "rgba(0, 245, 212, 0.14)",
    accentText: "#05040d",
    danger: "#ff2e97",
    dangerSoft: "rgba(255, 46, 151, 0.2)",
    boardFrame: "linear-gradient(145deg, #211542 0%, #100921 100%)",
    boardFrameBorder: "rgba(0, 245, 212, 0.48)",
    boardShadow:
      "0 24px 60px rgba(0, 0, 0, 0.8), 0 0 28px rgba(0, 245, 212, 0.18), 0 0 50px rgba(255, 46, 151, 0.12)",
    lightSquare: "#342d59",
    darkSquare: "#181330",
    lightCoord: "#00f5d4",
    darkCoord: "#ff66b5",
    selectedSquare: "rgba(0, 245, 212, 0.36)",
    lastMoveLight: "rgba(255, 46, 151, 0.35)",
    lastMoveDark: "rgba(255, 46, 151, 0.38)",
    hintSquare: "rgba(0, 245, 212, 0.42)",
    hintArrow: "rgba(0, 245, 212, 0.92)",
    legalDot: "rgba(0, 245, 212, 0.55)",
    legalCaptureRing: "rgba(255, 46, 151, 0.72)",
    checkGlow: "rgba(255, 32, 110, 0.92)",
    clockActiveBg: "#00f5d4",
    clockActiveText: "#070512",
    clockIdleBg: "rgba(10, 7, 22, 0.82)",
    clockIdleText: "#9f99c7",
    swatch: ["#342d59", "#181330", "#00f5d4"],
    backdropBlur: true,
  },

  matcha: {
    id: "matcha",
    name: "Matcha & Sakura",
    shortName: "Matcha",
    isDark: false,
    pageBg:
      "radial-gradient(circle at 20% 10%, #faf7f0 0%, #f1ece1 55%, #e8e1d3 100%)",
    surfaceBg: "rgba(252, 250, 245, 0.92)",
    surfaceElevated: "rgba(244, 239, 228, 0.96)",
    surfaceHover: "rgba(233, 226, 211, 0.95)",
    border: "rgba(92, 124, 84, 0.18)",
    borderStrong: "rgba(92, 124, 84, 0.38)",
    textPrimary: "#272c24",
    textSecondary: "#556051",
    textMuted: "#848e7e",
    accent: "#5b7f53",
    accentHover: "#4d6d46",
    accentSoft: "rgba(91, 127, 83, 0.14)",
    accentText: "#faf8f2",
    danger: "#c95b6c",
    dangerSoft: "rgba(201, 91, 108, 0.15)",
    boardFrame: "linear-gradient(145deg, #d7cbb8 0%, #bfb19a 100%)",
    boardFrameBorder: "rgba(91, 127, 83, 0.34)",
    boardShadow:
      "0 20px 50px rgba(55, 52, 40, 0.18), 0 0 0 1px rgba(91, 127, 83, 0.16)",
    lightSquare: "#f6f2e8",
    darkSquare: "#9bb18f",
    lightCoord: "#6c8462",
    darkCoord: "#f6f2e8",
    selectedSquare: "rgba(218, 130, 147, 0.45)",
    lastMoveLight: "rgba(218, 130, 147, 0.3)",
    lastMoveDark: "rgba(218, 130, 147, 0.38)",
    hintSquare: "rgba(91, 127, 83, 0.38)",
    hintArrow: "rgba(201, 91, 108, 0.85)",
    legalDot: "rgba(39, 44, 36, 0.24)",
    legalCaptureRing: "rgba(201, 91, 108, 0.55)",
    checkGlow: "rgba(220, 62, 85, 0.72)",
    clockActiveBg: "#5b7f53",
    clockActiveText: "#faf8f2",
    clockIdleBg: "rgba(235, 229, 216, 0.9)",
    clockIdleText: "#556051",
    swatch: ["#f6f2e8", "#9bb18f", "#d4838f"],
  },

  nordic: {
    id: "nordic",
    name: "Nordic Frost",
    shortName: "Nordic",
    isDark: false,
    pageBg:
      "radial-gradient(circle at 22% 10%, #f2f7fc 0%, #e4edf6 52%, #d4e1ee 100%)",
    surfaceBg: "rgba(248, 251, 255, 0.9)",
    surfaceElevated: "rgba(235, 243, 251, 0.95)",
    surfaceHover: "rgba(221, 234, 247, 0.95)",
    border: "rgba(59, 110, 165, 0.18)",
    borderStrong: "rgba(37, 99, 235, 0.36)",
    textPrimary: "#132236",
    textSecondary: "#415975",
    textMuted: "#748ca8",
    accent: "#2563eb",
    accentHover: "#1d4ed8",
    accentSoft: "rgba(37, 99, 235, 0.12)",
    accentText: "#f8fbff",
    danger: "#dc2626",
    dangerSoft: "rgba(220, 38, 38, 0.12)",
    boardFrame: "linear-gradient(145deg, #c2d4e6 0%, #9db5cd 100%)",
    boardFrameBorder: "rgba(37, 99, 235, 0.28)",
    boardShadow:
      "0 22px 52px rgba(19, 34, 54, 0.16), 0 0 0 1px rgba(59, 110, 165, 0.18)",
    lightSquare: "#edf4fa",
    darkSquare: "#7b9bb8",
    lightCoord: "#537494",
    darkCoord: "#edf4fa",
    selectedSquare: "rgba(37, 99, 235, 0.34)",
    lastMoveLight: "rgba(56, 189, 248, 0.34)",
    lastMoveDark: "rgba(56, 189, 248, 0.38)",
    hintSquare: "rgba(37, 99, 235, 0.38)",
    hintArrow: "rgba(37, 99, 235, 0.85)",
    legalDot: "rgba(19, 34, 54, 0.25)",
    legalCaptureRing: "rgba(37, 99, 235, 0.45)",
    checkGlow: "rgba(225, 29, 72, 0.72)",
    clockActiveBg: "#2563eb",
    clockActiveText: "#f8fbff",
    clockIdleBg: "rgba(223, 234, 245, 0.92)",
    clockIdleText: "#415975",
    swatch: ["#edf4fa", "#7b9bb8", "#2563eb"],
  },
};

export const THEME_LIST: AppTheme[] = [
  THEMES.walnut,
  THEMES.emerald,
  THEMES.obsidian,
  THEMES.cyberpunk,
  THEMES.matcha,
  THEMES.nordic,
];
