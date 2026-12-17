"use client";

import { useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles, X } from "lucide-react";
import { gsap, useGSAP } from "@/lib/gsap";
import { useStore } from "@/lib/store";
import { useConfig } from "@/lib/config-context";
import { SplitText } from "@/components/ui/SplitText";
import { ContinueButton, SceneShell } from "./SceneShell";

export function BalloonScene() {
  const { balloons } = useConfig();
  const activeWish = useStore((s) => s.activeWish);
  const wishesFound = useStore((s) => s.wishesFound);
  const showWish = useStore((s) => s.showWish);
  const scope = useRef<HTMLDivElement>(null);
  const total = balloons.wishes.length;

  useGSAP(
    () => {
      const tl = gsap.timeline({ delay: 1.8 });
      tl.from(".title .char", { opacity: 0, y: 40, rotate: () => gsap.utils.random(-20, 20), stagger: 0.04, duration: 1.1, ease: "back.out(2)" })
        .from(".subtitle", { opacity: 0, y: 10, duration: 1 }, "-=0.5")
        .from(".footer > *", { opacity: 0, y: 16, stagger: 0.12, duration: 0.9 }, "+=0.6");
    },
    { scope },
  );

  return (
    <SceneShell ref={scope} label="The balloon celebration" className="justify-between">
      <div className="flex flex-col items-center gap-2">
        <SplitText as="h2" text={balloons.title} className="title font-display text-4xl font-light text-warm sm:text-6xl" />
        <p className="subtitle font-display text-lg italic text-blush/75 sm:text-xl">{balloons.subtitle}</p>
      </div>

      <AnimatePresence>
        {activeWish && (
          <motion.div
            key={activeWish}
            role="status"
            initial={{ opacity: 0, scale: 0.85, y: 30, filter: "blur(12px)" }}
            animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, scale: 0.95, y: -20, filter: "blur(8px)" }}
            transition={{ type: "spring", stiffness: 140, damping: 18 }}
            className="pointer-events-auto absolute left-1/2 top-1/2 w-[min(88vw,26rem)] -translate-x-1/2 -translate-y-1/2"
          >
            <div className="relative rounded-[1.75rem] bg-[linear-gradient(160deg,rgba(255,249,245,0.96),rgba(255,224,235,0.94))] px-8 pb-8 pt-9 text-midnight shadow-[0_30px_80px_-20px_rgba(255,141,184,0.6)]">
              <button
                type="button"
                onClick={() => showWish(null)}
                aria-label="Close wish"
                className="absolute right-4 top-4 grid size-8 place-items-center rounded-full text-midnight/50 transition hover:bg-midnight/5 hover:text-midnight"
              >
                <X className="size-4" />
              </button>
              <Sparkles className="mx-auto mb-3 size-5 text-[#d9a44f]" strokeWidth={1.5} />
              <p className="font-sans text-[0.6rem] font-semibold uppercase tracking-[0.4em] text-[#b0607f]">A wish for you</p>
              <p className="mt-3 text-balance font-display text-2xl leading-snug sm:text-[1.7rem]">{activeWish}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="footer flex flex-col items-center gap-4">
        <p className="font-sans text-[0.65rem] uppercase tracking-[0.35em] text-warm/55" aria-live="polite">
          {wishesFound} of {total} wishes found
        </p>
        <ContinueButton />
      </div>
    </SceneShell>
  );
}
