"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { api, ApiError } from "@/lib/api";
import { Bot, Send, Sparkles } from "lucide-react";

const AiOrb3D = dynamic(
  () => import("@/components/AiOrb3D").then((m) => m.AiOrb3D),
  { ssr: false }
);

interface QaItem {
  id: number;
  question: string;
  answer: string;
  source: string;
}

const SUGGESTIONS = [
  "Who is the top scorer?",
  "How many wickets have fallen?",
  "What is the current run rate?",
  "Which bowler has taken the most wickets?",
];

export function AskMatchPanel({ matchId }: { matchId: string }) {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<QaItem[]>([]);
  const [error, setError] = useState("");

  const ask = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    setError("");
    setLoading(true);
    try {
      const res = await api.askMatch(matchId, trimmed);
      setItems((prev) => [
        ...prev,
        { id: Date.now(), question: res.question, answer: res.answer, source: res.source },
      ]);
      setQuestion("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not get an answer right now.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-surface flex flex-col h-[460px] overflow-hidden">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-accent" />
          <h2 className="text-sm font-semibold text-white">Ask the Match AI</h2>
        </div>
        <span className="text-[11px] text-accent font-medium">DB Grounded</span>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {items.length === 0 ? (
          <div className="space-y-3">
            <AiOrb3D size={72} />
            <div className="flex items-start gap-2.5 rounded-xl bg-card/70 border border-white/5 p-3.5 text-xs text-zinc-300">
              <Bot className="h-4 w-4 text-accent shrink-0 mt-0.5" />
              <p>
                Ask anything about the live match! Every answer is strictly grounded in stored
                PostgreSQL match statistics — I never invent numbers.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => ask(s)}
                  disabled={loading}
                  className="text-left rounded-xl border border-white/10 bg-card px-3.5 py-2 text-xs text-zinc-200 hover:border-accent/50 hover:bg-accent/10 transition"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          items.map((it) => (
            <div key={it.id} className="space-y-2">
              <div className="ml-8 rounded-xl bg-electric/15 border border-electric/30 px-3.5 py-2 text-sm text-white">
                {it.question}
              </div>
              <div className="mr-4 flex items-start gap-2 rounded-xl bg-card border border-white/10 px-3.5 py-2.5">
                <Bot className="h-4 w-4 text-accent shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-sm text-zinc-100 leading-relaxed">{it.answer}</p>
                  <p className="mt-1 text-[10px] uppercase tracking-wider text-zinc-500">
                    Source: {it.source === "gemini" ? "Gemini AI + DB" : "Database Stats Engine"}
                  </p>
                </div>
              </div>
            </div>
          ))
        )}
        {loading && (
          <div className="text-xs text-zinc-400 flex items-center gap-2 px-2">
            <span className="h-2 w-2 rounded-full bg-accent animate-pulse" />
            Checking live match stats...
          </div>
        )}
      </div>

      <div className="border-t border-white/10 p-3 bg-card/40">
        {error && <p className="mb-1.5 text-xs text-red-400">{error}</p>}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(question);
          }}
          className="flex gap-2"
        >
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Who is the top scorer?"
            maxLength={500}
            className="flex-1 rounded-xl border border-white/10 bg-[#08090B] px-3.5 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-accent focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="flex items-center justify-center rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-[#08090B] hover:bg-green-400 disabled:opacity-50 transition"
            aria-label="Ask AI"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
