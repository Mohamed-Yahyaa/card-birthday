"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import { useStore } from "@/lib/store";
import { useConfig } from "@/lib/config-context";

interface Mood {
  top: string;
  bottom: string;
  glow: string;
  strength: number;
  glowY: number;
}

/**
 * Full-screen shader gradient that morphs between scene moods, so the world
 * transforms around the viewer instead of cutting between sections.
 */
export function Backdrop() {
  const { theme } = useConfig();
  const scene = useStore((s) => s.scene);
  const wishMade = useStore((s) => s.wishMade);
  const size = useThree((s) => s.size);

  const moods: Mood[] = useMemo(
    () => [
      { top: theme.midnight, bottom: theme.black, glow: theme.pink, strength: 0.13, glowY: 0.4 },
      { top: "#1b0c26", bottom: "#0a0712", glow: theme.pink, strength: 0.3, glowY: 0.55 },
      { top: "#3b1352", bottom: "#140822", glow: "#ff6fa8", strength: 0.52, glowY: 0.55 },
      { top: "#140c1f", bottom: "#07060c", glow: theme.champagne, strength: 0.2, glowY: 0.45 },
      { top: "#1f1036", bottom: "#0b0718", glow: theme.pink, strength: 0.28, glowY: 0.6 },
      { top: "#100d1a", bottom: "#08070c", glow: theme.champagne, strength: 0.12, glowY: 0.7 },
      { top: "#20140f", bottom: "#0b0807", glow: theme.champagne, strength: 0.22, glowY: 0.5 },
      { top: "#2c1242", bottom: "#0d0717", glow: theme.pink, strength: 0.42, glowY: 0.6 },
    ],
    [theme],
  );

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTop: { value: new THREE.Color(moods[0].top) },
          uBottom: { value: new THREE.Color(moods[0].bottom) },
          uGlow: { value: new THREE.Color(moods[0].glow) },
          uStrength: { value: 0 },
          uGlowY: { value: moods[0].glowY },
          uTime: { value: 0 },
          uAspect: { value: 1 },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = vec4(position.xy, 0.9999, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uTop;
          uniform vec3 uBottom;
          uniform vec3 uGlow;
          uniform float uStrength;
          uniform float uGlowY;
          uniform float uTime;
          uniform float uAspect;
          varying vec2 vUv;

          float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float noise(vec2 p) {
            vec2 i = floor(p); vec2 f = fract(p);
            vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
          }
          float fbm(vec2 p) {
            float v = 0.0; float a = 0.5;
            for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
            return v;
          }

          void main() {
            vec2 uv = vUv;
            vec3 col = mix(uBottom, uTop, smoothstep(0.0, 1.0, uv.y));
            vec2 p = uv - vec2(0.5, uGlowY);
            p.x *= uAspect;
            float glow = exp(-dot(p, p) * 4.5);
            float n = fbm(uv * vec2(2.2 * uAspect, 2.2) + vec2(uTime * 0.015, -uTime * 0.01));
            col += uGlow * glow * uStrength * (0.55 + 0.6 * n);
            col += uGlow * 0.05 * uStrength * smoothstep(0.35, 0.9, n);
            // vignette
            vec2 v = vUv - 0.5;
            col *= 1.0 - dot(v, v) * 0.9;
            // fine film grain to avoid banding
            col += (hash(vUv * 1024.0 + fract(uTime)) - 0.5) * 0.012;
            gl_FragColor = vec4(max(col, 0.0), 1.0);
            #include <colorspace_fragment>
          }
        `,
        depthWrite: false,
        depthTest: false,
        toneMapped: false,
      }),
    [moods],
  );

  useEffect(() => {
    const mood = moods[scene];
    const u = material.uniforms;
    const top = new THREE.Color(mood.top);
    const bottom = new THREE.Color(mood.bottom);
    const glow = new THREE.Color(mood.glow);
    const strength = scene === 3 && wishMade ? 0.4 : mood.strength;
    const d = 2.4;
    const tweens = [
      gsap.to(u.uTop.value, { r: top.r, g: top.g, b: top.b, duration: d, ease: "power2.inOut" }),
      gsap.to(u.uBottom.value, { r: bottom.r, g: bottom.g, b: bottom.b, duration: d, ease: "power2.inOut" }),
      gsap.to(u.uGlow.value, { r: glow.r, g: glow.g, b: glow.b, duration: d, ease: "power2.inOut" }),
      gsap.to(u.uStrength, { value: strength, duration: d, ease: "power2.inOut" }),
      gsap.to(u.uGlowY, { value: mood.glowY, duration: d, ease: "power2.inOut" }),
    ];
    return () => tweens.forEach((t) => t.kill());
  }, [scene, wishMade, moods, material]);

  useFrame((state) => {
    material.uniforms.uTime.value = state.clock.elapsedTime;
    material.uniforms.uAspect.value = size.width / Math.max(1, size.height);
  });

  return (
    <mesh frustumCulled={false} renderOrder={-1000} material={material}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
}
