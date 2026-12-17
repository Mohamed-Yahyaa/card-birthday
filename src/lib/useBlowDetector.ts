"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type MicStatus = "idle" | "requesting" | "listening" | "denied" | "unsupported";

/**
 * Detects a sustained breath into the microphone (broadband low-frequency energy).
 * Calls onBlow once, then releases the microphone.
 */
export function useBlowDetector(onBlow: () => void) {
  const [status, setStatus] = useState<MicStatus>("idle");
  const [level, setLevel] = useState(0);
  const cleanup = useRef<() => void>(() => {});
  const onBlowRef = useRef(onBlow);

  useEffect(() => {
    onBlowRef.current = onBlow;
  }, [onBlow]);

  const stop = useCallback(() => {
    cleanup.current();
    cleanup.current = () => {};
  }, []);

  const start = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus("unsupported");
      return;
    }
    setStatus("requesting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      const ctx = new AudioContext();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);
      const bins = new Uint8Array(analyser.frequencyBinCount);
      let sustained = 0;
      let last = performance.now();
      let raf = 0;
      setStatus("listening");

      const tick = () => {
        const now = performance.now();
        const dt = now - last;
        last = now;
        analyser.getByteFrequencyData(bins);
        // Breath is loud and broadband in the low-mid range (~0–1.5kHz).
        const limit = Math.floor((1500 / (ctx.sampleRate / 2)) * bins.length);
        let sum = 0;
        for (let i = 1; i < limit; i++) sum += bins[i];
        const energy = sum / (limit * 255);
        setLevel(energy);
        sustained = energy > 0.42 ? sustained + dt : Math.max(0, sustained - dt * 0.5);
        if (sustained > 280) {
          onBlowRef.current();
          stop();
          setStatus("idle");
          return;
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);

      cleanup.current = () => {
        cancelAnimationFrame(raf);
        stream.getTracks().forEach((t) => t.stop());
        void ctx.close();
        setLevel(0);
      };
    } catch {
      setStatus("denied");
    }
  }, [stop]);

  useEffect(() => stop, [stop]);

  return { status, level, start, stop };
}
