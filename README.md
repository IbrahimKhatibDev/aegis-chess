# Aegis Chess

A complete, 100% client-side chess web app built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **`chess.js`**, and **`lucide-react`**. Zero backend, zero database, zero environment variables, and zero external audio or image URLs — ready to deploy straight to Vercel's free tier.

## Features

- **Full FIDE Rules (`chess.js`)**: Legal move validation, castling, en passant, pawn promotion modal, check, checkmate, stalemate, threefold repetition, 50-move rule, and insufficient material detection.
- **Play vs AI (4 Difficulty Levels)**: Self-contained TypeScript engine (`lib/ai.ts`) using Iterative Deepening Minimax with Alpha-Beta pruning, MVV-LVA move ordering, Quiescence search, and middlegame/endgame Piece-Square Tables across **Beginner**, **Casual**, **Club**, and **Master** levels.
- **Play a Friend (Real-Time Invite Link)**: Generate a shareable invite link (`/?join=CODE`) or room code powered by peer-to-peer WebRTC (`peerjs`) — zero backend, zero database, and zero environment variables. Supports live move & clock sync, two-way draw offers, resignation, and color-swapping rematches.
- **Pass & Play (Local 2-Player)**: Local multiplayer with an optional **Auto-flip board on turn** toggle.
- **Live Chess Clocks**: Untimed, Bullet (`1+0`), Blitz (`3+2`, `5+0`), and Rapid (`10+0`) with increment support and timeout (flag) detection.
- **4 Custom Inline SVG Piece Sets**:
  - **Classic Staunton** — refined tournament silhouettes
  - **Neo Minimal** — geometric modern flat-design icons
  - **Royal Neon** — luminous duotone line-art
  - **Arcade Pixel** — crisp 16-bit retro pixel sprites
- **6 Cohesive Full-App Themes** (persisted in `localStorage`):
  - **Walnut & Brass**, **Emerald Club**, **Midnight Obsidian**, **Cyberpunk Neon**, **Matcha & Sakura**, and **Nordic Frost**
- **Tactile Board UX & Procedural Web Audio**:
  - Click-to-move and smooth pointer drag-and-drop (desktop mouse + mobile touch)
  - Legal move dots/capture rings, last-move highlights, check glow, hint move arrow, toggleable coordinates, and smooth piece slide transitions
  - Synthesized Web Audio API sound effects (move, capture, castle, check, promotion, game over, low-time tick) with header mute toggle
- **History & Export**: Clickable algebraic move list (`1. e4 e5 ...`) with step-back/step-forward board review, keyboard shortcuts (`←`/`→`, `F`, `H`, `Ctrl/Cmd+Z`), and one-click Copy FEN / Copy PGN.

## Local Development

```bash
npm install && npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Deploy to Vercel

Zero configuration or environment variables required:

```bash
npx vercel --prod
```

Or import the repository directly in the [Vercel Dashboard](https://vercel.com/new) and click **Deploy**.
