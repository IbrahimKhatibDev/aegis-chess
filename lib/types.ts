import type { Color, PieceSymbol, Square } from "chess.js";

export type GameMode = "ai" | "pvp" | "online";

export type OnlineRole = "host" | "guest";

export type OnlineStatus =
  | "idle"
  | "creating"
  | "waiting"
  | "joining"
  | "connected"
  | "disconnected"
  | "error";

export type AIDifficulty =
  | "beginner"
  | "casual"
  | "intermediate"
  | "club"
  | "master"
  | "grandmaster";

export type SideChoice = "w" | "b" | "random";

export type TimeControlId =
  | "untimed"
  | "bullet_1_0"
  | "blitz_3_2"
  | "blitz_5_0"
  | "rapid_10_0";

export interface TimeControl {
  id: TimeControlId;
  label: string;
  shortLabel: string;
  category: string;
  initialMs: number;
  incrementMs: number;
}

export const TIME_CONTROLS: TimeControl[] = [
  {
    id: "untimed",
    label: "Untimed",
    shortLabel: "∞",
    category: "Casual",
    initialMs: 0,
    incrementMs: 0,
  },
  {
    id: "bullet_1_0",
    label: "1 + 0",
    shortLabel: "1+0",
    category: "Bullet",
    initialMs: 60_000,
    incrementMs: 0,
  },
  {
    id: "blitz_3_2",
    label: "3 + 2",
    shortLabel: "3+2",
    category: "Blitz",
    initialMs: 180_000,
    incrementMs: 2_000,
  },
  {
    id: "blitz_5_0",
    label: "5 + 0",
    shortLabel: "5+0",
    category: "Blitz",
    initialMs: 300_000,
    incrementMs: 0,
  },
  {
    id: "rapid_10_0",
    label: "10 + 0",
    shortLabel: "10+0",
    category: "Rapid",
    initialMs: 600_000,
    incrementMs: 0,
  },
];

export const DIFFICULTY_META: Record<
  AIDifficulty,
  { label: string; rating: string; description: string }
> = {
  beginner: {
    label: "Beginner",
    rating: "~800",
    description: "Forgiving play with human-like mistakes",
  },
  casual: {
    label: "Casual",
    rating: "~1200",
    description: "Spots basic tactics with human inaccuracies",
  },
  intermediate: {
    label: "Intermediate",
    rating: "~1500",
    description: "Solid openings and sharp 2-move tactics",
  },
  club: {
    label: "Club",
    rating: "~1800",
    description: "Strong positional and tactical club play",
  },
  master: {
    label: "Master",
    rating: "~2200",
    description: "Master-level calculation and endgames",
  },
  grandmaster: {
    label: "Grandmaster",
    rating: "~2600+",
    description: "Full-strength Stockfish NNUE engine",
  },
};

export type PieceSetId = "classic" | "minimal" | "neon" | "pixel";

export type ThemeId =
  | "walnut"
  | "emerald"
  | "obsidian"
  | "cyberpunk"
  | "matcha"
  | "nordic";

export interface GameConfig {
  mode: GameMode;
  sideChoice: SideChoice;
  humanColor: Color;
  difficulty: AIDifficulty;
  timeControlId: TimeControlId;
  autoFlip: boolean;
}

export interface GameOverState {
  winner: Color | "draw";
  reason:
    | "Checkmate"
    | "Stalemate"
    | "Threefold Repetition"
    | "50-Move Rule"
    | "Insufficient Material"
    | "Time Out"
    | "Resignation"
    | "Mutual Agreement"
    | "Draw";
  detail: string;
}

export interface MoveRecord {
  san: string;
  from: Square;
  to: Square;
  color: Color;
  piece: PieceSymbol;
  captured?: PieceSymbol;
  promotion?: PieceSymbol;
  fenAfter: string;
  isCheck: boolean;
  isCheckmate: boolean;
  isCastle: boolean;
}

export interface HintMove {
  from: Square;
  to: Square;
  san: string;
}

export interface StoredPreferences {
  themeId: ThemeId;
  pieceSetId: PieceSetId;
  soundEnabled: boolean;
  showCoordinates: boolean;
  autoFlip: boolean;
  undoResetsTime: boolean;
}

export function getTimeControl(id: TimeControlId): TimeControl {
  return TIME_CONTROLS.find((tc) => tc.id === id) ?? TIME_CONTROLS[3];
}
