/* eslint-disable -- vendored as-is from the UI library */
// Flare, from the UI library. Dependency-free.

/**
 * Flare — prismatic light leaks on scratched film, for web backgrounds.
 * Dependency-free, WebGL drawn onto a 2D canvas. See README.md for options and framework examples.
 */
// [base, haze, cool fringe, core, warm fringe]
const FLARE_PALETTES = {
  prism:  ['#07080c', '#465468', '#1f6fe8', '#fffaf0', '#ff8a4c'],
  ember:  ['#0c0605', '#5e3a30', '#e0263c', '#fff1d8', '#ffb02e'],
  aurora: ['#04090b', '#2c5a58', '#6a3cf0', '#f0fff8', '#2fe0a0'],
  orchid: ['#0a0610', '#56406e', '#3f5bff', '#fff2fb', '#ff4fa3'],
};

// Where the lights sit. [x, y, length, width, angle, power, tail]
// x and y are fractions of the canvas (y down); length and width are fractions of its average side.
// A tail of 0 makes window panes instead of a streak.
const FLARE_LAYOUTS = {
  sweep: [
    [0.68, 0.68, 0.145, 0.130, 8, 3.4, 3.6],
    [0.95, 0.40, 0.110, 0.034, 16, 1.8, 3.0],
    [0.55, 0.22, 0.080, 0.036, -24, 1.7, 1.2],
    [0.57, 0.33, 0.085, 0.026, -16, 1.4, 1.4],
    [0.30, 0.20, 0.074, 0.032, 14, 2.2, 1.8],
    [0.40, 0.50, 0.052, 0.026, -34, 2.2, 0.8],
    [0.85, 0.15, 0.062, 0.095, -8, 2.8, 0],
  ],
  window: [
    [0.68, 0.40, 0.140, 0.230, -14, 2.6, 0],
    [0.42, 0.70, 0.110, 0.040, -18, 1.8, 2.6],
    [0.88, 0.80, 0.090, 0.050, 12, 2.0, 1.6],
    [0.28, 0.24, 0.060, 0.026, -26, 1.6, 1.2],
  ],
  halo: [
    [0.66, 0.50, 0.200, 0.190, 0, 3.0, 1.2],
    [0.36, 0.34, 0.075, 0.070, 30, 1.5, 0.8],
    [0.24, 0.24, 0.036, 0.034, 30, 1.3, 0.8],
    [0.90, 0.72, 0.055, 0.050, 30, 1.6, 0.8],
  ],
};

const FLARE_NOISE = `precision highp float;
uniform vec2 size;uniform sampler2D cells4;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 hash2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
// each texel holds a random value and those of its three neighbours, so one read is enough
float noise(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);vec4 c=texture2D(cells4,(i+.5)/256.);
  return mix(mix(c.x,c.y,f.x),mix(c.z,c.w,f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s/.9375;}`;
const FLARE_SHADERS = {
  light: FLARE_NOISE + `
uniform vec4 lightA4[8],lightB4[8];
uniform vec3 base,haze,cool,core,warm;
uniform float time,frame,spread,soft,glow,mist,grain,count;
float lamp(vec2 p,vec4 a,vec4 b){
  vec2 q=p-a.xy;q=vec2(q.x*b.x+q.y*b.y,q.y*b.x-q.x*b.y)/a.zw;
  if(b.w<=0.){ // window panes: a leaning box cut by bars
    q.x+=q.y*.3;q.x*=1.+q.y*.18;
    float e=.12+soft*.4,s=q.y*1.5;
    float box=smoothstep(1.+e,1.-e,abs(q.x))*smoothstep(1.+e*.6,1.-e*.6,abs(q.y));
    return b.z*box*(.55+.45*q.x)*mix(.06,1.,smoothstep(.015,.1+soft*.3,.5-abs(fract(s)-.5)));
  }
  float d=dot(q,q),body=exp(-pow(d,mix(2.4,.8,soft)));
  float tail=q.x<0.?exp(q.x/b.w)*(1.-exp(q.x*1.6)):0.,w=q.y/(1.-q.x*.16);
  return b.z*body+mist*tail*exp(-w*w)*1.15; // a bright head with a long pale trail
}
void main(){
  vec2 px=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y);float S=sqrt(size.x*size.y);
  vec2 p=px/S;
  // the light passes through uneven glass, so its edges are never quite regular
  p+=(vec2(noise(p*5.+time*.11),noise(p*5.+40.-time*.09))-.5)*.085+(vec2(noise(p*13.+time*.07),noise(p*13.+80.))-.5)*.012;
  float a=0.,c=0.;
  for(int i=0;i<8;i++){
    if(float(i)>=count)break;
    vec4 A=lightA4[i],B=lightB4[i];
    vec2 off=vec2(.75,-.62)*min(A.z,A.w)*spread*(B.w<=0.?.2:1.);
    a+=lamp(p+off,A,B);c+=lamp(p-off,A,B); // blue and orange land in slightly different places
  }
  a=1.-exp(-a*glow);c=1.-exp(-c*glow);
  float both=min(a,c);
  float fog=fbm(p*1.7+vec2(time*.03,0.))*fbm(p*2.6-time*.02+5.);
  vec3 col=base+haze*mist*(fog*.75+.25*both);
  vec3 lit=core*both*both+mix(haze,core,both*both)*both*(1.-both)*1.25+cool*max(a-c,0.)*1.15+warm*max(c-a,0.)*1.15;
  col=1.-(1.-col)*(1.-clamp(lit,0.,1.));
  float g=hash(px+mod(frame,64.)*17.)+hash(px*.5+mod(frame,64.)*31.)-1.;
  col+=g*grain*(.045+.1*sqrt(dot(col,vec3(.33))));
  gl_FragColor=vec4(col,1.);
}`,
  film: FLARE_NOISE + `
uniform float unit,dust,edges,seed;
float specks(vec2 p,float cell,float odds,float r){
  vec2 g=p/cell,i=floor(g);vec2 h=hash2(i+seed);
  float on=step(1.-odds,hash(i*1.7+seed+3.)),d=length((fract(g)-.2-.6*h)*cell);
  return on*smoothstep(r,r*.35,d);
}
void main(){
  vec2 p=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y)/unit;vec2 full=size/unit;
  float cloud=smoothstep(.35,.8,fbm(p/170.+seed));
  float k=dust*(specks(p,6.,.1+.4*cloud,.8)*.6+specks(p+50.,19.,.25,1.1)*.9+specks(p+90.,100.,.3,2.1));
  // worn borders: a broken bright line a little way in, with chips and powder around it
  vec2 e=min(p,full-p);vec2 side=step(p,full*.5);
  for(int i=0;i<2;i++){
    float d=i==0?e.x:e.y,along=i==0?p.y:p.x,s=(i==0?side.x:side.y+4.)+seed;
    float wob=(noise(vec2(along/60.,s))-.5)*14.+(noise(vec2(along/9.,s))-.5)*5.;
    float x=d-13.-wob,wear=fbm(vec2(along/90.+s*9.,s*3.));
    float amount=smoothstep(.36,.68,wear)*(i==0?1.:.6);
    float rough=fbm(vec2(d/5.,along/11.)+s*20.);
    float line=smoothstep(.5,.62,rough+.22*amount-abs(x)/(3.+16.*amount*amount));
    float powder=step(.9-.18*amount,hash(floor(p/1.2)+s))*exp(-abs(x)/14.)*amount;
    k=max(k,edges*max(line*(.55+.45*noise(p/3.)),powder*.7));
    k=max(k,edges*.7*smoothstep(1.3,.2,abs(d-5.-wob*.25))*smoothstep(.45,.75,noise(vec2(along/26.,s+8.)))*(i==0?1.:.3));
  }
  gl_FragColor=vec4(vec3(.93,.91,.87)*clamp(k,0.,1.),1.);
}`,
};

// One WebGL context is shared by every instance on the page, because browsers only allow a few.
// Each instance draws on it in turn, then copies the picture to its own 2D canvas.
let flareShared = null;
const flareStage = () => {
  if (flareShared) return flareShared;
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1;
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
  const stage = { canvas, gl, programs: {}, ready: !!gl, version: 0 };
  if (gl) {
    const compile = source => {
      const program = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'], [gl.FRAGMENT_SHADER, source]]) {
        const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(program, s);
      }
      gl.bindAttribLocation(program, 0, 'a'); gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('Flare: ' + gl.getProgramInfoLog(program));
      const at = {};
      return { program, at: name => name in at ? at[name] : at[name] = gl.getUniformLocation(program, name) };
    };
    const build = () => {
      for (const name in FLARE_SHADERS) stage.programs[name] = compile(FLARE_SHADERS[name]);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      const n = 256, value = new Uint8Array(n * n), texels = new Uint8Array(n * n * 4);
      let s = 20261; // a fixed start, so a seed looks the same on every visit
      for (let i = 0; i < n * n; i++) value[i] = (s = (s * 1103515245 + 12345) & 0x7fffffff) >> 16;
      for (let y = 0, o = 0; y < n; y++) for (let x = 0; x < n; x++) for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]])
        texels[o++] = value[(y + j) % n * n + (x + i) % n];
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, texels);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      stage.ready = true; stage.version++;
    };
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); stage.ready = false; });
    canvas.addEventListener('webglcontextrestored', build);
    build();
  }
  // Runs one shader and leaves the picture on target. Uniforms are numbers or arrays.
  stage.draw = (name, target, w, h, uniforms) => {
    if (canvas.width < w || canvas.height < h) { canvas.width = Math.max(canvas.width, w); canvas.height = Math.max(canvas.height, h); }
    const { program, at } = stage.programs[name];
    gl.useProgram(program); gl.viewport(0, 0, w, h);
    gl.uniform2f(at('size'), w, h);
    for (const key in uniforms) {
      const v = uniforms[key];
      if (typeof v === 'number') gl.uniform1f(at(key), v);
      else if (key.endsWith('4')) gl.uniform4fv(at(key), v);
      else if (v.length === 2) gl.uniform2fv(at(key), v);
      else gl.uniform3fv(at(key), v);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    target.drawImage(canvas, 0, canvas.height - h, w, h, 0, 0, w, h);
  };
  return flareShared = stage;
};

const flareRgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);

export function createFlare(canvas, options = {}) {
  const opt = Object.assign({
    layout: 'sweep',    // 'sweep' | 'window' | 'halo', or your own list of lights
    palette: 'prism',   // a built-in name, or [base, haze, cool, core, warm] colours
    spread: 0.32,       // how far the colours split apart (0–1)
    blur: 0.5,          // softness of the lights (0–1)
    glow: 1,            // brightness of the lights (0–2)
    haze: 0.6,          // mist and light trails (0–1)
    grain: 0.5,         // film grain (0–1)
    scratches: 0.6,     // hairline scratches (0–1)
    dust: 0.5,          // specks of dust (0–1)
    edges: 0.7,         // worn film borders (0–1)
    flicker: 0.3,       // projector flicker and jitter (0–1)
    speed: 0.6,         // animation speed
    drift: 0.5,         // how far the lights wander (0–1)
    size: 1,            // size of the lights
    seed: 1,            // change it for a different set of scratches
    fps: 24,            // frames per second, like film
    resolution: 1.5,    // highest pixel ratio to draw at
    mode: 'full',       // 'full' | 'light' | 'film'
    follow: true        // the lights lean toward the pointer
  }, options);
  const ctx = canvas.getContext('2d'), stage = flareStage();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, dpr = 1, t = opt.seed * 7.31 % 60, last = 0, shown = 0, raf = 0;
  let visible = true, running = true, dirty = true, mx = 0, my = 0, px = 0, py = 0, frame = 0, filmKey = '';

  const fit = () => {
    W = canvas.clientWidth; H = canvas.clientHeight;
    dpr = Math.min(devicePixelRatio || 1, Math.max(0.25, opt.resolution));
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    dirty = true;
  };
  const ro = new ResizeObserver(fit); ro.observe(canvas); fit();
  const io = new IntersectionObserver(e => { visible = e[e.length - 1].isIntersecting; }); io.observe(canvas);
  const film = document.createElement('canvas'), fctx = film.getContext('2d');
  const onMove = e => {
    if (!opt.follow) return;
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    mx = Math.max(-1, Math.min(1, (e.clientX - r.left) / r.width - 0.5));
    my = Math.max(-1, Math.min(1, (e.clientY - r.top) / r.height - 0.5));
  };
  addEventListener('pointermove', onMove);

  // Dust, borders and scratches are drawn once, and again only when they change.
  const develop = () => {
    const key = [canvas.width, canvas.height, opt.scratches, opt.dust, opt.edges, opt.seed, stage.version].join();
    if (key === filmKey) return;
    filmKey = key;
    film.width = canvas.width; film.height = canvas.height;
    const unit = dpr * Math.max(0.55, Math.min(1.15, Math.sqrt(W * H) / 900));
    stage.draw('film', fctx, film.width, film.height, { unit, dust: opt.dust, edges: opt.edges, seed: opt.seed % 97 });
    let s = (opt.seed * 7919 + 17) & 0x7fffffff;
    const random = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    const w = film.width, h = film.height, long = Math.sqrt(w * h);
    fctx.globalCompositeOperation = 'lighter'; fctx.lineCap = 'round';
    const bundles = Math.round(opt.scratches * 14);
    for (let i = 0; i < bundles; i++) { // scratches come in bundles that share a direction
      const x = random() * w, y = random() * h, a = 0.75 + random() * 0.45, flip = random() < 0.25 ? -1 : 1, len = long * (0.18 + random() * 0.4);
      for (let j = 0, n = 2 + random() * 8 | 0; j < n; j++) {
        const b = a + (random() - 0.5) * 0.12, l = len * (0.3 + random() * 0.7), sx = x + (random() - 0.5) * 60 * unit, sy = y + (random() - 0.5) * 60 * unit;
        const bow = (random() - 0.5) * l * 0.06, ex = sx + Math.cos(b) * l * flip, ey = sy + Math.sin(b) * l;
        const fade = fctx.createLinearGradient(sx, sy, ex, ey), k = 0.2 + random() * 0.55;
        fade.addColorStop(0, 'rgba(235,232,225,0)'); fade.addColorStop(0.2 + random() * 0.5, `rgba(235,232,225,${k})`); fade.addColorStop(1, 'rgba(235,232,225,0)');
        fctx.strokeStyle = fade; fctx.lineWidth = unit * (0.4 + random() * 0.6);
        fctx.beginPath(); fctx.moveTo(sx, sy); fctx.quadraticCurveTo((sx + ex) / 2 + bow, (sy + ey) / 2 - bow, ex, ey); fctx.stroke();
      }
    }
    fctx.globalCompositeOperation = 'source-over';
  };

  const A = new Float32Array(32), B = new Float32Array(32);
  const render = () => {
    const w = canvas.width, h = canvas.height;
    const cols = (Array.isArray(opt.palette) ? opt.palette : FLARE_PALETTES[opt.palette] || FLARE_PALETTES.prism);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    if (!stage.ready) { ctx.fillStyle = cols[0]; ctx.fillRect(0, 0, w, h); return; } // no WebGL: a plain dark ground
    const lights = (Array.isArray(opt.layout) ? opt.layout : FLARE_LAYOUTS[opt.layout] || FLARE_LAYOUTS.sweep).slice(0, 8);
    const S = Math.sqrt(W * H), d = opt.drift;
    lights.forEach(([x, y, len, wid, angle, power, tail], i) => {
      const near = 0.5 + wid * 4; // bigger lights feel closer, so they move more
      A[i * 4] = (x * W + S * (d * 0.05 * Math.sin(t * 0.31 + i * 2.1) + px * 0.09 * near)) / S;
      A[i * 4 + 1] = (y * H + S * (d * 0.035 * Math.cos(t * 0.26 + i * 1.7) + py * 0.09 * near)) / S;
      A[i * 4 + 2] = len * opt.size * (1 + d * 0.24 * Math.sin(t * 0.37 + i * 1.3));
      A[i * 4 + 3] = wid * opt.size * (1 + d * 0.2 * Math.sin(t * 0.29 + i * 2.7));
      const a = (angle + d * 9 * Math.sin(t * 0.21 + i)) * Math.PI / 180;
      B[i * 4] = -Math.cos(a); B[i * 4 + 1] = Math.sin(a); // tails trail to the right
      B[i * 4 + 2] = power * (1 + d * 0.3 * Math.sin(t * 0.43 + i * 3.3));
      B[i * 4 + 3] = tail;
    });
    const live = running && !reduce ? opt.flicker : 0, shake = () => (Math.random() - 0.5) * live;
    if (opt.mode !== 'film') {
      const [base, haze, cool, core, warm] = cols.map(flareRgb);
      stage.draw('light', ctx, w, h, {
        lightA4: A, lightB4: B, count: lights.length, base, haze, cool, core, warm, time: t, frame,
        spread: opt.spread, soft: Math.max(0, Math.min(1, opt.blur)), glow: opt.glow * (1 + shake() * 0.12), mist: opt.haze, grain: opt.grain
      });
    } else { ctx.fillStyle = cols[0]; ctx.fillRect(0, 0, w, h); }
    if (opt.mode !== 'light') {
      develop();
      ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.9 + shake() * 0.2;
      ctx.drawImage(film, shake() * 2.4 * dpr, shake() * 2.4 * dpr);
      if (live && Math.random() < live * 0.5) { // a stray fleck that lasts a single frame
        ctx.fillStyle = '#e8e4da'; ctx.beginPath();
        ctx.ellipse(Math.random() * w, Math.random() * h, dpr * (0.8 + Math.random() * 2), dpr * (0.6 + Math.random()), Math.random() * 3, 0, 7); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }
  };

  const draw = now => {
    raf = requestAnimationFrame(draw);
    if (!visible || !W || !H) { last = now; return; }
    if (now - shown < 1000 / Math.max(1, opt.fps) - 4 && !dirty) return;
    const dt = Math.min((now - last) / 1000 || 0, 0.1); last = shown = now;
    const tx = opt.follow ? mx : 0, ty = opt.follow ? my : 0;
    const leaning = Math.abs(tx - px) + Math.abs(ty - py) > 0.002;
    if (!running && !leaning && !dirty) return; // nothing changed, keep the last frame
    dirty = false;
    if (running) { t += dt * opt.speed * (reduce ? 0.15 : 1); if (!reduce) frame++; }
    px += (tx - px) * 0.1; py += (ty - py) * 0.1;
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
      removeEventListener('pointermove', onMove);
    }
  };
}
