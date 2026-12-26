"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import { useMatchSocket } from "@/lib/useMatchSocket";
import type { BallEvent, MatchData } from "@/lib/types";

function ballCircleClass(b: BallEvent) {
  if (b.wicket) return "bg-error text-on-error";
  if (b.batRuns === 6) return "bg-primary text-on-primary";
  if (b.batRuns === 4) return "bg-primary/10 border border-primary text-primary";
  if (b.runs === 0) return "bg-surface-container-high border border-outline-variant text-on-surface-variant";
  return "bg-surface-container-high border border-outline-variant text-on-surface";
}

export default function LiveMatchCentrePage() {
  const params = useParams();
  const matchId = (params?.id as string) || "demo";

  const [match, setMatch] = useState<MatchData | null>(null);
  const [balls, setBalls] = useState<BallEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [wicketAlerts, setWicketAlerts] = useState(false);
  const [wicketToast, setWicketToast] = useState<string | null>(null);
  const [inningsSummary, setInningsSummary] = useState<{ innings: number; highlights: string[] } | null>(null);

  const toggleWicketAlerts = async () => {
    if (!wicketAlerts && typeof window !== "undefined" && "Notification" in window) {
      if (Notification.permission === "default") {
        await Notification.requestPermission();
      }
    }
    setWicketAlerts((v) => !v);
  };

  const refreshMatch = useCallback(async () => {
    try {
      setMatch(await api.getMatch(matchId));
    } catch {
      // ignore transient error
    }
  }, [matchId]);

  const handleBall = useCallback(
    (ball: BallEvent) => {
      setBalls((prev) => {
        if (prev.some((b) => b.seq === ball.seq)) return prev;
        const next = [...prev, ball];
        return next.length > 150 ? next.slice(-150) : next;
      });
      if (ball.wicket) {
        const msg = `WICKET! ${ball.batter} dismissed by ${ball.bowler} (${ball.totalRuns}/${ball.totalWickets})`;
        setWicketToast(msg);
        setTimeout(() => setWicketToast(null), 5000);
        if (
          wicketAlerts &&
          typeof window !== "undefined" &&
          "Notification" in window &&
          Notification.permission === "granted"
        ) {
          new Notification("Krikbuzz Live · Wicket!", { body: msg });
        }
      }
      refreshMatch();
    },
    [refreshMatch, wicketAlerts]
  );

  const handleCommentaryUpdate = useCallback((seq: number, commentary: string) => {
    setBalls((prev) => prev.map((b) => (b.seq === seq ? { ...b, commentary } : b)));
  }, []);

  const handleInningsSummary = useCallback((innings: number, highlights: string[]) => {
    if (highlights.length > 0) {
      setInningsSummary({ innings, highlights });
    }
  }, []);

  const { status: socketStatus, setLastSeq } = useMatchSocket({
    matchId,
    enabled: !loading,
    onBall: handleBall,
    onCommentaryUpdate: handleCommentaryUpdate,
    onInningsSummary: handleInningsSummary,
    onMatchReset: () => {
      setInningsSummary(null);
      refreshMatch();
    },
    onMatchStatus: refreshMatch,
  });

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const [m, bRes] = await Promise.all([api.getMatch(matchId), api.getBalls(matchId, 0)]);
        if (!active) return;
        setMatch(m);
        setBalls(bRes.balls.slice(-150));
        setLastSeq(bRes.lastSeq);
      } catch {
        if (active) setError("Could not connect to Krikbuzz Live backend.");
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [matchId, setLastSeq]);

  if (loading) {
    return (
      <div className="flex flex-col gap-gutter-xl animate-pulse">
        <div className="h-56 rounded-xl glass-surface border border-outline-variant" />
        <div className="h-44 rounded-xl glass-surface border border-outline-variant" />
      </div>
    );
  }

  if (error || !match) {
    return (
      <div className="glass-surface border border-error rounded-xl p-gutter-xl text-center">
        <h1 className="font-display text-headline-md text-on-surface">Match Unavailable</h1>
        <p className="font-body text-body-md text-on-surface-variant mt-2">{error || "Match not found."}</p>
      </div>
    );
  }

  const currInn =
    match.innings.find((i) => i.innings_number === match.current_innings) || match.innings[0];
  const prevInn = match.innings.find((i) => i.innings_number !== match.current_innings);
  const progressPct = currInn
    ? Math.min(100, Math.round((currInn.legal_balls / (match.max_overs * 6)) * 1000) / 10)
    : 0;
  const lastSix = balls.slice(-6);
  const recentOrdered = [...balls].sort((a, b) => b.seq - a.seq);

  const activeBatters = match.batting_stats.filter(
    (b) => currInn && (b.name === currInn.striker || b.name === currInn.non_striker)
  );
  const activeBowler = match.bowling_stats.find(
    (bw) => currInn && bw.name === currInn.current_bowler
  );
  const nextOver = (match.next_predictable_over ?? 0) + 1;

  return (
    <section className="flex flex-col gap-gutter-xl">
      {/* Top Title & WebSocket Status Pill (Exact Stitch Spec) */}
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex flex-wrap items-center gap-gutter-md">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/40 font-label text-label-sm text-primary uppercase">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" aria-hidden="true" />
            <span>LIVE · {match.format}</span>
          </span>
          <h1 className="font-display text-display-md-mobile md:text-display-md text-on-surface">
            {match.team_a} vs {match.team_b}
          </h1>
          <span className="font-body text-body-md text-on-surface-variant">{match.venue}</span>
        </div>

        <div className="flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={toggleWicketAlerts}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border font-label text-label-sm transition-colors ${
              wicketAlerts
                ? "bg-primary text-on-primary border-primary"
                : "bg-surface-container-low border-outline-variant text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              {wicketAlerts ? "notifications_active" : "notifications"}
            </span>
            <span>{wicketAlerts ? "Wicket Alerts On" : "Wicket Alerts"}</span>
          </button>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container-low border border-outline-variant font-mono text-mono-sm text-on-surface">
            <span
              className={`w-2 h-2 rounded-full ${
                socketStatus === "live"
                  ? "bg-primary"
                  : socketStatus === "reconnecting"
                  ? "bg-tertiary"
                  : "bg-error"
              }`}
            />
            {socketStatus === "live"
              ? "WS CONNECTED · LIVE"
              : socketStatus === "reconnecting"
              ? "RECONNECTING"
              : "OFFLINE"}
          </span>
        </div>
      </div>

      {/* Sub-Navigation Pills */}
      {wicketToast && (
        <div className="rounded-xl bg-error-container/80 border border-error px-gutter-lg py-3 flex items-center justify-between">
          <span className="font-label text-label-md text-on-error-container">{wicketToast}</span>
        </div>
      )}

      {inningsSummary && (
        <div className="glass-surface border border-primary/50 rounded-xl p-gutter-lg flex flex-col gap-gutter-sm">
          <span className="font-label text-label-sm text-primary uppercase">
            AI INNINGS {inningsSummary.innings} SUMMARY · 3 HIGHLIGHTS
          </span>
          <ul className="list-disc list-inside space-y-1 font-body text-body-md text-on-surface">
            {inningsSummary.highlights.map((h, i) => (
              <li key={i}>{h}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-gutter-sm">
        <Link
          href={`/match/${matchId}`}
          className="px-4 py-2 rounded-full bg-primary text-on-primary font-label text-label-md"
        >
          Match Centre
        </Link>
        <Link
          href="/scorecard"
          className="px-4 py-2 rounded-full bg-surface-container border border-outline-variant text-on-surface-variant hover:text-on-surface font-label text-label-md transition-colors"
        >
          Full Scorecard
        </Link>
        <Link
          href="/predictions"
          className="px-4 py-2 rounded-full bg-surface-container border border-outline-variant text-on-surface-variant hover:text-on-surface font-label text-label-md transition-colors"
        >
          Predict Over {nextOver}
        </Link>
        <Link
          href="/chat"
          className="px-4 py-2 rounded-full bg-surface-container border border-outline-variant text-on-surface-variant hover:text-on-surface font-label text-label-md transition-colors"
        >
          Fan Chat
        </Link>
        <Link
          href="/ask"
          className="px-4 py-2 rounded-full bg-surface-container border border-outline-variant text-on-surface-variant hover:text-on-surface font-label text-label-md transition-colors"
        >
          Ask AI
        </Link>
      </div>

      {/* Broadcast Scoreboard Bento */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        <div className="lg:col-span-7 glass-surface border border-outline-variant rounded-xl p-gutter-lg md:p-gutter-xl flex flex-col justify-between gap-gutter-lg">
          {currInn && (
            <div className="flex items-center justify-between gap-gutter-md">
              <div className="flex items-center gap-gutter-md">
                <div className="w-12 h-12 rounded-full border-2 border-primary bg-surface-container-high flex items-center justify-center font-mono text-mono-md text-primary">
                  {currInn.batting_code}
                </div>
                <div>
                  <p className="font-headline text-headline-md text-on-surface">{currInn.batting_team}</p>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    Innings {currInn.innings_number}
                    {currInn.target !== null ? ` · Target ${currInn.target}` : ""}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-mono text-display-lg-mobile md:text-display-lg text-on-surface tabular-nums">
                  {currInn.total_runs}/{currInn.wickets}
                </p>
                <p className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                  {currInn.overs_display} overs · CRR {currInn.run_rate}
                </p>
              </div>
            </div>
          )}

          {prevInn ? (
            <div className="flex items-center justify-between gap-gutter-md opacity-80">
              <div className="flex items-center gap-gutter-md">
                <div className="w-10 h-10 rounded-full border border-outline-variant bg-surface-container flex items-center justify-center font-mono text-mono-sm text-on-surface-variant">
                  {prevInn.batting_code}
                </div>
                <div>
                  <p className="font-title text-title-md text-on-surface">{prevInn.batting_team}</p>
                  <p className="font-body text-body-sm text-on-surface-variant">1st Innings</p>
                </div>
              </div>
              <div className="text-right font-mono">
                <p className="text-headline-sm text-on-surface tabular-nums">
                  {prevInn.total_runs}/{prevInn.wickets}
                </p>
                <p className="text-mono-sm text-on-surface-variant tabular-nums">
                  {prevInn.overs_display} overs · CRR {prevInn.run_rate}
                </p>
              </div>
            </div>
          ) : (
            <p className="font-body text-body-sm text-on-surface-variant">{match.toss_info}</p>
          )}

          <div className="flex flex-col gap-gutter-xs pt-gutter-sm border-t border-outline-variant">
            <div className="flex items-center justify-between font-mono text-mono-sm">
              <span className="text-on-surface-variant uppercase">
                Innings Progress ({currInn?.overs_display || "0.0"} / {match.max_overs}.0 overs)
              </span>
              <span className="text-primary tabular-nums">{progressPct}%</span>
            </div>
            <div className="h-2 rounded-full bg-surface-container-low overflow-hidden">
              <div className="h-full bg-primary rounded-full transition-all duration-300" style={{ width: `${progressPct}%` }} />
            </div>
          </div>
        </div>

        {/* Right Telemetry + Last 6 Balls */}
        <div className="lg:col-span-5 glass-surface border border-outline-variant rounded-xl p-gutter-lg md:p-gutter-xl flex flex-col justify-between gap-gutter-lg">
          <div className="flex items-start justify-between gap-gutter-md">
            <div>
              <span className="font-label text-label-sm text-on-surface-variant uppercase">
                {currInn?.target ? "Required" : "Current Pace"}
              </span>
              <p className="font-headline text-headline-md text-primary mt-1">
                {currInn?.target
                  ? `${Math.max(0, currInn.target - currInn.total_runs)} runs from ${Math.max(
                      0,
                      match.max_overs * 6 - currInn.legal_balls
                    )} balls`
                  : `${currInn?.total_runs || 0} runs · ${currInn?.extras || 0} extras`}
              </p>
            </div>
            <div className="text-right">
              <span className="font-label text-label-sm text-on-surface-variant uppercase">CRR</span>
              <p className="font-mono text-headline-md text-on-surface tabular-nums mt-1">
                {currInn?.run_rate || "0.00"}
              </p>
            </div>
          </div>

          <div>
            <span className="font-label text-label-sm text-on-surface-variant uppercase">
              Recent Balls (Seq #{match.last_seq})
            </span>
            <div className="mt-gutter-sm flex flex-wrap items-center gap-gutter-sm">
              {lastSix.length === 0 ? (
                <span className="font-body text-body-sm text-on-surface-variant">
                  Waiting for next delivery...
                </span>
              ) : (
                lastSix.map((b) => (
                  <span
                    key={b.seq}
                    className={`w-9 h-9 rounded-full flex items-center justify-center font-mono text-mono-md tabular-nums ${ballCircleClass(
                      b
                    )}`}
                  >
                    {b.label}
                  </span>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Crease & Current Bowler */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        <div className="lg:col-span-7 glass-surface border border-outline-variant rounded-xl p-gutter-lg overflow-x-auto">
          <h2 className="font-headline text-headline-sm text-on-surface mb-gutter-md">At the Crease</h2>
          <table className="w-full text-left">
            <thead className="border-b border-outline-variant font-label text-label-sm text-on-surface-variant uppercase">
              <tr>
                <th className="py-2">Batter</th>
                <th className="py-2 text-right">R</th>
                <th className="py-2 text-right">B</th>
                <th className="py-2 text-right">4S</th>
                <th className="py-2 text-right">6S</th>
                <th className="py-2 text-right">SR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/60 font-body text-body-md">
              {[currInn?.striker, currInn?.non_striker].filter(Boolean).map((name, idx) => {
                const st = activeBatters.find((b) => b.name === name);
                return (
                  <tr key={name}>
                    <td className="py-3 font-medium text-on-surface">
                      {name} {idx === 0 && <span className="text-primary">*</span>}
                    </td>
                    <td className="py-3 text-right font-mono text-primary tabular-nums">{st?.runs ?? 0}</td>
                    <td className="py-3 text-right font-mono text-on-surface-variant tabular-nums">{st?.balls ?? 0}</td>
                    <td className="py-3 text-right font-mono text-on-surface-variant tabular-nums">{st?.fours ?? 0}</td>
                    <td className="py-3 text-right font-mono text-on-surface-variant tabular-nums">{st?.sixes ?? 0}</td>
                    <td className="py-3 text-right font-mono text-on-surface tabular-nums">{st?.strikeRate ?? 0}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="lg:col-span-5 glass-surface border border-outline-variant rounded-xl p-gutter-lg flex flex-col justify-between gap-gutter-md">
          <div>
            <h2 className="font-headline text-headline-sm text-on-surface mb-gutter-md">Current Bowler</h2>
            <div className="rounded-lg bg-surface-container-low/80 border border-outline-variant p-gutter-md flex items-center justify-between">
              <div>
                <p className="font-title text-title-md text-on-surface">{currInn?.current_bowler || "—"}</p>
                <p className="font-body text-body-sm text-on-surface-variant">Innings {currInn?.innings_number || 1}</p>
              </div>
              <div className="text-right font-mono">
                <p className="text-mono-lg text-on-surface tabular-nums">
                  {activeBowler
                    ? `${activeBowler.overs} - 0 - ${activeBowler.runs} - ${activeBowler.wickets}`
                    : "0.0 - 0 - 0 - 0"}
                </p>
                <p className="text-mono-sm text-on-surface-variant tabular-nums">
                  ECO {activeBowler?.economy ?? "0.00"}
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center justify-end">
            <Link
              href="/scorecard"
              className="font-label text-label-md text-primary hover:underline inline-flex items-center gap-1"
            >
              View Full Scorecard →
            </Link>
          </div>
        </div>
      </div>

      {/* Live Ball-by-Ball AI Commentary */}
      <div className="glass-surface border border-outline-variant rounded-xl p-gutter-lg">
        <div className="flex items-center justify-between mb-gutter-md">
          <h2 className="font-headline text-headline-sm text-on-surface">Live Ball-by-Ball Commentary</h2>
          <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
            {balls.length} deliveries
          </span>
        </div>
        <div className="max-h-[420px] overflow-y-auto divide-y divide-outline-variant/60">
          {recentOrdered.length === 0 ? (
            <p className="py-8 text-center font-body text-body-md text-on-surface-variant">
              Waiting for the next delivery...
            </p>
          ) : (
            recentOrdered.map((b) => (
              <div key={b.seq} className="py-3.5 flex items-start gap-gutter-md">
                <span className="font-mono text-mono-sm text-on-surface-variant w-10 pt-1 tabular-nums">
                  {b.over}.{b.ball}
                </span>
                <span
                  className={`w-8 h-8 shrink-0 rounded-full flex items-center justify-center font-mono text-mono-sm tabular-nums ${ballCircleClass(
                    b
                  )}`}
                >
                  {b.label}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-title text-title-md text-on-surface">
                    {b.bowler} to {b.batter}
                    {b.wicket ? " · OUT!" : b.batRuns === 6 ? " · SIX!" : b.batRuns === 4 ? " · FOUR!" : ""}
                  </p>
                  <p className="font-body text-body-md text-on-surface-variant mt-0.5">{b.commentary}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
