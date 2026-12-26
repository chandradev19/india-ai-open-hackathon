"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useMatchSocket } from "@/lib/useMatchSocket";
import type { LeaderboardEntry } from "@/lib/types";

const PODIUM_AVATARS = [
  "/images/leaderboard/image_1.png",
  "/images/leaderboard/image_2.png",
  "/images/leaderboard/image_3.png",
];

export default function LeaderboardPage() {
  const { user } = useAuth();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const handleLeaderboardUpdate = useCallback((updated: LeaderboardEntry[]) => {
    setEntries(updated);
  }, []);

  useMatchSocket({
    matchId: "demo",
    initialSince: -1,
    onBall: () => {},
    onLeaderboardUpdate: handleLeaderboardUpdate,
  });

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.getLeaderboard("demo");
        setEntries(res.entries);
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    };
    load();
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, []);

  const top3 = entries.slice(0, 3);
  const rest = entries.slice(3);
  const myEntry = user ? entries.find((e) => e.userId === user.id) : null;

  return (
    <section className="flex flex-col gap-gutter-xl">
      <div className="flex flex-wrap items-end justify-between gap-gutter-md">
        <div>
          <span className="font-label text-label-sm text-primary uppercase">
            SEASON 2026 · GLOBAL STANDINGS
          </span>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface mt-1">
            Fan Leaderboard
          </h1>
        </div>
        <span className="px-4 py-2 rounded-full bg-primary text-on-primary font-label text-label-md">
          Global
        </span>
      </div>

      {/* Top 3 Podium */}
      {top3.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-end">
          {/* #2 */}
          {top3[1] && (
            <div className="glass-surface border border-outline-variant rounded-xl p-gutter-lg flex flex-col items-center text-center gap-gutter-sm order-2 md:order-1">
              <span className="px-3 py-0.5 rounded-full bg-surface-container-high font-mono text-mono-sm text-on-surface-variant">
                #02
              </span>
              <img
                src={PODIUM_AVATARS[1]}
                alt={top3[1].username}
                className="w-16 h-16 rounded-full object-cover border-2 border-outline"
              />
              <span className="font-title text-title-lg text-on-surface">{top3[1].username}</span>
              <span className="font-body text-body-sm text-on-surface-variant">
                {top3[1].correctPredictions} exact · {top3[1].totalPredictions} picks
              </span>
              <span className="font-mono text-mono-lg text-on-surface tabular-nums">
                {top3[1].totalPoints} PTS
              </span>
            </div>
          )}

          {/* #1 Leader */}
          {top3[0] && (
            <div className="glass-surface border border-primary rounded-xl p-gutter-xl flex flex-col items-center text-center gap-gutter-sm order-1 md:order-2">
              <span className="px-3 py-0.5 rounded-full bg-primary/15 border border-primary/50 font-mono text-mono-sm text-primary">
                #01 LEADER
              </span>
              <img
                src={PODIUM_AVATARS[0]}
                alt={top3[0].username}
                className="w-20 h-20 rounded-full object-cover border-2 border-primary"
              />
              <span className="font-title text-title-lg text-on-surface">{top3[0].username}</span>
              <span className="font-body text-body-sm text-on-surface-variant">
                {top3[0].correctPredictions} exact · {top3[0].totalPredictions} picks
              </span>
              <span className="font-mono text-display-md text-primary tabular-nums">
                {top3[0].totalPoints} PTS
              </span>
            </div>
          )}

          {/* #3 */}
          {top3[2] && (
            <div className="glass-surface border border-outline-variant rounded-xl p-gutter-lg flex flex-col items-center text-center gap-gutter-sm order-3">
              <span className="px-3 py-0.5 rounded-full bg-surface-container-high font-mono text-mono-sm text-tertiary">
                #03
              </span>
              <img
                src={PODIUM_AVATARS[2]}
                alt={top3[2].username}
                className="w-16 h-16 rounded-full object-cover border-2 border-outline-variant"
              />
              <span className="font-title text-title-lg text-on-surface">{top3[2].username}</span>
              <span className="font-body text-body-sm text-on-surface-variant">
                {top3[2].correctPredictions} exact · {top3[2].totalPredictions} picks
              </span>
              <span className="font-mono text-mono-lg text-on-surface tabular-nums">
                {top3[2].totalPoints} PTS
              </span>
            </div>
          )}
        </div>
      )}

      {/* Current User Highlight Banner */}
      {myEntry && (
        <div className="glass-surface border border-primary/60 rounded-xl p-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md">
            <span className="font-mono text-headline-md text-primary">#{myEntry.rank}</span>
            <span className="w-10 h-10 rounded-full bg-primary/20 border border-primary flex items-center justify-center font-label text-label-md text-primary">
              YOU
            </span>
            <div>
              <p className="font-title text-title-md text-on-surface">Your Current Ranking</p>
              <p className="font-body text-body-sm text-on-surface-variant">
                {myEntry.correctPredictions} exact · {myEntry.adjacentPredictions} adjacent
              </p>
            </div>
          </div>
          <span className="font-mono text-headline-md text-primary tabular-nums">
            {myEntry.totalPoints} PTS
          </span>
        </div>
      )}

      {/* Rankings Table */}
      <div className="glass-surface border border-outline-variant rounded-xl p-gutter-lg overflow-x-auto">
        {loading ? (
          <p className="py-8 text-center font-body text-body-md text-on-surface-variant">
            Loading live standings...
          </p>
        ) : entries.length === 0 ? (
          <p className="py-8 text-center font-body text-body-md text-on-surface-variant">
            No scored predictions yet. Predict the next over to claim #1!
          </p>
        ) : (
          <table className="w-full text-left">
            <thead className="border-b border-outline-variant font-label text-label-sm text-on-surface-variant uppercase">
              <tr>
                <th className="py-2">Rank</th>
                <th className="py-2">Fan</th>
                <th className="py-2 text-right">Correct</th>
                <th className="py-2 text-right">Adjacent</th>
                <th className="py-2 text-right">Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/60 font-body text-body-md">
              {(rest.length > 0 ? rest : entries).map((e) => (
                <tr key={e.userId}>
                  <td className="py-3 font-mono text-on-surface-variant tabular-nums">
                    {String(e.rank).padStart(2, "0")}
                  </td>
                  <td className="py-3 font-medium text-on-surface">{e.username}</td>
                  <td className="py-3 text-right font-mono text-on-surface-variant tabular-nums">
                    {e.correctPredictions}
                  </td>
                  <td className="py-3 text-right font-mono text-on-surface-variant tabular-nums">
                    {e.adjacentPredictions}
                  </td>
                  <td className="py-3 text-right font-mono text-primary tabular-nums">
                    {e.totalPoints}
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
