"use client";

import { forwardRef, type ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { useStore } from "@/lib/store";

/**
 * Full-screen overlay for a scene's typography and controls. It ignores pointer
 * events so the 3D objects underneath stay interactive; children opt back in.
 */
export const SceneShell = forwardRef<HTMLDivElement, { children: ReactNode; className?: string; label: string }>(function SceneShell(
  { children, className = "", label },
  ref,
) {
  return (
    <section
      ref={ref}
      aria-label={label}
      className={`pointer-events-none fixed inset-0 z-20 flex flex-col items-center px-6 pb-[max(4.5rem,calc(env(safe-area-inset-bottom)+3.5rem))] pt-[max(5.5rem,calc(env(safe-area-inset-top)+4.5rem))] text-center sm:px-10 sm:pb-24 sm:pt-28 ${className}`}
    >
      {children}
    </section>
  );
});

export function ContinueButton({ label = "Continue", className = "", onClick }: { label?: string; className?: string; onClick?: () => void }) {
  const next = useStore((s) => s.next);
  return (
    <MagneticButton variant="ghost" onClick={onClick ?? next} className={`continue ${className}`}>
      {label}
      <ArrowRight className="size-3.5" strokeWidth={1.8} />
    </MagneticButton>
  );
}

/** Small uppercase label with hairlines on either side. */
export function Eyebrow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <p className={`eyebrow flex items-center justify-center gap-4 font-sans text-[0.62rem] font-medium uppercase tracking-[0.45em] text-champagne/85 sm:text-[0.68rem] ${className}`}>
      <span className="hairline w-8 sm:w-14" />
      {children}
      <span className="hairline w-8 sm:w-14" />
    </p>
  );
}
