"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { api } from "@/lib/api";
import type { MatchData } from "@/lib/types";
import { MatchStatusBadge } from "@/components/MatchStatusBadge";
import { ArrowRight, MapPin, Radio, Zap } from "lucide-react";

export default function LiveMatchesPage() {
  const [matches, setMatches] = useState<MatchData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const list = await api.getMatches();
        setMatches(list);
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
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent flex items-center gap-1.5">
            <Radio className="h-3.5 w-3.5" /> Match Hub
          </p>
          <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-white mt-1">
            Live Matches
          </h1>
          <p className="text-sm text-silver mt-1">
            Real-time WebSocket coverage powered by the continuous Krikbuzz simulator.
          </p>
        </div>
        <Link
          href="/leaderboard"
          className="rounded-xl border border-white/15 bg-surface px-4 py-2 text-sm font-medium text-white hover:border-accent/40 transition"
        >
          View Fan Leaderboard
        </Link>
      </div>

      {loading ? (
        <div className="grid gap-5 md:grid-cols-2">
          <div className="h-56 rounded-2xl glass-panel animate-pulse" />
        </div>
      ) : matches.length === 0 ? (
        <div className="rounded-2xl glass-panel p-10 text-center text-silver">
          No active matches found. Start the backend server to initialize the live demo match.
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {matches.map((m, i) => {
            const inn =
              m.innings.find((x) => x.innings_number === m.current_innings) || m.innings[0];
            return (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08, duration: 0.4 }}
              >
                <Link
                  href={`/match/${m.id}`}
                  className="block rounded-2xl glass-panel p-6 hover:border-accent/45 hover:shadow-lime transition group"
                >
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <MatchStatusBadge
                      status={m.status === "completed" ? "completed" : m.is_simulating ? "live" : "paused"}
                    />
                    <span className="font-score text-xs text-silver">
                      {m.format} • Match #{m.match_number} • Seq #{m.last_seq}
                    </span>
                  </div>

                  <p className="text-xs uppercase tracking-wider text-silver">{m.series}</p>
                  <h2 className="font-heading text-2xl font-bold text-white mt-1 group-hover:text-accent transition">
                    {m.title}
                  </h2>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
                    <MapPin className="h-3.5 w-3.5" /> {m.venue}
                  </p>

                  <div className="mt-5 rounded-xl bg-navy/80 border border-white/10 p-4 flex items-center justify-between">
                    <div>
                      <p className="text-xs text-silver">
                        {inn ? `${inn.batting_team} (Innings ${inn.innings_number})` : m.team_a}
                      </p>
                      <p className="font-score text-4xl font-bold text-white tabular-nums mt-0.5">
                        {inn ? `${inn.total_runs}/${inn.wickets}` : "0/0"}
                      </p>
                    </div>
                    <div className="text-right font-score">
                      <p className="text-base font-semibold text-slate-200 tabular-nums">
                        {inn ? `${inn.overs_display} ov` : "0.0 ov"}
                      </p>
                      <p className="text-xs text-accent font-medium mt-0.5">
                        CRR {inn ? inn.run_rate : "0.00"}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 text-slate-400">
                      <Zap className="h-3.5 w-3.5 text-accent" />
                      {m.is_simulating ? "Live 3s/ball simulation" : "Paused"}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-accent group-hover:translate-x-1 transition">
                      Enter Match Centre <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
