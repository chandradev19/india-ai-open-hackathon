"use client";

import type { BallEvent } from "@/lib/types";
import { Radio } from "lucide-react";

function badgeStyle(ball: BallEvent) {
  if (ball.wicket) return "bg-red-500 text-white";
  if (ball.batRuns === 6) return "bg-accent text-[#08090B]";
  if (ball.batRuns === 4) return "bg-electric text-[#08090B]";
  if (ball.extraType) return "bg-amber-500 text-[#08090B]";
  if (ball.runs === 0) return "bg-zinc-700 text-zinc-200";
  return "bg-card text-white border border-white/15";
}

export function CommentaryFeed({ balls }: { balls: BallEvent[] }) {
  const ordered = [...balls].sort((a, b) => b.seq - a.seq);

  return (
    <div className="rounded-2xl border border-white/10 bg-surface overflow-hidden">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <Radio className="h-4 w-4 text-accent" />
          <h2 className="text-sm font-semibold text-white">Ball-by-Ball AI Commentary</h2>
        </div>
        <span className="text-xs text-zinc-400 tabular-nums">{balls.length} deliveries</span>
      </div>

      <div className="max-h-[520px] overflow-y-auto divide-y divide-white/5">
        {ordered.length === 0 ? (
          <div className="p-8 text-center text-sm text-zinc-400">
            Waiting for live deliveries from the simulator...
          </div>
        ) : (
          ordered.map((b) => (
            <div key={b.seq} className="animate-ball">
              {b.overCompleted && (
                <div className="flex items-center justify-between bg-accent/10 border-y border-accent/25 px-5 py-1.5 text-xs font-medium text-accent">
                  <span>End of Over {b.over + 1}</span>
                  <span className="tabular-nums">
                    {b.battingTeam} {b.totalRuns}/{b.totalWickets} ({b.oversDisplay} ov)
                  </span>
                </div>
              )}
              <div className="flex gap-3.5 px-5 py-3.5 hover:bg-card/40 transition">
                <div className="flex flex-col items-center gap-1 pt-0.5 shrink-0 w-12">
                  <span className="text-xs font-semibold tabular-nums text-zinc-400">
                    {b.over}.{b.ball}
                  </span>
                  <span
                    className={`inline-flex h-7 min-w-[1.75rem] items-center justify-center rounded-md px-1.5 text-[11px] font-bold tabular-nums ${badgeStyle(
                      b
                    )}`}
                  >
                    {b.label}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 text-xs text-zinc-400">
                    <span className="font-semibold text-zinc-200">{b.bowler}</span>
                    <span>to</span>
                    <span className="font-semibold text-zinc-200">{b.batter}</span>
                    {b.extraType && (
                      <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium uppercase text-amber-300">
                        {b.extraType}
                      </span>
                    )}
                    {b.wicket && (
                      <span className="rounded bg-red-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-red-300">
                        WICKET
                      </span>
                    )}
                    <span className="ml-auto text-[11px] text-zinc-500 tabular-nums">
                      #{b.seq}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-zinc-200 leading-relaxed">{b.commentary}</p>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
