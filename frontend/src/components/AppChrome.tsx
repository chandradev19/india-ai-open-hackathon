"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { api } from "@/lib/api";

export function AppChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();

  const isAuthPage = pathname === "/login" || pathname === "/signup";

  const [liveScore, setLiveScore] = useState("IND 0/0 · 0.0 OV");
  const [transitioning, setTransitioning] = useState(false);

  // Floating Liquid Glass Dock state
  const dockRef = useRef<HTMLDivElement>(null);
  const lensRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [dockShaking, setDockShaking] = useState(false);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const dragState = useRef<{
    dragging: boolean;
    lensX: number;
    width: number;
  }>({ dragging: false, lensX: 0, width: 80 });

  const dockTabs = [
    { key: "home", href: "/", icon: "home", label: "Home" },
    { key: "live", href: "/match/demo", icon: "live_tv", label: "Live" },
    { key: "predict", href: "/predictions", icon: "bolt", label: "Predict" },
    { key: "ranks", href: "/leaderboard", icon: "emoji_events", label: "Ranks" },
    { key: "ai", href: "/ask", icon: "auto_awesome", label: "Ask AI" },
  ];

  const getActiveIndex = useCallback(() => {
    if (pathname === "/") return 0;
    if (pathname.startsWith("/match")) return 1;
    if (pathname.startsWith("/predictions")) return 2;
    if (pathname.startsWith("/leaderboard")) return 3;
    if (pathname.startsWith("/ask")) return 4;
    return 0;
  }, [pathname]);

  const activeIndex = getActiveIndex();

  const snapLensTo = useCallback((idx: number, animate = true) => {
    const tab = tabRefs.current[idx];
    const lens = lensRef.current;
    if (!tab || !lens) return;
    const left = tab.offsetLeft - 6;
    const width = tab.offsetWidth;
    dragState.current.lensX = left;
    dragState.current.width = width;
    lens.style.transition = animate
      ? "transform 340ms cubic-bezier(0.22, 1.28, 0.36, 1), width 260ms cubic-bezier(0.22, 1, 0.36, 1)"
      : "none";
    lens.style.width = `${width}px`;
    lens.style.transform = `translateX(${left}px) scale(1)`;
  }, []);

  useEffect(() => {
    setTransitioning(false);
  }, [pathname]);

  useEffect(() => {
    if (isAuthPage) return;
    requestAnimationFrame(() => snapLensTo(activeIndex, true));
    if (typeof document !== "undefined" && "fonts" in document) {
      document.fonts.ready.then(() => snapLensTo(activeIndex, false));
    }
    const onResize = () => snapLensTo(activeIndex, false);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [activeIndex, isAuthPage, snapLensTo]);

  useEffect(() => {
    if (isAuthPage) return;
    const fetchScore = async () => {
      try {
        const m = await api.getMatch("demo");
        const inn =
          m.innings.find((i) => i.innings_number === m.current_innings) || m.innings[0];
        if (inn) {
          setLiveScore(`${inn.batting_code} ${inn.total_runs}/${inn.wickets} · ${inn.overs_display} OV`);
        }
      } catch {
        // ignore transient error
      }
    };
    fetchScore();
    const t = setInterval(fetchScore, 4000);
    return () => clearInterval(t);
  }, [isAuthPage]);

  const navigateSmooth = useCallback(
    (href: string) => {
      if (href === pathname) return;
      setTransitioning(true);
      setTimeout(() => {
        router.push(href);
        setTimeout(() => setTransitioning(false), 300);
      }, 150);
    },
    [pathname, router]
  );

  const triggerDockShake = () => {
    setDockShaking(false);
    requestAnimationFrame(() => {
      setDockShaking(true);
      setTimeout(() => setDockShaking(false), 360);
    });
  };

  const onDockPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const dock = dockRef.current;
    const lens = lensRef.current;
    if (!dock || !lens) return;
    dock.setPointerCapture(e.pointerId);
    lens.style.transition = "none";
    const rect = dock.getBoundingClientRect();
    const w = dragState.current.width;
    const clampedX = Math.max(0, Math.min(rect.width - w - 12, e.clientX - rect.left - w / 2));
    dragState.current.dragging = true;
    dragState.current.lensX = clampedX;
    lens.style.transform = `translateX(${clampedX}px) scale(1.06, 0.94)`;
  };

  const onDockPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState.current.dragging) return;
    const dock = dockRef.current;
    const lens = lensRef.current;
    if (!dock || !lens) return;
    const rect = dock.getBoundingClientRect();
    const w = dragState.current.width;
    const pointerLocalX = e.clientX - rect.left;
    const clampedX = Math.max(0, Math.min(rect.width - w - 12, pointerLocalX - w / 2));
    dragState.current.lensX = clampedX;
    lens.style.transform = `translateX(${clampedX}px) scale(1.08, 0.92)`;

    const lensCenter = clampedX + w / 2 + 6;
    let nearest = 0;
    let minD = Infinity;
    tabRefs.current.forEach((tab, idx) => {
      if (!tab) return;
      const c = tab.offsetLeft + tab.offsetWidth / 2;
      const d = Math.abs(lensCenter - c);
      if (d < minD) {
        minD = d;
        nearest = idx;
      }
    });
    setHoverIdx(nearest);
  };

  const onDockPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState.current.dragging) return;
    dragState.current.dragging = false;
    const dock = dockRef.current;
    if (!dock) return;
    if (dock.hasPointerCapture(e.pointerId)) {
      dock.releasePointerCapture(e.pointerId);
    }
    const rect = dock.getBoundingClientRect();
    const releaseCenter = e.clientX - rect.left;
    let nearest = 0;
    let minD = Infinity;
    tabRefs.current.forEach((tab, idx) => {
      if (!tab) return;
      const c = tab.offsetLeft + tab.offsetWidth / 2;
      const d = Math.abs(releaseCenter - c);
      if (d < minD) {
        minD = d;
        nearest = idx;
      }
    });
    setHoverIdx(null);
    snapLensTo(nearest, true);
    setTimeout(triggerDockShake, 140);
    const target = dockTabs[nearest];
    if (target) navigateSmooth(target.href);
  };

  if (isAuthPage) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen flex flex-col relative pb-32">
      {/* Smooth Cross-Route Transition Curtain */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 z-50 bg-surface pointer-events-none transition-opacity duration-surface-enter ease-surface-enter ${
          transitioning ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Minimal Glass Top Header (Exact Stitch Spec) */}
      <header className="fixed top-0 inset-x-0 z-40 px-gutter-md md:px-gutter-xl pt-gutter-md pointer-events-none">
        <div className="max-w-6xl mx-auto glass-surface border border-outline-variant rounded-full px-gutter-lg h-14 flex items-center justify-between gap-gutter-md pointer-events-auto">
          <Link href="/" className="flex items-center gap-gutter-sm shrink-0">
            <svg className="w-7 h-7 shrink-0" viewBox="0 0 40 40" fill="none" aria-hidden="true">
              <rect width="40" height="40" rx="10" fill="#111C2D" stroke="#B8FF45" strokeWidth="1.5" />
              <path d="M12 10H16.5L14.5 30H10L12 10Z" fill="#FFFFFF" />
              <path d="M16.5 20.5L25.5 10H31L20.5 21L27.5 30H22L16.5 22V20.5Z" fill="#FFFFFF" />
              <path d="M8 26.5C12.5 30.5 21 30.5 29.5 23.5" stroke="#B8FF45" strokeWidth="2.2" strokeLinecap="round" />
              <circle cx="30" cy="11" r="3" fill="#B8FF45" />
            </svg>
            <span className="font-display text-title-md text-on-surface tracking-tight">
              KRIKBUZZ <span className="text-primary">LIVE</span>
            </span>
          </Link>

          <Link
            href="/match/demo"
            className="hidden md:flex items-center gap-gutter-sm px-3 py-1 rounded-full bg-surface-container-low/70 border border-outline-variant hover:border-primary/50 transition-colors"
          >
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" aria-hidden="true" />
            <span className="font-mono text-mono-sm text-on-surface tabular-nums">{liveScore}</span>
          </Link>

          <div className="flex items-center gap-gutter-sm">
            <Link
              href="/chat"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-label text-label-md text-on-surface-variant hover:text-on-surface transition-colors"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                forum
              </span>
              <span>Arena</span>
            </Link>
            {user?.role === "admin" && (
              <Link
                href="/admin"
                className="hidden sm:inline-flex items-center px-3 py-1.5 rounded-full font-label text-label-md text-primary hover:bg-primary/10 transition-colors"
              >
                Admin
              </Link>
            )}
            {user ? (
              <div className="flex items-center gap-gutter-xs">
                <Link
                  href="/profile"
                  className="inline-flex items-center px-gutter-md py-1.5 rounded-full bg-primary text-on-primary font-label text-label-md tap-spring"
                >
                  {user.name.split(" ")[0]}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    router.push("/");
                  }}
                  className="px-2.5 py-1.5 rounded-full border border-outline-variant text-label-md text-on-surface-variant hover:text-on-surface transition-colors"
                >
                  Out
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center px-gutter-md py-1.5 rounded-full bg-primary text-on-primary font-label text-label-md tap-spring"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 pt-24 px-gutter-md md:px-gutter-xl">
        <div key={pathname} className="max-w-6xl mx-auto view-panel-enter">
          {children}
        </div>
      </main>

      {/* FLOATING IPHONE-LEVEL LIQUID GLASS DOCK */}
      <nav
        ref={dockRef}
        onPointerDown={onDockPointerDown}
        onPointerMove={onDockPointerMove}
        onPointerUp={onDockPointerUp}
        onPointerCancel={onDockPointerUp}
        aria-label="Liquid Glass Navigation Dock"
        className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-50 glass-dock border border-outline-variant rounded-full p-1.5 flex items-center ${
          dockShaking ? "dock-shake" : ""
        }`}
      >
        <div
          ref={lensRef}
          aria-hidden="true"
          className="liquid-lens absolute top-1.5 bottom-1.5 left-1.5 rounded-full pointer-events-none"
        />

        {dockTabs.map((tab, idx) => {
          const highlighted = hoverIdx !== null ? hoverIdx === idx : activeIndex === idx;
          return (
            <button
              key={tab.key}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              type="button"
              className={`dock-tab relative z-10 flex items-center gap-1.5 px-3.5 sm:px-4 py-2.5 rounded-full transition-colors duration-state-change ${
                highlighted ? "text-primary" : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                {tab.icon}
              </span>
              <span className="font-label text-label-md hidden sm:inline">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
