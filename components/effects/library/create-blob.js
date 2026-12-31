// Bloom, from the UI library. Dependency-free Canvas 2D.
export function createBlob(canvas, options = {}) {
  const opt = Object.assign({
    palette: { base: '#4fa9f6', colors: ['#4fa9f6', '#f4c542', '#f08a4b', '#ec4fb0', '#a24df0', '#4d7af2'] },
    speed: 0.6,   // animation speed
    morph: 0.25,  // how much the outline wobbles (0–0.35)
    size: 1,      // overall scale
    x: 0.8, y: 0.56,    // centre, as a fraction of the canvas
    rx: 0.32, ry: 0.62, // radii, as fractions of width / height
    mode: 'full',       // 'full' | 'outline' | 'spots'
    follow: true        // drift slightly toward the pointer
  }, options);
  const ctx = canvas.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const N = 10;
  let W = 0, H = 0, dpr = 1, t = Math.random() * 20, last = 0, raf = 0;
  let visible = true, running = true, mx = 0, my = 0, px = 0, py = 0;

  const fit = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  };
  const ro = new ResizeObserver(fit); ro.observe(canvas); fit();
  const io = new IntersectionObserver(e => { visible = e[0].isIntersecting; }); io.observe(canvas);
  const onMove = e => {
    const r = canvas.getBoundingClientRect();
    mx = Math.max(-1, Math.min(1, (e.clientX - r.left) / r.width - 0.5));
    my = Math.max(-1, Math.min(1, (e.clientY - r.top) / r.height - 0.5));
  };
  if (opt.follow) addEventListener('pointermove', onMove);

  const radius = a => 1 + opt.morph * (
    Math.sin(a * 2 + t * 0.9) * 0.55 +
    Math.sin(a * 3 - t * 0.7 + 1.3) * 0.35 +
    Math.sin(a * 5 + t * 1.3 + 2.1) * 0.15);

  const points = (cx, cy, rx, ry) => Array.from({ length: N }, (_, i) => {
    const a = i / N * Math.PI * 2, r = radius(a);
    return [cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r];
  });

  const trace = p => {
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const s = mid(p[N - 1], p[0]);
    ctx.beginPath(); ctx.moveTo(s[0], s[1]);
    for (let i = 0; i < N; i++) {
      const m = mid(p[i], p[(i + 1) % N]);
      ctx.quadraticCurveTo(p[i][0], p[i][1], m[0], m[1]);
    }
    ctx.closePath();
  };

  const spots = (cx, cy, rx, ry) => {
    const cols = opt.palette.colors, r = Math.max(rx, ry) * 0.75;
    cols.forEach((col, i) => {
      const k = i / (cols.length - 1);
      const sx = cx + Math.sin(t * 0.5 + i * 1.7) * rx * 0.45;
      const sy = cy - ry * 0.95 + k * ry * 1.9 + Math.cos(t * 0.4 + i * 2.3) * ry * 0.12;
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
      g.addColorStop(0, col); g.addColorStop(0.45, col + 'cc'); g.addColorStop(1, col + '00');
      ctx.fillStyle = g; ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
    });
  };

  const draw = now => {
    raf = requestAnimationFrame(draw);
    const dt = Math.min((now - last) / 1000 || 0, 0.05); last = now;
    if (!visible || !W) return;
    if (running) t += dt * opt.speed * (reduce ? 0.15 : 1);
    px += (mx - px) * 0.04; py += (my - py) * 0.04;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    const rx = W * opt.rx * opt.size, ry = H * opt.ry * opt.size;
    const cx = W * opt.x + px * 18, cy = H * opt.y + py * 18;
    const p = points(cx, cy, rx, ry);
    if (opt.mode === 'spots') { spots(cx, cy, rx, ry); return; }
    if (opt.mode === 'outline') {
      trace(p); ctx.strokeStyle = '#111014'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.setLineDash([4, 5]); ctx.strokeStyle = 'rgba(17,16,20,.3)'; ctx.lineWidth = 1;
      ctx.beginPath(); p.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#ec4fb0'; p.forEach(q => { ctx.beginPath(); ctx.arc(q[0], q[1], 4, 0, 7); ctx.fill(); });
      return;
    }
    ctx.save(); trace(p); ctx.clip();
    ctx.fillStyle = opt.palette.base; ctx.fillRect(0, 0, W, H);
    spots(cx, cy, rx, ry); ctx.restore();
  };
  raf = requestAnimationFrame(draw);

  return {
    set(next) { Object.assign(opt, next); },
    pause() { running = false; },
    play() { running = true; },
    get paused() { return !running; },
    destroy() {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      removeEventListener('pointermove', onMove);
    }
  };
}
