"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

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
      setData(await api.adminOverview(token));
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
    return (
      <div className="glass-surface border border-outline-variant rounded-xl p-gutter-xl text-center text-on-surface-variant">
        Loading admin control centre...
      </div>
    );
  }

  if (!user || user.role !== "admin") {
    return (
      <div className="glass-surface border border-outline-variant rounded-xl p-gutter-xl text-center flex flex-col items-center gap-gutter-md max-w-md mx-auto">
        <h1 className="font-display text-headline-md text-on-surface">Admin Access Required</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          This control room is restricted to authenticated admin accounts.
        </p>
        <Link
          href="/login"
          className="px-gutter-lg py-2.5 rounded-full bg-primary text-on-primary font-label text-label-md uppercase"
        >
          Sign In
        </Link>
      </div>
    );
  }

  const demo = data?.matches.find((m) => m.id === "demo");

  return (
    <section className="flex flex-col gap-gutter-xl">
      <div className="flex flex-wrap items-end justify-between gap-gutter-md">
        <div>
          <span className="font-label text-label-sm text-primary uppercase">ADMIN CONTROL ROOM</span>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface mt-1">
            Match Simulator &amp; Moderation
          </h1>
        </div>
        <Link
          href="/match/demo"
          className="px-gutter-md py-2 rounded-full bg-surface-container border border-outline-variant text-on-surface font-label text-label-md hover:border-primary transition-colors"
        >
          View Live Match
        </Link>
      </div>

      {data && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-gutter-md">
          {[
            { label: "Total Balls", value: String(data.stats.total_balls) },
            { label: "Users", value: String(data.stats.total_users) },
            { label: "Predictions", value: String(data.stats.total_predictions) },
            { label: "Blocked Chats", value: String(data.stats.blocked_messages) },
            { label: "WS Clients", value: String(data.stats.active_ws_connections) },
            { label: "Simulator", value: demo?.is_simulating ? "Running" : "Paused" },
          ].map((s) => (
            <div key={s.label} className="glass-surface border border-outline-variant rounded-xl p-gutter-md">
              <p className="font-label text-label-sm text-on-surface-variant uppercase">{s.label}</p>
              <p className="font-mono text-headline-md text-on-surface tabular-nums mt-1">{s.value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Simulator Controls */}
      <div className="glass-surface border border-outline-variant rounded-xl p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div>
            <h2 className="font-headline text-headline-sm text-on-surface">Demo Match Controls</h2>
            <p className="font-mono text-mono-sm text-on-surface-variant">
              Match #{demo?.match_number ?? 1} · Innings {demo?.current_innings ?? 1} · Seq #{demo?.last_seq ?? 0}
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-primary/15 border border-primary/40 font-label text-label-sm text-primary uppercase">
            {demo?.is_simulating ? "AUTO-SIMULATING" : "PAUSED"}
          </span>
        </div>

        <div className="flex flex-wrap gap-gutter-sm">
          <button
            type="button"
            disabled={busy}
            onClick={() => control("start")}
            className="tap-spring px-gutter-md py-2.5 rounded-full bg-primary text-on-primary font-label text-label-md disabled:opacity-50"
          >
            Start
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => control("pause")}
            className="tap-spring px-gutter-md py-2.5 rounded-full bg-surface-container border border-outline-variant text-on-surface font-label text-label-md disabled:opacity-50"
          >
            Pause
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => control("step", 1)}
            className="tap-spring px-gutter-md py-2.5 rounded-full bg-surface-container-high border border-primary/50 text-primary font-label text-label-md disabled:opacity-50"
          >
            Step 1 Ball
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => control("step", 6)}
            className="tap-spring px-gutter-md py-2.5 rounded-full bg-surface-container-high border border-outline-variant text-on-surface font-label text-label-md disabled:opacity-50"
          >
            Simulate 1 Over
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => control("reset")}
            className="tap-spring px-gutter-md py-2.5 rounded-full bg-error-container/70 border border-error text-on-error-container font-label text-label-md disabled:opacity-50"
          >
            Reset Match
          </button>
        </div>

        {toast && <p className="font-body text-body-sm text-primary">{toast}</p>}
        {error && <p className="font-body text-body-sm text-error">{error}</p>}
      </div>

      {/* Users & Chat Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
        <div className="glass-surface border border-outline-variant rounded-xl p-gutter-lg overflow-x-auto">
          <h2 className="font-headline text-headline-sm text-on-surface mb-gutter-md">Registered Users</h2>
          <table className="w-full text-left">
            <thead className="border-b border-outline-variant font-label text-label-sm text-on-surface-variant uppercase">
              <tr>
                <th className="py-2">Name</th>
                <th className="py-2">Email</th>
                <th className="py-2 text-right">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/60 font-body text-body-sm">
              {data?.users.map((u) => (
                <tr key={u.id}>
                  <td className="py-2.5 font-medium text-on-surface">{u.name}</td>
                  <td className="py-2.5 text-on-surface-variant">{u.email}</td>
                  <td className="py-2.5 text-right font-mono text-primary uppercase">{u.role}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="glass-surface border border-outline-variant rounded-xl p-gutter-lg">
          <h2 className="font-headline text-headline-sm text-on-surface mb-gutter-md">
            Chat &amp; Moderation Log
          </h2>
          <div className="max-h-80 overflow-y-auto divide-y divide-outline-variant/60">
            {!data || data.recent_chat.length === 0 ? (
              <p className="py-6 text-center font-body text-body-sm text-on-surface-variant">
                No chat messages yet.
              </p>
            ) : (
              data.recent_chat.map((c) => (
                <div key={c.id} className="py-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-title text-title-md text-on-surface">{c.username}</span>
                    <span
                      className={`font-mono text-mono-sm ${
                        c.is_blocked ? "text-error" : "text-primary"
                      }`}
                    >
                      {c.is_blocked ? "BLOCKED" : "OK"}
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-on-surface-variant mt-0.5">{c.message}</p>
                  {c.moderation_reason && (
                    <p className="font-body text-body-sm text-error mt-0.5">{c.moderation_reason}</p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
