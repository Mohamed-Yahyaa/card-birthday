import { create } from "zustand";
import type { Tier } from "./device";
import { audio } from "./audio";

export const SCENES = [
  "The gift",
  "The heart",
  "The announcement",
  "The cake",
  "The balloons",
  "The memories",
  "The letter",
  "The celebration",
] as const;

export const LAST_SCENE = SCENES.length - 1;

interface ExperienceState {
  envReady: boolean;
  ready: boolean;
  webgl: boolean;
  tier: Tier;
  reducedMotion: boolean;

  scene: number;
  maxVisited: number;

  giftOpening: boolean;
  flashKey: number;
  burstKey: number;

  candles: boolean[];
  wishMade: boolean;

  envelopeOpen: boolean;
  letterVisible: boolean;

  activeWish: string | null;
  wishesFound: number;

  musicOn: boolean;
  sfxOn: boolean;

  setReady: () => void;
  setEnvironment: (env: { tier: Tier; reducedMotion: boolean; webgl: boolean; candles: number }) => void;
  setTier: (tier: Tier) => void;
  go: (scene: number) => void;
  next: () => void;
  openGift: () => void;
  flash: () => void;
  burst: () => void;
  extinguish: (index: number) => void;
  extinguishAll: () => void;
  completeWish: () => void;
  openEnvelope: () => void;
  showLetter: () => void;
  showWish: (wish: string | null) => void;
  toggleMusic: () => void;
  toggleSfx: () => void;
  replay: () => void;
}

export const useStore = create<ExperienceState>((set, get) => ({
  envReady: false,
  ready: false,
  webgl: true,
  tier: "medium",
  reducedMotion: false,

  scene: 0,
  maxVisited: 0,

  giftOpening: false,
  flashKey: 0,
  burstKey: 0,

  candles: [],
  wishMade: false,

  envelopeOpen: false,
  letterVisible: false,

  activeWish: null,
  wishesFound: 0,

  musicOn: false,
  sfxOn: true,

  setReady: () => set({ ready: true }),
  setEnvironment: ({ tier, reducedMotion, webgl, candles }) =>
    set({ envReady: true, tier, reducedMotion, webgl, candles: Array.from({ length: candles }, () => true) }),
  setTier: (tier) => set({ tier }),

  go: (scene) => {
    const current = get().scene;
    if (scene === current || scene < 0 || scene > LAST_SCENE) return;
    audio.sfx("whoosh");
    set((s) => ({ scene, maxVisited: Math.max(s.maxVisited, scene), activeWish: null }));
  },
  next: () => get().go(get().scene + 1),

  openGift: () => {
    if (get().giftOpening) return;
    audio.unlock();
    if (!get().musicOn) {
      audio.playMusic();
      set({ musicOn: true });
    }
    set({ giftOpening: true });
    // Without WebGL there is no box animation to wait for.
    if (!get().webgl) setTimeout(() => get().go(1), 400);
  },

  flash: () => set((s) => ({ flashKey: s.flashKey + 1 })),
  burst: () => set((s) => ({ burstKey: s.burstKey + 1 })),

  extinguish: (index) => {
    const candles = get().candles.slice();
    if (!candles[index]) return;
    candles[index] = false;
    audio.sfx("blow");
    set({ candles });
    if (candles.every((c) => !c)) setTimeout(() => get().completeWish(), 450);
  },
  extinguishAll: () => {
    const lit = get().candles.map((c, i) => (c ? i : -1)).filter((i) => i >= 0);
    lit.forEach((i, n) => setTimeout(() => get().extinguish(i), n * 140));
  },
  completeWish: () => {
    if (get().wishMade) return;
    audio.sfx("magic");
    set({ wishMade: true });
  },

  openEnvelope: () => {
    if (get().envelopeOpen) return;
    audio.sfx("paper");
    set({ envelopeOpen: true });
    if (!get().webgl) setTimeout(() => get().showLetter(), 300);
  },
  showLetter: () => set({ letterVisible: true }),

  showWish: (wish) =>
    set((s) => ({ activeWish: wish, wishesFound: wish ? s.wishesFound + 1 : s.wishesFound })),

  toggleMusic: () => {
    audio.unlock();
    const on = !get().musicOn;
    if (on) audio.playMusic();
    else audio.pauseMusic();
    set({ musicOn: on });
  },
  toggleSfx: () => {
    const on = !get().sfxOn;
    audio.setSfxEnabled(on);
    set({ sfxOn: on });
  },

  replay: () => {
    audio.sfx("whoosh");
    set((s) => ({
      scene: 0,
      giftOpening: false,
      candles: s.candles.map(() => true),
      wishMade: false,
      envelopeOpen: false,
      letterVisible: false,
      activeWish: null,
      wishesFound: 0,
    }));
  },
}));
