/* eslint-disable -- vendored as-is from the UI library */
// Spritz, from the UI library. Dependency-free.

/**
 * Spritz — grainy, sprayed shapes that float by, for web backgrounds.
 * Dependency-free, WebGL drawn onto a 2D canvas. See README.md for options and framework examples.
 */
const SPRITZ_PALETTES = {
  candy:    ['#ee4fa2', '#f4963a', '#e5432f', '#a184f2', '#f7bd3e'],
  meadow:   ['#2f9e63', '#f2b632', '#ef7f9a', '#4f8fe0', '#9ccb4a'],
  clay:     ['#c8553d', '#e0a458', '#6d8f71', '#8a5a83', '#3f6c8f'],
  midnight: ['#ff5fa8', '#7a7bff', '#2fe0b0', '#ffb347', '#c06bff'],
};

// Every shape is drawn in a box from -1 to 1.
const SPRITZ_DRAW = (() => {
  const TAU = Math.PI * 2;
  const at = (a, r) => [Math.sin(a) * r, -Math.cos(a) * r]; // 0 points up, clockwise
  const poly = (p, pts) => { pts.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); p.closePath(); };
  const blob = (p, x, y, rx, ry = rx, turn = 0, back = false) => {
    p.moveTo(x + Math.cos(turn) * rx, y + Math.sin(turn) * rx); p.ellipse(x, y, rx, ry, turn, 0, TAU, back); p.closePath();
  };
  // A star whose sides curve inward; the smaller the waist, the sharper the points.
  const star = (p, n, waist, r = 1) => {
    p.moveTo(...at(0, r));
    for (let i = 0; i < n; i++) p.quadraticCurveTo(...at((i + 0.5) / n * TAU, waist), ...at((i + 1) / n * TAU, r));
    p.closePath();
  };
  const round = (p, fn, n = 120) => poly(p, Array.from({ length: n }, (_, i) => at(i / n * TAU, fn(i / n * TAU))));
  // A ribbon of a given width that follows a curve.
  const ribbon = (p, fn, width, n = 60) => {
    const a = [], b = [];
    for (let i = 0; i <= n; i++) {
      const [x, y] = fn(i / n), [x0, y0] = fn(i / n - 0.002), [x1, y1] = fn(i / n + 0.002);
      const l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l * width / 2, ny = (x1 - x0) / l * width / 2;
      a.push([x + nx, y + ny]); b.unshift([x - nx, y - ny]);
    }
    poly(p, a.concat(b));
  };
  return {
    star: p => star(p, 5, 0.2),
    circle: p => blob(p, 0, 0, 0.85),
    waves: p => { for (const y of [-0.62, 0, 0.62]) ribbon(p, t => [t * 3 - 1.5, y - Math.cos(t * TAU * 1.25) * 0.2], 0.4); },
    flower: p => round(p, a => 0.72 + 0.26 * Math.cos(a * 6)),
    heart: p => { p.moveTo(0, 0.92); p.bezierCurveTo(-1.5, -0.1, -0.85, -1.15, 0, -0.45); p.bezierCurveTo(0.85, -1.15, 1.5, -0.1, 0, 0.92); p.closePath(); },
    sparkle: p => star(p, 4, 0.12, 1.05),
    cloud: p => { blob(p, -0.55, 0.15, 0.42); blob(p, 0.55, 0.18, 0.4); blob(p, -0.12, -0.2, 0.52); blob(p, 0.3, -0.05, 0.42); blob(p, 0, 0.3, 0.75, 0.28); },
    ring: p => { blob(p, 0, 0, 0.9); blob(p, 0, 0, 0.42, 0.42, 0, true); },
    bolt: p => poly(p, [[0.22, -1], [-0.62, 0.14], [-0.08, 0.14], [-0.26, 1], [0.62, -0.24], [0.08, -0.24]]),
    rainbow: p => { for (const r of [1, 0.66, 0.32]) { p.moveTo(-r, 0.55); p.arc(0, 0.55, r, Math.PI, 0); p.lineTo(r - 0.21, 0.55); p.arc(0, 0.55, r - 0.21, 0, Math.PI, true); p.closePath(); } },
    daisy: p => { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, [x, y] = at(a, 0.62); blob(p, x, y, 0.21, 0.36, a); } },
    moon: p => { p.arc(0, 0, 0.92, 0.42 * Math.PI, 1.62 * Math.PI); p.quadraticCurveTo(-0.5, 0.05, 0.24, 0.89); p.closePath(); },
    zigzag: p => { for (const y of [-0.42, 0.42]) poly(p, [[-1.3, y + 0.2], [-0.65, y - 0.32], [0, y + 0.2], [0.65, y - 0.32], [1.3, y + 0.2], [1.3, y + 0.52], [0.65, y], [0, y + 0.52], [-0.65, y], [-1.3, y + 0.52]].map(([x, v]) => [x, v - 0.1])); },
    butterfly: p => { for (const s of [-1, 1]) { blob(p, s * 0.52, -0.32, 0.52, 0.38, s * -0.6); blob(p, s * 0.4, 0.42, 0.36, 0.28, s * 0.7); } blob(p, 0, 0.02, 0.09, 0.62); },
    sun: p => { blob(p, 0, 0, 0.5); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; poly(p, [at(a - 0.17, 0.62), at(a, 1.05), at(a + 0.17, 0.62)]); } },
    drop: p => { p.moveTo(0, -1); p.bezierCurveTo(0.2, -0.5, 0.68, -0.1, 0.68, 0.3); p.arc(0, 0.3, 0.68, 0, Math.PI); p.bezierCurveTo(-0.68, -0.1, -0.2, -0.5, 0, -1); p.closePath(); },
    mushroom: p => { p.moveTo(-0.95, 0.1); p.bezierCurveTo(-0.9, -1.15, 0.9, -1.15, 0.95, 0.1); p.quadraticCurveTo(0, 0.28, -0.95, 0.1); p.closePath(); p.moveTo(-0.24, 0.34); p.lineTo(-0.32, 0.85); p.quadraticCurveTo(0, 1.05, 0.32, 0.85); p.lineTo(0.24, 0.34); p.closePath(); },
    clover: p => { for (let i = 0; i < 4; i++) { const [x, y] = at((i + 0.5) / 4 * TAU, 0.58); blob(p, x, y, 0.43); } blob(p, 0, 0, 0.3); },
    spiral: p => ribbon(p, t => at(t * TAU * 2.3, 0.1 + t * 0.78), 0.2, 140),
    leaf: p => { for (const s of [-1, 1]) { p.moveTo(s * 0.05, -0.95); p.bezierCurveTo(s * 0.85, -0.45, s * 0.75, 0.45, s * 0.05, 0.75); p.closePath(); } ribbon(p, t => [0, 0.7 + t * 0.35], 0.12, 4); },
    burst: p => round(p, a => 0.86 + 0.13 * Math.cos(a * 12)),
    cherry: p => { blob(p, -0.45, 0.5, 0.42); blob(p, 0.48, 0.42, 0.42); ribbon(p, t => [-0.42 + t * 0.62, 0.2 - Math.sin(t * 1.57) * 1.1], 0.1); ribbon(p, t => [0.48 - t * 0.28, 0.1 - t * 1], 0.1); blob(p, 0.52, -0.82, 0.34, 0.16, -0.25); },
    tulip: p => { p.moveTo(-0.6, -0.95); p.quadraticCurveTo(-0.32, -0.75, -0.26, -0.5); p.quadraticCurveTo(-0.15, -0.8, 0, -1); p.quadraticCurveTo(0.15, -0.8, 0.26, -0.5); p.quadraticCurveTo(0.32, -0.75, 0.6, -0.95); p.bezierCurveTo(0.75, 0, 0.35, 0.12, 0, 0.12); p.bezierCurveTo(-0.35, 0.12, -0.75, 0, -0.6, -0.95); p.closePath(); ribbon(p, t => [0, 0.2 + t * 0.85], 0.13, 4); blob(p, -0.36, 0.62, 0.36, 0.13, 0.7); blob(p, 0.36, 0.62, 0.36, 0.13, -0.7); },
    plus: p => poly(p, [[-0.32, -0.95], [0.32, -0.95], [0.32, -0.32], [0.95, -0.32], [0.95, 0.32], [0.32, 0.32], [0.32, 0.95], [-0.32, 0.95], [-0.32, 0.32], [-0.95, 0.32], [-0.95, -0.32], [-0.32, -0.32]]),
    smile: p => { blob(p, 0, 0, 0.92); blob(p, -0.32, -0.24, 0.12, 0.19, 0, true); blob(p, 0.32, -0.24, 0.12, 0.19, 0, true); p.moveTo(-0.6, 0.16); p.quadraticCurveTo(0, 1.12, 0.6, 0.16); p.quadraticCurveTo(0, 0.46, -0.6, 0.16); p.closePath(); },
    fish: p => { p.moveTo(-0.95, 0); p.quadraticCurveTo(-0.2, -0.95, 0.5, -0.06); p.lineTo(1, -0.5); p.quadraticCurveTo(0.78, 0, 1, 0.5); p.lineTo(0.5, 0.06); p.quadraticCurveTo(-0.2, 0.95, -0.95, 0); p.closePath(); blob(p, -0.5, -0.1, 0.1, 0.1, 0, true); },
    eye: p => { p.moveTo(-1.1, 0); p.quadraticCurveTo(0, -1.2, 1.1, 0); p.quadraticCurveTo(0, 1.2, -1.1, 0); p.closePath(); blob(p, 0, 0, 0.4, 0.4, 0, true); blob(p, 0, 0, 0.2); },
    asterisk: p => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, [x, y] = at(a, 0.52); blob(p, x, y, 0.17, 0.46, a); } },
    checker: p => { for (let i = 0; i < 9; i++) if (i % 2 === 0) p.rect((i % 3 - 1.5) * 0.6, (i / 3 | 0) * 0.6 - 0.9, 0.6, 0.6); },
    hourglass: p => { p.moveTo(-0.7, -0.95); p.lineTo(0.7, -0.95); p.quadraticCurveTo(0.62, -0.25, 0.14, 0); p.quadraticCurveTo(0.62, 0.25, 0.7, 0.95); p.lineTo(-0.7, 0.95); p.quadraticCurveTo(-0.62, 0.25, -0.14, 0); p.quadraticCurveTo(-0.62, -0.25, -0.7, -0.95); p.closePath(); },
  };
})();
const SPRITZ_SHAPES = Object.keys(SPRITZ_DRAW);

const SPRITZ_SHADER = `
precision highp float;
uniform vec2 size;uniform sampler2D ink;uniform vec4 drops4[6];uniform vec3 wind;
uniform float unit,cell,spread,grain,pulse,frame;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 hash2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
// A random step, short more often than long, like paint leaving a nozzle.
vec2 toss(vec2 h){float a=h.x*6.2832;return vec2(cos(a),sin(a))*sqrt(-1.6*log(max(h.y,.004)));}
void main(){
  vec2 px=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y),id=floor(px/cell)+frame*61.;
  vec2 push=vec2(0.);float loose=1.,ripple=0.;
  for(int i=0;i<6;i++){ // drops on a pond: x, y, how far the ring has spread, how strong it still is
    vec4 d=drops4[i];if(d.w<=0.)continue;
    vec2 q=px/unit-d.xy;float r=length(q),w=(r-d.z)/34.;
    if(abs(w)<2.2){float k=d.w*exp(-w*w)*cos(w*4.);push+=q/max(r,1.)*k*13.;ripple+=k;}
  }
  vec2 off=px/unit-wind.xy;float near=wind.z*exp(-dot(off,off)/14000.);
  loose+=near*2.6;push-=off*near*.22; // the pointer blows the powder apart
  vec2 a=toss(hash2(id)),b=toss(hash2(id+17.3));
  vec4 one=texture2D(ink,(px-push*unit+a*spread*loose*unit)/size),two=texture2D(ink,(px-push*unit+b*spread*loose*unit)/size);
  vec4 c=mix(one,two,.4);
  float h=hash(id+5.1),coarse=hash(floor(id*.5)+9.7);
  float thin=1.-grain*(.62*h*h+.2*coarse)*(1.+near*.6);
  thin*=1.+pulse*ripple*.9;
  gl_FragColor=c*clamp(thin,0.,1.);
}`;

// One WebGL context is shared by every instance on the page, because browsers only allow a few.
// Each instance draws on it in turn, then copies the picture to its own 2D canvas.
let spritzShared = null;
const spritzStage = () => {
  if (spritzShared) return spritzShared;
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1;
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'low-power' });
  const stage = { ready: false };
  if (gl) {
    let program, at;
    const build = () => {
      program = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'], [gl.FRAGMENT_SHADER, SPRITZ_SHADER]]) {
        const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(program, s);
      }
      gl.bindAttribLocation(program, 0, 'a'); gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('Spritz: ' + gl.getProgramInfoLog(program));
      gl.useProgram(program);
      const found = {}; at = name => name in found ? found[name] : found[name] = gl.getUniformLocation(program, name);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      stage.ready = true;
    };
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); stage.ready = false; });
    canvas.addEventListener('webglcontextrestored', build);
    build();
    // Sprays the flat picture in source onto target. Uniforms are numbers or arrays.
    stage.draw = (source, target, w, h, uniforms) => {
      if (canvas.width < w || canvas.height < h) { canvas.width = Math.max(canvas.width, w); canvas.height = Math.max(canvas.height, h); }
      gl.viewport(0, 0, w, h);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.uniform2f(at('size'), w, h);
      for (const key in uniforms) {
        const v = uniforms[key];
        if (typeof v === 'number') gl.uniform1f(at(key), v);
        else if (key.endsWith('4')) gl.uniform4fv(at(key), v);
        else gl.uniform3fv(at(key), v);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      target.drawImage(canvas, 0, canvas.height - h, w, h, 0, 0, w, h);
    };
  }
  return spritzShared = stage;
};

// A built-in name, or the d attribute of an SVG path drawn in a 100 × 100 box.
const spritzPaths = {};
const spritzPath = shape => {
  if (spritzPaths[shape]) return spritzPaths[shape];
  const path = new Path2D();
  if (SPRITZ_DRAW[shape]) SPRITZ_DRAW[shape](path);
  else if (/^\s*m/i.test(shape)) path.addPath(new Path2D(shape), new DOMMatrix([0.02, 0, 0, 0.02, -1, -1]));
  else SPRITZ_DRAW.circle(path);
  return spritzPaths[shape] = path;
};

export function createSpritz(canvas, options = {}) {
  const opt = Object.assign({
    layout: 'stack',    // 'stack' | 'scatter' | 'frame' | 'solo'
    shapes: null,       // names from SPRITZ_SHAPES or SVG path strings; null uses them all
    palette: 'candy',   // a built-in name, or a list of #rrggbb colours
    paper: null,        // background colour; null keeps the canvas transparent
    blend: 'multiply',  // how overlaps mix: 'multiply' for light pages, 'screen' for dark ones, 'normal'
    size: 1,            // size of the shapes
    columns: 1,         // columns in a stack
    x: 0.9,             // where the stack stands, as a fraction of the width
    spread: 0.5,        // how far the spray scatters past the edges (0–1)
    grain: 0.7,         // how speckled the paint is (0–1)
    grit: 1.5,          // size of each speck, in CSS pixels
    flow: 0.5,          // how fast the shapes float by; negative goes the other way, 0 stops them
    sway: 0.5,          // how much each shape rocks (0–1)
    pulse: 0.4,         // strength of the ripples, like drops on a pond (0–1); 0 turns them off
    beat: 1.8,          // average seconds between drops
    speed: 1,           // overall animation speed
    seed: 1,            // change it for a different order
    fps: 30,            // frames per second
    resolution: 2,      // highest pixel ratio to draw at
    blow: 0.7           // how strongly the pointer blows the powder away (0–1)
  }, options);
  const ctx = canvas.getContext('2d'), stage = spritzStage();
  const flat = document.createElement('canvas'), fctx = flat.getContext('2d'); // the shapes before spraying
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, dpr = 1, t = 0, last = 0, shown = 0, raf = 0;
  let visible = true, running = true, dirty = true, near = false, gust = 0, mx = 0, my = 0, px = 0, py = 0;

  const fit = () => {
    W = canvas.clientWidth; H = canvas.clientHeight;
    dpr = Math.min(devicePixelRatio || 1, Math.max(0.25, opt.resolution));
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    dirty = true;
  };
  const ro = new ResizeObserver(fit); ro.observe(canvas); fit();
  const io = new IntersectionObserver(e => { visible = e[e.length - 1].isIntersecting; }); io.observe(canvas);
  const onMove = e => {
    const r = canvas.getBoundingClientRect();
    mx = e.clientX - r.left; my = e.clientY - r.top;
    const inside = mx > 0 && mx < r.width && my > 0 && my < r.height;
    if (inside && !near && gust < 0.02) { px = mx; py = my; } // start under the pointer, not across the page
    near = inside;
  };
  const onLeave = () => { near = false; };
  addEventListener('pointermove', onMove);
  document.addEventListener('pointerleave', onLeave);

  // The same number always gives the same answer, so a shape keeps its look while it floats by.
  const pick = (k, salt) => { const v = Math.sin(k * 127.1 + salt * 311.7 + opt.seed * 74.7) * 43758.5453; return v - Math.floor(v); };
  const wrap = (k, n) => ((k % n) + n) % n;
  let orderKey = '', order = [];
  const shapes = () => {
    const list = Array.isArray(opt.shapes) && opt.shapes.length ? opt.shapes : SPRITZ_SHAPES, key = list.join() + opt.seed;
    if (key !== orderKey) {
      orderKey = key;
      order = opt.seed === 1 ? list : list.map((s, i) => [pick(i, 9), s]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
    }
    return order;
  };

  // Works out where every shape is right now: [number, x, y, radius, lean]
  const arrange = () => {
    const R = Math.min(Math.min(W, H) * 0.24, 190) * opt.size, run = t * opt.flow * 26, out = [];
    if (R < 1) return out;
    if (opt.layout === 'solo') return [[0, W / 2, H / 2, Math.min(W, H) * 0.36 * opt.size, 0]];
    if (opt.layout === 'frame') {
      const round = 2 * (W + H), n = Math.max(4, Math.round(round / (R * 1.65)));
      for (let k = 0; k < n; k++) {
        let s = wrap(k / n * round + run, round), x, y;
        if (s < W) { x = s; y = 0; } else if ((s -= W) < H) { x = W; y = s; } else if ((s -= H) < W) { x = W - s; y = H; } else { x = 0; y = H - (s - W); }
        out.push([k, x, y, R * (0.8 + pick(k, 1) * 0.35), 1]);
      }
      return out;
    }
    const many = opt.layout === 'scatter', gap = R * (many ? 2.05 : 1.62), wide = many ? gap : R * 1.9;
    const cols = many ? Math.ceil(W / wide) + 1 : Math.max(1, Math.round(opt.columns));
    for (let c = 0; c < cols; c++) {
      const shift = run * (many ? 0.7 + pick(c, 5) * 0.6 : 1 - c * 0.22) + c * gap * 0.55; // columns pass at their own pace
      const first = Math.floor((shift - R * 1.6) / gap), end = Math.ceil((shift + H + R * 1.6) / gap);
      for (let i = first; i <= end; i++) {
        const k = i + c * 7;
        const jx = many ? (pick(k, c + 20) - 0.5) * gap * 0.5 : (pick(k, 2) - 0.5) * R * 0.3, jy = many ? (pick(k, c + 40) - 0.5) * gap * 0.4 : 0;
        const r = R * (many ? 0.5 + pick(k, c + 60) * 0.45 : 0.92 + pick(k, 1) * 0.2);
        out.push([k, (many ? c * wide : opt.x * W - c * wide) + jx, i * gap - shift + jy, r, 1]);
      }
    }
    return out;
  };

  // Rain: each drop lands on a shape and sends a ring out through the powder.
  const LIFE = 3.6, REACH = 95, D = new Float32Array(24);
  let drops = [], nextDrop = 0;
  const rain = step => {
    drops = drops.filter(d => (d.age += step) < LIFE);
    if ((nextDrop -= step) > 0) return;
    nextDrop = opt.beat * (0.7 + Math.random() * 0.6); // never quite regular
    const seen = arrange().filter(([, x, y]) => x > 0 && x < W && y > 0 && y < H);
    if (!seen.length) return;
    const [, x, y, r] = seen[Math.random() * seen.length | 0];
    drops.push({ x: x + (Math.random() - 0.5) * r, y: y + (Math.random() - 0.5) * r, age: 0 });
    if (drops.length > 6) drops.shift();
  };

  const render = () => {
    const w = canvas.width, h = canvas.height, k = 0.6; // the spray hides the edges, so a small picture is enough
    const cols = Array.isArray(opt.palette) && opt.palette.length ? opt.palette : SPRITZ_PALETTES[opt.palette] || SPRITZ_PALETTES.candy;
    const fw = Math.max(1, Math.ceil(W * k)), fh = Math.max(1, Math.ceil(H * k)), list = shapes();
    if (flat.width !== fw || flat.height !== fh) { flat.width = fw; flat.height = fh; }
    fctx.setTransform(1, 0, 0, 1, 0, 0); fctx.globalCompositeOperation = 'source-over'; fctx.clearRect(0, 0, fw, fh);
    fctx.globalCompositeOperation = opt.blend === 'normal' ? 'source-over' : opt.blend;
    for (const [n, x, y, r, lean] of arrange()) {
      const a = (lean * (pick(n, 3) - 0.5) * 0.7) + opt.sway * 0.22 * Math.sin(t * 0.5 + n * 1.9), s = r * k * (fw / (W * k));
      const cos = Math.cos(a) * s, sin = Math.sin(a) * s, bob = opt.sway * r * 0.07 * Math.sin(t * 0.37 + n * 2.3);
      fctx.setTransform(cos, sin, -sin, cos, (x + bob) * fw / W, y * fh / H);
      fctx.fillStyle = cols[wrap(n, cols.length)];
      fctx.fill(spritzPath(list[wrap(n, list.length)]));
    }
    ctx.clearRect(0, 0, w, h);
    if (stage.ready) {
      D.fill(0);
      drops.forEach((d, i) => { const q = d.age / LIFE, rise = Math.min(1, d.age / 0.4); D.set([d.x, d.y, d.age * REACH, opt.pulse * rise * Math.pow(1 - q, 1.3)], i * 4); });
      const scale = Math.min(1, Math.max(0.35, Math.min(W, H) / 700)); // finer spray on small canvases
      stage.draw(flat, ctx, w, h, {
        unit: dpr, cell: Math.max(1, Math.round(opt.grit * dpr * Math.max(0.7, scale))), spread: opt.spread * 36 * scale, grain: opt.grain,
        pulse: opt.pulse > 0 ? 1 : 0, frame: opt.seed % 50, drops4: D, wind: [px, py, gust]
      });
    } else ctx.drawImage(flat, 0, 0, w, h); // no WebGL: the same shapes, without the spray
    if (opt.paper) { ctx.globalCompositeOperation = 'destination-over'; ctx.fillStyle = opt.paper; ctx.fillRect(0, 0, w, h); ctx.globalCompositeOperation = 'source-over'; }
  };

  const draw = now => {
    raf = requestAnimationFrame(draw);
    if (!visible || !W || !H) { last = now; return; }
    if (now - shown < 1000 / Math.max(1, opt.fps) - 4 && !dirty) return;
    const dt = Math.min((now - last) / 1000 || 0, 0.1); last = shown = now;
    const raining = opt.pulse > 0 && opt.beat > 0, moving = running && opt.speed > 0 && (raining || opt.flow !== 0 || opt.sway > 0);
    const goal = near ? opt.blow : 0, blowing = Math.abs(goal - gust) > 0.004 || gust > 0.004 && Math.abs(mx - px) + Math.abs(my - py) > 0.5;
    if (!moving && !blowing && !dirty) return; // nothing changed, keep the last frame
    dirty = false;
    if (moving) {
      const step = dt * opt.speed * (reduce ? 0.15 : 1);
      t += step;
      if (raining) rain(step);
    }
    if (!raining) drops = [];
    gust += (goal - gust) * (goal > gust ? 0.14 : 0.06);
    px += (mx - px) * 0.2; py += (my - py) * 0.2;
    render();
  };
  raf = requestAnimationFrame(draw);

  return {
    set(next) {
      const sharp = opt.resolution;
      Object.assign(opt, next);
      if (opt.resolution !== sharp) fit();
      dirty = true;
    },
    pause() { running = false; },
    play() { running = true; },
    get paused() { return !running; },
    destroy() {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      removeEventListener('pointermove', onMove); document.removeEventListener('pointerleave', onLeave);
    }
  };
}
