"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Radio, Shield, LogOut, User as UserIcon, Menu, X } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/lib/auth-context";

export function Navbar() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const navLinks = [
    { href: "/", label: "Home" },
    { href: "/matches", label: "Matches" },
    { href: "/match/demo", label: "Live Centre" },
    { href: "/leaderboard", label: "Leaderboard" },
    ...(user ? [{ href: "/profile", label: "Profile" }] : []),
    ...(user?.role === "admin" ? [{ href: "/admin", label: "Admin" }] : []),
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#06080F]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 group">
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

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
          {navLinks.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`relative rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
                  active ? "text-accent" : "text-slate-300 hover:text-white"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="active-nav-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-xl bg-white/[0.08] border border-accent/35 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]"
                  />
                )}
                <span className="relative z-10">{link.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <>
              <Link
                href="/profile"
                className="flex items-center gap-2 rounded-full border border-white/10 bg-surface px-3 py-1.5 text-sm hover:border-accent/40 transition"
              >
                {user.role === "admin" ? (
                  <Shield className="h-3.5 w-3.5 text-electric" />
                ) : (
                  <UserIcon className="h-3.5 w-3.5 text-accent" />
                )}
                <span className="text-slate-100 font-medium">{user.name}</span>
                <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-slate-300">
                  {user.role}
                </span>
              </Link>
              <button
                onClick={() => {
                  logout();
                  router.push("/");
                }}
                className="btn-liquid flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-sm font-medium text-slate-200 hover:text-white"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="btn-liquid rounded-xl px-4 py-2 text-sm font-medium text-slate-200 hover:text-white"
              >
                Login
              </Link>
              <Link
                href="/signup"
                className="btn-liquid-accent rounded-xl px-4 py-2 text-sm font-bold"
              >
                Sign Up
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu toggle */}
        <button
          onClick={() => setOpen((v) => !v)}
          className="md:hidden rounded-lg p-2 text-slate-300 hover:bg-surface"
          aria-label="Toggle Menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="md:hidden border-t border-white/10 bg-navy px-4 py-3 space-y-2">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-200 hover:bg-card"
            >
              {link.label}
            </Link>
          ))}
          <div className="border-t border-white/10 pt-2 flex flex-col gap-2">
            {user ? (
              <button
                onClick={() => {
                  logout();
                  setOpen(false);
                  router.push("/");
                }}
                className="flex items-center justify-center gap-2 rounded-lg border border-white/10 py-2 text-sm text-slate-200"
              >
                <LogOut className="h-4 w-4" /> Logout ({user.name})
              </button>
            ) : (
              <div className="flex gap-2">
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="flex-1 rounded-lg border border-white/10 py-2 text-center text-sm text-slate-200"
                >
                  Login
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setOpen(false)}
                  className="flex-1 rounded-lg bg-accent py-2 text-center text-sm font-bold text-[#06080F]"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
