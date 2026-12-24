"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { LeaderboardEntry } from "@/lib/types";
import { Crown, Medal, Trophy } from "lucide-react";

function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default function LeaderboardPage() {
  const { user } = useAuth();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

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
  const myEntry = user ? entries.find((e) => e.userId === user.id) : null;

  // Podium display order: #2 (left), #1 (center), #3 (right)
  const podiumOrder = [
    top3[1] ? { entry: top3[1], height: "h-28", tone: "border-slate-300/40 bg-slate-400/10", badge: "text-slate-200", delay: 0.15 } : null,
    top3[0] ? { entry: top3[0], height: "h-36", tone: "border-accent/60 bg-accent/15 shadow-lime", badge: "text-accent", delay: 0.05 } : null,
    top3[2] ? { entry: top3[2], height: "h-24", tone: "border-amber-500/40 bg-amber-500/10", badge: "text-amber-300", delay: 0.25 } : null,
  ].filter(Boolean) as Array<{
    entry: LeaderboardEntry;
    height: string;
    tone: string;
    badge: string;
    delay: number;
  }>;

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10 space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent flex items-center gap-1.5">
            <Trophy className="h-3.5 w-3.5" /> Global Fan Rankings
          </p>
          <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-white mt-1">
            Fan Leaderboard
          </h1>
          <p className="text-sm text-silver mt-1">
            Exact bucket = <span className="text-accent font-semibold">10 pts</span> • Adjacent ={" "}
            <span className="text-electric font-semibold">3 pts</span>. Live updates after every over.
          </p>
        </div>
        <Link
          href="/match/demo"
          className="rounded-xl bg-accent px-4 py-2 text-sm font-bold text-[#06080F] hover:bg-lime-300 transition shadow-lime"
        >
          Predict Next Over
        </Link>
      </div>

      {myEntry && (
        <div className="rounded-2xl border border-accent/35 bg-accent/10 px-5 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-[#06080F] font-bold text-sm">
              {initials(myEntry.username)}
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-accent font-semibold">Your Current Rank</p>
              <p className="font-heading text-lg font-bold text-white">{myEntry.username}</p>
            </div>
          </div>
          <div className="flex items-center gap-6 font-score">
            <div>
              <p className="text-xs text-silver">Rank</p>
              <p className="text-2xl font-bold text-white">#{myEntry.rank}</p>
            </div>
            <div>
              <p className="text-xs text-silver">Exact Hits</p>
              <p className="text-2xl font-bold text-electric">{myEntry.correctPredictions}</p>
            </div>
            <div>
              <p className="text-xs text-silver">Points</p>
              <p className="text-2xl font-bold text-accent">{myEntry.totalPoints}</p>
            </div>
          </div>
        </div>
      )}

      {/* Animated Top 3 Podium */}
      {podiumOrder.length > 0 && (
        <section className="grid grid-cols-3 gap-3 sm:gap-5 items-end pt-4">
          {podiumOrder.map(({ entry, height, tone, badge, delay }) => (
            <motion.div
              key={entry.userId}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay }}
              className="flex flex-col items-center"
            >
              <div className="flex flex-col items-center mb-2">
                {entry.rank === 1 ? (
                  <Crown className="h-6 w-6 text-accent mb-1" />
                ) : (
                  <Medal className={`h-5 w-5 mb-1 ${badge}`} />
                )}
                <div className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full border-2 border-white/20 bg-card font-heading font-bold text-white text-sm sm:text-base">
                  {initials(entry.username)}
                </div>
                <p className="mt-2 font-heading text-xs sm:text-sm font-bold text-white text-center truncate max-w-[110px] sm:max-w-[160px]">
                  {entry.username}
                </p>
                <p className={`font-score text-sm sm:text-lg font-bold tabular-nums ${badge}`}>
                  {entry.totalPoints} pts
                </p>
              </div>
              <div
                className={`w-full ${height} rounded-t-2xl border-t border-x ${tone} flex flex-col items-center justify-center`}
              >
                <span className={`font-score text-2xl sm:text-3xl font-extrabold ${badge}`}>
                  #{entry.rank}
                </span>
                <span className="text-[10px] sm:text-xs text-slate-300 mt-0.5">
                  {entry.correctPredictions} exact
                </span>
              </div>
            </motion.div>
          ))}
        </section>
      )}

      {/* Full Rankings Table */}
      <div className="rounded-2xl glass-panel overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-silver text-sm">Loading live rankings...</div>
        ) : entries.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Trophy className="mx-auto h-8 w-8 text-silver/50" />
            <p className="text-white font-semibold">No scored predictions yet</p>
            <p className="text-sm text-silver">
              Head to the Live Match Centre, predict the next over, and claim #1!
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-navy/70 text-[11px] uppercase tracking-wider text-silver">
                <tr>
                  <th className="px-5 py-3 text-left">Rank</th>
                  <th className="px-5 py-3 text-left">Fan</th>
                  <th className="px-5 py-3 text-right">Exact (10p)</th>
                  <th className="px-5 py-3 text-right">Adjacent (3p)</th>
                  <th className="px-5 py-3 text-right">Total Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {entries.map((entry) => {
                  const isMe = user && entry.userId === user.id;
                  return (
                    <tr
                      key={entry.userId}
                      className={`transition ${
                        isMe ? "bg-accent/10" : "hover:bg-card/40"
                      }`}
                    >
                      <td className="px-5 py-3.5 font-score font-bold tabular-nums text-white">
                        #{entry.rank}
                      </td>
                      <td className="px-5 py-3.5 font-medium text-white flex items-center gap-2.5">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-card border border-white/10 text-[10px] font-bold text-electric">
                          {initials(entry.username)}
                        </span>
                        {entry.username}
                        {isMe && (
                          <span className="rounded bg-accent/20 px-1.5 py-0.5 text-[10px] font-semibold text-accent">
                            YOU
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right font-score tabular-nums text-slate-200">
                        {entry.correctPredictions}
                      </td>
                      <td className="px-5 py-3.5 text-right font-score tabular-nums text-electric">
                        {entry.adjacentPredictions}
                      </td>
                      <td className="px-5 py-3.5 text-right font-score tabular-nums font-bold text-accent">
                        {entry.totalPoints}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
