"use client";

import { useState } from "react";
import Link from "next/link";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { MatchData, PredictionBucket, PredictionRecord } from "@/lib/types";
import { CheckCircle2, Lock, Target } from "lucide-react";

const BUCKETS: { value: PredictionBucket; label: string; hint: string }[] = [
  { value: "0-5", label: "0–5 Runs", hint: "Tight over / wicket" },
  { value: "6-10", label: "6–10 Runs", hint: "Steady rotation" },
  { value: "11+", label: "11+ Runs", hint: "Boundary blitz" },
];

export function PredictionPanel({
  match,
  myPredictions,
  onSubmitted,
}: {
  match: MatchData;
  myPredictions: PredictionRecord[];
  onSubmitted: (pred: PredictionRecord) => void;
}) {
  const { user, token } = useAuth();
  const [selected, setSelected] = useState<PredictionBucket>("6-10");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const targetOver = match.next_predictable_over;
  const currentInnings = match.current_innings;
  const alreadyPredicted = myPredictions.find(
    (p) => p.innings === currentInnings && p.over === targetOver
  );

  const handleSubmit = async () => {
    if (!token) return;
    setError("");
    setSuccess("");
    setSubmitting(true);
    try {
      const pred = await api.submitPrediction(
        match.id,
        { bucket: selected, innings: currentInnings, over: targetOver },
        token
      );
      onSubmitted(pred);
      setSuccess(`Prediction locked: ${pred.bucket} runs for Over ${targetOver + 1}!`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not submit prediction.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-surface p-5">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Target className="h-4 w-4 text-accent" />
          <h2 className="text-sm font-semibold text-white">Predict Next Over Runs</h2>
        </div>
        <span className="rounded-full bg-electric/15 border border-electric/30 px-2.5 py-0.5 text-[11px] font-semibold text-electric">
          Over {targetOver + 1} • Inn {currentInnings}
        </span>
      </div>

      <p className="text-xs text-zinc-400 mb-4">
        Exact bucket earns <span className="text-accent font-semibold">10 pts</span>. Adjacent
        bucket earns <span className="text-electric font-semibold">3 pts</span>. Predictions lock
        when the over begins.
      </p>

      {!user ? (
        <div className="rounded-xl border border-white/10 bg-card p-4 text-center">
          <Lock className="mx-auto h-5 w-5 text-zinc-400 mb-2" />
          <p className="text-sm text-zinc-300 mb-3">Sign in to predict and climb the leaderboard.</p>
          <div className="flex justify-center gap-2">
            <Link
              href="/login"
              className="rounded-lg bg-accent px-4 py-1.5 text-xs font-semibold text-[#08090B] hover:bg-green-400 transition"
            >
              Login
            </Link>
            <Link
              href="/signup"
              className="rounded-lg border border-white/15 px-4 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/5 transition"
            >
              Sign Up
            </Link>
          </div>
        </div>
      ) : alreadyPredicted ? (
        <div className="rounded-xl border border-accent/40 bg-accent/10 p-4 flex items-center gap-3">
          <CheckCircle2 className="h-5 w-5 text-accent shrink-0" />
          <div>
            <p className="text-sm font-semibold text-white">
              Locked: <span className="text-accent">{alreadyPredicted.bucket} runs</span> for Over{" "}
              {targetOver + 1}
            </p>
            <p className="text-xs text-zinc-300">
              Points will automatically update the leaderboard when Over {targetOver + 1} ends.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2.5">
            {BUCKETS.map((b) => {
              const active = selected === b.value;
              return (
                <button
                  key={b.value}
                  onClick={() => setSelected(b.value)}
                  className={`rounded-xl border p-3 text-center transition ${
                    active
                      ? "border-accent bg-accent/15 text-white shadow-sm shadow-accent/20"
                      : "border-white/10 bg-card text-zinc-300 hover:border-white/25"
                  }`}
                >
                  <p className="text-sm font-bold">{b.label}</p>
                  <p className="text-[10px] text-zinc-400 mt-0.5">{b.hint}</p>
                </button>
              );
            })}
          </div>

          <button
            onClick={handleSubmit}
            disabled={submitting || targetOver >= match.max_overs}
            className="w-full rounded-xl bg-accent py-2.5 text-sm font-semibold text-[#08090B] hover:bg-green-400 disabled:opacity-50 transition"
          >
            {submitting ? "Submitting..." : `Lock Prediction (${selected}) for Over ${targetOver + 1}`}
          </button>

          {error && <p className="text-xs text-red-400">{error}</p>}
          {success && <p className="text-xs text-accent">{success}</p>}
        </div>
      )}

      {/* Recent predictions history */}
      {user && myPredictions.length > 0 && (
        <div className="mt-4 pt-4 border-t border-white/10">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-2">
            Your Recent Predictions
          </p>
          <div className="space-y-1.5 max-h-36 overflow-y-auto">
            {myPredictions.slice(0, 6).map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-lg bg-card/60 px-3 py-1.5 text-xs"
              >
                <span className="text-zinc-300">
                  Inn {p.innings} • Ov {p.over + 1}:{" "}
                  <span className="font-semibold text-white">{p.bucket}</span>
                </span>
                {p.isScored ? (
                  <span
                    className={`font-semibold tabular-nums ${
                      p.pointsAwarded === 10
                        ? "text-accent"
                        : p.pointsAwarded === 3
                        ? "text-electric"
                        : "text-zinc-400"
                    }`}
                  >
                    +{p.pointsAwarded} pts ({p.actualRuns} runs)
                  </span>
                ) : (
                  <span className="text-amber-400">Pending</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
