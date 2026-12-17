"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { MemoryPhoto } from "@/config/birthday.config";

interface LightboxProps {
  photos: MemoryPhoto[];
  index: number | null;
  onClose: () => void;
  onIndex: (i: number) => void;
}

/** Full-screen presentation of one memory with its caption, date and message. */
export function Lightbox({ photos, index, onClose, onIndex }: LightboxProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const open = index !== null;
  const photo = open ? photos[index] : null;

  const step = (dir: number) => {
    if (index === null) return;
    onIndex((index + dir + photos.length) % photos.length);
  };

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, index]);

  const nav = "grid size-11 place-items-center rounded-full bg-white/[0.06] text-warm/85 shadow-[0_0_0_1px_rgba(244,214,160,0.3)_inset] backdrop-blur-md transition hover:bg-white/12 hover:text-warm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne/70";

  if (typeof document === "undefined") return null;
  // Portalled to <body> so it sits above the HUD instead of inside the gallery's stacking context.
  return createPortal(
    <AnimatePresence>
      {photo && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={photo.caption}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#07060d]/80 p-4 backdrop-blur-xl sm:p-10"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
          onClick={onClose}
        >
          <div className="absolute right-4 top-[max(1rem,env(safe-area-inset-top))] z-10 sm:right-8 sm:top-8">
            <button ref={closeRef} type="button" onClick={onClose} aria-label="Close" className={nav}>
              <X className="size-4" />
            </button>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={index}
              className="flex max-h-full w-full max-w-5xl flex-col items-center gap-6 overflow-y-auto sm:gap-10 lg:flex-row lg:items-center"
              initial={{ opacity: 0, y: 30, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.98 }}
              transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
              onClick={(e) => e.stopPropagation()}
            >
              <motion.div
                className="w-[min(78vw,26rem)] shrink-0 cursor-grab rounded-[3px] bg-[#fbf7f1] p-3 pb-10 shadow-[0_40px_100px_-30px_rgba(255,141,184,0.5)] active:cursor-grabbing sm:p-4 sm:pb-14 lg:w-[30rem]"
                style={{ rotate: index! % 2 ? 1.5 : -1.5 }}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.4}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -80) step(1);
                  else if (info.offset.x > 80) step(-1);
                }}
              >
                <div className="relative aspect-[4/5] overflow-hidden bg-[#efe6dc]">
                  <Image src={photo.src} alt={photo.alt} fill sizes="(min-width: 1024px) 30rem, 78vw" className="pointer-events-none object-cover" priority />
                </div>
                <p className="px-1 pt-4 font-hand text-3xl leading-none text-[#3b2530]">{photo.caption}</p>
              </motion.div>

              <div className="flex max-w-md flex-col items-center gap-4 text-center lg:items-start lg:text-left">
                <p className="font-sans text-[0.62rem] font-medium uppercase tracking-[0.45em] text-champagne/85">{photo.date}</p>
                <p className="text-balance font-display text-2xl font-light leading-snug text-warm sm:text-3xl">{photo.memory}</p>
                <span className="hairline w-20" />
                <p className="text-gilded font-script text-3xl leading-snug sm:text-4xl">{photo.message}</p>
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 flex -translate-x-1/2 items-center gap-4 sm:bottom-8" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => step(-1)} aria-label="Previous memory" className={nav}>
              <ChevronLeft className="size-4" />
            </button>
            <span className="min-w-14 text-center font-sans text-[0.65rem] tracking-[0.3em] text-warm/60">
              {index! + 1} / {photos.length}
            </span>
            <button type="button" onClick={() => step(1)} aria-label="Next memory" className={nav}>
              <ChevronRight className="size-4" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
