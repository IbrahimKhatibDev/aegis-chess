"use client";

import React, { memo } from "react";
import type { Color, PieceSymbol } from "chess.js";
import type { PieceSetId } from "@/lib/types";

export interface PieceSetMeta {
  id: PieceSetId;
  name: string;
  shortName: string;
  description: string;
}

export const PIECE_SETS: PieceSetMeta[] = [
  {
    id: "classic",
    name: "Classic Staunton",
    shortName: "Classic",
    description: "Refined tournament silhouettes",
  },
  {
    id: "minimal",
    name: "Neo Minimal",
    shortName: "Minimal",
    description: "Geometric modern flat design",
  },
  {
    id: "neon",
    name: "Royal Neon",
    shortName: "Neon",
    description: "Luminous duotone line-art",
  },
  {
    id: "pixel",
    name: "Arcade Pixel",
    shortName: "Pixel",
    description: "Crisp 16-bit retro sprites",
  },
];

interface PieceIconProps {
  type: PieceSymbol;
  color: Color;
  pieceSet: PieceSetId;
  className?: string;
}

// ============================================================================
// 1. CLASSIC STAUNTON
// ============================================================================
function ClassicPiece({
  type,
  color,
  className,
}: {
  type: PieceSymbol;
  color: Color;
  className?: string;
}) {
  const isWhite = color === "w";
  const fill = isWhite ? "#fbf7ee" : "#222026";
  const accentFill = isWhite ? "#e8dec8" : "#383542";
  const stroke = isWhite ? "#1c1917" : "#0b0a0e";
  const detail = isWhite ? "#1c1917" : "#ebe6dc";
  const rim = isWhite ? "none" : "rgba(255,255,255,0.22)";

  return (
    <svg
      viewBox="0 0 45 45"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <g
        fill={fill}
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {type === "k" && (
          <>
            {/* Cross */}
            <path d="M22.5 11.6V6M20 8h5" strokeWidth="1.8" stroke={isWhite ? stroke : detail} />
            {/* Center finial */}
            <path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" fill={fill} />
            {/* Side lobes */}
            <path d="M12.5 37c5.5 3.5 14.5 3.5 20 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-2.5-7.5-12-10.5-16-4-3 6 6 10.5 6 10.5v7" />
            {/* Base shading & bands */}
            <path d="M12.5 30c5.5-3 14.5-3 20 0" fill="none" stroke={detail} strokeWidth="1.35" />
            <path d="M12.5 33.5c5.5-3 14.5-3 20 0" fill="none" stroke={detail} strokeWidth="1.35" />
            <path d="M12.5 37c5.5-3 14.5-3 20 0" fill="none" stroke={detail} strokeWidth="1.35" />
            <path d="M11 39.5c6.5 2.5 16.5 2.5 23 0" fill="none" stroke={rim} strokeWidth="1" />
          </>
        )}

        {type === "q" && (
          <>
            {/* Crown orbs */}
            <circle cx="6" cy="12" r="2.2" fill={accentFill} />
            <circle cx="14" cy="9" r="2.2" fill={accentFill} />
            <circle cx="22.5" cy="8" r="2.3" fill={accentFill} />
            <circle cx="31" cy="9" r="2.2" fill={accentFill} />
            <circle cx="39" cy="12" r="2.2" fill={accentFill} />
            {/* Crown body */}
            <path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z" />
            {/* Waist & base */}
            <path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" />
            <path d="M11.5 30c3.5-1 18.5-1 22 0" fill="none" stroke={detail} strokeWidth="1.3" />
            <path d="M12 33.5c6-1 15-1 21 0" fill="none" stroke={detail} strokeWidth="1.3" />
            <path d="M11 38c6.5 1.2 16.5 1.2 23 0" fill="none" stroke={detail} strokeWidth="1.2" />
          </>
        )}

        {type === "r" && (
          <>
            {/* Base */}
            <path d="M9 39h27v-3H9v3z" />
            <path d="M12 36v-4h21v4H12z" fill={accentFill} />
            {/* Crenellations */}
            <path d="M11 14V9h4v2h5V9h5v2h5V9h4v5" />
            <path d="M34 14l-3 3H14l-3-3" />
            {/* Tower shaft */}
            <path d="M31 17v12.5H14V17" />
            <path d="M31 29.5l1.5 2.5h-20l1.5-2.5" />
            {/* Masonry detail lines */}
            <path d="M11 14h23" fill="none" stroke={detail} strokeWidth="1.2" />
            <path d="M14 17h17" fill="none" stroke={detail} strokeWidth="1.2" />
            <path d="M14 29.5h17" fill="none" stroke={detail} strokeWidth="1.2" />
            <path d="M12 35.5h21" fill="none" stroke={detail} strokeWidth="1.2" />
          </>
        )}

        {type === "b" && (
          <>
            {/* Ribbons */}
            <path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.35.49-2.32.47-3-.5 1.35-1.46 3-2 3-2z" />
            {/* Collar */}
            <path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z" />
            {/* Top finial */}
            <circle cx="22.5" cy="8" r="2.5" fill={accentFill} />
            {/* Cross & band details */}
            <path d="M17.5 26h10M15 30h15M22.5 15.5v5M20 18h5" fill="none" stroke={detail} strokeWidth="1.4" />
          </>
        )}

        {type === "n" && (
          <>
            {/* Head & neck */}
            <path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21" />
            {/* Muzzle & jaw */}
            <path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.04-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.99-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.99 2.5-3c1 0 1 3 1 3" />
            {/* Base */}
            <path d="M13 39h26v-3H13v3z" fill={accentFill} />
            {/* Eye & nostril & mane accent */}
            <circle cx="15" cy="15.5" r="1" fill={detail} stroke="none" />
            <circle cx="9.6" cy="25.5" r="0.85" fill={detail} stroke="none" />
            <path d="M25.5 12.5c6 2.5 9.5 8.5 9.5 21.5" fill="none" stroke={detail} strokeWidth="1.25" opacity="0.85" />
          </>
        )}

        {type === "p" && (
          <>
            {/* Weighted base & flared stem & head */}
            <path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" />
            <path d="M13 36.5h19" fill="none" stroke={detail} strokeWidth="1.25" />
            <path d="M18.5 25.5c2.2 1 5.8 1 8 0" fill="none" stroke={detail} strokeWidth="1.2" />
          </>
        )}
      </g>
    </svg>
  );
}

// ============================================================================
// 2. NEO MINIMAL (Bauhaus / Swiss Geometric Flat)
// ============================================================================
function MinimalPiece({
  type,
  color,
  className,
}: {
  type: PieceSymbol;
  color: Color;
  className?: string;
}) {
  const isWhite = color === "w";
  const primary = isWhite ? "#ffffff" : "#1e293b";
  const secondary = isWhite ? "#dde6f2" : "#334155";
  const stroke = isWhite ? "#1e293b" : "#090f1a";
  const accent = isWhite ? "#475569" : "#94a3b8";

  return (
    <svg
      viewBox="0 0 45 45"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <g stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
        {type === "k" && (
          <>
            <rect x="20.5" y="5" width="4" height="10" rx="1.5" fill={primary} />
            <rect x="17.5" y="7.5" width="10" height="4" rx="1.5" fill={primary} />
            <path d="M13 17h19l-2.5 16h-14L13 17z" fill={primary} />
            <path d="M22.5 17h9.5l-2.5 16h-7V17z" fill={secondary} stroke="none" />
            <path d="M13 17h19l-2.5 16h-14L13 17z" fill="none" />
            <rect x="11" y="33" width="23" height="6" rx="3" fill={primary} />
            <line x1="16" y1="22" x2="29" y2="22" stroke={accent} strokeWidth="1.6" />
          </>
        )}

        {type === "q" && (
          <>
            <circle cx="10.5" cy="11.5" r="2.3" fill={secondary} />
            <circle cx="22.5" cy="8.5" r="2.6" fill={primary} />
            <circle cx="34.5" cy="11.5" r="2.3" fill={secondary} />
            <path d="M10.5 15L16.5 23L22.5 12.5L28.5 23L34.5 15L31.5 33H13.5L10.5 15Z" fill={primary} />
            <path d="M22.5 12.5L28.5 23L34.5 15L31.5 33H22.5V12.5Z" fill={secondary} stroke="none" />
            <path d="M10.5 15L16.5 23L22.5 12.5L28.5 23L34.5 15L31.5 33H13.5L10.5 15Z" fill="none" />
            <rect x="11" y="33" width="23" height="6" rx="3" fill={primary} />
            <line x1="15.5" y1="28.5" x2="29.5" y2="28.5" stroke={accent} strokeWidth="1.5" />
          </>
        )}

        {type === "r" && (
          <>
            <path d="M12 10h5v4h3v-4h5v4h3v-4h5v8H12v-8z" fill={primary} />
            <path d="M14.5 18h16l1 15h-18l1-15z" fill={primary} />
            <path d="M22.5 18h8l1 15h-9V18z" fill={secondary} stroke="none" />
            <path d="M14.5 18h16l1 15h-18l1-15z" fill="none" />
            <rect x="11" y="33" width="23" height="6" rx="2.5" fill={primary} />
            <line x1="16" y1="22.5" x2="29" y2="22.5" stroke={accent} strokeWidth="1.5" />
          </>
        )}

        {type === "b" && (
          <>
            <circle cx="22.5" cy="8.5" r="2.6" fill={secondary} />
            <path d="M22.5 12C15 16.5 13 24 15.5 33h14C32 24 30 16.5 22.5 12Z" fill={primary} />
            <path d="M22.5 12C30 16.5 32 24 29.5 33h-7V12Z" fill={secondary} stroke="none" />
            <path d="M22.5 12C15 16.5 13 24 15.5 33h14C32 24 30 16.5 22.5 12Z" fill="none" />
            <line x1="18.5" y1="24.5" x2="26.5" y2="16.5" stroke={accent} strokeWidth="2.1" />
            <rect x="11.5" y="33" width="22" height="6" rx="3" fill={primary} />
          </>
        )}

        {type === "n" && (
          <>
            <path d="M14 33L16 23L10 24.5L9.5 20L17.5 11L19.5 7.5L23.5 10.5C30 12 34 18.5 33 33H14Z" fill={primary} />
            <path d="M23.5 10.5C30 12 34 18.5 33 33H24C25 22 23 16 20 14L23.5 10.5Z" fill={secondary} stroke="none" />
            <path d="M14 33L16 23L10 24.5L9.5 20L17.5 11L19.5 7.5L23.5 10.5C30 12 34 18.5 33 33H14Z" fill="none" />
            <circle cx="18.2" cy="16.2" r="1.4" fill={accent} stroke="none" />
            <rect x="11" y="33" width="24" height="6" rx="3" fill={primary} />
          </>
        )}

        {type === "p" && (
          <>
            <circle cx="22.5" cy="14.5" r="5.5" fill={primary} />
            <path d="M22.5 9a5.5 5.5 0 0 1 0 11V9z" fill={secondary} stroke="none" />
            <circle cx="22.5" cy="14.5" r="5.5" fill="none" />
            <path d="M17.5 21.5h10l3 11.5h-16l3-11.5z" fill={primary} />
            <path d="M22.5 21.5h5l3 11.5h-8V21.5z" fill={secondary} stroke="none" />
            <path d="M17.5 21.5h10l3 11.5h-16l3-11.5z" fill="none" />
            <rect x="12" y="33" width="21" height="6" rx="3" fill={primary} />
          </>
        )}
      </g>
    </svg>
  );
}

// ============================================================================
// 3. ROYAL NEON (Luminous Duotone Cyber Line-Art)
// ============================================================================
function NeonPiece({
  type,
  color,
  className,
}: {
  type: PieceSymbol;
  color: Color;
  className?: string;
}) {
  const isWhite = color === "w";
  const coreFill = isWhite ? "rgba(8, 26, 42, 0.88)" : "rgba(26, 9, 36, 0.9)";
  const outerStroke = isWhite ? "#22d3ee" : "#ff2e97";
  const innerStroke = isWhite ? "#e0f9ff" : "#f5b8ff";
  const glowColor = isWhite
    ? "drop-shadow(0 0 3px rgba(34, 211, 238, 0.65))"
    : "drop-shadow(0 0 3px rgba(255, 46, 151, 0.65))";

  return (
    <svg
      viewBox="0 0 45 45"
      className={className}
      style={{ filter: glowColor }}
      aria-hidden="true"
      focusable="false"
    >
      <g
        fill={coreFill}
        stroke={outerStroke}
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {type === "k" && (
          <>
            <path d="M22.5 5.5v8M18.5 9h8" stroke={innerStroke} strokeWidth="2.1" />
            <path d="M11 18l5-3 6.5 3.5L29 15l5 3-3.5 14h-16L11 18z" />
            <path d="M13 32h19l2 6.5H11L13 32z" />
            <path d="M22.5 18.5v13.5M16 25h13" fill="none" stroke={innerStroke} strokeWidth="1.25" />
          </>
        )}

        {type === "q" && (
          <>
            <path d="M8.5 14l6 10 3.5-12 4.5 11 4.5-11 3.5 12 6-10-4 18h-20l-4-18z" />
            <circle cx="8.5" cy="11.5" r="1.8" fill={innerStroke} stroke="none" />
            <circle cx="18" cy="9.5" r="1.8" fill={innerStroke} stroke="none" />
            <circle cx="27" cy="9.5" r="1.8" fill={innerStroke} stroke="none" />
            <circle cx="36.5" cy="11.5" r="1.8" fill={innerStroke} stroke="none" />
            <path d="M12.5 32h20l2 6.5h-24l2-6.5z" />
            <line x1="15" y1="28.5" x2="30" y2="28.5" stroke={innerStroke} strokeWidth="1.3" />
          </>
        )}

        {type === "r" && (
          <>
            <path d="M11 9.5h5.5v4.5h3.5V9.5h5v4.5h3.5V9.5H34v8.5l-3 2.5v11.5h2.5l1.5 6.5H10l1.5-6.5H14V20.5l-3-2.5V9.5z" />
            <path d="M14 20.5h17M14 32h17M19 24v5M26 24v5" fill="none" stroke={innerStroke} strokeWidth="1.3" />
          </>
        )}

        {type === "b" && (
          <>
            <polygon points="22.5,6.5 25.5,9.5 22.5,12.5 19.5,9.5" fill={innerStroke} stroke="none" />
            <path d="M22.5 12.5L31 21l-2.5 11h-12L14 21l8.5-8.5z" />
            <path d="M13 32h19l2 6.5H11L13 32z" />
            <path d="M22.5 17v9M18.5 21.5h8" fill="none" stroke={innerStroke} strokeWidth="1.5" />
          </>
        )}

        {type === "n" && (
          <>
            <path d="M13 32l3.5-10-6.5 1.5L9 19l8-9 2.5-3.5L23.5 10l6.5 3.5L34 23l-1.5 9H13z" />
            <path d="M11 32h23l1.5 6.5h-26L11 32z" />
            <path d="M22.5 13.5L28 17l2 11" fill="none" stroke={innerStroke} strokeWidth="1.35" />
            <polygon points="17.5,15 19.8,16.2 17.5,17.4" fill={innerStroke} stroke="none" />
          </>
        )}

        {type === "p" && (
          <>
            <polygon points="22.5,9 28,14.5 22.5,20 17,14.5" />
            <path d="M17.5 22h10l3.5 10H14l3.5-10z" />
            <path d="M12.5 32h20l1.5 6.5h-23l1.5-6.5z" />
            <line x1="22.5" y1="12.5" x2="22.5" y2="16.5" stroke={innerStroke} strokeWidth="1.5" />
            <line x1="17" y1="27.5" x2="28" y2="27.5" stroke={innerStroke} strokeWidth="1.2" />
          </>
        )}
      </g>
    </svg>
  );
}

// ============================================================================
// 4. ARCADE PIXEL (Crisp 18x18 Retro Sprites with Distinct Silhouettes)
// Legend: . = empty, # = outline, W = main fill, H = highlight, S = shadow, A = accent
// ============================================================================
const PIXEL_SPRITES: Record<PieceSymbol, string[]> = {
  // Tallest piece: bold cross on top, broad imperial crown & collar
  k: [
    ".......####.......",
    ".......#AA#.......",
    ".....###AA###.....",
    ".....#AAAAAA#.....",
    ".....###AA###.....",
    "...#####AA#####...",
    "..#HWWWW##WWWWS#..",
    ".#HWWWW#AA#WWWWS#.",
    ".#HWWWWWWWWWWWSS#.",
    "..#HWWWWWWWWWWSS#.",
    "...#HWWWWWWWWSS#..",
    "...##AAAAAAAA##...",
    "...#HWWWWWWWWSS#..",
    "..#HWWWWWWWWWWSS#.",
    "..##############..",
    ".#HWWWWWWWWWWWWSS#",
    ".################.",
    "..................",
  ],
  // Wide 5-point jagged coronet with jewel tips & cinched hourglass waist
  q: [
    "........##........",
    ".##....#AA#....##.",
    "#AA#.##.##.##.#AA#",
    ".###.#A#..#A#.###.",
    ".#HW##HW##WS##WS#.",
    "..#HWWWWWWWWWWWS#.",
    "..#HWWW#AA#WWWSS#.",
    "...#HWWWWWWWWSS#..",
    "....#HWWWWWWSS#...",
    "....##AAAAAA##....",
    "....#HWWWWWWSS#...",
    "...#HWWWWWWWWSS#..",
    "...#HWWWWWWWWSS#..",
    "..#HWWWWWWWWWWSS#.",
    "..##############..",
    ".#HWWWWWWWWWWWWSS#",
    ".################.",
    "..................",
  ],
  // Flat-topped castle turret with deep battlements, straight walls & arrow-slit window
  r: [
    "..................",
    "..................",
    "..####..##..####..",
    "..#HW#..##..#WS#..",
    "..#HW###HW###WS#..",
    "..#HWWWWWWWWWWWS#.",
    "..##############..",
    "...#HWWWWWWWWSS#..",
    "...#HWWW##WWWSS#..",
    "...#HWWW##WWWSS#..",
    "...#HWWW##WWWSS#..",
    "...#HWWWWWWWWSS#..",
    "...#HWWWWWWWWSS#..",
    "..#HWWWWWWWWWWSS#.",
    "..##############..",
    ".#HWWWWWWWWWWWWSS#",
    ".################.",
    "..................",
  ],
  // Slender pointed almond mitre with top finial & bold diagonal cleft
  b: [
    "..................",
    ".......####.......",
    ".......#AA#.......",
    "......######......",
    ".....#HWWWW#......",
    "....#HWWWW#A#.....",
    "...#HWWWW#A#S#....",
    "...#HWWW#A#WSS#...",
    "...#HWWWWWWWWSS#..",
    "....#HWWWWWWSS#...",
    ".....##AAAA##.....",
    ".....#HWWWWSS#....",
    "....#HWWWWWWSS#...",
    "...#HWWWWWWWWSS#..",
    "...############...",
    "..#HWWWWWWWWWWSS#.",
    "..##############..",
    "..................",
  ],
  // Side-profile horse head with ear, jutting snout, eye, open jaw & accented mane
  n: [
    "..................",
    ".......###........",
    "......#HW###......",
    ".....#HWWWW##.....",
    "....#HWWWWWW##....",
    "...#HW#WWWWWAS#...",
    "..#HWWWWWWWWASS#..",
    ".#HWWWWWWWWWWASS#.",
    ".#H#WWWWWWWWWASS#.",
    ".####.##HWWWWASS#.",
    ".......#HWWWWASS#.",
    "......#HWWWWWASS#.",
    ".....#HWWWWWWWS#..",
    "....#HWWWWWWWWSS#.",
    "...#############..",
    "..#HWWWWWWWWWWWSS#",
    "..###############.",
    "..................",
  ],
  // Noticeably shorter & narrower compact pawn with simple round head
  p: [
    "..................",
    "..................",
    "..................",
    "..................",
    "..................",
    "......######......",
    ".....#HWWWW#......",
    ".....#HWWWWS#.....",
    ".....#HWWWSS#.....",
    "......######......",
    "......#HWWSS#.....",
    ".....#HWWWWSS#....",
    ".....#HWWWWSS#....",
    "....#HWWWWWWSS#...",
    "....##########....",
    "...#HWWWWWWWWSS#..",
    "...############...",
    "..................",
  ],
};

type PixelToken = "#" | "W" | "H" | "S" | "A";

interface PixelRun {
  x: number;
  y: number;
  w: number;
  ch: PixelToken;
}

// Precompute horizontal runs once at module load for tiny SVG DOM trees
const PIXEL_RUNS: Record<PieceSymbol, PixelRun[]> = (
  ["k", "q", "r", "b", "n", "p"] as PieceSymbol[]
).reduce(
  (acc, sym) => {
    const runs: PixelRun[] = [];
    const rows = PIXEL_SPRITES[sym];
    for (let y = 0; y < rows.length; y++) {
      const row = rows[y];
      let x = 0;
      while (x < row.length) {
        const ch = row[x];
        if (ch === ".") {
          x++;
          continue;
        }
        let end = x + 1;
        while (end < row.length && row[end] === ch) end++;
        runs.push({
          x,
          y,
          w: end - x,
          ch: ch as PixelToken,
        });
        x = end;
      }
    }
    acc[sym] = runs;
    return acc;
  },
  {} as Record<PieceSymbol, PixelRun[]>
);

const PIXEL_PALETTES: Record<Color, Record<PixelToken, string>> = {
  w: {
    "#": "#161321",
    W: "#faf6ec",
    H: "#ffffff",
    S: "#c5bdd4",
    A: "#f59e0b",
  },
  b: {
    "#": "#090810",
    W: "#33364f",
    H: "#8f9ac2",
    S: "#1d1f33",
    A: "#cbd5e1",
  },
};

function PixelPiece({
  type,
  color,
  className,
}: {
  type: PieceSymbol;
  color: Color;
  className?: string;
}) {
  const palette = PIXEL_PALETTES[color];
  const runs = PIXEL_RUNS[type];

  return (
    <svg
      viewBox="0 0 18 18"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {runs.map((run, idx) => (
        <rect
          key={idx}
          x={run.x}
          y={run.y}
          width={run.w}
          height={1}
          fill={palette[run.ch]}
        />
      ))}
    </svg>
  );
}

// ============================================================================
// PUBLIC COMPONENT
// ============================================================================
export const PieceIcon = memo(function PieceIcon({
  type,
  color,
  pieceSet,
  className = "w-full h-full",
}: PieceIconProps) {
  switch (pieceSet) {
    case "classic":
      return <ClassicPiece type={type} color={color} className={className} />;
    case "minimal":
      return <MinimalPiece type={type} color={color} className={className} />;
    case "neon":
      return <NeonPiece type={type} color={color} className={className} />;
    case "pixel":
      return <PixelPiece type={type} color={color} className={className} />;
  }
});
