"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  Chess,
  type Color,
  type Move,
  type PieceSymbol,
  type Square,
} from "chess.js";
import {
  Check,
  Grid3x3,
  Handshake,
  Link2,
  Settings2,
  Sparkles,
  Volume2,
  VolumeX,
  WifiOff,
  X,
} from "lucide-react";
import {
  computeBestMove,
  computeHintMove,
  computeMaterialSummary,
} from "@/lib/ai";
import {
  computeStockfishHint,
  computeStockfishMove,
  resetStockfishGame,
  warmupStockfish,
} from "@/lib/stockfish";
import {
  generateRoomCode,
  normalizeRoomCode,
  P2PChessSession,
  type OnlineMessage,
} from "@/lib/multiplayer";
import { soundEngine } from "@/lib/sound";
import { THEMES } from "@/lib/themes";
import {
  DIFFICULTY_META,
  getTimeControl,
  type AIDifficulty,
  type GameConfig,
  type GameMode,
  type GameOverState,
  type HintMove,
  type MoveRecord,
  type OnlineRole,
  type OnlineStatus,
  type PieceSetId,
  type SideChoice,
  type StoredPreferences,
  type ThemeId,
  type TimeControlId,
} from "@/lib/types";
import {
  ChessBoard,
  type AnimatedMoveInfo,
  type LegalTargetInfo,
} from "./ChessBoard";
import { FriendInviteModal } from "./FriendInviteModal";
import { GameOverModal } from "./GameOverModal";
import { NewGameModal } from "./NewGameModal";
import { PieceIcon } from "./PieceIcons";
import { PlayerBar } from "./PlayerBar";
import { PromotionModal } from "./PromotionModal";
import { SidePanel } from "./SidePanel";

const STORAGE_KEY = "grandmaster-chess-prefs-v1";
const INITIAL_FEN =
  "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

const VALID_THEMES: ThemeId[] = [
  "walnut",
  "emerald",
  "obsidian",
  "cyberpunk",
  "matcha",
  "nordic",
];
const VALID_PIECES: PieceSetId[] = ["classic", "minimal", "neon", "pixel"];

const DEFAULT_PREFS: StoredPreferences = {
  themeId: "walnut",
  pieceSetId: "classic",
  soundEnabled: true,
  showCoordinates: true,
  autoFlip: false,
  undoResetsTime: true,
};

// Hydration-safe localStorage external store (cached snapshot reference)
let cachedRawPrefs: string | null = null;
let cachedParsedPrefs: StoredPreferences = DEFAULT_PREFS;
const prefListeners = new Set<() => void>();

function subscribePrefs(listener: () => void): () => void {
  prefListeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    prefListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getPrefsSnapshot(): StoredPreferences {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRawPrefs) return cachedParsedPrefs;
    cachedRawPrefs = raw;
    if (!raw) {
      cachedParsedPrefs = DEFAULT_PREFS;
      return cachedParsedPrefs;
    }
    const parsed = JSON.parse(raw) as Partial<StoredPreferences>;
    cachedParsedPrefs = {
      themeId:
        parsed.themeId && VALID_THEMES.includes(parsed.themeId)
          ? parsed.themeId
          : DEFAULT_PREFS.themeId,
      pieceSetId:
        parsed.pieceSetId && VALID_PIECES.includes(parsed.pieceSetId)
          ? parsed.pieceSetId
          : DEFAULT_PREFS.pieceSetId,
      soundEnabled:
        typeof parsed.soundEnabled === "boolean"
          ? parsed.soundEnabled
          : DEFAULT_PREFS.soundEnabled,
      showCoordinates:
        typeof parsed.showCoordinates === "boolean"
          ? parsed.showCoordinates
          : DEFAULT_PREFS.showCoordinates,
      autoFlip:
        typeof parsed.autoFlip === "boolean"
          ? parsed.autoFlip
          : DEFAULT_PREFS.autoFlip,
      undoResetsTime:
        typeof parsed.undoResetsTime === "boolean"
          ? parsed.undoResetsTime
          : DEFAULT_PREFS.undoResetsTime,
    };
    return cachedParsedPrefs;
  } catch {
    return DEFAULT_PREFS;
  }
}

function getPrefsServerSnapshot(): StoredPreferences {
  return DEFAULT_PREFS;
}

function updateStoredPrefs(patch: Partial<StoredPreferences>): void {
  const next: StoredPreferences = { ...getPrefsSnapshot(), ...patch };
  const serialized = JSON.stringify(next);
  cachedRawPrefs = serialized;
  cachedParsedPrefs = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    // Ignore storage quota / privacy mode errors
  }
  prefListeners.forEach((l) => l());
}

function clearJoinQueryParam(): void {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  if (url.searchParams.has("join")) {
    url.searchParams.delete("join");
    window.history.replaceState({}, "", url.toString());
  }
}

interface PendingPromotion {
  from: Square;
  to: Square;
  color: Color;
}

function detectGameOver(
  chess: Chess,
  lastMover: Color
): GameOverState | null {
  if (!chess.isGameOver()) return null;

  if (chess.isCheckmate()) {
    const winnerName = lastMover === "w" ? "White" : "Black";
    return {
      winner: lastMover,
      reason: "Checkmate",
      detail: `${winnerName} delivered checkmate.`,
    };
  }
  if (chess.isStalemate()) {
    return {
      winner: "draw",
      reason: "Stalemate",
      detail: "The side to move has no legal moves and is not in check.",
    };
  }
  if (chess.isThreefoldRepetition()) {
    return {
      winner: "draw",
      reason: "Threefold Repetition",
      detail: "The exact same position occurred three times.",
    };
  }
  if (chess.isDrawByFiftyMoves()) {
    return {
      winner: "draw",
      reason: "50-Move Rule",
      detail: "50 consecutive moves with no capture or pawn advance.",
    };
  }
  if (chess.isInsufficientMaterial()) {
    return {
      winner: "draw",
      reason: "Insufficient Material",
      detail: "Neither side has enough material to force checkmate.",
    };
  }
  return {
    winner: "draw",
    reason: "Draw",
    detail: "The game ended in a draw.",
  };
}

export function ChessApp() {
  // Persisted UI preferences via useSyncExternalStore (zero hydration mismatch)
  const prefs = useSyncExternalStore(
    subscribePrefs,
    getPrefsSnapshot,
    getPrefsServerSnapshot
  );
  const {
    themeId,
    pieceSetId,
    soundEnabled,
    showCoordinates,
    autoFlip,
    undoResetsTime,
  } = prefs;

  // Game setup & orientation
  const [config, setConfig] = useState<GameConfig>({
    mode: "ai",
    sideChoice: "w",
    humanColor: "w",
    difficulty: "club",
    timeControlId: "blitz_5_0",
    autoFlip: false,
  });
  const configRef = useRef(config);
  useEffect(() => {
    configRef.current = config;
  }, [config]);

  const [orientation, setOrientation] = useState<Color>("w");

  // Single source of truth chess instance for live game
  const chessRef = useRef<Chess>(new Chess());
  const [liveFen, setLiveFen] = useState<string>(INITIAL_FEN);
  const [moves, setMoves] = useState<MoveRecord[]>([]);
  const [viewPly, setViewPly] = useState<number>(0);

  // Interactive states
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [pendingPromotion, setPendingPromotion] =
    useState<PendingPromotion | null>(null);
  const [hintMove, setHintMove] = useState<HintMove | null>(null);
  const [isHintLoading, setIsHintLoading] = useState(false);
  const hintAbortRef = useRef<AbortController | null>(null);
  const [animateMove, setAnimateMove] = useState<AnimatedMoveInfo | null>(null);
  const animCounterRef = useRef(0);
  const [turnAnimKey, setTurnAnimKey] = useState(0);
  const autoFlipTimerRef = useRef<number | null>(null);

  // Timed-game pause state
  const [isPaused, setIsPaused] = useState(false);
  const [pausedBy, setPausedBy] = useState<"local" | "remote" | null>(null);

  // Modals & Toasts
  const [gameOver, setGameOver] = useState<GameOverState | null>(null);
  const [showGameOverModal, setShowGameOverModal] = useState(false);
  const [showNewGameModal, setShowNewGameModal] = useState(false);
  const [showFriendModal, setShowFriendModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Live P2P online friend state
  const p2pRef = useRef<P2PChessSession | null>(null);
  const [onlineStatus, setOnlineStatus] = useState<OnlineStatus>("idle");
  const [onlineRoomCode, setOnlineRoomCode] = useState<string | null>(null);
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const onlineRoleRef = useRef<OnlineRole | null>(null);
  const onlineHostColorRef = useRef<Color>("w");
  const onlineTimeControlRef = useRef<TimeControlId>("blitz_5_0");
  const [onlineAllowUndo, setOnlineAllowUndo] = useState(false);
  const onlineAllowUndoRef = useRef(false);
  const onlineUndoResetsTimeRef = useRef(true);
  const hostSyncedRef = useRef(false);
  const [incomingDrawOffer, setIncomingDrawOffer] = useState(false);
  const [outgoingDrawOffer, setOutgoingDrawOffer] = useState(false);
  const [rematchState, setRematchState] = useState<
    "idle" | "sent" | "received"
  >("idle");

  // Live chess clocks
  const timeControl = getTimeControl(config.timeControlId);
  const [clocks, setClocks] = useState<{ w: number; b: number }>({
    w: timeControl.initialMs,
    b: timeControl.initialMs,
  });
  const clocksRef = useRef(clocks);
  useEffect(() => {
    clocksRef.current = clocks;
  }, [clocks]);
  const clockHistoryRef = useRef<{ w: number; b: number }[]>([
    { w: timeControl.initialMs, b: timeControl.initialMs },
  ]);

  const lastClockStampRef = useRef<number | null>(null);
  const lastLowSecondRef = useRef<{ w: number; b: number }>({ w: 10, b: 10 });

  const theme = THEMES[themeId];

  // Keep Web Audio engine synced with sound preference
  useEffect(() => {
    soundEngine.setEnabled(soundEnabled);
  }, [soundEnabled]);

  const setThemeId = useCallback(
    (id: ThemeId) => updateStoredPrefs({ themeId: id }),
    []
  );
  const setPieceSetId = useCallback(
    (id: PieceSetId) => updateStoredPrefs({ pieceSetId: id }),
    []
  );
  const toggleSound = useCallback(
    () => updateStoredPrefs({ soundEnabled: !getPrefsSnapshot().soundEnabled }),
    []
  );
  const toggleCoordinates = useCallback(
    () =>
      updateStoredPrefs({
        showCoordinates: !getPrefsSnapshot().showCoordinates,
      }),
    []
  );
  const toggleAutoFlip = useCallback(
    () => updateStoredPrefs({ autoFlip: !getPrefsSnapshot().autoFlip }),
    []
  );

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2600);
  }, []);

  // Cleanup P2P, auto-flip & toast timers on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (autoFlipTimerRef.current) {
        window.clearTimeout(autoFlipTimerRef.current);
      }
      hintAbortRef.current?.abort();
      hintAbortRef.current = null;
      p2pRef.current?.destroy();
      p2pRef.current = null;
    };
  }, []);

  const uciMoves = useMemo(
    () => moves.map((m) => `${m.from}${m.to}${m.promotion ?? ""}`),
    [moves]
  );

  // Derived view values (live vs history review)
  const isReviewing = viewPly < moves.length;
  const displayedFen = useMemo(() => {
    if (viewPly === 0) return INITIAL_FEN;
    if (viewPly >= moves.length) return liveFen;
    return moves[viewPly - 1]?.fenAfter ?? liveFen;
  }, [viewPly, moves, liveFen]);

  const displayedLastMove = useMemo(() => {
    if (viewPly === 0 || moves.length === 0) return null;
    const rec = moves[Math.min(viewPly, moves.length) - 1];
    return rec ? { from: rec.from, to: rec.to } : null;
  }, [viewPly, moves]);

  const displayedCheckSquare = useMemo(() => {
    const temp = new Chess(displayedFen);
    if (!temp.isCheck()) return null;
    const kingSquares = temp.findPiece({ type: "k", color: temp.turn() });
    return kingSquares[0] ?? null;
  }, [displayedFen]);

  const material = useMemo(
    () => computeMaterialSummary(displayedFen),
    [displayedFen]
  );

  // Current live turn derived from liveFen (safe during render)
  const liveTurn: Color = useMemo(() => {
    const parts = liveFen.split(" ");
    return parts[1] === "b" ? "b" : "w";
  }, [liveFen]);

  const isAIThinking =
    config.mode === "ai" &&
    !gameOver &&
    !isPaused &&
    liveTurn !== config.humanColor;

  const isOnlineDisconnected =
    config.mode === "online" && onlineStatus !== "connected";

  const canPause =
    timeControl.initialMs > 0 && !gameOver && !isOnlineDisconnected;

  const isHumansTurn =
    !gameOver &&
    !isPaused &&
    !isReviewing &&
    !isAIThinking &&
    !isOnlineDisconnected &&
    (config.mode === "pvp" || liveTurn === config.humanColor);

  // Legal target squares for currently selected square
  const legalTargets = useMemo(() => {
    const map = new Map<Square, LegalTargetInfo>();
    if (!selectedSquare || !isHumansTurn) return map;
    const chess = new Chess(liveFen);
    const legalMoves = chess.moves({ square: selectedSquare, verbose: true });
    for (const m of legalMoves) {
      const existing = map.get(m.to);
      map.set(m.to, {
        isCapture: Boolean(
          existing?.isCapture || m.isCapture() || m.isEnPassant()
        ),
        isPromotion: Boolean(existing?.isPromotion || m.isPromotion()),
      });
    }
    return map;
  }, [selectedSquare, isHumansTurn, liveFen]);

  const canPickPiece = useCallback(
    (sq: Square): boolean => {
      if (!isHumansTurn) return false;
      const piece = chessRef.current.get(sq);
      if (!piece) return false;
      if (piece.color !== liveTurn) return false;
      if (
        (config.mode === "ai" || config.mode === "online") &&
        piece.color !== config.humanColor
      ) {
        return false;
      }
      return true;
    },
    [isHumansTurn, liveTurn, config.mode, config.humanColor]
  );

  const playMoveAudio = useCallback(
    (move: Move, overState: GameOverState | null) => {
      const curr = configRef.current;
      if (overState) {
        if (overState.winner === "draw") {
          soundEngine.playGameOver("draw");
        } else if (curr.mode === "ai" || curr.mode === "online") {
          soundEngine.playGameOver(
            overState.winner === curr.humanColor ? "win" : "loss"
          );
        } else {
          soundEngine.playGameOver("win");
        }
        return;
      }

      if (chessRef.current.isCheck()) {
        soundEngine.playCheck();
      } else if (move.isPromotion()) {
        soundEngine.playPromote();
      } else if (move.isKingsideCastle() || move.isQueensideCastle()) {
        soundEngine.playCastle();
      } else if (move.isCapture() || move.isEnPassant()) {
        soundEngine.playCapture();
      } else {
        soundEngine.playMove();
      }
    },
    []
  );

  const commitMove = useCallback(
    (
      from: Square,
      to: Square,
      promotion: Exclude<PieceSymbol, "p" | "k"> | undefined,
      viaDrag: boolean,
      isRemote = false,
      remoteClocks?: { w: number; b: number }
    ): boolean => {
      const chess = chessRef.current;
      let executed: Move;
      try {
        executed = chess.move({ from, to, promotion });
      } catch {
        return false;
      }

      const currConfig = configRef.current;
      const nextFen = chess.fen();
      const mover = executed.color;
      const record: MoveRecord = {
        san: executed.san,
        from: executed.from,
        to: executed.to,
        color: mover,
        piece: executed.piece,
        captured: executed.captured,
        promotion: executed.promotion,
        fenAfter: nextFen,
        isCheck: chess.isCheck(),
        isCheckmate: chess.isCheckmate(),
        isCastle: executed.isKingsideCastle() || executed.isQueensideCastle(),
      };

      const overState = detectGameOver(chess, mover);

      // Update clocks (with increment on mover or synced from remote peer)
      const tc = getTimeControl(currConfig.timeControlId);
      let nextClocks = clocksRef.current;
      if (remoteClocks) {
        nextClocks = remoteClocks;
        clocksRef.current = nextClocks;
        setClocks(nextClocks);
      } else if (tc.initialMs > 0 && tc.incrementMs > 0 && !overState) {
        nextClocks = {
          ...clocksRef.current,
          [mover]: clocksRef.current[mover] + tc.incrementMs,
        };
        clocksRef.current = nextClocks;
        setClocks(nextClocks);
      }
      clockHistoryRef.current = [
        ...clockHistoryRef.current,
        { w: nextClocks.w, b: nextClocks.b },
      ];

      // Broadcast local move to connected friend in online mode
      if (currConfig.mode === "online" && !isRemote) {
        p2pRef.current?.send({
          type: "move",
          from: executed.from,
          to: executed.to,
          promotion: executed.promotion as
            | Exclude<PieceSymbol, "p" | "k">
            | undefined,
          clocks: nextClocks,
        });
      }

      if (!viaDrag) {
        animCounterRef.current += 1;
        setAnimateMove({
          from: executed.from,
          to: executed.to,
          id: animCounterRef.current,
        });
      } else {
        setAnimateMove(null);
      }

      setLiveFen(nextFen);
      setMoves((prev) => {
        const next = [...prev, record];
        setViewPly(next.length);
        return next;
      });
      setSelectedSquare(null);
      hintAbortRef.current?.abort();
      hintAbortRef.current = null;
      setIsHintLoading(false);
      setHintMove(null);
      setPendingPromotion(null);
      setIncomingDrawOffer(false);
      setOutgoingDrawOffer(false);
      lastClockStampRef.current = performance.now();

      if (overState) {
        setIsPaused(false);
        setPausedBy(null);
        setGameOver(overState);
        setShowGameOverModal(true);
      } else if (currConfig.mode === "pvp" && autoFlip) {
        const nextTurn = chess.turn();
        if (autoFlipTimerRef.current) {
          window.clearTimeout(autoFlipTimerRef.current);
        }
        // Natural beat after the piece lands before lifting and turning the board
        autoFlipTimerRef.current = window.setTimeout(() => {
          setOrientation((prev) => {
            if (prev !== nextTurn) {
              setTurnAnimKey((k) => k + 1);
            }
            return nextTurn;
          });
        }, 340);
      }

      playMoveAudio(executed, overState);
      return true;
    },
    [autoFlip, playMoveAudio]
  );

  // Reset board for a synced online match (host or guest)
  const applyOnlineMatchStart = useCallback(
    (
      hostColor: Color,
      timeControlId: TimeControlId,
      role: OnlineRole,
      allowUndo: boolean,
      matchUndoResetsTime: boolean,
      initialClocks?: { w: number; b: number }
    ) => {
      const myColor: Color =
        role === "host" ? hostColor : hostColor === "w" ? "b" : "w";
      const tc = getTimeControl(timeControlId);
      const nextClocks = initialClocks ?? {
        w: tc.initialMs,
        b: tc.initialMs,
      };

      onlineHostColorRef.current = hostColor;
      onlineTimeControlRef.current = timeControlId;
      onlineAllowUndoRef.current = allowUndo;
      onlineUndoResetsTimeRef.current = matchUndoResetsTime;
      setOnlineAllowUndo(allowUndo);

      chessRef.current = new Chess();
      setConfig((prev) => ({
        ...prev,
        mode: "online",
        sideChoice: myColor,
        humanColor: myColor,
        timeControlId,
      }));
      setOrientation(myColor);
      setLiveFen(INITIAL_FEN);
      setMoves([]);
      setViewPly(0);
      setSelectedSquare(null);
      setPendingPromotion(null);
      hintAbortRef.current?.abort();
      hintAbortRef.current = null;
      setIsHintLoading(false);
      setHintMove(null);
      setAnimateMove(null);
      resetStockfishGame();
      setIsPaused(false);
      setPausedBy(null);
      if (autoFlipTimerRef.current) {
        window.clearTimeout(autoFlipTimerRef.current);
      }
      setGameOver(null);
      setShowGameOverModal(false);
      setShowNewGameModal(false);
      setShowFriendModal(false);
      setIncomingDrawOffer(false);
      setOutgoingDrawOffer(false);
      setRematchState("idle");
      setIsPaused(false);
      setPausedBy(null);
      if (autoFlipTimerRef.current) {
        window.clearTimeout(autoFlipTimerRef.current);
      }
      clocksRef.current = nextClocks;
      clockHistoryRef.current = [{ w: nextClocks.w, b: nextClocks.b }];
      setClocks(nextClocks);
      lastClockStampRef.current = null;
      lastLowSecondRef.current = { w: 10, b: 10 };
      soundEngine.playPromote();
    },
    []
  );

  // Incoming P2P message handler
  const handleOnlineMessage = useCallback(
    (msg: OnlineMessage) => {
      switch (msg.type) {
        case "hello": {
          // Host responds with authoritative game setup if not already sent
          if (onlineRoleRef.current === "host" && !hostSyncedRef.current) {
            hostSyncedRef.current = true;
            const hostColor = onlineHostColorRef.current;
            const tcId = onlineTimeControlRef.current;
            const allowUndo = onlineAllowUndoRef.current;
            const matchUndoClock = onlineUndoResetsTimeRef.current;
            const tc = getTimeControl(tcId);
            const startClocks = { w: tc.initialMs, b: tc.initialMs };
            applyOnlineMatchStart(
              hostColor,
              tcId,
              "host",
              allowUndo,
              matchUndoClock,
              startClocks
            );
            p2pRef.current?.send({
              type: "sync_start",
              hostColor,
              timeControlId: tcId,
              allowUndo,
              undoResetsTime: matchUndoClock,
              fen: INITIAL_FEN,
              moves: [],
              clocks: startClocks,
            });
            showToast(
              `Friend joined! You play as ${hostColor === "w" ? "White" : "Black"}.`
            );
          }
          break;
        }
        case "sync_start": {
          const role = onlineRoleRef.current ?? "guest";
          applyOnlineMatchStart(
            msg.hostColor,
            msg.timeControlId,
            role,
            Boolean(msg.allowUndo),
            Boolean(msg.undoResetsTime),
            msg.clocks
          );
          const myColor =
            role === "host"
              ? msg.hostColor
              : msg.hostColor === "w"
                ? "b"
                : "w";
          showToast(
            `Connected! You play as ${myColor === "w" ? "White" : "Black"}.`
          );
          break;
        }
        case "move": {
          commitMove(
            msg.from,
            msg.to,
            msg.promotion,
            false,
            true,
            msg.clocks
          );
          break;
        }
        case "undo": {
          if (!onlineAllowUndoRef.current) break;
          const chess = chessRef.current;
          const count = Math.max(1, Math.min(2, msg.plies));
          let undone = 0;
          for (let i = 0; i < count; i++) {
            if (chess.undo()) undone++;
          }
          if (undone === 0) break;

          const nextFen = chess.fen();
          setLiveFen(nextFen);
          setMoves((prev) => {
            const next = prev.slice(0, Math.max(0, prev.length - undone));
            clockHistoryRef.current = clockHistoryRef.current.slice(
              0,
              next.length + 1
            );
            setViewPly(next.length);
            return next;
          });
          if (msg.clocks) {
            const snapshot = { w: msg.clocks.w, b: msg.clocks.b };
            clocksRef.current = snapshot;
            setClocks(snapshot);
            lastClockStampRef.current = performance.now();
            lastLowSecondRef.current = {
              w: Math.min(10, Math.ceil(snapshot.w / 1000)),
              b: Math.min(10, Math.ceil(snapshot.b / 1000)),
            };
          }
          setSelectedSquare(null);
          setHintMove(null);
          setAnimateMove(null);
          setIncomingDrawOffer(false);
          setOutgoingDrawOffer(false);
          setGameOver(null);
          setShowGameOverModal(false);
          soundEngine.playMove();
          showToast("Your friend undid the last move");
          break;
        }
        case "resign": {
          const winner: Color = msg.color === "w" ? "b" : "w";
          const loserLabel = msg.color === "w" ? "White" : "Black";
          setGameOver({
            winner,
            reason: "Resignation",
            detail: `Your friend (${loserLabel}) resigned the match.`,
          });
          setShowGameOverModal(true);
          setIncomingDrawOffer(false);
          setOutgoingDrawOffer(false);
          soundEngine.playGameOver("win");
          break;
        }
        case "draw_offer": {
          setIncomingDrawOffer(true);
          soundEngine.playCheck();
          break;
        }
        case "draw_response": {
          setOutgoingDrawOffer(false);
          if (msg.accepted) {
            setGameOver({
              winner: "draw",
              reason: "Mutual Agreement",
              detail: "Both players agreed to a draw.",
            });
            setShowGameOverModal(true);
            soundEngine.playGameOver("draw");
          } else {
            showToast("Draw offer declined");
          }
          break;
        }
        case "rematch_request": {
          setRematchState("received");
          setShowGameOverModal(true);
          showToast("Your friend wants a rematch!");
          break;
        }
        case "rematch_start": {
          const role = onlineRoleRef.current ?? "guest";
          applyOnlineMatchStart(
            msg.hostColor,
            msg.timeControlId,
            role,
            Boolean(msg.allowUndo),
            Boolean(msg.undoResetsTime)
          );
          const myColor =
            role === "host"
              ? msg.hostColor
              : msg.hostColor === "w"
                ? "b"
                : "w";
          showToast(
            `Rematch started! You play as ${myColor === "w" ? "White" : "Black"}.`
          );
          break;
        }
        case "pause_toggle": {
          clocksRef.current = msg.clocks;
          setClocks(msg.clocks);
          setIsPaused(msg.paused);
          setPausedBy(msg.paused ? "remote" : null);
          if (msg.paused) {
            setSelectedSquare(null);
            setHintMove(null);
            setPendingPromotion(null);
            showToast("Your friend paused the match");
          } else {
            lastClockStampRef.current = performance.now();
            showToast("Your friend resumed the match");
          }
          break;
        }
      }
    },
    [applyOnlineMatchStart, commitMove, showToast]
  );

  const teardownOnlineSession = useCallback(() => {
    p2pRef.current?.destroy();
    p2pRef.current = null;
    onlineRoleRef.current = null;
    setOnlineStatus("idle");
    setOnlineRoomCode(null);
    setOnlineError(null);
    setOnlineAllowUndo(false);
    onlineAllowUndoRef.current = false;
    setIncomingDrawOffer(false);
    setOutgoingDrawOffer(false);
    setRematchState("idle");
    setIsPaused(false);
    setPausedBy(null);
    clearJoinQueryParam();
  }, []);

  const handleCreateFriendRoom = useCallback(
    (options: {
      sideChoice: SideChoice;
      timeControlId: TimeControlId;
      allowUndo: boolean;
      undoResetsTime: boolean;
    }) => {
      teardownOnlineSession();

      const resolvedHostColor: Color =
        options.sideChoice === "random"
          ? Math.random() < 0.5
            ? "w"
            : "b"
          : options.sideChoice;
      const roomCode = generateRoomCode();

      onlineRoleRef.current = "host";
      onlineHostColorRef.current = resolvedHostColor;
      onlineTimeControlRef.current = options.timeControlId;
      onlineAllowUndoRef.current = options.allowUndo;
      onlineUndoResetsTimeRef.current = options.undoResetsTime;
      setOnlineAllowUndo(options.allowUndo);
      hostSyncedRef.current = false;
      setOnlineStatus("creating");
      setOnlineRoomCode(roomCode);
      setOnlineError(null);

      const session = new P2PChessSession({
        onWaiting: (code) => {
          setOnlineRoomCode(code);
          setOnlineStatus("waiting");
        },
        onConnected: () => {
          setOnlineStatus("connected");
          if (!hostSyncedRef.current) {
            hostSyncedRef.current = true;
            const tc = getTimeControl(onlineTimeControlRef.current);
            const startClocks = { w: tc.initialMs, b: tc.initialMs };
            applyOnlineMatchStart(
              onlineHostColorRef.current,
              onlineTimeControlRef.current,
              "host",
              onlineAllowUndoRef.current,
              onlineUndoResetsTimeRef.current,
              startClocks
            );
            session.send({
              type: "sync_start",
              hostColor: onlineHostColorRef.current,
              timeControlId: onlineTimeControlRef.current,
              allowUndo: onlineAllowUndoRef.current,
              undoResetsTime: onlineUndoResetsTimeRef.current,
              fen: INITIAL_FEN,
              moves: [],
              clocks: startClocks,
            });
            showToast(
              `Friend joined! You play as ${
                onlineHostColorRef.current === "w" ? "White" : "Black"
              }.`
            );
          }
        },
        onMessage: handleOnlineMessage,
        onDisconnected: (reason) => {
          setOnlineStatus("disconnected");
          showToast(reason ?? "Your friend disconnected");
        },
        onError: (message) => {
          setOnlineStatus("error");
          setOnlineError(message);
        },
      });

      p2pRef.current = session;
      void session.hostRoom(roomCode);
    },
    [
      teardownOnlineSession,
      applyOnlineMatchStart,
      handleOnlineMessage,
      showToast,
    ]
  );

  const handleJoinFriendRoom = useCallback(
    (rawCode: string) => {
      const code = normalizeRoomCode(rawCode);
      if (!code) return;

      teardownOnlineSession();
      onlineRoleRef.current = "guest";
      setOnlineStatus("joining");
      setOnlineRoomCode(code);
      setOnlineError(null);
      setShowFriendModal(true);

      const session = new P2PChessSession({
        onConnected: () => {
          setOnlineStatus("connected");
          session.send({ type: "hello" });
        },
        onMessage: handleOnlineMessage,
        onDisconnected: (reason) => {
          setOnlineStatus("disconnected");
          showToast(reason ?? "Your friend disconnected");
        },
        onError: (message) => {
          setOnlineStatus("error");
          setOnlineError(message);
        },
      });

      p2pRef.current = session;
      void session.joinRoom(code);
    },
    [teardownOnlineSession, handleOnlineMessage, showToast]
  );

  // Auto-join if URL contains ?join=ROOMCODE on initial load
  const autoJoinHandledRef = useRef(false);
  useEffect(() => {
    if (autoJoinHandledRef.current) return;
    autoJoinHandledRef.current = true;
    const params = new URLSearchParams(window.location.search);
    const joinParam = params.get("join");
    if (joinParam) {
      const parsed = normalizeRoomCode(joinParam);
      if (parsed) {
        // Schedule cleanly in microtask so mount finishes first
        window.setTimeout(() => {
          handleJoinFriendRoom(parsed);
        }, 0);
      }
    }
  }, [handleJoinFriendRoom]);

  const handleAttemptMove = useCallback(
    (from: Square, to: Square, viaDrag: boolean): boolean => {
      if (!isHumansTurn) return false;
      const chess = chessRef.current;
      const legal = chess.moves({ square: from, verbose: true });
      const matching = legal.filter((m) => m.to === to);
      if (matching.length === 0) {
        return false;
      }

      // Open promotion picker if this move promotes a pawn
      if (matching.some((m) => m.isPromotion())) {
        setPendingPromotion({ from, to, color: chess.turn() });
        setSelectedSquare(null);
        return true;
      }

      return commitMove(from, to, undefined, viaDrag);
    },
    [isHumansTurn, commitMove]
  );

  const handlePromotionSelect = useCallback(
    (piece: Exclude<PieceSymbol, "p" | "k">) => {
      if (!pendingPromotion) return;
      commitMove(pendingPromotion.from, pendingPromotion.to, piece, false);
    },
    [pendingPromotion, commitMove]
  );

  // Warm up Stockfish WASM worker when playing against AI
  useEffect(() => {
    if (config.mode === "ai") {
      warmupStockfish();
    }
  }, [config.mode]);

  // AI move loop powered by Stockfish WASM worker (with TS engine fallback)
  useEffect(() => {
    if (!isAIThinking) return;

    const controller = new AbortController();
    const startedAt = performance.now();
    const fenSnapshot = liveFen;
    const movesSnapshot = uciMoves;
    const difficulty = config.difficulty;
    let delayTimer: number | null = null;

    void (async () => {
      let best: Move | null = null;
      try {
        best = await computeStockfishMove({
          fen: fenSnapshot,
          uciMoves: movesSnapshot,
          difficulty,
          signal: controller.signal,
        });
      } catch {
        best = null;
      }

      if (controller.signal.aborted) return;

      if (!best) {
        best = computeBestMove(fenSnapshot, difficulty);
      }
      if (!best || controller.signal.aborted) return;

      const elapsed = performance.now() - startedAt;
      const waitMs = Math.max(0, 280 - elapsed);

      const applyMove = () => {
        if (controller.signal.aborted) return;
        commitMove(
          best.from,
          best.to,
          best.promotion as Exclude<PieceSymbol, "p" | "k"> | undefined,
          false
        );
      };

      if (waitMs > 0) {
        delayTimer = window.setTimeout(applyMove, waitMs);
      } else {
        applyMove();
      }
    })();

    return () => {
      controller.abort();
      if (delayTimer !== null) {
        window.clearTimeout(delayTimer);
      }
    };
  }, [isAIThinking, liveFen, uciMoves, config.difficulty, commitMove]);

  // Live chess clock ticker (starts after first move is played, freezes while paused)
  const isClockRunning =
    timeControl.initialMs > 0 &&
    moves.length > 0 &&
    !gameOver &&
    !isPaused &&
    !isOnlineDisconnected;

  useEffect(() => {
    if (!isClockRunning) {
      lastClockStampRef.current = null;
      return;
    }

    lastClockStampRef.current = performance.now();

    const interval = window.setInterval(() => {
      const now = performance.now();
      const prevStamp = lastClockStampRef.current ?? now;
      const elapsed = now - prevStamp;
      lastClockStampRef.current = now;

      const activeColor = chessRef.current.turn();

      setClocks((prev) => {
        const nextRemaining = Math.max(0, prev[activeColor] - elapsed);

        // Low-time subtle warning tick under 10s
        if (nextRemaining > 0 && nextRemaining < 10_000) {
          const sec = Math.ceil(nextRemaining / 1000);
          if (sec < lastLowSecondRef.current[activeColor]) {
            lastLowSecondRef.current[activeColor] = sec;
            soundEngine.playTick();
          }
        }

        if (nextRemaining <= 0) {
          const winner: Color = activeColor === "w" ? "b" : "w";
          const loserLabel = activeColor === "w" ? "White" : "Black";
          const overState: GameOverState = {
            winner,
            reason: "Time Out",
            detail: `${loserLabel}'s flag fell on time.`,
          };
          window.setTimeout(() => {
            setGameOver((curr) => {
              if (curr) return curr;
              setShowGameOverModal(true);
              const cfg = configRef.current;
              if (cfg.mode === "ai" || cfg.mode === "online") {
                soundEngine.playGameOver(
                  winner === cfg.humanColor ? "win" : "loss"
                );
              } else {
                soundEngine.playGameOver("win");
              }
              return overState;
            });
          }, 0);
        }

        const next = {
          ...prev,
          [activeColor]: nextRemaining,
        };
        clocksRef.current = next;
        return next;
      });
    }, 100);

    return () => window.clearInterval(interval);
  }, [isClockRunning]);

  // Start / Restart local AI or Pass & Play game
  const startNewGame = useCallback(
    (options: {
      mode: Exclude<GameMode, "online">;
      sideChoice: SideChoice;
      difficulty: AIDifficulty;
      timeControlId: TimeControlId;
      autoFlip: boolean;
      undoResetsTime: boolean;
    }) => {
      teardownOnlineSession();

      const resolvedHumanColor: Color =
        options.mode === "pvp"
          ? "w"
          : options.sideChoice === "random"
            ? Math.random() < 0.5
              ? "w"
              : "b"
            : options.sideChoice;

      const tc = getTimeControl(options.timeControlId);

      updateStoredPrefs({
        autoFlip: options.autoFlip,
        undoResetsTime: options.undoResetsTime,
      });
      chessRef.current = new Chess();
      setConfig({
        mode: options.mode,
        sideChoice: options.sideChoice,
        humanColor: resolvedHumanColor,
        difficulty: options.difficulty,
        timeControlId: options.timeControlId,
        autoFlip: options.autoFlip,
      });
      setOrientation(resolvedHumanColor);
      setLiveFen(INITIAL_FEN);
      setMoves([]);
      setViewPly(0);
      setSelectedSquare(null);
      setPendingPromotion(null);
      hintAbortRef.current?.abort();
      hintAbortRef.current = null;
      setIsHintLoading(false);
      setHintMove(null);
      setAnimateMove(null);
      resetStockfishGame();
      setIsPaused(false);
      setPausedBy(null);
      if (autoFlipTimerRef.current) {
        window.clearTimeout(autoFlipTimerRef.current);
      }
      setGameOver(null);
      setShowGameOverModal(false);
      setShowNewGameModal(false);
      const nextClocks = { w: tc.initialMs, b: tc.initialMs };
      clocksRef.current = nextClocks;
      clockHistoryRef.current = [{ w: nextClocks.w, b: nextClocks.b }];
      setClocks(nextClocks);
      lastClockStampRef.current = null;
      lastLowSecondRef.current = { w: 10, b: 10 };
      soundEngine.playMove();
    },
    [teardownOnlineSession]
  );

  const handleRematch = useCallback(() => {
    if (config.mode === "online") {
      if (onlineStatus !== "connected") return;
      if (rematchState === "received") {
        // Both players agreed -> swap colors and start fresh match
        const nextHostColor: Color =
          onlineHostColorRef.current === "w" ? "b" : "w";
        const tcId = onlineTimeControlRef.current;
        const allowUndo = onlineAllowUndoRef.current;
        const matchUndoClock = onlineUndoResetsTimeRef.current;
        p2pRef.current?.send({
          type: "rematch_start",
          hostColor: nextHostColor,
          timeControlId: tcId,
          allowUndo,
          undoResetsTime: matchUndoClock,
        });
        applyOnlineMatchStart(
          nextHostColor,
          tcId,
          onlineRoleRef.current ?? "host",
          allowUndo,
          matchUndoClock
        );
        showToast("Rematch started with swapped colors!");
      } else if (rematchState === "idle") {
        p2pRef.current?.send({ type: "rematch_request" });
        setRematchState("sent");
        showToast("Rematch request sent to your friend");
      }
      return;
    }

    startNewGame({
      mode: config.mode,
      sideChoice: config.sideChoice,
      difficulty: config.difficulty,
      timeControlId: config.timeControlId,
      autoFlip,
      undoResetsTime,
    });
  }, [
    config,
    onlineStatus,
    rematchState,
    autoFlip,
    undoResetsTime,
    applyOnlineMatchStart,
    startNewGame,
    showToast,
  ]);

  // Undo logic (enabled in online matches only when Host enabled Allow Undo)
  const canUndo =
    !isPaused &&
    moves.length > 0 &&
    !pendingPromotion &&
    (config.mode === "online"
      ? onlineAllowUndo && onlineStatus === "connected" && !gameOver
      : !(
          config.mode === "ai" &&
          config.humanColor === "b" &&
          moves.length === 1 &&
          !isAIThinking
        ));

  const handleUndo = useCallback(() => {
    if (!canUndo) return;
    const chess = chessRef.current;

    let pliesToUndo = 1;
    if (config.mode === "ai") {
      if (chess.turn() === config.humanColor && moves.length >= 2) {
        pliesToUndo = 2;
      } else {
        pliesToUndo = 1;
      }
    }

    let undone = 0;
    for (let i = 0; i < pliesToUndo; i++) {
      if (chess.undo()) undone++;
    }
    if (undone === 0) return;

    const nextFen = chess.fen();
    const nextPly = Math.max(0, moves.length - undone);
    clockHistoryRef.current = clockHistoryRef.current.slice(0, nextPly + 1);

    const shouldRestoreClock =
      timeControl.initialMs > 0 &&
      (config.mode === "online"
        ? onlineUndoResetsTimeRef.current
        : undoResetsTime);

    let restoredSnapshot: { w: number; b: number } | undefined;
    if (shouldRestoreClock) {
      const restored = clockHistoryRef.current[nextPly] ?? {
        w: timeControl.initialMs,
        b: timeControl.initialMs,
      };
      restoredSnapshot = { w: restored.w, b: restored.b };
      clocksRef.current = restoredSnapshot;
      setClocks(restoredSnapshot);
      lastClockStampRef.current = performance.now();
      lastLowSecondRef.current = {
        w: Math.min(10, Math.ceil(restoredSnapshot.w / 1000)),
        b: Math.min(10, Math.ceil(restoredSnapshot.b / 1000)),
      };
    }

    if (config.mode === "online") {
      p2pRef.current?.send({
        type: "undo",
        plies: undone,
        clocks: restoredSnapshot,
      });
    }

    setLiveFen(nextFen);
    setMoves((prev) => {
      const next = prev.slice(0, prev.length - undone);
      setViewPly(next.length);
      return next;
    });
    setSelectedSquare(null);
    hintAbortRef.current?.abort();
    hintAbortRef.current = null;
    setIsHintLoading(false);
    setHintMove(null);
    setAnimateMove(null);
    setIncomingDrawOffer(false);
    setOutgoingDrawOffer(false);
    setGameOver(null);
    setShowGameOverModal(false);
    if (autoFlipTimerRef.current) {
      window.clearTimeout(autoFlipTimerRef.current);
    }
    if (config.mode === "pvp" && autoFlip) {
      const targetOrientation = chess.turn();
      setOrientation((prev) => {
        if (prev !== targetOrientation) {
          setTurnAnimKey((k) => k + 1);
        }
        return targetOrientation;
      });
    }
    soundEngine.playMove();
  }, [
    canUndo,
    config.mode,
    config.humanColor,
    autoFlip,
    undoResetsTime,
    timeControl.initialMs,
    moves.length,
  ]);

  const handleFlip = useCallback(() => {
    if (autoFlipTimerRef.current) {
      window.clearTimeout(autoFlipTimerRef.current);
    }
    setOrientation((prev) => (prev === "w" ? "b" : "w"));
    setTurnAnimKey((k) => k + 1);
  }, []);

  const handleTogglePause = useCallback(() => {
    if (!canPause) return;
    const nextPaused = !isPaused;
    setIsPaused(nextPaused);
    setPausedBy(nextPaused ? "local" : null);
    if (nextPaused) {
      setSelectedSquare(null);
      hintAbortRef.current?.abort();
      hintAbortRef.current = null;
      setIsHintLoading(false);
      setHintMove(null);
      setPendingPromotion(null);
    } else {
      lastClockStampRef.current = performance.now();
    }
    if (config.mode === "online") {
      p2pRef.current?.send({
        type: "pause_toggle",
        paused: nextPaused,
        clocks: clocksRef.current,
      });
    }
  }, [canPause, isPaused, config.mode]);

  // Hint disabled during live online friend games for fair play
  const canHint = isHumansTurn && config.mode !== "online";

  const cancelPendingHint = useCallback(() => {
    if (hintAbortRef.current) {
      hintAbortRef.current.abort();
      hintAbortRef.current = null;
    }
    setIsHintLoading(false);
  }, []);

  const handleHint = useCallback(async () => {
    if (hintMove) {
      cancelPendingHint();
      setHintMove(null);
      if (selectedSquare === hintMove.from) {
        setSelectedSquare(null);
      }
      return;
    }
    if (!canHint) return;

    cancelPendingHint();
    const controller = new AbortController();
    hintAbortRef.current = controller;
    setIsHintLoading(true);
    const fenSnapshot = liveFen;
    const movesSnapshot = uciMoves;

    try {
      let best: HintMove | null = null;
      try {
        best = await computeStockfishHint({
          fen: fenSnapshot,
          uciMoves: movesSnapshot,
          signal: controller.signal,
        });
      } catch {
        best = null;
      }

      if (controller.signal.aborted) return;

      if (!best) {
        best = computeHintMove(fenSnapshot);
      }
      if (best && !controller.signal.aborted) {
        setHintMove(best);
        setSelectedSquare(best.from);
        showToast(`Hint: ${best.san} (${best.from} → ${best.to})`);
      }
    } finally {
      if (hintAbortRef.current === controller) {
        hintAbortRef.current = null;
        setIsHintLoading(false);
      }
    }
  }, [
    hintMove,
    selectedSquare,
    canHint,
    liveFen,
    uciMoves,
    cancelPendingHint,
    showToast,
  ]);

  const handleResign = useCallback(() => {
    if (gameOver || moves.length === 0) return;
    const resigningColor: Color =
      config.mode === "ai" || config.mode === "online"
        ? config.humanColor
        : liveTurn;
    const winner: Color = resigningColor === "w" ? "b" : "w";
    const loserLabel = resigningColor === "w" ? "White" : "Black";

    if (config.mode === "online") {
      p2pRef.current?.send({ type: "resign", color: resigningColor });
    }

    setGameOver({
      winner,
      reason: "Resignation",
      detail: `${loserLabel} resigned the match.`,
    });
    setShowGameOverModal(true);
    setIncomingDrawOffer(false);
    setOutgoingDrawOffer(false);
    soundEngine.playGameOver(
      config.mode === "ai" || config.mode === "online" ? "loss" : "win"
    );
  }, [gameOver, moves.length, config.mode, config.humanColor, liveTurn]);

  const handleDraw = useCallback(() => {
    if (gameOver || moves.length === 0) return;
    if (config.mode === "online") {
      if (onlineStatus !== "connected") return;
      if (incomingDrawOffer) {
        p2pRef.current?.send({ type: "draw_response", accepted: true });
        setIncomingDrawOffer(false);
        setGameOver({
          winner: "draw",
          reason: "Mutual Agreement",
          detail: "Both players agreed to a draw.",
        });
        setShowGameOverModal(true);
        soundEngine.playGameOver("draw");
        return;
      }
      if (outgoingDrawOffer) {
        showToast("Draw offer already sent");
        return;
      }
      p2pRef.current?.send({ type: "draw_offer", from: config.humanColor });
      setOutgoingDrawOffer(true);
      showToast("Draw offer sent to your friend");
      return;
    }

    setGameOver({
      winner: "draw",
      reason: "Mutual Agreement",
      detail: "Match concluded in an agreed draw.",
    });
    setShowGameOverModal(true);
    soundEngine.playGameOver("draw");
  }, [
    gameOver,
    moves.length,
    config.mode,
    config.humanColor,
    onlineStatus,
    incomingDrawOffer,
    outgoingDrawOffer,
    showToast,
  ]);

  const handleRespondDrawOffer = useCallback((accepted: boolean) => {
    setIncomingDrawOffer(false);
    p2pRef.current?.send({ type: "draw_response", accepted });
    if (accepted) {
      setGameOver({
        winner: "draw",
        reason: "Mutual Agreement",
        detail: "Both players agreed to a draw.",
      });
      setShowGameOverModal(true);
      soundEngine.playGameOver("draw");
    }
  }, []);

  const handleCopyFen = useCallback(() => {
    void navigator.clipboard?.writeText(displayedFen);
    showToast("FEN copied to clipboard");
  }, [displayedFen, showToast]);

  const handleCopyPgn = useCallback(() => {
    const pgn = chessRef.current.pgn() || "(No moves recorded yet)";
    void navigator.clipboard?.writeText(pgn);
    showToast("PGN copied to clipboard");
  }, [showToast]);

  const handleGoToPly = useCallback((ply: number) => {
    setSelectedSquare(null);
    hintAbortRef.current?.abort();
    hintAbortRef.current = null;
    setIsHintLoading(false);
    setHintMove(null);
    setAnimateMove(null);
    setViewPly(ply);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showNewGameModal || showFriendModal || pendingPromotion) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === "Escape" && hintMove) {
        setHintMove(null);
        setSelectedSquare(null);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        handleGoToPly(Math.max(0, viewPly - 1));
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        handleGoToPly(Math.min(moves.length, viewPly + 1));
      } else if (e.key === "f" || e.key === "F") {
        if (!e.metaKey && !e.ctrlKey) handleFlip();
      } else if (e.key === "p" || e.key === "P") {
        if (!e.metaKey && !e.ctrlKey) handleTogglePause();
      } else if (e.key === "h" || e.key === "H") {
        if (!e.metaKey && !e.ctrlKey) handleHint();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        handleUndo();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    showNewGameModal,
    showFriendModal,
    pendingPromotion,
    hintMove,
    viewPly,
    moves.length,
    handleGoToPly,
    handleFlip,
    handleTogglePause,
    handleHint,
    handleUndo,
  ]);

  // Top & Bottom player bar metadata based on board orientation
  const topColor: Color = orientation === "w" ? "b" : "w";
  const bottomColor: Color = orientation;

  const getPlayerProps = (color: Color) => {
    const isAI = config.mode === "ai" && color !== config.humanColor;
    const isRemoteFriend =
      config.mode === "online" && color !== config.humanColor;
    const diffMeta = DIFFICULTY_META[config.difficulty];
    const label = isAI
      ? "Stockfish"
      : isRemoteFriend
        ? "Friend"
        : config.mode === "ai" || config.mode === "online"
          ? "You"
          : color === "w"
            ? "White Player"
            : "Black Player";
    const sublabel = isAI
      ? `${diffMeta.label} (${diffMeta.rating})`
      : isRemoteFriend
        ? onlineStatus === "connected"
          ? "Online"
          : "Disconnected"
        : undefined;

    return {
      label,
      sublabel,
      color,
      isAI,
      isActiveTurn:
        !gameOver && !isPaused && !isOnlineDisconnected && liveTurn === color,
      isThinking: isAI && isAIThinking,
      timeMs: timeControl.initialMs > 0 ? clocks[color] : null,
      capturedPieces:
        color === "w" ? material.capturedByWhite : material.capturedByBlack,
      materialAdvantage:
        color === "w" ? material.whiteAdvantage : material.blackAdvantage,
    };
  };

  const topPlayer = getPlayerProps(topColor);
  const bottomPlayer = getPlayerProps(bottomColor);

  const onlineBadgeText =
    onlineStatus === "connected" && onlineRoomCode
      ? `Live · ${onlineRoomCode}`
      : onlineStatus === "waiting" && onlineRoomCode
        ? `Waiting · ${onlineRoomCode}`
        : "Play Friend";

  return (
    <div
      className="min-h-dvh lg:h-dvh lg:overflow-hidden flex flex-col transition-all duration-300"
      style={{
        background: theme.pageBg,
        color: theme.textPrimary,
      }}
    >
      {/* Top Header Bar */}
      <header
        className={`shrink-0 h-13 px-3 sm:px-6 flex items-center justify-between border-b ${
          theme.backdropBlur ? "backdrop-blur-md" : ""
        }`}
        style={{
          backgroundColor: theme.surfaceBg,
          borderColor: theme.border,
        }}
      >
        {/* Brand */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-8 h-8 rounded-lg p-1 flex items-center justify-center shadow-sm shrink-0"
            style={{
              backgroundColor: theme.accentSoft,
              border: `1px solid ${theme.borderStrong}`,
            }}
          >
            <PieceIcon
              type="n"
              color="w"
              pieceSet={pieceSetId}
              className="w-full h-full"
            />
          </div>
          <div className="leading-tight min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-sm sm:text-base font-extrabold tracking-tight truncate">
                Aegis Chess
              </h1>
              <span
                className="hidden md:inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0"
                style={{
                  backgroundColor: theme.accentSoft,
                  color: theme.accent,
                }}
              >
                <Sparkles className="w-2.5 h-2.5" />
                {config.mode === "online"
                  ? "Online Friend"
                  : config.mode === "ai"
                    ? `vs AI · ${DIFFICULTY_META[config.difficulty].label}`
                    : "Pass & Play"}
                {" · "}
                {timeControl.shortLabel}
              </span>
            </div>
          </div>
        </div>

        {/* Status Pill + Header Toggles + Play Friend */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {gameOver && !showGameOverModal && (
            <button
              type="button"
              onClick={() => setShowGameOverModal(true)}
              className="px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer"
              style={{
                backgroundColor: theme.accentSoft,
                color: theme.accent,
                border: `1px solid ${theme.accent}`,
              }}
            >
              {gameOver.reason}
            </button>
          )}

          {!gameOver && displayedCheckSquare && (
            <span
              className="hidden md:inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold animate-pulse"
              style={{
                backgroundColor: theme.dangerSoft,
                color: theme.danger,
                border: `1px solid ${theme.danger}`,
              }}
            >
              Check!
            </span>
          )}

          {/* Play Friend Invite Button */}
          <button
            type="button"
            onClick={() => setShowFriendModal(true)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all hover:brightness-110 cursor-pointer"
            style={{
              backgroundColor:
                onlineStatus === "connected" || onlineStatus === "waiting"
                  ? theme.accentSoft
                  : theme.surfaceElevated,
              color:
                onlineStatus === "connected" || onlineStatus === "waiting"
                  ? theme.accent
                  : theme.textPrimary,
              border: `1px solid ${
                onlineStatus === "connected" || onlineStatus === "waiting"
                  ? theme.accent
                  : theme.borderStrong
              }`,
            }}
            title="Create or join a live match link with a friend"
          >
            {onlineStatus === "connected" ? (
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
            ) : onlineStatus === "waiting" ? (
              <span
                className="w-2 h-2 rounded-full animate-ping"
                style={{ backgroundColor: theme.accent }}
              />
            ) : (
              <Link2 className="w-3.5 h-3.5" style={{ color: theme.accent }} />
            )}
            <span className="hidden sm:inline">{onlineBadgeText}</span>
          </button>

          <button
            type="button"
            onClick={toggleCoordinates}
            className="p-2 rounded-lg transition-colors cursor-pointer"
            style={{
              backgroundColor: showCoordinates
                ? theme.accentSoft
                : theme.surfaceElevated,
              color: showCoordinates ? theme.accent : theme.textSecondary,
              border: `1px solid ${showCoordinates ? theme.borderStrong : theme.border}`,
            }}
            title={showCoordinates ? "Hide coordinates" : "Show coordinates"}
            aria-label="Toggle board coordinates"
            aria-pressed={showCoordinates}
          >
            <Grid3x3 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={toggleSound}
            className="p-2 rounded-lg transition-colors cursor-pointer"
            style={{
              backgroundColor: soundEnabled
                ? theme.accentSoft
                : theme.surfaceElevated,
              color: soundEnabled ? theme.accent : theme.textSecondary,
              border: `1px solid ${soundEnabled ? theme.borderStrong : theme.border}`,
            }}
            title={soundEnabled ? "Mute sounds" : "Enable sounds"}
            aria-label="Toggle sound effects"
            aria-pressed={soundEnabled}
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowNewGameModal(true)}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-all hover:brightness-110 cursor-pointer"
            style={{
              backgroundColor: theme.surfaceElevated,
              color: theme.textPrimary,
              border: `1px solid ${theme.borderStrong}`,
            }}
            title="Match settings"
          >
            <Settings2 className="w-3.5 h-3.5" style={{ color: theme.accent }} />
            <span className="hidden sm:inline">Setup</span>
          </button>
        </div>
      </header>

      {/* Main Centered Zero-Scroll Desktop Workspace */}
      <main className="flex-1 min-h-0 flex items-center justify-center px-3 py-2.5 sm:px-5 sm:py-3">
        <div className="w-full max-w-[1080px] h-full flex flex-col lg:flex-row items-center lg:items-center justify-center gap-3.5 lg:gap-5">
          {/* Board + Player Bars Column */}
          <section
            aria-label="Chess Game Area"
            className="w-full max-w-[min(94vw,620px)] lg:w-[min(calc(100dvh-13.25rem),620px)] flex flex-col gap-2 shrink-0"
          >
            <PlayerBar {...topPlayer} pieceSet={pieceSetId} theme={theme} />

            <ChessBoard
              fen={displayedFen}
              orientation={orientation}
              theme={theme}
              pieceSet={pieceSetId}
              showCoordinates={showCoordinates}
              interactive={isHumansTurn}
              selectedSquare={selectedSquare}
              legalTargets={legalTargets}
              lastMove={displayedLastMove}
              checkSquare={displayedCheckSquare}
              hintMove={isReviewing ? null : hintMove}
              animateMove={animateMove}
              turnAnimKey={turnAnimKey}
              isPaused={isPaused}
              pausedByLabel={
                config.mode === "online"
                  ? pausedBy === "remote"
                    ? "Paused by your friend"
                    : "Paused by you"
                  : undefined
              }
              pausedClocks={timeControl.initialMs > 0 ? clocks : null}
              onResume={handleTogglePause}
              canPickPiece={canPickPiece}
              onSelectSquare={setSelectedSquare}
              onAttemptMove={handleAttemptMove}
            />

            <PlayerBar {...bottomPlayer} pieceSet={pieceSetId} theme={theme} />
          </section>

          {/* Right Side Panel */}
          <div className="w-full max-w-[min(94vw,620px)] lg:w-[340px] xl:w-[360px] lg:h-[min(calc(100dvh-5.25rem),756px)] flex flex-col gap-2.5 min-h-0">
            {/* Incoming Draw Offer Banner (Online mode — placed in side column so board never shifts) */}
            {incomingDrawOffer && !gameOver && (
              <div
                className="shrink-0 flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold shadow-md"
                style={{
                  backgroundColor: theme.surfaceBg,
                  border: `1.5px solid ${theme.accent}`,
                }}
              >
                <span className="flex items-center gap-1.5">
                  <Handshake
                    className="w-4 h-4 shrink-0"
                    style={{ color: theme.accent }}
                  />
                  Draw offered
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleRespondDrawOffer(true)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold cursor-pointer"
                    style={{
                      backgroundColor: theme.accent,
                      color: theme.accentText,
                    }}
                  >
                    <Check className="w-3.5 h-3.5" />
                    Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRespondDrawOffer(false)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg font-medium cursor-pointer"
                    style={{
                      backgroundColor: theme.surfaceElevated,
                      color: theme.textSecondary,
                      border: `1px solid ${theme.border}`,
                    }}
                  >
                    <X className="w-3.5 h-3.5" />
                    Decline
                  </button>
                </div>
              </div>
            )}

            {/* Disconnected Banner (Online mode) */}
            {config.mode === "online" &&
              onlineStatus === "disconnected" &&
              !gameOver && (
                <div
                  className="shrink-0 flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold"
                  style={{
                    backgroundColor: theme.dangerSoft,
                    border: `1px solid ${theme.danger}`,
                    color: theme.textPrimary,
                  }}
                >
                  <span className="flex items-center gap-1.5">
                    <WifiOff
                      className="w-4 h-4 shrink-0"
                      style={{ color: theme.danger }}
                    />
                    Friend disconnected
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      teardownOnlineSession();
                      setShowFriendModal(true);
                    }}
                    className="px-2.5 py-1 rounded-lg font-bold cursor-pointer"
                    style={{
                      backgroundColor: theme.accent,
                      color: theme.accentText,
                    }}
                  >
                    New Link
                  </button>
                </div>
              )}

            <SidePanel
              theme={theme}
              themeId={themeId}
              pieceSetId={pieceSetId}
              moves={moves}
              viewPly={viewPly}
              canUndo={canUndo}
              canHint={canHint}
              canPause={canPause}
              isPaused={isPaused}
              isHintActive={Boolean(hintMove && !isReviewing)}
              isGameOver={Boolean(gameOver)}
              isThinking={isAIThinking || isHintLoading}
              isPvP={config.mode === "pvp"}
              isTimed={timeControl.initialMs > 0}
              autoFlip={autoFlip}
              onSelectTheme={setThemeId}
              onSelectPieceSet={setPieceSetId}
              onNewGame={() => setShowNewGameModal(true)}
              onUndo={handleUndo}
              onFlip={handleFlip}
              onHint={handleHint}
              onTogglePause={handleTogglePause}
              onResign={handleResign}
              onDraw={handleDraw}
              onToggleAutoFlip={toggleAutoFlip}
              onGoToPly={handleGoToPly}
              onCopyFen={handleCopyFen}
              onCopyPgn={handleCopyPgn}
            />
          </div>
        </div>
      </main>

      {/* Modals */}
      {pendingPromotion && (
        <PromotionModal
          color={pendingPromotion.color}
          pieceSet={pieceSetId}
          theme={theme}
          onSelect={handlePromotionSelect}
          onCancel={() => setPendingPromotion(null)}
        />
      )}

      {showNewGameModal && (
        <NewGameModal
          theme={theme}
          pieceSet={pieceSetId}
          initialMode={config.mode}
          initialSide={config.sideChoice}
          initialDifficulty={config.difficulty}
          initialTimeControl={config.timeControlId}
          initialAutoFlip={autoFlip}
          initialUndoResetsTime={undoResetsTime}
          onStart={startNewGame}
          onOpenFriendInvite={() => {
            setShowNewGameModal(false);
            setShowFriendModal(true);
          }}
          onClose={() => setShowNewGameModal(false)}
        />
      )}

      {showFriendModal && (
        <FriendInviteModal
          theme={theme}
          pieceSet={pieceSetId}
          status={onlineStatus}
          roomCode={onlineRoomCode}
          errorMessage={onlineError}
          initialSide={config.sideChoice}
          initialTimeControl={config.timeControlId}
          initialAllowUndo={onlineAllowUndo}
          initialUndoResetsTime={undoResetsTime}
          onCreateRoom={handleCreateFriendRoom}
          onJoinRoom={handleJoinFriendRoom}
          onCancelRoom={teardownOnlineSession}
          onClose={() => setShowFriendModal(false)}
        />
      )}

      {gameOver && showGameOverModal && (
        <GameOverModal
          result={gameOver}
          totalPlies={moves.length}
          theme={theme}
          rematchState={
            config.mode === "online"
              ? onlineStatus === "connected"
                ? rematchState
                : "disabled"
              : "idle"
          }
          onRematch={handleRematch}
          onNewSetup={() => {
            setShowGameOverModal(false);
            setShowNewGameModal(true);
          }}
          onDismiss={() => setShowGameOverModal(false)}
        />
      )}

      {/* Subtle Toast Confirmation */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-15 left-1/2 -translate-x-1/2 z-50 px-4 py-1.5 rounded-full text-xs font-semibold shadow-xl transition-all pointer-events-none"
          style={{
            backgroundColor: theme.accent,
            color: theme.accentText,
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}
