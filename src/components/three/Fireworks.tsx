"use client";

import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { audio } from "@/lib/audio";
import { ParticleBurst } from "./ParticleBurst";

/** Elegant, unhurried fireworks blooming in the distance. */
export function Fireworks() {
  const tier = useStore((s) => s.tier);
  const reducedMotion = useStore((s) => s.reducedMotion);
  const [shot, setShot] = useState({ key: 0, at: [0, 2, -6] as [number, number, number] });

  useEffect(() => {
    if (reducedMotion) return;
    let id: number;
    const launch = () => {
      setShot((s) => ({
        key: s.key + 1,
        at: [(Math.random() - 0.5) * 12, 1.2 + Math.random() * 3, -5 - Math.random() * 4],
      }));
      if (Math.random() > 0.5) audio.sfx("firework");
      id = window.setTimeout(launch, 900 + Math.random() * 1300);
    };
    id = window.setTimeout(launch, 600);
    return () => window.clearTimeout(id);
  }, [reducedMotion]);

  if (reducedMotion) return null;
  return <ParticleBurst trigger={shot.key} origin={shot.at} perBurst={tier === "low" ? 70 : 140} life={2.2} maxBursts={5} size={3} speed={1.4} />;
}
