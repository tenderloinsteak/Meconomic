'use strict';
/* MECONOMIC — 파랄럭스 야경 스카이라인 배경 */
(function () {
  const root = typeof window !== 'undefined' ? window : globalThis;
  root.MECO = root.MECO || {};

  let cv, ctx, W, H, DPR = 1;
  let running = false, rafId = 0, hidden = false;
  let stars = [], layers = [], tier = 0;
  let px = 0, py = 0, tx = 0, ty = 0;

  function rnd(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const DEPTHS = [
    { hF: 0.30, col: '#141E33', win: 0.10, spd: 0.12 },
    { hF: 0.44, col: '#0E1526', win: 0.22, spd: 0.30 },
    { hF: 0.60, col: '#080D19', win: 0.38, spd: 0.58 }
  ];

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 1.75);
    W = window.innerWidth;
    H = window.innerHeight;
    cv.width = W * DPR;
    cv.height = H * DPR;
    cv.style.width = W + 'px';
    cv.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    build();
    if (!running) draw(performance.now());
  }

  function build() {
    const r1 = rnd(20260822);
    stars = [];
    for (let i = 0; i < 150; i++) {
      stars.push({
        x: r1() * W,
        y: r1() * H * 0.55,
        rr: 0.4 + r1() * 1.1,
        ph: r1() * Math.PI * 2,
        sp: 0.5 + r1() * 1.4
      });
    }
    layers = [];
    DEPTHS.forEach((d, di) => {
      const bld = [];
      const r2 = rnd(777 + di * 31);
      let x = -120;
      while (x < W + 200) {
        const w = 26 + r2() * 52 * (1 + di * 0.35);
        const h = H * d.hF * (0.32 + r2() * 0.68);
        const cols = Math.max(1, Math.floor(w / 9));
        const rows = Math.max(1, Math.floor(h / 13));
        const wins = [];
        for (let c = 0; c < cols; c++) {
          for (let rw = 0; rw < rows; rw++) {
            wins.push(r2() < d.win + tier * 0.05 ? 0.5 + r2() * 0.5 : 0);
          }
        }
        bld.push({ x, w, h, cols, rows, wins, ant: di === 2 && r2() < 0.18 });
        x += w + 5 + r2() * 20;
      }
      layers.push({ d, bld, span: x + 120 });
    });
  }

  function draw(now) {
    if (!cv) return;
    const t = now / 1000;
    px += (tx - px) * 0.04;
    py += (ty - py) * 0.04;

    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#070C17');
    g.addColorStop(0.55, '#0B1322');
    g.addColorStop(0.85, '#12203A');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    const mx = W * 0.78 - px * 24;
    const my = H * 0.16 - py * 14;
    const halo = ctx.createRadialGradient(mx, my, 4, mx, my, 90);
    halo.addColorStop(0, 'rgba(230,238,250,0.30)');
    halo.addColorStop(1, 'rgba(230,238,250,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(mx - 90, my - 90, 180, 180);
    ctx.beginPath();
    ctx.arc(mx, my, 21, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(232,238,246,0.92)';
    ctx.fill();

    for (const s of stars) {
      const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph));
      ctx.globalAlpha = a;
      ctx.fillStyle = '#DDE7F5';
      ctx.fillRect(s.x - px * 6, s.y - py * 4, s.rr, s.rr);
    }
    ctx.globalAlpha = 1;

    layers.forEach((L, li) => {
      const span = L.span || (W + 320);
      const drift = (t * 3.5 * L.d.spd * 0.25) % span;
      const off = drift + px * W * L.d.spd * 0.05;
      ctx.save();
      ctx.translate(-off, -py * L.d.spd * 8);
      for (const ox of [0, span]) {
        for (const b of L.bld) {
          const bx = b.x + ox;
          ctx.fillStyle = L.d.col;
          ctx.fillRect(bx, H - b.h, b.w, b.h);
          if (li > 0) {
            const wr = 2.2, hr = 3.4, gx = 4.4, gy = 7;
            for (let c = 0; c < b.cols; c++) {
              for (let rwI = 0; rwI < b.rows; rwI++) {
                const idx = c * b.rows + rwI;
                let a = b.wins[idx] || 0;
                if (!a) continue;
                if (li === 2 && ((idx * 7 + c) % 11) === 0) a *= 0.4 + 0.6 * Math.abs(Math.sin(t * 0.8 + idx));
                ctx.globalAlpha = a * 0.9;
                ctx.fillStyle = '#F2CE7B';
                ctx.fillRect(bx + 3 + c * gx, H - b.h + 5 + rwI * gy, wr, hr);
              }
            }
            ctx.globalAlpha = 1;
          }
          if (b.ant) {
            ctx.fillStyle = 'rgba(255,90,90,' + (0.35 + 0.65 * Math.abs(Math.sin(t * 1.6))) + ')';
            ctx.fillRect(bx + b.w / 2 - 1, H - b.h - 9, 2, 9);
          }
        }
      }
      ctx.restore();
      if (li === 0) {
        const fog = ctx.createLinearGradient(0, H * 0.52, 0, H * 0.86);
        fog.addColorStop(0, 'rgba(14,22,40,0)');
        fog.addColorStop(1, 'rgba(14,22,40,0.85)');
        ctx.fillStyle = fog;
        ctx.fillRect(0, 0, W, H);
      }
    });
  }

  function loop(now) {
    if (hidden) { rafId = 0; running = false; return; }
    draw(now);
    rafId = requestAnimationFrame(loop);
  }
  function start() {
    if (running || hidden) return;
    running = true;
    rafId = requestAnimationFrame(loop);
  }

  function init() {
    cv = document.getElementById('sky');
    if (!cv || !cv.getContext) return;
    try { ctx = cv.getContext('2d'); } catch (e) { return; }
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    resize();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', () => {
      hidden = document.hidden;
      if (!hidden) start();
    });
    window.addEventListener('pointermove', e => {
      tx = (e.clientX / W - 0.5) * 2;
      ty = (e.clientY / H - 0.5) * 2;
      start();
    }, { passive: true });
    window.addEventListener('deviceorientation', e => {
      if (e.gamma == null) return;
      tx = Math.max(-1, Math.min(1, e.gamma / 28));
      ty = Math.max(-1, Math.min(1, (e.beta - 45) / 40));
      start();
    }, { passive: true });
    window.addEventListener('pointerdown', function askGyro() {
      try {
        if (typeof DeviceOrientationEvent !== 'undefined' &&
            typeof DeviceOrientationEvent.requestPermission === 'function') {
          DeviceOrientationEvent.requestPermission().catch(() => {});
        }
      } catch (e) {}
    }, { once: true });
    if (!reduced) start();
    else draw(performance.now());
  }

  root.MECO.sky = { init, setTier(n) { tier = n || 0; build(); } };
})();
