"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import type { LucideIcon } from "lucide-react";

export interface DockItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

interface TabRect {
  left: number;
  width: number;
}

export function LiquidNavDock({
  items,
  compact = false,
}: {
  items: DockItem[];
  compact?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const reducedMotion = useReducedMotion();

  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [rects, setRects] = useState<TabRect[]>([]);

  const activeIdx = Math.max(
    0,
    items.findIndex((it) => it.href === pathname)
  );

  const [dragLeft, setDragLeft] = useState<number | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number>(activeIdx);
  const [isDragging, setIsDragging] = useState(false);
  const [shakeSeq, setShakeSeq] = useState(0);
  const [shakeDir, setShakeDir] = useState(1);

  const dragMeta = useRef<{
    pointerId: number;
    startX: number;
    startLeft: number;
    lensWidth: number;
    moved: boolean;
  } | null>(null);

  const measure = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const cRect = container.getBoundingClientRect();
    const next = items.map((_, i) => {
      const el = itemRefs.current[i];
      if (!el) return { left: 0, width: 0 };
      const r = el.getBoundingClientRect();
      return { left: r.left - cRect.left, width: r.width };
    });
    setRects(next);
  }, [items]);

  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  useEffect(() => {
    setHoverIdx(activeIdx);
  }, [activeIdx]);

  const triggerLand = useCallback(
    (fromIdx: number, toIdx: number, href: string) => {
      if (toIdx !== fromIdx) {
        setShakeDir(toIdx > fromIdx ? 1 : -1);
        setShakeSeq((s) => s + 1);
      }
      if (href !== pathname) {
        router.push(href);
      }
    },
    [pathname, router]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    const currentRect = rects[activeIdx];
    if (!currentRect) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    dragMeta.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startLeft: currentRect.left,
      lensWidth: currentRect.width,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const meta = dragMeta.current;
    const container = containerRef.current;
    if (!meta || !container || rects.length === 0) return;

    const dx = e.clientX - meta.startX;
    if (!meta.moved && Math.abs(dx) > 5) {
      meta.moved = true;
      setIsDragging(true);
    }
    if (!meta.moved) return;

    const maxLeft = Math.max(4, container.clientWidth - meta.lensWidth - 4);
    const clamped = Math.min(maxLeft, Math.max(4, meta.startLeft + dx));
    setDragLeft(clamped);

    const lensCenter = clamped + meta.lensWidth / 2;
    let closest = 0;
    let minDist = Infinity;
    rects.forEach((r, idx) => {
      const center = r.left + r.width / 2;
      const d = Math.abs(lensCenter - center);
      if (d < minDist) {
        minDist = d;
        closest = idx;
      }
    });
    setHoverIdx(closest);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const meta = dragMeta.current;
    if (!meta) return;
    if (e.currentTarget.hasPointerCapture(meta.pointerId)) {
      e.currentTarget.releasePointerCapture(meta.pointerId);
    }

    const wasDragged = meta.moved;
    const targetIdx = hoverIdx;
    dragMeta.current = null;
    setIsDragging(false);
    setDragLeft(null);

    if (wasDragged && items[targetIdx]) {
      triggerLand(activeIdx, targetIdx, items[targetIdx].href);
    }
  };

  const activeRect = rects[activeIdx];
  const targetRect = rects[hoverIdx] || activeRect;
  const lensLeft = dragLeft !== null ? dragLeft : activeRect?.left ?? 0;
  const lensWidth =
    dragLeft !== null
      ? targetRect?.width ?? activeRect?.width ?? 0
      : activeRect?.width ?? 0;

  return (
    <motion.div
      key={shakeSeq}
      animate={
        !reducedMotion && shakeSeq > 0
          ? {
              x: [0, shakeDir * 4.5, -shakeDir * 3, shakeDir * 1.4, 0],
              scale: [1, 1.015, 0.994, 1],
            }
          : { x: 0, scale: 1 }
      }
      transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
      className="inline-block"
    >
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        role="tablist"
        aria-label="Liquid glass navigation"
        className="relative flex items-center gap-1 rounded-2xl p-1 select-none touch-none border border-white/15 bg-white/[0.06] backdrop-blur-2xl shadow-[inset_0_1px_1px_rgba(255,255,255,0.28),0_12px_36px_-10px_rgba(0,0,0,0.75)]"
      >
        {/* Draggable Liquid Lens */}
        {lensWidth > 0 && (
          <motion.div
            aria-hidden="true"
            animate={{
              x: lensLeft,
              width: lensWidth,
              scaleX: isDragging ? 1.07 : 1,
              scaleY: isDragging ? 0.93 : 1,
            }}
            transition={
              isDragging
                ? { type: "tween", duration: 0.04 }
                : { type: "spring", stiffness: 460, damping: 28, mass: 0.8 }
            }
            className="pointer-events-none absolute top-1 bottom-1 left-0 rounded-xl bg-gradient-to-br from-lime-300/95 via-accent/90 to-lime-400/80 border border-white/65 shadow-[inset_0_1px_2px_rgba(255,255,255,0.85),0_6px_22px_-4px_rgba(163,230,53,0.55)] backdrop-blur-md"
          />
        )}

        {items.map((item, idx) => {
          const Icon = item.icon;
          const highlighted = isDragging ? hoverIdx === idx : activeIdx === idx;
          return (
            <button
              key={item.href}
              ref={(el) => {
                itemRefs.current[idx] = el;
              }}
              type="button"
              role="tab"
              aria-selected={activeIdx === idx}
              onClick={() => {
                if (!isDragging) {
                  triggerLand(activeIdx, idx, item.href);
                }
              }}
              className={`relative z-10 flex items-center gap-1.5 rounded-xl transition-colors duration-150 ${
                compact ? "px-3 py-2 text-xs" : "px-3.5 py-2 text-xs sm:text-sm"
              } font-semibold ${
                highlighted
                  ? "text-[#06080F]"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className={compact ? "hidden sm:inline" : ""}>{item.label}</span>
            </button>
          );
        })}
      </div>
    </motion.div>
  );
}
