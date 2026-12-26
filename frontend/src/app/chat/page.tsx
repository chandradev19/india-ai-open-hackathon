"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useMatchSocket } from "@/lib/useMatchSocket";
import type { ChatMessageItem } from "@/lib/types";

const CHAT_AVATARS = [
  "/images/chat/image_1.png",
  "/images/chat/image_2.png",
  "/images/chat/image_3.png",
];

export default function FanChatPage() {
  const { user, token } = useAuth();
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  const handleChat = useCallback((msg: ChatMessageItem) => {
    setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
  }, []);

  const { status: socketStatus } = useMatchSocket({
    matchId: "demo",
    initialSince: -1,
    onBall: () => {},
    onChatMessage: handleChat,
  });

  useEffect(() => {
    api
      .getChat("demo")
      .then((res) => setMessages(res.messages))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !text.trim()) return;
    setError("");
    setSending(true);
    try {
      await api.postChat("demo", text.trim(), token);
      setText("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not send message.");
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="flex flex-col gap-gutter-xl">
      <div className="flex flex-wrap items-end justify-between gap-gutter-md">
        <div>
          <span className="font-label text-label-sm text-primary uppercase">
            IND VS AUS · LIVE MATCH ROOM
          </span>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface mt-1">
            Fan Chat
          </h1>
        </div>

        <div className="flex items-center gap-gutter-sm">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container border border-outline-variant font-mono text-mono-sm text-primary">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            {socketStatus === "live" ? "LIVE" : socketStatus.toUpperCase()}
          </span>
        </div>
      </div>

      {/* Chat Panel */}
      <div className="glass-surface border border-outline-variant rounded-xl p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-lg">
        <div className="flex flex-col gap-gutter-md max-h-[420px] overflow-y-auto pr-1">
          {loading ? (
            <p className="py-12 text-center font-body text-body-md text-on-surface-variant">
              Loading match room chat...
            </p>
          ) : messages.length === 0 ? (
            <p className="py-12 text-center font-body text-body-md text-on-surface-variant">
              Be the first fan to start the match conversation!
            </p>
          ) : (
            messages.map((m, idx) => (
              <div key={m.id} className="flex items-start gap-gutter-md">
                <img
                  src={CHAT_AVATARS[idx % CHAT_AVATARS.length]}
                  alt={m.username}
                  className="w-9 h-9 rounded-full object-cover border border-outline-variant shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-gutter-sm">
                    <span className="font-title text-title-md text-on-surface">{m.username}</span>
                    <span className="font-mono text-mono-sm text-on-surface-variant">
                      {new Date(m.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <p className="font-body text-body-md text-on-surface-variant mt-0.5 break-words">
                    {m.message}
                  </p>
                </div>
              </div>
            ))
          )}
          <div ref={bottomRef} />
        </div>

        <div className="pt-gutter-md border-t border-outline-variant flex flex-col gap-gutter-sm">
          {error && (
            <div className="rounded-md bg-error-container/70 border border-error px-gutter-md py-2 font-body text-body-sm text-on-error-container">
              {error}
            </div>
          )}

          {user ? (
            <form onSubmit={sendMessage} className="flex items-center gap-gutter-sm">
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Message the match room..."
                maxLength={500}
                className="flex-1 bg-surface-container-low border border-outline-variant rounded-full px-gutter-lg py-3 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary"
              />
              <button
                type="submit"
                disabled={sending || !text.trim()}
                className="tap-spring px-gutter-lg py-3 rounded-full bg-primary text-on-primary font-label text-label-md disabled:opacity-60"
              >
                {sending ? "..." : "Send"}
              </button>
            </form>
          ) : (
            <div className="text-center py-2 font-body text-body-md text-on-surface-variant">
              <Link href="/login" className="text-primary font-semibold hover:underline">
                Sign in
              </Link>{" "}
              to join the live fan chat.
            </div>
          )}

          <p className="font-body text-body-sm text-on-surface-variant">
            Protected by KRIKBUZZ Auto-Moderation · Respectful sports banter only (5 msgs / 10s).
          </p>
        </div>
      </div>
    </section>
  );
}
