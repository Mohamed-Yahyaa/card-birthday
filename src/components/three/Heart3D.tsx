"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { useStore } from "@/lib/store";
import { useConfig } from "@/lib/config-context";
import { pointer } from "@/lib/pointer";
import { audio } from "@/lib/audio";
import { BUDGET } from "@/lib/device";
import type { Presence } from "./SceneSlot";
import { createGlowPointsMaterial, createHeartGeometry, easeOutBack } from "./materials";

/** Double-pulse heartbeat curve, period ~1.1s. */
function beat(t: number) {
  const x = t % 1.1;
  const pulse = (c: number, w: number) => Math.exp(-Math.pow((x - c) / w, 2));
  return pulse(0.12, 0.06) * 1 + pulse(0.34, 0.07) * 0.6;
}

export function Heart3D({ p }: { p: Presence }) {
  const { theme } = useConfig();
  const tier = useStore((s) => s.tier);
  const sfxOn = useStore((s) => s.sfxOn);
  const group = useRef<THREE.Group>(null);
  const heart = useRef<THREE.Mesh>(null);
  const orbit = useRef<THREE.Points>(null);
  const lastBeat = useRef(0);

  const geometry = useMemo(() => createHeartGeometry(tier === "low" ? "low" : "high"), [tier]);
  const material = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: "#ff4f8b",
        roughness: 0.16,
        metalness: 0.05,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
        sheen: 0.8,
        sheenColor: new THREE.Color(theme.blush),
        emissive: new THREE.Color("#ff2f72"),
        emissiveIntensity: 0.12,
        iridescence: 0.25,
      }),
    [theme],
  );

  const { orbitGeo, orbitMat } = useMemo(() => {
    const count = tier === "low" ? 140 : tier === "medium" ? 260 : 420;
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const scale = new Float32Array(count);
    const alpha = new Float32Array(count);
    const colors = [new THREE.Color(theme.pink), new THREE.Color(theme.champagne), new THREE.Color(theme.white)];
    for (let i = 0; i < count; i++) {
      const ring = i % 3;
      const a = Math.random() * Math.PI * 2;
      const r = 1.9 + ring * 0.45 + (Math.random() - 0.5) * 0.35;
      const tilt = [0.35, -0.5, 1.1][ring];
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r * Math.sin(tilt) + (Math.random() - 0.5) * 0.15;
      const z = Math.sin(a) * r * Math.cos(tilt);
      pos.set([x, y, z], i * 3);
      const c = colors[Math.floor(Math.random() * colors.length)];
      col.set([c.r, c.g, c.b], i * 3);
      scale[i] = 0.6 + Math.random() * 1.6;
      alpha[i] = 0.4 + Math.random() * 0.6;
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    g.setAttribute("aScale", new THREE.BufferAttribute(scale, 1));
    g.setAttribute("aAlpha", new THREE.BufferAttribute(alpha, 1));
    return { orbitGeo: g, orbitMat: createGlowPointsMaterial(2.2) };
  }, [tier, theme]);

  useEffect(
    () => () => {
      geometry.dispose();
      orbitGeo.dispose();
    },
    [geometry, orbitGeo],
  );

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const enter = easeOutBack(Math.min(1, p.v));
    const b = beat(t);
    if (heart.current) {
      heart.current.scale.setScalar(Math.max(0.0001, enter * 0.74 * (1 + b * 0.07)));
      material.emissiveIntensity = 0.12 + b * 0.5;
    }
    // Faint audible heartbeat while the scene is fully present.
    const cycle = Math.floor(t / 1.1);
    if (sfxOn && p.v > 0.95 && cycle !== lastBeat.current && cycle % 2 === 0) audio.sfx("heartbeat");
    lastBeat.current = cycle;

    if (group.current) {
      group.current.position.y = Math.sin(t * 0.8) * 0.1 + 0.15 + (1 - p.v) * -0.6;
      group.current.rotation.y = THREE.MathUtils.damp(group.current.rotation.y, pointer.x * 0.5 + Math.sin(t * 0.5) * 0.25 + (1 - p.v) * -Math.PI, 3, dt);
      group.current.rotation.x = THREE.MathUtils.damp(group.current.rotation.x, -pointer.y * 0.2, 3, dt);
    }
    if (orbit.current) {
      orbit.current.rotation.y += dt * 0.25;
      orbit.current.rotation.z = Math.sin(t * 0.2) * 0.15;
      orbit.current.scale.setScalar((0.6 + p.v * 0.4) * 0.82);
    }
    orbitMat.uniforms.uTime.value = t;
    orbitMat.uniforms.uOpacity.value = p.v;
    orbitMat.uniforms.uPixelRatio.value = state.gl.getPixelRatio();
  });

  const count = BUDGET[tier].sparkles;

  return (
    <group ref={group}>
      <mesh ref={heart} geometry={geometry} material={material} castShadow />
      <points ref={orbit} geometry={orbitGeo} material={orbitMat} frustumCulled={false} />
      <pointLight position={[0, 0, 2.2]} intensity={4} color={theme.pink} distance={6} />
      {count > 40 && <pointLight position={[-2, 2, -2]} intensity={6} color={theme.champagne} distance={8} />}
    </group>
  );
}
