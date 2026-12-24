"use client";

import { motion, AnimatePresence } from "framer-motion";
import type { BallEvent, MatchData } from "@/lib/types";
import type { SocketStatus } from "@/lib/useMatchSocket";
import { MatchStatusBadge } from "./MatchStatusBadge";
import { MapPin, Trophy, Zap } from "lucide-react";

function ballPillClass(ball: BallEvent) {
  if (ball.wicket) return "bg-red-500/20 border-red-500/60 text-red-300";
  if (ball.batRuns === 6) return "bg-accent/25 border-accent text-accent font-bold";
  if (ball.batRuns === 4) return "bg-electric/25 border-electric text-electric font-bold";
  if (ball.extraType) return "bg-amber-500/20 border-amber-500/50 text-amber-300";
  if (ball.runs === 0) return "bg-surface border-white/15 text-zinc-400";
  return "bg-card border-white/20 text-white";
}

function TeamBadge({ code, primary }: { code: string; primary?: boolean }) {
  return (
    <div
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border text-sm font-extrabold tracking-wider ${
        primary
          ? "border-accent/50 bg-accent/15 text-accent"
          : "border-electric/50 bg-electric/15 text-electric"
      }`}
    >
      {code}
    </div>
  );
}

export function LiveScoreboard({
  match,
  socketStatus,
  lastSix,
}: {
  match: MatchData;
  socketStatus: SocketStatus;
  lastSix: BallEvent[];
}) {
  const currentInnings =
    match.innings.find((i) => i.innings_number === match.current_innings) || match.innings[0];
  const prevInnings = match.innings.find((i) => i.innings_number !== match.current_innings);

  const activeBatters = match.batting_stats.filter(
    (b) =>
      currentInnings &&
      (b.name === currentInnings.striker || b.name === currentInnings.non_striker)
  );
  const activeBowler = match.bowling_stats.find(
    (bw) => currentInnings && bw.name === currentInnings.current_bowler
  );

  return (
    <section className="apple-card rounded-3xl p-5 sm:p-7">
      {/* Top Meta Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <MatchStatusBadge status={match.status === "completed" ? "completed" : socketStatus} />
            <span className="rounded-full bg-white/[0.06] border border-white/10 px-2.5 py-0.5 text-[11px] font-medium text-zinc-300">
              {match.format} • Match #{match.match_number}
            </span>
            <span className="text-xs text-zinc-400">{match.series}</span>
          </div>
          <h1 className="mt-2.5 font-heading text-xl sm:text-2xl font-extrabold text-white tracking-tight">
            {match.title}
          </h1>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-zinc-400">
            <MapPin className="h-3.5 w-3.5 text-zinc-500" />
            {match.venue}
          </p>
        </div>

        <div className="text-right">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] border border-white/10 px-3 py-1.5 text-xs font-score text-zinc-200">
            <Zap className="h-3.5 w-3.5 text-accent" />
            <span>Seq #{match.last_seq}</span>
          </div>
        </div>
      </div>

      {/* Main Score Grid */}
      <div className="mt-5 grid gap-5 lg:grid-cols-12 items-center">
        {/* Teams & Score */}
        <div className="lg:col-span-7 space-y-4">
          {currentInnings && (
            <div className="flex items-center justify-between rounded-2xl bg-white/[0.04] border border-white/10 p-4 sm:p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
              <div className="flex items-center gap-3.5">
                <TeamBadge code={currentInnings.batting_code} primary />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                    Innings {currentInnings.innings_number} • Batting
                  </p>
                  <p className="font-heading text-lg sm:text-xl font-bold text-white">
                    {currentInnings.batting_team}
                  </p>
                  {currentInnings.target !== null && (
                    <p className="text-xs text-electric mt-0.5">
                      Target: {currentInnings.target} (need{" "}
                      {Math.max(0, currentInnings.target - currentInnings.total_runs)} runs)
                    </p>
                  )}
                </div>
              </div>
              <div className="text-right font-score">
                <AnimatePresence mode="popLayout">
                  <motion.p
                    key={`${currentInnings.total_runs}-${currentInnings.wickets}`}
                    initial={{ y: -8, opacity: 0.45 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 420, damping: 28 }}
                    className="text-4xl sm:text-5xl font-extrabold tabular-nums text-white tracking-tight"
                  >
                    {currentInnings.total_runs}/{currentInnings.wickets}
                  </motion.p>
                </AnimatePresence>
                <p className="text-xs sm:text-sm text-zinc-400 tabular-nums mt-1">
                  ({currentInnings.overs_display} ov) • CRR{" "}
                  <span className="text-electric font-semibold">{currentInnings.run_rate}</span>
                </p>
              </div>
            </div>
          )}

          {prevInnings ? (
            <div className="flex items-center justify-between rounded-xl bg-card/40 border border-white/5 px-4 py-2.5">
              <div className="flex items-center gap-3">
                <TeamBadge code={prevInnings.batting_code} />
                <div>
                  <p className="text-sm font-semibold text-zinc-200">{prevInnings.batting_team}</p>
                  <p className="text-[11px] text-zinc-400">Innings {prevInnings.innings_number}</p>
                </div>
              </div>
              <p className="text-lg font-bold tabular-nums text-zinc-200">
                {prevInnings.total_runs}/{prevInnings.wickets}{" "}
                <span className="text-xs font-normal text-zinc-400">
                  ({prevInnings.overs_display} ov)
                </span>
              </p>
            </div>
          ) : (
            <div className="flex items-center justify-between rounded-xl bg-card/30 border border-white/5 px-4 py-2.5">
              <div className="flex items-center gap-3">
                <TeamBadge code={match.team_b_code} />
                <div>
                  <p className="text-sm font-semibold text-zinc-300">{match.team_b}</p>
                  <p className="text-[11px] text-zinc-500">Yet to bat</p>
                </div>
              </div>
              <p className="text-xs text-zinc-400">{match.toss_info}</p>
            </div>
          )}
        </div>

        {/* Active Batters, Bowler & Last Six */}
        <div className="lg:col-span-5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
            <div className="rounded-xl bg-card border border-white/10 p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                At the Crease
              </p>
              <div className="space-y-1.5 text-sm">
                {[currentInnings?.striker, currentInnings?.non_striker].filter(Boolean).map((name, idx) => {
                  const st = activeBatters.find((b) => b.name === name);
                  return (
                    <div key={name} className="flex items-center justify-between">
                      <span className="text-zinc-100 font-medium">
                        {name}
                        {idx === 0 && <span className="ml-1 text-accent">*</span>}
                      </span>
                      <span className="tabular-nums text-zinc-300 text-xs">
                        {st ? `${st.runs} (${st.balls})` : "0 (0)"}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl bg-card border border-white/10 p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                Current Bowler
              </p>
              <div className="flex items-center justify-between text-sm">
                <span className="text-zinc-100 font-medium">
                  {currentInnings?.current_bowler || "—"}
                </span>
                <span className="tabular-nums text-xs text-zinc-300">
                  {activeBowler
                    ? `${activeBowler.wickets}/${activeBowler.runs} (${activeBowler.overs} ov)`
                    : "0/0 (0.0 ov)"}
                </span>
              </div>
            </div>
          </div>

          {/* Last 6 Deliveries */}
          <div className="rounded-xl bg-card border border-white/10 p-3.5">
            <div className="flex items-center justify-between mb-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Last 6 Deliveries
              </p>
              {currentInnings && (
                <span className="text-[11px] text-zinc-400">
                  Extras: {currentInnings.extras}
                </span>
              )}
            </div>
            {lastSix.length === 0 ? (
              <p className="text-xs text-zinc-500">Waiting for the first delivery...</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {lastSix.map((b) => (
                  <span
                    key={b.seq}
                    title={`Over ${b.over}.${b.ball}: ${b.commentary}`}
                    className={`animate-ball inline-flex h-8 min-w-[2rem] items-center justify-center rounded-lg border px-2 text-xs font-semibold tabular-nums ${ballPillClass(
                      b
                    )}`}
                  >
                    {b.label}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {match.result_text && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-accent/40 bg-accent/10 px-4 py-2.5 text-sm font-medium text-accent">
          <Trophy className="h-4 w-4" />
          {match.result_text}
        </div>
      )}
    </section>
  );
}
