"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import gsap from "gsap";
import { useStore } from "@/lib/store";

export interface Presence {
  /** 0 → hidden, 1 → fully present. Animated by GSAP, read inside useFrame. */
  v: number;
}

interface SceneSlotProps {
  index: number | number[];
  enter?: number;
  exit?: number;
  delay?: number;
  children: (presence: Presence) => ReactNode;
}

/**
 * Mounts its 3D content while its scene is active (or while it is animating out)
 * and exposes a GSAP-driven presence value so each object can choreograph its own
 * entrance and exit instead of popping in.
 */
export function SceneSlot({ index, enter = 1.6, exit = 1.1, delay = 0.15, children }: SceneSlotProps) {
  const indices = Array.isArray(index) ? index : [index];
  const active = useStore((s) => indices.includes(s.scene));
  const presence = useMemo<Presence>(() => ({ v: 0 }), []);
  const [exited, setExited] = useState(!active);
  const [prevActive, setPrevActive] = useState(active);

  if (active !== prevActive) {
    setPrevActive(active);
    if (active) setExited(false);
  }

  useEffect(() => {
    const tween = active
      ? gsap.to(presence, { v: 1, duration: enter, delay, ease: "power3.out" })
      : gsap.to(presence, { v: 0, duration: exit, ease: "power2.inOut", onComplete: () => setExited(true) });
    return () => {
      tween.kill();
    };
  }, [active, enter, exit, delay, presence]);

  if (!active && exited) return null;
  return <>{children(presence)}</>;
}
