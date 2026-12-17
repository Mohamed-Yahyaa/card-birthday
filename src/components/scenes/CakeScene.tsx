"use client";

import { useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Mic, MicOff, Wind } from "lucide-react";
import { gsap, useGSAP } from "@/lib/gsap";
import { useStore } from "@/lib/store";
import { useConfig } from "@/lib/config-context";
import { useBlowDetector } from "@/lib/useBlowDetector";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { SplitText } from "@/components/ui/SplitText";
import { ContinueButton, SceneShell } from "./SceneShell";

export function CakeScene() {
  const { cake } = useConfig();
  const wishMade = useStore((s) => s.wishMade);
  const extinguishAll = useStore((s) => s.extinguishAll);
  const scope = useRef<HTMLDivElement>(null);
  const mic = useBlowDetector(extinguishAll);

  useGSAP(
    () => {
      const tl = gsap.timeline({ delay: 1.8 });
      tl.from(".prompt .char", { opacity: 0, y: 30, filter: "blur(10px)", stagger: 0.06, duration: 1.3, ease: "power3.out" })
        .from(".hint", { opacity: 0, y: 10, duration: 1 }, "-=0.6")
        .from(".controls > *", { opacity: 0, y: 20, stagger: 0.12, duration: 0.9, ease: "power3.out" }, "-=0.5");
    },
    { scope },
  );

  const micLabel =
    mic.status === "listening" ? "Listening… blow!" : mic.status === "requesting" ? "Allow microphone" : mic.status === "denied" ? "Microphone blocked" : "Use microphone";

  return (
    <SceneShell ref={scope} label="The birthday cake" className="justify-between">
      <AnimatePresence mode="wait">
        {!wishMade ? (
          <motion.div key="wish" exit={{ opacity: 0, y: -12, filter: "blur(8px)" }} transition={{ duration: 0.7 }} className="flex flex-col items-center gap-3">
            <SplitText as="h2" text={cake.prompt} charClassName="text-gilded" className="prompt font-script text-6xl leading-[1.2] sm:text-8xl" />
            <p className="hint max-w-md text-balance font-display text-lg italic text-blush/75 sm:text-xl">{cake.hint}</p>
          </motion.div>
        ) : (
          <motion.div
            key="done"
            initial={{ opacity: 0, y: 16, filter: "blur(10px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 1.2, delay: 0.6 }}
            className="flex flex-col items-center gap-3"
          >
            <h2 className="text-gilded text-glow font-script text-6xl leading-[1.2] sm:text-8xl">{cake.afterWish}</h2>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {!wishMade ? (
          <motion.div key="controls" exit={{ opacity: 0, y: 12 }} transition={{ duration: 0.5 }} className="controls flex flex-col items-center gap-3 sm:flex-row sm:gap-4">
            <MagneticButton onClick={extinguishAll}>
              <Wind className="size-4" strokeWidth={1.7} />
              Blow out the candles
            </MagneticButton>
            <MagneticButton variant="ghost" onClick={mic.status === "listening" ? mic.stop : mic.start} disabled={mic.status === "denied" || mic.status === "unsupported"}>
              {mic.status === "denied" || mic.status === "unsupported" ? <MicOff className="size-3.5" strokeWidth={1.7} /> : <Mic className="size-3.5" strokeWidth={1.7} />}
              {micLabel}
              {mic.status === "listening" && (
                <span aria-hidden className="h-1 w-10 overflow-hidden rounded-full bg-warm/15">
                  <span className="block h-full rounded-full bg-champagne transition-[width] duration-75" style={{ width: `${Math.min(100, mic.level * 220)}%` }} />
                </span>
              )}
            </MagneticButton>
            <p className="font-sans text-[0.62rem] uppercase tracking-[0.3em] text-warm/40 sm:hidden">or tap each candle</p>
          </motion.div>
        ) : (
          <motion.div key="next" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 1.6 }}>
            <ContinueButton />
          </motion.div>
        )}
      </AnimatePresence>
    </SceneShell>
  );
}
