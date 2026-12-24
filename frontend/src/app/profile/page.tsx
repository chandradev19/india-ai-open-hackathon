"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { UserProfile } from "@/lib/types";
import { Shield, Target, Trophy, User as UserIcon } from "lucide-react";

export default function ProfilePage() {
  const { user, token, loading: authLoading } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .profile(token, "demo")
      .then(setProfile)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [token]);

  if (authLoading || loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-silver">
        Loading profile...
      </div>
    );
  }

  if (!user || !profile) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="rounded-2xl glass-panel p-8 space-y-3">
          <UserIcon className="mx-auto h-8 w-8 text-accent" />
          <h1 className="font-heading text-xl font-bold text-white">Sign in to view your profile</h1>
          <p className="text-sm text-silver">
            Track your leaderboard rank, total points, and over-by-over prediction accuracy.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              href="/login"
              className="rounded-xl bg-accent px-5 py-2 text-sm font-bold text-[#06080F]"
            >
              Login
            </Link>
            <Link
              href="/signup"
              className="rounded-xl border border-white/15 px-5 py-2 text-sm font-semibold text-white"
            >
              Sign Up
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const avatar = user.name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10 space-y-8">
      {/* Header Card */}
      <section className="rounded-2xl glass-panel p-6 sm:p-8 flex flex-wrap items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-accent/50 bg-accent/15 font-heading text-xl font-extrabold text-accent">
            {avatar}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-heading text-2xl font-bold text-white">{user.name}</h1>
              <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-card px-2.5 py-0.5 text-[10px] uppercase tracking-wider text-electric">
                {user.role === "admin" && <Shield className="h-3 w-3" />}
                {user.role}
              </span>
            </div>
            <p className="text-sm text-silver mt-0.5">{user.email}</p>
          </div>
        </div>
        <Link
          href="/match/demo"
          className="rounded-xl bg-accent px-5 py-2.5 text-sm font-bold text-[#06080F] hover:bg-lime-300 transition shadow-lime"
        >
          Make a Prediction
        </Link>
      </section>

      {/* Stats Grid */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Points", value: String(profile.totalPoints), color: "text-accent" },
          { label: "Leaderboard Rank", value: profile.rank ? `#${profile.rank}` : "—", color: "text-white" },
          { label: "Exact Predictions", value: String(profile.correctPredictions), color: "text-electric" },
          { label: "Accuracy Rate", value: `${profile.accuracyPercent}%`, color: "text-accent" },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl glass-panel p-5">
            <p className="text-xs uppercase tracking-wider text-silver">{s.label}</p>
            <p className={`mt-2 font-score text-3xl font-bold tabular-nums ${s.color}`}>
              {s.value}
            </p>
          </div>
        ))}
      </section>

      {/* Prediction History */}
      <section className="rounded-2xl glass-panel overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-accent" />
            <h2 className="font-heading text-base font-semibold text-white">Prediction History</h2>
          </div>
          <span className="text-xs text-silver">
            {profile.totalPredictions} total • {profile.adjacentPredictions} adjacent hits
          </span>
        </div>

        {profile.predictions.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Trophy className="mx-auto h-7 w-7 text-silver/50" />
            <p className="text-sm text-silver">You haven&apos;t made any predictions yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-navy/70 text-[11px] uppercase tracking-wider text-silver">
                <tr>
                  <th className="px-5 py-3 text-left">Match</th>
                  <th className="px-5 py-3 text-left">Over</th>
                  <th className="px-5 py-3 text-left">Predicted</th>
                  <th className="px-5 py-3 text-left">Actual</th>
                  <th className="px-5 py-3 text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {profile.predictions.map((p) => (
                  <tr key={p.id} className="hover:bg-card/40 transition">
                    <td className="px-5 py-3 font-medium text-white uppercase text-xs">{p.matchId}</td>
                    <td className="px-5 py-3 text-slate-300 font-score">
                      Inn {p.innings} • Ov {p.over + 1}
                    </td>
                    <td className="px-5 py-3 font-score font-semibold text-white">{p.bucket}</td>
                    <td className="px-5 py-3 font-score text-slate-300">
                      {p.isScored ? `${p.actualRuns} runs (${p.actualBucket})` : "Pending"}
                    </td>
                    <td className="px-5 py-3 text-right font-score font-bold tabular-nums">
                      {p.isScored ? (
                        <span
                          className={
                            p.pointsAwarded === 10
                              ? "text-accent"
                              : p.pointsAwarded === 3
                              ? "text-electric"
                              : "text-silver"
                          }
                        >
                          +{p.pointsAwarded} pts
                        </span>
                      ) : (
                        <span className="text-amber-400 text-xs font-medium">Locked</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
