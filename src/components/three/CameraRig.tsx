"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { useStore } from "@/lib/store";
import { pointer, scrollState } from "@/lib/pointer";

type Shot = { pos: [number, number, number]; look: [number, number, number] };

const SHOTS: Shot[] = [
  { pos: [0, 0.5, 7.2], look: [0, 0.05, 0] }, // gift
  { pos: [0.4, 0.1, 6.4], look: [0, 0.1, 0] }, // heart
  { pos: [0, -0.2, 8.5], look: [0, 0.2, 0] }, // announcement
  { pos: [0, 1.9, 7.4], look: [0, 0.15, 0] }, // cake
  { pos: [0, 0.2, 9.5], look: [0, 0.4, 0] }, // balloons
  { pos: [0, 0, 8], look: [0, 0, 0] }, // gallery
  { pos: [0, 0.3, 6.6], look: [0, 0.1, 0] }, // letter
  { pos: [0, 0.4, 10], look: [0, 0.25, 0] }, // finale
];

/**
 * Cinematic camera: GSAP flies between per-scene shots along a gentle arc, then
 * pointer parallax and scroll progress are layered on top every frame.
 */
export function CameraRig() {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const scene = useStore((s) => s.scene);
  const envelopeOpen = useStore((s) => s.envelopeOpen);
  const reducedMotion = useStore((s) => s.reducedMotion);

  const rig = useMemo(
    () => ({
      pos: new THREE.Vector3(0, 1.2, 13),
      look: new THREE.Vector3(0, 0, 0),
      lift: 0,
      parallax: new THREE.Vector2(),
    }),
    [],
  );

  useEffect(() => {
    const shot = SHOTS[scene];
    let pos = shot.pos;
    let look = shot.look;
    if (scene === 6 && envelopeOpen) {
      pos = [0, 0.9, 5.2];
      look = [0, 0.7, 0];
    }
    const duration = reducedMotion ? 1 : 2.6;
    const tl = gsap.timeline();
    tl.to(rig.pos, { x: pos[0], y: pos[1], z: pos[2], duration, ease: "power3.inOut" }, 0);
    tl.to(rig.look, { x: look[0], y: look[1], z: look[2], duration, ease: "power3.inOut" }, 0);
    // A soft vertical arc during the move makes it read as a crane shot, not a slide.
    if (!reducedMotion) {
      tl.to(rig, { lift: 0.6, duration: duration / 2, ease: "sine.out" }, 0).to(rig, { lift: 0, duration: duration / 2, ease: "sine.in" });
    }
    return () => {
      tl.kill();
    };
  }, [scene, envelopeOpen, rig, reducedMotion]);

  const tmp = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, dt) => {
    const aspect = size.width / Math.max(1, size.height);
    // Pull back on portrait screens so the subject always fits.
    const fit = aspect < 1 ? THREE.MathUtils.clamp(0.95 / aspect, 1, 1.75) : 1;
    const strength = reducedMotion ? 0 : 1;
    rig.parallax.x = THREE.MathUtils.damp(rig.parallax.x, pointer.x * 0.45 * strength, 2.5, dt);
    rig.parallax.y = THREE.MathUtils.damp(rig.parallax.y, pointer.y * 0.25 * strength, 2.5, dt);

    tmp.copy(rig.pos).sub(rig.look).multiplyScalar(fit).add(rig.look);
    tmp.x += rig.parallax.x;
    tmp.y += rig.parallax.y + rig.lift - (scene === 5 ? scrollState.gallery * 1.2 : 0);
    camera.position.copy(tmp);
    camera.lookAt(rig.look.x, rig.look.y - (scene === 5 ? scrollState.gallery * 1.2 : 0), rig.look.z);
  });

  return null;
}
