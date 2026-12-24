"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

export function AiOrb3D({ size = 84 }: { size?: number }) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 20);
    camera.position.z = 3.2;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      container.innerHTML =
        '<div style="width:100%;height:100%;border-radius:9999px;background:radial-gradient(circle at 35% 35%,rgba(163,230,53,0.7),rgba(56,189,248,0.25) 65%,transparent);border:1px solid rgba(56,189,248,0.5)"></div>';
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(size, size);
    container.appendChild(renderer.domElement);

    const coreGeo = new THREE.SphereGeometry(0.68, 32, 32);
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xa3e635,
      transparent: true,
      opacity: 0.35,
    });
    const core = new THREE.Mesh(coreGeo, coreMat);
    scene.add(core);

    const wireGeo = new THREE.IcosahedronGeometry(0.95, 2);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      wireframe: true,
      transparent: true,
      opacity: 0.65,
    });
    const wire = new THREE.Mesh(wireGeo, wireMat);
    scene.add(wire);

    let rafId = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      if (!reducedMotion) {
        wire.rotation.y = t * 0.55;
        wire.rotation.x = t * 0.32;
        const pulse = 1 + Math.sin(t * 2.5) * 0.08;
        core.scale.set(pulse, pulse, pulse);
      }
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      coreGeo.dispose();
      coreMat.dispose();
      wireGeo.dispose();
      wireMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [size]);

  return (
    <div
      ref={mountRef}
      style={{ width: size, height: size }}
      className="mx-auto shrink-0"
      aria-label="Animated 3D Krikbuzz AI orb"
    />
  );
}
