"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { UserProfile } from "@/lib/types";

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
      <div className="glass-surface border border-outline-variant rounded-xl p-gutter-xl text-center text-on-surface-variant">
        Loading profile...
      </div>
    );
  }

  if (!user || !profile) {
    return (
      <div className="glass-surface border border-outline-variant rounded-xl p-gutter-xl text-center flex flex-col items-center gap-gutter-md max-w-md mx-auto">
        <h1 className="font-display text-headline-md text-on-surface">Sign in to view your profile</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Track your leaderboard rank, total points, and prediction accuracy.
        </p>
        <Link
          href="/login"
          className="px-gutter-lg py-2.5 rounded-full bg-primary text-on-primary font-label text-label-md uppercase"
        >
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <section className="flex flex-col gap-gutter-xl">
      {/* Header Card */}
      <div className="glass-surface border border-outline-variant rounded-xl p-gutter-lg md:p-gutter-xl flex flex-wrap items-center justify-between gap-gutter-lg">
        <div className="flex items-center gap-gutter-lg">
          <img
            src="/images/profile/image_1.png"
            alt={user.name}
            className="w-16 h-16 rounded-full object-cover border-2 border-primary"
          />
          <div>
            <div className="flex items-center gap-gutter-sm">
              <h1 className="font-display text-headline-lg text-on-surface">{user.name}</h1>
              {profile.rank && (
                <span className="px-2.5 py-0.5 rounded-full bg-primary/15 border border-primary/50 font-mono text-mono-sm text-primary">
                  RANK #{profile.rank}
                </span>
              )}
            </div>
            <p className="font-body text-body-sm text-on-surface-variant mt-0.5">{user.email}</p>
          </div>
        </div>
        <div className="text-right">
          <span className="font-label text-label-sm text-on-surface-variant uppercase">
            ACCUMULATED POINTS
          </span>
          <p className="font-mono text-display-md text-primary tabular-nums">
            {profile.totalPoints} PTS
          </p>
        </div>
      </div>

      {/* Stat Bento */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
        <div className="glass-surface border border-outline-variant rounded-xl p-gutter-lg">
          <span className="font-label text-label-sm text-on-surface-variant uppercase">
            PREDICTION ACCURACY
          </span>
          <p className="font-mono text-display-md text-on-surface tabular-nums mt-2">
            {profile.accuracyPercent}%
          </p>
        </div>
        <div className="glass-surface border border-outline-variant rounded-xl p-gutter-lg">
          <span className="font-label text-label-sm text-on-surface-variant uppercase">
            CORRECT PREDICTIONS
          </span>
          <p className="font-mono text-display-md text-on-surface tabular-nums mt-2">
            {profile.correctPredictions}
          </p>
          <p className="font-body text-body-sm text-on-surface-variant">
            Out of {profile.scoredPredictions} scored overs
          </p>
        </div>
        <div className="glass-surface border border-outline-variant rounded-xl p-gutter-lg">
          <span className="font-label text-label-sm text-on-surface-variant uppercase">
            ADJACENT HITS (+3 PTS)
          </span>
          <p className="font-mono text-display-md text-tertiary tabular-nums mt-2">
            {profile.adjacentPredictions}
          </p>
        </div>
      </div>

      {/* Prediction History */}
      <div className="glass-surface border border-outline-variant rounded-xl p-gutter-lg overflow-x-auto">
        <h2 className="font-headline text-headline-sm text-on-surface mb-gutter-md">
          Prediction History
        </h2>
        {profile.predictions.length === 0 ? (
          <p className="py-6 text-center font-body text-body-md text-on-surface-variant">
            No predictions submitted yet.
          </p>
        ) : (
          <table className="w-full text-left">
            <thead className="border-b border-outline-variant font-label text-label-sm text-on-surface-variant uppercase">
              <tr>
                <th className="py-2">Match &amp; Over</th>
                <th className="py-2">Pick</th>
                <th className="py-2">Actual</th>
                <th className="py-2 text-right">Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/60 font-body text-body-md">
              {profile.predictions.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 font-medium text-on-surface uppercase text-body-sm">
                    {p.matchId} · Inn {p.innings} · Ov {p.over + 1}
                  </td>
                  <td className="py-3 font-mono text-on-surface">{p.bucket}</td>
                  <td className="py-3 font-mono text-on-surface-variant">
                    {p.isScored ? `${p.actualRuns} runs` : "Pending"}
                  </td>
                  <td className="py-3 text-right font-mono text-primary tabular-nums">
                    {p.isScored ? `+${p.pointsAwarded}` : "LOCKED"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
