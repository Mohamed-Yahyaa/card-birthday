"use client";

import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { AdaptiveDpr, Environment, Lightformer, PerformanceMonitor, Sparkles } from "@react-three/drei";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import * as THREE from "three";
import { useStore } from "@/lib/store";
import { useConfig } from "@/lib/config-context";
import { BUDGET, type Tier } from "@/lib/device";
import { Backdrop } from "./Backdrop";
import { Starfield } from "./Starfield";
import { CameraRig } from "./CameraRig";
import { SceneSlot } from "./SceneSlot";
import { GiftBox } from "./GiftBox";
import { Heart3D } from "./Heart3D";
import { FloatingHearts } from "./FloatingHearts";
import { Confetti } from "./Confetti";
import { Cake } from "./Cake";
import { Balloons } from "./Balloons";
import { Envelope } from "./Envelope";
import { Mascot } from "./Mascot";
import { Fireworks } from "./Fireworks";

const DOWNGRADE: Record<Tier, Tier> = { high: "medium", medium: "low", low: "low" };

function Lighting() {
  const { theme } = useConfig();
  return (
    <>
      <ambientLight intensity={0.25} color="#c8c4ff" />
      <spotLight position={[4, 6, 6]} angle={0.5} penumbra={0.9} intensity={60} color="#fff1e0" castShadow={false} />
      <directionalLight position={[-5, 3, -4]} intensity={1.4} color={theme.pink} />
      <directionalLight position={[3, -2, 4]} intensity={0.5} color={theme.champagne} />
      {/* Local studio environment: realistic reflections with no network fetch. */}
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2.2} color="#fff3e6" position={[0, 4, 3]} scale={[8, 2, 1]} rotation-x={Math.PI / 2.5} />
        <Lightformer form="rect" intensity={1.6} color={theme.pink} position={[-5, 1, 1]} scale={[3, 6, 1]} rotation-y={Math.PI / 2} />
        <Lightformer form="rect" intensity={1.4} color={theme.champagne} position={[5, 0, 1]} scale={[3, 6, 1]} rotation-y={-Math.PI / 2} />
        <Lightformer form="ring" intensity={1.5} color="#ffffff" position={[0, 0, 6]} scale={3} />
        <Lightformer form="rect" intensity={0.4} color="#3a2a6a" position={[0, -4, 0]} scale={[10, 10, 1]} rotation-x={-Math.PI / 2} />
      </Environment>
    </>
  );
}

function World() {
  const tier = useStore((s) => s.tier);
  return (
    <>
      <Backdrop />
      <Starfield />
      <CameraRig />
      <Lighting />

      <SceneSlot index={0} delay={0.4} enter={2.2}>
        {(p) => <GiftBox p={p} />}
      </SceneSlot>

      <SceneSlot index={1} delay={0.5} enter={2.4}>
        {(p) => (
          <>
            <Heart3D p={p} />
            <FloatingHearts p={p} count={12} spread={14} depth={8} />
          </>
        )}
      </SceneSlot>

      <SceneSlot index={2} delay={0.2}>
        {(p) => (
          <>
            <FloatingHearts p={p} count={30} />
            <Confetti p={p} mode="burst" origin={[0, -0.5, 0]} power={1.2} />
            <Confetti p={p} mode="rain" scale={0.5} />
          </>
        )}
      </SceneSlot>

      <SceneSlot index={3} delay={0.4} enter={2}>
        {(p) => <Cake p={p} />}
      </SceneSlot>

      <SceneSlot index={4} delay={0.3} enter={2.4}>
        {(p) => (
          <>
            <Balloons p={p} />
            <Confetti p={p} mode="rain" scale={0.35} />
            <FloatingHearts p={p} count={10} spread={14} depth={6} />
          </>
        )}
      </SceneSlot>

      <SceneSlot index={5}>
        {() => <Sparkles count={BUDGET[tier].sparkles * 2} scale={[14, 10, 8]} size={6} speed={0.15} opacity={0.5} color="#f4d6a0" noise={1} />}
      </SceneSlot>

      <SceneSlot index={6} delay={0.4} enter={2}>
        {(p) => <Envelope p={p} />}
      </SceneSlot>

      <SceneSlot index={7} delay={0.6} enter={2.2}>
        {(p) => (
          <>
            <Mascot p={p} position={[0, 0.05, 0.5]} scale={0.6} />
            <Fireworks />
            <Confetti p={p} mode="burst" origin={[0, -1, 0]} power={1.4} />
            <Confetti p={p} mode="rain" scale={0.6} />
            <Balloons p={p} mode="ambient" />
            <FloatingHearts p={p} count={18} />
          </>
        )}
      </SceneSlot>
    </>
  );
}

export default function Stage({ onReady }: { onReady: () => void }) {
  const tier = useStore((s) => s.tier);
  const setTier = useStore((s) => s.setTier);
  const effects = tier !== "low";

  return (
    <Canvas
      className="!fixed inset-0"
      dpr={BUDGET[tier].dpr}
      camera={{ position: [0, 1.2, 13], fov: 40, near: 0.1, far: 120 }}
      gl={{ antialias: tier !== "low", powerPreference: "high-performance", alpha: false, stencil: false }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
        onReady();
      }}
    >
      <PerformanceMonitor onDecline={() => setTier(DOWNGRADE[useStore.getState().tier])} flipflops={2} />
      <AdaptiveDpr pixelated={false} />
      <Suspense fallback={null}>
        <World />
      </Suspense>
      {effects && (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur intensity={0.85} luminanceThreshold={0.82} luminanceSmoothing={0.2} radius={0.7} />
          <Vignette offset={0.32} darkness={0.55} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
