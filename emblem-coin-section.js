/* ==========================================================================
   MAHA PANCHALOHA — Live Three.js EmblemCoin Finale (Brand & Products Only)
   Struck Proof-Coin Relief · PMREM Softbox Reflections · Star Glints
   ========================================================================== */

(async function () {
  'use strict';

  const host = document.getElementById('emblemCoinHost');
  const subjectGroup = document.getElementById('coinSubjectPills');
  const metalGroup = document.getElementById('coinMetalPills');
  const fallbackEl = document.getElementById('emblemCoinFallback');
  if (!host) return;

  let THREE;
  try {
    THREE = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js');
  } catch {
    try {
      THREE = await import('https://esm.sh/three@0.170.0');
    } catch {
      if (fallbackEl) fallbackEl.style.display = 'grid';
      return;
    }
  }

  const METALS = {
    gold: '#eac58a',
    silver: '#d9dde3',
    'rose-gold': '#e8a58c',
    bronze: '#c98b52',
  };

  // Dynamically load Maha Panchaloha brand crest & visible products from MahaStore
  function buildSubjects() {
    const store = window.MahaStore ? window.MahaStore.load() : null;
    const brandSrc = store?.sitePhotos?.brandLogo || 'assets/brand-logo.jpg';
    const subjects = {
      crest: {
        label: 'Brand Crest',
        logoSrc: brandSrc,
        topText: 'MAHA PANCHALOHA',
        bottomText: 'FIVE METALS',
        leftText: 'PURE GLOW',
        rightText: 'HANDCRAFTED',
        tagline: 'ROYAL SEAL',
      },
    };
    const products = (store?.products || []).filter((p) => p.visible !== false).slice(0, 6);
    products.forEach((p) => {
      subjects[p.id] = {
        label: p.title.split(' ').slice(0, 2).join(' '),
        logoSrc: p.image,
        topText: p.title.toUpperCase().slice(0, 18),
        bottomText: (p.tag || 'HERITAGE').toUpperCase().slice(0, 12),
        leftText: '5 METALS',
        rightText: 'SOLID GOLD',
        tagline: 'MAHA PANCHALOHA',
      };
    });
    return subjects;
  }

  let SUBJECTS = buildSubjects();
  let activeSubjectKey = 'crest';

  function renderSubjectPills() {
    if (!subjectGroup) return;
    subjectGroup.innerHTML = Object.entries(SUBJECTS).map(([key, cfg]) => `
      <button type="button" class="filter-pill ${key === activeSubjectKey ? 'active' : ''}" data-coin-subject="${key}">${cfg.label}</button>
    `).join('');

    subjectGroup.querySelectorAll('[data-coin-subject]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeSubjectKey = btn.dataset.coinSubject;
        subjectGroup.querySelectorAll('[data-coin-subject]').forEach((b) => b.classList.toggle('active', b === btn));
        strikeCoin(activeSubjectKey);
        spin = { start: performance.now(), from: -Math.PI * 2, dur: 1500 };
      });
    });
  }

  // Adaptive resolution keeps smartphones silky-smooth while looking sharp on desktop
  const SIZE = window.innerWidth < 640 ? 1024 : 1536;
  const THICKNESS = 0.2;
  const BEVEL = 0.035;
  const RELIEF = 0.03;
  const ROUNDNESS = 3.2;
  const FONT = 'Cinzel, Cormorant Garamond, Georgia, serif';

  function superPoint(t, n) {
    const c = Math.cos(t), s = Math.sin(t);
    const e = 2 / n;
    return [Math.sign(c) * Math.pow(Math.abs(c), e), Math.sign(s) * Math.pow(Math.abs(s), e)];
  }

  function squircleShape(r, n) {
    const shape = new THREE.Shape();
    const N = 220;
    for (let i = 0; i < N; i++) {
      const [x, y] = superPoint((i / N) * Math.PI * 2, n);
      if (i === 0) shape.moveTo(x * r, y * r);
      else shape.lineTo(x * r, y * r);
    }
    shape.closePath();
    return shape;
  }

  function ringPath(r, n) {
    const half = SIZE / 2;
    const N = 1024;
    const pts = [];
    for (let i = 0; i <= N; i++) {
      const t = Math.PI / 2 - (i / N) * Math.PI * 2;
      const [x, y] = superPoint(t, n);
      pts.push([half + x * r * half, half - y * r * half]);
    }
    const len = [0];
    for (let i = 1; i < pts.length; i++) {
      len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    }
    const L = len[len.length - 1];
    const at = (u) => {
      u = ((u % L) + L) % L;
      let lo = 0, hi = len.length - 1;
      while (hi - lo > 1) {
        const m = (lo + hi) >> 1;
        if (len[m] <= u) lo = m;
        else hi = m;
      }
      const f = (u - len[lo]) / (len[hi] - len[lo] || 1);
      return {
        x: pts[lo][0] + (pts[hi][0] - pts[lo][0]) * f,
        y: pts[lo][1] + (pts[hi][1] - pts[lo][1]) * f,
        a: Math.atan2(pts[hi][1] - pts[lo][1], pts[hi][0] - pts[lo][0]),
      };
    };
    return { L, at };
  }

  function ringText(ctx, ring, text, uc, maxSpan, size, upright) {
    if (!text) return null;
    let s = size;
    let track = s * 0.16;
    const widths = () => {
      ctx.font = `600 ${s}px ${FONT}`;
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
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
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
    const c = document.createElement('canvas');
    c.width = c.height = SIZE;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#fff';
    return { c, ctx };
  }

  function maskOf(ctx) {
    const d = ctx.getImageData(0, 0, SIZE, SIZE).data;
    const m = new Float32Array(SIZE * SIZE);
    for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] / 255;
    return m;
  }

  function insideDistance(mask) {
    const w = SIZE, h = SIZE;
    const d = new Float32Array(w * h);
    const INF = 1e6, A = 1, B = Math.SQRT2;
    for (let i = 0; i < d.length; i++) d[i] = mask[i] > 0.5 ? INF : 0;
    for (let y = 0; y < h; y++) {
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
    }
    for (let y = h - 1; y >= 0; y--) {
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
    }
    for (let i = 0; i < d.length; i++) {
      if (d[i] > 0 && d[i] < 1.5) d[i] = Math.max(0.01, d[i] - 1 + mask[i]);
    }
    return d;
  }

  function chamfer(d, bevel, level, out) {
    for (let i = 0; i < d.length; i++) {
      if (!d[i]) continue;
      const p = Math.min(1, d[i] / bevel);
      const h = level * (0.75 * p + 0.25 * p * p * (3 - 2 * p));
      if (h > out[i]) out[i] = h;
    }
  }

  function blurField(src, radius) {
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

  function buildFace(input) {
    const half = SIZE / 2;
    const scaleRatio = SIZE / 2048;
    const H = new Float32Array(SIZE * SIZE);
    const n = ROUNDNESS;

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
    const loop = (r) => {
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
    rim.ctx.fill('evenodd');
    chamfer(insideDistance(maskOf(rim.ctx)), 30 * scaleRatio, 1, H);

    const txt = newLayer();
    const ring = ringPath(0.79, n);
    const L = ring.L;
    const size = SIZE * 0.048;
    const spans = [];
    const add = (s) => s && spans.push(s);
    add(ringText(txt.ctx, ring, input.topText, 0, L * 0.31, size, false));
    add(ringText(txt.ctx, ring, input.rightText, L * 0.25, L * 0.13, size * 0.72, false));
    add(ringText(txt.ctx, ring, input.bottomText, L * 0.5, L * 0.2, size * 0.8, true));
    add(ringText(txt.ctx, ring, input.leftText, L * 0.75, L * 0.13, size * 0.72, false));

    if (spans.length) {
      const norm = spans
        .map(([a, b]) => [((a % L) + L) % L, ((a % L) + L) % L + (b - a)])
        .sort((p, q) => p[0] - q[0]);
      txt.ctx.lineWidth = SIZE * 0.0045;
      txt.ctx.lineCap = 'round';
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
      txt.ctx.font = `600 ${SIZE * 0.026}px ${FONT}`;
      txt.ctx.textAlign = 'center';
      txt.ctx.textBaseline = 'middle';
      const t = input.tagline;
      const track = SIZE * 0.005;
      const widths = [...t].map((ch) => txt.ctx.measureText(ch).width + track);
      let x = half - (widths.reduce((a, b) => a + b, 0) - track) / 2;
      [...t].forEach((ch, i) => {
        txt.ctx.fillText(ch, x + (widths[i] - track) / 2, half + SIZE * 0.27);
        x += widths[i];
      });
    }
    chamfer(insideDistance(maskOf(txt.ctx)), 5 * scaleRatio, 0.6, H);

    // Center brand/product photo converted into bright-gold relief
    const logo = newLayer();
    const box = SIZE * 0.48;
    const cy = input.tagline ? half - SIZE * 0.032 : half;
    if (input.logo) {
      const img = input.logo;
      const iw = img.naturalWidth || img.width || 512;
      const ih = img.naturalHeight || img.height || 512;
      const k = Math.min(box / iw, box / ih);
      const dw = iw * k, dh = ih * k;
      const tmp = newLayer();
      tmp.ctx.save();
      // Circular bevel mask so product photos sit neatly inside the central medallion
      tmp.ctx.beginPath();
      tmp.ctx.arc(half, cy, box * 0.48, 0, Math.PI * 2);
      tmp.ctx.clip();
      tmp.ctx.drawImage(img, half - dw / 2, cy - dh / 2, dw, dh);
      tmp.ctx.restore();

      const id = tmp.ctx.getImageData(0, 0, SIZE, SIZE);
      const p = id.data;
      for (let i = 0; i < p.length; i += 4) {
        const luma = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
        const a = Math.max(0, (luma - 52) * 1.35) * (p[i + 3] / 255);
        p[i] = p[i + 1] = p[i + 2] = 255;
        p[i + 3] = Math.min(255, a);
      }
      logo.ctx.putImageData(id, 0, 0);
    }
    chamfer(insideDistance(maskOf(logo.ctx)), 8 * scaleRatio, 1, H);

    const Hs = blurField(H, Math.max(1, scaleRatio));
    const Hb = blurField(H, Math.max(2, 8 * scaleRatio));

    const normal = new Uint8ClampedArray(SIZE * SIZE * 4);
    const rough = new Uint8ClampedArray(SIZE * SIZE * 4);
    const color = new Uint8ClampedArray(SIZE * SIZE * 4);
    const height = new Uint8ClampedArray(SIZE * SIZE * 4);
    const slopeK = (RELIEF / (2 / SIZE)) * 0.55;
    const cand = [];
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const i = y * SIZE + x, j = i * 4;
        const hx = Hs[y * SIZE + Math.min(SIZE - 1, x + 1)] - Hs[y * SIZE + Math.max(0, x - 1)];
        const hy = Hs[Math.min(SIZE - 1, y + 1) * SIZE + x] - Hs[Math.max(0, y - 1) * SIZE + x];
        let nx = -hx * slopeK, ny = hy * slopeK, nz = 1;
        const l = Math.hypot(nx, ny, nz);
        nx /= l; ny /= l; nz /= l;
        normal[j] = (nx * 0.5 + 0.5) * 255;
        normal[j + 1] = (ny * 0.5 + 0.5) * 255;
        normal[j + 2] = (nz * 0.5 + 0.5) * 255;
        normal[j + 3] = 255;
        if ((x & 3) === 0 && (y & 3) === 0 && Hs[i] > 0.2 && nz < 0.8 && nz > 0.25) {
          cand.push(x / SIZE, 1 - y / SIZE, Hs[i], nx, ny, nz);
        }

        const h = Hs[i];
        const relief = Math.min(1, h * 12);
        const r = (0.27 + rnd() * 0.07) * (1 - relief) + 0.12 * relief;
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
    }

    const makeTex = (data, srgb = false) => {
      const t = new THREE.DataTexture(data, SIZE, SIZE, THREE.RGBAFormat);
      t.flipY = true;
      t.generateMipmaps = true;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.anisotropy = 4;
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      t.needsUpdate = true;
      return t;
    };

    const picked = [];
    const count = cand.length / 6;
    const want = Math.min(count, 500);
    for (let p = 0; p < want; p++) {
      const q = Math.floor((p / want) * count) * 6;
      picked.push(...cand.slice(q, q + 6));
    }

    return {
      normal: makeTex(normal),
      rough: makeTex(rough),
      color: makeTex(color, true),
      height: makeTex(height),
      glints: new Float32Array(picked),
    };
  }

  function studioEnvironment(renderer) {
    const env = new THREE.Scene();
    env.background = new THREE.Color(0x000000);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(20, 24, 14),
      new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true })
    );
    const pos = dome.geometry.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) / 20;
      const v = 0.05 + 0.32 * Math.pow(Math.max(0, y), 1.5);
      cols[i * 3] = v;
      cols[i * 3 + 1] = v * 0.9;
      cols[i * 3 + 2] = v * 0.78;
    }
    dome.geometry.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    env.add(dome);

    const box = (w, h, p, intensity, tint = 0xffffff) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(tint).multiplyScalar(intensity), side: THREE.DoubleSide })
      );
      m.position.set(...p);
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

    const pmrem = new THREE.PMREMGenerator(renderer);
    const rt = pmrem.fromScene(env, 0.035);
    pmrem.dispose();
    return rt;
  }

  function glintTexture() {
    const S = 256, c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d');
    const m = S / 2;
    g.globalCompositeOperation = 'lighter';
    const halo = g.createRadialGradient(m, m, 0, m, m, m * 0.42);
    halo.addColorStop(0, 'rgba(255,244,214,.9)');
    halo.addColorStop(0.15, 'rgba(255,214,140,.32)');
    halo.addColorStop(1, 'rgba(255,180,90,0)');
    g.fillStyle = halo;
    g.fillRect(0, 0, S, S);
    const ray = (len, wid, rot, a) => {
      g.save();
      g.translate(m, m);
      g.rotate(rot);
      const lg = g.createLinearGradient(-len, 0, len, 0);
      lg.addColorStop(0, 'rgba(255,220,160,0)');
      lg.addColorStop(0.5, `rgba(255,252,240,${a})`);
      lg.addColorStop(1, 'rgba(255,220,160,0)');
      g.fillStyle = lg;
      g.beginPath();
      g.ellipse(0, 0, len, wid, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    };
    ray(m, 1.8, 0, 1);
    ray(m * 0.9, 1.6, Math.PI / 2, 1);
    ray(m * 0.36, 1.1, Math.PI / 4, 0.5);
    ray(m * 0.36, 1.1, -Math.PI / 4, 0.5);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  function loadImage(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  // Initialize Three.js WebGL Stage
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    if (fallbackEl) fallbackEl.style.display = 'grid';
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const envRT = studioEnvironment(renderer);
  scene.environment = envRT.texture;
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 50);
  camera.position.set(0, 0, 7.3);

  const key = new THREE.DirectionalLight(0xfff0d8, 1.6);
  key.position.set(4, 5, 6);
  scene.add(key);

  const coin = new THREE.Group();
  coin.visible = false;
  scene.add(coin);

  const bodyMat = new THREE.MeshPhysicalMaterial({ color: METALS.gold, metalness: 1, roughness: 0.17, envMapIntensity: 1.25 });
  const faceMat = new THREE.MeshPhysicalMaterial({ color: METALS.gold, metalness: 1, roughness: 1, envMapIntensity: 1.25, alphaTest: 0.5 });

  const r = 1 - BEVEL;
  const depth = THICKNESS - 2 * BEVEL;
  const bodyGeo = new THREE.ExtrudeGeometry(squircleShape(r, ROUNDNESS), {
    depth,
    bevelEnabled: true,
    bevelThickness: BEVEL,
    bevelSize: BEVEL,
    bevelSegments: 10,
    curveSegments: 64,
  });
  bodyGeo.translate(0, 0, -depth / 2);
  bodyGeo.computeVertexNormals();

  const segs = window.innerWidth < 640 ? 256 : 384;
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2, 2, segs, segs), faceMat);
  face.position.z = depth / 2 + BEVEL + 0.0008;
  face.scale.setScalar(r);
  const back = new THREE.Mesh(face.geometry, faceMat);
  back.rotation.y = Math.PI;
  back.position.z = -(depth / 2 + BEVEL + 0.0008);
  back.scale.setScalar(r);
  coin.add(body, face, back);

  // Rim glint candidates
  const rim = [];
  for (let i = 0; i < 140; i++) {
    const tt = (i / 140) * Math.PI * 2;
    const [x, y] = superPoint(tt, ROUNDNESS);
    let gx = Math.sign(x) * Math.pow(Math.abs(x), ROUNDNESS - 1);
    let gy = Math.sign(y) * Math.pow(Math.abs(y), ROUNDNESS - 1);
    const gl = Math.hypot(gx, gy) || 1;
    gx /= gl; gy /= gl;
    for (const [k, side] of [[0.35, 0.35], [0.7, 0.75], [1, 1]]) {
      const nz = Math.sqrt(Math.max(0, 1 - k * k));
      const rr = r + BEVEL * side;
      const pz = depth / 2 + BEVEL * nz;
      rim.push(x * rr, y * rr, pz, gx * k, gy * k, nz);
    }
  }
  const rimPts = new Float32Array(rim);
  let facePts = new Float32Array();

  const gtex = glintTexture();
  const glints = Array.from({ length: 6 }, (_, i) => {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: gtex, blending: THREE.AdditiveBlending, depthTest: false, transparent: true, opacity: 0, rotation: ((i % 3) - 1) * 0.12 })
    );
    s.renderOrder = 10;
    scene.add(s);
    return s;
  });

  const HOT_SPOTS = [
    new THREE.Vector3(3, 1.5, 8).normalize(),
    new THREE.Vector3(-4, 4, 7).normalize(),
    new THREE.Vector3(6, -2, 5).normalize(),
  ];

  function resize() {
    const w = host.clientWidth || 1, h = host.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w >= h ? 26 : 2 * Math.atan(Math.tan((26 * Math.PI) / 360) / (w / h)) * (180 / Math.PI);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(host);
  resize();

  const pointer = { x: 0, y: 0, active: false };
  const tilt = { x: 0, y: 0 };
  let spin = null;
  let visible = false;
  let firstShown = false;

  async function strikeCoin(subjectKey) {
    const cfg = SUBJECTS[subjectKey] || SUBJECTS.crest;
    const img = await loadImage(cfg.logoSrc);
    const maps = buildFace({ ...cfg, logo: img });
    const old = [faceMat.map, faceMat.normalMap, faceMat.roughnessMap, faceMat.displacementMap];
    faceMat.map = maps.color;
    faceMat.normalMap = maps.normal;
    faceMat.roughnessMap = maps.rough;
    faceMat.displacementMap = maps.height;
    faceMat.displacementScale = RELIEF;
    faceMat.normalScale.set(1, 1);
    faceMat.needsUpdate = true;
    old.forEach((t) => t?.dispose());

    const g = maps.glints;
    const out = new Float32Array(g.length);
    const z = THICKNESS / 2 + 0.0008;
    for (let i = 0; i < g.length; i += 6) {
      out[i] = (g[i] * 2 - 1) * r;
      out[i + 1] = (g[i + 1] * 2 - 1) * r;
      out[i + 2] = z + g[i + 2] * RELIEF;
      out[i + 3] = g[i + 3];
      out[i + 4] = g[i + 4];
      out[i + 5] = g[i + 5];
    }
    facePts = out;
    coin.visible = true;
    if (fallbackEl) fallbackEl.style.display = 'none';
    if (!firstShown) {
      firstShown = true;
      spin = { start: performance.now(), from: -Math.PI * 1.6, dur: 2200 };
    }
  }

  function refreshCoinFromStore() {
    SUBJECTS = buildSubjects();
    if (!SUBJECTS[activeSubjectKey]) activeSubjectKey = 'crest';
    renderSubjectPills();
    strikeCoin(activeSubjectKey);
  }

  renderSubjectPills();
  window.addEventListener('storage', refreshCoinFromStore);
  window.addEventListener('mp-store-updated', refreshCoinFromStore);

  metalGroup?.querySelectorAll('[data-coin-metal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      metalGroup.querySelectorAll('[data-coin-metal]').forEach((b) => b.classList.toggle('active', b === btn));
      const c = METALS[btn.dataset.coinMetal] || METALS.gold;
      bodyMat.color.set(c);
      faceMat.color.set(c);
    });
  });

  host.addEventListener('pointermove', (e) => {
    const rect = host.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    pointer.active = true;
  });
  host.addEventListener('pointerleave', () => {
    pointer.active = false;
  });
  host.addEventListener('click', () => {
    if (!spin) {
      spin = { start: performance.now(), from: -Math.PI * 2, dur: 1500 };
    }
  });

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !firstShown) {
      firstShown = true;
      spin = { start: performance.now(), from: -Math.PI * 1.6, dur: 2200 };
    }
  }, { threshold: 0.1 }).observe(host);

  const P = new THREE.Vector3(), N = new THREE.Vector3(), V = new THREE.Vector3(), Rf = new THREE.Vector3(), Lw = new THREE.Vector3();
  const envRot = new THREE.Matrix4();
  let glow = new Float32Array(0);
  const t0 = performance.now();

  function animate(now) {
    requestAnimationFrame(animate);
    if (!visible || document.hidden || !coin.visible) return;

    const t = (now - t0) / 1000;
    const tx = pointer.active ? -pointer.y * 0.22 : 0;
    const ty = pointer.active ? -pointer.x * 0.3 : 0;
    tilt.x += (tx - tilt.x) * 0.06;
    tilt.y += (ty - tilt.y) * 0.06;

    let spinY = 0;
    if (spin) {
      const p = Math.min(1, (now - spin.start) / spin.dur);
      spinY = spin.from * Math.pow(1 - p, 3);
      if (p >= 1) spin = null;
    }

    coin.rotation.set(
      -0.36 + 0.07 * Math.sin(t * 0.33 + 1.2) - tilt.x,
      0.56 + 0.18 * Math.sin(t * 0.27) + tilt.y + spinY,
      0.36 + 0.03 * Math.sin(t * 0.21)
    );
    coin.position.y = 0.04 * Math.sin(t * 0.5);
    const envY = 0.35 * Math.sin(t * 0.19);
    scene.environmentRotation.set(0, envY, 0);
    coin.updateMatrixWorld();

    // Star glints on rim and relief edges
    const pts = [rimPts, facePts];
    const total = rimPts.length / 6 + facePts.length / 6;
    if (glow.length !== total) glow = new Float32Array(total);
    envRot.makeRotationY(envY);
    const best = [];
    let idx = 0;
    for (let set = 0; set < 2; set++) {
      const arr = pts[set];
      for (let i = 0; i < arr.length; i += 6, idx++) {
        let target = 0;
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
        glow[idx] += (target - glow[idx]) * 0.35;
        if (glow[idx] > 0.04) best.push([glow[idx], idx]);
      }
    }
    best.sort((p, q) => q[0] - p[0]);
    const rimCount = rimPts.length / 6;
    const placed = [];
    const chosen = [];
    for (const [, k] of best) {
      if (chosen.length >= glints.length) break;
      const arr = k < rimCount ? rimPts : facePts;
      const i = (k < rimCount ? k : k - rimCount) * 6;
      const pos = P.set(arr[i], arr[i + 1], arr[i + 2]).applyMatrix4(coin.matrixWorld).clone();
      if (placed.some((q) => q.distanceTo(pos) < 0.32)) continue;
      chosen.push(k);
      placed.push(pos);
    }
    glints.forEach((g, gi) => {
      const k = chosen[gi];
      if (k === undefined) {
        g.material.opacity = 0;
        return;
      }
      const s = glow[k];
      const shimmer = 0.86 + 0.14 * Math.sin(t * 23 + gi * 1.7);
      const big = k < rimCount ? 1.85 : 0.8;
      g.position.copy(placed[gi]);
      g.material.opacity = Math.min(1, s * 1.1) * shimmer;
      const sc = big * (0.35 + 0.65 * s) * shimmer;
      g.scale.set(sc, sc, 1);
    });

    renderer.render(scene, camera);
  }

  await strikeCoin('crest');
  requestAnimationFrame(animate);
})();
