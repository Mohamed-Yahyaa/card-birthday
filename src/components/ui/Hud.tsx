"use client";

import { Music, Pause, Volume2, VolumeX } from "lucide-react";
import { motion } from "framer-motion";
import { SCENES, useStore } from "@/lib/store";
import { useConfig } from "@/lib/config-context";

function IconButton({ onClick, label, active, children }: { onClick: () => void; label: string; active: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      title={label}
      className="pointer-events-auto grid size-10 place-items-center rounded-full bg-white/[0.05] text-warm/85 shadow-[0_0_0_1px_rgba(244,214,160,0.25)_inset] backdrop-blur-md transition hover:bg-white/10 hover:text-warm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-champagne/70"
    >
      {children}
    </button>
  );
}

/** Persistent controls: monogram, music & sound toggles, and story progress. */
export function Hud() {
  const { recipientName } = useConfig();
  const scene = useStore((s) => s.scene);
  const maxVisited = useStore((s) => s.maxVisited);
  const musicOn = useStore((s) => s.musicOn);
  const sfxOn = useStore((s) => s.sfxOn);
  const toggleMusic = useStore((s) => s.toggleMusic);
  const toggleSfx = useStore((s) => s.toggleSfx);
  const go = useStore((s) => s.go);
  const ready = useStore((s) => s.ready);

  return (
    <motion.div
      className="pointer-events-none fixed inset-0 z-40"
      initial={{ opacity: 0 }}
      animate={{ opacity: ready ? 1 : 0 }}
      transition={{ duration: 1.2, delay: 1 }}
    >
      <div className="absolute left-0 right-0 top-0 flex items-center justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))] sm:px-8 sm:pt-7">
        <div className="flex items-center gap-3 text-warm/70">
          <span className="font-script text-2xl leading-none text-champagne/90">{recipientName.charAt(0)}</span>
          <span className="hairline hidden w-10 sm:block" />
          <span className="hidden font-sans text-[0.65rem] uppercase tracking-[0.35em] sm:block">For {recipientName}</span>
        </div>
        <div className="flex items-center gap-2.5">
          <IconButton onClick={toggleMusic} label={musicOn ? "Pause music" : "Play music"} active={musicOn}>
            {musicOn ? <Pause className="size-4" strokeWidth={1.6} /> : <Music className="size-4" strokeWidth={1.6} />}
          </IconButton>
          <IconButton onClick={toggleSfx} label={sfxOn ? "Mute sound effects" : "Unmute sound effects"} active={sfxOn}>
            {sfxOn ? <Volume2 className="size-4" strokeWidth={1.6} /> : <VolumeX className="size-4" strokeWidth={1.6} />}
          </IconButton>
        </div>
      </div>

      <motion.nav
        aria-label="Story progress"
        className="absolute bottom-0 left-1/2 flex -translate-x-1/2 items-center gap-1.5 pb-[max(0.9rem,env(safe-area-inset-bottom))] sm:gap-2 sm:pb-6"
        animate={{ opacity: scene === 0 ? 0 : 1, y: scene === 0 ? 10 : 0 }}
        transition={{ duration: 0.8 }}
      >
        {SCENES.map((label, i) => {
          const reachable = i <= maxVisited && i !== scene;
          return (
            <button
              key={label}
              type="button"
              disabled={!reachable}
              onClick={() => go(i)}
              aria-label={`${label}${i === scene ? " (current)" : ""}`}
              aria-current={i === scene ? "step" : undefined}
              title={label}
              className={`group relative h-6 ${reachable ? "pointer-events-auto cursor-pointer" : "cursor-default"}`}
            >
              <span
                className={`block h-[3px] rounded-full transition-all duration-700 ${
                  i === scene ? "w-8 bg-champagne sm:w-10" : i <= maxVisited ? "w-3 bg-warm/45 group-hover:bg-warm/80 sm:w-4" : "w-3 bg-warm/15 sm:w-4"
                }`}
              />
            </button>
          );
        })}
      </motion.nav>
    </motion.div>
  );
}
