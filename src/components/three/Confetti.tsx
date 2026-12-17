"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useStore } from "@/lib/store";
import { useConfig } from "@/lib/config-context";
import { BUDGET } from "@/lib/device";
import type { Presence } from "./SceneSlot";

interface ConfettiProps {
  p: Presence;
  /** rain: gentle continuous fall. burst: explodes from origin each time burstKey changes. */
  mode: "rain" | "burst";
  origin?: [number, number, number];
  scale?: number;
  power?: number;
}

const dummy = new THREE.Object3D();

export function Confetti({ p, mode, origin = [0, 0, 0], scale = 1, power = 1 }: ConfettiProps) {
  const { theme } = useConfig();
  const tier = useStore((s) => s.tier);
  const burstKey = useStore((s) => s.burstKey);
  const reducedMotion = useStore((s) => s.reducedMotion);
  const count = Math.round(BUDGET[tier].confetti * scale * (reducedMotion ? 0.4 : 1));
  const mesh = useRef<THREE.InstancedMesh>(null);

  const state = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    const rot = new Float32Array(count * 3);
    const spin = new Float32Array(count * 3);
    const size = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      size[i] = 0.6 + Math.random() * 0.7;
      spin.set([(Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8], i * 3);
      rot.set([Math.random() * 6, Math.random() * 6, Math.random() * 6], i * 3);
      if (mode === "rain") {
        pos.set([(Math.random() - 0.5) * 16, Math.random() * 14 - 4, (Math.random() - 0.5) * 8 - 1], i * 3);
        vel.set([0, -(0.5 + Math.random() * 0.8), 0], i * 3);
      } else {
        pos.set([0, -100, 0], i * 3);
      }
    }
    return { pos, vel, rot, spin, size };
  }, [count, mode]);

  const geometry = useMemo(() => new THREE.PlaneGeometry(0.07, 0.13), []);
  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        side: THREE.DoubleSide,
        roughness: 0.35,
        metalness: 0.45,
        emissive: new THREE.Color("#ffffff"),
        emissiveIntensity: 0.08,
      }),
    [],
  );

  useEffect(() => {
    if (!mesh.current) return;
    const colors = [theme.pink, theme.blush, theme.champagne, theme.white, "#c9a7ff", "#ff5c93"].map((c) => new THREE.Color(c));
    for (let i = 0; i < count; i++) mesh.current.setColorAt(i, colors[i % colors.length]);
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
  }, [count, theme]);

  // Burst: relaunch every particle from the origin.
  useEffect(() => {
    if (mode !== "burst") return;
    const { pos, vel } = state;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const up = 0.35 + Math.random() * 0.9;
      const speed = (3 + Math.random() * 6) * power;
      pos.set([origin[0] + (Math.random() - 0.5) * 0.4, origin[1], origin[2] + (Math.random() - 0.5) * 0.4], i * 3);
      vel.set([Math.cos(a) * speed * (1 - up * 0.5), speed * up * 1.3, Math.sin(a) * speed * 0.6], i * 3);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [burstKey, mode, count, state]);

  useEffect(() => () => {
    geometry.dispose();
    material.dispose();
  }, [geometry, material]);

  useFrame((frame, rawDt) => {
    const m = mesh.current;
    if (!m) return;
    const dt = Math.min(rawDt, 0.05);
    const t = frame.clock.elapsedTime;
    const { pos, vel, rot, spin, size } = state;
    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      if (mode === "burst") {
        vel[i3 + 1] -= 7 * dt;
        vel[i3] *= 1 - 1.6 * dt;
        vel[i3 + 2] *= 1 - 1.6 * dt;
        vel[i3 + 1] = Math.max(vel[i3 + 1], -1.6);
      }
      pos[i3] += (vel[i3] + Math.sin(t * 1.3 + i) * 0.25) * dt;
      pos[i3 + 1] += vel[i3 + 1] * dt;
      pos[i3 + 2] += vel[i3 + 2] * dt;
      if (mode === "rain" && pos[i3 + 1] < -7) pos[i3 + 1] = 7 + Math.random() * 2;
      rot[i3] += spin[i3] * dt;
      rot[i3 + 1] += spin[i3 + 1] * dt;
      rot[i3 + 2] += spin[i3 + 2] * dt;
      dummy.position.set(pos[i3], pos[i3 + 1], pos[i3 + 2]);
      dummy.rotation.set(rot[i3], rot[i3 + 1], rot[i3 + 2]);
      dummy.scale.setScalar(size[i] * p.v + 0.0001);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={mesh} args={[geometry, material, count]} frustumCulled={false} />;
}
