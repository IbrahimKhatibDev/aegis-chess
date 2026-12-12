"use client";

import React, { useEffect } from "react";
import type { Color, PieceSymbol } from "chess.js";
import { X } from "lucide-react";
import type { AppTheme } from "@/lib/themes";
import type { PieceSetId } from "@/lib/types";
import { PieceIcon } from "./PieceIcons";

interface PromotionModalProps {
  color: Color;
  pieceSet: PieceSetId;
  theme: AppTheme;
  onSelect: (piece: Exclude<PieceSymbol, "p" | "k">) => void;
  onCancel: () => void;
}

const PROMOTION_CHOICES: {
  piece: Exclude<PieceSymbol, "p" | "k">;
  label: string;
}[] = [
  { piece: "q", label: "Queen" },
  { piece: "r", label: "Rook" },
  { piece: "b", label: "Bishop" },
  { piece: "n", label: "Knight" },
];

export function PromotionModal({
  color,
  pieceSet,
  theme,
  onSelect,
  onCancel,
}: PromotionModalProps) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onCancel]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
      aria-label="Choose promotion piece"
    >
      <div
        className="w-full max-w-xs rounded-2xl p-4 shadow-2xl"
        style={{
          backgroundColor: theme.surfaceBg,
          border: `1.5px solid ${theme.borderStrong}`,
          color: theme.textPrimary,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-sm font-bold">Promote Pawn</h2>
            <p className="text-xs" style={{ color: theme.textMuted }}>
              Choose a piece to complete the promotion
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 rounded-lg cursor-pointer"
            style={{
              backgroundColor: theme.surfaceElevated,
              color: theme.textSecondary,
            }}
            aria-label="Cancel promotion"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {PROMOTION_CHOICES.map(({ piece, label }) => (
            <button
              key={piece}
              type="button"
              onClick={() => onSelect(piece)}
              className="flex flex-col items-center gap-1.5 p-2.5 rounded-xl transition-transform hover:scale-105 active:scale-95 cursor-pointer"
              style={{
                backgroundColor: theme.surfaceElevated,
                border: `1px solid ${theme.borderStrong}`,
              }}
            >
              <span className="w-11 h-11 flex items-center justify-center">
                <PieceIcon
                  type={piece}
                  color={color}
                  pieceSet={pieceSet}
                  className="w-full h-full"
                />
              </span>
              <span
                className="text-[11px] font-semibold"
                style={{ color: theme.textPrimary }}
              >
                {label}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
