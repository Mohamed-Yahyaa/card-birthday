/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  PERSONALIZATION
 *  Everything a creator needs to change lives in this file.
 *  Any string may contain {name} or {sender}; they are filled in automatically.
 *
 *  Quick overrides without editing code:
 *    /?to=Layla&from=Omar     → changes recipient and sender names
 * ─────────────────────────────────────────────────────────────────────────────
 */

export type CakeStyle = "blush" | "vanilla" | "chocolate";

export interface MemoryPhoto {
  /** Path inside /public (e.g. "/memories/beach.jpg") or a full URL. */
  src: string;
  alt: string;
  caption: string;
  date: string;
  memory: string;
  message: string;
}

export interface BirthdayConfig {
  recipientName: string;
  senderName: string;
  /** Number of candles on the cake (1–9 looks best). */
  candles: number;

  intro: { lineOne: string; lineTwo: string; button: string };
  heart: { line: string; lead: string };
  announcement: { title: string; cheer: string; line: string };
  cake: { style: CakeStyle; prompt: string; hint: string; afterWish: string };
  balloons: { title: string; subtitle: string; wishes: string[] };
  memories: { eyebrow: string; title: string; subtitle: string; photos: MemoryPhoto[] };
  letter: {
    prompt: string;
    greeting: string;
    paragraphs: string[];
    closing: string;
    signature: string;
  };
  finale: { title: string; message: string; closing: string; replay: string };

  music: {
    /**
     * Path to an mp3/ogg in /public (e.g. "/audio/our-song.mp3").
     * Leave empty to use the built-in generated music-box melody.
     */
    src: string;
    volume: number;
  };

  theme: {
    midnight: string;
    black: string;
    pink: string;
    blush: string;
    champagne: string;
    white: string;
    /** Accent used for the pink/purple announcement atmosphere. */
    violet: string;
  };
}

export const birthdayConfig: BirthdayConfig = {
  recipientName: "Sofia",
  senderName: "Adam",
  candles: 5,

  intro: {
    lineOne: "Someone has prepared something special for you...",
    lineTwo: "Your birthday gift is finally here.",
    button: "Open your gift",
  },

  heart: {
    line: "Every special person deserves a special moment.",
    lead: "And today, that moment belongs to",
  },

  announcement: {
    title: "It's your birthday!",
    cheer: "Yayyy!",
    line: "{name}, the whole world is a little brighter because you're in it.",
  },

  cake: {
    style: "blush",
    prompt: "Make a wish...",
    hint: "Close your eyes, make a wish, then blow out the candles.",
    afterWish: "Your wish is on its way.",
  },

  balloons: {
    title: "Pop a balloon",
    subtitle: "Some of them are carrying little wishes for you.",
    wishes: [
      "May this year be kinder to you than any before it.",
      "May you laugh until your cheeks hurt, often.",
      "May every door you knock on open wide.",
      "May you always feel as loved as you are.",
      "May your coffee be warm and your worries be small.",
    ],
  },

  memories: {
    eyebrow: "Chapter six",
    title: "Moments with you",
    subtitle: "A few of the days I never want to forget.",
    photos: [
      {
        src: "/memories/memory-1.svg",
        alt: "Our first trip together",
        caption: "The first trip",
        date: "June 2021",
        memory: "We missed the train and found the best café in the city instead.",
        message: "Getting lost is better with you.",
      },
      {
        src: "/memories/memory-2.svg",
        alt: "Sunset by the sea",
        caption: "Golden hour",
        date: "August 2022",
        memory: "You made me stay until the very last light disappeared.",
        message: "You always notice the beautiful things.",
      },
      {
        src: "/memories/memory-3.svg",
        alt: "Celebrating at home",
        caption: "Kitchen disasters",
        date: "December 2022",
        memory: "The cake collapsed. We ate it anyway, straight from the pan.",
        message: "Still the best cake I've ever had.",
      },
      {
        src: "/memories/memory-4.svg",
        alt: "Walking in the city at night",
        caption: "Midnight walks",
        date: "March 2023",
        memory: "We talked for hours and the city felt like it was ours.",
        message: "I'd walk anywhere if it's with you.",
      },
      {
        src: "/memories/memory-5.svg",
        alt: "A picnic in the park",
        caption: "Sunday picnic",
        date: "May 2024",
        memory: "You brought too many strawberries. There's no such thing, you said.",
        message: "You were right. You usually are.",
      },
      {
        src: "/memories/memory-6.svg",
        alt: "Last birthday together",
        caption: "Last birthday",
        date: "One year ago",
        memory: "You made a wish and refused to tell anyone what it was.",
        message: "I hope it came true. Here's to the next one.",
      },
    ],
  },

  letter: {
    prompt: "There's a letter here, just for you",
    greeting: "My dearest {name},",
    paragraphs: [
      "I wanted to give you something that couldn't be wrapped, so I built you a little world instead. Every corner of it was made thinking of you.",
      "Thank you for your laughter, for your patience, for the way you make ordinary days feel like they matter. You have a rare way of making people feel seen.",
      "Whatever this new year brings, I hope you meet it the way you meet everything: with that brave, gentle heart of yours. I'll be cheering for you every step of the way.",
      "Happy birthday. I'm so glad you were born.",
    ],
    closing: "With all my love,",
    signature: "{sender}",
  },

  finale: {
    title: "Happy Birthday",
    message: "May your life always be filled with happiness, love, and beautiful memories.",
    closing: "Today is your day. Enjoy every second of it.",
    replay: "Experience it again",
  },

  music: {
    src: "",
    volume: 0.55,
  },

  theme: {
    midnight: "#080B1A",
    black: "#09090F",
    pink: "#FF8DB8",
    blush: "#FFE0EB",
    champagne: "#F4D6A0",
    white: "#FFF9F5",
    violet: "#9B5CFF",
  },
};

/** Resolve the config, applying ?to= / ?from= URL overrides and {name}/{sender} tokens. */
export function resolveConfig(search?: string): BirthdayConfig {
  const params = new URLSearchParams(search ?? "");
  const clean = (v: string | null) => (v ? v.trim().slice(0, 40) : "");
  const name = clean(params.get("to")) || birthdayConfig.recipientName;
  const sender = clean(params.get("from")) || birthdayConfig.senderName;

  const fill = <T,>(value: T): T => {
    if (typeof value === "string") {
      return value.replaceAll("{name}", name).replaceAll("{sender}", sender) as T;
    }
    if (Array.isArray(value)) return value.map(fill) as T;
    if (value && typeof value === "object") {
      return Object.fromEntries(
        Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, fill(v)]),
      ) as T;
    }
    return value;
  };

  return fill({ ...birthdayConfig, recipientName: name, senderName: sender });
}
