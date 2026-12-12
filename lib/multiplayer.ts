import type { Color, PieceSymbol, Square } from "chess.js";
import type Peer from "peerjs";
import type { MoveRecord, TimeControlId } from "./types";

const PEER_PREFIX = "aegis-chess-";
const ROOM_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // Excludes O, 0, I, 1

export type OnlineMessage =
  | { type: "hello" }
  | {
      type: "sync_start";
      hostColor: Color;
      timeControlId: TimeControlId;
      allowUndo: boolean;
      undoResetsTime: boolean;
      fen: string;
      moves: MoveRecord[];
      clocks: { w: number; b: number };
    }
  | {
      type: "move";
      from: Square;
      to: Square;
      promotion?: Exclude<PieceSymbol, "p" | "k">;
      clocks: { w: number; b: number };
    }
  | {
      type: "undo";
      plies: number;
      clocks?: { w: number; b: number };
    }
  | { type: "resign"; color: Color }
  | { type: "draw_offer"; from: Color }
  | { type: "draw_response"; accepted: boolean }
  | { type: "rematch_request" }
  | {
      type: "rematch_start";
      hostColor: Color;
      timeControlId: TimeControlId;
      allowUndo: boolean;
      undoResetsTime: boolean;
    }
  | {
      type: "pause_toggle";
      paused: boolean;
      clocks: { w: number; b: number };
    };

export function generateRoomCode(): string {
  const bytes = new Uint8Array(6);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 6; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += ROOM_ALPHABET[bytes[i] % ROOM_ALPHABET.length];
  }
  return code;
}

/**
 * Extracts a clean 6-char room code from either a full invite URL or raw code string.
 */
export function normalizeRoomCode(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  try {
    if (trimmed.includes("join=")) {
      const url = new URL(trimmed, "https://placeholder.local");
      const param = url.searchParams.get("join");
      if (param) {
        const cleaned = param.toUpperCase().replace(/[^A-Z0-9]/g, "");
        return cleaned.length >= 4 && cleaned.length <= 12 ? cleaned : null;
      }
    }
  } catch {
    // Fall back to raw code parsing
  }

  const cleaned = trimmed.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return cleaned.length >= 4 && cleaned.length <= 12 ? cleaned : null;
}

export function buildInviteUrl(roomCode: string): string {
  if (typeof window === "undefined") return "";
  const url = new URL(window.location.href);
  url.search = "";
  url.hash = "";
  url.searchParams.set("join", roomCode);
  return url.toString();
}

export function isOnlineMessage(data: unknown): data is OnlineMessage {
  if (!data || typeof data !== "object") return false;
  const candidate = data as { type?: unknown };
  return (
    candidate.type === "hello" ||
    candidate.type === "sync_start" ||
    candidate.type === "move" ||
    candidate.type === "undo" ||
    candidate.type === "resign" ||
    candidate.type === "draw_offer" ||
    candidate.type === "draw_response" ||
    candidate.type === "rematch_request" ||
    candidate.type === "rematch_start" ||
    candidate.type === "pause_toggle"
  );
}

const ICE_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun.cloudflare.com:3478" },
  ],
};

type PeerDataConnection = ReturnType<Peer["connect"]>;

export interface P2PSessionCallbacks {
  onWaiting?: (roomCode: string) => void;
  onConnected: () => void;
  onMessage: (msg: OnlineMessage) => void;
  onDisconnected: (reason?: string) => void;
  onError: (message: string) => void;
}

/**
 * Self-contained WebRTC PeerJS session manager (dynamic client-only import).
 */
export class P2PChessSession {
  private peer: Peer | null = null;
  private conn: PeerDataConnection | null = null;
  private destroyed = false;
  private connectTimeout: number | null = null;
  private callbacks: P2PSessionCallbacks;

  constructor(callbacks: P2PSessionCallbacks) {
    this.callbacks = callbacks;
  }

  private clearConnectTimeout(): void {
    if (this.connectTimeout !== null) {
      window.clearTimeout(this.connectTimeout);
      this.connectTimeout = null;
    }
  }

  private attachConnection(conn: PeerDataConnection): void {
    this.conn = conn;

    const handleOpen = () => {
      if (this.destroyed) return;
      this.clearConnectTimeout();
      this.callbacks.onConnected();
    };

    if (conn.open) {
      handleOpen();
    } else {
      conn.on("open", handleOpen);
    }

    conn.on("data", (raw: unknown) => {
      if (this.destroyed) return;
      if (isOnlineMessage(raw)) {
        this.callbacks.onMessage(raw);
      }
    });

    conn.on("close", () => {
      if (this.destroyed) return;
      this.conn = null;
      this.callbacks.onDisconnected("Your friend left the match.");
    });

    conn.on("error", () => {
      if (this.destroyed) return;
      this.callbacks.onDisconnected("Connection to your friend was lost.");
    });
  }

  public async hostRoom(roomCode: string): Promise<void> {
    if (this.destroyed) return;
    const { default: PeerCtor } = await import("peerjs");
    if (this.destroyed) return;

    const peerId = `${PEER_PREFIX}${roomCode.toLowerCase()}`;
    const peer = new PeerCtor(peerId, {
      config: ICE_CONFIG,
      debug: 0,
    });
    this.peer = peer;

    this.connectTimeout = window.setTimeout(() => {
      if (!this.destroyed && !peer.open) {
        this.callbacks.onError(
          "Could not reach the signaling server. Check your internet connection and try again."
        );
        this.destroy();
      }
    }, 12_000);

    peer.on("open", () => {
      if (this.destroyed) return;
      this.clearConnectTimeout();
      this.callbacks.onWaiting?.(roomCode);
    });

    peer.on("connection", (incoming: PeerDataConnection) => {
      if (this.destroyed) {
        incoming.close();
        return;
      }
      // Lock room to a single opponent
      if (this.conn && this.conn.open) {
        incoming.close();
        return;
      }
      this.attachConnection(incoming);
    });

    peer.on("error", (err: { type?: string; message?: string }) => {
      if (this.destroyed) return;
      this.clearConnectTimeout();
      if (err?.type === "unavailable-id") {
        this.callbacks.onError(
          "That room code is already in use. Creating a fresh one should fix it."
        );
      } else {
        this.callbacks.onError(
          err?.message || "Connection error while hosting room."
        );
      }
    });
  }

  public async joinRoom(roomCode: string): Promise<void> {
    if (this.destroyed) return;
    const { default: PeerCtor } = await import("peerjs");
    if (this.destroyed) return;

    const peer = new PeerCtor({
      config: ICE_CONFIG,
      debug: 0,
    });
    this.peer = peer;

    const hostPeerId = `${PEER_PREFIX}${roomCode.toLowerCase()}`;

    this.connectTimeout = window.setTimeout(() => {
      if (!this.destroyed && (!this.conn || !this.conn.open)) {
        this.callbacks.onError(
          `Could not connect to room ${roomCode}. Make sure your friend still has the invite open.`
        );
        this.destroy();
      }
    }, 14_000);

    peer.on("open", () => {
      if (this.destroyed) return;
      const conn = peer.connect(hostPeerId, { reliable: true });
      this.attachConnection(conn);
    });

    peer.on("error", (err: { type?: string; message?: string }) => {
      if (this.destroyed) return;
      this.clearConnectTimeout();
      if (err?.type === "peer-unavailable") {
        this.callbacks.onError(
          `Room ${roomCode} wasn't found. Ask your friend to send a fresh invite link.`
        );
      } else {
        this.callbacks.onError(
          err?.message || "Could not connect to your friend's match."
        );
      }
    });
  }

  public send(msg: OnlineMessage): boolean {
    if (this.destroyed || !this.conn || !this.conn.open) return false;
    try {
      this.conn.send(msg);
      return true;
    } catch {
      return false;
    }
  }

  public isConnected(): boolean {
    return !this.destroyed && Boolean(this.conn?.open);
  }

  public destroy(): void {
    this.destroyed = true;
    this.clearConnectTimeout();
    try {
      this.conn?.close();
    } catch {
      // Ignore cleanup errors
    }
    try {
      this.peer?.destroy();
    } catch {
      // Ignore cleanup errors
    }
    this.conn = null;
    this.peer = null;
  }
}
