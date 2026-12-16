/* ==========================================================================
   MAHA PANCHALOHA — Theme-Aware 3D Golden Dust, Bokeh & Temple Light Rays
   ========================================================================== */

(function () {
  'use strict';

  const canvas = document.getElementById('royalAtmosphere');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const THEME_PALETTES = {
    crimson: {
      ray: 'rgba(248, 204, 102, 0.085)',
      veilCenter: 'rgba(228, 168, 64, 0.11)',
      veilOuter: 'rgba(138, 12, 24, 0.05)',
      ember: [250, 218, 128],
      spark: [255, 248, 225]
    },
    emerald: {
      ray: 'rgba(242, 214, 128, 0.08)',
      veilCenter: 'rgba(235, 198, 104, 0.1)',
      veilOuter: 'rgba(8, 92, 72, 0.06)',
      ember: [248, 220, 134],
      spark: [220, 255, 242]
    },
    bronze: {
      ray: 'rgba(255, 210, 120, 0.095)',
      veilCenter: 'rgba(246, 178, 76, 0.12)',
      veilOuter: 'rgba(120, 52, 10, 0.06)',
      ember: [255, 206, 112],
      spark: [255, 245, 214]
    },
    midnight: {
      ray: 'rgba(240, 206, 122, 0.075)',
      veilCenter: 'rgba(224, 184, 92, 0.09)',
      veilOuter: 'rgba(30, 26, 22, 0.05)',
      ember: [244, 214, 132],
      spark: [255, 252, 240]
    }
  };

  let activePal = THEME_PALETTES.crimson;
  window.setAtmosphereTheme = function (name) {
    if (THEME_PALETTES[name]) {
      activePal = THEME_PALETTES[name];
    }
  };

  let width = 0;
  let height = 0;
  let dpr = 1;
  let mouseX = 0.5;
  let mouseY = 0.35;
  let targetMouseX = 0.5;
  let targetMouseY = 0.35;

  const particles = [];
  function createParticle() {
    const isStar = Math.random() < 0.3;
    return {
      x: Math.random(),
      y: Math.random(),
      z: Math.random() * 0.85 + 0.15,
      vx: (Math.random() - 0.5) * 0.00008,
      vy: -(Math.random() * 0.00012 + 0.00003),
      size: isStar ? Math.random() * 1.5 + 1.4 : Math.random() * 1.4 + 0.8,
      twinkleSpeed: Math.random() * 2.2 + 1.1,
      twinklePhase: Math.random() * Math.PI * 2,
      isStar,
      isSpark: Math.random() > 0.74
    };
  }

  function initParticles() {
    particles.length = 0;
    const count = window.innerWidth < 640 ? 48 : 88;
    for (let i = 0; i < count; i++) particles.push(createParticle());
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    initParticles();
  }

  window.addEventListener('resize', resize);
  window.addEventListener('pointermove', (e) => {
    targetMouseX = e.clientX / (width || 1);
    targetMouseY = e.clientY / (height || 1);
  }, { passive: true });

  resize();

  function drawStar(x, y, r, alpha, rgb) {
    ctx.save();
    ctx.translate(x, y);
    const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 4.5);
    halo.addColorStop(0, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha * 0.85})`);
    halo.addColorStop(1, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0)`);
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, r * 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
    ctx.beginPath();
    const spike = r * 3.1;
    const pinch = r * 0.42;
    ctx.moveTo(0, -spike);
    ctx.quadraticCurveTo(pinch, -pinch, spike, 0);
    ctx.quadraticCurveTo(pinch, pinch, 0, spike);
    ctx.quadraticCurveTo(-pinch, pinch, -spike, 0);
    ctx.quadraticCurveTo(-pinch, -pinch, 0, -spike);
    ctx.fill();
    ctx.restore();
  }

  function frame(now) {
    const t = now * 0.001;
    mouseX += (targetMouseX - mouseX) * 0.04;
    mouseY += (targetMouseY - mouseY) * 0.04;

    ctx.clearRect(0, 0, width, height);

    // Volumetric warm golden cathedral light beams from top
    ctx.save();
    for (let b = 0; b < 3; b++) {
      const bx = width * (0.22 + b * 0.28) + Math.sin(t * 0.25 + b) * 35;
      const grad = ctx.createLinearGradient(bx, 0, bx + 110, height * 0.82);
      grad.addColorStop(0, activePal.ray);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(bx - 70, 0);
      ctx.lineTo(bx + 70, 0);
      ctx.lineTo(bx + 260, height * 0.85);
      ctx.lineTo(bx - 130, height * 0.85);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Moving cursor / ambient velvet sheen spotlight
    const sx = mouseX * width;
    const sy = mouseY * height;
    const veil = ctx.createRadialGradient(sx, sy, 0, sx, sy, Math.max(width, height) * 0.44);
    veil.addColorStop(0, activePal.veilCenter);
    veil.addColorStop(0.5, activePal.veilOuter);
    veil.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = veil;
    ctx.fillRect(0, 0, width, height);

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy * (0.6 + p.z * 0.8);
      if (p.y < -0.04) { p.y = 1.04; p.x = Math.random(); }
      if (p.x < -0.02) p.x = 1.02;
      if (p.x > 1.02) p.x = -0.02;

      const px = p.x * width + (mouseX - 0.5) * -32 * p.z;
      const py = p.y * height + (mouseY - 0.5) * -24 * p.z;
      const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * p.twinkleSpeed + p.twinklePhase));
      const alpha = twinkle * (0.28 + p.z * 0.55);
      const rgb = p.isSpark ? activePal.spark : activePal.ember;

      if (p.isStar) {
        drawStar(px, py, p.size * p.z, alpha, rgb);
      } else {
        const r = p.size * (0.7 + p.z * 0.75);
        const g = ctx.createRadialGradient(px, py, 0, px, py, r * 3);
        g.addColorStop(0, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`);
        g.addColorStop(1, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, r * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
