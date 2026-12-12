"use client";

import React, { memo } from "react";
import type { Color, PieceSymbol } from "chess.js";
import { Bot, Clock, Infinity as InfinityIcon, User } from "lucide-react";
import type { AppTheme } from "@/lib/themes";
import type { PieceSetId } from "@/lib/types";
import { PieceIcon } from "./PieceIcons";

interface PlayerBarProps {
  label: string;
  sublabel?: string;
  color: Color;
  isAI: boolean;
  isActiveTurn: boolean;
  isThinking: boolean;
  timeMs: number | null; // null = untimed
  capturedPieces: PieceSymbol[];
  materialAdvantage: number;
  pieceSet: PieceSetId;
  theme: AppTheme;
}

function formatClock(ms: number): string {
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

export const PlayerBar = memo(function PlayerBar({
  label,
  sublabel,
  color,
  isAI,
  isActiveTurn,
  isThinking,
  timeMs,
  capturedPieces,
  materialAdvantage,
  pieceSet,
  theme,
}: PlayerBarProps) {
  const capturedColor: Color = color === "w" ? "b" : "w";
  const isLowTime = timeMs !== null && timeMs > 0 && timeMs < 15_000;
  const isFlagged = timeMs !== null && timeMs <= 0;

  return (
    <div
      className={`flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl transition-all duration-200 ${
        theme.backdropBlur ? "backdrop-blur-md" : ""
      }`}
      style={{
        backgroundColor: theme.surfaceBg,
        border: `1px solid ${isActiveTurn ? theme.borderStrong : theme.border}`,
      }}
    >
      {/* Left: Avatar + Name + Captured Pieces */}
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <div
          className="relative flex-shrink-0 w-9 h-9 rounded-lg flex items-center justify-center"
          style={{
            backgroundColor: isActiveTurn
              ? theme.accentSoft
              : theme.surfaceElevated,
            border: `1px solid ${isActiveTurn ? theme.accent : theme.border}`,
            color: isActiveTurn ? theme.accent : theme.textSecondary,
          }}
        >
          {isAI ? <Bot className="w-4.5 h-4.5" /> : <User className="w-4.5 h-4.5" />}
          <span
            className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2"
            style={{
              backgroundColor: color === "w" ? "#f8fafc" : "#18181b",
              borderColor: theme.isDark ? "#0f172a" : "#ffffff",
            }}
            title={color === "w" ? "Playing White" : "Playing Black"}
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span
              className="text-sm font-semibold truncate"
              style={{ color: theme.textPrimary }}
            >
              {label}
            </span>
            {sublabel && (
              <span
                className="text-[11px] font-medium px-1.5 py-0.5 rounded-md hidden sm:inline-block"
                style={{
                  backgroundColor: theme.surfaceElevated,
                  color: theme.textSecondary,
                }}
              >
                {sublabel}
              </span>
            )}
            {isThinking && (
              <span
                className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-0.5 rounded-full"
                style={{
                  backgroundColor: theme.accentSoft,
                  color: theme.accent,
                }}
              >
                <span className="flex gap-0.5">
                  <span
                    className="w-1 h-1 rounded-full animate-bounce"
                    style={{
                      backgroundColor: theme.accent,
                      animationDelay: "0ms",
                    }}
                  />
                  <span
                    className="w-1 h-1 rounded-full animate-bounce"
                    style={{
                      backgroundColor: theme.accent,
                      animationDelay: "120ms",
                    }}
                  />
                  <span
                    className="w-1 h-1 rounded-full animate-bounce"
                    style={{
                      backgroundColor: theme.accent,
                      animationDelay: "240ms",
                    }}
                  />
                </span>
                AI is thinking…
              </span>
            )}
          </div>

          {/* Captured pieces + material badge */}
          <div className="flex items-center gap-1.5 mt-0.5 min-h-[20px]">
            {capturedPieces.length > 0 ? (
              <div className="flex items-center -space-x-1.5 overflow-hidden">
                {capturedPieces.map((sym, idx) => (
                  <span
                    key={`${sym}-${idx}`}
                    className="w-4.5 h-4.5 inline-flex items-center justify-center flex-shrink-0"
                  >
                    <PieceIcon
                      type={sym}
                      color={capturedColor}
                      pieceSet={pieceSet}
                      className="w-full h-full"
                    />
                  </span>
                ))}
              </div>
            ) : (
              <span
                className="text-[11px]"
                style={{ color: theme.textMuted }}
              >
                {color === "w" ? "White" : "Black"}
              </span>
            )}
            {materialAdvantage > 0 && (
              <span
                className="text-[11px] font-bold px-1.5 py-0.2 rounded-md leading-tight"
                style={{
                  backgroundColor: theme.accentSoft,
                  color: theme.accent,
                }}
              >
                +{materialAdvantage}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Right: Chess Clock */}
      <div
        className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-mono text-base sm:text-lg font-bold tracking-tight tabular-nums transition-colors duration-200 ${
          isActiveTurn && isLowTime ? "animate-pulse" : ""
        }`}
        style={{
          backgroundColor: isFlagged
            ? theme.danger
            : isActiveTurn && isLowTime
              ? theme.danger
              : isActiveTurn
                ? theme.clockActiveBg
                : theme.clockIdleBg,
          color:
            isFlagged || (isActiveTurn && isLowTime)
              ? "#ffffff"
              : isActiveTurn
                ? theme.clockActiveText
                : theme.clockIdleText,
          border: `1px solid ${
            isFlagged || (isActiveTurn && isLowTime)
              ? theme.danger
              : isActiveTurn
                ? "transparent"
                : theme.border
          }`,
        }}
        aria-label={`${label} clock`}
      >
        {timeMs === null ? (
          <InfinityIcon className="w-5 h-5 opacity-80" />
        ) : (
          <>
            <Clock className="w-3.5 h-3.5 opacity-75" />
            <span>{formatClock(timeMs)}</span>
          </>
        )}
      </div>
    </div>
  );
});
