"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import type { MatchData } from "@/lib/types";

export default function HomePage() {
  const [match, setMatch] = useState<MatchData | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const m = await api.getMatch("demo");
        setMatch(m);
      } catch {
        // backend may still be starting
      }
    };
    load();
    const timer = setInterval(load, 4000);
    return () => clearInterval(timer);
  }, []);

  const currInn =
    match?.innings.find((i) => i.innings_number === match.current_innings) ||
    match?.innings[0];

  const scoreStr = currInn ? `${currInn.total_runs}/${currInn.wickets}` : "0/0";
  const oversStr = currInn ? `${currInn.overs_display}` : "0.0";
  const nextOver = (match?.next_predictable_over ?? 0) + 1;
  const topScorer = match?.batting_stats?.[0];

  return (
    <section className="flex flex-col gap-gutter-xl">
      {/* Minimal iPhone-Grade Glass Hero (Exact Stitch Liquid Glass Spec) */}
      <div className="relative rounded-xl overflow-hidden border border-outline-variant min-h-[540px] flex items-center p-gutter-lg md:p-gutter-xl">
        <img
          src="/images/home/image_1.png"
          alt="Night cricket stadium under floodlights"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-surface via-surface/80 to-surface/25" />
        <div className="absolute inset-0 bg-gradient-to-t from-surface via-transparent to-surface/55" />

        <div className="relative z-10 w-full grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          <div className="lg:col-span-7 flex flex-col items-start gap-gutter-lg">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/40 font-label text-label-sm uppercase">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse" aria-hidden="true" />
              <span>
                LIVE · {match ? `${match.team_a_code} VS ${match.team_b_code}` : "IND VS AUS"} ·{" "}
                {match?.venue?.split(",")[0] || "MCG"}
              </span>
            </span>

            <h1 className="font-display text-display-xl-mobile md:text-display-xl text-on-surface text-balance">
              THE GAME NEVER STOPS.
            </h1>

            <p className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty">
              Watch every delivery, lock your over prediction, and glide between live match views with
              fluid glass precision.
            </p>

            <div className="flex flex-wrap items-center gap-gutter-md">
              <Link
                href="/match/demo"
                className="tap-spring inline-flex items-center gap-gutter-sm px-gutter-lg py-3.5 rounded-full bg-primary text-on-primary font-label text-label-lg uppercase"
              >
                <span>WATCH LIVE</span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_forward
                </span>
              </Link>
              <Link
                href="/predictions"
                className="tap-spring glass-surface inline-flex items-center gap-gutter-sm px-gutter-lg py-3.5 rounded-full border border-outline-variant text-on-surface font-label text-label-lg uppercase hover:border-primary"
              >
                <span>PREDICT OVER {nextOver}</span>
              </Link>
            </div>
          </div>

          {/* Floating Glass 3D Ball Card */}
          <div className="hidden lg:flex lg:col-span-5 justify-end">
            <div className="glass-surface border border-outline-variant rounded-xl p-gutter-lg flex flex-col items-center gap-gutter-md animate-float-ball">
              <img
                src="/images/home/image_2.png"
                alt="3D cricket ball"
                className="w-48 h-48 rounded-full object-cover border border-outline-variant"
              />
              <div className="flex items-center gap-gutter-sm">
                <span className="w-2 h-2 rounded-full bg-primary" aria-hidden="true" />
                <span className="font-mono text-mono-sm text-on-surface tabular-nums">
                  144.8 KM/H · SEAM 12°
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Minimal Glass Quick Bento */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
        <Link
          href="/match/demo"
          className="tap-spring glass-surface border border-outline-variant rounded-xl p-gutter-lg text-left flex flex-col gap-gutter-sm hover:border-primary"
        >
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm text-primary uppercase">Live Score</span>
            <span className="material-symbols-outlined text-title-lg text-primary" aria-hidden="true">
              live_tv
            </span>
          </div>
          <span className="font-mono text-display-md-mobile md:text-display-md text-on-surface tabular-nums">
            {scoreStr}
          </span>
          <span className="font-body text-body-md text-on-surface-variant">
            {currInn
              ? `${currInn.batting_team} · ${oversStr} overs · CRR ${currInn.run_rate}`
              : "Live WebSocket feed active"}
          </span>
        </Link>

        <Link
          href="/predictions"
          className="tap-spring glass-surface border border-outline-variant rounded-xl p-gutter-lg text-left flex flex-col gap-gutter-sm hover:border-primary"
        >
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm text-primary uppercase">
              Over {nextOver} Forecast
            </span>
            <span className="material-symbols-outlined text-title-lg text-primary" aria-hidden="true">
              bolt
            </span>
          </div>
          <span className="font-mono text-display-md-mobile md:text-display-md text-on-surface tabular-nums">
            +10 PTS
          </span>
          <span className="font-body text-body-md text-on-surface-variant">
            Tap to lock 6–10 runs before Over {nextOver} starts
          </span>
        </Link>

        <Link
          href="/ask"
          className="tap-spring glass-surface border border-outline-variant rounded-xl p-gutter-lg text-left flex flex-col gap-gutter-sm hover:border-primary"
        >
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm text-primary uppercase">Krikbuzz AI</span>
            <span className="material-symbols-outlined text-title-lg text-primary" aria-hidden="true">
              auto_awesome
            </span>
          </div>
          <span className="font-headline text-headline-md text-on-surface">Ask the Match</span>
          <span className="font-body text-body-md text-on-surface-variant">
            {topScorer
              ? `${topScorer.name} leads with ${topScorer.runs} (${topScorer.balls})`
              : "Grounded in live match telemetry"}
          </span>
        </Link>
      </div>
    </section>
  );
}
