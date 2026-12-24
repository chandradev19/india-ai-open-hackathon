"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { ChatMessageItem } from "@/lib/types";
import { MessageSquare, Send, ShieldAlert } from "lucide-react";

function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function FanChatPanel({
  matchId,
  messages,
}: {
  matchId: string;
  messages: ChatMessageItem[];
}) {
  const { user, token } = useAuth();
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !text.trim()) return;
    setError("");
    setSending(true);
    try {
      await api.postChat(matchId, text.trim(), token);
      setText("");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Failed to send message.");
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-surface flex flex-col h-[460px] overflow-hidden">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-electric" />
          <h2 className="text-sm font-semibold text-white">Live Fan Chat</h2>
        </div>
        <span className="text-[11px] text-zinc-400">AI Moderated • 5 msgs / 10s</span>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 ? (
          <div className="py-12 text-center text-sm text-zinc-400">
            Be the first fan to start the conversation!
          </div>
        ) : (
          messages.map((m) => (
            <div key={m.id} className="flex items-start gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-card border border-white/10 text-[11px] font-bold text-electric">
                {initials(m.username)}
              </div>
              <div className="min-w-0 flex-1 rounded-xl bg-card/80 border border-white/5 px-3 py-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white truncate">{m.username}</span>
                  <span className="text-[10px] text-zinc-500 shrink-0">
                    {new Date(m.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <p className="mt-0.5 text-sm text-zinc-200 break-words">{m.message}</p>
              </div>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      <div className="border-t border-white/10 p-3 bg-card/40">
        {error && (
          <div className="mb-2 flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-xs text-red-300">
            <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {user ? (
          <form onSubmit={send} className="flex gap-2">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Cheer for your team..."
              maxLength={500}
              className="flex-1 rounded-xl border border-white/10 bg-[#08090B] px-3.5 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-electric focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !text.trim()}
              className="flex items-center justify-center rounded-xl bg-electric px-4 py-2 text-sm font-semibold text-[#08090B] hover:bg-sky-300 disabled:opacity-50 transition"
              aria-label="Send chat message"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        ) : (
          <p className="text-center text-xs text-zinc-400 py-1">
            <Link href="/login" className="text-electric hover:underline font-medium">
              Login
            </Link>{" "}
            or{" "}
            <Link href="/signup" className="text-accent hover:underline font-medium">
              sign up
            </Link>{" "}
            to join live fan chat.
          </p>
        )}
      </div>
    </div>
  );
}
