"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { RoundedBox, Sparkles } from "@react-three/drei";
import gsap from "gsap";
import { useStore } from "@/lib/store";
import { useConfig } from "@/lib/config-context";
import { pointer } from "@/lib/pointer";
import { audio } from "@/lib/audio";
import { BUDGET } from "@/lib/device";
import type { Presence } from "./SceneSlot";
import { easeOutBack, getRadialTexture } from "./materials";

const BODY = { w: 1.5, h: 1.2, d: 1.5, y: -0.25 };
const LID = { w: 1.64, h: 0.32, d: 1.64 };
const LID_Y = BODY.y + BODY.h / 2 + LID.h / 2 - 0.02;

function useLoopGeometry() {
  return useMemo(() => {
    // A teardrop-shaped closed path: the classic silhouette of a ribbon bow loop.
    const curve = new THREE.CatmullRomCurve3(
      [
        [0, 0, 0],
        [0.16, 0.13, 0.02],
        [0.36, 0.22, 0.02],
        [0.52, 0.18, 0],
        [0.56, 0.06, -0.02],
        [0.44, -0.02, -0.02],
        [0.2, 0.0, 0],
      ].map(([x, y, z]) => new THREE.Vector3(x, y, z)),
      true,
      "centripetal",
    );
    const geo = new THREE.TubeGeometry(curve, 96, 0.075, 12, true);
    // flatten the tube into a ribbon
    geo.scale(1, 1, 0.38);
    geo.computeVertexNormals();
    return geo;
  }, []);
}

function Bow({ material }: { material: THREE.Material }) {
  const loop = useLoopGeometry();
  return (
    <group position={[0, LID.h / 2 + 0.02, 0]}>
      {[-1, 1].map((side) => (
        <group key={side} scale={[side, 1, 1]} rotation={[0, side * 0.35, 0]}>
          <mesh geometry={loop} material={material} rotation={[0, 0, 0.55]} position={[0.04, 0.05, 0]} castShadow />
        </group>
      ))}
      {[-1, 1].map((side) => (
        <mesh key={`tail${side}`} material={material} position={[side * 0.2, 0.02, 0.16]} rotation={[-0.25, side * 0.6, side * 0.25]}>
          <boxGeometry args={[0.13, 0.015, 0.52]} />
        </mesh>
      ))}
      <mesh material={material} position={[0, 0.08, 0]} scale={[1.1, 0.8, 0.85]} castShadow>
        <sphereGeometry args={[0.11, 24, 24]} />
      </mesh>
    </group>
  );
}

export function GiftBox({ p }: { p: Presence }) {
  const { theme } = useConfig();
  const opening = useStore((s) => s.giftOpening);
  const openGift = useStore((s) => s.openGift);
  const tier = useStore((s) => s.tier);
  const reducedMotion = useStore((s) => s.reducedMotion);
  const [hovered, setHovered] = useState(false);

  const root = useRef<THREE.Group>(null);
  const lid = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);
  const beam = useRef<THREE.Mesh>(null);
  const inner = useRef<THREE.MeshStandardMaterial>(null);

  const anim = useMemo(() => ({ shake: 0, lidY: 0, lidRot: 0, lidZ: 0, glow: 0, beam: 0, body: 1, hover: 0 }), []);

  const materials = useMemo(
    () => ({
      velvet: new THREE.MeshPhysicalMaterial({
        color: "#171b44",
        roughness: 0.62,
        sheen: 1,
        sheenColor: new THREE.Color(theme.pink),
        sheenRoughness: 0.45,
        clearcoat: 0.15,
      }),
      ribbon: new THREE.MeshPhysicalMaterial({
        color: theme.champagne,
        metalness: 0.6,
        roughness: 0.28,
        envMapIntensity: 1.6,
        emissive: new THREE.Color(theme.champagne),
        emissiveIntensity: 0.16,
        clearcoat: 0.6,
        clearcoatRoughness: 0.2,
        sheen: 0.5,
        sheenColor: new THREE.Color("#fff1d6"),
      }),
      beam: new THREE.ShaderMaterial({
        uniforms: { uOpacity: { value: 0 }, uColor: { value: new THREE.Color("#ffd9b0") } },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `uniform float uOpacity; uniform vec3 uColor; varying vec2 vUv;
          void main(){ float a = pow(1.0 - vUv.y, 2.2) * (0.6 + 0.4 * sin(vUv.x * 40.0)) * uOpacity; gl_FragColor = vec4(uColor * 2.5, a); }`,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    }),
    [theme],
  );

  useEffect(() => {
    if (!opening) return;
    const tl = gsap.timeline({ onComplete: () => useStore.getState().go(1) });
    if (!reducedMotion) tl.to(anim, { shake: 1, duration: 0.85, ease: "power2.in" });
    tl.add(() => audio.sfx("chime"))
      .to(anim, { shake: 0, duration: 0.2 })
      .to(anim, { lidY: 4.5, lidRot: 1.9, lidZ: -1.2, duration: 1.5, ease: "power3.out" }, "<")
      .to(anim, { glow: 1, duration: 0.7, ease: "power2.out" }, "<")
      .to(anim, { beam: 1, duration: 1.1, ease: "power2.out" }, "<0.1")
      .add(() => useStore.getState().flash(), "-=0.35")
      .to(anim, { body: 0, duration: 0.9, ease: "back.in(1.6)" }, "-=0.1")
      .to(anim, { beam: 0, glow: 0, duration: 0.6 }, "<0.3");
    return () => {
      tl.kill();
    };
  }, [opening, anim, reducedMotion]);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const g = root.current;
    if (!g) return;
    anim.hover = THREE.MathUtils.damp(anim.hover, hovered && !opening ? 1 : 0, 6, dt);
    const enter = easeOutBack(Math.min(1, p.v));
    const s = Math.max(0.0001, enter * 0.82 * (1 + anim.hover * 0.06));
    g.scale.setScalar(s);
    g.position.y = -0.45 + Math.sin(t * 0.9) * 0.1 + (1 - p.v) * -1.2 + Math.sin(t * 61) * 0.02 * anim.shake;
    g.position.x = Math.sin(t * 47) * 0.035 * anim.shake;

    const targetY = pointer.x * 0.55 + Math.sin(t * 0.3) * 0.25 - 0.55;
    const targetX = -pointer.y * 0.22 + 0.18;
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, targetY + (1 - p.v) * -2, 3, dt);
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, targetX, 3, dt);
    g.rotation.z = Math.sin(t * 53) * 0.05 * anim.shake;

    if (lid.current) {
      lid.current.position.set(0, LID_Y + anim.lidY + anim.hover * 0.05, anim.lidZ);
      lid.current.rotation.set(-anim.lidRot, anim.lidRot * 0.6, anim.lidRot * 0.3);
    }
    if (body.current) body.current.scale.setScalar(Math.max(0.0001, anim.body));
    if (light.current) light.current.intensity = anim.glow * 45 + anim.hover * 2;
    if (inner.current) inner.current.emissiveIntensity = 0.2 + anim.glow * 6;
    if (beam.current) {
      beam.current.scale.set(1, Math.max(0.0001, anim.beam), 1);
      materials.beam.uniforms.uOpacity.value = anim.beam * 0.9;
    }
  });

  const sparkles = BUDGET[tier].sparkles;

  return (
    <group>
      <group
        ref={root}
        onClick={(e) => {
          e.stopPropagation();
          openGift();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = "";
        }}
      >
        <group ref={body}>
          <RoundedBox args={[BODY.w, BODY.h, BODY.d]} radius={0.05} smoothness={4} position={[0, BODY.y, 0]} material={materials.velvet} castShadow receiveShadow />
          <mesh position={[0, BODY.y, 0]} material={materials.ribbon}>
            <boxGeometry args={[0.26, BODY.h + 0.01, BODY.d + 0.02]} />
          </mesh>
          <mesh position={[0, BODY.y, 0]} material={materials.ribbon}>
            <boxGeometry args={[BODY.w + 0.02, BODY.h + 0.01, 0.26]} />
          </mesh>
          {/* glowing interior revealed when the lid lifts */}
          <mesh position={[0, BODY.y + BODY.h / 2 + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[BODY.w - 0.08, BODY.d - 0.08]} />
            <meshStandardMaterial ref={inner} color="#2a1020" emissive="#ffc7a0" emissiveIntensity={0.2} toneMapped={false} />
          </mesh>
          <pointLight ref={light} position={[0, BODY.y + BODY.h / 2 + 0.4, 0]} color="#ffcfa8" intensity={0} distance={9} decay={1.6} />
          <mesh ref={beam} position={[0, BODY.y + BODY.h / 2, 0]} material={materials.beam}>
            <cylinderGeometry args={[1.6, 0.68, 6, 48, 1, true]} />
          </mesh>
        </group>

        <group ref={lid} position={[0, LID_Y, 0]}>
          <RoundedBox args={[LID.w, LID.h, LID.d]} radius={0.04} smoothness={4} material={materials.velvet} castShadow />
          <mesh material={materials.ribbon}>
            <boxGeometry args={[0.27, LID.h + 0.012, LID.d + 0.012]} />
          </mesh>
          <mesh material={materials.ribbon}>
            <boxGeometry args={[LID.w + 0.012, LID.h + 0.012, 0.27]} />
          </mesh>
          <Bow material={materials.ribbon} />
        </group>
      </group>

      <Sparkles count={sparkles} scale={[5, 4, 4]} size={3} speed={0.35} opacity={0.9} color={theme.champagne} noise={0.6} />
      <Sparkles count={Math.round(sparkles / 2)} scale={[6, 5, 5]} size={2} speed={0.25} opacity={0.7} color={theme.pink} />

      {/* soft contact glow under the box */}
      <mesh position={[0, -1.45, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[4.2, 4.2]} />
        <meshBasicMaterial color={theme.pink} map={getRadialTexture()} transparent opacity={0.22} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  );
}
