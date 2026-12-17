"use client";

import { useRef } from "react";
import { RotateCcw } from "lucide-react";
import { gsap, useGSAP } from "@/lib/gsap";
import { useStore } from "@/lib/store";
import { useConfig } from "@/lib/config-context";
import { audio } from "@/lib/audio";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { SplitText } from "@/components/ui/SplitText";
import { SceneShell } from "./SceneShell";

export function FinaleScene() {
  const { finale, recipientName } = useConfig();
  const replay = useStore((s) => s.replay);
  const burst = useStore((s) => s.burst);
  const reducedMotion = useStore((s) => s.reducedMotion);
  const scope = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const tl = gsap.timeline({ delay: 1.6 });
      tl.from(".headline .char", {
        opacity: 0,
        yPercent: reducedMotion ? 0 : 110,
        rotateX: reducedMotion ? 0 : -90,
        scale: 0.8,
        filter: "blur(16px)",
        stagger: { each: 0.06, from: "start" },
        duration: 1.3,
        ease: "expo.out",
      })
        .add(() => {
          burst();
          audio.sfx("magic");
        }, "-=0.6")
        .from(".name .char", { opacity: 0, y: 40, scale: 0.4, rotate: () => gsap.utils.random(-25, 25), stagger: 0.07, duration: 1.2, ease: "elastic.out(1, 0.55)" }, "-=0.5")
        .from(".message .word", { opacity: 0, y: 12, filter: "blur(8px)", stagger: 0.05, duration: 0.9, ease: "power2.out" }, "-=0.4")
        .from(".closing", { opacity: 0, letterSpacing: "0.6em", duration: 1.6, ease: "power3.out" }, "-=0.2")
        .from(".replay", { opacity: 0, y: 16, duration: 1 }, "-=0.6");
      // A gentle breathing glow on the headline once it has landed.
      if (!reducedMotion) gsap.to(".headline", { scale: 1.015, duration: 3, yoyo: true, repeat: -1, ease: "sine.inOut", delay: 4 });
    },
    { scope },
  );

  return (
    <SceneShell ref={scope} label="The final celebration" className="justify-between">
      <div className="flex flex-col items-center [perspective:900px]">
        <SplitText
          as="h1"
          text={finale.title.toUpperCase()}
          className="headline text-balance font-display text-[2.9rem] font-medium leading-[0.92] tracking-[0.05em] sm:text-8xl lg:text-[9rem]"
          charClassName="text-gilded"
        />
        <SplitText as="p" text={`${recipientName}!`} className="name text-glow mt-1 font-script text-6xl leading-[1.25] text-blush sm:-mt-3 sm:text-8xl" />
      </div>

      <div className="flex flex-col items-center gap-4 sm:gap-5">
        <SplitText as="p" by="words" text={finale.message} className="message max-w-xl text-balance font-display text-lg italic leading-snug text-warm/90 sm:text-2xl" />
        <p className="closing font-sans text-[0.62rem] font-medium uppercase tracking-[0.38em] text-champagne sm:text-xs">{finale.closing}</p>
        <div className="replay mt-2">
          <MagneticButton variant="ghost" onClick={replay}>
            <RotateCcw className="size-3.5" strokeWidth={1.8} />
            {finale.replay}
          </MagneticButton>
        </div>
      </div>
    </SceneShell>
  );
}
