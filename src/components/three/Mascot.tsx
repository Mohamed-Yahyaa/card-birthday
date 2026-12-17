"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import gsap from "gsap";
import { useStore } from "@/lib/store";
import { useConfig } from "@/lib/config-context";
import { pointer } from "@/lib/pointer";
import { audio } from "@/lib/audio";
import type { Presence } from "./SceneSlot";
import { createHeartGeometry } from "./materials";

/** A plush teddy in a party hat who waves, follows the cursor and jumps when tapped. */
export function Mascot({ p, position = [0, 0, 0], scale = 1 }: { p: Presence; position?: [number, number, number]; scale?: number }) {
  const { theme } = useConfig();
  const burst = useStore((s) => s.burst);
  const root = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const arm = useRef<THREE.Group>(null);
  const jump = useRef({ v: 0 });

  const m = useMemo(
    () => ({
      fur: new THREE.MeshPhysicalMaterial({ color: "#efcfb4", roughness: 0.85, sheen: 1, sheenColor: new THREE.Color("#fff4ea"), sheenRoughness: 0.6 }),
      light: new THREE.MeshPhysicalMaterial({ color: "#fbeadb", roughness: 0.85, sheen: 1, sheenColor: new THREE.Color("#ffffff") }),
      pink: new THREE.MeshPhysicalMaterial({ color: theme.pink, roughness: 0.4, clearcoat: 0.6, sheen: 0.4, sheenColor: new THREE.Color(theme.blush) }),
      dark: new THREE.MeshPhysicalMaterial({ color: "#20141a", roughness: 0.1, clearcoat: 1 }),
      white: new THREE.MeshBasicMaterial({ color: "#ffffff" }),
      gold: new THREE.MeshPhysicalMaterial({ color: theme.champagne, metalness: 1, roughness: 0.22 }),
      blush: new THREE.MeshBasicMaterial({ color: "#ff8db8", transparent: true, opacity: 0.45, depthWrite: false }),
    }),
    [theme],
  );
  const heartGeo = useMemo(() => createHeartGeometry("low"), []);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const g = root.current;
    if (!g) return;
    const drop = Math.pow(1 - Math.min(1, p.v), 2) * 6;
    const hop = Math.sin(jump.current.v * Math.PI) * 0.7;
    g.position.set(position[0], position[1] + drop + hop + Math.abs(Math.sin(t * 2.2)) * 0.06, position[2]);
    g.scale.setScalar(scale * Math.max(0.0001, p.v));
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, pointer.x * 0.5, 3, dt);
    g.rotation.z = Math.sin(t * 1.1) * 0.04;
    if (head.current) {
      head.current.rotation.x = THREE.MathUtils.damp(head.current.rotation.x, -pointer.y * 0.25, 4, dt);
      head.current.rotation.z = Math.sin(t * 0.9) * 0.08;
    }
    if (arm.current) arm.current.rotation.z = 2.3 + Math.sin(t * 6) * 0.35 * (0.5 + 0.5 * Math.sin(t * 0.7));
  });

  const onTap = () => {
    audio.sfx("boop");
    burst();
    gsap.fromTo(jump.current, { v: 0 }, { v: 1, duration: 0.6, ease: "power1.inOut" });
  };

  return (
    <group
      ref={root}
      onClick={(e) => {
        e.stopPropagation();
        onTap();
      }}
      onPointerOver={() => (document.body.style.cursor = "pointer")}
      onPointerOut={() => (document.body.style.cursor = "")}
    >
      {/* body */}
      <mesh material={m.fur} position={[0, -0.9, 0]} scale={[1, 1.08, 0.9]} castShadow>
        <sphereGeometry args={[0.66, 40, 40]} />
      </mesh>
      <mesh material={m.light} position={[0, -0.88, 0.42]} scale={[1, 1.05, 0.5]}>
        <sphereGeometry args={[0.42, 32, 32]} />
      </mesh>
      {/* legs */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.34, -1.5, 0.22]}>
          <mesh material={m.fur} scale={[1, 0.8, 1.2]}>
            <sphereGeometry args={[0.26, 24, 24]} />
          </mesh>
          <mesh material={m.light} position={[0, 0, 0.27]} scale={[1, 1, 0.3]}>
            <sphereGeometry args={[0.15, 20, 20]} />
          </mesh>
        </group>
      ))}
      {/* left arm resting, right arm waving */}
      <mesh material={m.fur} position={[-0.62, -0.78, 0.12]} rotation={[0, 0, -0.5]}>
        <capsuleGeometry args={[0.15, 0.36, 8, 16]} />
      </mesh>
      <group ref={arm} position={[0.55, -0.58, 0.08]}>
        <mesh material={m.fur} position={[0, -0.28, 0]}>
          <capsuleGeometry args={[0.15, 0.36, 8, 16]} />
        </mesh>
      </group>
      {/* bow tie */}
      {[-1, 1].map((s) => (
        <mesh key={`bow${s}`} material={m.pink} position={[s * 0.13, -0.33, 0.5]} rotation={[0, 0, s * Math.PI / 2]}>
          <coneGeometry args={[0.1, 0.2, 16]} />
        </mesh>
      ))}
      <mesh material={m.gold} position={[0, -0.33, 0.53]}>
        <sphereGeometry args={[0.05, 12, 12]} />
      </mesh>

      {/* head */}
      <group ref={head} position={[0, 0.12, 0]}>
        <mesh material={m.fur} castShadow>
          <sphereGeometry args={[0.6, 48, 48]} />
        </mesh>
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.44, 0.44, -0.02]}>
            <mesh material={m.fur}>
              <sphereGeometry args={[0.2, 24, 24]} />
            </mesh>
            <mesh material={m.pink} position={[0, 0, 0.1]} scale={[1, 1, 0.4]}>
              <sphereGeometry args={[0.11, 20, 20]} />
            </mesh>
          </group>
        ))}
        <mesh material={m.light} position={[0, -0.1, 0.48]} scale={[1.15, 0.85, 0.75]}>
          <sphereGeometry args={[0.24, 32, 32]} />
        </mesh>
        <mesh material={m.dark} position={[0, -0.02, 0.68]} scale={[1.3, 0.9, 0.9]}>
          <sphereGeometry args={[0.07, 20, 20]} />
        </mesh>
        {[-1, 1].map((s) => (
          <group key={`eye${s}`} position={[s * 0.21, 0.12, 0.5]}>
            <mesh material={m.dark}>
              <sphereGeometry args={[0.065, 20, 20]} />
            </mesh>
            <mesh material={m.white} position={[0.02, 0.025, 0.05]}>
              <sphereGeometry args={[0.018, 10, 10]} />
            </mesh>
          </group>
        ))}
        {[-1, 1].map((s) => (
          <mesh key={`cheek${s}`} material={m.blush} position={[s * 0.34, -0.08, 0.45]} rotation={[0, s * 0.6, 0]}>
            <circleGeometry args={[0.08, 24]} />
          </mesh>
        ))}
        {/* party hat */}
        <group position={[0.12, 0.62, 0]} rotation={[0, 0, -0.28]}>
          <mesh material={m.pink} position={[0, 0.25, 0]}>
            <coneGeometry args={[0.24, 0.55, 32]} />
          </mesh>
          <mesh material={m.gold} position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.235, 0.025, 10, 40]} />
          </mesh>
          <mesh material={m.gold} position={[0, 0.55, 0]}>
            <sphereGeometry args={[0.07, 16, 16]} />
          </mesh>
        </group>
      </group>
      {/* little heart held to the chest */}
      <mesh geometry={heartGeo} material={m.pink} position={[-0.3, -0.7, 0.62]} rotation={[0, 0.2, 0.2]} scale={0.1} />
    </group>
  );
}
