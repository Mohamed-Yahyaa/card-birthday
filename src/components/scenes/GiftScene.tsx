"use client";

import { useRef } from "react";
import { Gift } from "lucide-react";
import { gsap, useGSAP } from "@/lib/gsap";
import { useStore } from "@/lib/store";
import { useConfig } from "@/lib/config-context";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { SplitText } from "@/components/ui/SplitText";
import { Eyebrow, SceneShell } from "./SceneShell";

export function GiftScene() {
  const { intro, recipientName } = useConfig();
  const opening = useStore((s) => s.giftOpening);
  const openGift = useStore((s) => s.openGift);
  const ready = useStore((s) => s.ready);
  const scope = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!ready) return;
      const tl = gsap.timeline({ delay: 1.1 });
      tl.from(".eyebrow", { opacity: 0, y: 12, duration: 1.2, ease: "power2.out" })
        .from(".line-one .word", { opacity: 0, y: 18, filter: "blur(10px)", stagger: 0.07, duration: 1.2, ease: "power3.out" }, "-=0.7")
        .from(".line-two .char", { opacity: 0, yPercent: 60, rotateX: -80, stagger: 0.022, duration: 1.2, ease: "power4.out" }, "-=0.5")
        .from(".cta", { opacity: 0, y: 24, scale: 0.94, duration: 1.1, ease: "power3.out" }, "-=0.6")
        .from(".hint", { opacity: 0, duration: 1 }, "-=0.4");
    },
    { scope, dependencies: [ready] },
  );

  useGSAP(
    () => {
      if (!opening) return;
      gsap.to(".fade-on-open", { opacity: 0, y: -16, filter: "blur(8px)", duration: 0.8, stagger: 0.05, ease: "power2.in" });
    },
    { scope, dependencies: [opening] },
  );

  return (
    <SceneShell ref={scope} label="Opening: the gift" className="justify-between">
      <div className="fade-on-open flex max-w-3xl flex-col items-center gap-5 [perspective:800px]">
        <Eyebrow>A surprise for {recipientName}</Eyebrow>
        <SplitText as="p" by="words" text={intro.lineOne} className="line-one font-display text-lg italic text-blush/80 sm:text-2xl" />
        <SplitText
          as="h1"
          text={intro.lineTwo}
          className="line-two text-balance font-display text-[2.1rem] font-light leading-[1.05] tracking-tight text-warm sm:text-6xl lg:text-7xl"
        />
      </div>

      <div className="fade-on-open flex flex-col items-center gap-4">
        <div className="cta">
          <MagneticButton onClick={openGift} disabled={opening} ariaLabel={intro.button}>
            <Gift className="size-4" strokeWidth={1.7} />
            {intro.button}
          </MagneticButton>
        </div>
        <p className="hint font-sans text-[0.65rem] uppercase tracking-[0.3em] text-warm/40">or tap the gift</p>
      </div>
    </SceneShell>
  );
}
