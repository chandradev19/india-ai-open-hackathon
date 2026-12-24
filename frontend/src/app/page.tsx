"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import gsap from "gsap";
import { api } from "@/lib/api";
import type { LeaderboardEntry, MatchData } from "@/lib/types";
import { MatchStatusBadge } from "@/components/MatchStatusBadge";
import {
  ArrowRight,
  Eye,
  Radio,
  Sparkles,
  Target,
  Trophy,
  Zap,
} from "lucide-react";

const CricketBall3D = dynamic(
  () => import("@/components/CricketBall3D").then((m) => m.CricketBall3D),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[320px] sm:h-[380px] lg:h-[430px] flex items-center justify-center">
        <div className="h-44 w-44 rounded-full border border-accent/25 bg-accent/5 animate-pulse" />
      </div>
    ),
  }
);

const AiOrb3D = dynamic(
  () => import("@/components/AiOrb3D").then((m) => m.AiOrb3D),
  { ssr: false }
);

export default function HomePage() {
  const heroRef = useRef<HTMLDivElement>(null);
  const [match, setMatch] = useState<MatchData | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.from(".hero-reveal", {
        y: 28,
        opacity: 0,
        duration: 0.75,
        stagger: 0.1,
        ease: "power3.out",
      });
    }, heroRef);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        const [matches, lb] = await Promise.all([
          api.getMatches(),
          api.getLeaderboard("demo"),
        ]);
        const demo = matches.find((m) => m.id === "demo") || matches[0] || null;
        setMatch(demo);
        setLeaderboard(lb.entries.slice(0, 5));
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

  return (
    <div className="overflow-hidden">
      {/* HERO SECTION */}
      <section
        ref={heroRef}
        className="relative mx-auto max-w-7xl px-4 sm:px-6 pt-12 pb-16 lg:pt-16 lg:pb-24"
      >
        <div className="grid gap-10 lg:grid-cols-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="hero-reveal inline-flex items-center gap-2 rounded-full border border-accent/35 bg-accent/10 px-4 py-1.5 text-xs font-semibold text-accent">
              <Radio className="h-3.5 w-3.5" />
              AI-POWERED REAL-TIME CRICKET MATCH CENTRE
            </div>

            <h1 className="hero-reveal font-heading text-5xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.03]">
              <span className="metallic-text">THE GAME</span>
              <br />
              <span className="text-accent">NEVER STOPS.</span>
            </h1>

            <p className="hero-reveal max-w-xl text-base sm:text-lg text-silver leading-relaxed">
              Watch every delivery live over native WebSockets, predict runs in the next over,
              climb the fan leaderboard, and interrogate live match statistics with Krikbuzz AI.
            </p>

            <div className="hero-reveal flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                href="/matches"
                className="inline-flex items-center gap-2 rounded-xl bg-accent px-6 py-3.5 text-sm font-bold text-[#06080F] hover:bg-lime-300 transition shadow-lime"
              >
                Explore Live Matches
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/match/demo"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-surface px-6 py-3.5 text-sm font-semibold text-white hover:border-accent/45 transition"
              >
                Watch Demo Live
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 relative">
            <div className="pointer-events-none absolute inset-0 rounded-full bg-accent/10 blur-3xl" />
            <CricketBall3D />
          </div>
        </div>
      </section>

      {/* LIVE MATCH PREVIEW */}
      <motion.section
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.55 }}
        className="mx-auto max-w-7xl px-4 sm:px-6 pb-20"
      >
        <Link
          href="/match/demo"
          className="block rounded-3xl glass-panel p-6 sm:p-8 hover:border-accent/45 hover:shadow-lime transition group"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-white/10">
            <div className="flex items-center gap-3">
              <MatchStatusBadge status={match?.status === "completed" ? "completed" : "live"} />
              <span className="text-xs uppercase tracking-wider text-silver">
                {match?.series || "Krikbuzz Live Champions Trophy"}
              </span>
            </div>
            <span className="font-score text-xs text-silver flex items-center gap-1.5">
              <Zap className="h-3.5 w-3.5 text-accent" />
              Seq #{match?.last_seq ?? 0} • 3s/ball live feed
            </span>
          </div>

          <div className="mt-6 grid gap-6 md:grid-cols-12 items-center">
            <div className="md:col-span-7">
              <h2 className="font-heading text-2xl sm:text-3xl font-bold text-white group-hover:text-accent transition">
                {match?.title || "India vs Australia – Live T20"}
              </h2>
              <p className="text-sm text-silver mt-1">
                {match?.venue || "M. Chinnaswamy Stadium, Bengaluru"}
              </p>
            </div>
            <div className="md:col-span-5 flex items-center justify-between md:justify-end gap-6 font-score">
              <div className="text-left md:text-right">
                <p className="text-xs uppercase tracking-wider text-accent">
                  {currInn ? currInn.batting_team : "India"}
                </p>
                <p className="text-4xl sm:text-5xl font-extrabold tabular-nums text-white">
                  {currInn ? `${currInn.total_runs}/${currInn.wickets}` : "0/0"}
                </p>
                <p className="text-xs text-silver mt-1">
                  {currInn ? `${currInn.overs_display} ov • CRR ${currInn.run_rate}` : "0.0 ov"}
                </p>
              </div>
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-[#06080F] group-hover:translate-x-1 transition">
                <ArrowRight className="h-5 w-5" />
              </span>
            </div>
          </div>
        </Link>
      </motion.section>

      {/* WATCH • PREDICT • COMPETE */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 pb-20 space-y-8">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-accent">
            Built for Fans
          </p>
          <h2 className="font-heading text-3xl sm:text-4xl font-extrabold text-white mt-2">
            Watch. Predict. Compete.
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              icon: Eye,
              title: "Watch Live",
              desc: "Sub-second WebSocket deliveries with automatic sequence replay so you never miss a ball.",
              accent: "text-accent",
            },
            {
              icon: Target,
              title: "Predict Overs",
              desc: "Pick 0–5, 6–10, or 11+ runs before the over begins. Backend-locked with automatic scoring.",
              accent: "text-electric",
            },
            {
              icon: Trophy,
              title: "Compete Globally",
              desc: "Earn 10 points for exact hits and 3 for adjacent buckets. Rise up the animated podium.",
              accent: "text-amber-400",
            },
          ].map((item, idx) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ delay: idx * 0.1, duration: 0.45 }}
              className="rounded-2xl glass-panel p-7 hover:border-white/25 transition"
            >
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-card border border-white/10">
                <item.icon className={`h-6 w-6 ${item.accent}`} />
              </span>
              <h3 className="font-heading text-xl font-bold text-white mt-5">{item.title}</h3>
              <p className="text-sm text-silver mt-2 leading-relaxed">{item.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* LEADERBOARD PREVIEW + AI INTRO */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 pb-20 grid gap-6 lg:grid-cols-12">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5 }}
          className="lg:col-span-6 rounded-3xl glass-panel p-7 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-accent" />
                <h2 className="font-heading text-xl font-bold text-white">Leaderboard Preview</h2>
              </div>
              <Link href="/leaderboard" className="text-xs font-semibold text-accent hover:underline">
                Full Rankings →
              </Link>
            </div>
            {leaderboard.length === 0 ? (
              <p className="text-sm text-silver py-6">
                No ranked fans yet. Lock in the first prediction and take the #1 spot!
              </p>
            ) : (
              <div className="space-y-2.5">
                {leaderboard.map((e) => (
                  <div
                    key={e.userId}
                    className="flex items-center justify-between rounded-xl bg-navy/80 border border-white/5 px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-score text-sm font-bold text-accent w-7">
                        #{e.rank}
                      </span>
                      <span className="font-medium text-white text-sm">{e.username}</span>
                    </div>
                    <span className="font-score text-sm font-bold text-slate-200 tabular-nums">
                      {e.totalPoints} pts
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5 }}
          className="lg:col-span-6 rounded-3xl glass-panel p-7 border-accent/20 flex flex-col items-center text-center justify-center space-y-4"
        >
          <AiOrb3D size={108} />
          <div className="inline-flex items-center gap-1.5 rounded-full bg-electric/15 border border-electric/30 px-3 py-1 text-[11px] font-semibold text-electric">
            <Sparkles className="h-3.5 w-3.5" /> KRIKBUZZ AI
          </div>
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-white">
            Ask the Match Anything.
          </h2>
          <p className="text-sm text-silver max-w-md leading-relaxed">
            Strictly grounded in live PostgreSQL match data. Ask about the top scorer, current run
            rate, wickets fallen, or bowling spells—zero hallucinated numbers.
          </p>
          <Link
            href="/match/demo"
            className="inline-flex items-center gap-2 rounded-xl border border-accent/40 bg-accent/10 px-5 py-2.5 text-sm font-semibold text-accent hover:bg-accent/20 transition"
          >
            Try Ask the Match AI <ArrowRight className="h-4 w-4" />
          </Link>
        </motion.div>
      </section>

      {/* FINAL CTA */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 pb-20">
        <div className="rounded-3xl border border-accent/30 bg-gradient-to-br from-navy via-surface to-card p-10 sm:p-14 text-center space-y-5 shadow-navy">
          <h2 className="font-heading text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
            Ready to Call the Next Over?
          </h2>
          <p className="text-silver max-w-xl mx-auto text-sm sm:text-base">
            Join the live match centre, chat with fans under AI moderation, and battle for the top
            of the leaderboard.
          </p>
          <div className="flex flex-wrap justify-center gap-3.5 pt-2">
            <Link
              href="/signup"
              className="rounded-xl bg-accent px-7 py-3.5 text-sm font-bold text-[#06080F] hover:bg-lime-300 transition shadow-lime"
            >
              Create Free Fan Account
            </Link>
            <Link
              href="/match/demo"
              className="rounded-xl border border-white/20 px-7 py-3.5 text-sm font-semibold text-white hover:border-white/40 transition"
            >
              Enter Live Match
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
