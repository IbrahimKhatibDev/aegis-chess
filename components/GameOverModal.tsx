"use client";

import React from "react";
import { Eye, Handshake, RotateCcw, Settings2, Trophy } from "lucide-react";
import type { AppTheme } from "@/lib/themes";
import type { GameOverState } from "@/lib/types";

interface GameOverModalProps {
  result: GameOverState;
  totalPlies: number;
  theme: AppTheme;
  rematchState?: "idle" | "sent" | "received" | "disabled";
  onRematch: () => void;
  onNewSetup: () => void;
  onDismiss: () => void;
}

export function GameOverModal({
  result,
  totalPlies,
  theme,
  rematchState = "idle",
  onRematch,
  onNewSetup,
  onDismiss,
}: GameOverModalProps) {
  const isDraw = result.winner === "draw";
  const headline = isDraw
    ? "Game Drawn"
    : result.winner === "w"
      ? "White Wins"
      : "Black Wins";
  const totalMoves = Math.ceil(totalPlies / 2);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
      onClick={onDismiss}
      role="dialog"
      aria-modal="true"
      aria-label="Game Over Summary"
    >
      <div
        className="w-full max-w-sm rounded-2xl p-6 shadow-2xl text-center space-y-4"
        style={{
          backgroundColor: theme.surfaceBg,
          border: `1.5px solid ${theme.borderStrong}`,
          color: theme.textPrimary,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="mx-auto w-14 h-14 rounded-2xl flex items-center justify-center"
          style={{
            backgroundColor: theme.accentSoft,
            border: `1.5px solid ${theme.accent}`,
            color: theme.accent,
          }}
        >
          {isDraw ? (
            <Handshake className="w-7 h-7" />
          ) : (
            <Trophy className="w-7 h-7" />
          )}
        </div>

        <div>
          <span
            className="inline-block text-[11px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full mb-2"
            style={{
              backgroundColor: theme.accentSoft,
              color: theme.accent,
            }}
          >
            {result.reason}
          </span>
          <h2 className="text-2xl font-extrabold tracking-tight">{headline}</h2>
          <p className="text-xs mt-1" style={{ color: theme.textSecondary }}>
            {result.detail}
          </p>
        </div>

        {/* Compact match stats */}
        <div
          className="grid grid-cols-2 gap-2 p-3 rounded-xl"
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
              Result
            </div>
            <div className="text-sm font-bold font-mono mt-0.5">
              {isDraw ? "½ – ½" : result.winner === "w" ? "1 – 0" : "0 – 1"}
            </div>
          </div>
          <div>
            <div
              className="text-[10px] uppercase tracking-wider font-semibold"
              style={{ color: theme.textMuted }}
            >
              Total Moves
            </div>
            <div className="text-sm font-bold font-mono mt-0.5">
              {totalMoves} {totalMoves === 1 ? "move" : "moves"}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="space-y-2 pt-1">
          {rematchState === "received" && (
            <div
              className="px-3 py-1.5 rounded-lg text-xs font-semibold"
              style={{
                backgroundColor: theme.accentSoft,
                color: theme.accent,
              }}
            >
              Your friend wants a rematch!
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onRematch}
              disabled={rematchState === "sent" || rematchState === "disabled"}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold transition-all hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              style={{
                backgroundColor: theme.accent,
                color: theme.accentText,
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {rematchState === "sent"
                ? "Waiting…"
                : rematchState === "received"
                  ? "Accept Rematch"
                  : "Rematch"}
            </button>

            <button
              type="button"
              onClick={onNewSetup}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer"
              style={{
                backgroundColor: theme.surfaceElevated,
                color: theme.textPrimary,
                border: `1px solid ${theme.borderStrong}`,
              }}
            >
              <Settings2 className="w-3.5 h-3.5" />
              New Setup
            </button>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium transition-opacity hover:opacity-90 cursor-pointer"
            style={{ color: theme.textSecondary }}
          >
            <Eye className="w-3.5 h-3.5" />
            Review Final Board
          </button>
        </div>
      </div>
    </div>
  );
}
