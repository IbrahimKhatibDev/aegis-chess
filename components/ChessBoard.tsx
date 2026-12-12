"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Chess, type Color, type PieceSymbol, type Square } from "chess.js";
import { Pause, Play, RotateCcw } from "lucide-react";
import type { AppTheme } from "@/lib/themes";
import type { HintMove, PieceSetId } from "@/lib/types";
import { PieceIcon } from "./PieceIcons";

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;
const RANKS = ["8", "7", "6", "5", "4", "3", "2", "1"] as const;

export interface LegalTargetInfo {
  isCapture: boolean;
  isPromotion: boolean;
}

export interface AnimatedMoveInfo {
  from: Square;
  to: Square;
  id: number;
}

interface ChessBoardProps {
  fen: string;
  orientation: Color;
  theme: AppTheme;
  pieceSet: PieceSetId;
  showCoordinates: boolean;
  interactive: boolean;
  selectedSquare: Square | null;
  legalTargets: Map<Square, LegalTargetInfo>;
  lastMove: { from: Square; to: Square } | null;
  checkSquare: Square | null;
  hintMove: HintMove | null;
  animateMove: AnimatedMoveInfo | null;
  turnAnimKey?: number;
  isPaused?: boolean;
  pausedByLabel?: string;
  pausedClocks?: { w: number; b: number } | null;
  onResume?: () => void;
  isReviewing: boolean;
  onReturnToLive: () => void;
  canPickPiece: (sq: Square) => boolean;
  onSelectSquare: (sq: Square | null) => void;
  onAttemptMove: (from: Square, to: Square, viaDrag: boolean) => boolean;
}

interface DragState {
  from: Square;
  piece: { type: PieceSymbol; color: Color };
  startX: number;
  startY: number;
  x: number;
  y: number;
  isDragging: boolean;
  overSquare: Square | null;
  wasAlreadySelected: boolean;
  squareSize: number;
}

interface BoardArrow {
  from: Square;
  to: Square;
  color: string;
}

interface BoardAnnotations {
  fen: string;
  arrows: BoardArrow[];
  highlights: Record<string, string>;
}

const EMPTY_ARROWS: BoardArrow[] = [];
const EMPTY_HIGHLIGHTS: Record<string, string> = {};

function pickRightClickColor(
  e: {
    shiftKey: boolean;
    altKey: boolean;
    ctrlKey: boolean;
    metaKey: boolean;
  },
  pieceSet: PieceSetId,
  originColor?: Color
): string {
  if (e.ctrlKey || e.metaKey) return "#ef4444"; // Red
  if (e.shiftKey) return "#22c55e"; // Green
  if (e.altKey) return "#38bdf8"; // Blue
  if (pieceSet === "neon") {
    return originColor === "b" ? "#ff2e97" : "#22d3ee";
  }
  return "#f59e0b"; // Classic amber/orange
}

function squareToVisualCoords(
  square: Square,
  orientation: Color
): { row: number; col: number } {
  const fileIdx = square.charCodeAt(0) - 97; // a=0..h=7
  const rankIdx = 8 - Number(square[1]); // 8=0..1=7
  if (orientation === "w") {
    return { row: rankIdx, col: fileIdx };
  }
  return { row: 7 - rankIdx, col: 7 - fileIdx };
}

function visualCoordsToSquare(
  row: number,
  col: number,
  orientation: Color
): Square | null {
  if (row < 0 || row > 7 || col < 0 || col > 7) return null;
  const fileIdx = orientation === "w" ? col : 7 - col;
  const rankIdx = orientation === "w" ? row : 7 - row;
  return `${FILES[fileIdx]}${RANKS[rankIdx]}` as Square;
}

/**
 * Builds a unified closed SVG path (plus centerline path) for straight, diagonal,
 * or L-shaped knight arrows in 800x800 board coordinates.
 */
function buildArrowGeometry(
  from: Square,
  to: Square,
  orientation: Color,
  opts: { shaftHalf: number; headHalf: number; headLen: number; barbDepth: number; roundedTail: boolean }
): {
  outlinePath: string;
  spinePath: string;
  startCenter: { x: number; y: number };
  isKnight: boolean;
  points: { sx: number; sy: number; ex?: number; ey?: number; nx: number; ny: number; tx: number; ty: number; ux: number; uy: number };
} | null {
  if (from === to) return null;

  const f = squareToVisualCoords(from, orientation);
  const t = squareToVisualCoords(to, orientation);
  const x1 = f.col * 100 + 50;
  const y1 = f.row * 100 + 50;
  const x2 = t.col * 100 + 50;
  const y2 = t.row * 100 + 50;

  const dc = t.col - f.col;
  const dr = t.row - f.row;
  const isKnight =
    (Math.abs(dc) === 2 && Math.abs(dr) === 1) ||
    (Math.abs(dc) === 1 && Math.abs(dr) === 2);

  const { shaftHalf: sw, headHalf: hw, headLen: hl, barbDepth, roundedTail } = opts;

  if (isKnight) {
    const ex = Math.abs(dc) === 2 ? x2 : x1;
    const ey = Math.abs(dc) === 2 ? y1 : y2;

    const u1x = Math.sign(ex - x1);
    const u1y = Math.sign(ey - y1);
    const u2x = Math.sign(x2 - ex);
    const u2y = Math.sign(y2 - ey);

    const sx = x1 + u1x * 24;
    const sy = y1 + u1y * 24;
    const tx = x2 - u2x * 6;
    const ty = y2 - u2y * 6;
    const nx = tx - u2x * hl;
    const ny = ty - u2y * hl;
    const bx = nx - u2x * barbDepth;
    const by = ny - u2y * barbDepth;

    const tailInnerX = sx + u2x * sw;
    const tailInnerY = sy + u2y * sw;
    const tailOuterX = sx - u2x * sw;
    const tailOuterY = sy - u2y * sw;

    const innerElbowX = ex - u1x * sw + u2x * sw;
    const innerElbowY = ey - u1y * sw + u2y * sw;
    const outerElbowX = ex + u1x * sw - u2x * sw;
    const outerElbowY = ey + u1y * sw - u2y * sw;

    const neckInnerX = nx - u1x * sw;
    const neckInnerY = ny - u1y * sw;
    const neckOuterX = nx + u1x * sw;
    const neckOuterY = ny + u1y * sw;

    const wingInnerX = bx - u1x * hw;
    const wingInnerY = by - u1y * hw;
    const wingOuterX = bx + u1x * hw;
    const wingOuterY = by + u1y * hw;

    // Determine arc sweep so rounded tail curves outward (away from elbow)
    const cross = u1x * u2y - u1y * u2x;
    const sweep = cross > 0 ? 1 : 0;

    const tailClose = roundedTail
      ? `A ${sw} ${sw} 0 0 ${sweep} ${tailInnerX} ${tailInnerY}`
      : `L ${tailInnerX} ${tailInnerY}`;

    const outlinePath = [
      `M ${tailInnerX} ${tailInnerY}`,
      `L ${innerElbowX} ${innerElbowY}`,
      `L ${neckInnerX} ${neckInnerY}`,
      `L ${wingInnerX} ${wingInnerY}`,
      `L ${tx} ${ty}`,
      `L ${wingOuterX} ${wingOuterY}`,
      `L ${neckOuterX} ${neckOuterY}`,
      `L ${outerElbowX} ${outerElbowY}`,
      `L ${tailOuterX} ${tailOuterY}`,
      tailClose,
      "Z",
    ].join(" ");

    const spinePath = `M ${sx} ${sy} L ${ex} ${ey} L ${nx + u2x * 8} ${ny + u2y * 8}`;

    return {
      outlinePath,
      spinePath,
      startCenter: { x: sx, y: sy },
      isKnight: true,
      points: { sx, sy, ex, ey, nx, ny, tx, ty, ux: u2x, uy: u2y },
    };
  }

  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return null;

  const ux = dx / dist;
  const uy = dy / dist;
  const px = -uy;
  const py = ux;

  const startInset = Math.min(24, dist * 0.24);
  const tipInset = 6;
  const sx = x1 + ux * startInset;
  const sy = y1 + uy * startInset;
  const tx = x2 - ux * tipInset;
  const ty = y2 - uy * tipInset;

  const actualHeadLen = Math.min(hl, Math.max(22, dist - startInset - tipInset - 6));
  const nx = tx - ux * actualHeadLen;
  const ny = ty - uy * actualHeadLen;
  const bx = nx - ux * barbDepth;
  const by = ny - uy * barbDepth;

  const tailLeftX = sx + px * sw;
  const tailLeftY = sy + py * sw;
  const tailRightX = sx - px * sw;
  const tailRightY = sy - py * sw;

  const neckLeftX = nx + px * sw;
  const neckLeftY = ny + py * sw;
  const neckRightX = nx - px * sw;
  const neckRightY = ny - py * sw;

  const wingLeftX = bx + px * hw;
  const wingLeftY = by + py * hw;
  const wingRightX = bx - px * hw;
  const wingRightY = by - py * hw;

  const tailClose = roundedTail
    ? `A ${sw} ${sw} 0 0 1 ${tailLeftX} ${tailLeftY}`
    : `L ${tailLeftX} ${tailLeftY}`;

  const outlinePath = [
    `M ${tailLeftX} ${tailLeftY}`,
    `L ${neckLeftX} ${neckLeftY}`,
    `L ${wingLeftX} ${wingLeftY}`,
    `L ${tx} ${ty}`,
    `L ${wingRightX} ${wingRightY}`,
    `L ${neckRightX} ${neckRightY}`,
    `L ${tailRightX} ${tailRightY}`,
    tailClose,
    "Z",
  ].join(" ");

  const spinePath = `M ${sx} ${sy} L ${nx + ux * 8} ${ny + uy * 8}`;

  return {
    outlinePath,
    spinePath,
    startCenter: { x: sx, y: sy },
    isKnight: false,
    points: { sx, sy, nx, ny, tx, ty, ux, uy },
  };
}

/**
 * Rasterizes an arrow onto an integer retro pixel grid (100x100 across 800x800 board)
 * with authentic 1-pixel dark border + specular highlight pixels to match Arcade Pixel pieces.
 */
function PixelBoardArrow({
  from,
  to,
  color,
  orientation,
  opacity,
}: {
  from: Square;
  to: Square;
  color: string;
  orientation: Color;
  opacity: number;
}) {
  const { outlineRuns, fillRuns, highlightRuns } = useMemo(() => {
    const geom = buildArrowGeometry(from, to, orientation, {
      shaftHalf: 10,
      headHalf: 26,
      headLen: 34,
      barbDepth: 0,
      roundedTail: false,
    });
    if (!geom) return { outlineRuns: [], fillRuns: [], highlightRuns: [] };

    const CELL = 8; // 800 / 8 = 100x100 pixel grid
    const GRID = 100;
    const filled = new Uint8Array(GRID * GRID);

    const setBrush = (cx: number, cy: number, radius: number) => {
      const gx = Math.round(cx / CELL);
      const gy = Math.round(cy / CELL);
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          const x = gx + dx;
          const y = gy + dy;
          if (x >= 0 && x < GRID && y >= 0 && y < GRID) {
            filled[y * GRID + x] = 1;
          }
        }
      }
    };

    const drawSegment = (ax: number, ay: number, bx: number, by: number) => {
      const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / (CELL * 0.45)));
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        setBrush(ax + (bx - ax) * t, ay + (by - ay) * t, 1);
      }
    };

    const { sx, sy, ex, ey, nx, ny, tx, ty, ux, uy } = geom.points;
    if (geom.isKnight && ex !== undefined && ey !== undefined) {
      drawSegment(sx, sy, ex, ey);
      drawSegment(ex, ey, nx, ny);
    } else {
      drawSegment(sx, sy, nx, ny);
    }

    // Rasterize crisp pixel arrowhead triangle
    const px = -uy;
    const py = ux;
    const v1x = tx;
    const v1y = ty;
    const v2x = nx + px * 27;
    const v2y = ny + py * 27;
    const v3x = nx - px * 27;
    const v3y = ny - py * 27;

    const minX = Math.max(0, Math.floor(Math.min(v1x, v2x, v3x) / CELL));
    const maxX = Math.min(GRID - 1, Math.ceil(Math.max(v1x, v2x, v3x) / CELL));
    const minY = Math.max(0, Math.floor(Math.min(v1y, v2y, v3y) / CELL));
    const maxY = Math.min(GRID - 1, Math.ceil(Math.max(v1y, v2y, v3y) / CELL));

    const edge = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number) =>
      (cx - ax) * (by - ay) - (cy - ay) * (bx - ax);

    for (let gy = minY; gy <= maxY; gy++) {
      for (let gx = minX; gx <= maxX; gx++) {
        const cx = gx * CELL + CELL * 0.5;
        const cy = gy * CELL + CELL * 0.5;
        const e1 = edge(v1x, v1y, v2x, v2y, cx, cy);
        const e2 = edge(v2x, v2y, v3x, v3y, cx, cy);
        const e3 = edge(v3x, v3y, v1x, v1y, cx, cy);
        const hasNeg = e1 < 0 || e2 < 0 || e3 < 0;
        const hasPos = e1 > 0 || e2 > 0 || e3 > 0;
        if (!(hasNeg && hasPos)) {
          filled[gy * GRID + gx] = 1;
        }
      }
    }

    // Derive 1px dark outline and top-left specular highlight
    const outline = new Uint8Array(GRID * GRID);
    const highlight = new Uint8Array(GRID * GRID);
    for (let y = 0; y < GRID; y++) {
      for (let x = 0; x < GRID; x++) {
        const idx = y * GRID + x;
        if (filled[idx]) {
          // Highlight pixels on top/left exposed edge
          const topEmpty = y === 0 || !filled[(y - 1) * GRID + x];
          const leftEmpty = x === 0 || !filled[y * GRID + (x - 1)];
          if (topEmpty || leftEmpty) {
            highlight[idx] = 1;
          }
        } else {
          const near =
            (x > 0 && filled[idx - 1]) ||
            (x < GRID - 1 && filled[idx + 1]) ||
            (y > 0 && filled[idx - GRID]) ||
            (y < GRID - 1 && filled[idx + GRID]);
          if (near) outline[idx] = 1;
        }
      }
    }

    const toRuns = (buf: Uint8Array) => {
      const runs: { x: number; y: number; w: number }[] = [];
      for (let y = 0; y < GRID; y++) {
        let x = 0;
        while (x < GRID) {
          if (!buf[y * GRID + x]) {
            x++;
            continue;
          }
          let end = x + 1;
          while (end < GRID && buf[y * GRID + end]) end++;
          runs.push({ x: x * CELL, y: y * CELL, w: (end - x) * CELL });
          x = end;
        }
      }
      return runs;
    };

    return {
      outlineRuns: toRuns(outline),
      fillRuns: toRuns(filled),
      highlightRuns: toRuns(highlight),
    };
  }, [from, to, orientation]);

  if (fillRuns.length === 0) return null;

  return (
    <g opacity={opacity} shapeRendering="crispEdges">
      {outlineRuns.map((r, i) => (
        <rect key={`o-${i}`} x={r.x} y={r.y} width={r.w} height={8} fill="#181425" />
      ))}
      {fillRuns.map((r, i) => (
        <rect key={`f-${i}`} x={r.x} y={r.y} width={r.w} height={8} fill={color} />
      ))}
      {highlightRuns.map((r, i) => (
        <rect
          key={`h-${i}`}
          x={r.x}
          y={r.y}
          width={r.w}
          height={8}
          fill="rgba(255, 255, 255, 0.34)"
        />
      ))}
    </g>
  );
}

/**
 * Renders a piece-set-matched Chess.com / Lichess-style arrow in 800x800 coordinates:
 * - classic: sculpted bordered dart with inner sheen & shadow
 * - minimal: flat Bauhaus geometric arrow with clean anchor dot
 * - neon: glowing duotone cyber line-art with dark core & luminous spine
 * - pixel: crisp retro 16-bit outlined pixel-art arrow
 */
function BoardArrowGraphic({
  from,
  to,
  color,
  orientation,
  pieceSet,
  opacity = 0.86,
}: {
  from: Square;
  to: Square;
  color: string;
  orientation: Color;
  pieceSet: PieceSetId;
  opacity?: number;
}) {
  if (from === to) return null;

  if (pieceSet === "pixel") {
    return (
      <PixelBoardArrow
        from={from}
        to={to}
        color={color}
        orientation={orientation}
        opacity={opacity}
      />
    );
  }

  const geom = buildArrowGeometry(
    from,
    to,
    orientation,
    pieceSet === "minimal"
      ? { shaftHalf: 8.5, headHalf: 24, headLen: 30, barbDepth: 0, roundedTail: true }
      : pieceSet === "neon"
        ? { shaftHalf: 9.5, headHalf: 26, headLen: 36, barbDepth: 5, roundedTail: false }
        : { shaftHalf: 10, headHalf: 26, headLen: 35, barbDepth: 4, roundedTail: true }
  );
  if (!geom) return null;

  if (pieceSet === "minimal") {
    return (
      <g opacity={opacity}>
        <circle
          cx={geom.startCenter.x}
          cy={geom.startCenter.y}
          r={11.5}
          fill={color}
        />
        <path d={geom.outlinePath} fill={color} />
      </g>
    );
  }

  if (pieceSet === "neon") {
    return (
      <g
        opacity={Math.min(1, opacity + 0.08)}
        style={{ filter: `drop-shadow(0 0 7px ${color})` }}
      >
        <path
          d={geom.outlinePath}
          fill="rgba(8, 16, 32, 0.74)"
          stroke={color}
          strokeWidth={4.5}
          strokeLinejoin="round"
        />
        <path
          d={geom.spinePath}
          fill="none"
          stroke="#ffffff"
          strokeOpacity={0.72}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    );
  }

  // Classic Staunton: sculpted tournament arrow with subtle dark outline & highlight sheen
  return (
    <g
      opacity={opacity}
      style={{ filter: "drop-shadow(0 3px 4px rgba(0, 0, 0, 0.34))" }}
    >
      <path
        d={geom.outlinePath}
        fill={color}
        stroke="rgba(22, 16, 12, 0.58)"
        strokeWidth={3.5}
        strokeLinejoin="round"
      />
      <path
        d={geom.spinePath}
        fill="none"
        stroke="rgba(255, 255, 255, 0.28)"
        strokeWidth={3.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
}

function formatPausedClock(ms: number): string {
  const clamped = Math.max(0, ms);
  const totalSeconds = Math.floor(clamped / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (clamped < 10_000) {
    const tenths = Math.floor((clamped % 1000) / 100);
    return `${minutes}:${String(seconds).padStart(2, "0")}.${tenths}`;
  }
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function ChessBoard({
  fen,
  orientation,
  theme,
  pieceSet,
  showCoordinates,
  interactive,
  selectedSquare,
  legalTargets,
  lastMove,
  checkSquare,
  hintMove,
  animateMove,
  turnAnimKey = 0,
  isPaused = false,
  pausedByLabel,
  pausedClocks = null,
  onResume,
  isReviewing,
  onReturnToLive,
  canPickPiece,
  onSelectSquare,
  onAttemptMove,
}: ChessBoardProps) {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const boardRef = useRef<HTMLDivElement | null>(null);

  // Trigger 3D lift-and-turn animation imperatively when board rotates 180°
  useEffect(() => {
    if (turnAnimKey <= 0) return;
    const el = frameRef.current;
    if (!el) return;
    el.classList.remove("chess-board-turning");
    void el.offsetWidth; // Force reflow so rapid flips replay smoothly
    el.classList.add("chess-board-turning");
  }, [turnAnimKey]);

  // Piece drag state (left-click / touch)
  const [drag, setDrag] = useState<DragState | null>(null);
  const dragRef = useRef<DragState | null>(null);

  // Right-click planning arrows & square highlights (scoped to current FEN)
  const [annotations, setAnnotations] = useState<BoardAnnotations>({
    fen,
    arrows: EMPTY_ARROWS,
    highlights: EMPTY_HIGHLIGHTS,
  });
  const [arrowDraft, setArrowDraft] = useState<BoardArrow | null>(null);
  const arrowDraftRef = useRef<BoardArrow | null>(null);

  const userArrows =
    annotations.fen === fen ? annotations.arrows : EMPTY_ARROWS;
  const userHighlights =
    annotations.fen === fen ? annotations.highlights : EMPTY_HIGHLIGHTS;

  const clearUserAnnotations = useCallback(() => {
    setAnnotations({
      fen,
      arrows: EMPTY_ARROWS,
      highlights: EMPTY_HIGHLIGHTS,
    });
  }, [fen]);

  // Sync refs with state for window listeners
  useEffect(() => {
    dragRef.current = drag;
  }, [drag]);

  useEffect(() => {
    arrowDraftRef.current = arrowDraft;
  }, [arrowDraft]);

  // Escape clears user planning arrows & highlights
  useEffect(() => {
    if (userArrows.length === 0 && Object.keys(userHighlights).length === 0) {
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") clearUserAnnotations();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [userArrows.length, userHighlights, clearUserAnnotations]);

  // Parse board grid once per FEN
  const piecesBySquare = useMemo(() => {
    const chess = new Chess(fen);
    const grid = chess.board();
    const map = new Map<Square, { type: PieceSymbol; color: Color }>();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const cell = grid[r][c];
        if (cell) {
          map.set(cell.square, { type: cell.type, color: cell.color });
        }
      }
    }
    return map;
  }, [fen]);

  const getSquareFromPoint = useCallback(
    (clientX: number, clientY: number): Square | null => {
      const el = boardRef.current;
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      const relX = clientX - rect.left;
      const relY = clientY - rect.top;
      if (relX < 0 || relY < 0 || relX >= rect.width || relY >= rect.height) {
        return null;
      }
      const col = Math.floor((relX / rect.width) * 8);
      const row = Math.floor((relY / rect.height) * 8);
      return visualCoordsToSquare(row, col, orientation);
    },
    [orientation]
  );

  // Window pointer tracking while dragging a piece (left-click / touch)
  useEffect(() => {
    if (!drag) return;

    const handlePointerMove = (e: PointerEvent) => {
      const curr = dragRef.current;
      if (!curr) return;
      const dist = Math.hypot(e.clientX - curr.startX, e.clientY - curr.startY);
      const nextDragging = curr.isDragging || dist > 5;
      const overSquare = nextDragging
        ? getSquareFromPoint(e.clientX, e.clientY)
        : curr.overSquare;

      setDrag({
        ...curr,
        x: e.clientX,
        y: e.clientY,
        isDragging: nextDragging,
        overSquare,
      });
    };

    const handlePointerUp = (e: PointerEvent) => {
      const curr = dragRef.current;
      setDrag(null);
      if (!curr) return;

      if (curr.isDragging) {
        const dropSquare = getSquareFromPoint(e.clientX, e.clientY);
        if (dropSquare && dropSquare !== curr.from) {
          onAttemptMove(curr.from, dropSquare, true);
        }
      } else if (curr.wasAlreadySelected) {
        // Clicking an already-selected piece cleanly deselects it
        onSelectSquare(null);
      }
    };

    const handlePointerCancel = () => {
      setDrag(null);
    };

    window.addEventListener("pointermove", handlePointerMove, {
      passive: true,
    });
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerCancel);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerCancel);
    };
  }, [drag !== null, getSquareFromPoint, onAttemptMove, onSelectSquare]); // eslint-disable-line react-hooks/exhaustive-deps

  // Window pointer tracking while drawing a right-click arrow
  useEffect(() => {
    if (!arrowDraft) return;

    const handlePointerMove = (e: PointerEvent) => {
      const curr = arrowDraftRef.current;
      if (!curr) return;
      const hovered = getSquareFromPoint(e.clientX, e.clientY);
      if (hovered && hovered !== curr.to) {
        setArrowDraft({ ...curr, to: hovered });
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      const curr = arrowDraftRef.current;
      setArrowDraft(null);
      if (!curr) return;

      const dropSquare = getSquareFromPoint(e.clientX, e.clientY) ?? curr.to;

      setAnnotations((prev) => {
        const baseArrows = prev.fen === fen ? prev.arrows : EMPTY_ARROWS;
        const baseHighlights =
          prev.fen === fen ? prev.highlights : EMPTY_HIGHLIGHTS;

        // Right-click & release on the same square -> toggle square highlight
        if (dropSquare === curr.from) {
          const nextHighlights = { ...baseHighlights };
          if (nextHighlights[curr.from] === curr.color) {
            delete nextHighlights[curr.from];
          } else {
            nextHighlights[curr.from] = curr.color;
          }
          return { fen, arrows: baseArrows, highlights: nextHighlights };
        }

        // Right-click drag between two squares -> toggle arrow
        const existingIdx = baseArrows.findIndex(
          (a) => a.from === curr.from && a.to === dropSquare
        );
        let nextArrows: BoardArrow[];
        if (existingIdx >= 0) {
          if (baseArrows[existingIdx].color === curr.color) {
            nextArrows = baseArrows.filter((_, i) => i !== existingIdx);
          } else {
            nextArrows = baseArrows.map((a, i) =>
              i === existingIdx ? { ...a, color: curr.color } : a
            );
          }
        } else {
          nextArrows = [
            ...baseArrows,
            { from: curr.from, to: dropSquare, color: curr.color },
          ];
        }
        return { fen, arrows: nextArrows, highlights: baseHighlights };
      });
    };

    const handlePointerCancel = () => {
      setArrowDraft(null);
    };

    window.addEventListener("pointermove", handlePointerMove, {
      passive: true,
    });
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerCancel);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerCancel);
    };
  }, [arrowDraft !== null, fen, getSquareFromPoint]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSquarePointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    square: Square
  ) => {
    if (isPaused) return;

    // Right-click: draw analysis arrow or highlight square — never selects or moves pieces
    if (e.button === 2) {
      e.preventDefault();
      // Cancel any active left-drag if user right-clicks mid-drag
      if (dragRef.current) setDrag(null);
      const originPiece = piecesBySquare.get(square);
      const color = pickRightClickColor(e, pieceSet, originPiece?.color);
      setArrowDraft({ from: square, to: square, color });
      return;
    }

    // Ignore middle-click or other auxiliary buttons
    if (e.button !== 0 && e.pointerType === "mouse") return;

    // Any left-click clears user-drawn planning arrows/highlights (Chess.com behavior)
    if (userArrows.length > 0 || Object.keys(userHighlights).length > 0) {
      clearUserAnnotations();
    }

    if (!interactive) return;

    // If a piece is already selected and this square is a legal target, execute immediately
    if (selectedSquare && legalTargets.has(square)) {
      e.preventDefault();
      onAttemptMove(selectedSquare, square, false);
      return;
    }

    const piece = piecesBySquare.get(square);
    if (piece && canPickPiece(square)) {
      e.preventDefault();
      const wasAlreadySelected = selectedSquare === square;
      if (!wasAlreadySelected) {
        onSelectSquare(square);
      }
      const rect = boardRef.current?.getBoundingClientRect();
      const squareSize = rect ? rect.width / 8 : 64;

      setDrag({
        from: square,
        piece,
        startX: e.clientX,
        startY: e.clientY,
        x: e.clientX,
        y: e.clientY,
        isDragging: false,
        overSquare: square,
        wasAlreadySelected,
        squareSize,
      });
      return;
    }

    // Clicked an empty non-legal square or opponent piece when not capturable
    if (selectedSquare) {
      onSelectSquare(null);
    }
  };

  // Precompute slide animation offset for the most recent click/AI move
  const slideOffset = useMemo(() => {
    if (!animateMove) return null;
    const fromCoord = squareToVisualCoords(animateMove.from, orientation);
    const toCoord = squareToVisualCoords(animateMove.to, orientation);
    return {
      to: animateMove.to,
      dxPercent: (fromCoord.col - toCoord.col) * 100,
      dyPercent: (fromCoord.row - toCoord.row) * 100,
      id: animateMove.id,
    };
  }, [animateMove, orientation]);

  const squares = useMemo(() => {
    const list: {
      square: Square;
      row: number;
      col: number;
      isLight: boolean;
      rankLabel: string | null;
      fileLabel: string | null;
    }[] = [];

    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const sq = visualCoordsToSquare(row, col, orientation)!;
        const fileIdx = sq.charCodeAt(0) - 97;
        const rankNum = Number(sq[1]);
        const isLight = (fileIdx + rankNum) % 2 === 1;
        list.push({
          square: sq,
          row,
          col,
          isLight,
          rankLabel: col === 0 ? sq[1] : null,
          fileLabel: row === 7 ? sq[0] : null,
        });
      }
    }
    return list;
  }, [orientation]);

  const hasAnyArrow =
    Boolean(hintMove) ||
    userArrows.length > 0 ||
    Boolean(arrowDraft && arrowDraft.from !== arrowDraft.to);

  return (
    <div
      className="relative w-full aspect-square select-none"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Outer lift wrapper + inner rotor (separated lift & rotation for silky 60fps) */}
      <div
        ref={frameRef}
        onAnimationEnd={(e) => {
          if (e.target === frameRef.current) {
            frameRef.current?.classList.remove("chess-board-turning");
          }
        }}
        className="relative w-full h-full"
      >
        <div
          className="chess-board-rotor relative w-full h-full rounded-2xl p-2 sm:p-2.5 transition-shadow duration-300"
          style={{
            background: theme.boardFrame,
            border: `1.5px solid ${theme.boardFrameBorder}`,
            boxShadow: theme.boardShadow,
          }}
        >
        {/* Inner 8x8 grid */}
        <div
          ref={boardRef}
          className="relative w-full h-full grid grid-cols-8 grid-rows-8 rounded-xl overflow-hidden touch-none"
          role="grid"
          aria-label="Chessboard"
        >
          {squares.map(({ square, isLight, rankLabel, fileLabel }) => {
            const piece = piecesBySquare.get(square);
            const isSelected = selectedSquare === square;
            const legalTarget = legalTargets.get(square);
            const isLastMove =
              lastMove?.from === square || lastMove?.to === square;
            const isHint =
              hintMove?.from === square || hintMove?.to === square;
            const isKingInCheck = checkSquare === square;
            const userHighlightColor = userHighlights[square];
            const isDragOrigin =
              drag?.isDragging === true && drag.from === square;
            const isDragHoverLegal =
              drag?.isDragging === true &&
              drag.overSquare === square &&
              legalTargets.has(square);

            const baseBg = isLight ? theme.lightSquare : theme.darkSquare;
            const coordColor = isLight ? theme.lightCoord : theme.darkCoord;

            const shouldSlide =
              slideOffset !== null &&
              slideOffset.to === square &&
              !isDragOrigin;

            return (
              <button
                key={square}
                type="button"
                onPointerDown={(e) => handleSquarePointerDown(e, square)}
                onContextMenu={(e) => e.preventDefault()}
                aria-label={`Square ${square}${piece ? ` ${piece.color === "w" ? "White" : "Black"} ${piece.type}` : ""}`}
                className="relative w-full h-full flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/80 cursor-default"
                style={{
                  backgroundColor: baseBg,
                  cursor:
                    interactive &&
                    ((piece && canPickPiece(square)) || legalTarget)
                      ? "pointer"
                      : "default",
                }}
              >
                {/* Last move tint */}
                {isLastMove && (
                  <span
                    className="pointer-events-none absolute inset-0 transition-opacity duration-200"
                    style={{
                      backgroundColor: isLight
                        ? theme.lastMoveLight
                        : theme.lastMoveDark,
                    }}
                  />
                )}

                {/* Selected square tint */}
                {isSelected && (
                  <span
                    className="pointer-events-none absolute inset-0"
                    style={{ backgroundColor: theme.selectedSquare }}
                  />
                )}

                {/* User right-click square highlight (styled to match active piece set) */}
                {userHighlightColor && (
                  <span
                    className="pointer-events-none absolute inset-0"
                    style={
                      pieceSet === "neon"
                        ? {
                            backgroundColor: "rgba(8, 16, 32, 0.45)",
                            boxShadow: `inset 0 0 0 3px ${userHighlightColor}, inset 0 0 12px ${userHighlightColor}`,
                          }
                        : pieceSet === "pixel"
                          ? {
                              backgroundColor: userHighlightColor,
                              opacity: 0.44,
                              boxShadow: "inset 0 0 0 3px #181425",
                            }
                          : pieceSet === "minimal"
                            ? {
                                backgroundColor: userHighlightColor,
                                opacity: 0.36,
                              }
                            : {
                                backgroundColor: userHighlightColor,
                                opacity: 0.42,
                                boxShadow: "inset 0 0 0 2px rgba(22, 16, 12, 0.35)",
                              }
                    }
                  />
                )}

                {/* Hint square highlight */}
                {isHint && (
                  <span
                    className="pointer-events-none absolute inset-0 animate-pulse"
                    style={{
                      backgroundColor: theme.hintSquare,
                      boxShadow: `inset 0 0 0 2.5px ${theme.hintArrow}`,
                    }}
                  />
                )}

                {/* King in check crimson radial pulse */}
                {isKingInCheck && (
                  <span
                    className="pointer-events-none absolute inset-0 chess-check-pulse"
                    style={{
                      background: `radial-gradient(circle, ${theme.checkGlow} 18%, rgba(220, 38, 38, 0.35) 68%, transparent 100%)`,
                      boxShadow: `inset 0 0 12px ${theme.checkGlow}`,
                    }}
                  />
                )}

                {/* Drag hover legal square highlight */}
                {isDragHoverLegal && (
                  <span
                    className="pointer-events-none absolute inset-0"
                    style={{
                      boxShadow: `inset 0 0 0 3.5px ${theme.accent}`,
                      backgroundColor: theme.accentSoft,
                    }}
                  />
                )}

                {/* Legal move indicator: dot for empty square, ring for capture */}
                {legalTarget && !legalTarget.isCapture && (
                  <span
                    className="pointer-events-none absolute w-[28%] h-[28%] rounded-full transition-transform duration-150"
                    style={{ backgroundColor: theme.legalDot }}
                  />
                )}
                {legalTarget && legalTarget.isCapture && (
                  <span
                    className="pointer-events-none absolute inset-[6%] rounded-full border-[4px] sm:border-[5px]"
                    style={{ borderColor: theme.legalCaptureRing }}
                  />
                )}

                {/* Embedded Coordinates */}
                {showCoordinates && rankLabel && (
                  <span
                    className="chess-coord-label pointer-events-none absolute top-[4%] left-[6%] text-[9px] sm:text-[11px] font-bold leading-none opacity-85"
                    style={{ color: coordColor }}
                  >
                    {rankLabel}
                  </span>
                )}
                {showCoordinates && fileLabel && (
                  <span
                    className="chess-coord-label pointer-events-none absolute bottom-[4%] right-[6%] text-[9px] sm:text-[11px] font-bold leading-none opacity-85"
                    style={{ color: coordColor }}
                  >
                    {fileLabel}
                  </span>
                )}

                {/* Chess Piece (hidden completely while paused so position cannot be studied) */}
                {piece && !isPaused && (
                  <div
                    key={
                      shouldSlide
                        ? `${square}-${piece.color}${piece.type}-${slideOffset.id}`
                        : `${square}-${piece.color}${piece.type}`
                    }
                    className={`pointer-events-none relative z-10 w-[86%] h-[86%] flex items-center justify-center transition-opacity duration-100 ${
                      shouldSlide ? "chess-piece-slide" : ""
                    }`}
                    style={
                      {
                        opacity: isDragOrigin ? 0.18 : 1,
                        ...(shouldSlide
                          ? {
                              "--slide-x": `${slideOffset.dxPercent}%`,
                              "--slide-y": `${slideOffset.dyPercent}%`,
                            }
                          : {}),
                      } as React.CSSProperties
                    }
                  >
                    <div className="chess-piece-upright w-full h-full flex items-center justify-center">
                      <PieceIcon
                        type={piece.type}
                        color={piece.color}
                        pieceSet={pieceSet}
                        className="w-full h-full drop-shadow-[0_2px_3px_rgba(0,0,0,0.32)]"
                      />
                    </div>
                  </div>
                )}
              </button>
            );
          })}

          {/* Board Arrows Layer: Hint + User Right-Click Planning Arrows */}
          {hasAnyArrow && !isPaused && (
            <svg
              viewBox="0 0 800 800"
              className="pointer-events-none absolute inset-0 w-full h-full z-20"
              aria-hidden="true"
            >
              {hintMove && (
                <BoardArrowGraphic
                  from={hintMove.from}
                  to={hintMove.to}
                  color={theme.hintArrow}
                  orientation={orientation}
                  pieceSet={pieceSet}
                  opacity={0.88}
                />
              )}

              {userArrows.map((arrow) => (
                <BoardArrowGraphic
                  key={`${arrow.from}-${arrow.to}`}
                  from={arrow.from}
                  to={arrow.to}
                  color={arrow.color}
                  orientation={orientation}
                  pieceSet={pieceSet}
                  opacity={0.86}
                />
              ))}

              {arrowDraft && arrowDraft.from !== arrowDraft.to && (
                <BoardArrowGraphic
                  from={arrowDraft.from}
                  to={arrowDraft.to}
                  color={arrowDraft.color}
                  orientation={orientation}
                  pieceSet={pieceSet}
                  opacity={0.64}
                />
              )}
            </svg>
          )}

          {/* History review floating banner */}
          {isReviewing && !isPaused && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30">
              <button
                type="button"
                onClick={onReturnToLive}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold shadow-lg transition-transform hover:scale-105 cursor-pointer"
                style={{
                  backgroundColor: theme.accent,
                  color: theme.accentText,
                }}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reviewing history — Return to live
              </button>
            </div>
          )}

          {/* Full-Board Pause Cover (hides pieces while timed game clocks are frozen) */}
          {isPaused && (
            <div
              role="dialog"
              aria-label="Game Paused"
              className="absolute inset-0 z-40 flex flex-col items-center justify-center p-6 text-center backdrop-blur-xl"
              style={{
                background: theme.pageBg,
                color: theme.textPrimary,
              }}
            >
              <div
                className="w-full max-w-[280px] rounded-2xl p-5 shadow-2xl space-y-4"
                style={{
                  backgroundColor: theme.surfaceBg,
                  border: `1.5px solid ${theme.borderStrong}`,
                }}
              >
                <div
                  className="mx-auto w-12 h-12 rounded-2xl flex items-center justify-center"
                  style={{
                    backgroundColor: theme.accentSoft,
                    border: `1.5px solid ${theme.accent}`,
                    color: theme.accent,
                  }}
                >
                  <Pause className="w-6 h-6" />
                </div>

                <div>
                  <h2 className="text-lg font-extrabold tracking-tight">
                    Game Paused
                  </h2>
                  <p
                    className="text-xs mt-1 leading-relaxed"
                    style={{ color: theme.textSecondary }}
                  >
                    {pausedByLabel
                      ? `${pausedByLabel} — board hidden while clocks are frozen.`
                      : "Board hidden while clocks are frozen."}
                  </p>
                </div>

                {pausedClocks && (
                  <div
                    className="grid grid-cols-2 gap-2 p-2.5 rounded-xl font-mono text-xs"
                    style={{
                      backgroundColor: theme.surfaceElevated,
                      border: `1px solid ${theme.border}`,
                    }}
                  >
                    <div>
                      <div
                        className="text-[10px] uppercase tracking-wider font-semibold"
                        style={{ color: theme.textMuted }}
                      >
                        White
                      </div>
                      <div className="text-sm font-bold tabular-nums mt-0.5">
                        {formatPausedClock(pausedClocks.w)}
                      </div>
                    </div>
                    <div>
                      <div
                        className="text-[10px] uppercase tracking-wider font-semibold"
                        style={{ color: theme.textMuted }}
                      >
                        Black
                      </div>
                      <div className="text-sm font-bold tabular-nums mt-0.5">
                        {formatPausedClock(pausedClocks.b)}
                      </div>
                    </div>
                  </div>
                )}

                {onResume && (
                  <button
                    type="button"
                    onClick={onResume}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold shadow-lg transition-all hover:brightness-110 active:scale-[0.99] cursor-pointer"
                    style={{
                      backgroundColor: theme.accent,
                      color: theme.accentText,
                    }}
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Resume Match
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
        </div>
      </div>

      {/* Floating Dragged Piece */}
      {drag?.isDragging && (
        <div
          className="pointer-events-none fixed top-0 left-0 z-50 will-change-transform"
          style={{
            width: drag.squareSize * 1.04,
            height: drag.squareSize * 1.04,
            transform: `translate3d(${drag.x - (drag.squareSize * 1.04) / 2}px, ${
              drag.y - (drag.squareSize * 1.04) / 2
            }px, 0) scale(1.12)`,
          }}
        >
          <PieceIcon
            type={drag.piece.type}
            color={drag.piece.color}
            pieceSet={pieceSet}
            className="w-full h-full drop-shadow-[0_14px_16px_rgba(0,0,0,0.45)]"
          />
        </div>
      )}
    </div>
  );
}
