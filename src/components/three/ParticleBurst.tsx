"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useConfig } from "@/lib/config-context";
import { createGlowPointsMaterial } from "./materials";

interface Burst {
  origin: THREE.Vector3;
  start: number;
  color: THREE.Color;
}

interface ParticleBurstProps {
  /** Increment to trigger a new burst at `origin`. */
  trigger: number;
  origin: [number, number, number];
  /** spiral: magical upward swirl. sphere: firework-style explosion. */
  shape?: "spiral" | "sphere";
  perBurst?: number;
  life?: number;
  maxBursts?: number;
  size?: number;
  speed?: number;
  colors?: string[];
}

/**
 * Pooled glowing particle bursts. Used for the magical candle effect,
 * balloon pops and fireworks.
 */
export function ParticleBurst({ trigger, origin, shape = "sphere", perBurst = 120, life = 1.8, maxBursts = 4, size = 2.4, speed = 1, colors }: ParticleBurstProps) {
  const { theme } = useConfig();
  const palette = useMemo(() => (colors ?? [theme.pink, theme.champagne, theme.white, theme.blush]).map((c) => new THREE.Color(c)), [colors, theme]);
  const total = perBurst * maxBursts;
  const bursts = useRef<Burst[]>([]);
  const clock = useRef(0);
  const slot = useRef(0);

  const { geometry, seeds } = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(total * 3), 3));
    g.setAttribute("aColor", new THREE.BufferAttribute(new Float32Array(total * 3), 3));
    g.setAttribute("aScale", new THREE.BufferAttribute(new Float32Array(total).map(() => 0.5 + Math.random() * 1.5), 1));
    g.setAttribute("aAlpha", new THREE.BufferAttribute(new Float32Array(total), 1));
    const seeds = Array.from({ length: total }, () => {
      const dir = new THREE.Vector3().randomDirection();
      return { dir, speed: 0.6 + Math.random() * 0.8, phase: Math.random() * Math.PI * 2, radius: 0.2 + Math.random() * 1.2 };
    });
    return { geometry: g, seeds };
  }, [total]);

  const material = useMemo(() => createGlowPointsMaterial(size), [size]);

  useEffect(() => {
    if (trigger <= 0) return;
    const index = slot.current % maxBursts;
    slot.current++;
    bursts.current[index] = {
      origin: new THREE.Vector3(...origin),
      start: clock.current,
      color: palette[Math.floor(Math.random() * palette.length)],
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trigger]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((state) => {
    clock.current = state.clock.elapsedTime;
    const pos = geometry.attributes.position as THREE.BufferAttribute;
    const col = geometry.attributes.aColor as THREE.BufferAttribute;
    const alpha = geometry.attributes.aAlpha as THREE.BufferAttribute;
    for (let b = 0; b < maxBursts; b++) {
      const burst = bursts.current[b];
      for (let i = 0; i < perBurst; i++) {
        const idx = b * perBurst + i;
        if (!burst) {
          alpha.setX(idx, 0);
          continue;
        }
        const age = (clock.current - burst.start) / life;
        if (age > 1) {
          alpha.setX(idx, 0);
          continue;
        }
        const s = seeds[idx];
        if (shape === "spiral") {
          const a = s.phase + age * 9 * s.speed;
          const r = s.radius * (0.3 + age * 1.2);
          pos.setXYZ(idx, burst.origin.x + Math.cos(a) * r, burst.origin.y + age * 4.2 * s.speed * speed, burst.origin.z + Math.sin(a) * r);
        } else {
          const e = 1 - Math.pow(1 - age, 3);
          const d = e * 2.6 * s.speed * speed;
          pos.setXYZ(idx, burst.origin.x + s.dir.x * d, burst.origin.y + s.dir.y * d - age * age * 1.4, burst.origin.z + s.dir.z * d);
        }
        const c = i % 4 === 0 ? palette[i % palette.length] : burst.color;
        col.setXYZ(idx, c.r, c.g, c.b);
        alpha.setX(idx, Math.pow(1 - age, 1.4) * (age < 0.05 ? age * 20 : 1));
      }
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
    alpha.needsUpdate = true;
    material.uniforms.uTime.value = clock.current;
    material.uniforms.uPixelRatio.value = state.gl.getPixelRatio();
  });

  return <points geometry={geometry} material={material} frustumCulled={false} />;
}
