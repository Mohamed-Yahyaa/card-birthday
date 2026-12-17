"use client";

import { useRef, type ReactNode } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { audio } from "@/lib/audio";

interface MagneticButtonProps {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "ghost";
  className?: string;
  ariaLabel?: string;
  disabled?: boolean;
}

/** A pill button that leans toward the cursor and springs back on release. */
export function MagneticButton({ children, onClick, variant = "primary", className = "", ariaLabel, disabled }: MagneticButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const inner = useRef<HTMLSpanElement>(null);
  const glow = useRef<HTMLSpanElement>(null);
  const quick = useRef<{ x: gsap.QuickToFunc; y: gsap.QuickToFunc; ix: gsap.QuickToFunc; iy: gsap.QuickToFunc } | null>(null);

  useGSAP(() => {
    if (!ref.current || !inner.current) return;
    const opts = { duration: 0.6, ease: "elastic.out(1, 0.4)" };
    quick.current = {
      x: gsap.quickTo(ref.current, "x", opts),
      y: gsap.quickTo(ref.current, "y", opts),
      ix: gsap.quickTo(inner.current, "x", opts),
      iy: gsap.quickTo(inner.current, "y", opts),
    };
  });

  const move = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !ref.current || !quick.current) return;
    const r = ref.current.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    quick.current.x(dx * 0.35);
    quick.current.y(dy * 0.45);
    quick.current.ix(dx * 0.15);
    quick.current.iy(dy * 0.2);
    if (glow.current) {
      glow.current.style.setProperty("--gx", `${e.clientX - r.left}px`);
      glow.current.style.setProperty("--gy", `${e.clientY - r.top}px`);
    }
  };

  const leave = () => {
    quick.current?.x(0);
    quick.current?.y(0);
    quick.current?.ix(0);
    quick.current?.iy(0);
  };

  const base =
    "group pointer-events-auto relative inline-flex items-center justify-center overflow-hidden rounded-full font-sans text-[0.72rem] font-semibold uppercase tracking-[0.32em] transition-[box-shadow,background-color] duration-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne/80 focus-visible:ring-offset-2 focus-visible:ring-offset-midnight disabled:opacity-40 sm:text-xs";
  const styles =
    variant === "primary"
      ? "px-9 py-4 text-midnight bg-[linear-gradient(120deg,#f4d6a0,#fff1dc_40%,#ffc6da_70%,#f4d6a0)] shadow-[0_0_0_1px_rgba(255,249,245,0.4)_inset,0_18px_50px_-12px_rgba(255,141,184,0.55)] hover:shadow-[0_0_0_1px_rgba(255,249,245,0.6)_inset,0_22px_70px_-10px_rgba(255,141,184,0.85)]"
      : "px-7 py-3.5 text-warm/90 bg-white/[0.04] shadow-[0_0_0_1px_rgba(244,214,160,0.35)_inset] backdrop-blur-sm hover:bg-white/[0.08] hover:shadow-[0_0_0_1px_rgba(244,214,160,0.7)_inset,0_10px_40px_-12px_rgba(244,214,160,0.5)]";

  return (
    <button
      ref={ref}
      type="button"
      aria-label={ariaLabel}
      disabled={disabled}
      className={`${base} ${styles} ${className}`}
      onPointerMove={move}
      onPointerLeave={leave}
      onPointerEnter={() => audio.sfx("sparkle")}
      onClick={() => {
        audio.unlock();
        onClick?.();
      }}
    >
      <span
        ref={glow}
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{ background: "radial-gradient(120px circle at var(--gx, 50%) var(--gy, 50%), rgba(255,255,255,0.45), transparent 60%)" }}
      />
      <span ref={inner} className="relative z-10 inline-flex items-center gap-3">
        {children}
      </span>
    </button>
  );
}
