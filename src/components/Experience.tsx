"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import { gsap } from "@/lib/gsap";
import { useStore } from "@/lib/store";
import { ConfigProvider } from "@/lib/config-context";
import { resolveConfig } from "@/config/birthday.config";
import { detectTier, hasWebGL, prefersReducedMotion } from "@/lib/device";
import { attachPointer } from "@/lib/pointer";
import { audio } from "@/lib/audio";
import { Hud } from "./ui/Hud";
import { GiftScene } from "./scenes/GiftScene";
import { HeartScene } from "./scenes/HeartScene";
import { AnnouncementScene } from "./scenes/AnnouncementScene";
import { CakeScene } from "./scenes/CakeScene";
import { BalloonScene } from "./scenes/BalloonScene";
import { GalleryScene } from "./scenes/GalleryScene";
import { LetterScene } from "./scenes/LetterScene";
import { FinaleScene } from "./scenes/FinaleScene";

const Stage = dynamic(() => import("./three/Stage"), { ssr: false });

const SCENE_COMPONENTS = [GiftScene, HeartScene, AnnouncementScene, CakeScene, BalloonScene, GalleryScene, LetterScene, FinaleScene];

/** White-pink bloom of light used when the gift opens. */
function Flash() {
  const flashKey = useStore((s) => s.flashKey);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!flashKey || !ref.current) return;
    const tl = gsap.timeline();
    tl.fromTo(ref.current, { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1.4, duration: 0.55, ease: "power2.out" }).to(ref.current, { opacity: 0, duration: 1.6, ease: "power2.inOut" });
    return () => {
      tl.kill();
    };
  }, [flashKey]);
  return (
    <div
      ref={ref}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-30 opacity-0"
      style={{ background: "radial-gradient(circle at 50% 50%, #fff9f5 0%, #ffe0eb 25%, rgba(255,141,184,0.55) 50%, transparent 75%)" }}
    />
  );
}

function Loader() {
  const ready = useStore((s) => s.ready);
  return (
    <AnimatePresence>
      {!ready && (
        <motion.div
          key="loader"
          className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-6 bg-midnight"
          exit={{ opacity: 0 }}
          transition={{ duration: 1.4, ease: "easeInOut" }}
          role="status"
          aria-label="Preparing your surprise"
        >
          <motion.svg
            viewBox="0 0 24 24"
            className="size-8 text-pink"
            animate={{ scale: [1, 1.15, 1, 1.1, 1] }}
            transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
          >
            <path
              fill="currentColor"
              d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.6 4.5c2.1 0 3.6 1.2 4.4 2.6h2c.8-1.4 2.3-2.6 4.4-2.6 3.6 0 5.7 3.8 4.2 7.2C19.5 16.4 12 21 12 21z"
            />
          </motion.svg>
          <p className="font-display text-lg italic tracking-wide text-blush/70">Preparing something special…</p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function Experience() {
  const [config] = useState(() => resolveConfig(typeof window !== "undefined" ? window.location.search : ""));
  const scene = useStore((s) => s.scene);
  const webgl = useStore((s) => s.webgl);
  const setEnvironment = useStore((s) => s.setEnvironment);
  const setReady = useStore((s) => s.setReady);
  const envReady = useStore((s) => s.envReady);

  useEffect(() => {
    const gl = hasWebGL();
    setEnvironment({ tier: detectTier(), reducedMotion: prefersReducedMotion(), webgl: gl, candles: Math.max(1, Math.min(12, config.candles)) });
    audio.configure(config.music.src, config.music.volume);
    attachPointer();
    if (!gl) setReady();
  }, [config, setEnvironment, setReady]);

  // Apply theme colors from the config to CSS variables.
  const style = useMemo(
    () =>
      ({
        "--midnight": config.theme.midnight,
        "--ink": config.theme.black,
        "--pink": config.theme.pink,
        "--blush": config.theme.blush,
        "--champagne": config.theme.champagne,
        "--warm": config.theme.white,
        "--violet": config.theme.violet,
      }) as React.CSSProperties,
    [config.theme],
  );

  const onStageReady = () => {
    // Give fonts and the first frames a moment so the reveal is seamless.
    Promise.all([document.fonts?.ready, new Promise((r) => setTimeout(r, 700))]).then(() => setReady());
  };

  const Scene = SCENE_COMPONENTS[scene];

  return (
    <ConfigProvider value={config}>
      <main style={style} className="relative h-[100svh] w-full overflow-hidden bg-midnight text-warm">
        {envReady && webgl && <Stage onReady={onStageReady} />}
        {envReady && !webgl && (
          <div aria-hidden className="fixed inset-0 bg-[radial-gradient(ellipse_at_50%_40%,#3a1a3f_0%,#0d0a1c_55%,#080b1a_100%)]" />
        )}

        <AnimatePresence mode="wait">
          <motion.div
            key={scene}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, filter: "blur(6px)" }}
            transition={{ duration: 0.8, ease: "easeInOut" }}
          >
            {envReady && <Scene />}
          </motion.div>
        </AnimatePresence>

        <Flash />
        <Hud />
        <Loader />
      </main>
    </ConfigProvider>
  );
}
