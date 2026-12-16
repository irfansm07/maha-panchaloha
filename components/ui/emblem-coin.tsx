"use client";

/**
 * EmblemCoin
 *
 * A struck metal coin rendered in real time: a rounded-square (or round) coin with a
 * polished raised rim, your logo standing in relief at the centre, and lettering
 * running around the rim. Everything on the face is generated from props, so the
 * same component becomes your coin by swapping the logo and the words.
 *
 * Dependencies: react, three, and the `cn` helper from "@/lib/utils".
 */

import * as React from "react";
import * as THREE from "three";
import { cn } from "@/lib/utils";

export type CoinMetal = "gold" | "silver" | "rose-gold" | "bronze";

export interface EmblemCoinProps {
  /** Logo image URL (SVG or PNG with transparency works best). Shown in relief at the centre. */
  logoSrc?: string;
  /** Used instead of an image when `logoSrc` is empty, e.g. a monogram. */
  logoText?: string;
  /** Logo size relative to the face, 0.4 to 1.4. */
  logoScale?: number;
  /** Lettering along the top of the rim. */
  topText?: string;
  /** Lettering along the bottom of the rim (reads upright). */
  bottomText?: string;
  /** Lettering along the left side of the rim. */
  leftText?: string;
  /** Lettering along the right side of the rim. */
  rightText?: string;
  /** One small line under the logo. */
  tagline?: string;
  /** Metal finish. */
  metal?: CoinMetal;
  /** Shape: 2 is a circle, 4 a soft square. */
  roundness?: number;
  /** Idle sway and light sweep. */
  animate?: boolean;
  /** Tilt toward the pointer. */
  interactive?: boolean;
  /** Star glints where the light catches the rim and the relief. */
  sparkles?: boolean;
  /** Spin the coin once when it is clicked or tapped. */
  spinOnClick?: boolean;
  /** Font used for the lettering. "Michroma" is loaded from Google Fonts when used. */
  fontFamily?: string;
  /** Accessible description. Defaults to the top lettering. */
  label?: string;
  className?: string;
}

const METALS: Record<CoinMetal, { color: string }> = {
  gold: { color: "#eac58a" },
  silver: { color: "#d9dde3" },
  "rose-gold": { color: "#e8a58c" },
  bronze: { color: "#c98b52" },
};

const SIZE = 2048;
const THICKNESS = 0.2;
const BEVEL = 0.035;
const RELIEF = 0.03;

function superPoint(t: number, n: number) {
  const c = Math.cos(t), s = Math.sin(t);
  const e = 2 / n;
  return [Math.sign(c) * Math.pow(Math.abs(c), e), Math.sign(s) * Math.pow(Math.abs(s), e)] as const;
}

function squircleShape(r: number, n: number) {
  const shape = new THREE.Shape();
  const N = 256;
  for (let i = 0; i < N; i++) {
    const [x, y] = superPoint((i / N) * Math.PI * 2, n);
    if (i === 0) shape.moveTo(x * r, y * r);
    else shape.lineTo(x * r, y * r);
  }
  shape.closePath();
  return shape;
}

type FaceInput = {
  logo: HTMLImageElement | null;
  logoText: string;
  logoScale: number;
  top: string;
  bottom: string;
  left: string;
  right: string;
  tagline: string;
  n: number;
  font: string;
};

function ringPath(r: number, n: number) {
  const half = SIZE / 2;
  const N = 2048;
  const pts: [number, number][] = [];
  for (let i = 0; i <= N; i++) {
    const t = Math.PI / 2 - (i / N) * Math.PI * 2;
    const [x, y] = superPoint(t, n);
    pts.push([half + x * r * half, half - y * r * half]);
  }
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = len[len.length - 1];
  const at = (u: number) => {
    u = ((u % L) + L) % L;
    let lo = 0, hi = len.length - 1;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (len[m] <= u) lo = m;
      else hi = m;
    }
    const f = (u - len[lo]) / (len[hi] - len[lo] || 1);
    const x = pts[lo][0] + (pts[hi][0] - pts[lo][0]) * f;
    const y = pts[lo][1] + (pts[hi][1] - pts[lo][1]) * f;
    const a = Math.atan2(pts[hi][1] - pts[lo][1], pts[hi][0] - pts[lo][0]);
    return { x, y, a };
  };
  return { L, at };
}

function ringText(
  ctx: CanvasRenderingContext2D,
  ring: ReturnType<typeof ringPath>,
  text: string,
  uc: number,
  maxSpan: number,
  size: number,
  font: string,
  upright: boolean,
): [number, number] | null {
  if (!text) return null;
  let s = size;
  let track = s * 0.18;
  const widths = () => {
    ctx.font = `${s}px ${font}`;
    return [...text].map((ch) => ctx.measureText(ch).width + track);
  };
  let w = widths();
  let total = w.reduce((a, b) => a + b, 0) - track;
  if (total > maxSpan) {
    const k = maxSpan / total;
    s *= Math.max(0.55, k);
    track *= k;
    w = widths();
    total = w.reduce((a, b) => a + b, 0) - track;
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  let u = upright ? uc + total / 2 : uc - total / 2;
  [...text].forEach((ch, i) => {
    const cw = w[i] - track;
    const mid = upright ? u - cw / 2 : u + cw / 2;
    const p = ring.at(mid);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.a + (upright ? Math.PI : 0));
    ctx.fillText(ch, 0, 0);
    ctx.restore();
    u += upright ? -w[i] : w[i];
  });
  return [uc - total / 2, uc + total / 2];
}

function newLayer() {
  const c = document.createElement("canvas");
  c.width = c.height = SIZE;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#fff";
  return { c, ctx };
}

function maskOf(ctx: CanvasRenderingContext2D) {
  const d = ctx.getImageData(0, 0, SIZE, SIZE).data;
  const m = new Float32Array(SIZE * SIZE);
  for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] / 255;
  return m;
}

function insideDistance(mask: Float32Array) {
  const w = SIZE, h = SIZE;
  const d = new Float32Array(w * h);
  const INF = 1e6, A = 1, B = Math.SQRT2;
  for (let i = 0; i < d.length; i++) d[i] = mask[i] > 0.5 ? INF : 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!d[i]) continue;
      let v = d[i];
      if (x > 0) v = Math.min(v, d[i - 1] + A);
      if (y > 0) {
        v = Math.min(v, d[i - w] + A);
        if (x > 0) v = Math.min(v, d[i - w - 1] + B);
        if (x < w - 1) v = Math.min(v, d[i - w + 1] + B);
      }
      d[i] = v;
    }
  for (let y = h - 1; y >= 0; y--)
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      if (!d[i]) continue;
      let v = d[i];
      if (x < w - 1) v = Math.min(v, d[i + 1] + A);
      if (y < h - 1) {
        v = Math.min(v, d[i + w] + A);
        if (x < w - 1) v = Math.min(v, d[i + w + 1] + B);
        if (x > 0) v = Math.min(v, d[i + w - 1] + B);
      }
      d[i] = v;
    }
  for (let i = 0; i < d.length; i++) if (d[i] > 0 && d[i] < 1.5) d[i] = Math.max(0.01, d[i] - 1 + mask[i]);
  return d;
}

function chamfer(d: Float32Array, bevel: number, level: number, out: Float32Array) {
  for (let i = 0; i < d.length; i++) {
    if (!d[i]) continue;
    const p = Math.min(1, d[i] / bevel);
    const h = level * (0.75 * p + 0.25 * p * p * (3 - 2 * p));
    if (h > out[i]) out[i] = h;
  }
}

function blurField(src: Float32Array, radius: number) {
  const w = SIZE, h = SIZE;
  const tmp = new Float32Array(src.length);
  const out = new Float32Array(src);
  const r = Math.max(1, Math.round(radius));
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < h; y++) {
      let acc = 0;
      const row = y * w;
      for (let x = -r; x <= r; x++) acc += out[row + Math.min(w - 1, Math.max(0, x))];
      for (let x = 0; x < w; x++) {
        tmp[row + x] = acc / (2 * r + 1);
        acc += out[row + Math.min(w - 1, x + r + 1)] - out[row + Math.max(0, x - r)];
      }
    }
    for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let y = -r; y <= r; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
      for (let y = 0; y < h; y++) {
        out[y * w + x] = acc / (2 * r + 1);
        acc += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
      }
    }
  }
  return out;
}

function buildFace(input: FaceInput) {
  const half = SIZE / 2;
  const H = new Float32Array(SIZE * SIZE);
  const n = input.n;

  const face = newLayer();
  face.ctx.beginPath();
  for (let i = 0; i <= 512; i++) {
    const [x, y] = superPoint((i / 512) * Math.PI * 2, n);
    const px = half + x * 0.996 * half, py = half - y * 0.996 * half;
    if (i) face.ctx.lineTo(px, py);
    else face.ctx.moveTo(px, py);
  }
  face.ctx.fill();
  const faceMask = maskOf(face.ctx);

  const rim = newLayer();
  const loop = (r: number) => {
    rim.ctx.moveTo(half + superPoint(0, n)[0] * r * half, half);
    for (let i = 1; i <= 512; i++) {
      const [x, y] = superPoint((i / 512) * Math.PI * 2, n);
      rim.ctx.lineTo(half + x * r * half, half - y * r * half);
    }
    rim.ctx.closePath();
  };
  rim.ctx.beginPath();
  loop(0.985);
  loop(0.9);
  rim.ctx.fill("evenodd");
  chamfer(insideDistance(maskOf(rim.ctx)), 30, 1, H);

  const txt = newLayer();
  const ring = ringPath(0.79, n);
  const L = ring.L;
  const size = SIZE * 0.05;
  const font = input.font;
  const spans: [number, number][] = [];
  const add = (s: [number, number] | null) => s && spans.push(s);
  add(ringText(txt.ctx, ring, input.top, 0, L * 0.3, size, font, false));
  add(ringText(txt.ctx, ring, input.right, L * 0.25, L * 0.11, size * 0.72, font, false));
  add(ringText(txt.ctx, ring, input.bottom, L * 0.5, L * 0.16, size * 0.8, font, true));
  add(ringText(txt.ctx, ring, input.left, L * 0.75, L * 0.11, size * 0.72, font, false));

  if (spans.length) {
    const norm = spans
      .map(([a, b]) => [((a % L) + L) % L, ((a % L) + L) % L + (b - a)] as [number, number])
      .sort((p, q) => p[0] - q[0]);
    txt.ctx.lineWidth = SIZE * 0.0045;
    txt.ctx.lineCap = "round";
    for (let i = 0; i < norm.length; i++) {
      const end = norm[i][1];
      const next = i + 1 < norm.length ? norm[i + 1][0] : norm[0][0] + L;
      const gap = next - end;
      if (gap < SIZE * 0.08) continue;
      const len = Math.min(gap * 0.34, SIZE * 0.07);
      const mid = end + gap / 2;
      txt.ctx.beginPath();
      for (let k = 0; k <= 12; k++) {
        const p = ring.at(mid - len / 2 + (len * k) / 12);
        if (k) txt.ctx.lineTo(p.x, p.y);
        else txt.ctx.moveTo(p.x, p.y);
      }
      txt.ctx.stroke();
    }
  }

  if (input.tagline) {
    txt.ctx.font = `${SIZE * 0.026}px ${font}`;
    txt.ctx.textAlign = "center";
    txt.ctx.textBaseline = "middle";
    const t = input.tagline;
    const track = SIZE * 0.006;
    const widths = [...t].map((ch) => txt.ctx.measureText(ch).width + track);
    let x = half - (widths.reduce((a, b) => a + b, 0) - track) / 2;
    [...t].forEach((ch, i) => {
      txt.ctx.fillText(ch, x + (widths[i] - track) / 2, half + SIZE * 0.27);
      x += widths[i];
    });
  }
  chamfer(insideDistance(maskOf(txt.ctx)), 5, 0.6, H);

  const logo = newLayer();
  const box = SIZE * 0.44 * input.logoScale;
  const cy = input.tagline ? half - SIZE * 0.035 : half;
  if (input.logo) {
    const img = input.logo;
    const iw = img.naturalWidth || img.width || 512, ih = img.naturalHeight || img.height || 512;
    const k = Math.min(box / iw, box / ih);
    const dw = iw * k, dh = ih * k;
    const tmp = newLayer();
    tmp.ctx.drawImage(img, half - dw / 2, cy - dh / 2, dw, dh);
    const id = tmp.ctx.getImageData(0, 0, SIZE, SIZE);
    const p = id.data;
    let opaque = 0, total = 0;
    for (let i = 3; i < p.length; i += 16) if (p[i] > 0) { total++; if (p[i] === 255) opaque++; }
    const useLuma = total > 0 && opaque / total > 0.97 && total > (dw * dh) / 16 * 0.9;
    // Detect dark-background photos (like gold on crimson/black velvet) so bright gold becomes raised relief
    let edgeLuma = 0;
    const sx = Math.max(0, Math.floor(half - dw / 2) + 4);
    const sy = Math.max(0, Math.floor(cy - dh / 2) + 4);
    const ei = (sy * SIZE + sx) * 4;
    edgeLuma = 0.299 * p[ei] + 0.587 * p[ei + 1] + 0.114 * p[ei + 2];
    const darkBg = useLuma && edgeLuma < 110;
    for (let i = 0; i < p.length; i += 4) {
      const luma = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
      const a = useLuma
        ? (darkBg ? Math.max(0, (luma - 55) * 1.28) : (255 - luma)) * (p[i + 3] / 255)
        : p[i + 3];
      p[i] = p[i + 1] = p[i + 2] = 255;
      p[i + 3] = Math.min(255, a);
    }
    logo.ctx.putImageData(id, 0, 0);
  } else if (input.logoText) {
    let s = box * 0.62;
    logo.ctx.font = `${s}px ${font}`;
    const w = logo.ctx.measureText(input.logoText).width;
    if (w > box) s *= box / w;
    logo.ctx.font = `${s}px ${font}`;
    logo.ctx.textAlign = "center";
    logo.ctx.textBaseline = "middle";
    logo.ctx.lineWidth = s * 0.045;
    logo.ctx.lineJoin = "round";
    logo.ctx.strokeText(input.logoText, half, cy);
    logo.ctx.fillText(input.logoText, half, cy);
  }
  chamfer(insideDistance(maskOf(logo.ctx)), input.logo ? 9 : 14, 1, H);

  const Hs = blurField(H, 1);
  const Hb = blurField(H, 10);

  const normal = new Uint8ClampedArray(SIZE * SIZE * 4);
  const rough = new Uint8ClampedArray(SIZE * SIZE * 4);
  const color = new Uint8ClampedArray(SIZE * SIZE * 4);
  const height = new Uint8ClampedArray(SIZE * SIZE * 4);
  const k = (RELIEF / (2 / SIZE)) * 0.55;
  const cand: number[] = [];
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      const i = y * SIZE + x, j = i * 4;
      const hx = Hs[y * SIZE + Math.min(SIZE - 1, x + 1)] - Hs[y * SIZE + Math.max(0, x - 1)];
      const hy = Hs[Math.min(SIZE - 1, y + 1) * SIZE + x] - Hs[Math.max(0, y - 1) * SIZE + x];
      let nx = -hx * k, ny = hy * k, nz = 1;
      const l = Math.hypot(nx, ny, nz);
      nx /= l; ny /= l; nz /= l;
      normal[j] = (nx * 0.5 + 0.5) * 255;
      normal[j + 1] = (ny * 0.5 + 0.5) * 255;
      normal[j + 2] = (nz * 0.5 + 0.5) * 255;
      normal[j + 3] = 255;
      if ((x & 3) === 0 && (y & 3) === 0 && Hs[i] > 0.2 && nz < 0.8 && nz > 0.25) cand.push(x / SIZE, 1 - y / SIZE, Hs[i], nx, ny, nz);

      const h = Hs[i];
      const relief = Math.min(1, h * 12);
      const grain = rnd();
      const r = (0.27 + grain * 0.07) * (1 - relief) + 0.12 * relief;
      rough[j] = 0;
      rough[j + 1] = r * 255;
      rough[j + 2] = 0;
      rough[j + 3] = 255;

      const cavity = Math.max(0, Math.min(1, (Hb[i] - h) * 2.4));
      const c = (1 - 0.35 * cavity) * (0.94 + 0.06 * relief);
      color[j] = color[j + 1] = color[j + 2] = c * 255;
      color[j + 3] = faceMask[i] * 255;

      height[j] = height[j + 1] = height[j + 2] = Math.min(255, h * 255);
      height[j + 3] = 255;
    }
  const tex = (data: Uint8ClampedArray, srgb = false) => {
    const t = new THREE.DataTexture(data, SIZE, SIZE, THREE.RGBAFormat);
    t.flipY = true;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  };
  const picked: number[] = [];
  const count = cand.length / 6;
  const want = Math.min(count, 700);
  for (let p = 0; p < want; p++) {
    const q = Math.floor((p / want) * count) * 6;
    picked.push(...cand.slice(q, q + 6));
  }
  return {
    normal: tex(normal),
    rough: tex(rough),
    color: tex(color, true),
    height: tex(height),
    glints: new Float32Array(picked),
  };
}

function studioEnvironment(renderer: THREE.WebGLRenderer) {
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x000000);
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(20, 32, 16),
    new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true }),
  );
  {
    const pos = dome.geometry.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) / 20;
      const v = 0.05 + 0.32 * Math.pow(Math.max(0, y), 1.5);
      cols[i * 3] = v * 1.0;
      cols[i * 3 + 1] = v * 0.9;
      cols[i * 3 + 2] = v * 0.78;
    }
    dome.geometry.setAttribute("color", new THREE.BufferAttribute(cols, 3));
  }
  env.add(dome);
  const box = (w: number, h: number, pos: [number, number, number], intensity: number, tint = 0xffffff) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(tint).multiplyScalar(intensity), side: THREE.DoubleSide }),
    );
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    env.add(m);
  };
  box(8, 6, [5, 5, 6], 4.5, 0xfff1dc);
  box(2, 10, [-7, 1, 3], 3, 0xffe6c4);
  box(4, 4, [0, 0, 9], 0.55, 0xfff4e4);
  box(9, 1, [0, 8, -2], 2.2);
  box(3, 3, [-3, -5, 6], 0.9, 0xffd8a8);
  box(0.5, 0.5, [3, 1.5, 8], 14);
  box(0.4, 0.4, [-4, 4, 7], 10);
  box(0.4, 0.4, [6, -2, 5], 9);
  box(1.4, 6, [-3, 2, -8], 2.4, 0xffe2b8);
  box(10, 10, [0, 0, -10], 0.05, 0x2a2440);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(env, 0.035);
  pmrem.dispose();
  env.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    }
  });
  return rt;
}

function glintTexture() {
  const S = 512, c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  const m = S / 2;
  g.globalCompositeOperation = "lighter";
  const halo = g.createRadialGradient(m, m, 0, m, m, m * 0.42);
  halo.addColorStop(0, "rgba(255,244,214,.9)");
  halo.addColorStop(0.12, "rgba(255,214,140,.35)");
  halo.addColorStop(0.45, "rgba(255,180,90,.06)");
  halo.addColorStop(1, "rgba(255,180,90,0)");
  g.fillStyle = halo;
  g.fillRect(0, 0, S, S);
  const ray = (len: number, wid: number, rot: number, a: number) => {
    g.save();
    g.translate(m, m);
    g.rotate(rot);
    const lg = g.createLinearGradient(-len, 0, len, 0);
    lg.addColorStop(0, "rgba(255,220,160,0)");
    lg.addColorStop(0.42, `rgba(255,236,200,${a * 0.35})`);
    lg.addColorStop(0.5, `rgba(255,252,240,${a})`);
    lg.addColorStop(0.58, `rgba(255,236,200,${a * 0.35})`);
    lg.addColorStop(1, "rgba(255,220,160,0)");
    g.fillStyle = lg;
    g.beginPath();
    g.ellipse(0, 0, len, wid, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  };
  ray(m, 2.2, 0, 1);
  ray(m * 0.92, 2, Math.PI / 2, 1);
  ray(m * 0.38, 1.4, Math.PI / 4, 0.55);
  ray(m * 0.38, 1.4, -Math.PI / 4, 0.55);
  ray(m * 0.75, 9, 0, 0.12);
  const core = g.createRadialGradient(m, m, 0, m, m, 10);
  core.addColorStop(0, "rgba(255,255,255,1)");
  core.addColorStop(1, "rgba(255,240,210,0)");
  g.fillStyle = core;
  g.fillRect(m - 12, m - 12, 24, 24);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const HOT_SPOTS = [
  new THREE.Vector3(3, 1.5, 8).normalize(),
  new THREE.Vector3(-4, 4, 7).normalize(),
  new THREE.Vector3(6, -2, 5).normalize(),
];

const GOOGLE_FONTS: Record<string, string> = {
  Michroma: "https://fonts.googleapis.com/css2?family=Michroma&display=swap",
};

async function ensureFont(family: string) {
  const name = family.split(",")[0].replace(/["']/g, "").trim();
  const href = GOOGLE_FONTS[name];
  if (href && !document.querySelector(`link[href="${href}"]`)) {
    const l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = href;
    document.head.appendChild(l);
  }
  try {
    await Promise.race([document.fonts.load(`64px "${name}"`), new Promise((r) => setTimeout(r, 2500))]);
  } catch {
    /* ignore */
  }
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement | null>((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function usePrefersReducedMotion() {
  const [reduce, setReduce] = React.useState(false);
  React.useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setReduce(m.matches);
    on();
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return reduce;
}

type Stage = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  coin: THREE.Group;
  body: THREE.Mesh;
  face: THREE.Mesh;
  bodyMat: THREE.MeshPhysicalMaterial;
  faceMat: THREE.MeshPhysicalMaterial;
  back: THREE.Mesh;
  glints: THREE.Sprite[];
  rimPts: Float32Array;
  facePts: Float32Array;
  spin: { start: number; from: number; dur: number } | null;
  render: () => void;
  schedule?: () => void;
};

export function EmblemCoin({
  logoSrc = "/assets/brand-logo.jpg",
  logoText = "MP",
  logoScale = 1.18,
  topText = "MAHA PANCHALOHA",
  bottomText = "FIVE METALS",
  leftText = "PURE GLOW",
  rightText = "HANDCRAFTED",
  tagline = "ROYAL JEWELLERY",
  metal = "gold",
  roundness = 3.2,
  animate = true,
  interactive = true,
  sparkles = true,
  spinOnClick = true,
  fontFamily = "Michroma, ui-sans-serif, system-ui, sans-serif",
  label,
  className,
}: EmblemCoinProps) {
  const host = React.useRef<HTMLDivElement>(null);
  const stage = React.useRef<Stage | null>(null);
  const pointer = React.useRef({ x: 0, y: 0, active: false });
  const reduce = usePrefersReducedMotion();
  const [failed, setFailed] = React.useState(false);
  const [ready, setReady] = React.useState(false);
  const firstFace = React.useRef(false);
  const n = Math.min(8, Math.max(2, roundness));
  const opts = React.useRef({ animate, interactive, sparkles, reduce });
  opts.current = { animate, interactive, sparkles, reduce };

  React.useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
    renderer.domElement.setAttribute("aria-hidden", "true");
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const envRT = studioEnvironment(renderer);
    scene.environment = envRT.texture;
    const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 50);
    camera.position.set(0, 0, 7.4);

    const key = new THREE.DirectionalLight(0xfff0d8, 1.6);
    key.position.set(4, 5, 6);
    scene.add(key);

    const coin = new THREE.Group();
    coin.visible = false;
    scene.add(coin);
    const bodyMat = new THREE.MeshPhysicalMaterial({ metalness: 1, roughness: 0.17, envMapIntensity: 1.25 });
    const faceMat = new THREE.MeshPhysicalMaterial({ metalness: 1, roughness: 1, envMapIntensity: 1.25, alphaTest: 0.5, transparent: false });
    const body = new THREE.Mesh(new THREE.BufferGeometry(), bodyMat);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 512, 512), faceMat);
    const back = new THREE.Mesh(face.geometry, faceMat);
    back.rotation.y = Math.PI;
    coin.add(body, face, back);

    const gtex = glintTexture();
    const glints = Array.from({ length: 6 }, (_, i) => {
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: gtex, blending: THREE.AdditiveBlending, depthTest: false, transparent: true, opacity: 0, rotation: ((i % 3) - 1) * 0.12 }),
      );
      s.renderOrder = 10;
      scene.add(s);
      return s;
    });

    const render = () => renderer.render(scene, camera);
    stage.current = {
      renderer, scene, camera, coin, body, face, back, bodyMat, faceMat, glints, render,
      rimPts: new Float32Array(), facePts: new Float32Array(), spin: null,
    };
    const st = stage.current;

    const resize = () => {
      const w = el.clientWidth || 1, h = el.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = w >= h ? 26 : 2 * Math.atan(Math.tan((26 * Math.PI) / 360) / (w / h)) * (180 / Math.PI);
      camera.updateProjectionMatrix();
      render();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();

    let raf = 0;
    let visible = true;
    const t0 = performance.now();
    const tilt = { x: 0, y: 0 };
    const P = new THREE.Vector3(), N = new THREE.Vector3(), V = new THREE.Vector3(), Rf = new THREE.Vector3(), Lw = new THREE.Vector3();
    const envRot = new THREE.Matrix4();
    let glow = new Float32Array(0);
    const tick = (now: number) => {
      const o = opts.current;
      const t = (now - t0) / 1000;
      const moving = o.animate && !o.reduce;
      const sway = moving ? t : 0;
      const tx = o.interactive && pointer.current.active && !o.reduce ? -pointer.current.y * 0.22 : 0;
      const ty = o.interactive && pointer.current.active && !o.reduce ? -pointer.current.x * 0.3 : 0;
      tilt.x += (tx - tilt.x) * 0.06;
      tilt.y += (ty - tilt.y) * 0.06;
      let spinning = false, spinY = 0;
      if (st.spin) {
        const p = Math.min(1, (now - st.spin.start) / st.spin.dur);
        spinY = st.spin.from * Math.pow(1 - p, 3);
        spinning = p < 1;
        if (!spinning) st.spin = null;
      }
      coin.rotation.set(
        -0.42 + 0.07 * Math.sin(sway * 0.33 + 1.2) - tilt.x,
        0.62 + 0.16 * Math.sin(sway * 0.27) + tilt.y + spinY,
        0.42 + 0.03 * Math.sin(sway * 0.21),
      );
      coin.position.y = moving ? 0.04 * Math.sin(sway * 0.5) : 0;
      const envY = 0.35 * Math.sin(sway * 0.19);
      scene.environmentRotation.set(0, envY, 0);
      coin.updateMatrixWorld();

      const pts = [st.rimPts, st.facePts];
      const total = st.rimPts.length / 6 + st.facePts.length / 6;
      if (glow.length !== total) glow = new Float32Array(total);
      envRot.makeRotationY(envY);
      const best: [number, number][] = [];
      let idx = 0;
      for (let set = 0; set < 2; set++) {
        const arr = pts[set];
        for (let i = 0; i < arr.length; i += 6, idx++) {
          let target = 0;
          if (o.sparkles) {
            P.set(arr[i], arr[i + 1], arr[i + 2]).applyMatrix4(coin.matrixWorld);
            N.set(arr[i + 3], arr[i + 4], arr[i + 5]).applyQuaternion(coin.quaternion);
            V.copy(camera.position).sub(P).normalize();
            const nv = N.dot(V);
            if (nv > 0.05) {
              Rf.copy(N).multiplyScalar(2 * nv).sub(V);
              for (const h of HOT_SPOTS) {
                Lw.copy(h).applyMatrix4(envRot);
                const a = Rf.dot(Lw);
                if (a > 0.978) target = Math.max(target, Math.pow((a - 0.978) / 0.022, 2));
              }
            }
          }
          glow[idx] += (target - glow[idx]) * (moving || spinning ? 0.35 : 1);
          if (glow[idx] > 0.04) best.push([glow[idx], idx]);
        }
      }
      best.sort((p, q) => q[0] - p[0]);
      const chosen: number[] = [];
      const rimCount = st.rimPts.length / 6;
      const posOf = (k: number) => {
        const arr = k < rimCount ? st.rimPts : st.facePts;
        const i = (k < rimCount ? k : k - rimCount) * 6;
        return P.set(arr[i], arr[i + 1], arr[i + 2]).applyMatrix4(coin.matrixWorld).clone();
      };
      const placed: THREE.Vector3[] = [];
      for (const [, k] of best) {
        if (chosen.length >= glints.length) break;
        const p = posOf(k);
        if (placed.some((q) => q.distanceTo(p) < 0.32)) continue;
        chosen.push(k);
        placed.push(p);
      }
      glints.forEach((g, gi) => {
        const k = chosen[gi];
        if (k === undefined) {
          g.material.opacity = 0;
          return;
        }
        const s = glow[k];
        const shimmer = moving ? 0.86 + 0.14 * Math.sin(t * 23 + gi * 1.7) : 1;
        const big = k < rimCount ? 1.9 : 0.8;
        g.position.copy(placed[gi]);
        g.material.opacity = Math.min(1, s * 1.1) * shimmer;
        const sc = big * (0.35 + 0.65 * s) * shimmer;
        g.scale.set(sc, sc, 1);
      });

      render();
      if (moving || spinning || Math.abs(tx - tilt.x) + Math.abs(ty - tilt.y) > 0.0005) schedule();
    };
    const schedule = () => {
      if (!raf && visible && !document.hidden) raf = requestAnimationFrame((n) => { raf = 0; tick(n); });
    };
    st.schedule = schedule;

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      schedule();
    });
    io.observe(el);
    const onVis = () => schedule();
    document.addEventListener("visibilitychange", onVis);
    schedule();

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.Sprite) {
          if (o instanceof THREE.Mesh) o.geometry.dispose();
          const m = o.material as THREE.MeshPhysicalMaterial;
          for (const k of ["map", "normalMap", "roughnessMap", "displacementMap", "alphaMap"] as const) m[k]?.dispose?.();
          m.dispose();
        }
      });
      gtex.dispose();
      envRT.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      stage.current = null;
    };
  }, []);

  React.useEffect(() => {
    const s = stage.current;
    if (!s) return;
    const r = 1 - BEVEL;
    const depth = THICKNESS - 2 * BEVEL;
    const geo = new THREE.ExtrudeGeometry(squircleShape(r, n), {
      depth,
      bevelEnabled: true,
      bevelThickness: BEVEL,
      bevelSize: BEVEL,
      bevelSegments: 10,
      curveSegments: 64,
    });
    geo.translate(0, 0, -depth / 2);
    geo.computeVertexNormals();
    s.body.geometry.dispose();
    s.body.geometry = geo;
    s.face.position.z = depth / 2 + BEVEL + 0.0008;
    s.face.scale.setScalar(r);
    s.back.position.z = -(depth / 2 + BEVEL + 0.0008);
    s.back.scale.setScalar(r);
    const rim: number[] = [];
    const steps = 160;
    for (let i = 0; i < steps; i++) {
      const tt = (i / steps) * Math.PI * 2;
      const [x, y] = superPoint(tt, n);
      let gx = Math.sign(x) * Math.pow(Math.abs(x), n - 1), gy = Math.sign(y) * Math.pow(Math.abs(y), n - 1);
      const gl = Math.hypot(gx, gy) || 1;
      gx /= gl; gy /= gl;
      for (const [k, side] of [[0.35, 0.35], [0.7, 0.75], [1, 1.0]] as const) {
        const nz = Math.sqrt(Math.max(0, 1 - k * k));
        const rr = r + BEVEL * side;
        const pz = depth / 2 + BEVEL * nz;
        rim.push(x * rr, y * rr, pz, gx * k, gy * k, nz);
        if (k === 1) continue;
        rim.push(x * rr, y * rr, -pz, gx * k, gy * k, -nz);
      }
    }
    s.rimPts = new Float32Array(rim);
    s.render();
  }, [n]);

  React.useEffect(() => {
    const s = stage.current;
    if (!s) return;
    const m = METALS[metal] ?? METALS.gold;
    s.bodyMat.color.set(m.color);
    s.faceMat.color.set(m.color);
    s.render();
  }, [metal]);

  React.useEffect(() => {
    const s = stage.current;
    if (!s) return;
    let cancelled = false;
    const id = setTimeout(async () => {
      await ensureFont(fontFamily);
      const img = logoSrc ? await loadImage(logoSrc) : null;
      if (cancelled) return;
      let maps: ReturnType<typeof buildFace>;
      try {
        maps = buildFace({
          logo: img,
          logoText: img ? "" : logoText,
          logoScale: Math.min(1.4, Math.max(0.4, logoScale)),
          top: topText,
          bottom: bottomText,
          left: leftText,
          right: rightText,
          tagline,
          n,
          font: fontFamily,
        });
      } catch {
        maps = buildFace({ logo: null, logoText, logoScale, top: topText, bottom: bottomText, left: leftText, right: rightText, tagline, n, font: fontFamily });
      }
      if (cancelled || !stage.current) {
        [maps.normal, maps.rough, maps.color, maps.height].forEach((t) => t.dispose());
        return;
      }
      const m = stage.current.faceMat;
      const old = [m.map, m.normalMap, m.roughnessMap, m.displacementMap];
      m.map = maps.color;
      m.normalMap = maps.normal;
      m.roughnessMap = maps.rough;
      m.displacementMap = maps.height;
      m.displacementScale = RELIEF;
      m.normalScale.set(1, 1);
      m.needsUpdate = true;
      old.forEach((t) => t?.dispose());
      {
        const r = 1 - BEVEL, z = THICKNESS / 2 + 0.0008;
        const g = maps.glints, out = new Float32Array(g.length);
        for (let i = 0; i < g.length; i += 6) {
          out[i] = (g[i] * 2 - 1) * r;
          out[i + 1] = (g[i + 1] * 2 - 1) * r;
          out[i + 2] = z + g[i + 2] * RELIEF;
          out[i + 3] = g[i + 3];
          out[i + 4] = g[i + 4];
          out[i + 5] = g[i + 5];
        }
        stage.current.facePts = out;
      }
      stage.current.coin.visible = true;
      if (!firstFace.current) {
        firstFace.current = true;
        if (!opts.current.reduce && opts.current.animate) stage.current.spin = { start: performance.now(), from: -Math.PI * 1.6, dur: 2200 };
      }
      stage.current.render();
      stage.current.schedule?.();
      setReady(true);
    }, stage.current?.faceMat.map ? 220 : 0);
    return () => {
      cancelled = true;
      clearTimeout(id);
    };
  }, [logoSrc, logoText, logoScale, topText, bottomText, leftText, rightText, tagline, n, fontFamily]);

  React.useEffect(() => {
    stage.current?.schedule?.();
  }, [animate, interactive, sparkles, reduce]);

  const onMove = (e: React.PointerEvent) => {
    if (!interactive) return;
    const r = e.currentTarget.getBoundingClientRect();
    pointer.current = { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: ((e.clientY - r.top) / r.height) * 2 - 1, active: true };
    stage.current?.schedule?.();
  };
  const onLeave = () => {
    pointer.current.active = false;
    stage.current?.schedule?.();
  };
  const onClick = () => {
    const s = stage.current;
    if (!s || !spinOnClick || reduce || s.spin) return;
    s.spin = { start: performance.now(), from: -Math.PI * 2, dur: 1500 };
    s.schedule?.();
  };

  return (
    <div
      ref={host}
      role="img"
      aria-label={label ?? `${metal.replace("-", " ")} coin: ${[topText, tagline].filter(Boolean).join(", ") || logoText || "emblem"}`}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      onClick={onClick}
      className={cn("relative aspect-square w-full touch-pan-y select-none overflow-hidden", spinOnClick && "cursor-pointer", className)}
    >
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-[12%] rounded-full bg-[radial-gradient(closest-side,rgba(255,196,110,.16),transparent)] blur-2xl transition-opacity duration-700 [html:not(.dark)_&]:opacity-40",
          ready ? "opacity-100" : "opacity-0",
        )}
      />
      {failed && (
        <div className="absolute inset-[18%] grid place-items-center rounded-[38%] bg-[linear-gradient(135deg,#f7dc9b,#b98a3c_55%,#f3d28a)] text-center text-[clamp(1rem,4vw,2rem)] font-semibold tracking-wider text-[#6b4a17] shadow-[inset_0_0_0_6px_rgba(255,240,200,.6)]">
          {logoText || topText}
        </div>
      )}
    </div>
  );
}

export default EmblemCoin;
