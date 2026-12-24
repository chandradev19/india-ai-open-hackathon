"use client";

import Link from "next/link";
import { AskMatchPanel } from "@/components/AskMatchPanel";
import { ArrowRight, Sparkles } from "lucide-react";

export default function AskPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5" /> Grounded Match Intelligence
          </p>
          <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-white mt-1">
            Ask the Match AI
          </h1>
          <p className="text-sm text-silver mt-1">
            Powered by stored PostgreSQL statistics — never invents runs, wickets, or player numbers.
          </p>
        </div>
        <Link
          href="/match/demo"
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-surface px-4 py-2 text-xs font-semibold text-white hover:border-accent/40 transition"
        >
          Live Match <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <AskMatchPanel matchId="demo" />
    </div>
  );
}
