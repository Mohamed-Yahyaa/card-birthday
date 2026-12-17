import * as THREE from "three";

/** Soft round additive points with per-point color, size and alpha. */
export function createGlowPointsMaterial(size = 1) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 1 },
      uSize: { value: size },
      uPixelRatio: { value: 1 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aScale;
      attribute float aAlpha;
      uniform float uTime;
      uniform float uSize;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float twinkle = 0.75 + 0.25 * sin(uTime * 2.0 + position.x * 12.0 + position.y * 7.0);
        gl_PointSize = min(uSize * aScale * uPixelRatio * (60.0 / max(-mv.z, 0.5)) * twinkle, 48.0 * uPixelRatio);
        vColor = aColor;
        vAlpha = aAlpha;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float core = smoothstep(0.5, 0.0, d);
        float a = pow(core, 1.8) * vAlpha * uOpacity;
        if (a < 0.003) discard;
        gl_FragColor = vec4(vColor * (0.6 + core * 1.4), a);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
}

/**
 * Smooth "pillow" heart, ~2.2 units wide: the parametric heart curve swept into a
 * closed, puffy surface. Fully indexed, so it shades without seams or creases.
 */
export function createHeartGeometry(detail: "high" | "low" = "high") {
  const U = detail === "high" ? 160 : 48; // around the outline
  const V = detail === "high" ? 64 : 20; // back to front
  const outline = (t: number) =>
    new THREE.Vector2(16 * Math.pow(Math.sin(t), 3), 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
  const center = new THREE.Vector2(0, -1.5);
  const thickness = 6.2;
  const scale = 0.07;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let j = 0; j <= V; j++) {
    const v = -Math.PI / 2 + (j / V) * Math.PI;
    const spread = Math.pow(Math.cos(v), 0.55);
    const z = Math.sin(v) * thickness;
    for (let i = 0; i < U; i++) {
      const o = outline((i / U) * Math.PI * 2);
      const x = center.x + (o.x - center.x) * spread;
      const y = center.y + (o.y - center.y) * spread;
      positions.push(x * scale, (y + 1.5) * scale, z * scale * (0.65 + 0.35 * spread));
    }
  }
  for (let j = 0; j < V; j++) {
    for (let i = 0; i < U; i++) {
      const a = j * U + i;
      const b = j * U + ((i + 1) % U);
      const c = (j + 1) * U + i;
      const d = (j + 1) * U + ((i + 1) % U);
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.center();
  return geo;
}

/** Procedural paper texture (grain + fibres) used for the envelope and letter. */
export function createPaperTexture(base = "#f6ead8", lines = false) {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  const img = ctx.getImageData(0, 0, size, size);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 14;
    img.data[i] += n;
    img.data[i + 1] += n;
    img.data[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
  ctx.globalAlpha = 0.05;
  for (let i = 0; i < 260; i++) {
    ctx.strokeStyle = Math.random() > 0.5 ? "#a08060" : "#ffffff";
    ctx.lineWidth = Math.random() * 1.2;
    ctx.beginPath();
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.random() * 30, y + Math.random() * 10, x + Math.random() * 60 - 30, y + Math.random() * 20);
    ctx.stroke();
  }
  if (lines) {
    // Suggest handwriting: soft looping ink strokes on ruled lines.
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = "#7a3b52";
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    for (let row = 0; row < 7; row++) {
      const y = 90 + row * 52;
      const end = row === 0 ? 260 : row === 6 ? 300 : 440;
      ctx.beginPath();
      ctx.moveTo(56, y);
      for (let x = 56; x < end; x += 6) {
        ctx.lineTo(x, y + Math.sin(x * 0.21 + row) * 6 + Math.sin(x * 0.07) * 3);
      }
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export const easeOutBack = (x: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

export const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

/** Soft radial glow texture for halos and contact shadows. */
let radialTexture: THREE.Texture | null = null;
export function getRadialTexture() {
  if (radialTexture) return radialTexture;
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.25, "rgba(255,255,255,0.55)");
  g.addColorStop(0.6, "rgba(255,255,255,0.12)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  radialTexture = new THREE.CanvasTexture(canvas);
  return radialTexture;
}

/** Five-pointed star outline, extruded with a soft bevel. */
export function createStarGeometry() {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 1 : 0.45;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.25, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 3 });
  geo.center();
  return geo;
}
