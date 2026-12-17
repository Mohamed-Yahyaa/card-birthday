"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Mail } from "lucide-react";
import { gsap, useGSAP } from "@/lib/gsap";
import { useStore } from "@/lib/store";
import { useConfig } from "@/lib/config-context";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { SplitText } from "@/components/ui/SplitText";
import { ContinueButton, SceneShell } from "./SceneShell";

function Letter() {
  const { letter } = useConfig();
  const reducedMotion = useStore((s) => s.reducedMotion);
  const scope = useRef<HTMLDivElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);
  const [done, setDone] = useState(false);

  useGSAP(
    () => {
      const t = gsap.timeline({ delay: 0.5, onComplete: () => setDone(true) });
      tl.current = t;
      t.from(".sheet", { opacity: 0, y: 80, rotateX: 18, scale: 0.94, duration: 1.3, ease: "power3.out" })
        .from(".greeting .char", { opacity: 0, x: -6, filter: "blur(4px)", stagger: 0.05, duration: 0.5, ease: "power1.out" }, "-=0.3");
      // Words appear one after another, as if being written.
      gsap.utils.toArray<HTMLElement>(".para").forEach((para) => {
        t.from(para.querySelectorAll(".word"), { opacity: 0, y: 4, filter: "blur(5px)", stagger: reducedMotion ? 0.01 : 0.075, duration: 0.6, ease: "power1.out" }, "+=0.25");
      });
      t.from(".closing", { opacity: 0, y: 8, duration: 0.9 }, "+=0.3").from(".signature .char", { opacity: 0, x: -6, stagger: 0.07, duration: 0.5 }, "-=0.3");
    },
    { scope },
  );

  return (
    <div ref={scope} className="pointer-events-auto flex w-full flex-col items-center gap-6 [perspective:1200px]">
      <article
        className="sheet paper scrollbar-none relative max-h-[64svh] w-[min(92vw,36rem)] overflow-y-auto rounded-[4px] px-7 py-9 text-left text-[#3b2530] sm:max-h-[68svh] sm:px-12 sm:py-12"
        onClick={() => {
          if (!done) tl.current?.progress(1);
        }}
      >
        <div aria-hidden className="pointer-events-none absolute inset-3 rounded-[2px] border border-[#d9b88a]/40" />
        <SplitText as="h2" text={letter.greeting} className="greeting mb-5 block font-script text-4xl leading-[1.25] text-[#8a2f54] sm:text-5xl" />
        <div className="space-y-4 font-hand text-[1.45rem] leading-[1.35] sm:text-[1.65rem]">
          {letter.paragraphs.map((p, i) => (
            <SplitText key={i} as="p" by="words" text={p} className="para block" />
          ))}
        </div>
        <div className="mt-8 text-right">
          <p className="closing font-hand text-[1.45rem] sm:text-[1.65rem]">{letter.closing}</p>
          <SplitText as="p" text={letter.signature} className="signature block font-script text-4xl leading-[1.3] text-[#8a2f54] sm:text-5xl" />
        </div>
        {!done && <p className="mt-6 text-center font-sans text-[0.55rem] uppercase tracking-[0.3em] text-[#9b7a6b]/70">Tap to reveal all</p>}
      </article>
      <AnimatePresence>
        {done && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9 }}>
            <ContinueButton label="To the celebration" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function LetterScene() {
  const { letter } = useConfig();
  const envelopeOpen = useStore((s) => s.envelopeOpen);
  const letterVisible = useStore((s) => s.letterVisible);
  const openEnvelope = useStore((s) => s.openEnvelope);
  const scope = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      gsap.timeline({ delay: 1.8 }).from(".prompt .word", { opacity: 0, y: 16, filter: "blur(8px)", stagger: 0.08, duration: 1.1, ease: "power3.out" }).from(".open-cta", { opacity: 0, y: 16, duration: 0.9 }, "-=0.4");
    },
    { scope },
  );

  return (
    <SceneShell ref={scope} label="The secret letter" className={letterVisible ? "justify-center !pt-16 sm:!pt-20" : "justify-between"}>
      <AnimatePresence mode="wait">
        {!letterVisible ? (
          <motion.div key="prompt" className="contents" exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
            <motion.div animate={{ opacity: envelopeOpen ? 0 : 1, y: envelopeOpen ? -10 : 0 }} transition={{ duration: 0.6 }}>
              <SplitText as="h2" by="words" text={letter.prompt} className="prompt max-w-xl text-balance font-display text-3xl font-light italic text-blush sm:text-5xl" />
            </motion.div>
            <motion.div className="open-cta flex flex-col items-center gap-3" animate={{ opacity: envelopeOpen ? 0 : 1 }} transition={{ duration: 0.5 }}>
              <MagneticButton onClick={openEnvelope} disabled={envelopeOpen}>
                <Mail className="size-4" strokeWidth={1.7} />
                Break the seal
              </MagneticButton>
              <p className="font-sans text-[0.62rem] uppercase tracking-[0.3em] text-warm/40">or tap the envelope</p>
            </motion.div>
          </motion.div>
        ) : (
          <Letter key="letter" />
        )}
      </AnimatePresence>
    </SceneShell>
  );
}
