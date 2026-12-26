"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { UserProfile } from "@/lib/types";

interface ProfilePrefs {
  fullName: string;
  username: string;
  bio: string;
  favoriteTeam: string;
  avatarDataUrl: string;
  wicketAlerts: boolean;
  overReminders: boolean;
  publicLeaderboard: boolean;
  showActivity: boolean;
}

const TEAMS = [
  "India",
  "Australia",
  "England",
  "New Zealand",
  "South Africa",
  "Pakistan",
  "Sri Lanka",
  "West Indies",
];

export default function ProfilePage() {
  const { user, token, loading: authLoading, logout } = useAuth();
  const router = useRouter();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAllActivity, setShowAllActivity] = useState(false);

  // Edit Profile Modal state
  const [editOpen, setEditOpen] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Account Settings state
  const [settingsTab, setSettingsTab] = useState<"general" | "security" | "preferences">("general");
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [settingsMsg, setSettingsMsg] = useState("");
  const [settingsErr, setSettingsErr] = useState("");

  const [prefs, setPrefs] = useState<ProfilePrefs>({
    fullName: "",
    username: "",
    bio: "Cricket strategist & live match predictor.",
    favoriteTeam: "India",
    avatarDataUrl: "/images/profile/image_1.png",
    wicketAlerts: true,
    overReminders: true,
    publicLeaderboard: true,
    showActivity: true,
  });

  // Draft state for modal
  const [draft, setDraft] = useState<ProfilePrefs>(prefs);

  useEffect(() => {
    if (!token || !user) {
      setLoading(false);
      return;
    }

    const storageKey = `krikbuzz_profile_prefs_${user.id}`;
    const defaultHandle = `@${user.name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || "fan"}`;
    const basePrefs: ProfilePrefs = {
      fullName: user.name,
      username: defaultHandle,
      bio: "Cricket strategist & live match predictor.",
      favoriteTeam: "India",
      avatarDataUrl: "/images/profile/image_1.png",
      wicketAlerts: true,
      overReminders: true,
      publicLeaderboard: true,
      showActivity: true,
    };

    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        const merged = { ...basePrefs, ...parsed };
        setPrefs(merged);
        setDraft(merged);
      } else {
        setPrefs(basePrefs);
        setDraft(basePrefs);
      }
    } catch {
      setPrefs(basePrefs);
      setDraft(basePrefs);
    }

    api
      .profile(token, "demo")
      .then(setProfile)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [token, user]);

  const persistPrefs = (next: ProfilePrefs) => {
    setPrefs(next);
    if (user) {
      try {
        localStorage.setItem(`krikbuzz_profile_prefs_${user.id}`, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
    }
  };

  const achievements = useMemo(() => {
    const totalPreds = profile?.totalPredictions ?? 0;
    const correct = profile?.correctPredictions ?? 0;
    const points = profile?.totalPoints ?? 0;
    const rank = profile?.rank ?? null;

    return [
      {
        id: "first",
        title: "First Prediction",
        desc: "Lock your first over prediction",
        icon: "bolt",
        earned: totalPreds >= 1,
      },
      {
        id: "streak",
        title: "Prediction Streak",
        desc: "Hit 3+ exact over predictions",
        icon: "local_fire_department",
        earned: correct >= 3,
      },
      {
        id: "master",
        title: "Prediction Master",
        desc: "Hit 5+ exact over predictions",
        icon: "workspace_premium",
        earned: correct >= 5,
      },
      {
        id: "club100",
        title: "100 Points Club",
        desc: "Accumulate 100+ points",
        icon: "military_tech",
        earned: points >= 100,
      },
      {
        id: "club500",
        title: "500 Points Club",
        desc: "Accumulate 500+ points",
        icon: "diamond",
        earned: points >= 500,
      },
      {
        id: "top10",
        title: "Top 10 Fan",
        desc: "Reach Top 10 on the leaderboard",
        icon: "emoji_events",
        earned: rank !== null && rank <= 10,
      },
    ];
  }, [profile]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setEditError("Please select a valid image file.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setDraft((d) => ({ ...d, avatarDataUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveModal = (e: React.FormEvent) => {
    e.preventDefault();
    setEditError("");
    if (draft.fullName.trim().length < 2) {
      setEditError("Full name must be at least 2 characters.");
      return;
    }
    if (!draft.username.trim().startsWith("@") || draft.username.trim().length < 3) {
      setEditError("Username must start with @ and be at least 3 characters.");
      return;
    }
    setSavingEdit(true);
    setTimeout(() => {
      persistPrefs({
        ...draft,
        fullName: draft.fullName.trim(),
        username: draft.username.trim(),
        bio: draft.bio.trim(),
      });
      setSavingEdit(false);
      setEditOpen(false);
      setSettingsMsg("Profile details saved.");
    }, 250);
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsErr("");
    setSettingsMsg("");
    if (!currentPw || newPw.length < 6) {
      setSettingsErr("New password must be at least 6 characters.");
      return;
    }
    if (newPw !== confirmPw) {
      setSettingsErr("New password and confirmation do not match.");
      return;
    }
    setCurrentPw("");
    setNewPw("");
    setConfirmPw("");
    setSettingsMsg("Password preferences validated. Ready for backend password endpoint.");
  };

  if (authLoading || loading) {
    return (
      <div className="flex flex-col gap-gutter-xl animate-pulse">
        <div className="h-44 rounded-xl glass-surface border border-outline-variant" />
        <div className="h-28 rounded-xl glass-surface border border-outline-variant" />
        <div className="h-64 rounded-xl glass-surface border border-outline-variant" />
      </div>
    );
  }

  if (!user || !profile) {
    return (
      <div className="glass-surface border border-outline-variant rounded-xl p-gutter-xl text-center flex flex-col items-center gap-gutter-md max-w-md mx-auto">
        <span className="material-symbols-outlined text-display-md text-primary" aria-hidden="true">
          account_circle
        </span>
        <h1 className="font-display text-headline-md text-on-surface">Sign in to view My Profile</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Access your cricket identity, earned badges, prediction timeline, and account settings.
        </p>
        <Link
          href="/login"
          className="tap-spring px-gutter-lg py-2.5 rounded-full bg-primary text-on-primary font-label text-label-md uppercase"
        >
          Sign In
        </Link>
      </div>
    );
  }

  const memberSince = new Date(user.created_at).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  });
  const activityList = showAllActivity ? profile.predictions : profile.predictions.slice(0, 5);

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col gap-gutter-xl"
    >
      {/* 1. PROFILE HEADER */}
      <div className="relative overflow-hidden glass-surface border border-outline-variant rounded-xl p-gutter-lg md:p-gutter-xl">
        <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-gutter-lg">
          <div className="flex flex-col sm:flex-row sm:items-center gap-gutter-lg">
            <motion.div
              whileHover={{ scale: 1.04 }}
              transition={{ type: "spring", stiffness: 320, damping: 22 }}
              className="relative w-24 h-24 shrink-0"
            >
              <img
                src={prefs.avatarDataUrl}
                alt={prefs.fullName}
                className="w-24 h-24 rounded-full object-cover border-2 border-primary shadow-lg"
              />
              <span
                className="absolute bottom-0 right-0 w-6 h-6 rounded-full bg-primary text-on-primary flex items-center justify-center border-2 border-surface"
                title="Verified Fan"
              >
                <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                  verified
                </span>
              </span>
            </motion.div>

            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <h1 className="font-display text-headline-lg text-on-surface">{prefs.fullName}</h1>
                <span className="px-2.5 py-0.5 rounded-full bg-primary/15 border border-primary/50 font-label text-label-sm text-primary uppercase">
                  {user.role === "admin" ? "ADMIN · PRO" : "VERIFIED FAN"}
                </span>
              </div>
              <p className="font-mono text-mono-sm text-primary">{prefs.username}</p>
              <p className="font-body text-body-md text-on-surface-variant max-w-xl">{prefs.bio}</p>
              <div className="flex flex-wrap items-center gap-gutter-md pt-1 font-body text-body-sm text-on-surface-variant">
                <span className="inline-flex items-center gap-1">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    mail
                  </span>
                  {user.email}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    calendar_month
                  </span>
                  Member since {memberSince}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-gutter-sm shrink-0">
            <button
              type="button"
              onClick={() => {
                setDraft(prefs);
                setEditError("");
                setEditOpen(true);
              }}
              className="tap-spring inline-flex items-center gap-1.5 px-gutter-lg py-2.5 rounded-full bg-primary text-on-primary font-label text-label-md"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                edit
              </span>
              <span>Edit Profile</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. PERSONAL CRICKET IDENTITY */}
      <div className="glass-surface border border-outline-variant rounded-xl p-gutter-lg">
        <div className="flex items-center justify-between mb-gutter-md">
          <span className="font-label text-label-sm text-primary uppercase">
            PERSONAL CRICKET IDENTITY
          </span>
          <span className="font-mono text-mono-sm text-on-surface-variant">
            MATCH: {profile.matchId.toUpperCase()}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-gutter-md">
          <div className="rounded-lg bg-surface-container-low/80 border border-outline-variant p-gutter-md">
            <span className="font-label text-label-sm text-on-surface-variant uppercase">Favorite Team</span>
            <p className="font-headline text-headline-sm text-on-surface mt-1">{prefs.favoriteTeam}</p>
          </div>
          <div className="rounded-lg bg-surface-container-low/80 border border-outline-variant p-gutter-md">
            <span className="font-label text-label-sm text-on-surface-variant uppercase">Total Points</span>
            <p className="font-mono text-headline-md text-primary tabular-nums mt-1">
              {profile.totalPoints}
            </p>
          </div>
          <div className="rounded-lg bg-surface-container-low/80 border border-outline-variant p-gutter-md">
            <span className="font-label text-label-sm text-on-surface-variant uppercase">Fan Rank</span>
            <p className="font-mono text-headline-md text-on-surface tabular-nums mt-1">
              {profile.rank ? `#${profile.rank}` : "Unranked"}
            </p>
          </div>
          <div className="rounded-lg bg-surface-container-low/80 border border-outline-variant p-gutter-md">
            <span className="font-label text-label-sm text-on-surface-variant uppercase">Predictions</span>
            <p className="font-mono text-headline-md text-on-surface tabular-nums mt-1">
              {profile.totalPredictions}
            </p>
          </div>
          <div className="rounded-lg bg-surface-container-low/80 border border-outline-variant p-gutter-md col-span-2 sm:col-span-1">
            <span className="font-label text-label-sm text-on-surface-variant uppercase">Accuracy</span>
            <p className="font-mono text-headline-md text-primary tabular-nums mt-1">
              {profile.accuracyPercent}%
            </p>
          </div>
        </div>
      </div>

      {/* 3. ACHIEVEMENTS & BADGES */}
      <div className="glass-surface border border-outline-variant rounded-xl p-gutter-lg">
        <div className="flex items-center justify-between mb-gutter-md">
          <h2 className="font-headline text-headline-sm text-on-surface">Achievements &amp; Badges</h2>
          <span className="font-mono text-mono-sm text-on-surface-variant">
            {achievements.filter((a) => a.earned).length} / {achievements.length} UNLOCKED
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
          {achievements.map((badge, idx) => (
            <motion.div
              key={badge.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04, duration: 0.28 }}
              whileHover={badge.earned ? { y: -3, scale: 1.015 } : undefined}
              className={`rounded-xl border p-gutter-md flex items-center gap-gutter-md transition-colors ${
                badge.earned
                  ? "bg-gradient-to-br from-surface-container-high to-surface-container border-primary/60 shadow-[0_8px_24px_-10px_rgba(184,255,69,0.28)]"
                  : "bg-surface-container-low/50 border-outline-variant opacity-60"
              }`}
            >
              <div
                className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 border ${
                  badge.earned
                    ? "bg-primary/15 border-primary text-primary"
                    : "bg-surface-container border-outline-variant text-on-surface-variant"
                }`}
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  {badge.earned ? badge.icon : "lock"}
                </span>
              </div>
              <div className="min-w-0">
                <p className="font-title text-title-md text-on-surface truncate">{badge.title}</p>
                <p className="font-body text-body-sm text-on-surface-variant">{badge.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* 4. PROFILE ACTIVITY + 5. ACCOUNT SETTINGS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Profile Activity Timeline */}
        <div className="lg:col-span-6 glass-surface border border-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-headline-sm text-on-surface">Profile Activity</h2>
            {profile.predictions.length > 5 && (
              <button
                type="button"
                onClick={() => setShowAllActivity((v) => !v)}
                className="font-label text-label-md text-primary hover:underline"
              >
                {showAllActivity ? "Show Less" : "View All Activity →"}
              </button>
            )}
          </div>

          {activityList.length === 0 ? (
            <div className="py-8 text-center flex flex-col items-center gap-gutter-sm">
              <p className="font-body text-body-md text-on-surface-variant">
                No prediction activity recorded yet.
              </p>
              <Link
                href="/predictions"
                className="font-label text-label-md text-primary hover:underline"
              >
                Make your first prediction →
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-gutter-sm">
              {activityList.map((p) => (
                <div
                  key={p.id}
                  className="rounded-lg bg-surface-container-low/80 border border-outline-variant px-gutter-md py-3 flex items-center justify-between gap-gutter-sm"
                >
                  <div className="flex items-center gap-gutter-sm min-w-0">
                    <span
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                        p.pointsAwarded === 10
                          ? "bg-primary"
                          : p.pointsAwarded === 3
                          ? "bg-tertiary"
                          : "bg-outline"
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="font-title text-title-md text-on-surface truncate">
                        {p.matchId.toUpperCase()} · Inn {p.innings} Over {p.over + 1} · Picked{" "}
                        {p.bucket}
                      </p>
                      <p className="font-body text-body-sm text-on-surface-variant">
                        {p.isScored
                          ? `Result: ${p.actualRuns} runs (${p.actualBucket})`
                          : "Locked · awaiting over completion"}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`font-mono text-mono-md tabular-nums shrink-0 ${
                      p.pointsAwarded > 0 ? "text-primary" : "text-on-surface-variant"
                    }`}
                  >
                    {p.isScored ? `+${p.pointsAwarded} PTS` : "LOCKED"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Account Settings */}
        <div className="lg:col-span-6 glass-surface border border-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <h2 className="font-headline text-headline-sm text-on-surface">Account Settings</h2>
            <div className="flex items-center gap-1 rounded-full bg-surface-container-low border border-outline-variant p-1">
              {(["general", "security", "preferences"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setSettingsTab(tab);
                    setSettingsMsg("");
                    setSettingsErr("");
                  }}
                  className={`px-3 py-1 rounded-full font-label text-label-sm capitalize transition-colors ${
                    settingsTab === tab
                      ? "bg-primary text-on-primary"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {settingsTab === "general" && (
            <div className="flex flex-col gap-gutter-md">
              <div className="rounded-lg bg-surface-container-low/80 border border-outline-variant p-gutter-md flex items-center justify-between">
                <div>
                  <p className="font-title text-title-md text-on-surface">Personal Info &amp; Photo</p>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    {prefs.fullName} · {prefs.username} · {prefs.favoriteTeam}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDraft(prefs);
                    setEditOpen(true);
                  }}
                  className="px-3.5 py-1.5 rounded-full bg-surface-container-high border border-outline-variant hover:border-primary font-label text-label-sm text-on-surface"
                >
                  Edit
                </button>
              </div>

              <div className="pt-gutter-sm border-t border-outline-variant flex items-center justify-between">
                <span className="font-body text-body-sm text-on-surface-variant">
                  Sign out of this device
                </span>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    router.push("/");
                  }}
                  className="tap-spring inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-error-container/70 border border-error text-on-error-container font-label text-label-md"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    logout
                  </span>
                  <span>Logout</span>
                </button>
              </div>
            </div>
          )}

          {settingsTab === "security" && (
            <form onSubmit={handlePasswordSubmit} className="flex flex-col gap-gutter-sm">
              <input
                type="password"
                value={currentPw}
                onChange={(e) => setCurrentPw(e.target.value)}
                placeholder="Current password"
                className="bg-surface-container-low border border-outline-variant rounded-md px-gutter-md py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary"
              />
              <input
                type="password"
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                placeholder="New password (min 6 chars)"
                className="bg-surface-container-low border border-outline-variant rounded-md px-gutter-md py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary"
              />
              <input
                type="password"
                value={confirmPw}
                onChange={(e) => setConfirmPw(e.target.value)}
                placeholder="Confirm new password"
                className="bg-surface-container-low border border-outline-variant rounded-md px-gutter-md py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary"
              />
              <button
                type="submit"
                className="tap-spring self-end mt-1 px-gutter-lg py-2 rounded-full bg-primary text-on-primary font-label text-label-md"
              >
                Update Password
              </button>
            </form>
          )}

          {settingsTab === "preferences" && (
            <div className="flex flex-col gap-gutter-sm">
              {[
                {
                  key: "wicketAlerts" as const,
                  label: "Wicket Push Alerts",
                  sub: "Notify when a wicket falls in live matches",
                },
                {
                  key: "overReminders" as const,
                  label: "Over Lock Reminders",
                  sub: "Remind before upcoming over window closes",
                },
                {
                  key: "publicLeaderboard" as const,
                  label: "Public Leaderboard Visibility",
                  sub: "Display my rank and points on global standings",
                },
                {
                  key: "showActivity" as const,
                  label: "Show Prediction Activity",
                  sub: "Allow fans to view recent prediction history",
                },
              ].map((item) => (
                <label
                  key={item.key}
                  className="rounded-lg bg-surface-container-low/80 border border-outline-variant px-gutter-md py-2.5 flex items-center justify-between gap-gutter-md cursor-pointer"
                >
                  <div>
                    <p className="font-title text-title-md text-on-surface">{item.label}</p>
                    <p className="font-body text-body-sm text-on-surface-variant">{item.sub}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefs[item.key]}
                    onChange={(e) => persistPrefs({ ...prefs, [item.key]: e.target.checked })}
                    className="h-4 w-4 accent-[#B8FF45]"
                  />
                </label>
              ))}
            </div>
          )}

          {settingsMsg && <p className="font-body text-body-sm text-primary">{settingsMsg}</p>}
          {settingsErr && <p className="font-body text-body-sm text-error">{settingsErr}</p>}
        </div>
      </div>

      {/* 6. EDIT PROFILE MODAL */}
      <AnimatePresence>
        {editOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-surface/80 backdrop-blur-md flex items-center justify-center p-gutter-md"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.2 }}
              className="w-full max-w-lg glass-surface border border-outline-variant rounded-xl p-gutter-xl flex flex-col gap-gutter-md"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-headline-md text-on-surface">Edit Profile</h2>
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  aria-label="Close modal"
                  className="text-on-surface-variant hover:text-on-surface"
                >
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                    close
                  </span>
                </button>
              </div>

              <form onSubmit={handleSaveModal} className="flex flex-col gap-gutter-md">
                <div className="flex items-center gap-gutter-md">
                  <img
                    src={draft.avatarDataUrl}
                    alt="Profile preview"
                    className="w-16 h-16 rounded-full object-cover border-2 border-primary"
                  />
                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-4 py-1.5 rounded-full bg-surface-container-high border border-outline-variant hover:border-primary font-label text-label-sm text-on-surface"
                    >
                      Upload Photo
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                  <div className="flex flex-col gap-1">
                    <label className="font-label text-label-sm text-on-surface-variant uppercase">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={draft.fullName}
                      onChange={(e) => setDraft({ ...draft, fullName: e.target.value })}
                      className="bg-surface-container-low border border-outline-variant rounded-md px-3 py-2 font-body text-body-md text-on-surface focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="font-label text-label-sm text-on-surface-variant uppercase">
                      Username
                    </label>
                    <input
                      type="text"
                      value={draft.username}
                      onChange={(e) => setDraft({ ...draft, username: e.target.value })}
                      className="bg-surface-container-low border border-outline-variant rounded-md px-3 py-2 font-mono text-mono-sm text-on-surface focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-label text-label-sm text-on-surface-variant uppercase">
                    Favorite Team
                  </label>
                  <select
                    value={draft.favoriteTeam}
                    onChange={(e) => setDraft({ ...draft, favoriteTeam: e.target.value })}
                    className="bg-surface-container-low border border-outline-variant rounded-md px-3 py-2 font-body text-body-md text-on-surface focus:outline-none focus:border-primary"
                  >
                    {TEAMS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-label text-label-sm text-on-surface-variant uppercase">
                    Short Bio
                  </label>
                  <textarea
                    rows={2}
                    maxLength={140}
                    value={draft.bio}
                    onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
                    className="bg-surface-container-low border border-outline-variant rounded-md px-3 py-2 font-body text-body-md text-on-surface focus:outline-none focus:border-primary"
                  />
                </div>

                {editError && <p className="font-body text-body-sm text-error">{editError}</p>}

                <div className="flex items-center justify-end gap-gutter-sm pt-gutter-sm">
                  <button
                    type="button"
                    onClick={() => setEditOpen(false)}
                    className="px-gutter-lg py-2 rounded-full bg-surface-container border border-outline-variant font-label text-label-md text-on-surface-variant"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingEdit}
                    className="tap-spring px-gutter-lg py-2 rounded-full bg-primary text-on-primary font-label text-label-md disabled:opacity-60"
                  >
                    {savingEdit ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}
