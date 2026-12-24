"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

function createCricketBallTextures() {
  const width = 1024;
  const height = 512;

  // Color map: rich crimson leather with subtle grain + raised white seam stitching
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = width;
  colorCanvas.height = height;
  const ctx = colorCanvas.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, "#7f1d1d");
  grad.addColorStop(0.5, "#991b1b");
  grad.addColorStop(1, "#6b1111");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle leather grain
  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    const r = Math.random() * 1.4;
    ctx.fillStyle = i % 2 === 0 ? "rgba(0,0,0,0.12)" : "rgba(255,180,160,0.06)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Equator seam band
  const seamY = height / 2;
  ctx.fillStyle = "#5c0f0f";
  ctx.fillRect(0, seamY - 22, width, 44);

  // Center raised ridge
  ctx.fillStyle = "#b91c1c";
  ctx.fillRect(0, seamY - 3, width, 6);

  // Double stitching rows on both sides of the seam
  const drawStitchRow = (y: number, tilt: number) => {
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 3.2;
    ctx.lineCap = "round";
    for (let x = 0; x < width; x += 22) {
      ctx.beginPath();
      ctx.moveTo(x + 4, y - 5);
      ctx.lineTo(x + 12 + tilt, y + 5);
      ctx.stroke();
    }
  };
  drawStitchRow(seamY - 12, 3);
  drawStitchRow(seamY + 12, -3);

  // Bump map for seam tactile depth
  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bCtx = bumpCanvas.getContext("2d")!;
  bCtx.fillStyle = "#666666";
  bCtx.fillRect(0, 0, width, height);
  bCtx.fillStyle = "#222222";
  bCtx.fillRect(0, seamY - 20, width, 40);
  bCtx.fillStyle = "#eeeeee";
  for (let x = 0; x < width; x += 22) {
    bCtx.fillRect(x + 4, seamY - 16, 8, 9);
    bCtx.fillRect(x + 8, seamY + 7, 8, 9);
  }

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);

  return { colorMap, bumpMap };
}

export function CricketBall3D({ className = "" }: { className?: string }) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const width = container.clientWidth || 380;
    const height = container.clientHeight || 380;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      // Graceful fallback when WebGL is unavailable
      container.innerHTML =
        '<div style="display:flex;align-items:center;justify-content:center;height:100%"><div style="width:210px;height:210px;border-radius:9999px;background:radial-gradient(circle at 32% 30%,#dc2626,#7f1d1d 68%,#3b0a0a);box-shadow:0 0 60px rgba(163,230,53,0.28),inset -18px -18px 36px rgba(0,0,0,0.65);border:2px dashed rgba(248,250,252,0.55)"></div></div>';
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.z = 5.4;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    // Lighting: Stadium floodlights + lime rim + cool sky fill
    const ambient = new THREE.AmbientLight(0xdbeafe, 0.55);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(4, 4, 5);
    scene.add(keyLight);

    const limeRim = new THREE.PointLight(0xa3e635, 3.2, 16);
    limeRim.position.set(-4.2, -1.8, 3.2);
    scene.add(limeRim);

    const skyRim = new THREE.PointLight(0x38bdf8, 2.4, 14);
    skyRim.position.set(3.5, -2.5, -2.5);
    scene.add(skyRim);

    // Realistic Cricket Ball mesh
    const { colorMap, bumpMap } = createCricketBallTextures();
    const ballGeo = new THREE.SphereGeometry(1.42, 64, 64);
    const ballMat = new THREE.MeshPhysicalMaterial({
      map: colorMap,
      bumpMap,
      bumpScale: 0.04,
      roughness: 0.34,
      metalness: 0.06,
      clearcoat: 0.55,
      clearcoatRoughness: 0.25,
    });
    const ball = new THREE.Mesh(ballGeo, ballMat);
    ball.rotation.z = 0.42;
    ball.rotation.x = 0.25;
    scene.add(ball);

    // Subtle glowing orbital stadium ring
    const ringGeo = new THREE.TorusGeometry(1.98, 0.012, 16, 120);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xa3e635,
      transparent: true,
      opacity: 0.35,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2.25;
    ring.rotation.y = 0.25;
    scene.add(ring);

    // Second subtle cyan halo ring
    const ring2Geo = new THREE.TorusGeometry(2.26, 0.008, 12, 120);
    const ring2Mat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.2,
    });
    const ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
    ring2.rotation.x = Math.PI / 1.75;
    ring2.rotation.y = -0.45;
    scene.add(ring2);

    // Floating stadium atmosphere particles
    const particleCount = 65;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 6.5;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 5.5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 3.5;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0xa3e635,
      size: 0.035,
      transparent: true,
      opacity: 0.55,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    let mouseX = 0;
    let mouseY = 0;
    const onPointerMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      mouseX = ((e.clientX - rect.left) / rect.width - 0.5) * 0.6;
      mouseY = ((e.clientY - rect.top) / rect.height - 0.5) * 0.6;
    };
    window.addEventListener("mousemove", onPointerMove);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 380;
      const h = container.clientHeight || 380;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    let rafId = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      if (!reducedMotion) {
        ball.rotation.y += 0.008;
        ball.position.y = Math.sin(t * 1.15) * 0.09;
        ring.rotation.z = t * 0.18;
        ring2.rotation.z = -t * 0.12;
        particles.rotation.y = t * 0.04;
      }
      camera.position.x += (mouseX - camera.position.x) * 0.05;
      camera.position.y += (-mouseY - camera.position.y) * 0.05;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("mousemove", onPointerMove);
      window.removeEventListener("resize", onResize);
      colorMap.dispose();
      bumpMap.dispose();
      ballGeo.dispose();
      ballMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      ring2Geo.dispose();
      ring2Mat.dispose();
      pGeo.dispose();
      pMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className={`w-full h-[320px] sm:h-[380px] lg:h-[430px] select-none ${className}`}
      aria-label="Interactive 3D rotating cricket ball"
    />
  );
}
