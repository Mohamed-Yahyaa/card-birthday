"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Lenis from "lenis";
import { ChevronDown } from "lucide-react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { useStore } from "@/lib/store";
import { useConfig } from "@/lib/config-context";
import { scrollState } from "@/lib/pointer";
import { audio } from "@/lib/audio";
import { SplitText } from "@/components/ui/SplitText";
import { Lightbox } from "@/components/ui/Lightbox";
import { ContinueButton, Eyebrow } from "./SceneShell";

const TILTS = [-4, 3, -2, 5, -3, 2, -5, 4];

export function GalleryScene() {
  const { memories } = useConfig();
  const reducedMotion = useStore((s) => s.reducedMotion);
  const wrap = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const lenis = useRef<Lenis | null>(null);
  const [open, setOpen] = useState<number | null>(null);

  // Smooth scrolling inside the gallery, driving ScrollTrigger.
  useEffect(() => {
    if (!wrap.current || !content.current) return;
    const instance = new Lenis({ wrapper: wrap.current, content: content.current, lerp: 0.085, smoothWheel: true });
    lenis.current = instance;
    instance.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => instance.raf(time * 1000);
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      instance.destroy();
      lenis.current = null;
      scrollState.gallery = 0;
    };
  }, []);

  useEffect(() => {
    if (open === null) lenis.current?.start();
    else lenis.current?.stop();
  }, [open]);

  useGSAP(
    () => {
      const scroller = wrap.current;
      const intro = gsap.timeline({ delay: 1.2 });
      intro
        .from(".eyebrow", { opacity: 0, y: 10, duration: 1 })
        .from(".title .char", { opacity: 0, yPercent: 80, rotateX: -70, stagger: 0.035, duration: 1.2, ease: "power4.out" }, "-=0.6")
        .from(".subtitle", { opacity: 0, y: 12, duration: 1 }, "-=0.7")
        .from(".scroll-hint", { opacity: 0, duration: 1 }, "-=0.3");

      // Photos enter one by one as they scroll into view.
      gsap.utils.toArray<HTMLElement>(".polaroid").forEach((card, i) => {
        gsap.from(card, {
          opacity: 0,
          y: reducedMotion ? 0 : 140,
          rotateX: reducedMotion ? 0 : 40,
          rotateZ: reducedMotion ? 0 : i % 2 ? 10 : -10,
          scale: 0.9,
          duration: 1.4,
          ease: "power3.out",
          scrollTrigger: { trigger: card, scroller, start: "top 95%" },
        });
        if (!reducedMotion) {
          gsap.to(card.querySelector(".parallax"), {
            yPercent: i % 3 === 1 ? -10 : 6,
            ease: "none",
            scrollTrigger: { trigger: card, scroller, scrub: true, start: "top bottom", end: "bottom top" },
          });
        }
      });

      gsap.from(".outro > *", { opacity: 0, y: 24, stagger: 0.15, duration: 1, scrollTrigger: { trigger: ".outro", scroller, start: "top 90%" } });

      ScrollTrigger.create({
        scroller,
        trigger: content.current,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => {
          scrollState.gallery = self.progress;
        },
      });
    },
    { scope: wrap, dependencies: [reducedMotion] },
  );

  return (
    <section aria-label="The memory gallery" className="fixed inset-0 z-20">
      <div
        ref={wrap}
        className="scrollbar-none h-full overflow-y-auto overflow-x-hidden [mask-image:linear-gradient(to_bottom,transparent_0,black_110px,black_calc(100%-80px),transparent_100%)]"
      >
        <div ref={content} className="relative">
          <header className="flex min-h-[78svh] flex-col items-center justify-center gap-5 px-6 pt-20 text-center">
            <Eyebrow>{memories.eyebrow}</Eyebrow>
            <SplitText as="h2" text={memories.title} className="title text-balance font-display text-5xl font-light leading-none text-warm [perspective:600px] sm:text-7xl lg:text-8xl" />
            <p className="subtitle max-w-md text-balance font-display text-lg italic text-blush/75 sm:text-2xl">{memories.subtitle}</p>
            <div className="scroll-hint mt-6 flex flex-col items-center gap-2 text-warm/45">
              <span className="font-sans text-[0.6rem] uppercase tracking-[0.4em]">Scroll</span>
              <ChevronDown className="size-4 animate-bounce" strokeWidth={1.5} />
            </div>
          </header>

          <ul className="mx-auto grid max-w-6xl grid-cols-1 gap-x-12 gap-y-16 px-8 pb-10 [perspective:1400px] sm:grid-cols-2 sm:px-12 lg:grid-cols-3 lg:gap-y-24">
            {memories.photos.map((photo, i) => (
              <li key={photo.src + i} className={`polaroid list-none ${i % 3 === 1 ? "lg:mt-28" : ""} ${i % 2 === 1 ? "sm:mt-20 lg:mt-0" : ""}`}>
                <div className="parallax">
                  <button
                    type="button"
                    onClick={() => {
                      audio.sfx("sparkle");
                      setOpen(i);
                    }}
                    aria-label={`Open memory: ${photo.caption}, ${photo.date}`}
                    className="group block w-full cursor-zoom-in text-left outline-none transition-transform duration-700 ease-[cubic-bezier(.2,.8,.2,1)] [transform-style:preserve-3d] [transform:rotate(var(--tilt))] hover:z-10 hover:[transform:rotate(0deg)_translateZ(60px)_scale(1.04)] focus-visible:[transform:rotate(0deg)_translateZ(60px)_scale(1.04)]"
                    style={{ "--tilt": `${TILTS[i % TILTS.length]}deg` } as React.CSSProperties}
                  >
                    <figure className="rounded-[3px] bg-[#fbf7f1] p-3 pb-4 shadow-[0_30px_60px_-25px_rgba(0,0,0,0.85),0_10px_20px_-10px_rgba(0,0,0,0.5)] transition-shadow duration-700 group-hover:shadow-[0_50px_90px_-25px_rgba(255,141,184,0.45),0_20px_30px_-10px_rgba(0,0,0,0.5)] sm:p-4 sm:pb-5">
                      <div className="relative aspect-[4/5] overflow-hidden bg-[#efe6dc]">
                        <Image
                          src={photo.src}
                          alt={photo.alt}
                          fill
                          sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 90vw"
                          className="object-cover transition-transform duration-[1.4s] ease-out group-hover:scale-105"
                          loading="lazy"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(160deg,rgba(255,255,255,0.18),transparent_40%,rgba(0,0,0,0.08))]" />
                      </div>
                      <figcaption className="flex items-end justify-between gap-3 px-1 pt-4">
                        <span className="font-hand text-[1.7rem] leading-none text-[#3b2530]">{photo.caption}</span>
                        <span className="shrink-0 font-sans text-[0.58rem] uppercase tracking-[0.25em] text-[#9b7a6b]">{photo.date}</span>
                      </figcaption>
                    </figure>
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <div className="outro flex min-h-[55svh] flex-col items-center justify-center gap-6 px-6 pb-28 text-center">
            <span className="hairline w-24" />
            <p className="font-display text-2xl italic text-blush/80 sm:text-3xl">There is one more thing…</p>
            <ContinueButton />
          </div>
        </div>
      </div>

      <Lightbox photos={memories.photos} index={open} onClose={() => setOpen(null)} onIndex={setOpen} />
    </section>
  );
}
