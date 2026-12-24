"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { ApiError } from "@/lib/api";

export function AuthExperience({ initialMode = "login" }: { initialMode?: "login" | "signup" }) {
  const { login, signup } = useAuth();
  const router = useRouter();

  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const cardRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bgImgRef = useRef<HTMLImageElement>(null);

  // 3D Card Interactive Pointer Tilt & Specular Sheen
  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const rect = card.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      const rotateY = (px - 0.5) * 10;
      const rotateX = (0.5 - py) * 10;
      card.style.transform = `rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
      card.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
      card.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
    };

    const onLeave = () => {
      card.style.transform = "rotateX(0deg) rotateY(0deg)";
    };

    card.addEventListener("pointermove", onMove);
    card.addEventListener("pointerleave", onLeave);
    return () => {
      card.removeEventListener("pointermove", onMove);
      card.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  // 96-strip spherical revolving cricket ball + soil flecks + mist motes loop (Exact Stitch Spec)
  useEffect(() => {
    const pCanvas = canvasRef.current;
    if (!pCanvas) return;
    const ctx = pCanvas.getContext("2d", { alpha: true });
    const ballBuf = document.createElement("canvas");
    const bCtx = ballBuf.getContext("2d", { alpha: true });
    if (!ctx || !bCtx) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let rafId = 0;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      pCanvas.width = w * dpr;
      pCanvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const soilFlecks = Array.from({ length: 85 }, (_, i) => ({
      size: 1.3 + Math.random() * 3.4,
      life: Math.random(),
      speed: 0.0024 + Math.random() * 0.0034,
      angle: (Math.random() - 0.5) * 0.72,
      dist: 0.06 + Math.random() * 0.42,
      seed: i * 1.37,
    }));

    const mistMotes = Array.from({ length: 52 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.8 + Math.random() * 2.4,
      vx: 0.00018 + Math.random() * 0.00035,
      vy: -0.00012 + Math.random() * 0.00024,
      alpha: 0.14 + Math.random() * 0.36,
      phase: Math.random() * Math.PI * 2,
    }));

    const SRC_CX = 0.344 * 1376;
    const SRC_CY = 0.652 * 768;
    const SRC_R = 0.146 * 768;
    const STRIPS = 96;

    const getBallScreenMetrics = (vw: number, vh: number) => {
      const imgAspect = 1376 / 768;
      const scrAspect = vw / Math.max(vh, 1);
      const imgW = scrAspect > imgAspect ? vw : vh * imgAspect;
      const imgH = scrAspect > imgAspect ? vw / imgAspect : vh;
      const cx = vw * 0.5 + (0.344 - 0.5) * imgW;
      const cy = vh * 0.5 + (0.652 - 0.5) * imgH;
      const radius = 0.148 * imgH;
      return { cx, cy, radius };
    };

    const renderOverlay = (now: number) => {
      const t = (now || 0) * 0.001;
      ctx.clearRect(0, 0, w, h);

      const m = getBallScreenMetrics(w, h);
      const ballX = m.cx;
      const ballY = m.cy;
      const ballR = m.radius;

      const glow = ctx.createRadialGradient(ballX, ballY, ballR * 0.4, ballX, ballY, ballR * 2.8);
      glow.addColorStop(0, "rgba(184, 255, 69, 0.07)");
      glow.addColorStop(0.45, "rgba(175, 200, 225, 0.06)");
      glow.addColorStop(1, "rgba(5, 9, 20, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      const bgImg = bgImgRef.current;
      if (bgImg && bgImg.complete && bgImg.naturalWidth > 0 && ballR > 4) {
        const sizePx = Math.ceil(ballR * 2 * dpr);
        if (ballBuf.width !== sizePx || ballBuf.height !== sizePx) {
          ballBuf.width = sizePx;
          ballBuf.height = sizePx;
        }
        bCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        bCtx.clearRect(0, 0, ballR * 2, ballR * 2);

        bCtx.save();
        bCtx.beginPath();
        bCtx.arc(ballR, ballR, ballR, 0, Math.PI * 2);
        bCtx.clip();

        const spinPhase = t * 0.65;
        for (let i = 0; i < STRIPS; i++) {
          const f0 = (i / STRIPS) * 2 - 1;
          const f1 = ((i + 1) / STRIPS) * 2 - 1;
          const x0 = ballR + f0 * ballR;
          const x1 = ballR + f1 * ballR;
          const dw = Math.max(1.2, x1 - x0 + 0.9);

          const fMid = (f0 + f1) * 0.5;
          const alpha = Math.asin(Math.max(-0.995, Math.min(0.995, fMid)));
          const phi = alpha + spinPhase;

          const u = Math.sin(phi) * 0.65;
          const srcX = SRC_CX + u * SRC_R;
          const stripSrcW = Math.max(2.0, (SRC_R * 1.4) / STRIPS);

          const dstChordH = Math.sqrt(Math.max(0.04, 1 - fMid * fMid));
          const srcChordH = dstChordH * 0.75;

          const dy = ballR - ballR * dstChordH;
          const dh = ballR * 2 * dstChordH;
          const sy = SRC_CY - SRC_R * srcChordH;
          const sh = SRC_R * 2 * srcChordH;

          bCtx.drawImage(
            bgImg,
            Math.max(0, srcX - stripSrcW * 0.5),
            Math.max(0, sy),
            stripSrcW,
            Math.max(1, sh),
            x0,
            dy,
            dw,
            Math.max(1, dh)
          );
        }

        const shade = bCtx.createRadialGradient(
          ballR + ballR * 0.3,
          ballR - ballR * 0.3,
          ballR * 0.12,
          ballR - ballR * 0.12,
          ballR + ballR * 0.12,
          ballR * 1.08
        );
        shade.addColorStop(0, "rgba(255, 255, 255, 0.08)");
        shade.addColorStop(0.55, "rgba(0, 0, 0, 0.0)");
        shade.addColorStop(1, "rgba(5, 8, 16, 0.50)");
        bCtx.fillStyle = shade;
        bCtx.fillRect(0, 0, ballR * 2, ballR * 2);

        bCtx.globalCompositeOperation = "destination-out";
        const edgeFeather = bCtx.createRadialGradient(ballR, ballR, ballR * 0.84, ballR, ballR, ballR);
        edgeFeather.addColorStop(0, "rgba(0, 0, 0, 0)");
        edgeFeather.addColorStop(1, "rgba(0, 0, 0, 1)");
        bCtx.fillStyle = edgeFeather;
        bCtx.fillRect(0, 0, ballR * 2, ballR * 2);
        bCtx.globalCompositeOperation = "source-over";
        bCtx.restore();

        ctx.drawImage(ballBuf, ballX - ballR, ballY - ballR, ballR * 2, ballR * 2);
      }

      for (let i = 0; i < soilFlecks.length; i++) {
        const p = soilFlecks[i];
        p.life += p.speed;
        if (p.life >= 1) p.life -= 1;

        const progress = p.life;
        const spread = progress * (w * p.dist);
        const px = ballX + Math.cos(p.angle) * spread + Math.sin(t * 1.4 + p.seed) * 6;
        const py =
          ballY + Math.sin(p.angle) * spread + progress * progress * 24 + Math.cos(t * 1.1 + p.seed) * 4;

        const fade = Math.sin(progress * Math.PI);
        ctx.globalAlpha = fade * 0.8;
        ctx.fillStyle = i % 5 === 0 ? "#1A0B0B" : "#0B0D12";
        ctx.beginPath();
        ctx.ellipse(px, py, p.size, p.size * 0.75, p.angle + progress * 2, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = 0; i < mistMotes.length; i++) {
        const mote = mistMotes[i];
        mote.x = (mote.x + mote.vx) % 1;
        mote.y = (mote.y + mote.vy + 1) % 1;
        const twinkle = 0.65 + 0.35 * Math.sin(t * 1.8 + mote.phase);
        ctx.globalAlpha = mote.alpha * twinkle;
        ctx.fillStyle = "#E2EAF4";
        ctx.beginPath();
        ctx.arc(mote.x * w, mote.y * h, mote.r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      if (!prefersReduced) {
        rafId = requestAnimationFrame(renderOverlay);
      }
    };

    rafId = requestAnimationFrame(renderOverlay);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email.includes("@") || password.length < 6) {
      setError("Please enter a valid email and a password of at least 6 characters.");
      return;
    }
    setLoading(true);
    try {
      if (mode === "signup") {
        if (name.trim().length < 2) {
          setError("Please enter your full name.");
          setLoading(false);
          return;
        }
        await signup(name.trim(), email, password);
        router.push("/match/demo");
      } else {
        const user = await login(email, password);
        router.push(user.role === "admin" ? "/admin" : "/match/demo");
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between relative overflow-hidden">
      {/* Full-Screen Continuous Looping Realistic Release Background */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-surface">
        <img
          ref={bgImgRef}
          src="/images/auth/image_1.png"
          alt=""
          aria-hidden="true"
          className="w-full h-full object-cover object-center opacity-100"
        />
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" aria-hidden="true" />
        <div className="absolute inset-0 bg-gradient-to-b from-surface/35 via-surface/5 to-surface/75" />
        <div className="absolute inset-0 bg-gradient-to-r from-surface/5 via-surface/20 to-surface/80" />
      </div>

      {/* Minimal Auth Header */}
      <header className="relative z-10 max-w-7xl mx-auto w-full px-gutter-md md:px-gutter-xl h-20 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-gutter-sm shrink-0">
          <svg className="w-8 h-8 shrink-0" viewBox="0 0 40 40" fill="none" aria-hidden="true">
            <rect width="40" height="40" rx="10" fill="#111C2D" stroke="#B8FF45" strokeWidth="1.5" />
            <path d="M12 10H16.5L14.5 30H10L12 10Z" fill="#FFFFFF" />
            <path d="M16.5 20.5L25.5 10H31L20.5 21L27.5 30H22L16.5 22V20.5Z" fill="#FFFFFF" />
            <path d="M8 26.5C12.5 30.5 21 30.5 29.5 23.5" stroke="#B8FF45" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="30" cy="11" r="3" fill="#B8FF45" />
          </svg>
          <span className="font-display text-title-lg text-on-surface tracking-tight">
            KRIKBUZZ <span className="text-primary">LIVE</span>
          </span>
        </Link>
        <Link
          href="/"
          className="font-label text-label-md text-on-surface-variant hover:text-on-surface transition-colors"
        >
          ← Back to Home
        </Link>
      </header>

      {/* Frosted 3D Auth Card (Right-Aligned on Desktop) */}
      <main className="relative z-10 flex-1 flex items-center justify-center md:justify-end px-gutter-md md:px-gutter-xl lg:pr-24 py-gutter-lg [perspective:1200px]">
        <div
          ref={cardRef}
          className="relative w-full max-w-md bg-surface-container/85 backdrop-blur-xl rounded-xl border border-outline-variant p-gutter-xl flex flex-col gap-gutter-md overflow-hidden transition-transform duration-150 ease-out"
          style={{
            boxShadow:
              "0 30px 70px -15px rgba(3, 6, 14, 0.85), inset 0 1px 0 rgba(255,255,255,0.14)",
          }}
        >
          <div
            className="absolute inset-0 pointer-events-none rounded-xl"
            style={{
              background:
                "radial-gradient(360px circle at var(--mx, 50%) var(--my, 20%), rgba(184, 255, 69, 0.14), transparent 60%)",
            }}
          />

          <div className="relative flex flex-col items-center gap-gutter-xs text-center">
            <div className="w-12 h-12 rounded-xl bg-surface-container-high border border-primary/60 flex items-center justify-center shadow-lg">
              <svg className="w-8 h-8" viewBox="0 0 40 40" fill="none" aria-hidden="true">
                <path d="M11 8H16L13.8 32H8.8L11 8Z" fill="#FFFFFF" />
                <path d="M16 20L26 8H32L20.5 20.5L28 32H22L16 22V20Z" fill="#FFFFFF" />
                <path d="M7 27C12 31.5 21.5 31.5 31 23.5" stroke="#B8FF45" strokeWidth="2.4" strokeLinecap="round" />
                <circle cx="31" cy="10" r="3.2" fill="#B8FF45" />
              </svg>
            </div>
            <h1 className="font-display text-headline-lg text-on-surface">
              {mode === "signup" ? "Join KRIKBUZZ LIVE" : "Welcome Back"}
            </h1>
            <p className="font-body text-body-sm text-on-surface-variant text-balance">
              Sign in to track predictions, climb the leaderboard, and join live fan chat.
            </p>
          </div>

          {/* Login / Signup Switcher */}
          <div className="relative grid grid-cols-2 rounded-full bg-surface-container-low border border-outline-variant p-1 gap-1" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "login"}
              onClick={() => {
                setMode("login");
                setError("");
              }}
              className={`py-2 rounded-full font-label text-label-md transition-colors ${
                mode === "login" ? "bg-primary text-on-primary" : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              Login
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signup"}
              onClick={() => {
                setMode("signup");
                setError("");
              }}
              className={`py-2 rounded-full font-label text-label-md transition-colors ${
                mode === "signup" ? "bg-primary text-on-primary" : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="relative flex flex-col gap-gutter-md" noValidate>
            {mode === "signup" && (
              <div className="flex flex-col gap-gutter-xs">
                <label className="font-label text-label-md text-on-surface">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Arjun Mehta"
                  className="bg-surface-container-low border border-outline-variant rounded-md px-gutter-md py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary"
                />
              </div>
            )}

            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-md text-on-surface">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@krikbuzz.live"
                className="bg-surface-container-low border border-outline-variant rounded-md px-gutter-md py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-md text-on-surface">Password</label>
              <div className="relative">
                <input
                  type={showPw ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full bg-surface-container-low border border-outline-variant rounded-md px-gutter-md py-2.5 pr-11 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label="Toggle password visibility"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
                >
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                    {showPw ? "visibility_off" : "visibility"}
                  </span>
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-md bg-error-container/70 border border-error px-gutter-md py-2.5 font-body text-body-sm text-on-error-container">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="tap-spring w-full py-3.5 rounded-full bg-primary text-on-primary font-label text-label-lg uppercase disabled:opacity-60"
            >
              {loading
                ? "Please wait..."
                : mode === "signup"
                ? "Create Account"
                : "Sign In"}
            </button>
          </form>

          <p className="relative text-center font-body text-body-sm text-on-surface-variant">
            256-bit encrypted · Instant Match Centre sync
          </p>
        </div>
      </main>

      <footer className="relative z-10 text-center py-gutter-md font-body text-body-sm text-on-surface-variant">
        © 2026 KRIKBUZZ LIVE · THE GAME NEVER STOPS.
      </footer>
    </div>
  );
}
