"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { BallEvent, MatchData } from "@/lib/types";

export default function ScorecardPage() {
  const [match, setMatch] = useState<MatchData | null>(null);
  const [balls, setBalls] = useState<BallEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [offlineMode, setOfflineMode] = useState(false);
  const [activeInnings, setActiveInnings] = useState(1);
  const [filter, setFilter] = useState<"all" | "boundaries" | "wickets">("all");

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    const load = async () => {
      try {
        const [m, bRes] = await Promise.all([api.getMatch("demo"), api.getBalls("demo", 0)]);
        setMatch(m);
        setBalls(bRes.balls);
        setOfflineMode(false);
        localStorage.setItem("krikbuzz_offline_scorecard", JSON.stringify({ match: m, balls: bRes.balls.slice(-60) }));
      } catch {
        const cached = localStorage.getItem("krikbuzz_offline_scorecard");
        if (cached) {
          const parsed = JSON.parse(cached);
          setMatch(parsed.match);
          setBalls(parsed.balls || []);
          setOfflineMode(true);
        }
      } finally {
        setLoading(false);
      }
    };
    load();
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col gap-gutter-xl animate-pulse">
        <div className="h-24 rounded-xl glass-surface border border-outline-variant" />
        <div className="h-64 rounded-xl glass-surface border border-outline-variant" />
      </div>
    );
  }

  const inn = match?.innings.find((i) => i.innings_number === activeInnings) || match?.innings[0];
  const batters = match?.batting_stats.filter((b) => !inn || b.team === inn.batting_team) || [];
  const bowlers = match?.bowling_stats.filter((bw) => !inn || bw.team === inn.bowling_team) || [];

  const filteredBalls = [...balls]
    .filter((b) => b.innings === activeInnings)
    .filter((b) => {
      if (filter === "boundaries") return b.batRuns === 4 || b.batRuns === 6;
      if (filter === "wickets") return b.wicket;
      return true;
    })
    .sort((a, b) => b.seq - a.seq);

  return (
    <section className="flex flex-col gap-gutter-xl">
      <div className="flex flex-wrap items-end justify-between gap-gutter-md">
        <div>
          <span className="font-label text-label-sm text-primary uppercase">
            {match ? `${match.team_a_code} VS ${match.team_b_code} · ${match.format}` : "LIVE SCORECARD"}
            {offlineMode ? " · OFFLINE PWA SNAPSHOT" : ""}
          </span>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface mt-1">
            Match Scorecard
          </h1>
        </div>
        <div className="flex items-center gap-gutter-sm">
          {(match?.innings || []).map((i) => (
            <button
              key={i.innings_number}
              type="button"
              onClick={() => setActiveInnings(i.innings_number)}
              className={`px-4 py-2 rounded-full font-mono text-mono-sm transition-colors ${
                activeInnings === i.innings_number
                  ? "bg-primary text-on-primary"
                  : "bg-surface-container border border-outline-variant text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {i.batting_team} · {i.total_runs}/{i.wickets} ({i.overs_display})
            </button>
          ))}
        </div>
      </div>

      {/* Batting Table */}
      <div className="glass-surface border border-outline-variant rounded-xl p-gutter-lg overflow-x-auto">
        <div className="flex items-center justify-between mb-gutter-md">
          <h2 className="font-headline text-headline-sm text-on-surface">
            {inn?.batting_team || "Batting"} Innings
          </h2>
          <span className="font-mono text-mono-sm text-on-surface-variant">
            Extras: {inn?.extras ?? 0}
          </span>
        </div>
        <table className="w-full text-left">
          <thead className="border-b border-outline-variant font-label text-label-sm text-on-surface-variant uppercase">
            <tr>
              <th className="py-2">Batter</th>
              <th className="py-2">Status</th>
              <th className="py-2 text-right">R</th>
              <th className="py-2 text-right">B</th>
              <th className="py-2 text-right">4S</th>
              <th className="py-2 text-right">6S</th>
              <th className="py-2 text-right">SR</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/60 font-body text-body-md">
            {batters.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-6 text-center text-on-surface-variant">
                  No batting data recorded for this innings yet.
                </td>
              </tr>
            ) : (
              batters.map((b) => (
                <tr key={b.name}>
                  <td className="py-3 font-medium text-on-surface">{b.name}</td>
                  <td className={`py-3 text-body-sm ${b.out ? "text-on-surface-variant" : "text-primary"}`}>
                    {b.out ? "out" : "not out"}
                  </td>
                  <td className="py-3 text-right font-mono text-primary tabular-nums">{b.runs}</td>
                  <td className="py-3 text-right font-mono text-on-surface-variant tabular-nums">{b.balls}</td>
                  <td className="py-3 text-right font-mono text-on-surface-variant tabular-nums">{b.fours}</td>
                  <td className="py-3 text-right font-mono text-on-surface-variant tabular-nums">{b.sixes}</td>
                  <td className="py-3 text-right font-mono text-on-surface tabular-nums">{b.strikeRate}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Bowling Table */}
      <div className="glass-surface border border-outline-variant rounded-xl p-gutter-lg overflow-x-auto">
        <h2 className="font-headline text-headline-sm text-on-surface mb-gutter-md">
          {inn?.bowling_team || "Bowling"} Bowling
        </h2>
        <table className="w-full text-left">
          <thead className="border-b border-outline-variant font-label text-label-sm text-on-surface-variant uppercase">
            <tr>
              <th className="py-2">Bowler</th>
              <th className="py-2 text-right">O</th>
              <th className="py-2 text-right">R</th>
              <th className="py-2 text-right">W</th>
              <th className="py-2 text-right">ECO</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/60 font-body text-body-md">
            {bowlers.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-6 text-center text-on-surface-variant">
                  No bowling data recorded yet.
                </td>
              </tr>
            ) : (
              bowlers.map((bw) => (
                <tr key={bw.name}>
                  <td className="py-3 font-medium text-on-surface">{bw.name}</td>
                  <td className="py-3 text-right font-mono text-on-surface-variant tabular-nums">{bw.overs}</td>
                  <td className="py-3 text-right font-mono text-on-surface-variant tabular-nums">{bw.runs}</td>
                  <td className="py-3 text-right font-mono text-primary tabular-nums">{bw.wickets}</td>
                  <td className="py-3 text-right font-mono text-on-surface tabular-nums">{bw.economy}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Ball-by-Ball Commentary */}
      <div className="glass-surface border border-outline-variant rounded-xl p-gutter-lg">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md mb-gutter-md">
          <h2 className="font-headline text-headline-sm text-on-surface">Ball-by-Ball Commentary</h2>
          <div className="flex items-center gap-gutter-xs">
            {(["all", "boundaries", "wickets"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`px-3 py-1 rounded-full font-label text-label-md capitalize transition-colors ${
                  filter === f
                    ? "bg-primary text-on-primary"
                    : "bg-surface-container border border-outline-variant text-on-surface-variant"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
        <div className="max-h-96 overflow-y-auto divide-y divide-outline-variant/60">
          {filteredBalls.length === 0 ? (
            <p className="py-6 text-center text-on-surface-variant font-body text-body-md">
              No deliveries match this filter.
            </p>
          ) : (
            filteredBalls.map((b) => (
              <div key={b.seq} className="py-3 flex items-start gap-gutter-md">
                <span className="font-mono text-mono-sm text-on-surface-variant w-10 tabular-nums">
                  {b.over}.{b.ball}
                </span>
                <span className="w-8 h-8 shrink-0 rounded-full bg-surface-container-high border border-outline-variant flex items-center justify-center font-mono text-mono-sm text-primary">
                  {b.label}
                </span>
                <div>
                  <p className="font-title text-title-md text-on-surface">
                    {b.bowler} to {b.batter}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-variant mt-0.5">{b.commentary}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
