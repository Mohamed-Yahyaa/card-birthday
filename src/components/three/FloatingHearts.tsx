"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useStore } from "@/lib/store";
import { useConfig } from "@/lib/config-context";
import type { Presence } from "./SceneSlot";
import { createHeartGeometry } from "./materials";

const dummy = new THREE.Object3D();

/** Instanced glossy hearts rising slowly through the scene. */
export function FloatingHearts({ p, count: requested = 26, spread = 12, depth = 6 }: { p: Presence; count?: number; spread?: number; depth?: number }) {
  const { theme } = useConfig();
  const tier = useStore((s) => s.tier);
  const count = tier === "low" ? Math.round(requested * 0.45) : tier === "medium" ? Math.round(requested * 0.7) : requested;
  const mesh = useRef<THREE.InstancedMesh>(null);

  const geometry = useMemo(() => createHeartGeometry("low"), []);
  const material = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        roughness: 0.25,
        clearcoat: 1,
        clearcoatRoughness: 0.15,
        emissive: new THREE.Color(theme.pink),
        emissiveIntensity: 0.18,
        transparent: true,
        opacity: 0.92,
      }),
    [theme],
  );

  const seeds = useMemo(
    () =>
      Array.from({ length: count }, () => ({
        x: (Math.random() - 0.5) * spread,
        y: Math.random() * 12 - 6,
        z: -Math.random() * depth - 0.5,
        s: 0.12 + Math.random() * 0.22,
        speed: 0.25 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
      })),
    [count, spread, depth],
  );

  useEffect(() => {
    if (!mesh.current) return;
    const colors = [theme.pink, "#ff5c93", theme.blush, "#ffb3cf"].map((c) => new THREE.Color(c));
    for (let i = 0; i < count; i++) mesh.current.setColorAt(i, colors[i % colors.length]);
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
  }, [count, theme]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((state, dt) => {
    const m = mesh.current;
    if (!m) return;
    const t = state.clock.elapsedTime;
    seeds.forEach((s, i) => {
      s.y += s.speed * Math.min(dt, 0.05);
      if (s.y > 7) s.y = -7;
      dummy.position.set(s.x + Math.sin(t * 0.6 + s.phase) * 0.35, s.y, s.z);
      dummy.rotation.set(Math.sin(t + s.phase) * 0.3, Math.sin(t * 0.7 + s.phase) * 0.8, Math.sin(t * 0.5 + s.phase) * 0.25);
      dummy.scale.setScalar(s.s * p.v + 0.0001);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={mesh} args={[geometry, material, count]} frustumCulled={false} />;
}
