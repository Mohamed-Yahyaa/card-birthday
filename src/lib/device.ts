export type Tier = "high" | "medium" | "low";

export function detectTier(): Tier {
  if (typeof window === "undefined") return "medium";
  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores = nav.hardwareConcurrency ?? 4;
  const memory = nav.deviceMemory ?? 4;
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;

  if (memory <= 2 || cores <= 2) return "low";
  if (coarse && (cores <= 4 || memory <= 3)) return "low";
  if (coarse || small) return "medium";
  return "high";
}

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function hasWebGL(): boolean {
  if (typeof document === "undefined") return true;
  try {
    const canvas = document.createElement("canvas");
    return !!(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Per-tier budgets for particle-heavy elements. */
export const BUDGET: Record<Tier, { stars: number; confetti: number; sparkles: number; balloons: number; dpr: [number, number] }> = {
  high: { stars: 4200, confetti: 420, sparkles: 90, balloons: 14, dpr: [1, 2] },
  medium: { stars: 2200, confetti: 240, sparkles: 55, balloons: 11, dpr: [1, 1.6] },
  low: { stars: 1000, confetti: 130, sparkles: 28, balloons: 8, dpr: [1, 1.25] },
};
