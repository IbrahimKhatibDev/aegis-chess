"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Copy,
  Flag,
  Handshake,
  History,
  Lightbulb,
  Palette,
  Pause,
  Play,
  Plus,
  Repeat,
  RotateCw,
  Shapes,
  Undo2,
} from "lucide-react";
import { THEME_LIST, type AppTheme } from "@/lib/themes";
import type { MoveRecord, PieceSetId, ThemeId } from "@/lib/types";
import { PIECE_SETS, PieceIcon } from "./PieceIcons";

interface SidePanelProps {
  theme: AppTheme;
  themeId: ThemeId;
  pieceSetId: PieceSetId;
  moves: MoveRecord[];
  viewPly: number; // 0 = initial, moves.length = live
  canUndo: boolean;
  canHint: boolean;
  canPause: boolean;
  isPaused: boolean;
  isHintActive: boolean;
  isGameOver: boolean;
  isThinking: boolean;
  isPvP: boolean;
  isTimed: boolean;
  isOnline: boolean;
  autoFlip: boolean;
  undoResetsTime: boolean;
  onSelectTheme: (id: ThemeId) => void;
  onSelectPieceSet: (id: PieceSetId) => void;
  onNewGame: () => void;
  onUndo: () => void;
  onFlip: () => void;
  onHint: () => void;
  onTogglePause: () => void;
  onResign: () => void;
  onDraw: () => void;
  onToggleAutoFlip: () => void;
  onToggleUndoResetsTime: () => void;
  onGoToPly: (ply: number) => void;
  onCopyFen: () => void;
  onCopyPgn: () => void;
}

export function SidePanel({
  theme,
  themeId,
  pieceSetId,
  moves,
  viewPly,
  canUndo,
  canHint,
  canPause,
  isPaused,
  isHintActive,
  isGameOver,
  isThinking,
  isPvP,
  isTimed,
  isOnline,
  autoFlip,
  undoResetsTime,
  onSelectTheme,
  onSelectPieceSet,
  onNewGame,
  onUndo,
  onFlip,
  onHint,
  onTogglePause,
  onResign,
  onDraw,
  onToggleAutoFlip,
  onToggleUndoResetsTime,
  onGoToPly,
  onCopyFen,
  onCopyPgn,
}: SidePanelProps) {
  const historyScrollRef = useRef<HTMLDivElement | null>(null);
  const [copiedType, setCopiedType] = useState<"fen" | "pgn" | null>(null);

  // Pair moves into rows: [{ moveNumber, white, black }]
  const moveRows = useMemo(() => {
    const rows: {
      moveNumber: number;
      white: { record: MoveRecord; ply: number };
      black?: { record: MoveRecord; ply: number };
    }[] = [];
    for (let i = 0; i < moves.length; i += 2) {
      rows.push({
        moveNumber: Math.floor(i / 2) + 1,
        white: { record: moves[i], ply: i + 1 },
        black: moves[i + 1]
          ? { record: moves[i + 1], ply: i + 2 }
          : undefined,
      });
    }
    return rows;
  }, [moves]);

  // Auto-scroll move history to latest when live
  useEffect(() => {
    const el = historyScrollRef.current;
    if (!el) return;
    if (viewPly === moves.length) {
      el.scrollTop = el.scrollHeight;
    }
  }, [moves.length, viewPly]);

  const handleCopy = (kind: "fen" | "pgn") => {
    if (kind === "fen") onCopyFen();
    else onCopyPgn();
    setCopiedType(kind);
    window.setTimeout(() => {
      setCopiedType((curr) => (curr === kind ? null : curr));
    }, 1600);
  };

  const panelClass = `rounded-xl transition-colors duration-200 ${
    theme.backdropBlur ? "backdrop-blur-md" : ""
  }`;

  return (
    <aside className="flex flex-col gap-2.5 w-full h-full min-h-0">
      {/* 1. Primary Action Controls */}
      <div
        className={`${panelClass} p-2.5`}
        style={{
          backgroundColor: theme.surfaceBg,
          border: `1px solid ${theme.border}`,
        }}
      >
        <div className="flex gap-1.5">
          <div className="grid grid-cols-3 gap-1.5 flex-1 min-w-0">
            <button
              type="button"
              onClick={onNewGame}
              className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold transition-all hover:brightness-110 active:scale-[0.98] cursor-pointer"
              style={{
                backgroundColor: theme.accent,
                color: theme.accentText,
              }}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New</span>
            </button>

            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              style={{
                backgroundColor: theme.surfaceElevated,
                color: theme.textPrimary,
                border: `1px solid ${theme.border}`,
              }}
              title="Undo move (Ctrl+Z)"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Undo</span>
            </button>

            <button
              type="button"
              onClick={onFlip}
              className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer"
              style={{
                backgroundColor: theme.surfaceElevated,
                color: theme.textPrimary,
                border: `1px solid ${theme.border}`,
              }}
              title="Flip board (F)"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>Flip</span>
            </button>

            <button
              type="button"
              onClick={onHint}
              disabled={(!canHint && !isHintActive) || isThinking}
              aria-pressed={isHintActive}
              className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              style={{
                backgroundColor: isHintActive
                  ? theme.accentSoft
                  : theme.surfaceElevated,
                color: isHintActive ? theme.accent : theme.textPrimary,
                border: `1px solid ${isHintActive ? theme.accent : theme.border}`,
              }}
              title={
                isHintActive ? "Hide hint (H / Esc)" : "Show AI move hint (H)"
              }
            >
              <Lightbulb
                className="w-3.5 h-3.5"
                style={{ color: theme.accent }}
              />
              <span>Hint</span>
            </button>

            <button
              type="button"
              onClick={onDraw}
              disabled={isGameOver || moves.length === 0}
              className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              style={{
                backgroundColor: theme.surfaceElevated,
                color: theme.textPrimary,
                border: `1px solid ${theme.border}`,
              }}
              title="Offer / agree to a draw"
            >
              <Handshake className="w-3.5 h-3.5" />
              <span>Draw</span>
            </button>

            <button
              type="button"
              onClick={onResign}
              disabled={isGameOver || moves.length === 0}
              className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              style={{
                backgroundColor: theme.dangerSoft,
                color: theme.danger,
                border: `1px solid ${theme.border}`,
              }}
              title="Resign current game"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>Resign</span>
            </button>
          </div>

          {isTimed && (
            <button
              type="button"
              onClick={onTogglePause}
              disabled={!canPause}
              aria-label={isPaused ? "Resume timed match" : "Pause timed match"}
              aria-pressed={isPaused}
              title={
                isPaused
                  ? "Resume timed match (P)"
                  : "Pause clocks & hide board (P)"
              }
              className="w-10 shrink-0 flex items-center justify-center rounded-lg transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              style={{
                backgroundColor: isPaused
                  ? theme.accent
                  : theme.surfaceElevated,
                color: isPaused ? theme.accentText : theme.accent,
                border: `1px solid ${isPaused ? theme.accent : theme.borderStrong}`,
              }}
            >
              {isPaused ? (
                <Play className="w-4 h-4 fill-current" />
              ) : (
                <Pause className="w-4 h-4" />
              )}
            </button>
          )}
        </div>

        {/* Quick setting toggles: Auto-flip (PvP) and Undo restores clock (Timed local games) */}
        {(isPvP || (isTimed && !isOnline)) && (
          <div
            className={`mt-2 grid gap-1.5 ${
              isPvP && isTimed && !isOnline ? "grid-cols-2" : "grid-cols-1"
            }`}
          >
            {isPvP && (
              <button
                type="button"
                onClick={onToggleAutoFlip}
                className="flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer"
                style={{
                  backgroundColor: autoFlip
                    ? theme.accentSoft
                    : theme.surfaceElevated,
                  color: autoFlip ? theme.accent : theme.textSecondary,
                  border: `1px solid ${autoFlip ? theme.borderStrong : theme.border}`,
                }}
                title="Automatically lift and turn the board after each turn"
              >
                <span className="flex items-center gap-1.5 truncate">
                  <Repeat className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Auto-flip</span>
                </span>
                <span className="font-bold ml-1">
                  {autoFlip ? "ON" : "OFF"}
                </span>
              </button>
            )}

            {isTimed && !isOnline && (
              <button
                type="button"
                onClick={onToggleUndoResetsTime}
                className="flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer"
                style={{
                  backgroundColor: undoResetsTime
                    ? theme.accentSoft
                    : theme.surfaceElevated,
                  color: undoResetsTime ? theme.accent : theme.textSecondary,
                  border: `1px solid ${undoResetsTime ? theme.borderStrong : theme.border}`,
                }}
                title="Rewind clock time back to the previous turn when undoing"
              >
                <span className="flex items-center gap-1.5 truncate">
                  <History className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Undo clock</span>
                </span>
                <span className="font-bold ml-1">
                  {undoResetsTime ? "ON" : "OFF"}
                </span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* 2. Algebraic Move History + Step Transport */}
      <div
        className={`${panelClass} flex-1 min-h-[150px] lg:min-h-0 flex flex-col overflow-hidden`}
        style={{
          backgroundColor: theme.surfaceBg,
          border: `1px solid ${theme.border}`,
        }}
      >
        <div
          className="flex items-center justify-between px-3 py-2 border-b"
          style={{ borderColor: theme.border }}
        >
          <span
            className="text-xs font-semibold uppercase tracking-wider"
            style={{ color: theme.textSecondary }}
          >
            Moves
            {moves.length > 0 && (
              <span
                className="ml-1.5 font-mono text-[11px] font-normal"
                style={{ color: theme.textMuted }}
              >
                ({Math.ceil(moves.length / 2)})
              </span>
            )}
          </span>

          {/* History step controls */}
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => onGoToPly(0)}
              disabled={viewPly <= 0}
              className="p-1 rounded-md transition-opacity disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
              style={{ color: theme.textSecondary }}
              aria-label="First move"
              title="Start of game"
            >
              <ChevronFirst className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onGoToPly(Math.max(0, viewPly - 1))}
              disabled={viewPly <= 0}
              className="p-1 rounded-md transition-opacity disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
              style={{ color: theme.textSecondary }}
              aria-label="Previous move"
              title="Previous move (Left Arrow)"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onGoToPly(Math.min(moves.length, viewPly + 1))}
              disabled={viewPly >= moves.length}
              className="p-1 rounded-md transition-opacity disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
              style={{ color: theme.textSecondary }}
              aria-label="Next move"
              title="Next move (Right Arrow)"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onGoToPly(moves.length)}
              disabled={viewPly >= moves.length}
              className="p-1 rounded-md transition-opacity disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
              style={{ color: theme.textSecondary }}
              aria-label="Latest move"
              title="Live position"
            >
              <ChevronLast className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable move table */}
        <div
          ref={historyScrollRef}
          className="flex-1 overflow-y-auto px-2 py-1.5 space-y-0.5 chess-scrollbar"
        >
          {moveRows.length === 0 ? (
            <div
              className="h-full min-h-[96px] flex flex-col items-center justify-center text-center px-4"
              style={{ color: theme.textMuted }}
            >
              <p className="text-xs font-medium">No moves yet</p>
              <p className="text-[11px] opacity-80 mt-0.5">
                Click or drag a piece to start the match
              </p>
            </div>
          ) : (
            moveRows.map((row) => (
              <div
                key={row.moveNumber}
                className="grid grid-cols-[2.2rem_1fr_1fr] items-center gap-1 text-xs font-mono"
              >
                <span
                  className="text-[11px] text-right pr-1.5 select-none"
                  style={{ color: theme.textMuted }}
                >
                  {row.moveNumber}.
                </span>
                <button
                  type="button"
                  onClick={() => onGoToPly(row.white.ply)}
                  className="text-left px-2 py-1 rounded-md font-medium transition-colors cursor-pointer"
                  style={{
                    backgroundColor:
                      viewPly === row.white.ply
                        ? theme.accentSoft
                        : "transparent",
                    color:
                      viewPly === row.white.ply
                        ? theme.accent
                        : theme.textPrimary,
                  }}
                >
                  {row.white.record.san}
                </button>
                {row.black ? (
                  <button
                    type="button"
                    onClick={() => onGoToPly(row.black!.ply)}
                    className="text-left px-2 py-1 rounded-md font-medium transition-colors cursor-pointer"
                    style={{
                      backgroundColor:
                        viewPly === row.black.ply
                          ? theme.accentSoft
                          : "transparent",
                      color:
                        viewPly === row.black.ply
                          ? theme.accent
                          : theme.textPrimary,
                    }}
                  >
                    {row.black.record.san}
                  </button>
                ) : (
                  <span />
                )}
              </div>
            ))
          )}
        </div>

        {/* Copy FEN / PGN footer inside history card */}
        <div
          className="grid grid-cols-2 gap-1.5 p-2 border-t"
          style={{ borderColor: theme.border }}
        >
          <button
            type="button"
            onClick={() => handleCopy("fen")}
            className="flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer"
            style={{
              backgroundColor: theme.surfaceElevated,
              color: theme.textSecondary,
              border: `1px solid ${theme.border}`,
            }}
          >
            {copiedType === "fen" ? (
              <Check className="w-3.5 h-3.5" style={{ color: theme.accent }} />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copiedType === "fen" ? "FEN Copied" : "Copy FEN"}</span>
          </button>

          <button
            type="button"
            onClick={() => handleCopy("pgn")}
            className="flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer"
            style={{
              backgroundColor: theme.surfaceElevated,
              color: theme.textSecondary,
              border: `1px solid ${theme.border}`,
            }}
          >
            {copiedType === "pgn" ? (
              <Check className="w-3.5 h-3.5" style={{ color: theme.accent }} />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copiedType === "pgn" ? "PGN Copied" : "Copy PGN"}</span>
          </button>
        </div>
      </div>

      {/* 3. Quick Theme & Piece Set Switcher */}
      <div
        className={`${panelClass} p-2.5 space-y-2.5`}
        style={{
          backgroundColor: theme.surfaceBg,
          border: `1px solid ${theme.border}`,
        }}
      >
        {/* Themes */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span
              className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: theme.textSecondary }}
            >
              <Palette className="w-3.5 h-3.5" style={{ color: theme.accent }} />
              Theme
            </span>
            <span
              className="text-[11px] font-medium"
              style={{ color: theme.textMuted }}
            >
              {theme.name}
            </span>
          </div>
          <div className="grid grid-cols-6 gap-1.5">
            {THEME_LIST.map((t) => {
              const active = t.id === themeId;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSelectTheme(t.id)}
                  title={t.name}
                  aria-label={`Switch theme to ${t.name}`}
                  aria-pressed={active}
                  className="group relative flex flex-col items-center gap-1 p-1 rounded-lg transition-all cursor-pointer"
                  style={{
                    backgroundColor: active
                      ? theme.accentSoft
                      : theme.surfaceElevated,
                    border: `1.5px solid ${active ? theme.accent : theme.border}`,
                  }}
                >
                  {/* 2x2 miniature board swatch + accent dot */}
                  <span className="relative w-6 h-6 rounded-md overflow-hidden grid grid-cols-2 grid-rows-2 shadow-sm">
                    <span style={{ backgroundColor: t.swatch[0] }} />
                    <span style={{ backgroundColor: t.swatch[1] }} />
                    <span style={{ backgroundColor: t.swatch[1] }} />
                    <span style={{ backgroundColor: t.swatch[0] }} />
                    <span
                      className="absolute bottom-0.5 right-0.5 w-2 h-2 rounded-full ring-1 ring-black/30"
                      style={{ backgroundColor: t.swatch[2] }}
                    />
                  </span>
                  <span
                    className="text-[9px] font-medium leading-none truncate w-full text-center"
                    style={{
                      color: active ? theme.accent : theme.textMuted,
                    }}
                  >
                    {t.shortName}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Piece Sets */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span
              className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: theme.textSecondary }}
            >
              <Shapes className="w-3.5 h-3.5" style={{ color: theme.accent }} />
              Piece Set
            </span>
            <span
              className="text-[11px] font-medium"
              style={{ color: theme.textMuted }}
            >
              {PIECE_SETS.find((p) => p.id === pieceSetId)?.name}
            </span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {PIECE_SETS.map((set) => {
              const active = set.id === pieceSetId;
              return (
                <button
                  key={set.id}
                  type="button"
                  onClick={() => onSelectPieceSet(set.id)}
                  title={`${set.name} — ${set.description}`}
                  aria-label={`Use ${set.name} pieces`}
                  aria-pressed={active}
                  className="flex flex-col items-center gap-1 py-1.5 px-1 rounded-lg transition-all cursor-pointer"
                  style={{
                    backgroundColor: active
                      ? theme.accentSoft
                      : theme.surfaceElevated,
                    border: `1.5px solid ${active ? theme.accent : theme.border}`,
                  }}
                >
                  <span className="w-7 h-7 flex items-center justify-center">
                    <PieceIcon
                      type="n"
                      color="w"
                      pieceSet={set.id}
                      className="w-full h-full"
                    />
                  </span>
                  <span
                    className="text-[10px] font-medium leading-none"
                    style={{
                      color: active ? theme.accent : theme.textSecondary,
                    }}
                  >
                    {set.shortName}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </aside>
  );
}
