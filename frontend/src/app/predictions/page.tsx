"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useMatchSocket } from "@/lib/useMatchSocket";
import type { BallEvent, MatchData, PredictionRecord } from "@/lib/types";
import { PredictionPanel } from "@/components/PredictionPanel";
import { MatchStatusBadge } from "@/components/MatchStatusBadge";
import { ArrowRight, Target } from "lucide-react";

export default function PredictionsPage() {
  const { token } = useAuth();
  const [match, setMatch] = useState<MatchData | null>(null);
  const [myPredictions, setMyPredictions] = useState<PredictionRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const refreshMatch = useCallback(async () => {
    try {
      setMatch(await api.getMatch("demo"));
    } catch {
      // ignore
    }
  }, []);

  const refreshPreds = useCallback(async () => {
    if (!token) {
      setMyPredictions([]);
      return;
    }
    try {
      setMyPredictions(await api.getMyPredictions("demo", token));
    } catch {
      // ignore
    }
  }, [token]);

  const handleBall = useCallback(
    (ball: BallEvent) => {
      refreshMatch();
      if (ball.overCompleted) refreshPreds();
    },
    [refreshMatch, refreshPreds]
  );

  const { status } = useMatchSocket({
    matchId: "demo",
    onBall: handleBall,
    onLeaderboardUpdate: refreshPreds,
  });

  useEffect(() => {
    refreshMatch().finally(() => setLoading(false));
  }, [refreshMatch]);

  useEffect(() => {
    refreshPreds();
  }, [refreshPreds]);

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent flex items-center gap-1.5">
            <Target className="h-3.5 w-3.5" /> Over-by-Over Predictions
          </p>
          <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-white mt-1">
            Predict Next Over
          </h1>
          <p className="text-sm text-silver mt-1">
            Exact bucket = <span className="text-accent font-semibold">10 pts</span> • Adjacent ={" "}
            <span className="text-electric font-semibold">3 pts</span>. Locked when the over begins.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <MatchStatusBadge status={status} />
          <Link
            href="/match/demo"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-surface px-4 py-2 text-xs font-semibold text-white hover:border-accent/40 transition"
          >
            Live Match <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {loading || !match ? (
        <div className="h-72 rounded-2xl glass-panel animate-pulse" />
      ) : (
        <PredictionPanel
          match={match}
          myPredictions={myPredictions}
          onSubmitted={(pred) => setMyPredictions((prev) => [pred, ...prev])}
        />
      )}
    </div>
  );
}
