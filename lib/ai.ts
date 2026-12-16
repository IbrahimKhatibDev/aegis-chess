import { Chess, type Color, type Move, type PieceSymbol } from "chess.js";
import type { AIDifficulty, HintMove } from "./types";

const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

const DISPLAY_PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

// Piece-square tables oriented from White's perspective (row 0 = rank 8, row 7 = rank 1).
const PAWN_PST = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [12, 12, 20, 32, 32, 20, 12, 12],
  [6, 6, 12, 27, 27, 12, 6, 6],
  [0, 0, 4, 24, 24, 4, 0, 0],
  [5, -4, -8, 2, 2, -8, -4, 5],
  [5, 10, 10, -20, -20, 10, 10, 5],
  [0, 0, 0, 0, 0, 0, 0, 0],
];

const KNIGHT_PST = [
  [-50, -40, -30, -30, -30, -30, -40, -50],
  [-40, -20, 0, 4, 4, 0, -20, -40],
  [-30, 4, 14, 18, 18, 14, 4, -30],
  [-30, 6, 18, 24, 24, 18, 6, -30],
  [-30, 4, 16, 22, 22, 16, 4, -30],
  [-30, 6, 12, 16, 16, 12, 6, -30],
  [-40, -20, 0, 5, 5, 0, -20, -40],
  [-50, -40, -30, -30, -30, -30, -40, -50],
];

const BISHOP_PST = [
  [-20, -10, -10, -10, -10, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 4, 8, 12, 12, 8, 4, -10],
  [-10, 6, 10, 14, 14, 10, 6, -10],
  [-10, 4, 12, 14, 14, 12, 4, -10],
  [-10, 10, 10, 12, 12, 10, 10, -10],
  [-10, 6, 0, 0, 0, 0, 6, -10],
  [-20, -10, -10, -10, -10, -10, -10, -20],
];

const ROOK_PST = [
  [0, 0, 2, 4, 4, 2, 0, 0],
  [6, 12, 12, 12, 12, 12, 12, 6],
  [-4, 0, 0, 0, 0, 0, 0, -4],
  [-4, 0, 0, 0, 0, 0, 0, -4],
  [-4, 0, 0, 0, 0, 0, 0, -4],
  [-4, 0, 0, 0, 0, 0, 0, -4],
  [-4, 0, 0, 0, 0, 0, 0, -4],
  [0, 0, 4, 8, 8, 4, 0, 0],
];

const QUEEN_PST = [
  [-20, -10, -10, -5, -5, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 6, 6, 6, 6, 0, -10],
  [-5, 0, 6, 8, 8, 6, 0, -5],
  [0, 0, 6, 8, 8, 6, 0, -5],
  [-10, 5, 6, 6, 6, 6, 0, -10],
  [-10, 0, 5, 0, 0, 0, 0, -10],
  [-20, -10, -10, -5, -5, -10, -10, -20],
];

const KING_MID_PST = [
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-20, -30, -30, -40, -40, -30, -30, -20],
  [-10, -20, -20, -20, -20, -20, -20, -10],
  [20, 20, 0, 0, 0, 0, 20, 20],
  [20, 32, 12, 0, 0, 12, 32, 20],
];

const KING_END_PST = [
  [-40, -30, -20, -15, -15, -20, -30, -40],
  [-25, -10, 0, 5, 5, 0, -10, -25],
  [-20, 0, 15, 22, 22, 15, 0, -20],
  [-15, 5, 22, 30, 30, 22, 5, -15],
  [-15, 5, 22, 30, 30, 22, 5, -15],
  [-20, 0, 15, 22, 22, 15, 0, -20],
  [-25, -10, 0, 5, 5, 0, -10, -25],
  [-40, -25, -20, -15, -15, -20, -25, -40],
];

const PST_MAP: Record<Exclude<PieceSymbol, "k">, number[][]> = {
  p: PAWN_PST,
  n: KNIGHT_PST,
  b: BISHOP_PST,
  r: ROOK_PST,
  q: QUEEN_PST,
};

const MATE_SCORE = 100_000;
const INF = 1_000_000;

/**
 * Static board evaluation in centipawns from White's perspective (+ = White better).
 */
function evaluateBoard(chess: Chess): number {
  const board = chess.board();
  let score = 0;
  let whiteBishops = 0;
  let blackBishops = 0;
  let nonPawnMaterial = 0;

  // First pass to compute non-pawn material for endgame interpolation
  for (let r = 0; r < 8; r++) {
    const row = board[r];
    for (let c = 0; c < 8; c++) {
      const sq = row[c];
      if (!sq) continue;
      if (sq.type !== "p" && sq.type !== "k") {
        nonPawnMaterial += PIECE_VALUES[sq.type];
      }
    }
  }

  // Endgame weight: 0 in opening/middlegame (>= 2600), 1 in pure endgame (<= 1300)
  const endgameWeight = Math.min(
    1,
    Math.max(0, (2600 - nonPawnMaterial) / 1300)
  );

  for (let r = 0; r < 8; r++) {
    const row = board[r];
    for (let c = 0; c < 8; c++) {
      const sq = row[c];
      if (!sq) continue;

      const isWhite = sq.color === "w";
      const pstRow = isWhite ? r : 7 - r;
      let pieceScore = PIECE_VALUES[sq.type];

      if (sq.type === "k") {
        const mid = KING_MID_PST[pstRow][c];
        const end = KING_END_PST[pstRow][c];
        pieceScore += mid * (1 - endgameWeight) + end * endgameWeight;
      } else {
        pieceScore += PST_MAP[sq.type][pstRow][c];
        if (sq.type === "b") {
          if (isWhite) whiteBishops++;
          else blackBishops++;
        }
      }

      score += isWhite ? pieceScore : -pieceScore;
    }
  }

  // Bishop pair bonus
  if (whiteBishops >= 2) score += 32;
  if (blackBishops >= 2) score -= 32;

  return score;
}

/**
 * MVV-LVA + promotion + castle move ordering score for better alpha-beta cutoffs.
 */
function scoreMoveForOrdering(move: Move): number {
  let score = 0;
  if (move.captured) {
    score +=
      10 * PIECE_VALUES[move.captured] - PIECE_VALUES[move.piece] + 1000;
  }
  if (move.promotion) {
    score += PIECE_VALUES[move.promotion] + 900;
  }
  if (move.san.includes("+")) {
    score += 220;
  }
  if (move.isKingsideCastle() || move.isQueensideCastle()) {
    score += 120;
  }
  return score;
}

interface SearchContext {
  deadline: number;
  nodes: number;
  aborted: boolean;
  useQuiescence: boolean;
}

function checkTime(ctx: SearchContext): boolean {
  ctx.nodes++;
  if ((ctx.nodes & 255) === 0 && performance.now() >= ctx.deadline) {
    ctx.aborted = true;
  }
  return ctx.aborted;
}

/**
 * Quiescence search over captures and promotions to avoid horizon blunders.
 */
function quiescence(
  chess: Chess,
  alpha: number,
  beta: number,
  qDepth: number,
  ctx: SearchContext
): number {
  if (checkTime(ctx)) return 0;

  const sideSign = chess.turn() === "w" ? 1 : -1;
  const standPat = sideSign * evaluateBoard(chess);

  if (qDepth <= 0) return standPat;
  if (standPat >= beta) return beta;
  if (standPat > alpha) alpha = standPat;

  const moves = chess.moves({ verbose: true });
  const tactical: Move[] = [];
  for (let i = 0; i < moves.length; i++) {
    const m = moves[i];
    if (m.captured || m.promotion) tactical.push(m);
  }
  if (tactical.length === 0) return standPat;

  tactical.sort((a, b) => scoreMoveForOrdering(b) - scoreMoveForOrdering(a));

  for (let i = 0; i < tactical.length; i++) {
    chess.move(tactical[i]);
    const score = -quiescence(chess, -beta, -alpha, qDepth - 1, ctx);
    chess.undo();

    if (ctx.aborted) return 0;
    if (score >= beta) return beta;
    if (score > alpha) alpha = score;
  }

  return alpha;
}

/**
 * Negamax with Alpha-Beta pruning.
 */
function negamax(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  ply: number,
  ctx: SearchContext
): number {
  if (checkTime(ctx)) return 0;

  if (chess.isGameOver()) {
    if (chess.isCheckmate()) {
      return -(MATE_SCORE - ply);
    }
    return 0; // stalemate / insufficient material / threefold / 50-move draw
  }

  if (depth <= 0) {
    if (ctx.useQuiescence) {
      return quiescence(chess, alpha, beta, 3, ctx);
    }
    const sideSign = chess.turn() === "w" ? 1 : -1;
    return sideSign * evaluateBoard(chess);
  }

  const moves = chess.moves({ verbose: true });
  moves.sort((a, b) => scoreMoveForOrdering(b) - scoreMoveForOrdering(a));

  let best = -INF;
  for (let i = 0; i < moves.length; i++) {
    chess.move(moves[i]);
    const score = -negamax(chess, depth - 1, -beta, -alpha, ply + 1, ctx);
    chess.undo();

    if (ctx.aborted) return 0;

    if (score > best) best = score;
    if (score > alpha) alpha = score;
    if (alpha >= beta) return best;
  }

  return best;
}

interface DifficultyConfig {
  maxDepth: number;
  budgetMs: number;
  useQuiescence: boolean;
  noiseCp: number;
  topKRandomChance: number;
}

const DIFFICULTY_CONFIG: Record<AIDifficulty, DifficultyConfig> = {
  beginner: {
    maxDepth: 1,
    budgetMs: 120,
    useQuiescence: false,
    noiseCp: 135,
    topKRandomChance: 0.35,
  },
  casual: {
    maxDepth: 2,
    budgetMs: 180,
    useQuiescence: false,
    noiseCp: 45,
    topKRandomChance: 0.12,
  },
  intermediate: {
    maxDepth: 3,
    budgetMs: 220,
    useQuiescence: true,
    noiseCp: 20,
    topKRandomChance: 0.04,
  },
  club: {
    maxDepth: 3,
    budgetMs: 280,
    useQuiescence: true,
    noiseCp: 0,
    topKRandomChance: 0,
  },
  master: {
    maxDepth: 4,
    budgetMs: 420,
    useQuiescence: true,
    noiseCp: 0,
    topKRandomChance: 0,
  },
  grandmaster: {
    maxDepth: 4,
    budgetMs: 600,
    useQuiescence: true,
    noiseCp: 0,
    topKRandomChance: 0,
  },
};

/**
 * Selects the AI's move for the given FEN using Iterative Deepening + Alpha-Beta + MVV-LVA.
 */
export function computeBestMove(
  fen: string,
  difficulty: AIDifficulty
): Move | null {
  const chess = new Chess(fen);
  const legalMoves = chess.moves({ verbose: true });
  if (legalMoves.length === 0) return null;
  if (legalMoves.length === 1) return legalMoves[0];

  const cfg = DIFFICULTY_CONFIG[difficulty];
  // Shuffle first so equally ordered moves have fresh natural variety
  const shuffled = [...legalMoves];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const ordered = shuffled.sort(
    (a, b) => scoreMoveForOrdering(b) - scoreMoveForOrdering(a)
  );

  // Instant mate-in-1 check so Intermediate+ never miss immediate mates
  if (
    difficulty === "intermediate" ||
    difficulty === "club" ||
    difficulty === "master" ||
    difficulty === "grandmaster"
  ) {
    for (const m of ordered) {
      chess.move(m);
      const isMate = chess.isCheckmate();
      chess.undo();
      if (isMate) return m;
    }
  }

  // For Beginner / Casual, evaluate every root move with full window so noise ranks true scores
  if (cfg.noiseCp > 0) {
    const ctx: SearchContext = {
      deadline: performance.now() + cfg.budgetMs,
      nodes: 0,
      aborted: false,
      useQuiescence: false,
    };
    const scored: { move: Move; score: number }[] = [];
    for (let i = 0; i < ordered.length; i++) {
      const m = ordered[i];
      chess.move(m);
      const score = -negamax(chess, cfg.maxDepth - 1, -INF, INF, 1, ctx);
      chess.undo();
      if (ctx.aborted) break;
      scored.push({
        move: m,
        score: score + (Math.random() * 2 - 1) * cfg.noiseCp,
      });
    }
    if (scored.length === 0) return ordered[0];
    scored.sort((a, b) => b.score - a.score);
    if (cfg.topKRandomChance > 0 && Math.random() < cfg.topKRandomChance) {
      const poolSize = Math.min(3, scored.length);
      return scored[Math.floor(Math.random() * poolSize)].move;
    }
    return scored[0].move;
  }

  // Club & Master: strict iterative deepening Alpha-Beta with PV move tracking
  const deadline = performance.now() + cfg.budgetMs;
  let bestMoveOverall: Move = ordered[0];

  for (let depth = 1; depth <= cfg.maxDepth; depth++) {
    const ctx: SearchContext = {
      deadline: depth === 1 ? performance.now() + 1000 : deadline,
      nodes: 0,
      aborted: false,
      useQuiescence: cfg.useQuiescence && depth >= 2,
    };

    let alpha = -INF;
    const beta = INF;
    let iterationBestMove: Move = ordered[0];
    let iterationBestScore = -INF;

    for (let i = 0; i < ordered.length; i++) {
      const m = ordered[i];
      chess.move(m);
      const score = -negamax(chess, depth - 1, -beta, -alpha, 1, ctx);
      chess.undo();

      if (ctx.aborted) break;

      if (score > iterationBestScore) {
        iterationBestScore = score;
        iterationBestMove = m;
      }
      if (score > alpha) {
        alpha = score;
      }
    }

    if (!ctx.aborted) {
      bestMoveOverall = iterationBestMove;
      // Hoist PV move to front for optimal cutoffs in next iteration
      const pvIdx = ordered.indexOf(iterationBestMove);
      if (pvIdx > 0) {
        ordered.splice(pvIdx, 1);
        ordered.unshift(iterationBestMove);
      }
      if (iterationBestScore >= MATE_SCORE - 100) {
        break;
      }
    } else {
      break;
    }
  }

  return bestMoveOverall;
}

/**
 * Computes a strong hint move quickly without blocking.
 */
export function computeHintMove(fen: string): HintMove | null {
  const best = computeBestMove(fen, "club");
  if (!best) return null;
  return {
    from: best.from,
    to: best.to,
    san: best.san,
  };
}

export interface MaterialSummary {
  capturedByWhite: PieceSymbol[]; // Black pieces captured by White
  capturedByBlack: PieceSymbol[]; // White pieces captured by Black
  whiteAdvantage: number; // Positive if White ahead
  blackAdvantage: number; // Positive if Black ahead
}

const STARTING_COUNTS: Record<Exclude<PieceSymbol, "k">, number> = {
  q: 1,
  r: 2,
  b: 2,
  n: 2,
  p: 8,
};

const CAPTURE_ORDER: Exclude<PieceSymbol, "k">[] = ["q", "r", "b", "n", "p"];

/**
 * Computes captured pieces and net material advantage directly from the current board position,
 * working reliably both during live play and while stepping through move history.
 */
export function computeMaterialSummary(fen: string): MaterialSummary {
  const chess = new Chess(fen);
  const board = chess.board();

  const present: Record<Color, Record<Exclude<PieceSymbol, "k">, number>> = {
    w: { q: 0, r: 0, b: 0, n: 0, p: 0 },
    b: { q: 0, r: 0, b: 0, n: 0, p: 0 },
  };

  let whiteMaterial = 0;
  let blackMaterial = 0;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece || piece.type === "k") continue;
      present[piece.color][piece.type]++;
      if (piece.color === "w") {
        whiteMaterial += DISPLAY_PIECE_VALUES[piece.type];
      } else {
        blackMaterial += DISPLAY_PIECE_VALUES[piece.type];
      }
    }
  }

  const capturedByWhite: PieceSymbol[] = [];
  const capturedByBlack: PieceSymbol[] = [];

  for (const type of CAPTURE_ORDER) {
    const missingBlack = Math.max(0, STARTING_COUNTS[type] - present.b[type]);
    for (let i = 0; i < missingBlack; i++) capturedByWhite.push(type);

    const missingWhite = Math.max(0, STARTING_COUNTS[type] - present.w[type]);
    for (let i = 0; i < missingWhite; i++) capturedByBlack.push(type);
  }

  const diff = whiteMaterial - blackMaterial;
  return {
    capturedByWhite,
    capturedByBlack,
    whiteAdvantage: diff > 0 ? diff : 0,
    blackAdvantage: diff < 0 ? -diff : 0,
  };
}
