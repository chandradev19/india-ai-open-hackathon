"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Pause, Play, RotateCcw, Shield, StepForward, Users } from "lucide-react";

type Overview = Awaited<ReturnType<typeof api.adminOverview>>;

export default function AdminDashboardPage() {
  const { user, token, loading: authLoading } = useAuth();
  const [data, setData] = useState<Overview | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!token || user?.role !== "admin") return;
    try {
      const ov = await api.adminOverview(token);
      setData(ov);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load admin overview.");
    }
  }, [token, user]);

  useEffect(() => {
    load();
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, [load]);

  const control = async (action: "start" | "pause" | "step" | "reset", count = 1) => {
    if (!token) return;
    setBusy(true);
    setToast("");
    setError("");
    try {
      const res = await api.simulate("demo", action, count, token);
      setToast(res.message);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  };

  if (authLoading) {
    return <div className="mx-auto max-w-5xl px-4 py-16 text-center text-zinc-400">Loading...</div>;
  }

  if (!user || user.role !== "admin") {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="rounded-2xl border border-white/10 bg-surface p-8 space-y-3">
          <Shield className="mx-auto h-8 w-8 text-electric" />
          <h1 className="text-xl font-bold text-white">Admin Access Required</h1>
          <p className="text-sm text-zinc-400">
            This control room is restricted to authenticated admin accounts.
          </p>
          <Link
            href="/login"
            className="inline-block mt-2 rounded-xl bg-accent px-5 py-2 text-sm font-semibold text-[#08090B]"
          >
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  const demo = data?.matches.find((m) => m.id === "demo");

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Shield className="h-5 w-5 text-electric" />
            Admin Control Centre
          </h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            Manage the live `demo` match simulator, monitor users, and review moderated chat.
          </p>
        </div>
        <Link
          href="/match/demo"
          className="rounded-xl border border-white/15 bg-card px-4 py-2 text-sm font-medium text-white hover:border-accent/50 transition"
        >
          View Live Match
        </Link>
      </div>

      {/* Stat Cards */}
      {data && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: "Total Balls", value: String(data.stats.total_balls) },
            { label: "Users", value: String(data.stats.total_users) },
            { label: "Predictions", value: String(data.stats.total_predictions) },
            { label: "Blocked Chats", value: String(data.stats.blocked_messages) },
            { label: "WS Clients", value: String(data.stats.active_ws_connections) },
            { label: "Simulator", value: demo?.is_simulating ? "Running" : "Paused" },
          ].map((s) => (
            <div key={s.label} className="rounded-xl border border-white/10 bg-surface p-4">
              <p className="text-[11px] uppercase tracking-wider text-zinc-400">{s.label}</p>
              <p className="mt-1 text-xl font-bold text-white tabular-nums">{s.value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Simulator Controls */}
      <section className="rounded-2xl border border-white/10 bg-surface p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-white">Demo Match Simulator Controls</h2>
            <p className="text-xs text-zinc-400">
              Match # {demo?.match_number ?? 1} • Innings {demo?.current_innings ?? 1} • Seq #
              {demo?.last_seq ?? 0}
            </p>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold border ${
              demo?.is_simulating
                ? "border-accent/40 bg-accent/15 text-accent"
                : "border-zinc-500/40 bg-zinc-500/15 text-zinc-300"
            }`}
          >
            {demo?.is_simulating ? "AUTO-SIMULATING" : "PAUSED"}
          </span>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            disabled={busy}
            onClick={() => control("start")}
            className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-[#08090B] hover:bg-green-400 disabled:opacity-50"
          >
            <Play className="h-4 w-4" /> Start
          </button>
          <button
            disabled={busy}
            onClick={() => control("pause")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-card px-4 py-2 text-sm font-semibold text-white hover:bg-white/10 disabled:opacity-50"
          >
            <Pause className="h-4 w-4" /> Pause
          </button>
          <button
            disabled={busy}
            onClick={() => control("step", 1)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-electric px-4 py-2 text-sm font-semibold text-[#08090B] hover:bg-sky-300 disabled:opacity-50"
          >
            <StepForward className="h-4 w-4" /> Step 1 Ball
          </button>
          <button
            disabled={busy}
            onClick={() => control("step", 6)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-electric/40 bg-electric/15 px-4 py-2 text-sm font-semibold text-electric hover:bg-electric/25 disabled:opacity-50"
          >
            <StepForward className="h-4 w-4" /> Simulate 1 Over
          </button>
          <button
            disabled={busy}
            onClick={() => control("reset")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2 text-sm font-semibold text-red-300 hover:bg-red-500/20 disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" /> Reset Match
          </button>
        </div>

        {toast && <p className="text-xs text-accent">{toast}</p>}
        {error && <p className="text-xs text-red-400">{error}</p>}
      </section>

      {/* Users & Chat Moderation Tables */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-surface overflow-hidden">
          <div className="flex items-center gap-2 border-b border-white/10 px-5 py-3.5 text-sm font-semibold text-white">
            <Users className="h-4 w-4 text-accent" /> Registered Users
          </div>
          <div className="max-h-80 overflow-y-auto">
            <table className="w-full text-xs">
              <thead className="bg-card/60 text-zinc-400">
                <tr>
                  <th className="px-4 py-2 text-left">Name</th>
                  <th className="px-4 py-2 text-left">Email</th>
                  <th className="px-4 py-2 text-right">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {data?.users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-2 font-medium text-white">{u.name}</td>
                    <td className="px-4 py-2 text-zinc-400">{u.email}</td>
                    <td className="px-4 py-2 text-right uppercase text-[10px] text-electric">
                      {u.role}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-surface overflow-hidden">
          <div className="border-b border-white/10 px-5 py-3.5 text-sm font-semibold text-white">
            Recent Chat &amp; Moderation Log
          </div>
          <div className="max-h-80 overflow-y-auto divide-y divide-white/5">
            {!data || data.recent_chat.length === 0 ? (
              <p className="p-6 text-center text-xs text-zinc-400">No chat messages yet.</p>
            ) : (
              data.recent_chat.map((c) => (
                <div key={c.id} className="px-4 py-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-white">{c.username}</span>
                    {c.is_blocked ? (
                      <span className="rounded bg-red-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-red-300">
                        BLOCKED
                      </span>
                    ) : (
                      <span className="rounded bg-accent/15 px-1.5 py-0.5 text-[10px] text-accent">
                        OK
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-zinc-300">{c.message}</p>
                  {c.moderation_reason && (
                    <p className="mt-0.5 text-[10px] text-red-400">{c.moderation_reason}</p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
