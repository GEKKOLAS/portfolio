/* eslint-disable -- vendored as-is from the UI library */
// Nero, from the UI library. Dependency-free.

/**
 * Nero — a black sun with a ring of dark fire around it, made to sit behind a profile.
 * Dependency-free, WebGL drawn onto a 2D canvas. See README.md for options and framework examples.
 */
// [dark, deep, fire, hottest, specks, dry brush]
const NERO_PALETTES = {
  blood: ['#020101', '#2a0303', '#a8120c', '#ee3a22', '#cfc4bd', '#3f3b3a'],
  rust: ['#030201', '#2b1003', '#a8480f', '#f59a3c', '#e2d3bd', '#413b35'],
  royal: ['#020208', '#0d0a35', '#3a2bb8', '#8f8cff', '#d2d2ea', '#3a3a48'],
  ash: ['#020202', '#171616', '#66615d', '#d6cec5', '#ffffff', '#3c3a39']
};

const NERO_SHADER = `
precision highp float;
uniform vec2 size;uniform sampler2D cells4,loop4;
uniform vec3 inks[6];uniform vec4 drops4[4];uniform vec2 origin,spark,pull;
uniform float unit,time,seed,hole,glow,fire,brush,near,twist,smoke,stars,flare;
float mixed(vec4 c,vec2 f){return mix(mix(c.x,c.y,f.x),mix(c.z,c.w,f.x),f.y);}
float noise(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mixed(texture2D(cells4,(i+.5)/256.),f);}
// noise around a circle; x must run a multiple of 16 per turn
float turn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mixed(texture2D(loop4,(i+.5)/256.),f);}
void main(){
  vec2 px=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y),p=(px-origin)/unit;
  float wave=0.;
  for(int i=0;i<4;i++){vec4 d=drops4[i];if(d.w<=0.)continue;vec2 q=p-d.xy;float l=length(q)+1e-4,e=(l-d.z)/.055,k=exp(-e*e)*d.w;p-=q/l*k*.018;wave+=k;}
  // distances are measured in black suns: its edge is always at 1
  vec2 b=(p-pull*.05*exp(-dot(p,p)*3.))/hole;
  float r=length(b)+1e-4,a=atan(b.y,b.x)/6.2831853,lr=log(r),down=b.y/r,bend=(noise(b*1.5+seed)-.5)*.05,whirl=a+lr*.17*twist+bend;
  float s1=turn(vec2(whirl*16.-time*.07,lr*15.+seed*3.1)),s2=turn(vec2(whirl*48.-time*.21,lr*40.+seed*5.)),s3=turn(vec2((a+lr*.3*twist+bend)*16.-time*.12,lr*5.+seed)),s4=turn(vec2(whirl*64.-time*.25,lr*95.+4.));
  vec2 r1=vec2(.8*p.x+.6*p.y,.8*p.y-.6*p.x),r2=vec2(.6*p.x-.8*p.y,.6*p.y+.8*p.x);
  float dab=noise(r1*24.+seed)*.3+noise(r2*55.+7.)*.28+noise(r1*130.)*.24+noise(r2*310.)*.18,grit=s2*.4+s4*.28+dab*.42;
  float slow=.5+.5*sin(time*.4),rr=r+((s1-.5)*.2+(s2-.5)*.12+(dab-.5)*.2)*brush;
  float inner=smoothstep(.97,1.13,rr),band=exp(-pow(max(rr-1.2,0.)/(.34*glow*(1.+.35*down)),1.25));
  // one bright belt, then torn flakes further and further apart
  float heat=inner*band*(.42+1.15*s3)*(1.02+.06*slow+flare*.5);
  heat*=1.-.85*brush*smoothstep(.47,.68,grit)*smoothstep(1.05,1.75,r+(s1-.5)*.7);
  heat*=1.-.35*brush*smoothstep(.5,.7,s2*.6+s4*.4);
  float away=max(r-1.3,0.),flake=smoothstep(.55+away*.05,.68+away*.05,dab*.72+s1*.34);
  heat+=inner*flake*exp(-away*(1.15/glow))*(.3+.7*s3)*.8*brush;
  float rain=noise(vec2(p.x*44.,p.y*6.-time*.35+seed))*.55+noise(vec2(p.x*130.,p.y*15.-time*.7))*.45;
  heat+=smoothstep(.5,.72,rain*.55+dab*.55)*exp(-b.x*b.x*1.6)*smoothstep(1.5,2.1,b.y)*exp(-max(b.y-1.7,0.)*1.1)*.5*brush;
  heat*=fire;vec2 c=p-spark;heat+=near*exp(-dot(c,c)*14.)*.2*(.15+s1)*inner*(.3+dab);heat+=wave*(.22+.4*s1)*(.35+.65*inner);
  vec3 col=mix(inks[0],inks[1],smoothstep(.02,.34,heat));col=mix(col,inks[2],smoothstep(.24,.8,heat));col=mix(col,inks[3],smoothstep(.74,1.4,heat)*.9);
  // grey bristles sweeping round outside
  float dry=pow(s1,2.6)*.3*(.2+1.5*dab)+pow(s2,3.)*(.25+.75*s1)*.62+pow(s4,3.)*(.2+s1)*.5*(.4+dab);dry*=.55+.9*smoothstep(.35,.6,dab);
  col+=inks[5]*dry*brush*inner*smoothstep(1.3,2.3,r)*(1.-smoothstep(3.2,6.,r)*.5)*.95;
  // inside: folds of black smoke sinking towards nothing
  float fold=turn(vec2((a+lr*.42*twist)*16.+time*.1,lr*4.5+time*.16+seed)),edge=turn(vec2((a+lr*.3*twist)*32.+time*.07,lr*9.+time*.2)),lip=1.-inner,soot=smoothstep(.44,.72,fold*.68+edge*.34)*smoothstep(.36,.98,r)*lip;
  col+=(inks[5]*(.26+.95*pow(s4*.5+dab*.6,2.2))+inks[1]*.35*smoothstep(.7,1.,r))*soot*smoke;
  // and a few far specks caught in it
  vec2 cell=vec2((a+lr*.1*twist)*96.+time*.05,lr*19.+time*.09),id=floor(cell),at=cell-id-.5;id.x=mod(id.x,96.);float pick=noise(id*3.7+seed*11.),dot1=1.-smoothstep(.07,.2,length(at-vec2(pick-.5,noise(id+40.)-.5)*.5));
  col+=inks[4]*dot1*step(.72,pick)*lip*smoothstep(.42,.9,r)*(.25+.75*pow(.5+.5*sin(time*(.5+pick)+pick*90.),3.))*stars*.8;
  float weave=noise(px*.9)*.5+noise(px*vec2(1.7,.35))*.5;col*=.85+.3*weave;col+=(weave-.5)*.018*inner;
  vec2 v=px/size-.5;col*=1.-dot(v,v)*.8;
  gl_FragColor=vec4(col,1.);
}`;

// One WebGL context for every Nero on the page; browsers only allow a few
let neroShared = null;
const neroStage = () => {
  if (neroShared) return neroShared;
  const canvas = document.createElement('canvas'), stage = { ready: false, canvas };
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
  if (gl) {
    let program, spots;
    const build = () => {
      program = gl.createProgram(); spots = {};
      for (const [type, src] of [[gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'], [gl.FRAGMENT_SHADER, NERO_SHADER]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(program, s); }
      gl.bindAttribLocation(program, 0, 'a'); gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('Nero: ' + gl.getProgramInfoLog(program) + gl.getAttachedShaders(program).map(s => gl.getShaderInfoLog(s)).join(''));
      gl.useProgram(program); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      const n = 256, value = new Uint8Array(n * n), texels = new Uint8Array(n * n * 4); let s = 41893; // a fixed start, so a seed looks the same on every visit
      for (let i = 0; i < n * n; i++) value[i] = (s = (s * 1103515245 + 12345) & 0x7fffffff) >> 16;
      for (let y = 0, o = 0; y < n; y++) for (let x = 0; x < n; x++) for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) texels[o++] = value[(y + j) % n * n + (x + i) % n];
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, texels);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
      // the same noise again, but repeating every 16 steps sideways, so it can be bent into a circle
      for (let y = 0, o = 0; y < n; y++) for (let x = 0; x < n; x++) for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) texels[o++] = value[(y + j) % n * n + (x + i) % 16];
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, texels);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
      gl.uniform1i(gl.getUniformLocation(program, 'loop4'), 2); stage.ready = true;
    };
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); stage.ready = false; });
    canvas.addEventListener('webglcontextrestored', build); build();
    // Uniforms are numbers or arrays; names ending in 4 hold groups of four
    stage.draw = (target, w, h, uniforms) => {
      if (canvas.width < w || canvas.height < h) { canvas.width = Math.max(canvas.width, w); canvas.height = Math.max(canvas.height, h); }
      gl.viewport(0, 0, w, h);
      const at = k => k in spots ? spots[k] : spots[k] = gl.getUniformLocation(program, k); gl.uniform2f(at('size'), w, h);
      for (const k in uniforms) { const v = uniforms[k]; if (typeof v === 'number') gl.uniform1f(at(k), v); else if (k.endsWith('4')) gl.uniform4fv(at(k), v); else if (v.length === 2) gl.uniform2fv(at(k), v); else gl.uniform3fv(at(k), v); }
      gl.drawArrays(gl.TRIANGLES, 0, 3); target.drawImage(canvas, 0, canvas.height - h, w, h, 0, 0, w, h);
    };
  }
  return neroShared = stage;
};

const neroRgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
const neroHash = n => { const s = Math.sin(n * 89.3 + 4.1) * 43758.5453; return s - Math.floor(s); };

export function createNero(canvas, options = {}) {
  const opt = {
    palette: 'blood',  // blood, rust, royal, ash, or six '#rrggbb' colours
    x: 0.5, y: 0.42,   // middle of the black sun, as fractions of the canvas
    size: 1,           // size of the black sun
    around: null,      // an element or selector: the sun centres on it and opens wide enough for it
    glow: 1,           // how far the ring of fire reaches, 0.3–2
    fire: 1,           // how hard it burns, 0–1.5
    brush: 1,          // how rough and scratched the paint is, 0–1.5
    twist: 1,          // how tightly the strokes wind inwards, -2–2
    smoke: 0.8,        // folds of black smoke inside the rim, 0–1
    stars: 0.6,        // pale specks in the dark, 0–1
    embers: 1,         // sparks falling into the sun, 0–3
    pull: 0.6,         // how much the sun leans to the pointer, 0–1
    pulse: 0.5,        // rings of light, like drops on a pond, 0–1
    speed: 1, seed: 1, fps: 30, resolution: 1.5,
    ...options
  };
  const ctx = canvas.getContext('2d'), stage = neroStage(), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, D = new Float32Array(16);
  let W = 0, H = 0, dpr = 1, raf = 0, last = 0, shown = 0, t = 8, visible = true, running = true, dirty = true;
  let mouse = null, near = 0, sx = 0, sy = 0, lx = 0, ly = 0, flare = 0, rings = [], nextRing = 3;

  const fit = () => { W = canvas.clientWidth; H = canvas.clientHeight; dpr = Math.min(devicePixelRatio || 1, Math.max(0.25, opt.resolution)); const w = Math.round(W * dpr), h = Math.round(H * dpr); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } dirty = true; };
  const ro = new ResizeObserver(fit); ro.observe(canvas); fit();
  const io = new IntersectionObserver(e => { visible = e[e.length - 1].isIntersecting; }); io.observe(canvas);
  const scene = () => {
    const unit = Math.min(H, W * 1.3), el = typeof opt.around === 'string' ? document.querySelector(opt.around) : opt.around;
    if (el && el.getBoundingClientRect) { const a = el.getBoundingClientRect(), c = canvas.getBoundingClientRect(); if (a.width) return { unit, ox: a.left + a.width / 2 - c.left, oy: a.top + a.height / 2 - c.top, hole: Math.hypot(a.width, a.height) / 2 * 1.12 * opt.size / unit }; }
    return { unit, ox: W * opt.x, oy: H * opt.y, hole: 0.235 * opt.size };
  };
  const at = e => { const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, s = scene(); return x > 0 && y > 0 && x < r.width && y < r.height ? { x: (x - s.ox) / s.unit, y: (y - s.oy) / s.unit } : null; };
  const onMove = e => { mouse = at(e); };
  const onDown = e => { const p = at(e); if (!p) return; rings.push({ ...p, age: 0, k: 1 }); if (rings.length > 4) rings.shift(); flare = 1; };
  const onLeave = () => { mouse = null; };
  addEventListener('pointermove', onMove); addEventListener('pointerdown', onDown); document.addEventListener('pointerleave', onLeave);
  const R = n => neroHash(n + opt.seed * 23.9);

  const render = () => {
    const w = canvas.width, h = canvas.height, base = NERO_PALETTES.blood, pal = Array.isArray(opt.palette) ? base.map((c, i) => opt.palette[i] || c) : NERO_PALETTES[opt.palette] || base;
    if (!stage.ready) { ctx.fillStyle = pal[0]; ctx.fillRect(0, 0, w, h); return; } // no WebGL: a plain dark ground
    const s = scene(); D.fill(0); rings.forEach((r, i) => D.set([r.x, r.y, r.age * 0.28, Math.min(1, r.age / 0.2) * Math.pow(1 - r.age / 3.4, 1.5) * r.k], i * 4));
    stage.draw(ctx, w, h, { inks: pal.slice(0, 6).flatMap(neroRgb), drops4: D, origin: [s.ox * dpr, s.oy * dpr], spark: [sx, sy], pull: [lx, ly], unit: s.unit * dpr, time: t, seed: opt.seed % 97, hole: Math.max(0.01, s.hole), glow: Math.max(0.1, opt.glow), fire: opt.fire, brush: opt.brush, near, twist: opt.twist, smoke: opt.smoke, stars: opt.stars, flare });
    // sparks spiralling down to the rim
    const n = Math.round(70 * opt.embers), u = s.unit * dpr, k0 = s.hole; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) { const life = 8 + 10 * R(i + 900), q = t / life + R(i + 950), k = q % 1, id = i * 13 + Math.floor(q) * 7, r = k0 * (1.12 + (0.5 + 2.6 * R(id)) * Math.pow(1 - k, 1.6)), way = opt.twist < 0 ? -1 : 1, a = R(id + 1) * 6.283 + way * (k * 1.8 + k * k * 1.9), b = a - way * (0.015 + 0.06 * k); ctx.globalAlpha = Math.sin(k * Math.PI) * (0.25 + 0.6 * Math.abs(Math.sin(t * (1.2 + R(i)) + i))); ctx.strokeStyle = i % 4 ? pal[2] : pal[3]; ctx.lineWidth = (0.001 + 0.0024 * R(id + 2) ** 3) * u; ctx.beginPath(); ctx.moveTo(s.ox * dpr + Math.cos(a) * r * u, s.oy * dpr + Math.sin(a) * r * u); ctx.lineTo(s.ox * dpr + Math.cos(b) * r * 1.006 * u, s.oy * dpr + Math.sin(b) * r * 1.006 * u); ctx.stroke(); }
    ctx.restore();
  };

  const draw = now => {
    raf = requestAnimationFrame(draw);
    if (!visible || !W || !H) { last = now; return; }
    if (now - shown < 1000 / Math.max(1, opt.fps) - 4 && !dirty) return;
    const dt = Math.min((now - last) / 1000 || 0, 0.1), moving = running && opt.speed > 0; last = shown = now;
    if (!moving && !dirty) return; // nothing changed, keep the last frame
    dirty = false;
    if (moving) {
      const s = dt * opt.speed * (reduce ? 0.15 : 1), quick = 1 - Math.exp(-s * 3), far = mouse ? Math.max(0.4, Math.hypot(mouse.x, mouse.y)) : 1; t += s;
      lx += ((mouse ? mouse.x / far * opt.pull : 0) - lx) * quick; ly += ((mouse ? mouse.y / far * opt.pull : 0) - ly) * quick; near += ((mouse ? 1 : 0) - near) * quick; if (mouse) { sx += (mouse.x - sx) * quick; sy += (mouse.y - sy) * quick; }
      flare = Math.max(0, flare - s * 0.5); for (const r of rings) r.age += s; rings = rings.filter(r => r.age < 3.4);
      if (opt.pulse > 0 && (nextRing -= s) < 0) { nextRing = 9 - opt.pulse * 4 + R(t) * 3; rings.push({ x: 0, y: 0, age: 0.7, k: opt.pulse * 0.7 }); if (rings.length > 4) rings.shift(); }
    }
    render();
  };
  raf = requestAnimationFrame(draw);

  return {
    set(next) { const sharp = opt.resolution; Object.assign(opt, next); if (opt.resolution !== sharp) fit(); dirty = true; },
    pause() { running = false; },
    play() { running = true; },
    get paused() { return !running; },
    destroy() {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      removeEventListener('pointermove', onMove); removeEventListener('pointerdown', onDown); document.removeEventListener('pointerleave', onLeave);
    }
  };
}
