"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { useStore } from "@/lib/store";
import { useConfig } from "@/lib/config-context";
import { pointer } from "@/lib/pointer";
import { audio } from "@/lib/audio";
import { BUDGET } from "@/lib/device";
import type { Presence } from "./SceneSlot";
import { ParticleBurst } from "./ParticleBurst";

function balloonGeometry(segments: number) {
  const pts: THREE.Vector2[] = [];
  const n = 28;
  for (let i = 0; i <= n; i++) {
    const s = i / n;
    const theta = s * Math.PI;
    const y = -Math.cos(theta) * 0.62;
    // narrower toward the knot for a natural teardrop silhouette
    const r = Math.sin(theta) * 0.5 * (0.72 + 0.28 * Math.pow(s, 0.6));
    pts.push(new THREE.Vector2(Math.max(r, 0.0001), y));
  }
  const g = new THREE.LatheGeometry(pts, segments);
  g.computeVertexNormals();
  return g;
}

interface BalloonState {
  base: THREE.Vector3;
  offset: THREE.Vector3;
  vel: THREE.Vector3;
  color: number;
  phase: number;
  scale: number;
  wish: string | null;
  popped: number; // time popped, or -1
  spawn: number; // time spawned
  rise: number;
}

interface BalloonsProps {
  p: Presence;
  /** interactive: pop-able field. ambient: decorative balloons drifting up the sides. */
  mode?: "interactive" | "ambient";
}

export function Balloons({ p, mode = "interactive" }: BalloonsProps) {
  const config = useConfig();
  const { theme } = config;
  const tier = useStore((s) => s.tier);
  const showWish = useStore((s) => s.showWish);
  const viewport = useThree((s) => s.viewport);
  const size = useThree((s) => s.size);
  const portrait = size.width < size.height;
  const camera = useThree((s) => s.camera);
  const raycaster = useThree((s) => s.raycaster);
  const interactive = mode === "interactive";
  const count = interactive ? BUDGET[tier].balloons : Math.max(6, Math.round(BUDGET[tier].balloons * 0.7));

  const geometry = useMemo(() => balloonGeometry(tier === "low" ? 18 : 36), [tier]);
  const knotGeo = useMemo(() => new THREE.ConeGeometry(0.05, 0.08, 10), []);
  const stringGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.66, 0),
      new THREE.Vector3(0.06, -1.1, 0.02),
      new THREE.Vector3(-0.05, -1.6, 0),
      new THREE.Vector3(0.04, -2.2, -0.02),
    ]);
    return new THREE.TubeGeometry(curve, 24, 0.005, 4, false);
  }, []);

  const palette = useMemo(
    () => [
      { color: theme.pink, metal: false },
      { color: theme.blush, metal: false },
      { color: theme.champagne, metal: true },
      { color: theme.white, metal: false },
      { color: "#e0517f", metal: false },
      { color: "#c9a7ff", metal: false },
    ],
    [theme],
  );
  const materials = useMemo(
    () =>
      palette.map(
        ({ color, metal }) =>
          new THREE.MeshPhysicalMaterial({
            color,
            roughness: metal ? 0.18 : 0.22,
            metalness: metal ? 0.85 : 0,
            clearcoat: 1,
            clearcoatRoughness: 0.08,
            sheen: metal ? 0 : 0.6,
            sheenColor: new THREE.Color("#ffffff"),
            emissive: new THREE.Color(color),
            emissiveIntensity: 0.06,
          }),
      ),
    [palette],
  );
  const stringMat = useMemo(() => new THREE.MeshBasicMaterial({ color: theme.champagne, transparent: true, opacity: 0.55 }), [theme]);

  const halfW = Math.min(viewport.width / 2, 7);

  const balloons = useMemo<BalloonState[]>(() => {
    const wishes = interactive ? [...config.balloons.wishes] : [];
    const order = Array.from({ length: count }, (_, i) => i).sort(() => Math.random() - 0.5);
    const assigned = new Map<number, string>();
    order.slice(0, Math.min(wishes.length, count)).forEach((idx, k) => assigned.set(idx, wishes[k]));
    return Array.from({ length: count }, (_, i) => {
      const x = interactive
        ? THREE.MathUtils.lerp(-1, 1, (i + 0.5) / count) * 5.5 + (Math.random() - 0.5) * 0.8
        : (i % 2 ? 1 : -1) * (3.6 + Math.random() * 2.2);
      return {
        base: new THREE.Vector3(x, interactive ? (Math.random() - 0.5) * 3 + 0.6 : Math.random() * 12 - 6, interactive ? -Math.random() * 2.5 : -1 - Math.random() * 3),
        offset: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        color: i % palette.length,
        phase: Math.random() * Math.PI * 2,
        scale: 0.85 + Math.random() * 0.35,
        wish: assigned.get(i) ?? null,
        popped: -1,
        spawn: 0,
        rise: 0.6 + Math.random() * 0.5,
      };
    });
  }, [count, interactive, config.balloons.wishes, palette.length]);

  const groups = useRef<(THREE.Group | null)[]>([]);
  const [burst, setBurst] = useState({ key: 0, at: [0, 0, 0] as [number, number, number] });
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), []);
  const hit = useMemo(() => new THREE.Vector3(), []);
  const ndc = useMemo(() => new THREE.Vector2(), []);
  const clock = useRef(0);

  useEffect(
    () => () => {
      geometry.dispose();
      stringGeo.dispose();
    },
    [geometry, stringGeo],
  );

  const pop = (i: number) => {
    const b = balloons[i];
    if (b.popped >= 0 || !interactive) return;
    b.popped = clock.current;
    audio.sfx("pop");
    const g = groups.current[i];
    if (g) setBurst((s) => ({ key: s.key + 1, at: [g.position.x, g.position.y, g.position.z] }));
    if (b.wish) {
      showWish(b.wish);
      audio.sfx("sparkle");
      b.wish = null;
    }
  };

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const t = state.clock.elapsedTime;
    clock.current = t;
    // pointer position on the z=0 plane, used to push balloons away
    ndc.set(pointer.x, pointer.y);
    raycaster.setFromCamera(ndc, camera);
    const hasHit = raycaster.ray.intersectPlane(plane, hit) !== null;

    balloons.forEach((b, i) => {
      const g = groups.current[i];
      if (!g) return;

      if (!interactive) {
        b.base.y += b.rise * 0.5 * dt;
        if (b.base.y > 8) b.base.y = -8;
      }

      // spring back to rest, with pointer repulsion
      if (hasHit && pointer.active) {
        const dx = b.base.x + b.offset.x - hit.x;
        const dy = b.base.y + b.offset.y - hit.y;
        const d = Math.hypot(dx, dy);
        if (d < 1.7 && d > 0.0001) {
          const f = (1.7 - d) * 9;
          b.vel.x += (dx / d) * f * dt;
          b.vel.y += (dy / d) * f * dt;
        }
      }
      b.vel.addScaledVector(b.offset, -3.2 * dt);
      b.vel.multiplyScalar(1 - 2.4 * dt);
      b.offset.addScaledVector(b.vel, dt);

      let s = b.scale;
      if (b.popped >= 0) {
        const age = t - b.popped;
        if (age < 0.12) s *= 1 + age * 3;
        else if (age < 3.2) s = 0.0001;
        else {
          // respawn from below, drifting up into place
          b.popped = -1;
          b.spawn = t;
          b.color = (b.color + 2) % palette.length;
          g.children[0].traverse((o) => {
            if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).material = materials[b.color];
          });
        }
      }
      const sinceSpawn = t - b.spawn;
      const spawnRise = b.spawn > 0 && sinceSpawn < 2.5 ? Math.pow(1 - sinceSpawn / 2.5, 3) * -7 : 0;
      const enterRise = (1 - p.v) * (-9 - (i % 4) * 1.5);

      // Portrait screens: narrower but taller field so balloons fill the frame.
      const xScale = portrait ? (interactive ? 0.46 : 0.5) : interactive ? Math.min(1, halfW / 5.8) : Math.min(1, halfW / 5);
      const baseY = interactive && portrait ? (b.base.y - 0.6) * 2.3 + 0.4 : b.base.y;
      g.position.set(
        b.base.x * xScale + b.offset.x + Math.sin(t * 0.5 + b.phase) * 0.15,
        baseY + b.offset.y + Math.sin(t * 0.8 + b.phase) * 0.18 + enterRise + spawnRise,
        b.base.z,
      );
      g.rotation.z = Math.sin(t * 0.6 + b.phase) * 0.08 - b.offset.x * 0.25;
      g.rotation.x = b.offset.y * 0.1;
      g.scale.setScalar(Math.max(0.0001, s * (portrait ? 1.15 : 1)));
    });
  });

  return (
    <group>
      {balloons.map((b, i) => (
        <group key={i} ref={(el) => void (groups.current[i] = el)}>
          <group
            onClick={(e) => {
              e.stopPropagation();
              pop(i);
            }}
            onPointerOver={() => interactive && (document.body.style.cursor = "pointer")}
            onPointerOut={() => (document.body.style.cursor = "")}
          >
            <mesh geometry={geometry} material={materials[b.color]} castShadow />
            <mesh geometry={knotGeo} material={materials[b.color]} position={[0, -0.66, 0]} rotation={[Math.PI, 0, 0]} />
          </group>
          <mesh geometry={stringGeo} material={stringMat} />
        </group>
      ))}
      {interactive && <ParticleBurst trigger={burst.key} origin={burst.at} perBurst={90} life={1.3} maxBursts={4} size={2.4} speed={0.9} />}
    </group>
  );
}
