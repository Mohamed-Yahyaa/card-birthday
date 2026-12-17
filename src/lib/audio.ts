/**
 * Audio engine.
 * - Background music: a configured audio file, or a generated music-box arrangement
 *   of "Happy Birthday" (public domain melody) synthesized with the Web Audio API.
 * - Sound effects: all synthesized, so the project ships without audio assets.
 * Nothing plays until the user interacts (unlock() is called from a gesture).
 */

type Sfx = "whoosh" | "chime" | "pop" | "blow" | "magic" | "paper" | "sparkle" | "firework" | "heartbeat" | "boop";

const NOTE: Record<string, number> = {};
(() => {
  const names = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  for (let octave = 2; octave <= 7; octave++) {
    names.forEach((n, i) => {
      const midi = (octave + 1) * 12 + i;
      NOTE[`${n}${octave}`] = 440 * Math.pow(2, (midi - 69) / 12);
    });
    NOTE[`Bb${octave}`] = NOTE[`A#${octave}`];
  }
})();

// Melody in beats (3/4). [note, beats]
const MELODY: [string, number][] = [
  ["C5", 0.75], ["C5", 0.25], ["D5", 1], ["C5", 1], ["F5", 1], ["E5", 2],
  ["C5", 0.75], ["C5", 0.25], ["D5", 1], ["C5", 1], ["G5", 1], ["F5", 2],
  ["C5", 0.75], ["C5", 0.25], ["C6", 1], ["A5", 1], ["F5", 1], ["E5", 1], ["D5", 2],
  ["Bb5", 0.75], ["Bb5", 0.25], ["A5", 1], ["F5", 1], ["G5", 1], ["F5", 3],
];
// Chord roots per bar (3 beats), starting after the 1-beat pickup.
const CHORDS: string[][] = [
  ["F3", "A3", "C4"], ["C3", "G3", "E4"], ["C3", "G3", "Bb3"], ["F3", "A3", "C4"],
  ["F3", "A3", "C4"], ["Bb2", "F3", "D4"], ["F3", "A3", "C4"], ["C3", "G3", "E4"], ["F3", "A3", "C4"],
];
const BPM = 76;

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private musicBus!: GainNode;
  private sfxBus!: GainNode;
  private reverb!: ConvolverNode;
  private reverbSend!: GainNode;
  private noiseBuffer!: AudioBuffer;

  private musicEl: HTMLAudioElement | null = null;
  private musicSrc = "";
  private musicVolume = 0.55;
  private playing = false;
  private schedulerId: number | null = null;
  private nextNoteTime = 0;
  private step = 0;
  private loop = 0;
  private sfxEnabled = true;

  configure(src: string, volume: number) {
    this.musicSrc = src;
    this.musicVolume = volume;
  }

  unlock() {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      const ctx = new Ctor();
      this.ctx = ctx;
      this.master = ctx.createGain();
      this.master.gain.value = 0.9;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.ratio.value = 3;
      this.master.connect(comp).connect(ctx.destination);

      this.musicBus = ctx.createGain();
      this.musicBus.gain.value = 0;
      this.musicBus.connect(this.master);
      this.sfxBus = ctx.createGain();
      this.sfxBus.gain.value = this.sfxEnabled ? 0.7 : 0;
      this.sfxBus.connect(this.master);

      this.reverb = ctx.createConvolver();
      this.reverb.buffer = this.impulse(3.2, 2.6);
      this.reverbSend = ctx.createGain();
      this.reverbSend.gain.value = 0.55;
      this.reverbSend.connect(this.reverb).connect(this.master);

      this.noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  private impulse(seconds: number, decay: number) {
    const ctx = this.ctx!;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  // ─── Music ──────────────────────────────────────────────────────────────────

  playMusic() {
    this.unlock();
    const ctx = this.ctx;
    if (!ctx || this.playing) return;
    this.playing = true;
    const now = ctx.currentTime;
    this.musicBus.gain.cancelScheduledValues(now);
    this.musicBus.gain.setValueAtTime(this.musicBus.gain.value, now);
    this.musicBus.gain.linearRampToValueAtTime(this.musicVolume, now + 2.5);

    if (this.musicSrc) {
      if (!this.musicEl) {
        this.musicEl = new Audio(this.musicSrc);
        this.musicEl.loop = true;
        this.musicEl.crossOrigin = "anonymous";
        ctx.createMediaElementSource(this.musicEl).connect(this.musicBus);
      }
      void this.musicEl.play().catch(() => {
        // Fall back to the generated melody if the file cannot play.
        this.musicSrc = "";
        this.startScheduler();
      });
      return;
    }
    this.startScheduler();
  }

  pauseMusic() {
    const ctx = this.ctx;
    if (!ctx || !this.playing) return;
    this.playing = false;
    const now = ctx.currentTime;
    this.musicBus.gain.cancelScheduledValues(now);
    this.musicBus.gain.setValueAtTime(this.musicBus.gain.value, now);
    this.musicBus.gain.linearRampToValueAtTime(0, now + 0.6);
    window.setTimeout(() => {
      if (this.playing) return;
      this.musicEl?.pause();
      this.stopScheduler();
    }, 650);
  }

  private startScheduler() {
    if (this.schedulerId !== null || !this.ctx) return;
    this.nextNoteTime = this.ctx.currentTime + 0.15;
    this.schedulerId = window.setInterval(() => this.schedule(), 90);
  }

  private stopScheduler() {
    if (this.schedulerId !== null) window.clearInterval(this.schedulerId);
    this.schedulerId = null;
  }

  private schedule() {
    const ctx = this.ctx!;
    const beat = 60 / BPM;
    while (this.nextNoteTime < ctx.currentTime + 0.6) {
      if (this.step < MELODY.length) {
        const [note, beats] = MELODY[this.step];
        const variation = this.loop % 2 === 1 ? 0.5 : 1; // every other loop drops an octave for warmth
        this.musicBox(NOTE[note] * variation, this.nextNoteTime, beats * beat);
        // Pad chord at the start of each bar (beat index after the pickup).
        const beatIndex = MELODY.slice(0, this.step).reduce((a, [, b]) => a + b, 0);
        if (beatIndex >= 1 && Math.abs(((beatIndex - 1) % 3)) < 0.001) {
          const bar = Math.round((beatIndex - 1) / 3);
          const chord = CHORDS[bar];
          if (chord) this.pad(chord.map((n) => NOTE[n]), this.nextNoteTime, beat * 3);
        }
        this.nextNoteTime += beats * beat;
        this.step++;
      } else {
        // A gentle sparkling arpeggio between repetitions.
        const arp = ["F5", "A5", "C6", "F6", "C6", "A5"];
        arp.forEach((n, i) => this.musicBox(NOTE[n], this.nextNoteTime + i * beat * 0.5, beat, 0.35));
        this.pad([NOTE["F3"], NOTE["A3"], NOTE["C4"], NOTE["E4"]], this.nextNoteTime, beat * 3);
        this.nextNoteTime += beat * 4;
        this.step = 0;
        this.loop++;
      }
    }
  }

  private musicBox(freq: number, time: number, length: number, level = 0.5) {
    const ctx = this.ctx!;
    const out = ctx.createGain();
    out.gain.setValueAtTime(0, time);
    out.gain.linearRampToValueAtTime(level * 0.32, time + 0.005);
    out.gain.exponentialRampToValueAtTime(0.0008, time + Math.max(1.6, length * 1.8));
    out.connect(this.musicBus);
    out.connect(this.reverbSend);
    const partials: [number, number][] = [[1, 1], [2, 0.18], [3.01, 0.09], [5.4, 0.035]];
    for (const [ratio, amp] of partials) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq * ratio;
      g.gain.value = amp;
      osc.connect(g).connect(out);
      osc.start(time);
      osc.stop(time + Math.max(1.7, length * 1.9));
    }
  }

  private pad(freqs: number[], time: number, length: number) {
    const ctx = this.ctx!;
    const out = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 900;
    out.gain.setValueAtTime(0, time);
    out.gain.linearRampToValueAtTime(0.045, time + length * 0.35);
    out.gain.linearRampToValueAtTime(0, time + length + 0.8);
    filter.connect(out);
    out.connect(this.musicBus);
    out.connect(this.reverbSend);
    for (const f of freqs) {
      for (const detune of [-6, 6]) {
        const osc = ctx.createOscillator();
        osc.type = "triangle";
        osc.frequency.value = f;
        osc.detune.value = detune;
        osc.connect(filter);
        osc.start(time);
        osc.stop(time + length + 0.9);
      }
    }
  }

  // ─── Sound effects ──────────────────────────────────────────────────────────

  setSfxEnabled(on: boolean) {
    this.sfxEnabled = on;
    if (this.ctx) this.sfxBus.gain.setTargetAtTime(on ? 0.7 : 0, this.ctx.currentTime, 0.05);
  }

  sfx(kind: Sfx) {
    if (!this.sfxEnabled) return;
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running") return;
    const t = ctx.currentTime;
    switch (kind) {
      case "whoosh":
        this.noise(t, 1.1, "bandpass", 300, 2400, 0.22, 1.2);
        break;
      case "chime":
        ["C6", "E6", "G6", "C7", "E7"].forEach((n, i) => this.tone(NOTE[n], t + i * 0.07, 1.8, 0.14, "sine"));
        this.noise(t, 1.6, "highpass", 4000, 9000, 0.05, 1);
        break;
      case "sparkle":
        ["E6", "B6", "E7"].forEach((n, i) => this.tone(NOTE[n] * (1 + Math.random() * 0.01), t + i * 0.05, 0.8, 0.07, "sine"));
        break;
      case "pop": {
        this.noise(t, 0.12, "bandpass", 1800, 600, 0.55, 2);
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.frequency.setValueAtTime(420, t);
        osc.frequency.exponentialRampToValueAtTime(90, t + 0.12);
        g.gain.setValueAtTime(0.35, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        osc.connect(g).connect(this.sfxBus);
        osc.start(t);
        osc.stop(t + 0.16);
        break;
      }
      case "blow":
        this.noise(t, 0.7, "lowpass", 1400, 500, 0.32, 1.4);
        break;
      case "magic":
        ["F5", "A5", "C6", "F6", "A6", "C7"].forEach((n, i) => this.tone(NOTE[n], t + i * 0.09, 2.2, 0.1, "sine"));
        this.noise(t + 0.1, 2.2, "highpass", 5000, 11000, 0.05, 1);
        break;
      case "paper":
        for (let i = 0; i < 5; i++) this.noise(t + i * 0.06 + Math.random() * 0.03, 0.09, "bandpass", 2500 + Math.random() * 2000, 1800, 0.12, 2);
        break;
      case "firework":
        this.noise(t, 0.5, "lowpass", 600, 120, 0.25, 2);
        for (let i = 0; i < 9; i++) this.noise(t + 0.15 + Math.random() * 0.6, 0.04, "highpass", 3000, 6000, 0.05, 2);
        break;
      case "heartbeat":
        [0, 0.22].forEach((d) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.frequency.setValueAtTime(70, t + d);
          osc.frequency.exponentialRampToValueAtTime(40, t + d + 0.18);
          g.gain.setValueAtTime(0.0001, t + d);
          g.gain.exponentialRampToValueAtTime(0.4, t + d + 0.02);
          g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.2);
          osc.connect(g).connect(this.sfxBus);
          osc.start(t + d);
          osc.stop(t + d + 0.22);
        });
        break;
      case "boop":
        this.tone(NOTE["A5"], t, 0.4, 0.12, "sine", NOTE["E6"]);
        break;
    }
  }

  private tone(freq: number, time: number, length: number, level: number, type: OscillatorType, glideTo?: number) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, time + length * 0.4);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(level, time + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, time + length);
    osc.connect(g);
    g.connect(this.sfxBus);
    g.connect(this.reverbSend);
    osc.start(time);
    osc.stop(time + length + 0.05);
  }

  private noise(time: number, length: number, type: BiquadFilterType, from: number, to: number, level: number, curve: number) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.Q.value = 0.8;
    filter.frequency.setValueAtTime(from, time);
    filter.frequency.exponentialRampToValueAtTime(to, time + length);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(level, time + length / (2 + curve));
    g.gain.exponentialRampToValueAtTime(0.0001, time + length);
    src.connect(filter).connect(g);
    g.connect(this.sfxBus);
    g.connect(this.reverbSend);
    src.start(time, Math.random());
    src.stop(time + length + 0.05);
  }
}

export const audio = new AudioEngine();
