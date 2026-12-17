"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Float, Sparkles } from "@react-three/drei";
import gsap from "gsap";
import { useStore } from "@/lib/store";
import { useConfig } from "@/lib/config-context";
import { pointer } from "@/lib/pointer";
import { audio } from "@/lib/audio";
import { BUDGET } from "@/lib/device";
import type { CakeStyle } from "@/config/birthday.config";
import type { Presence } from "./SceneSlot";
import { ParticleBurst } from "./ParticleBurst";
import { createGlowPointsMaterial, createHeartGeometry, createStarGeometry, easeOutBack, getRadialTexture } from "./materials";

const STYLES: Record<CakeStyle, { sponge: string; cream: string; drip: string; plate: string }> = {
  blush: { sponge: "#ffd6e4", cream: "#fff3f6", drip: "#ff7fae", plate: "#f6efe9" },
  vanilla: { sponge: "#fff2dc", cream: "#ffffff", drip: "#f4d6a0", plate: "#f6efe9" },
  chocolate: { sponge: "#4b2a22", cream: "#ffe0eb", drip: "#ff8db8", plate: "#1d1a24" },
};

const TIERS = [
  { r: 1.3, h: 0.72 },
  { r: 0.98, h: 0.6 },
  { r: 0.66, h: 0.52 },
];
const BASE_Y = -1.25;

function tierY(i: number) {
  let y = BASE_Y + 0.08;
  for (let k = 0; k < i; k++) y += TIERS[k].h;
  return y + TIERS[i].h / 2;
}
const TOP_Y = tierY(2) + TIERS[2].h / 2;

const flameVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    // Billboard: keep the flame facing the camera.
    vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    vec3 scale = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), 1.0);
    mv.xy += position.xy * scale.xy;
    gl_Position = projectionMatrix * mv;
  }
`;
const flameFragment = /* glsl */ `
  uniform float uTime;
  uniform float uLean;
  uniform float uOn;
  uniform float uSeed;
  varying vec2 vUv;
  void main() {
    vec2 uv = vUv - vec2(0.5, 0.18);
    float flicker = sin(uTime * 13.0 + uSeed) * 0.04 + sin(uTime * 23.0 + uSeed * 2.0) * 0.02;
    uv.x -= (uv.y * uv.y) * (uLean + flicker) * 1.4;
    // teardrop: wide at the base, pointed at the top
    float w = mix(0.2, 0.015, smoothstep(0.0, 0.72, uv.y)) * (1.0 + flicker);
    float body = 1.0 - smoothstep(w * 0.6, w, abs(uv.x));
    body *= smoothstep(-0.14, 0.02, uv.y) * (1.0 - smoothstep(0.55, 0.78, uv.y));
    float core = 1.0 - smoothstep(0.0, w * 0.55, abs(uv.x));
    core *= smoothstep(-0.08, 0.05, uv.y) * (1.0 - smoothstep(0.15, 0.4, uv.y));
    vec3 outer = vec3(1.0, 0.45, 0.25);
    vec3 mid = vec3(1.0, 0.78, 0.45);
    vec3 hot = vec3(1.0, 0.97, 0.88);
    vec3 col = mix(outer, mid, smoothstep(0.5, 0.0, uv.y));
    col = mix(col, hot, core);
    float blue = smoothstep(0.02, -0.08, uv.y) * body;
    col = mix(col, vec3(0.45, 0.55, 1.0), blue * 0.6);
    float a = body * uOn;
    gl_FragColor = vec4(col * (2.2 + core * 2.5), a);
  }
`;

function Candle({ index, position, lit, onBlow }: { index: number; position: [number, number, number]; lit: boolean; onBlow: (i: number) => void }) {
  const flame = useRef<THREE.Mesh>(null);
  const halo = useRef<THREE.Sprite>(null);
  const smoke = useRef<THREE.Points>(null);
  const on = useRef({ v: lit ? 1 : 0 });
  const smokeStart = useRef(-10);

  const flameMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uLean: { value: 0 }, uOn: { value: 1 }, uSeed: { value: index * 1.7 } },
        vertexShader: flameVertex,
        fragmentShader: flameFragment,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    [index],
  );

  const stripes = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 256;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#fff9f5";
    ctx.fillRect(0, 0, 64, 256);
    ctx.fillStyle = "#ff8db8";
    for (let y = -64; y < 320; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(64, y + 32);
      ctx.lineTo(64, y + 46);
      ctx.lineTo(0, y + 14);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  const smokeData = useMemo(() => {
    const n = 18;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute("aColor", new THREE.BufferAttribute(new Float32Array(n * 3).fill(0.75), 3));
    g.setAttribute("aScale", new THREE.BufferAttribute(new Float32Array(n).map(() => 1.5 + Math.random() * 2), 1));
    g.setAttribute("aAlpha", new THREE.BufferAttribute(new Float32Array(n), 1));
    const m = createGlowPointsMaterial(2.6);
    m.blending = THREE.NormalBlending;
    return { g, m, n, seeds: Array.from({ length: n }, () => Math.random()) };
  }, []);

  useEffect(() => {
    const t = gsap.to(on.current, { v: lit ? 1 : 0, duration: lit ? 0.6 : 0.35, ease: lit ? "power2.out" : "power3.in" });
    if (!lit) smokeStart.current = performance.now() / 1000;
    return () => {
      t.kill();
    };
  }, [lit]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    flameMat.uniforms.uTime.value = t;
    flameMat.uniforms.uOn.value = on.current.v;
    flameMat.uniforms.uLean.value = THREE.MathUtils.lerp(flameMat.uniforms.uLean.value, -pointer.x * 0.25 + Math.sin(t * 0.7 + index) * 0.04, 0.08);
    const s = 0.4 + on.current.v * 0.6;
    flame.current?.scale.set(0.16 * s, 0.34 * s, 1);
    if (halo.current) {
      halo.current.scale.setScalar(0.5 * on.current.v + 0.0001);
      (halo.current.material as THREE.SpriteMaterial).opacity = 0.5 * on.current.v * (0.9 + Math.sin(t * 15 + index) * 0.1);
    }
    // smoke curls up after the flame goes out
    const age = performance.now() / 1000 - smokeStart.current;
    const pos = smokeData.g.attributes.position as THREE.BufferAttribute;
    const alpha = smokeData.g.attributes.aAlpha as THREE.BufferAttribute;
    for (let i = 0; i < smokeData.n; i++) {
      const local = age - smokeData.seeds[i] * 0.8;
      const life = local / 2.2;
      if (life < 0 || life > 1) {
        alpha.setX(i, 0);
        continue;
      }
      pos.setXYZ(i, Math.sin(life * 6 + i) * 0.06 * life, 0.32 + life * 1.1, Math.cos(life * 5 + i) * 0.04 * life);
      alpha.setX(i, (1 - life) * 0.35);
    }
    pos.needsUpdate = true;
    alpha.needsUpdate = true;
    smokeData.m.uniforms.uPixelRatio.value = state.gl.getPixelRatio();
  });

  return (
    <group position={position}>
      <mesh
        onClick={(e) => {
          e.stopPropagation();
          onBlow(index);
        }}
        castShadow
      >
        <cylinderGeometry args={[0.045, 0.045, 0.5, 20]} />
        <meshStandardMaterial map={stripes} roughness={0.5} />
      </mesh>
      {/* larger invisible hit area so candles are easy to tap on mobile */}
      <mesh
        position={[0, 0.25, 0]}
        visible={false}
        onClick={(e) => {
          e.stopPropagation();
          onBlow(index);
        }}
      >
        <cylinderGeometry args={[0.16, 0.16, 0.9, 8]} />
      </mesh>
      <mesh position={[0, 0.27, 0]}>
        <cylinderGeometry args={[0.008, 0.008, 0.06, 6]} />
        <meshStandardMaterial color="#2a1a14" />
      </mesh>
      <mesh ref={flame} position={[0, 0.36, 0]} material={flameMat}>
        <planeGeometry args={[1, 1]} />
      </mesh>
      <sprite ref={halo} position={[0, 0.4, 0]}>
        <spriteMaterial map={getRadialTexture()} color="#ffb070" transparent opacity={0.4} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </sprite>
      <points ref={smoke} geometry={smokeData.g} material={smokeData.m} frustumCulled={false} />
    </group>
  );
}

export function Cake({ p }: { p: Presence }) {
  const config = useConfig();
  const { theme } = config;
  const style = STYLES[config.cake.style];
  const candles = useStore((s) => s.candles);
  const extinguish = useStore((s) => s.extinguish);
  const wishMade = useStore((s) => s.wishMade);
  const tier = useStore((s) => s.tier);
  const group = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);
  const bounce = useRef({ v: 0 });
  const [magic, setMagic] = useState(0);
  const [sparkle, setSparkle] = useState(0);

  useEffect(() => {
    if (!wishMade) return;
    const timers = [0, 500, 1100].map((d) => window.setTimeout(() => setMagic((m) => m + 1), d));
    return () => timers.forEach(clearTimeout);
  }, [wishMade]);

  const mats = useMemo(
    () => ({
      sponge: new THREE.MeshPhysicalMaterial({ color: style.sponge, roughness: 0.62, sheen: 0.8, sheenColor: new THREE.Color("#ffffff"), sheenRoughness: 0.6 }),
      cream: new THREE.MeshPhysicalMaterial({ color: style.cream, roughness: 0.38, clearcoat: 0.3, sheen: 0.6, sheenColor: new THREE.Color(theme.blush) }),
      drip: new THREE.MeshPhysicalMaterial({ color: style.drip, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 }),
      pearl: new THREE.MeshPhysicalMaterial({ color: theme.champagne, metalness: 0.9, roughness: 0.2, iridescence: 0.4 }),
      plate: new THREE.MeshPhysicalMaterial({ color: style.plate, roughness: 0.15, metalness: 0.1, clearcoat: 1 }),
      gold: new THREE.MeshPhysicalMaterial({ color: theme.champagne, metalness: 0.9, roughness: 0.22, envMapIntensity: 1.6, emissive: new THREE.Color(theme.champagne), emissiveIntensity: 0.12 }),
      heart: new THREE.MeshPhysicalMaterial({ color: "#ff5c93", roughness: 0.2, clearcoat: 1, emissive: new THREE.Color("#ff2f72"), emissiveIntensity: 0.15 }),
    }),
    [style, theme],
  );

  // Drips hanging from the top edge of each tier.
  const drips = useMemo(() => {
    const list: { pos: [number, number, number]; len: number; r: number }[] = [];
    TIERS.forEach((t, i) => {
      const n = Math.round(t.r * 22);
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + Math.random() * 0.1;
        const len = 0.06 + Math.pow(Math.random(), 1.6) * t.h * 0.55;
        const top = tierY(i) + t.h / 2;
        list.push({ pos: [Math.cos(a) * (t.r + 0.012), top - len / 2 - 0.02, Math.sin(a) * (t.r + 0.012)], len, r: 0.035 + Math.random() * 0.02 });
      }
    });
    return list;
  }, []);

  const pearlMesh = useRef<THREE.InstancedMesh>(null);
  const pearls = useMemo(() => {
    const list: THREE.Vector3[] = [];
    TIERS.forEach((t, i) => {
      const n = Math.round(t.r * 34);
      const y = tierY(i) - t.h / 2 + 0.045;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2;
        list.push(new THREE.Vector3(Math.cos(a) * (t.r + 0.03), y, Math.sin(a) * (t.r + 0.03)));
      }
    });
    return list;
  }, []);

  useEffect(() => {
    const m = pearlMesh.current;
    if (!m) return;
    const d = new THREE.Object3D();
    pearls.forEach((v, i) => {
      d.position.copy(v);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  }, [pearls]);

  const candlePositions = useMemo<[number, number, number][]>(() => {
    const n = candles.length;
    if (n === 1) return [[0, TOP_Y + 0.25, 0]];
    return Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2 + Math.PI / 2;
      const r = n > 6 ? 0.44 : 0.36;
      return [Math.cos(a) * r, TOP_Y + 0.25, Math.sin(a) * r];
    });
  }, [candles.length]);

  const heartGeo = useMemo(() => createHeartGeometry("low"), []);
  const starGeo = useMemo(() => createStarGeometry(), []);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const g = group.current;
    if (!g) return;
    const enter = easeOutBack(Math.min(1, p.v));
    const squash = Math.sin(bounce.current.v * Math.PI) * 0.08;
    const k = enter * 0.85;
    g.scale.set(k * (1 + squash), k * (1 - squash), k * (1 + squash));
    g.position.y = (1 - p.v) * -2;
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, pointer.x * 0.35 + t * 0.08, 2, dt);
    const lit = candles.filter(Boolean).length / Math.max(1, candles.length);
    if (light.current) light.current.intensity = THREE.MathUtils.damp(light.current.intensity, lit * 7 * (0.92 + Math.sin(t * 17) * 0.08), 8, dt);
  });

  const onCakeClick = () => {
    audio.sfx("sparkle");
    setSparkle((s) => s + 1);
    gsap.fromTo(bounce.current, { v: 0 }, { v: 1, duration: 0.5, ease: "power2.out" });
  };

  return (
    <group>
      <group ref={group}>
        <group
          onClick={(e) => {
            e.stopPropagation();
            onCakeClick();
          }}
          onPointerOver={() => (document.body.style.cursor = "pointer")}
          onPointerOut={() => (document.body.style.cursor = "")}
        >
          {/* cake stand */}
          <mesh position={[0, BASE_Y, 0]} material={mats.plate} receiveShadow>
            <cylinderGeometry args={[1.7, 1.55, 0.1, 64]} />
          </mesh>
          <mesh position={[0, BASE_Y - 0.4, 0]} material={mats.gold}>
            <cylinderGeometry args={[0.25, 0.55, 0.7, 48]} />
          </mesh>
          <mesh position={[0, BASE_Y + 0.05, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.gold}>
            <torusGeometry args={[1.66, 0.025, 12, 96]} />
          </mesh>

          {TIERS.map((t, i) => (
            <group key={i}>
              <mesh position={[0, tierY(i), 0]} material={mats.sponge} castShadow receiveShadow>
                <cylinderGeometry args={[t.r, t.r, t.h, 72]} />
              </mesh>
              {/* frosting cap with a rounded lip */}
              <mesh position={[0, tierY(i) + t.h / 2, 0]} material={mats.drip}>
                <cylinderGeometry args={[t.r + 0.01, t.r + 0.01, 0.05, 72]} />
              </mesh>
              <mesh position={[0, tierY(i) + t.h / 2 - 0.005, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.drip}>
                <torusGeometry args={[t.r, 0.035, 12, 96]} />
              </mesh>
              {/* piped cream band */}
              <mesh position={[0, tierY(i) + t.h * 0.05, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.cream}>
                <torusGeometry args={[t.r + 0.012, 0.022, 10, 96]} />
              </mesh>
            </group>
          ))}

          {drips.map((d, i) => (
            <mesh key={i} position={d.pos} material={mats.drip}>
              <capsuleGeometry args={[d.r, d.len, 4, 10]} />
            </mesh>
          ))}

          <instancedMesh ref={pearlMesh} args={[undefined, mats.pearl, pearls.length]}>
            <sphereGeometry args={[0.04, 14, 14]} />
          </instancedMesh>

          {/* rosettes on the lower tiers */}
          {[0, 1].map((tierIndex) => {
            const t = TIERS[tierIndex];
            const next = TIERS[tierIndex + 1];
            const y = tierY(tierIndex) + t.h / 2 + 0.06;
            const n = tierIndex === 0 ? 12 : 9;
            const r = (t.r + next.r) / 2 + 0.02;
            return Array.from({ length: n }, (_, k) => {
              const a = (k / n) * Math.PI * 2;
              return (
                <mesh key={`${tierIndex}-${k}`} position={[Math.cos(a) * r, y, Math.sin(a) * r]} rotation={[Math.PI / 2, 0, a]} material={k % 3 === 0 ? mats.pearl : mats.cream}>
                  <torusKnotGeometry args={[0.055, 0.03, 48, 8, 2, 5]} />
                </mesh>
              );
            });
          })}

          {/* a small heart topper in the middle of the candle ring */}
          {candles.length > 1 && <mesh geometry={heartGeo} material={mats.heart} position={[0, TOP_Y + 0.2, 0]} scale={0.13} />}
        </group>

        {candles.map((lit, i) => (
          <Candle key={i} index={i} position={candlePositions[i]} lit={lit} onBlow={extinguish} />
        ))}
        <pointLight ref={light} position={[0, TOP_Y + 0.7, 0.3]} color="#ffb36b" intensity={6} distance={6} decay={1.5} />
      </group>

      {/* floating decorations */}
      {[
        [-2.4, 1.3, -0.6],
        [2.5, 0.9, -0.8],
        [-2.1, -0.6, 0.2],
        [2.2, -0.4, 0.1],
      ].map((pos, i) => (
        <Float key={i} speed={1.4} rotationIntensity={1.2} floatIntensity={1.2}>
          {i % 2 ? (
            <mesh position={pos as [number, number, number]} scale={0.22} material={mats.heart} geometry={heartGeo} />
          ) : (
            <mesh position={pos as [number, number, number]} scale={0.16} material={mats.gold} geometry={starGeo} />
          )}
        </Float>
      ))}

      <Sparkles count={BUDGET[tier].sparkles} scale={[6, 4, 4]} position={[0, 0.5, 0]} size={2.5} speed={0.3} color={theme.champagne} opacity={0.8} />
      <ParticleBurst trigger={magic} origin={[0, TOP_Y + 0.4, 0]} shape="spiral" perBurst={tier === "low" ? 90 : 180} life={2.6} maxBursts={3} size={2.8} />
      <ParticleBurst trigger={sparkle} origin={[0, 0, 0.8]} perBurst={50} life={1.1} maxBursts={3} size={2} speed={0.7} />
    </group>
  );
}
