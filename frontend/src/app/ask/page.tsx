"use client";

import { useState } from "react";
import { api, ApiError } from "@/lib/api";

interface QaTurn {
  id: number;
  question: string;
  answer: string;
  source: string;
}

const PROMPTS = [
  "Who is the top scorer?",
  "What happened in the last over?",
  "What is the current run rate?",
];

export default function AskAiPage() {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [turns, setTurns] = useState<QaTurn[]>([]);
  const [error, setError] = useState("");

  const startVoice = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;
    if (!SpeechRec) {
      setError("Voice input is not supported in this browser.");
      return;
    }
    const rec = new SpeechRec() as {
      lang: string;
      interimResults: boolean;
      onstart: () => void;
      onend: () => void;
      onerror: () => void;
      onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      start: () => void;
    };
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.onstart = () => setListening(true);
    rec.onend = () => setListening(false);
    rec.onerror = () => {
      setListening(false);
      setError("Could not capture voice input.");
    };
    rec.onresult = (e) => {
      const spoken = e.results?.[0]?.[0]?.transcript || "";
      if (spoken) {
        setQuestion(spoken);
        ask(spoken);
      }
    };
    rec.start();
  };

  const ask = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    setError("");
    setLoading(true);
    try {
      const res = await api.askMatch("demo", trimmed);
      setTurns((prev) => [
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
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
      {/* Left Orb Showcase (Exact Stitch Spec) */}
      <div className="lg:col-span-4 glass-surface border border-outline-variant rounded-xl p-gutter-xl flex flex-col items-center text-center gap-gutter-md">
        <img
          src="/images/ask/image_1.png"
          alt="Krikbuzz AI Orb"
          className="w-44 h-44 rounded-xl object-cover border border-outline-variant"
        />
        <span className="font-label text-label-sm text-primary uppercase">
          GROUNDED IN LIVE TELEMETRY
        </span>
        <h1 className="font-display text-headline-lg text-on-surface">KRIKBUZZ AI</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Connected to live PostgreSQL match data. Ask anything about tactics, run rates, or player stats.
        </p>
      </div>

      {/* Right Chat Interface */}
      <div className="lg:col-span-8 glass-surface border border-outline-variant rounded-xl p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-lg min-h-[480px]">
        <div className="flex flex-wrap gap-gutter-sm">
          {PROMPTS.map((p) => (
            <button
              key={p}
              type="button"
              disabled={loading}
              onClick={() => ask(p)}
              className="tap-spring px-3.5 py-1.5 rounded-full bg-surface-container-high border border-outline-variant hover:border-primary font-body text-body-sm text-on-surface transition-colors"
            >
              {p}
            </button>
          ))}
        </div>

        <div className="flex-1 flex flex-col gap-gutter-md overflow-y-auto max-h-80">
          {turns.length === 0 ? (
            <div className="bg-surface-container-low/80 border border-outline-variant rounded-xl p-gutter-lg">
              <p className="font-body text-body-md text-on-surface-variant">
                Tap a prompt above or ask your own question. Every answer is strictly grounded in stored match data.
              </p>
            </div>
          ) : (
            turns.map((t) => (
              <div key={t.id} className="flex flex-col gap-gutter-sm">
                <div className="self-end px-gutter-md py-2 rounded-full bg-primary/15 border border-primary/50 font-body text-body-md text-on-surface">
                  {t.question}
                </div>
                <div className="bg-surface-container-low/80 border border-outline-variant rounded-xl p-gutter-lg">
                  <p className="font-body text-body-md text-on-surface">{t.answer}</p>
                </div>
              </div>
            ))
          )}
          {loading && (
            <p className="font-mono text-mono-sm text-primary">Querying live match database...</p>
          )}
        </div>

        {error && <p className="font-body text-body-sm text-error">{error}</p>}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(question);
          }}
          className="flex items-center gap-gutter-sm pt-gutter-sm border-t border-outline-variant"
        >
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask KRIKBUZZ AI about this match..."
            maxLength={500}
            className="flex-1 bg-surface-container-low border border-outline-variant rounded-full px-gutter-lg py-3 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary"
          />
          <button
            type="button"
            onClick={startVoice}
            aria-label="Voice Ask the Match"
            className={`tap-spring w-11 h-11 rounded-full border flex items-center justify-center transition-colors ${
              listening
                ? "bg-error text-on-error border-error animate-pulse"
                : "bg-surface-container border-outline-variant text-on-surface-variant hover:text-primary"
            }`}
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              {listening ? "mic_off" : "mic"}
            </span>
          </button>
          <button
            type="submit"
            disabled={loading || !question.trim()}
            aria-label="Send question"
            className="tap-spring w-11 h-11 rounded-full bg-primary text-on-primary flex items-center justify-center disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              arrow_upward
            </span>
          </button>
        </form>
      </div>
    </section>
  );
}
