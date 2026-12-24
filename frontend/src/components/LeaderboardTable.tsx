"use client";

import type { LeaderboardEntry } from "@/lib/types";
import { Trophy } from "lucide-react";

export function LeaderboardTable({ entries }: { entries: LeaderboardEntry[] }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-surface overflow-hidden">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4 text-amber-400" />
          <h2 className="text-sm font-semibold text-white">Live Leaderboard</h2>
        </div>
        <span className="text-xs text-zinc-400">{entries.length} ranked fans</span>
      </div>

      {entries.length === 0 ? (
        <div className="p-6 text-center text-sm text-zinc-400">
          No scored predictions yet. Predict the next over to claim #1!
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-card/60 text-[11px] uppercase tracking-wider text-zinc-400">
              <tr>
                <th className="px-4 py-2.5 text-left">Rank</th>
                <th className="px-4 py-2.5 text-left">Fan</th>
                <th className="px-4 py-2.5 text-right">Exact</th>
                <th className="px-4 py-2.5 text-right">Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {entries.map((entry) => (
                <tr key={entry.userId} className="hover:bg-card/40 transition">
                  <td className="px-4 py-2.5 tabular-nums font-bold">
                    <span
                      className={
                        entry.rank === 1
                          ? "text-amber-400"
                          : entry.rank === 2
                          ? "text-zinc-200"
                          : entry.rank === 3
                          ? "text-orange-400"
                          : "text-zinc-400"
                      }
                    >
                      #{entry.rank}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 font-medium text-white">{entry.username}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums text-zinc-300">
                    {entry.correctPredictions}
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums font-bold text-accent">
                    {entry.totalPoints}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
