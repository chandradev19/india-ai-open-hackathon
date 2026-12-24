"use client";

import type { SocketStatus } from "@/lib/useMatchSocket";

export function MatchStatusBadge({
  status,
  label,
}: {
  status: SocketStatus | "live" | "completed" | "paused";
  label?: string;
}) {
  const styles: Record<string, { wrap: string; dot: string; text: string }> = {
    live: {
      wrap: "bg-accent/15 border-accent/40 text-accent",
      dot: "bg-accent live-dot",
      text: label || "LIVE",
    },
    connecting: {
      wrap: "bg-electric/15 border-electric/40 text-electric",
      dot: "bg-electric animate-pulse",
      text: label || "CONNECTING",
    },
    reconnecting: {
      wrap: "bg-amber-500/15 border-amber-500/40 text-amber-400",
      dot: "bg-amber-400 animate-pulse",
      text: label || "RECONNECTING",
    },
    paused: {
      wrap: "bg-zinc-500/15 border-zinc-500/40 text-zinc-300",
      dot: "bg-zinc-400",
      text: label || "PAUSED",
    },
    completed: {
      wrap: "bg-electric/15 border-electric/40 text-electric",
      dot: "bg-electric",
      text: label || "COMPLETED",
    },
    offline: {
      wrap: "bg-red-500/15 border-red-500/40 text-red-400",
      dot: "bg-red-400",
      text: label || "OFFLINE",
    },
  };

  const s = styles[status] || styles.offline;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wider ${s.wrap}`}
    >
      <span className={`h-2 w-2 rounded-full ${s.dot}`} />
      {s.text}
    </span>
  );
}
