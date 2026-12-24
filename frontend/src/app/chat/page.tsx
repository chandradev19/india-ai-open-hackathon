"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useMatchSocket } from "@/lib/useMatchSocket";
import type { ChatMessageItem } from "@/lib/types";
import { FanChatPanel } from "@/components/FanChatPanel";
import { MatchStatusBadge } from "@/components/MatchStatusBadge";
import { ArrowRight, MessageSquare } from "lucide-react";

export default function ChatPage() {
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);

  const handleChat = useCallback((msg: ChatMessageItem) => {
    setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
  }, []);

  const { status } = useMatchSocket({
    matchId: "demo",
    onBall: () => {},
    onChatMessage: handleChat,
  });

  useEffect(() => {
    api
      .getChat("demo")
      .then((res) => setMessages(res.messages))
      .catch(() => {});
  }, []);

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-electric flex items-center gap-1.5">
            <MessageSquare className="h-3.5 w-3.5" /> Real-Time Community
          </p>
          <h1 className="font-heading text-3xl sm:text-4xl font-extrabold text-white mt-1">
            Live Fan Chat
          </h1>
          <p className="text-sm text-silver mt-1">
            AI-moderated live discussion for the India vs Australia demo match. Max 5 messages / 10s.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <MatchStatusBadge status={status} />
          <Link
            href="/match/demo"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-surface px-4 py-2 text-xs font-semibold text-white hover:border-electric/40 transition"
          >
            Live Match <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <FanChatPanel matchId="demo" messages={messages} />
    </div>
  );
}
