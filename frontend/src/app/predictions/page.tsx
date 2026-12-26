"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useMatchSocket } from "@/lib/useMatchSocket";
import type { BallEvent, MatchData, PredictionBucket, PredictionRecord } from "@/lib/types";

const BUCKETS: { value: PredictionBucket; title: string; subtitle: string; reward: string }[] = [
  { value: "0-5", title: "0–5", subtitle: "Tight Over", reward: "+10 PTS EXACT" },
  { value: "6-10", title: "6–10", subtitle: "Balanced Chase", reward: "+10 PTS EXACT" },
  { value: "11+", title: "11+", subtitle: "Power Surge", reward: "+10 PTS EXACT" },
];

export default function PredictAndPlayPage() {
  const { user, token } = useAuth();
  const [match, setMatch] = useState<MatchData | null>(null);
  const [myPredictions, setMyPredictions] = useState<PredictionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<PredictionBucket>("6-10");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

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

  useMatchSocket({
    matchId: "demo",
    initialSince: -1,
    onBall: handleBall,
    onLeaderboardUpdate: refreshPreds,
  });

  useEffect(() => {
    refreshMatch().finally(() => setLoading(false));
  }, [refreshMatch]);

  useEffect(() => {
    refreshPreds();
  }, [refreshPreds]);

  if (loading) {
    return (
      <div className="flex flex-col gap-gutter-xl animate-pulse">
        <div className="h-24 rounded-xl glass-surface border border-outline-variant" />
        <div className="h-72 rounded-xl glass-surface border border-outline-variant" />
      </div>
    );
  }

  const targetOver = match?.next_predictable_over ?? 0;
  const currentInnings = match?.current_innings ?? 1;
  const alreadyPredicted = myPredictions.find(
    (p) => p.innings === currentInnings && p.over === targetOver
  );
  const totalPoints = myPredictions.reduce((acc, p) => acc + (p.pointsAwarded || 0), 0);

  const lockPrediction = async () => {
    if (!token) return;
    setError("");
    setSuccess("");
    setSubmitting(true);
    try {
      const pred = await api.submitPrediction(
        "demo",
        { bucket: selected, innings: currentInnings, over: targetOver },
        token
      );
      setMyPredictions((prev) => [pred, ...prev]);
      setSuccess(`Locked ${pred.bucket} runs for Over ${targetOver + 1}!`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not submit prediction.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="flex flex-col gap-gutter-xl">
      <div className="flex flex-wrap items-end justify-between gap-gutter-md">
        <div>
          <span className="font-label text-label-sm text-primary uppercase">
            {match ? `${match.team_a_code} VS ${match.team_b_code} · OVER-BY-OVER ARENA` : "OVER-BY-OVER ARENA"}
          </span>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface mt-1">
            Predict &amp; Play
          </h1>
        </div>
        <div className="flex items-center gap-gutter-sm">
          <div className="px-4 py-2 rounded-full bg-surface-container border border-outline-variant font-mono text-mono-sm text-on-surface">
            YOUR POINTS <span className="text-primary font-bold ml-1">{totalPoints}</span>
          </div>
          <span className="px-3 py-2 rounded-full bg-primary/15 border border-primary/40 font-label text-label-sm text-primary">
            {alreadyPredicted ? "Locked" : "Open"}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Active Prediction Card */}
        <div className="lg:col-span-7 glass-surface border border-outline-variant rounded-xl p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-lg">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm text-primary uppercase">
              ACTIVE WINDOW · OVER {targetOver + 1} (INN {currentInnings})
            </span>
            <span className="font-mono text-mono-sm text-on-surface-variant">AUTO-LOCK ON OVER START</span>
          </div>

          <h2 className="font-headline text-headline-md text-on-surface">
            How many runs in Over {targetOver + 1}?
          </h2>

          {!user ? (
            <div className="rounded-xl bg-surface-container-low/80 border border-outline-variant p-gutter-lg text-center flex flex-col items-center gap-gutter-md">
              <p className="font-body text-body-md text-on-surface-variant">
                Sign in to lock your over prediction and earn leaderboard points.
              </p>
              <Link
                href="/login"
                className="px-gutter-lg py-2.5 rounded-full bg-primary text-on-primary font-label text-label-md uppercase"
              >
                Sign In to Predict
              </Link>
            </div>
          ) : alreadyPredicted ? (
            <div className="rounded-xl bg-primary-container/60 border border-primary p-gutter-lg">
              <p className="font-headline text-headline-sm text-primary">
                Locked: {alreadyPredicted.bucket} runs for Over {targetOver + 1}
              </p>
              <p className="font-body text-body-sm text-on-primary-container mt-1">
                Points (+10 exact, +3 adjacent) will be awarded automatically when Over {targetOver + 1} finishes.
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
                {BUCKETS.map((b) => {
                  const active = selected === b.value;
                  return (
                    <button
                      key={b.value}
                      type="button"
                      onClick={() => setSelected(b.value)}
                      className={`tap-spring text-left p-gutter-lg rounded-xl border flex flex-col gap-1 transition-colors ${
                        active
                          ? "bg-primary-container/80 border-primary"
                          : "bg-surface-container-high/70 border-outline-variant hover:border-primary/50"
                      }`}
                    >
                      <span
                        className={`font-mono text-display-md-mobile tabular-nums ${
                          active ? "text-primary" : "text-on-surface"
                        }`}
                      >
                        {b.title}
                      </span>
                      <span className="font-body text-body-sm text-on-surface-variant">{b.subtitle}</span>
                      <span className="font-mono text-mono-sm text-primary mt-1">{b.reward}</span>
                    </button>
                  );
                })}
              </div>

              {error && <p className="font-body text-body-sm text-error">{error}</p>}
              {success && <p className="font-body text-body-sm text-primary">{success}</p>}

              <div className="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-md border-t border-outline-variant">
                <span className="font-body text-body-md text-on-surface">
                  Selected bucket: <strong className="text-primary">{selected} runs</strong>
                </span>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={lockPrediction}
                  className="tap-spring px-gutter-lg py-2.5 rounded-full bg-primary text-on-primary font-label text-label-md disabled:opacity-60"
                >
                  {submitting ? "Locking..." : "Lock Prediction"}
                </button>
              </div>
            </>
          )}
        </div>

        {/* Match History */}
        <div className="lg:col-span-5 glass-surface border border-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-sm text-on-surface">Match History</h2>
            <span className="font-mono text-mono-sm text-on-surface-variant">
              {myPredictions.length} PICKS
            </span>
          </div>

          {myPredictions.length === 0 ? (
            <p className="font-body text-body-md text-on-surface-variant py-6 text-center">
              No predictions locked yet.
            </p>
          ) : (
            <div className="flex flex-col gap-gutter-sm max-h-96 overflow-y-auto">
              {myPredictions.map((p) => (
                <div
                  key={p.id}
                  className="rounded-lg bg-surface-container-low/80 border border-outline-variant px-gutter-md py-3 flex items-center justify-between"
                >
                  <div>
                    <p className="font-title text-title-md text-on-surface">
                      Over {p.over + 1} · Picked {p.bucket}
                    </p>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      {p.isScored ? `Actual: ${p.actualRuns} runs` : "Pending over completion"}
                    </p>
                  </div>
                  <span
                    className={`font-mono text-mono-md tabular-nums ${
                      p.pointsAwarded > 0 ? "text-primary" : "text-on-surface-variant"
                    }`}
                  >
                    {p.isScored ? `+${p.pointsAwarded} PTS` : "LOCKED"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
