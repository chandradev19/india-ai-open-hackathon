"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { WS_BASE } from "./api";
import type { BallEvent, ChatMessageItem, LeaderboardEntry } from "./types";

export type SocketStatus = "connecting" | "live" | "reconnecting" | "offline";

interface UseMatchSocketOptions {
  matchId: string;
  enabled?: boolean;
  initialSince?: number;
  onBall: (ball: BallEvent) => void;
  onCommentaryUpdate?: (seq: number, commentary: string) => void;
  onChatMessage?: (msg: ChatMessageItem) => void;
  onLeaderboardUpdate?: (entries: LeaderboardEntry[]) => void;
  onInningsSummary?: (innings: number, highlights: string[]) => void;
  onMatchReset?: () => void;
  onMatchStatus?: (data: { isSimulating: boolean; status: string; lastSeq: number }) => void;
}

export function useMatchSocket({
  matchId,
  enabled = true,
  initialSince = 0,
  onBall,
  onCommentaryUpdate,
  onChatMessage,
  onLeaderboardUpdate,
  onInningsSummary,
  onMatchReset,
  onMatchStatus,
}: UseMatchSocketOptions) {
  const [status, setStatus] = useState<SocketStatus>("connecting");
  const lastSeqRef = useRef(initialSince);
  const callbacksRef = useRef({
    onBall,
    onCommentaryUpdate,
    onChatMessage,
    onLeaderboardUpdate,
    onInningsSummary,
    onMatchReset,
    onMatchStatus,
  });

  useEffect(() => {
    callbacksRef.current = {
      onBall,
      onCommentaryUpdate,
      onChatMessage,
      onLeaderboardUpdate,
      onInningsSummary,
      onMatchReset,
      onMatchStatus,
    };
  }, [onBall, onCommentaryUpdate, onChatMessage, onLeaderboardUpdate, onInningsSummary, onMatchReset, onMatchStatus]);

  useEffect(() => {
    if (!enabled) return;

    let ws: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let pingTimer: ReturnType<typeof setInterval> | null = null;
    let disposed = false;
    let attempt = 0;

    const connect = () => {
      if (disposed) return;
      setStatus(attempt === 0 ? "connecting" : "reconnecting");

      const url = `${WS_BASE}/ws?matchId=${encodeURIComponent(matchId)}&since=${lastSeqRef.current}`;
      ws = new WebSocket(url);

      ws.onopen = () => {
        attempt = 0;
        setStatus("live");
        pingTimer = setInterval(() => {
          if (ws && ws.readyState === WebSocket.OPEN) {
            ws.send("ping");
          }
        }, 20000);
      };

      ws.onmessage = (evt) => {
        try {
          const data = JSON.parse(evt.data);
          if (data.type === "ball") {
            const seq = Number(data.seq || 0);
            if (seq > lastSeqRef.current) {
              lastSeqRef.current = seq;
              callbacksRef.current.onBall(data as BallEvent);
            }
          } else if (data.type === "replay_complete") {
            const replaySeq = Number(data.lastSeq || 0);
            if (replaySeq > lastSeqRef.current) {
              lastSeqRef.current = replaySeq;
            }
            setStatus("live");
          } else if (data.type === "commentary_update") {
            callbacksRef.current.onCommentaryUpdate?.(data.seq, data.commentary);
          } else if (data.type === "chat") {
            callbacksRef.current.onChatMessage?.({
              id: data.id,
              matchId: data.matchId,
              userId: data.userId,
              username: data.username,
              message: data.message,
              createdAt: data.createdAt,
            });
          } else if (data.type === "leaderboard_update") {
            callbacksRef.current.onLeaderboardUpdate?.(data.entries || []);
          } else if (data.type === "innings_summary") {
            callbacksRef.current.onInningsSummary?.(Number(data.innings || 1), data.highlights || []);
          } else if (data.type === "match_reset") {
            callbacksRef.current.onMatchReset?.();
          } else if (data.type === "match_status") {
            callbacksRef.current.onMatchStatus?.({
              isSimulating: Boolean(data.isSimulating),
              status: data.status,
              lastSeq: Number(data.lastSeq || 0),
            });
          }
        } catch {
          // ignore malformed messages
        }
      };

      ws.onclose = () => {
        if (pingTimer) clearInterval(pingTimer);
        if (disposed) return;
        attempt += 1;
        setStatus("reconnecting");
        const delay = Math.min(1000 * Math.pow(1.6, attempt), 8000);
        reconnectTimer = setTimeout(connect, delay);
      };

      ws.onerror = () => {
        ws?.close();
      };
    };

    connect();

    return () => {
      disposed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (pingTimer) clearInterval(pingTimer);
      if (ws) ws.close();
    };
  }, [enabled, matchId]);

  const setLastSeq = useCallback((seq: number) => {
    if (seq > lastSeqRef.current) {
      lastSeqRef.current = seq;
    }
  }, []);

  return { status, setLastSeq };
}
