"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useMatchSocket } from "@/lib/useMatchSocket";
import type {
  BallEvent,
  ChatMessageItem,
  LeaderboardEntry,
  MatchData,
  PredictionRecord,
} from "@/lib/types";
import { LiveScoreboard } from "@/components/LiveScoreboard";
import { CommentaryFeed } from "@/components/CommentaryFeed";
import { PredictionPanel } from "@/components/PredictionPanel";
import { LeaderboardTable } from "@/components/LeaderboardTable";
import { FanChatPanel } from "@/components/FanChatPanel";
import { AskMatchPanel } from "@/components/AskMatchPanel";

export default function MatchCentrePage() {
  const params = useParams();
  const matchId = (params?.id as string) || "demo";
  const { token } = useAuth();

  const [match, setMatch] = useState<MatchData | null>(null);
  const [balls, setBalls] = useState<BallEvent[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessageItem[]>([]);
  const [myPredictions, setMyPredictions] = useState<PredictionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeSideTab, setActiveSideTab] = useState<"chat" | "ask">("chat");

  const refreshMatch = useCallback(async () => {
    try {
      const m = await api.getMatch(matchId);
      setMatch(m);
    } catch {
      // ignore transient error
    }
  }, [matchId]);

  const refreshMyPredictions = useCallback(async () => {
    if (!token) {
      setMyPredictions([]);
      return;
    }
    try {
      const preds = await api.getMyPredictions(matchId, token);
      setMyPredictions(preds);
    } catch {
      // ignore
    }
  }, [matchId, token]);

  const handleBall = useCallback(
    (ball: BallEvent) => {
      setBalls((prev) => {
        if (prev.some((b) => b.seq === ball.seq)) return prev;
        const next = [...prev, ball];
        return next.length > 150 ? next.slice(-150) : next;
      });
      refreshMatch();
      if (ball.overCompleted) {
        refreshMyPredictions();
      }
    },
    [refreshMatch, refreshMyPredictions]
  );

  const handleCommentaryUpdate = useCallback((seq: number, commentary: string) => {
    setBalls((prev) => prev.map((b) => (b.seq === seq ? { ...b, commentary } : b)));
  }, []);

  const handleChatMessage = useCallback((msg: ChatMessageItem) => {
    setChatMessages((prev) => {
      if (prev.some((m) => m.id === msg.id)) return prev;
      return [...prev, msg];
    });
  }, []);

  const handleLeaderboardUpdate = useCallback((entries: LeaderboardEntry[]) => {
    setLeaderboard(entries);
    refreshMyPredictions();
  }, [refreshMyPredictions]);

  const { status: socketStatus, setLastSeq } = useMatchSocket({
    matchId,
    enabled: !loading && !!match,
    onBall: handleBall,
    onCommentaryUpdate: handleCommentaryUpdate,
    onChatMessage: handleChatMessage,
    onLeaderboardUpdate: handleLeaderboardUpdate,
    onMatchReset: () => {
      setBalls([]);
      refreshMatch();
      refreshMyPredictions();
    },
    onMatchStatus: () => {
      refreshMatch();
    },
  });

  useEffect(() => {
    let active = true;
    const loadInitial = async () => {
      setLoading(true);
      setError("");
      try {
        const m = await api.getMatch(matchId);
        const [bRes, lbRes, chatRes] = await Promise.all([
          api.getBalls(matchId, m.current_start_seq),
          api.getLeaderboard(matchId),
          api.getChat(matchId),
        ]);
        if (!active) return;
        setMatch(m);
        const recent = bRes.balls.slice(-150);
        setBalls(recent);
        setLastSeq(bRes.lastSeq);
        setLeaderboard(lbRes.entries);
        setChatMessages(chatRes.messages);
      } catch {
        if (!active) return;
        setError("Could not connect to the Krikbuzz Live backend. Ensure FastAPI is running.");
      } finally {
        if (active) setLoading(false);
      }
    };
    loadInitial();
    return () => {
      active = false;
    };
  }, [matchId, setLastSeq]);

  useEffect(() => {
    refreshMyPredictions();
  }, [refreshMyPredictions]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 space-y-6 animate-pulse">
        <div className="h-52 rounded-2xl bg-surface border border-white/10" />
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 h-96 rounded-2xl bg-surface border border-white/10" />
          <div className="lg:col-span-5 h-96 rounded-2xl bg-surface border border-white/10" />
        </div>
      </div>
    );
  }

  if (error || !match) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="rounded-2xl border border-red-500/40 bg-surface p-8">
          <h1 className="text-xl font-bold text-white">Match Unavailable</h1>
          <p className="mt-2 text-sm text-zinc-400">{error || "Match not found."}</p>
        </div>
      </div>
    );
  }

  const lastSix = balls.slice(-6);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 space-y-6">
      {/* Live Scoreboard */}
      <LiveScoreboard match={match} socketStatus={socketStatus} lastSix={lastSix} />

      {/* Main Workspace Grid */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left column: Commentary + Scorecard Tables */}
        <div className="lg:col-span-7 space-y-6">
          <CommentaryFeed balls={balls} />

          {/* Batting & Bowling Mini Scorecard */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-surface overflow-hidden">
              <div className="border-b border-white/10 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-300">
                Top Batters
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-card/60 text-zinc-400">
                    <tr>
                      <th className="px-3 py-2 text-left">Batter</th>
                      <th className="px-3 py-2 text-right">R(B)</th>
                      <th className="px-3 py-2 text-right">SR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {match.batting_stats.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="px-3 py-4 text-center text-zinc-500">
                          No batting data yet
                        </td>
                      </tr>
                    ) : (
                      match.batting_stats.slice(0, 5).map((b) => (
                        <tr key={b.name}>
                          <td className="px-3 py-2 font-medium text-zinc-100">{b.name}</td>
                          <td className="px-3 py-2 text-right tabular-nums text-zinc-300">
                            {b.runs} ({b.balls})
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums text-electric">
                            {b.strikeRate}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-surface overflow-hidden">
              <div className="border-b border-white/10 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-300">
                Top Bowlers
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-card/60 text-zinc-400">
                    <tr>
                      <th className="px-3 py-2 text-left">Bowler</th>
                      <th className="px-3 py-2 text-right">W/R</th>
                      <th className="px-3 py-2 text-right">Econ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {match.bowling_stats.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="px-3 py-4 text-center text-zinc-500">
                          No bowling data yet
                        </td>
                      </tr>
                    ) : (
                      match.bowling_stats.slice(0, 5).map((bw) => (
                        <tr key={bw.name}>
                          <td className="px-3 py-2 font-medium text-zinc-100">{bw.name}</td>
                          <td className="px-3 py-2 text-right tabular-nums text-zinc-300">
                            {bw.wickets}/{bw.runs}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums text-accent">
                            {bw.economy}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* Right column: Predictions, Chat/Ask AI Tabs, Leaderboard */}
        <div className="lg:col-span-5 space-y-6">
          <PredictionPanel
            match={match}
            myPredictions={myPredictions}
            onSubmitted={(pred) => setMyPredictions((prev) => [pred, ...prev])}
          />

          <div className="space-y-3">
            <div className="grid grid-cols-2 rounded-2xl border border-white/15 bg-white/[0.05] backdrop-blur-xl p-1 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]">
              <button
                onClick={() => setActiveSideTab("chat")}
                className={`relative rounded-xl py-2 text-xs font-semibold transition-colors ${
                  activeSideTab === "chat"
                    ? "text-[#06080F]"
                    : "text-zinc-300 hover:text-white"
                }`}
              >
                {activeSideTab === "chat" && (
                  <motion.span
                    layoutId="side-panel-pill"
                    transition={{ type: "spring", stiffness: 450, damping: 30 }}
                    className="absolute inset-0 rounded-xl bg-gradient-to-br from-sky-300 to-electric border border-white/60 shadow-[inset_0_1px_1px_rgba(255,255,255,0.8)]"
                  />
                )}
                <span className="relative z-10">Fan Chat</span>
              </button>
              <button
                onClick={() => setActiveSideTab("ask")}
                className={`relative rounded-xl py-2 text-xs font-semibold transition-colors ${
                  activeSideTab === "ask"
                    ? "text-[#06080F]"
                    : "text-zinc-300 hover:text-white"
                }`}
              >
                {activeSideTab === "ask" && (
                  <motion.span
                    layoutId="side-panel-pill"
                    transition={{ type: "spring", stiffness: 450, damping: 30 }}
                    className="absolute inset-0 rounded-xl bg-gradient-to-br from-lime-300 to-accent border border-white/60 shadow-[inset_0_1px_1px_rgba(255,255,255,0.8)]"
                  />
                )}
                <span className="relative z-10">Ask the Match AI</span>
              </button>
            </div>
            {activeSideTab === "chat" ? (
              <FanChatPanel matchId={matchId} messages={chatMessages} />
            ) : (
              <AskMatchPanel matchId={matchId} />
            )}
          </div>

          <LeaderboardTable entries={leaderboard} />
        </div>
      </div>
    </div>
  );
}
