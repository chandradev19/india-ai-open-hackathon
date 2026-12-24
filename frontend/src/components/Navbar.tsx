"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Home,
  Radio,
  Shield,
  LogOut,
  User as UserIcon,
  Trophy,
  Tv,
  Activity,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { LiquidNavDock, type DockItem } from "./LiquidNavDock";

export function Navbar() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const dockItems: DockItem[] = [
    { href: "/", label: "Home", icon: Home },
    { href: "/matches", label: "Matches", icon: Tv },
    { href: "/match/demo", label: "Live", icon: Activity },
    { href: "/leaderboard", label: "Ranks", icon: Trophy },
    ...(user ? [{ href: "/profile", label: "Profile", icon: UserIcon }] : []),
    ...(user?.role === "admin" ? [{ href: "/admin", label: "Admin", icon: Shield }] : []),
  ];

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#06080F]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 group shrink-0">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent/15 border border-accent/40 text-accent group-hover:shadow-lime transition">
              <Radio className="h-5 w-5" />
            </span>
            <div className="leading-tight">
              <span className="font-heading text-lg font-extrabold tracking-tight text-white">
                KRIKBUZZ <span className="text-accent">LIVE</span>
              </span>
              <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-silver">
                AI Match Centre
              </p>
            </div>
          </Link>

          {/* Desktop Draggable Liquid Glass Dock */}
          <div className="hidden md:flex items-center justify-center">
            <LiquidNavDock items={dockItems} />
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {user ? (
              <>
                <Link
                  href="/profile"
                  className="hidden sm:flex items-center gap-2 rounded-full border border-white/10 bg-surface/80 px-3 py-1.5 text-xs hover:border-accent/40 transition"
                >
                  {user.role === "admin" ? (
                    <Shield className="h-3.5 w-3.5 text-electric" />
                  ) : (
                    <UserIcon className="h-3.5 w-3.5 text-accent" />
                  )}
                  <span className="text-slate-100 font-medium">{user.name}</span>
                </Link>
                <button
                  onClick={() => {
                    logout();
                    router.push("/");
                  }}
                  className="btn-liquid flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs sm:text-sm font-medium text-slate-200 hover:text-white"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="btn-liquid rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-200 hover:text-white"
                >
                  Login
                </Link>
                <Link
                  href="/signup"
                  className="btn-liquid-accent rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Floating Bottom Liquid Glass Dock */}
      <div className="md:hidden fixed bottom-4 inset-x-0 z-50 flex justify-center px-3 pointer-events-none">
        <div className="pointer-events-auto">
          <LiquidNavDock items={dockItems} compact />
        </div>
      </div>
    </>
  );
}
