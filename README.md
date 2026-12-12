# Aegis Chess

**[Play Live → aegis-chess.vercel.app](https://aegis-chess.vercel.app)**

A complete, 100% client-side chess web app built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **`chess.js`**, **`peerjs`**, and **`lucide-react`**. Zero backend, zero database, zero environment variables, and zero external audio or image URLs — deployed directly on Vercel.

## Features

- **Full FIDE Rules (`chess.js`)**: Legal move validation, castling, en passant, in-theme pawn promotion modal, check, checkmate, stalemate, threefold repetition, 50-move rule, and insufficient material detection.
- **Play vs AI (4 Difficulty Levels)**: Self-contained TypeScript engine (`lib/ai.ts`) using Iterative Deepening Minimax with fail-soft Alpha-Beta pruning, MVV-LVA move ordering, Quiescence search, and middlegame/endgame Piece-Square Tables across **Beginner**, **Casual**, **Club**, and **Master** levels.
- **Play a Friend (Real-Time Invite Link)**: Generate a shareable invite link (`https://aegis-chess.vercel.app/?join=CODE`) or 6-character room code powered by peer-to-peer WebRTC (`peerjs`). Supports live move & clock sync, two-way draw offers, resignation, and color-swapping rematches.
- **Pass & Play (Local 2-Player)**: Local multiplayer with an optional **Auto-flip board on turn** toggle.
- **Live Chess Clocks**: Untimed, Bullet (`1+0`), Blitz (`3+2`, `5+0`), and Rapid (`10+0`) with increment support and timeout (flag) detection.
- **4 Custom Inline SVG Piece Sets** (with matching arrow styles):
  - **Classic Staunton** — refined tournament silhouettes with sculpted bordered arrows
  - **Neo Minimal** — geometric modern flat-design icons with clean flat arrows
  - **Royal Neon** — luminous duotone line-art with glowing cyan/magenta arrows
  - **Arcade Pixel** — crisp 16-bit retro sprites with rasterized pixel-art arrows
- **6 Cohesive Full-App Themes** (persisted in `localStorage`):
  - **Walnut & Brass**, **Emerald Club**, **Midnight Obsidian**, **Cyberpunk Neon**, **Matcha & Sakura**, and **Nordic Frost**
- **Tactile Board UX & Procedural Web Audio**:
  - Click-to-move and smooth pointer drag-and-drop (desktop mouse + mobile touch)
  - Right-click planning arrows (straight, diagonal, and L-shaped knight arrows) and square highlights — styled to match the active piece set
  - Legal move dots/capture rings, last-move highlights, check glow, toggleable AI hint arrow, toggleable coordinates, and smooth piece slide transitions
  - Synthesized Web Audio API sound effects (move, capture, castle, check, promotion, game over, low-time tick) with header mute toggle
- **History & Export**: Clickable algebraic move list (`1. e4 e5 ...`) with step-back/step-forward board review and one-click Copy FEN / Copy PGN.

## Controls & Shortcuts

| Action | Control |
| --- | --- |
| Move piece | Left-click or drag-and-drop |
| Draw planning arrow | Right-click + drag (`Shift` green · `Alt` blue · `Ctrl/Cmd` red) |
| Highlight square | Right-click a single square |
| Clear arrows / hint | Left-click anywhere or `Esc` |
| Toggle AI Hint | `H` |
| Flip board (3D lift & turn) | `F` |
| Pause / Resume timed match | `P` |
| Step move history | `←` / `→` |
| Undo move | `Ctrl+Z` / `Cmd+Z` |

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
