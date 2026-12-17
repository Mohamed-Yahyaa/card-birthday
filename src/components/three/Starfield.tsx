"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import gsap from "gsap";
import { useStore } from "@/lib/store";
import { BUDGET } from "@/lib/device";
import { createGlowPointsMaterial } from "./materials";
import { scrollState } from "@/lib/pointer";

const OPACITY = [1, 0.55, 0.3, 0.75, 0.45, 0.85, 0.5, 0.55];

export function Starfield() {
  const tier = useStore((s) => s.tier);
  const scene = useStore((s) => s.scene);
  const count = BUDGET[tier].stars;
  const points = useRef<THREE.Points>(null);

  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const scale = new Float32Array(count);
    const alpha = new Float32Array(count);
    const palette = [new THREE.Color("#ffffff"), new THREE.Color("#ffe0eb"), new THREE.Color("#f4d6a0"), new THREE.Color("#cfd8ff")];
    for (let i = 0; i < count; i++) {
      // Distribute on a thick shell so stars surround the camera path.
      const r = 18 + Math.random() * 30;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.7;
      pos[i * 3 + 2] = r * Math.cos(phi) - 10;
      const c = palette[Math.floor(Math.random() * palette.length)];
      col.set([c.r, c.g, c.b], i * 3);
      scale[i] = Math.pow(Math.random(), 3) * 3 + 0.4;
      alpha[i] = 0.35 + Math.random() * 0.65;
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    g.setAttribute("aScale", new THREE.BufferAttribute(scale, 1));
    g.setAttribute("aAlpha", new THREE.BufferAttribute(alpha, 1));
    return g;
  }, [count]);

  const material = useMemo(() => createGlowPointsMaterial(1.6), []);

  useEffect(() => {
    const t = gsap.to(material.uniforms.uOpacity, { value: OPACITY[scene], duration: 2.2, ease: "power2.inOut" });
    return () => {
      t.kill();
    };
  }, [scene, material]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((state, dt) => {
    material.uniforms.uTime.value = state.clock.elapsedTime;
    material.uniforms.uPixelRatio.value = state.gl.getPixelRatio();
    if (points.current) {
      points.current.rotation.y += dt * 0.006;
      points.current.rotation.x = THREE.MathUtils.damp(points.current.rotation.x, scrollState.gallery * 0.25, 3, dt);
    }
  });

  return <points ref={points} geometry={geometry} material={material} frustumCulled={false} />;
}
