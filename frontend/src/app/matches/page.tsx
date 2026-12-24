"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import type { MatchData } from "@/lib/types";

export default function LiveMatchesPage() {
  const [matches, setMatches] = useState<MatchData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        setMatches(await api.getMatches());
      } catch {
        // ignore transient error
      } finally {
        setLoading(false);
      }
    };
    load();
    const timer = setInterval(load, 4000);
    return () => clearInterval(timer);
  }, []);

  return (
    <section className="flex flex-col gap-gutter-xl">
      <div className="flex flex-wrap items-end justify-between gap-gutter-md">
        <div>
          <span className="font-label text-label-sm text-primary uppercase">MATCH HUB</span>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface mt-1">
            Live Matches
          </h1>
        </div>
        <Link
          href="/leaderboard"
          className="px-gutter-md py-2 rounded-full bg-surface-container border border-outline-variant text-on-surface font-label text-label-md hover:border-primary transition-colors"
        >
          Fan Leaderboard
        </Link>
      </div>

      {loading ? (
        <div className="h-56 rounded-xl glass-surface border border-outline-variant animate-pulse" />
      ) : matches.length === 0 ? (
        <div className="glass-surface border border-outline-variant rounded-xl p-gutter-xl text-center text-on-surface-variant">
          No active matches found.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
          {matches.map((m) => {
            const inn =
              m.innings.find((x) => x.innings_number === m.current_innings) || m.innings[0];
            return (
              <Link
                key={m.id}
                href={`/match/${m.id}`}
                className="tap-spring glass-surface border border-outline-variant rounded-xl p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-lg hover:border-primary"
              >
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/40 font-label text-label-sm text-primary uppercase">
                    <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                    {m.status === "completed" ? "COMPLETED" : m.is_simulating ? "LIVE" : "PAUSED"}
                  </span>
                  <span className="font-mono text-mono-sm text-on-surface-variant">
                    {m.format} · Match #{m.match_number} · Seq #{m.last_seq}
                  </span>
                </div>

                <div>
                  <p className="font-label text-label-sm text-on-surface-variant uppercase">{m.series}</p>
                  <h2 className="font-display text-headline-md text-on-surface mt-1">{m.title}</h2>
                  <p className="font-body text-body-sm text-on-surface-variant mt-0.5">{m.venue}</p>
                </div>

                <div className="rounded-lg bg-surface-container-low/80 border border-outline-variant p-gutter-md flex items-center justify-between">
                  <div>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      {inn ? `${inn.batting_team} (Inn ${inn.innings_number})` : m.team_a}
                    </p>
                    <p className="font-mono text-display-md-mobile text-on-surface tabular-nums">
                      {inn ? `${inn.total_runs}/${inn.wickets}` : "0/0"}
                    </p>
                  </div>
                  <div className="text-right font-mono">
                    <p className="text-mono-md text-on-surface tabular-nums">
                      {inn ? `${inn.overs_display} ov` : "0.0 ov"}
                    </p>
                    <p className="text-mono-sm text-primary">CRR {inn ? inn.run_rate : "0.00"}</p>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
