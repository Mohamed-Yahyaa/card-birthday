"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { useConfig } from "@/lib/config-context";
import { SplitText } from "@/components/ui/SplitText";
import { ContinueButton, SceneShell } from "./SceneShell";

export function HeartScene() {
  const { heart, recipientName } = useConfig();
  const scope = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const tl = gsap.timeline({ delay: 2 });
      tl.from(".line .word", { opacity: 0, y: 22, filter: "blur(12px)", stagger: 0.12, duration: 1.4, ease: "power3.out" })
        .from(".lead", { opacity: 0, letterSpacing: "0.8em", duration: 1.6, ease: "power3.out" }, "+=0.2")
        .from(".name .char", { opacity: 0, y: 50, scale: 0.6, filter: "blur(14px)", stagger: 0.09, duration: 1.4, ease: "expo.out" }, "-=0.9")
        .from(".continue", { opacity: 0, y: 16, duration: 1 }, "-=0.2");
    },
    { scope },
  );

  return (
    <SceneShell ref={scope} label="The heart" className="justify-between">
      <SplitText as="h2" by="words" text={heart.line} className="line max-w-2xl text-balance font-display text-2xl font-light italic leading-snug text-blush sm:text-4xl" />
      <div className="flex flex-col items-center gap-2 sm:gap-3">
        <p className="lead font-sans text-[0.62rem] font-medium uppercase tracking-[0.42em] text-champagne/80 sm:text-xs">{heart.lead}</p>
        <SplitText as="p" text={recipientName} charClassName="text-gilded" className="name text-glow px-4 pb-2 font-script text-7xl leading-[1.15] sm:text-[8.5rem]" />
        <ContinueButton className="mt-2" />
      </div>
    </SceneShell>
  );
}
