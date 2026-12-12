"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  Clock,
  Copy,
  History,
  Link2,
  Loader2,
  LogIn,
  Share2,
  Shuffle,
  Undo2,
  Wifi,
  X,
} from "lucide-react";
import { buildInviteUrl, normalizeRoomCode } from "@/lib/multiplayer";
import type { AppTheme } from "@/lib/themes";
import {
  TIME_CONTROLS,
  type OnlineStatus,
  type PieceSetId,
  type SideChoice,
  type TimeControlId,
} from "@/lib/types";
import { PieceIcon } from "./PieceIcons";

interface FriendInviteModalProps {
  theme: AppTheme;
  pieceSet: PieceSetId;
  status: OnlineStatus;
  roomCode: string | null;
  errorMessage: string | null;
  initialSide: SideChoice;
  initialTimeControl: TimeControlId;
  initialAllowUndo: boolean;
  initialUndoResetsTime: boolean;
  onCreateRoom: (options: {
    sideChoice: SideChoice;
    timeControlId: TimeControlId;
    allowUndo: boolean;
    undoResetsTime: boolean;
  }) => void;
  onJoinRoom: (roomCode: string) => void;
  onCancelRoom: () => void;
  onClose: () => void;
}

export function FriendInviteModal({
  theme,
  pieceSet,
  status,
  roomCode,
  errorMessage,
  initialSide,
  initialTimeControl,
  initialAllowUndo,
  initialUndoResetsTime,
  onCreateRoom,
  onJoinRoom,
  onCancelRoom,
  onClose,
}: FriendInviteModalProps) {
  const [tab, setTab] = useState<"create" | "join">("create");
  const [sideChoice, setSideChoice] = useState<SideChoice>(initialSide);
  const [timeControlId, setTimeControlId] =
    useState<TimeControlId>(initialTimeControl);
  const [allowUndo, setAllowUndo] = useState<boolean>(initialAllowUndo);
  const [undoResetsTime, setUndoResetsTime] = useState<boolean>(
    initialUndoResetsTime
  );
  const [joinInput, setJoinInput] = useState("");
  const [joinError, setJoinError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const inviteUrl = roomCode ? buildInviteUrl(roomCode) : "";
  const isBusy =
    status === "creating" || status === "waiting" || status === "joining";

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const handleCopyLink = () => {
    if (!inviteUrl) return;
    void navigator.clipboard?.writeText(inviteUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleNativeShare = async () => {
    if (!inviteUrl || typeof navigator === "undefined" || !navigator.share) {
      handleCopyLink();
      return;
    }
    try {
      await navigator.share({
        title: "Play Aegis Chess with me",
        text: "Click this link to join my live chess match!",
        url: inviteUrl,
      });
    } catch {
      // User dismissed share sheet
    }
  };

  const handleSubmitJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = normalizeRoomCode(joinInput);
    if (!parsed) {
      setJoinError("Enter a valid invite link or 6-character room code.");
      return;
    }
    setJoinError(null);
    onJoinRoom(parsed);
  };

  const canShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Play with a Friend"
    >
      <div
        className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl p-5 shadow-2xl space-y-4"
        style={{
          backgroundColor: theme.surfaceBg,
          border: `1.5px solid ${theme.borderStrong}`,
          color: theme.textPrimary,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{
                backgroundColor: theme.accentSoft,
                color: theme.accent,
                border: `1px solid ${theme.borderStrong}`,
              }}
            >
              <Link2 className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight">
                Play a Friend
              </h2>
              <p className="text-[11px]" style={{ color: theme.textMuted }}>
                Real-time peer-to-peer match via shareable link
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg cursor-pointer"
            style={{
              backgroundColor: theme.surfaceElevated,
              color: theme.textSecondary,
            }}
            aria-label="Close friend invite modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Active Hosting / Connected / Joining States */}
        {status === "connected" && roomCode ? (
          <div className="space-y-3">
            <div
              className="p-4 rounded-xl flex items-center justify-between"
              style={{
                backgroundColor: theme.surfaceElevated,
                border: `1px solid ${theme.borderStrong}`,
              }}
            >
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                <div>
                  <div className="text-xs font-bold">
                    Connected to Friend
                  </div>
                  <div
                    className="text-[11px] font-mono"
                    style={{ color: theme.textMuted }}
                  >
                    Room {roomCode}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                style={{
                  backgroundColor: theme.accent,
                  color: theme.accentText,
                }}
              >
                Resume
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                onCancelRoom();
                onClose();
              }}
              className="w-full py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: theme.dangerSoft,
                color: theme.danger,
                border: `1px solid ${theme.border}`,
              }}
            >
              Leave Online Match
            </button>
          </div>
        ) : status === "creating" || status === "joining" ? (
          <div
            className="py-8 px-4 rounded-xl flex flex-col items-center text-center gap-3"
            style={{
              backgroundColor: theme.surfaceElevated,
              border: `1px solid ${theme.border}`,
            }}
          >
            <Loader2
              className="w-8 h-8 animate-spin"
              style={{ color: theme.accent }}
            />
            <div>
              <div className="text-sm font-bold">
                {status === "creating"
                  ? "Creating invite link…"
                  : `Joining room ${roomCode ?? ""}…`}
              </div>
              <p className="text-xs mt-1" style={{ color: theme.textMuted }}>
                Establishing direct peer-to-peer connection
              </p>
            </div>
            <button
              type="button"
              onClick={onCancelRoom}
              className="mt-1 px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: theme.surfaceBg,
                color: theme.textSecondary,
                border: `1px solid ${theme.border}`,
              }}
            >
              Cancel
            </button>
          </div>
        ) : status === "waiting" && roomCode ? (
          <div className="space-y-3.5">
            <div
              className="p-3.5 rounded-xl space-y-3"
              style={{
                backgroundColor: theme.surfaceElevated,
                border: `1px solid ${theme.borderStrong}`,
              }}
            >
              <div className="flex items-center justify-between">
                <span
                  className="inline-flex items-center gap-1.5 text-xs font-semibold"
                  style={{ color: theme.accent }}
                >
                  <span
                    className="w-2 h-2 rounded-full animate-ping"
                    style={{ backgroundColor: theme.accent }}
                  />
                  Waiting for friend to join…
                </span>
                <span
                  className="font-mono text-xs font-bold px-2 py-0.5 rounded-md tracking-wider"
                  style={{
                    backgroundColor: theme.surfaceBg,
                    color: theme.textPrimary,
                    border: `1px solid ${theme.border}`,
                  }}
                >
                  {roomCode}
                </span>
              </div>

              {/* Shareable URL box */}
              <div
                className="px-3 py-2 rounded-lg font-mono text-[11px] break-all select-all"
                style={{
                  backgroundColor: theme.surfaceBg,
                  color: theme.textSecondary,
                  border: `1px solid ${theme.border}`,
                }}
              >
                {inviteUrl}
              </div>

              {/* Copy & Share buttons */}
              <div className={`grid gap-2 ${canShare ? "grid-cols-2" : "grid-cols-1"}`}>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold transition-all hover:brightness-110 cursor-pointer"
                  style={{
                    backgroundColor: theme.accent,
                    color: theme.accentText,
                  }}
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4" />
                      Link Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      Copy Invite Link
                    </>
                  )}
                </button>

                {canShare && (
                  <button
                    type="button"
                    onClick={() => void handleNativeShare()}
                    className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer"
                    style={{
                      backgroundColor: theme.surfaceBg,
                      color: theme.textPrimary,
                      border: `1px solid ${theme.borderStrong}`,
                    }}
                  >
                    <Share2 className="w-4 h-4" style={{ color: theme.accent }} />
                    Share
                  </button>
                )}
              </div>
            </div>

            <p
              className="text-[11px] text-center leading-relaxed"
              style={{ color: theme.textMuted }}
            >
              Send this link to your friend and keep this tab open. The game
              starts automatically the moment they open it.
            </p>

            <button
              type="button"
              onClick={onCancelRoom}
              className="w-full py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
              style={{
                backgroundColor: theme.dangerSoft,
                color: theme.danger,
                border: `1px solid ${theme.border}`,
              }}
            >
              Cancel Invite
            </button>
          </div>
        ) : status === "error" ? (
          <div className="space-y-3">
            <div
              className="p-4 rounded-xl flex items-start gap-2.5"
              style={{
                backgroundColor: theme.dangerSoft,
                border: `1px solid ${theme.danger}`,
                color: theme.textPrimary,
              }}
            >
              <AlertCircle
                className="w-5 h-5 flex-shrink-0 mt-0.5"
                style={{ color: theme.danger }}
              />
              <div className="text-xs leading-relaxed">
                <div className="font-bold mb-0.5">Connection Failed</div>
                <p style={{ color: theme.textSecondary }}>
                  {errorMessage ??
                    "Could not connect to the match. Please try again."}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onCancelRoom}
                className="py-2.5 rounded-xl text-xs font-bold cursor-pointer"
                style={{
                  backgroundColor: theme.accent,
                  color: theme.accentText,
                }}
              >
                Try Again
              </button>
              <button
                type="button"
                onClick={() => {
                  onCancelRoom();
                  onClose();
                }}
                className="py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: theme.surfaceElevated,
                  color: theme.textPrimary,
                  border: `1px solid ${theme.border}`,
                }}
              >
                Back to Board
              </button>
            </div>
          </div>
        ) : (
          /* Setup Tabs: Create Link | Join with Code */
          <>
            <div
              className="grid grid-cols-2 p-1 rounded-xl gap-1"
              style={{
                backgroundColor: theme.surfaceElevated,
                border: `1px solid ${theme.border}`,
              }}
            >
              <button
                type="button"
                onClick={() => setTab("create")}
                className="flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer"
                style={{
                  backgroundColor:
                    tab === "create" ? theme.accent : "transparent",
                  color:
                    tab === "create" ? theme.accentText : theme.textSecondary,
                }}
              >
                <Wifi className="w-3.5 h-3.5" />
                Create Link
              </button>
              <button
                type="button"
                onClick={() => setTab("join")}
                className="flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer"
                style={{
                  backgroundColor:
                    tab === "join" ? theme.accent : "transparent",
                  color:
                    tab === "join" ? theme.accentText : theme.textSecondary,
                }}
              >
                <LogIn className="w-3.5 h-3.5" />
                Join with Code
              </button>
            </div>

            {tab === "create" ? (
              <div className="space-y-4">
                {/* Side Picker */}
                <div>
                  <label
                    className="block text-[11px] font-semibold uppercase tracking-wider mb-1.5"
                    style={{ color: theme.textSecondary }}
                  >
                    You Play As
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: "w", label: "White" },
                        { id: "random", label: "Random" },
                        { id: "b", label: "Black" },
                      ] as const
                    ).map((opt) => {
                      const active = sideChoice === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setSideChoice(opt.id)}
                          className="flex flex-col items-center gap-1 py-2 px-2 rounded-xl transition-all cursor-pointer"
                          style={{
                            backgroundColor: active
                              ? theme.accentSoft
                              : theme.surfaceElevated,
                            border: `1.5px solid ${active ? theme.accent : theme.border}`,
                          }}
                        >
                          <span className="w-7 h-7 flex items-center justify-center">
                            {opt.id === "random" ? (
                              <Shuffle
                                className="w-5 h-5"
                                style={{
                                  color: active
                                    ? theme.accent
                                    : theme.textSecondary,
                                }}
                              />
                            ) : (
                              <PieceIcon
                                type="k"
                                color={opt.id}
                                pieceSet={pieceSet}
                                className="w-full h-full"
                              />
                            )}
                          </span>
                          <span
                            className="text-xs font-semibold"
                            style={{
                              color: active ? theme.accent : theme.textPrimary,
                            }}
                          >
                            {opt.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Time Control */}
                <div>
                  <label
                    className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider mb-1.5"
                    style={{ color: theme.textSecondary }}
                  >
                    <Clock
                      className="w-3.5 h-3.5"
                      style={{ color: theme.accent }}
                    />
                    Time Control
                  </label>
                  <div className="grid grid-cols-5 gap-1.5">
                    {TIME_CONTROLS.map((tc) => {
                      const active = timeControlId === tc.id;
                      return (
                        <button
                          key={tc.id}
                          type="button"
                          onClick={() => setTimeControlId(tc.id)}
                          className="flex flex-col items-center py-2 px-1 rounded-xl transition-all cursor-pointer"
                          style={{
                            backgroundColor: active
                              ? theme.accentSoft
                              : theme.surfaceElevated,
                            border: `1.5px solid ${active ? theme.accent : theme.border}`,
                          }}
                        >
                          <span
                            className="text-xs font-bold font-mono"
                            style={{
                              color: active ? theme.accent : theme.textPrimary,
                            }}
                          >
                            {tc.shortLabel}
                          </span>
                          <span
                            className="text-[9px] font-medium mt-0.5"
                            style={{ color: theme.textMuted }}
                          >
                            {tc.category}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Match Rules: Allow Undo (+ optional Undo restores clock) */}
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setAllowUndo((v) => !v)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl transition-all cursor-pointer"
                    style={{
                      backgroundColor: allowUndo
                        ? theme.accentSoft
                        : theme.surfaceElevated,
                      border: `1.5px solid ${allowUndo ? theme.accent : theme.border}`,
                    }}
                  >
                    <div className="flex items-center gap-2 text-left">
                      <Undo2
                        className="w-4 h-4 shrink-0"
                        style={{
                          color: allowUndo ? theme.accent : theme.textSecondary,
                        }}
                      />
                      <div>
                        <div className="text-xs font-bold">Allow Undo</div>
                        <div
                          className="text-[10px]"
                          style={{ color: theme.textMuted }}
                        >
                          Let both players take back moves in this match
                        </div>
                      </div>
                    </div>
                    <span
                      className="text-[11px] font-bold px-2 py-0.5 rounded-md"
                      style={{
                        backgroundColor: allowUndo
                          ? theme.accent
                          : theme.surfaceBg,
                        color: allowUndo ? theme.accentText : theme.textMuted,
                      }}
                    >
                      {allowUndo ? "ON" : "OFF"}
                    </span>
                  </button>

                  {allowUndo && timeControlId !== "untimed" && (
                    <button
                      type="button"
                      onClick={() => setUndoResetsTime((v) => !v)}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-xl transition-all cursor-pointer"
                      style={{
                        backgroundColor: undoResetsTime
                          ? theme.accentSoft
                          : theme.surfaceElevated,
                        border: `1.5px solid ${undoResetsTime ? theme.accent : theme.border}`,
                      }}
                    >
                      <div className="flex items-center gap-2 text-left">
                        <History
                          className="w-4 h-4 shrink-0"
                          style={{
                            color: undoResetsTime
                              ? theme.accent
                              : theme.textSecondary,
                          }}
                        />
                        <div>
                          <div className="text-xs font-bold">
                            Undo restores clock
                          </div>
                          <div
                            className="text-[10px]"
                            style={{ color: theme.textMuted }}
                          >
                            Rewind remaining time for both players on undo
                          </div>
                        </div>
                      </div>
                      <span
                        className="text-[11px] font-bold px-2 py-0.5 rounded-md"
                        style={{
                          backgroundColor: undoResetsTime
                            ? theme.accent
                            : theme.surfaceBg,
                          color: undoResetsTime
                            ? theme.accentText
                            : theme.textMuted,
                        }}
                      >
                        {undoResetsTime ? "ON" : "OFF"}
                      </span>
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() =>
                    onCreateRoom({
                      sideChoice,
                      timeControlId,
                      allowUndo,
                      undoResetsTime,
                    })
                  }
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold shadow-lg transition-all hover:brightness-110 active:scale-[0.99] cursor-pointer disabled:opacity-50"
                  style={{
                    backgroundColor: theme.accent,
                    color: theme.accentText,
                  }}
                >
                  <Link2 className="w-4 h-4" />
                  Create Invite Link
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitJoin} className="space-y-3">
                <div>
                  <label
                    htmlFor="join-room-input"
                    className="block text-[11px] font-semibold uppercase tracking-wider mb-1.5"
                    style={{ color: theme.textSecondary }}
                  >
                    Paste Invite Link or Room Code
                  </label>
                  <input
                    id="join-room-input"
                    type="text"
                    value={joinInput}
                    onChange={(e) => {
                      setJoinInput(e.target.value);
                      if (joinError) setJoinError(null);
                    }}
                    placeholder="e.g. 7K2P9M or https://…/?join=7K2P9M"
                    autoComplete="off"
                    className="w-full px-3 py-2.5 rounded-xl text-xs font-mono focus:outline-none"
                    style={{
                      backgroundColor: theme.surfaceElevated,
                      color: theme.textPrimary,
                      border: `1.5px solid ${joinError ? theme.danger : theme.borderStrong}`,
                    }}
                  />
                  {joinError && (
                    <p
                      className="text-[11px] mt-1.5 font-medium"
                      style={{ color: theme.danger }}
                    >
                      {joinError}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold shadow-lg transition-all hover:brightness-110 cursor-pointer"
                  style={{
                    backgroundColor: theme.accent,
                    color: theme.accentText,
                  }}
                >
                  <LogIn className="w-4 h-4" />
                  Join Friend&apos;s Match
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}
