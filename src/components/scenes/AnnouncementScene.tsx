"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { useStore } from "@/lib/store";
import { useConfig } from "@/lib/config-context";
import { audio } from "@/lib/audio";
import { SplitText } from "@/components/ui/SplitText";
import { ContinueButton, Eyebrow, SceneShell } from "./SceneShell";

export function AnnouncementScene() {
  const { announcement } = useConfig();
  const burst = useStore((s) => s.burst);
  const reducedMotion = useStore((s) => s.reducedMotion);
  const scope = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const tl = gsap.timeline({ delay: 1.2 });
      tl.from(".rays", { opacity: 0, scale: 0.6, duration: 2.4, ease: "power2.out" })
        .from(".eyebrow", { opacity: 0, y: 10, duration: 1 }, "<0.3")
        // Movie-title entrance: letters condense from wide, blurred light into crisp type.
        .from(
          ".title .char",
          {
            opacity: 0,
            scale: reducedMotion ? 1 : 2.4,
            filter: "blur(24px)",
            x: (i: number) => (reducedMotion ? 0 : (i - 8) * 18),
            stagger: { each: 0.045, from: "center" },
            duration: 1.5,
            ease: "expo.out",
          },
          "<0.2",
        )
        .add(() => {
          burst();
          audio.sfx("chime");
        }, "-=0.9")
        .from(".shine", { xPercent: -120, duration: 1.6, ease: "power2.inOut" }, "-=0.9")
        .from(".cheer", { opacity: 0, scale: 0.3, rotate: -12, duration: 1.1, ease: "elastic.out(1, 0.5)" }, "-=1")
        .from(".line .word", { opacity: 0, y: 14, stagger: 0.05, duration: 0.9, ease: "power2.out" }, "-=0.4")
        .from(".continue", { opacity: 0, y: 16, duration: 0.9 }, "-=0.2");
    },
    { scope },
  );

  return (
    <SceneShell ref={scope} label="The birthday announcement" className="justify-center">
      <div aria-hidden className="rays light-rays pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[180vmax] -translate-x-1/2 -translate-y-1/2" />
      <div className="relative flex flex-col items-center gap-4 sm:gap-6">
        <Eyebrow>Today is the day</Eyebrow>
        <div className="relative overflow-hidden px-2">
          <SplitText
            as="h1"
            text={announcement.title.toUpperCase()}
            className="title text-balance font-display text-[2.9rem] font-medium leading-[0.95] tracking-[0.04em] text-warm text-glow sm:text-8xl lg:text-[8.5rem]"
          />
          <span
            aria-hidden
            className="shine pointer-events-none absolute inset-y-0 left-0 w-full translate-x-[120%] bg-[linear-gradient(100deg,transparent_30%,rgba(255,255,255,0.55)_50%,transparent_70%)] mix-blend-overlay"
          />
        </div>
        <p className="cheer text-gilded font-script text-6xl leading-[1.2] sm:text-8xl">{announcement.cheer}</p>
        <SplitText as="p" by="words" text={announcement.line} className="line max-w-xl text-balance font-display text-lg italic text-blush/85 sm:text-2xl" />
        <ContinueButton className="mt-4" />
      </div>
    </SceneShell>
  );
}
