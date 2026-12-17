"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import gsap from "gsap";
import { useStore } from "@/lib/store";
import { useConfig } from "@/lib/config-context";
import { pointer } from "@/lib/pointer";
import { audio } from "@/lib/audio";
import { BUDGET } from "@/lib/device";
import type { Presence } from "./SceneSlot";
import { createHeartGeometry, createPaperTexture, easeOutBack } from "./materials";
import { ParticleBurst } from "./ParticleBurst";

const W = 3.2;
const H = 2.1;
const FLAP_DEPTH = H * 0.62;

export function Envelope({ p }: { p: Presence }) {
  const { theme } = useConfig();
  const open = useStore((s) => s.envelopeOpen);
  const openEnvelope = useStore((s) => s.openEnvelope);
  const tier = useStore((s) => s.tier);
  const reducedMotion = useStore((s) => s.reducedMotion);
  const [hovered, setHovered] = useState(false);
  const [sealBurst, setSealBurst] = useState(0);

  const root = useRef<THREE.Group>(null);
  const flap = useRef<THREE.Group>(null);
  const seal = useRef<THREE.Group>(null);
  const letter = useRef<THREE.Mesh>(null);
  const anim = useMemo(() => ({ flap: 0, seal: 1, sealDrop: 0, letterY: 0, letterZ: 0, hover: 0, fade: 1 }), []);

  const { paper, inner, letterTex } = useMemo(
    () => ({
      paper: createPaperTexture("#f4e6d2"),
      inner: createPaperTexture("#e9cfc0"),
      letterTex: createPaperTexture("#fffaf3", true),
    }),
    [],
  );

  const mats = useMemo(
    () => ({
      back: new THREE.MeshPhysicalMaterial({ map: inner, roughness: 0.85, sheen: 0.4, sheenColor: new THREE.Color("#fff2e0") }),
      paper: new THREE.MeshPhysicalMaterial({ map: paper, roughness: 0.8, sheen: 0.5, sheenColor: new THREE.Color("#fff6ea"), side: THREE.DoubleSide }),
      letter: new THREE.MeshStandardMaterial({ map: letterTex, roughness: 0.9, transparent: true }),
      wax: new THREE.MeshPhysicalMaterial({ color: "#b02a55", roughness: 0.32, clearcoat: 0.9, clearcoatRoughness: 0.25, emissive: new THREE.Color("#5a0f26"), emissiveIntensity: 0.3 }),
      gold: new THREE.MeshPhysicalMaterial({ color: theme.champagne, metalness: 1, roughness: 0.25 }),
      line: new THREE.LineBasicMaterial({ color: theme.champagne, transparent: true, opacity: 0.85 }),
    }),
    [paper, inner, letterTex, theme],
  );

  const { pocketGeo, flapGeo, flapEdges, pocketEdges } = useMemo(() => {
    const pocket = new THREE.Shape();
    pocket.moveTo(-W / 2, -H / 2);
    pocket.lineTo(W / 2, -H / 2);
    pocket.lineTo(W / 2, H / 2 - 0.02);
    pocket.lineTo(0, -H * 0.08);
    pocket.lineTo(-W / 2, H / 2 - 0.02);
    pocket.closePath();
    const flapShape = new THREE.Shape();
    flapShape.moveTo(-W / 2, 0);
    flapShape.lineTo(W / 2, 0);
    flapShape.quadraticCurveTo(W * 0.06, -FLAP_DEPTH * 0.92, 0, -FLAP_DEPTH);
    flapShape.quadraticCurveTo(-W * 0.06, -FLAP_DEPTH * 0.92, -W / 2, 0);
    const pocketGeo = new THREE.ShapeGeometry(pocket);
    const flapGeo = new THREE.ShapeGeometry(flapShape, 24);
    // map UVs to the texture
    [pocketGeo, flapGeo].forEach((g) => {
      const pos = g.attributes.position;
      const uv = new Float32Array(pos.count * 2);
      for (let i = 0; i < pos.count; i++) {
        uv[i * 2] = pos.getX(i) / W + 0.5;
        uv[i * 2 + 1] = pos.getY(i) / H + 0.5;
      }
      g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    });
    const flapEdges = new THREE.BufferGeometry().setFromPoints(flapShape.getPoints(32).map((v) => new THREE.Vector3(v.x, v.y, 0.002)));
    const pocketEdges = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-W / 2, H / 2 - 0.02, 0.002),
      new THREE.Vector3(0, -H * 0.08, 0.002),
      new THREE.Vector3(W / 2, H / 2 - 0.02, 0.002),
    ]);
    return { pocketGeo, flapGeo, flapEdges, pocketEdges };
  }, []);

  const heartGeo = useMemo(() => createHeartGeometry("low"), []);

  const lines = useMemo(() => {
    const border = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-W / 2 + 0.08, -H / 2 + 0.08, 0),
      new THREE.Vector3(W / 2 - 0.08, -H / 2 + 0.08, 0),
      new THREE.Vector3(W / 2 - 0.08, -H / 2 + 0.2, 0),
      new THREE.Vector3(-W / 2 + 0.08, -H / 2 + 0.2, 0),
    ]);
    return {
      flap: new THREE.Line(flapEdges, mats.line),
      pocket: new THREE.Line(pocketEdges, mats.line),
      border: new THREE.LineLoop(border, mats.line),
    };
  }, [flapEdges, pocketEdges, mats.line]);

  useEffect(() => {
    if (!open) return;
    const tl = gsap.timeline({ onComplete: () => useStore.getState().showLetter() });
    tl.to(anim, { seal: 1.25, duration: 0.18, ease: "power2.out" })
      .add(() => setSealBurst((s) => s + 1))
      .to(anim, { seal: 0, sealDrop: 1, duration: 0.5, ease: "power2.in" })
      .to(anim, { flap: 1, duration: reducedMotion ? 0.4 : 1.1, ease: "power3.inOut" }, "-=0.25")
      .add(() => audio.sfx("paper"), "-=0.4")
      .to(anim, { letterY: 1, duration: reducedMotion ? 0.5 : 1.3, ease: "power3.inOut" }, "-=0.15")
      .to(anim, { letterZ: 1, duration: 0.9, ease: "power3.inOut" }, "-=0.3")
      .to(anim, { fade: 0, duration: 0.5 }, "-=0.25");
    return () => {
      tl.kill();
    };
  }, [open, anim, reducedMotion]);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const g = root.current;
    if (!g) return;
    anim.hover = THREE.MathUtils.damp(anim.hover, hovered && !open ? 1 : 0, 6, dt);
    const enter = easeOutBack(Math.min(1, p.v));
    g.scale.setScalar(Math.max(0.0001, enter * (1 + anim.hover * 0.04)));
    g.position.y = Math.sin(t * 0.9) * 0.08 + (1 - p.v) * -1.5 - anim.letterZ * 1.1;
    const still = open ? 0.2 : 1;
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, pointer.x * 0.35 * still + (1 - p.v) * 0.8, 3, dt);
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, -pointer.y * 0.18 * still + Math.sin(t * 0.6) * 0.03, 3, dt);
    g.rotation.z = Math.sin(t * 0.5) * 0.02 * still;

    if (flap.current) flap.current.rotation.x = -anim.flap * Math.PI * 0.94;
    // the flap passes behind the letter once it is open
    if (flap.current) flap.current.position.z = anim.flap > 0.55 ? -0.012 : 0.045;
    if (seal.current) {
      seal.current.scale.setScalar(Math.max(0.0001, anim.seal));
      seal.current.position.y = -FLAP_DEPTH + 0.08 - anim.sealDrop * 0.6;
      seal.current.rotation.z = anim.sealDrop * 2.5;
    }
    if (letter.current) {
      letter.current.position.y = -0.05 + anim.letterY * H * 0.78;
      letter.current.position.z = 0.015 + anim.letterZ * 0.9;
      letter.current.scale.setScalar(1 + anim.letterZ * 0.12);
      mats.letter.opacity = anim.fade;
    }
    mats.wax.emissiveIntensity = 0.3 + anim.hover * 0.5 + Math.sin(t * 2) * 0.05;
  });

  return (
    <group>
      <group
        ref={root}
        onClick={(e) => {
          e.stopPropagation();
          openEnvelope();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = open ? "" : "pointer";
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = "";
        }}
      >
        {/* back panel */}
        <mesh material={mats.back} position={[0, 0, -0.01]} castShadow>
          <boxGeometry args={[W, H, 0.02]} />
        </mesh>
        {/* letter tucked inside */}
        <mesh ref={letter} material={mats.letter} position={[0, -0.05, 0.015]}>
          <planeGeometry args={[W * 0.9, H * 0.86]} />
        </mesh>
        {/* front pocket */}
        <mesh geometry={pocketGeo} material={mats.paper} position={[0, 0, 0.03]} />
        <primitive object={lines.pocket} position={[0, 0, 0.03]} />
        {/* gold border */}
        <primitive object={lines.border} position={[0, 0, 0.034]} />

        {/* hinged flap */}
        <group ref={flap} position={[0, H / 2 - 0.01, 0.045]}>
          <mesh geometry={flapGeo} material={mats.paper} castShadow />
          <primitive object={lines.flap} />
          <group ref={seal} position={[0, -FLAP_DEPTH + 0.08, 0.04]}>
            <mesh material={mats.wax} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.3, 0.32, 0.06, 40]} />
            </mesh>
            <mesh material={mats.wax} position={[0, 0, 0.012]}>
              <torusGeometry args={[0.3, 0.035, 10, 40]} />
            </mesh>
            <mesh material={mats.gold} geometry={heartGeo} position={[0, 0, 0.04]} scale={0.085} />
          </group>
        </group>
      </group>

      <ParticleBurst trigger={sealBurst} origin={[0, H / 2 - FLAP_DEPTH, 0.4]} perBurst={80} life={1.4} maxBursts={1} size={2.2} speed={0.7} />
      <Sparkles count={BUDGET[tier].sparkles} scale={[7, 5, 4]} size={2.2} speed={0.2} color={theme.champagne} opacity={0.7} />
      <pointLight position={[2.5, 2, 3]} intensity={10} color="#ffd9a8" distance={12} />
      <pointLight position={[-3, -1, 2]} intensity={5} color={theme.pink} distance={10} />
    </group>
  );
}
