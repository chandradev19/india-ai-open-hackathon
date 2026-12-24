"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as THREE from "three";
import { useAuth } from "@/lib/auth-context";
import { ApiError } from "@/lib/api";

function createRealisticBallMaps() {
  const w = 1024;
  const h = 512;

  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = w;
  colorCanvas.height = h;
  const ctx = colorCanvas.getContext("2d")!;

  // Deep match-worn crimson leather gradient
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#4a0c0c");
  grad.addColorStop(0.35, "#6b1212");
  grad.addColorStop(0.5, "#781515");
  grad.addColorStop(0.65, "#631010");
  grad.addColorStop(1, "#3d0808");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Fine leather pores and subtle pitch scuffing
  for (let i = 0; i < 6000; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const r = 0.5 + Math.random() * 1.4;
    ctx.fillStyle =
      i % 3 === 0 ? "rgba(0,0,0,0.22)" : i % 3 === 1 ? "rgba(255,190,170,0.06)" : "rgba(35,15,10,0.16)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Primary leather seam groove
  const midY = h / 2;
  ctx.fillStyle = "#360707";
  ctx.fillRect(0, midY - 20, w, 40);
  ctx.fillStyle = "#520d0d";
  ctx.fillRect(0, midY - 3, w, 6);

  // 4-row realistic cricket seam stitching (2 outer + 2 inner rows)
  const stitchRows = [
    { y: midY - 13, tilt: 3, color: "rgba(241, 245, 249, 0.88)" },
    { y: midY - 6, tilt: 2, color: "rgba(226, 232, 240, 0.82)" },
    { y: midY + 6, tilt: -2, color: "rgba(226, 232, 240, 0.82)" },
    { y: midY + 13, tilt: -3, color: "rgba(241, 245, 249, 0.88)" },
  ];
  for (const row of stitchRows) {
    ctx.strokeStyle = row.color;
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    for (let x = 0; x < w; x += 18) {
      ctx.beginPath();
      ctx.moveTo(x + 3, row.y - 3.2);
      ctx.lineTo(x + 11 + row.tilt, row.y + 3.2);
      ctx.stroke();
    }
  }

  // Bump map for raised seam & leather grain
  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext("2d")!;
  bCtx.fillStyle = "#686868";
  bCtx.fillRect(0, 0, w, h);
  bCtx.fillStyle = "#2b2b2b";
  bCtx.fillRect(0, midY - 18, w, 36);
  bCtx.fillStyle = "#f2f2f2";
  for (const row of stitchRows) {
    for (let x = 0; x < w; x += 18) {
      bCtx.fillRect(x + 3, row.y - 3, 9, 5);
    }
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;

  return { colorMap, bumpMap };
}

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
  const ballMountRef = useRef<HTMLDivElement>(null);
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

  // True 3D WebGL Revolving Cricket Ball + Soil Flecks & Mist Motes
  useEffect(() => {
    const pCanvas = canvasRef.current;
    const ballMount = ballMountRef.current;
    if (!pCanvas || !ballMount) return;
    const ctx = pCanvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let rafId = 0;

    // Initialize Three.js WebGL sphere for true 360° seam revolution
    let renderer: THREE.WebGLRenderer | null = null;
    let scene: THREE.Scene | null = null;
    let camera: THREE.PerspectiveCamera | null = null;
    let ballMesh: THREE.Mesh | null = null;
    let maps: { colorMap: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } | null = null;

    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(34, 1, 0.1, 20);
      camera.position.z = 3.55;

      const ambient = new THREE.AmbientLight(0xcbd5e1, 0.45);
      scene.add(ambient);

      const floodlight = new THREE.DirectionalLight(0xf8fafc, 2.5);
      floodlight.position.set(2.8, 3.2, 3.6);
      scene.add(floodlight);

      const rimCool = new THREE.PointLight(0x94a3b8, 1.8, 12);
      rimCool.position.set(-3.2, -1.5, 1.5);
      scene.add(rimCool);

      const rimLime = new THREE.PointLight(0xb8ff45, 0.9, 10);
      rimLime.position.set(2.5, -2.5, -1.2);
      scene.add(rimLime);

      maps = createRealisticBallMaps();
      const geo = new THREE.SphereGeometry(1, 64, 64);
      const mat = new THREE.MeshPhysicalMaterial({
        map: maps.colorMap,
        bumpMap: maps.bumpMap,
        bumpScale: 0.045,
        roughness: 0.42,
        metalness: 0.04,
        clearcoat: 0.45,
        clearcoatRoughness: 0.32,
      });
      ballMesh = new THREE.Mesh(geo, mat);
      // Slight realistic seam-up delivery tilt
      ballMesh.rotation.z = -0.22;
      ballMesh.rotation.x = 0.18;
      scene.add(ballMesh);

      ballMount.appendChild(renderer.domElement);
    } catch {
      renderer = null;
    }

    const getBallScreenMetrics = (vw: number, vh: number) => {
      const imgAspect = 1376 / 768;
      const scrAspect = vw / Math.max(vh, 1);
      const imgW = scrAspect > imgAspect ? vw : vh * imgAspect;
      const imgH = scrAspect > imgAspect ? vw / imgAspect : vh;
      const cx = vw * 0.5 + (0.344 - 0.5) * imgW;
      const cy = vh * 0.5 + (0.652 - 0.5) * imgH;
      const radius = 0.15 * imgH;
      return { cx, cy, radius };
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      pCanvas.width = w * dpr;
      pCanvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (renderer && ballMount) {
        const m = getBallScreenMetrics(w, h);
        const size = Math.max(24, Math.round(m.radius * 2));
        ballMount.style.width = `${size}px`;
        ballMount.style.height = `${size}px`;
        ballMount.style.left = `${Math.round(m.cx - m.radius)}px`;
        ballMount.style.top = `${Math.round(m.cy - m.radius)}px`;
        renderer.setSize(size, size);
      }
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

    const renderOverlay = (now: number) => {
      const t = (now || 0) * 0.001;
      ctx.clearRect(0, 0, w, h);

      const m = getBallScreenMetrics(w, h);
      const ballX = m.cx;
      const ballY = m.cy;
      const ballR = m.radius;

      // Subtle atmospheric stadium glow behind the ball
      const glow = ctx.createRadialGradient(ballX, ballY, ballR * 0.4, ballX, ballY, ballR * 2.8);
      glow.addColorStop(0, "rgba(184, 255, 69, 0.07)");
      glow.addColorStop(0.45, "rgba(175, 200, 225, 0.06)");
      glow.addColorStop(1, "rgba(5, 9, 20, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // True 360° continuous seam rotation on WebGL sphere
      if (renderer && scene && camera && ballMesh) {
        if (!prefersReduced) {
          ballMesh.rotation.y += 0.022;
          ballMesh.rotation.x = 0.18 + Math.sin(t * 0.9) * 0.05;
        }
        renderer.render(scene, camera);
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
      if (maps) {
        maps.colorMap.dispose();
        maps.bumpMap.dispose();
      }
      if (ballMesh) {
        ballMesh.geometry.dispose();
        (ballMesh.material as THREE.Material).dispose();
      }
      if (renderer) {
        renderer.dispose();
        if (renderer.domElement.parentNode === ballMount) {
          ballMount.removeChild(renderer.domElement);
        }
      }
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
        <div
          ref={ballMountRef}
          className="absolute rounded-full overflow-hidden pointer-events-none"
          aria-hidden="true"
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
