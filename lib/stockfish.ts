import { Chess, type Move, type PieceSymbol, type Square } from "chess.js";
import type { AIDifficulty, HintMove } from "./types";

const STOCKFISH_WORKER_PATH = "/stockfish/stockfish.js";
const INIT_TIMEOUT_MS = 8_000;
const READY_TIMEOUT_MS = 4_000;
const SEARCH_BUFFER_MS = 4_000;
const STOP_TIMEOUT_MS = 600;

interface SearchProfile {
  limitStrength: boolean;
  elo?: number;
  skillLevel?: number;
  multiPv: number;
  depth?: number;
  movetimeMs: number;
  noiseCp: number;
}

const DIFFICULTY_PROFILES: Record<AIDifficulty, SearchProfile> = {
  beginner: {
    limitStrength: false,
    skillLevel: 0,
    multiPv: 5,
    depth: 2,
    movetimeMs: 150,
    noiseCp: 210,
  },
  casual: {
    limitStrength: false,
    skillLevel: 3,
    multiPv: 3,
    depth: 5,
    movetimeMs: 250,
    noiseCp: 65,
  },
  intermediate: {
    limitStrength: true,
    elo: 1500,
    multiPv: 1,
    movetimeMs: 400,
    noiseCp: 0,
  },
  club: {
    limitStrength: true,
    elo: 1800,
    multiPv: 1,
    movetimeMs: 600,
    noiseCp: 0,
  },
  master: {
    limitStrength: true,
    elo: 2200,
    multiPv: 1,
    movetimeMs: 900,
    noiseCp: 0,
  },
  grandmaster: {
    limitStrength: false,
    skillLevel: 20,
    multiPv: 1,
    movetimeMs: 1200,
    noiseCp: 0,
  },
};

const HINT_PROFILE: SearchProfile = {
  limitStrength: false,
  skillLevel: 20,
  multiPv: 1,
  movetimeMs: 550,
  noiseCp: 0,
};

interface PvCandidate {
  depth: number;
  cp: number;
  uciMove: string;
}

class StockfishEngineClient {
  private worker: Worker | null = null;
  private initPromise: Promise<void> | null = null;
  private unavailable = false;
  private queue: Promise<unknown> = Promise.resolve();
  private listeners = new Set<(line: string) => void>();

  private ensureReady(): Promise<void> {
    if (this.unavailable) {
      return Promise.reject(new Error("Stockfish worker unavailable"));
    }
    if (typeof window === "undefined" || typeof Worker === "undefined") {
      this.unavailable = true;
      return Promise.reject(new Error("Web Workers are not supported"));
    }
    if (this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = new Promise<void>((resolve, reject) => {
      let settled = false;
      let phase: "uci" | "ready" = "uci";

      const cleanupTimer = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          this.markFailed();
          reject(new Error("Stockfish initialization timed out"));
        }
      }, INIT_TIMEOUT_MS);

      let worker: Worker;
      try {
        worker = new Worker(STOCKFISH_WORKER_PATH);
      } catch (err) {
        window.clearTimeout(cleanupTimer);
        this.markFailed();
        reject(err);
        return;
      }

      this.worker = worker;

      const onInitLine = (line: string) => {
        if (phase === "uci" && line === "uciok") {
          phase = "ready";
          worker.postMessage("setoption name Hash value 16");
          worker.postMessage("isready");
          return;
        }
        if (phase === "ready" && line === "readyok") {
          if (!settled) {
            settled = true;
            window.clearTimeout(cleanupTimer);
            this.listeners.delete(onInitLine);
            resolve();
          }
        }
      };

      this.listeners.add(onInitLine);

      worker.onmessage = (event: MessageEvent) => {
        const raw = typeof event.data === "string" ? event.data : "";
        if (!raw) return;
        const lines = raw.split(/\r?\n/);
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;
          this.listeners.forEach((cb) => cb(trimmed));
        }
      };

      worker.onerror = () => {
        if (!settled) {
          settled = true;
          window.clearTimeout(cleanupTimer);
          this.listeners.delete(onInitLine);
          this.markFailed();
          reject(new Error("Stockfish worker failed to load"));
        }
      };

      worker.postMessage("uci");
    });

    return this.initPromise;
  }

  private markFailed(): void {
    this.unavailable = true;
    this.initPromise = null;
    if (this.worker) {
      try {
        this.worker.terminate();
      } catch {
        // Ignore termination errors
      }
      this.worker = null;
    }
    this.listeners.clear();
  }

  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    const run = this.queue.then(task, task);
    this.queue = run.catch(() => undefined);
    return run;
  }

  private send(cmd: string): void {
    this.worker?.postMessage(cmd);
  }

  private waitForLine(
    predicate: (line: string) => boolean,
    timeoutMs: number
  ): Promise<string | null> {
    return new Promise((resolve) => {
      let done = false;
      const timer = window.setTimeout(() => {
        if (!done) {
          done = true;
          this.listeners.delete(onLine);
          resolve(null);
        }
      }, timeoutMs);

      const onLine = (line: string) => {
        if (predicate(line) && !done) {
          done = true;
          window.clearTimeout(timer);
          this.listeners.delete(onLine);
          resolve(line);
        }
      };

      this.listeners.add(onLine);
    });
  }

  public warmup(): void {
    void this.ensureReady().catch(() => undefined);
  }

  public resetGame(): void {
    if (this.unavailable || !this.initPromise) return;
    void this.enqueue(async () => {
      await this.ensureReady();
      this.send("ucinewgame");
      this.send("isready");
      await this.waitForLine((l) => l === "readyok", READY_TIMEOUT_MS);
    }).catch(() => undefined);
  }

  public search(params: {
    fen: string;
    uciMoves?: string[];
    profile: SearchProfile;
    signal?: AbortSignal;
  }): Promise<{ picked: string | null; bestMove: string | null } | null> {
    if (params.signal?.aborted) {
      return Promise.resolve(null);
    }

    return this.enqueue(async () => {
      if (params.signal?.aborted) return null;

      await this.ensureReady();
      if (params.signal?.aborted) return null;

      const { fen, uciMoves, profile, signal } = params;

      this.send(`setoption name MultiPV value ${profile.multiPv}`);
      this.send(
        `setoption name UCI_LimitStrength value ${profile.limitStrength}`
      );
      if (profile.limitStrength && profile.elo !== undefined) {
        this.send(`setoption name UCI_Elo value ${profile.elo}`);
      } else if (profile.skillLevel !== undefined) {
        this.send(`setoption name Skill Level value ${profile.skillLevel}`);
      }

      this.send("isready");
      const ready = await this.waitForLine(
        (l) => l === "readyok",
        READY_TIMEOUT_MS
      );
      if (!ready || signal?.aborted) return null;

      if (uciMoves !== undefined) {
        if (uciMoves.length === 0) {
          this.send("position startpos");
        } else {
          this.send(`position startpos moves ${uciMoves.join(" ")}`);
        }
      } else {
        this.send(`position fen ${fen}`);
      }

      const candidates = new Map<number, PvCandidate>();
      let bestMoveUci: string | null = null;
      let userAborted = false;

      const result = await new Promise<{
        picked: string | null;
        bestMove: string | null;
      } | null>((resolve) => {
        let settled = false;

        const finish = (
          value: { picked: string | null; bestMove: string | null } | null
        ) => {
          if (settled) return;
          settled = true;
          window.clearTimeout(searchTimer);
          signal?.removeEventListener("abort", onAbort);
          this.listeners.delete(onLine);
          resolve(value);
        };

        const onAbort = () => {
          userAborted = true;
          this.send("stop");
          // Give Stockfish a brief window to emit bestmove so the worker is clean for the next queued search
          window.setTimeout(() => finish(null), STOP_TIMEOUT_MS);
        };

        const searchTimer = window.setTimeout(() => {
          this.send("stop");
          window.setTimeout(
            () =>
              finish(
                bestMoveUci
                  ? { picked: bestMoveUci, bestMove: bestMoveUci }
                  : null
              ),
            STOP_TIMEOUT_MS
          );
        }, profile.movetimeMs + SEARCH_BUFFER_MS);

        const onLine = (line: string) => {
          if (line.startsWith("info ")) {
            const parsed = parseInfoLine(line);
            if (parsed) {
              candidates.set(parsed.pvIndex, {
                depth: parsed.depth,
                cp: parsed.cp,
                uciMove: parsed.uciMove,
              });
            }
            return;
          }

          if (line.startsWith("bestmove ")) {
            const tokens = line.split(/\s+/);
            const rawMove = tokens[1];
            bestMoveUci =
              rawMove && rawMove !== "(none)" ? rawMove : null;
            if (userAborted) {
              finish(null);
            } else {
              const picked = pickCandidateMove(
                bestMoveUci,
                candidates,
                profile
              );
              finish({ picked, bestMove: bestMoveUci });
            }
          }
        };

        this.listeners.add(onLine);
        signal?.addEventListener("abort", onAbort, { once: true });

        if (signal?.aborted) {
          onAbort();
          return;
        }

        const goCmd = profile.depth
          ? `go depth ${profile.depth} movetime ${profile.movetimeMs}`
          : `go movetime ${profile.movetimeMs}`;
        this.send(goCmd);
      });

      return result;
    });
  }
}

function parseInfoLine(
  line: string
): { pvIndex: number; depth: number; cp: number; uciMove: string } | null {
  const tokens = line.split(/\s+/);
  let depth = 0;
  let pvIndex = 1;
  let cp: number | null = null;
  let uciMove: string | null = null;

  for (let i = 1; i < tokens.length; i++) {
    const tok = tokens[i];
    if (tok === "depth" && i + 1 < tokens.length) {
      depth = Number(tokens[++i]) || 0;
    } else if (tok === "multipv" && i + 1 < tokens.length) {
      pvIndex = Number(tokens[++i]) || 1;
    } else if (tok === "score" && i + 2 < tokens.length) {
      const kind = tokens[i + 1];
      const val = Number(tokens[i + 2]);
      if (!Number.isNaN(val)) {
        if (kind === "cp") {
          cp = val;
        } else if (kind === "mate") {
          cp = val > 0 ? 30_000 - val * 10 : -30_000 + Math.abs(val) * 10;
        }
      }
      i += 2;
    } else if (tok === "pv" && i + 1 < tokens.length) {
      uciMove = tokens[i + 1];
      break;
    }
  }

  if (cp === null || !uciMove) return null;
  return { pvIndex, depth, cp, uciMove };
}

function pickCandidateMove(
  bestMoveUci: string | null,
  candidates: Map<number, PvCandidate>,
  profile: SearchProfile
): string | null {
  if (profile.multiPv <= 1 || profile.noiseCp <= 0 || candidates.size < 2) {
    return bestMoveUci;
  }

  const list = Array.from(candidates.values());
  const scored = list.map((c) => ({
    uciMove: c.uciMove,
    noisyScore: c.cp + (Math.random() * 2 - 1) * profile.noiseCp,
  }));
  scored.sort((a, b) => b.noisyScore - a.noisyScore);
  return scored[0]?.uciMove ?? bestMoveUci;
}

function uciToChessMove(fen: string, uci: string): Move | null {
  if (!uci || uci.length < 4) return null;
  const from = uci.slice(0, 2) as Square;
  const to = uci.slice(2, 4) as Square;
  const promotion =
    uci.length >= 5
      ? (uci[4] as Exclude<PieceSymbol, "p" | "k">)
      : undefined;

  try {
    const chess = new Chess(fen);
    return chess.move({ from, to, promotion });
  } catch {
    return null;
  }
}

const stockfishClient = new StockfishEngineClient();

export function warmupStockfish(): void {
  stockfishClient.warmup();
}

export function resetStockfishGame(): void {
  stockfishClient.resetGame();
}

export async function computeStockfishMove(params: {
  fen: string;
  uciMoves?: string[];
  difficulty: AIDifficulty;
  signal?: AbortSignal;
}): Promise<Move | null> {
  const profile = DIFFICULTY_PROFILES[params.difficulty];
  const res = await stockfishClient.search({
    fen: params.fen,
    uciMoves: params.uciMoves,
    profile,
    signal: params.signal,
  });
  if (!res || params.signal?.aborted) return null;
  const move = res.picked ? uciToChessMove(params.fen, res.picked) : null;
  if (move) return move;
  if (res.bestMove && res.bestMove !== res.picked) {
    return uciToChessMove(params.fen, res.bestMove);
  }
  return null;
}

export async function computeStockfishHint(params: {
  fen: string;
  uciMoves?: string[];
  signal?: AbortSignal;
}): Promise<HintMove | null> {
  const res = await stockfishClient.search({
    fen: params.fen,
    uciMoves: params.uciMoves,
    profile: HINT_PROFILE,
    signal: params.signal,
  });
  if (!res || params.signal?.aborted) return null;
  const uci = res.picked ?? res.bestMove;
  if (!uci) return null;
  const move = uciToChessMove(params.fen, uci);
  if (!move) return null;
  return {
    from: move.from,
    to: move.to,
    san: move.san,
  };
}
