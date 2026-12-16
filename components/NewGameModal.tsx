"use client";

import React, { useEffect, useState } from "react";
import {
  Bot,
  Clock,
  History,
  Link2,
  Play,
  Repeat,
  Shuffle,
  Users,
  X,
} from "lucide-react";
import type { AppTheme } from "@/lib/themes";
import {
  DIFFICULTY_META,
  TIME_CONTROLS,
  type AIDifficulty,
  type GameMode,
  type PieceSetId,
  type SideChoice,
  type TimeControlId,
} from "@/lib/types";
import { PieceIcon } from "./PieceIcons";

interface NewGameModalProps {
  theme: AppTheme;
  pieceSet: PieceSetId;
  initialMode: GameMode;
  initialSide: SideChoice;
  initialDifficulty: AIDifficulty;
  initialTimeControl: TimeControlId;
  initialAutoFlip: boolean;
  initialUndoResetsTime: boolean;
  onStart: (options: {
    mode: Exclude<GameMode, "online">;
    sideChoice: SideChoice;
    difficulty: AIDifficulty;
    timeControlId: TimeControlId;
    autoFlip: boolean;
    undoResetsTime: boolean;
  }) => void;
  onOpenFriendInvite: () => void;
  onClose: () => void;
}

const DIFFICULTIES: AIDifficulty[] = [
  "beginner",
  "casual",
  "intermediate",
  "club",
  "master",
  "grandmaster",
];

export function NewGameModal({
  theme,
  pieceSet,
  initialMode,
  initialSide,
  initialDifficulty,
  initialTimeControl,
  initialAutoFlip,
  initialUndoResetsTime,
  onStart,
  onOpenFriendInvite,
  onClose,
}: NewGameModalProps) {
  const [mode, setMode] = useState<Exclude<GameMode, "online">>(
    initialMode === "pvp" ? "pvp" : "ai"
  );
  const [sideChoice, setSideChoice] = useState<SideChoice>(initialSide);
  const [difficulty, setDifficulty] = useState<AIDifficulty>(initialDifficulty);
  const [timeControlId, setTimeControlId] =
    useState<TimeControlId>(initialTimeControl);
  const [autoFlip, setAutoFlip] = useState<boolean>(initialAutoFlip);
  const [undoResetsTime, setUndoResetsTime] = useState<boolean>(
    initialUndoResetsTime
  );

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="New Game Setup"
    >
      <div
        className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl p-5 shadow-2xl space-y-4"
        style={{
          backgroundColor: theme.surfaceBg,
          border: `1.5px solid ${theme.borderStrong}`,
          color: theme.textPrimary,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold tracking-tight">New Match</h2>
            <p className="text-xs" style={{ color: theme.textMuted }}>
              Configure opponent, side, and time control
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg cursor-pointer"
            style={{
              backgroundColor: theme.surfaceElevated,
              color: theme.textSecondary,
            }}
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Selector */}
        <div>
          <label
            className="block text-[11px] font-semibold uppercase tracking-wider mb-1.5"
            style={{ color: theme.textSecondary }}
          >
            Game Mode
          </label>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setMode("ai")}
              className="flex flex-col items-center text-center gap-1 p-2.5 rounded-xl transition-all cursor-pointer"
              style={{
                backgroundColor:
                  mode === "ai" ? theme.accentSoft : theme.surfaceElevated,
                border: `1.5px solid ${mode === "ai" ? theme.accent : theme.border}`,
              }}
            >
              <Bot
                className="w-5 h-5"
                style={{
                  color: mode === "ai" ? theme.accent : theme.textSecondary,
                }}
              />
              <div className="text-xs font-bold leading-tight">vs AI</div>
              <div className="text-[10px]" style={{ color: theme.textMuted }}>
                6 levels
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMode("pvp")}
              className="flex flex-col items-center text-center gap-1 p-2.5 rounded-xl transition-all cursor-pointer"
              style={{
                backgroundColor:
                  mode === "pvp" ? theme.accentSoft : theme.surfaceElevated,
                border: `1.5px solid ${mode === "pvp" ? theme.accent : theme.border}`,
              }}
            >
              <Users
                className="w-5 h-5"
                style={{
                  color: mode === "pvp" ? theme.accent : theme.textSecondary,
                }}
              />
              <div className="text-xs font-bold leading-tight">Pass &amp; Play</div>
              <div className="text-[10px]" style={{ color: theme.textMuted }}>
                Same device
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenFriendInvite}
              className="flex flex-col items-center text-center gap-1 p-2.5 rounded-xl transition-all hover:brightness-105 cursor-pointer"
              style={{
                backgroundColor: theme.surfaceElevated,
                border: `1.5px solid ${theme.borderStrong}`,
              }}
            >
              <Link2 className="w-5 h-5" style={{ color: theme.accent }} />
              <div className="text-xs font-bold leading-tight">Play Friend</div>
              <div className="text-[10px]" style={{ color: theme.textMuted }}>
                Invite link
              </div>
            </button>
          </div>
        </div>

        {/* AI Options */}
        {mode === "ai" ? (
          <>
            {/* Side Picker */}
            <div>
              <label
                className="block text-[11px] font-semibold uppercase tracking-wider mb-1.5"
                style={{ color: theme.textSecondary }}
              >
                Play As
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "w", label: "White" },
                    { id: "random", label: "Random" },
                    { id: "b", label: "Black" },
                  ] as const
                ).map((opt) => {
                  const active = sideChoice === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSideChoice(opt.id)}
                      className="flex flex-col items-center gap-1 py-2 px-2 rounded-xl transition-all cursor-pointer"
                      style={{
                        backgroundColor: active
                          ? theme.accentSoft
                          : theme.surfaceElevated,
                        border: `1.5px solid ${active ? theme.accent : theme.border}`,
                      }}
                    >
                      <span className="w-7 h-7 flex items-center justify-center">
                        {opt.id === "random" ? (
                          <Shuffle
                            className="w-5 h-5"
                            style={{
                              color: active ? theme.accent : theme.textSecondary,
                            }}
                          />
                        ) : (
                          <PieceIcon
                            type="k"
                            color={opt.id}
                            pieceSet={pieceSet}
                            className="w-full h-full"
                          />
                        )}
                      </span>
                      <span
                        className="text-xs font-semibold"
                        style={{
                          color: active ? theme.accent : theme.textPrimary,
                        }}
                      >
                        {opt.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Difficulty Picker */}
            <div>
              <label
                className="block text-[11px] font-semibold uppercase tracking-wider mb-1.5"
                style={{ color: theme.textSecondary }}
              >
                AI Difficulty · Stockfish NNUE
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {DIFFICULTIES.map((lvl) => {
                  const meta = DIFFICULTY_META[lvl];
                  const active = difficulty === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setDifficulty(lvl)}
                      className="p-2.5 rounded-xl text-left transition-all cursor-pointer"
                      style={{
                        backgroundColor: active
                          ? theme.accentSoft
                          : theme.surfaceElevated,
                        border: `1.5px solid ${active ? theme.accent : theme.border}`,
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className="text-xs font-bold"
                          style={{
                            color: active ? theme.accent : theme.textPrimary,
                          }}
                        >
                          {meta.label}
                        </span>
                        <span
                          className="text-[10px] font-mono font-semibold"
                          style={{ color: theme.textMuted }}
                        >
                          {meta.rating}
                        </span>
                      </div>
                      <p
                        className="text-[10px] mt-0.5 leading-snug"
                        style={{ color: theme.textMuted }}
                      >
                        {meta.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        ) : (
          /* Pass & Play Auto-Flip Toggle */
          <button
            type="button"
            onClick={() => setAutoFlip((v) => !v)}
            className="w-full flex items-center justify-between p-3 rounded-xl transition-all cursor-pointer"
            style={{
              backgroundColor: autoFlip
                ? theme.accentSoft
                : theme.surfaceElevated,
              border: `1.5px solid ${autoFlip ? theme.accent : theme.border}`,
            }}
          >
            <div className="flex items-center gap-2.5 text-left">
              <Repeat
                className="w-4.5 h-4.5"
                style={{
                  color: autoFlip ? theme.accent : theme.textSecondary,
                }}
              />
              <div>
                <div className="text-xs font-bold">
                  Auto-flip board on turn
                </div>
                <div className="text-[10px]" style={{ color: theme.textMuted }}>
                  Automatically rotates perspective after each move
                </div>
              </div>
            </div>
            <span
              className="text-xs font-bold px-2 py-0.5 rounded-md"
              style={{
                backgroundColor: autoFlip ? theme.accent : theme.surfaceBg,
                color: autoFlip ? theme.accentText : theme.textMuted,
              }}
            >
              {autoFlip ? "ON" : "OFF"}
            </span>
          </button>
        )}

        {/* Time Control */}
        <div>
          <label
            className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider mb-1.5"
            style={{ color: theme.textSecondary }}
          >
            <Clock className="w-3.5 h-3.5" style={{ color: theme.accent }} />
            Time Control
          </label>
          <div className="grid grid-cols-5 gap-1.5">
            {TIME_CONTROLS.map((tc) => {
              const active = timeControlId === tc.id;
              return (
                <button
                  key={tc.id}
                  type="button"
                  onClick={() => setTimeControlId(tc.id)}
                  className="flex flex-col items-center py-2 px-1 rounded-xl transition-all cursor-pointer"
                  style={{
                    backgroundColor: active
                      ? theme.accentSoft
                      : theme.surfaceElevated,
                    border: `1.5px solid ${active ? theme.accent : theme.border}`,
                  }}
                >
                  <span
                    className="text-xs font-bold font-mono"
                    style={{
                      color: active ? theme.accent : theme.textPrimary,
                    }}
                  >
                    {tc.shortLabel}
                  </span>
                  <span
                    className="text-[9px] font-medium mt-0.5"
                    style={{ color: theme.textMuted }}
                  >
                    {tc.category}
                  </span>
                </button>
              );
            })}
          </div>
          {/* Undo resets time toggle (when timed) */}
          {timeControlId !== "untimed" && (
            <button
              type="button"
              onClick={() => setUndoResetsTime((v) => !v)}
              className="mt-2 w-full flex items-center justify-between px-3 py-2 rounded-xl transition-all cursor-pointer"
              style={{
                backgroundColor: undoResetsTime
                  ? theme.accentSoft
                  : theme.surfaceElevated,
                border: `1.5px solid ${undoResetsTime ? theme.accent : theme.border}`,
              }}
            >
              <div className="flex items-center gap-2 text-left">
                <History
                  className="w-4 h-4 shrink-0"
                  style={{
                    color: undoResetsTime ? theme.accent : theme.textSecondary,
                  }}
                />
                <div>
                  <div className="text-xs font-bold">Undo restores clock</div>
                  <div
                    className="text-[10px]"
                    style={{ color: theme.textMuted }}
                  >
                    Rewinds remaining time when undoing moves
                  </div>
                </div>
              </div>
              <span
                className="text-[11px] font-bold px-2 py-0.5 rounded-md"
                style={{
                  backgroundColor: undoResetsTime
                    ? theme.accent
                    : theme.surfaceBg,
                  color: undoResetsTime ? theme.accentText : theme.textMuted,
                }}
              >
                {undoResetsTime ? "ON" : "OFF"}
              </span>
            </button>
          )}
        </div>

        {/* Start CTA */}
        <button
          type="button"
          onClick={() =>
            onStart({
              mode,
              sideChoice,
              difficulty,
              timeControlId,
              autoFlip,
              undoResetsTime,
            })
          }
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold shadow-lg transition-all hover:brightness-110 active:scale-[0.99] cursor-pointer"
          style={{
            backgroundColor: theme.accent,
            color: theme.accentText,
          }}
        >
          <Play className="w-4 h-4 fill-current" />
          Start Match
        </button>
      </div>
    </div>
  );
}
