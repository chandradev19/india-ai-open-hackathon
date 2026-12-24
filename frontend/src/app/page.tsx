"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import type { MatchData } from "@/lib/types";
import { MatchStatusBadge } from "@/components/MatchStatusBadge";
import {
  Activity,
  ArrowRight,
  MessageSquare,
  Radio,
  Sparkles,
  Target,
  Trophy,
  Zap,
} from "lucide-react";

export default function LandingPage() {
  const [match, setMatch] = useState<MatchData | null>(null);
  const [health, setHealth] = useState<{ simulator_running: boolean; database: string } | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [matches, h] = await Promise.all([api.getMatches(), api.health()]);
        const demo = matches.find((m) => m.id === "demo") || matches[0] || null;
        setMatch(demo);
        setHealth(h);
      } catch {
        // backend may still be booting
      }
    };
    load();
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, []);

  const currInn = match?.innings.find((i) => i.innings_number === match.current_innings) || match?.innings[0];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 sm:py-16 space-y-14">
      {/* Hero Section */}
      <section className="grid gap-10 lg:grid-cols-12 items-center">
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3.5 py-1 text-xs font-semibold text-accent">
            <Radio className="h-3.5 w-3.5" />
            Real-Time WebSocket Engine • Demo Match Live 24/7
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.08]">
            Every Ball Live.
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent to-electric">
              Powered by AI.
            </span>
          </h1>

          <p className="max-w-xl text-base sm:text-lg text-zinc-400 leading-relaxed">
            Krikbuzz Live brings broadcast-grade live scoring, sequence-replayed WebSocket
            commentary, next-over prediction battles, AI-moderated fan chat, and grounded match Q&amp;A
            into one sleek sports-tech centre.
          </p>

          <div className="flex flex-wrap items-center gap-3.5">
            <Link
              href="/match/demo"
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-6 py-3 text-sm font-bold text-[#08090B] hover:bg-green-400 transition shadow-lg shadow-accent/20"
            >
              Watch Live Demo Match
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-card px-6 py-3 text-sm font-semibold text-white hover:border-white/30 transition"
            >
              Create Fan Account
            </Link>
          </div>
        </div>

        {/* Featured Match Card */}
        <div className="lg:col-span-5">
          <Link
            href="/match/demo"
            className="block rounded-2xl border border-white/10 bg-surface p-6 shadow-2xl shadow-black/40 hover:border-accent/40 transition group"
          >
            <div className="flex items-center justify-between mb-4">
              <MatchStatusBadge status={match?.status === "completed" ? "completed" : "live"} />
              <span className="text-xs text-zinc-400">
                {match ? `Seq #${match.last_seq}` : "Connecting..."}
              </span>
            </div>

            <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">
              {match?.series || "Krikbuzz Live Champions Trophy"}
            </p>
            <h2 className="mt-1 text-xl font-bold text-white group-hover:text-accent transition">
              {match?.title || "India vs Australia – Live T20"}
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              {match?.venue || "M. Chinnaswamy Stadium, Bengaluru"}
            </p>

            <div className="mt-5 rounded-xl bg-card border border-white/10 p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-zinc-400">
                  {currInn ? `${currInn.batting_team} (Inn ${currInn.innings_number})` : "India (Inn 1)"}
                </p>
                <p className="text-3xl font-extrabold tabular-nums text-white mt-0.5">
                  {currInn ? `${currInn.total_runs}/${currInn.wickets}` : "0/0"}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold tabular-nums text-zinc-200">
                  {currInn ? `${currInn.overs_display} ov` : "0.0 ov"}
                </p>
                <p className="text-xs text-electric font-medium mt-0.5">
                  CRR {currInn ? currInn.run_rate : "0.00"}
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between text-xs text-zinc-400">
              <span className="flex items-center gap-1.5">
                <Zap className="h-3.5 w-3.5 text-accent" />
                {health?.simulator_running ? "Simulator Active (3s/ball)" : "Auto-replay Ready"}
              </span>
              <span className="text-accent font-semibold group-hover:translate-x-0.5 transition inline-flex items-center gap-1">
                Open Centre <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </Link>
        </div>
      </section>

      {/* Platform Stats */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Delivery Cadence", value: "3 sec", sub: "Continuous demo feed" },
          { label: "Replay Guarantee", value: "Seq-Based", sub: "Zero missed balls" },
          { label: "Prediction Bonus", value: "10 / 3 pts", sub: "Exact / adjacent bucket" },
          { label: "Chat Moderation", value: "AI Guard", sub: "HTTP 422 auto-block" },
        ].map((st) => (
          <div key={st.label} className="rounded-2xl border border-white/10 bg-surface p-5">
            <p className="text-xs uppercase tracking-wider text-zinc-400">{st.label}</p>
            <p className="mt-1.5 text-2xl font-extrabold text-white">{st.value}</p>
            <p className="mt-0.5 text-xs text-zinc-500">{st.sub}</p>
          </div>
        ))}
      </section>

      {/* Features Grid */}
      <section className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-white">Built for Broadcast-Grade Interaction</h2>
          <p className="text-sm text-zinc-400 mt-1">
            Every feature runs live against FastAPI, PostgreSQL, WebSockets, and Gemini AI.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: Activity,
              title: "Live Ball-by-Ball Feed",
              desc: "Ordered WebSocket streaming with automatic reconnect and sequence-based replay.",
              color: "text-accent",
            },
            {
              icon: Target,
              title: "Next-Over Predictions",
              desc: "Pick 0–5, 6–10, or 11+ runs. Locked on over start and scored automatically.",
              color: "text-electric",
            },
            {
              icon: Trophy,
              title: "Realtime Leaderboard",
              desc: "Live global fan rankings updated the instant an over concludes.",
              color: "text-amber-400",
            },
            {
              icon: MessageSquare,
              title: "Moderated Fan Chat",
              desc: "Match-specific chat with 5 msgs / 10s rate limits and AI abuse blocking.",
              color: "text-electric",
            },
            {
              icon: Sparkles,
              title: "Ask the Match AI",
              desc: "Strictly grounded Q&A backed by PostgreSQL match statistics—never hallucinates.",
              color: "text-accent",
            },
            {
              icon: Radio,
              title: "Admin Control Room",
              desc: "Role-protected dashboard to start, pause, step, reset, and monitor the match.",
              color: "text-zinc-200",
            },
          ].map((f) => (
            <div
              key={f.title}
              className="rounded-2xl border border-white/10 bg-surface p-5 hover:border-white/20 transition"
            >
              <f.icon className={`h-5 w-5 ${f.color}`} />
              <h3 className="mt-3 text-base font-semibold text-white">{f.title}</h3>
              <p className="mt-1.5 text-sm text-zinc-400 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
