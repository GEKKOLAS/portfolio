/* eslint-disable -- vendored as-is from the UI library */
// Petri, from the UI library. Dependency-free.

/**
 * Petri — living cells in false colour, for web backgrounds.
 * Dependency-free, WebGL drawn onto a 2D canvas. See README.md for options and framework examples.
 */
// From cold to hot: [shade, cool, violet, rim, hot, core, light]
const PETRI_PALETTES = {
  fever:  ['#2f86a3', '#46a9d6', '#8d4bb4', '#dd2446', '#ea3d17', '#e96f1c', '#f8bfd0'],
  acid:   ['#1f7f5c', '#4fcf8d', '#2f6fd0', '#5a1fc4', '#e83fa8', '#ff7fc0', '#fff3a8'],
  reef:   ['#b8553f', '#f08a6c', '#e0a040', '#0f6f78', '#11929a', '#1fb8b0', '#eafff2'],
  midnight: ['#080a1c', '#12183a', '#34207a', '#c4207a', '#e8452f', '#f59a2c', '#fff0c4'],
};

const PETRI_SHADERS = {
  dish: `#extension GL_OES_standard_derivatives : enable
precision highp float;
uniform vec2 size;uniform sampler2D cells4;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 hash2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
// each texel holds a random value and those of its three neighbours, so one read is enough
float noise(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);vec4 c=texture2D(cells4,(i+.5)/256.);
  return mix(mix(c.x,c.y,f.x),mix(c.z,c.w,f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s/.9375;}
uniform vec3 inks[7];uniform vec4 drops4[6];uniform vec3 touch;
uniform float unit,time,warmth,cells,strata,gloss,soft,grain,frame,seed;
// The nearest two cell centres: distance to the wall between them, distance to the centre, and the cell's own number.
vec3 tissue(vec2 p){
  vec2 i=floor(p),f=p-i,near=vec2(0.);float a=9.,id=0.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec2 g=vec2(x,y),h=hash2(i+g+seed),c=g+.5+.38*sin(time*.35+6.28*h)-f;float d=dot(c,c);
    if(d<a){a=d;near=c;id=h.x;}
  }
  float wall=9.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec2 g=vec2(x,y),h=hash2(i+g+seed),c=g+.5+.38*sin(time*.35+6.28*h)-f,e=c-near;
    if(dot(e,e)>.0001){float d=dot(.5*(c+near),normalize(e));float k=max(.16-abs(wall-d),0.)/.16;wall=min(wall,d)-k*k*.04;} // rounded corners
  }
  return vec3(wall,sqrt(a),id);
}
void main(){
  vec2 p=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y)/unit;float ripple=0.;
  for(int i=0;i<6;i++){ // drops on a pond: x, y, how far the ring has spread, how strong it still is
    vec4 d=drops4[i];if(d.w<=0.)continue;
    vec2 q=p-d.xy;float r=length(q),w=(r-d.z)/.11;
    if(abs(w)<2.4){float k=d.w*exp(-w*w)*cos(w*4.);p-=q/max(r,.01)*k*.05;ripple+=k;}
  }
  vec2 off=p-touch.xy;float hand=touch.z*exp(-dot(off,off)*9.);
  p+=seed*3.17;
  vec2 w=vec2(fbm(p*.9+vec2(0.,time*.05)),fbm(p*.9+vec2(27.,-time*.04)))-.5;
  vec2 q=p+w*.95;
  float isle=fbm(q*.95+vec2(time*.03,4.)),fine=fbm(q*3.6+w*2.+9.);
  // layers that slump down the slopes, like torn paper
  vec2 g=vec2(q.x*5.+w.y*7.,q.y*1.6+w.x*4.);float tear=noise(g)*.6+noise(g*2.6+3.)*.4;
  vec3 c=tissue(q*2.1*cells+w*.5);
  float round_=smoothstep(.0,.34,c.x);
  float heat=(isle-.5)*5.4+warmth*1.6+.12+hand*1.25+ripple*.22;
  float slope=smoothstep(-.75,.05,heat)*smoothstep(1.2,.45,heat);
  heat+=(tear-.5)*strata*2.1*slope+(fine-.5)*.34;
  heat+=(c.z-.62)*.42*round_*smoothstep(.5,-.3,heat); // some cells run a little warmer than others
  float nucleus=step(.62,c.z)*smoothstep(.30,.2,c.y+(fine-.5)*.12);
  heat+=nucleus*.62*smoothstep(.45,-.2,heat);

  // cold side: cells with a double wall, a dark line and a warm one
  float open=smoothstep(.42,.1,heat),line=c.x+(fine-.5)*.05;
  float wall=smoothstep(.05,.014,line-.02*noise(q*1.7+11.)),edge=smoothstep(.028,.0,abs(line-.066-.018*sin(c.z*40.)))*smoothstep(.35,.62,noise(q*2.3+20.));
  vec3 cold=mix(inks[1],mix(inks[1],vec3(1.),.14),round_*smoothstep(.3,.75,fine));
  cold=mix(cold,inks[0],wall*.62+smoothstep(.56,.72,fbm(q*2.2+40.))*.7*round_);

  // from cool to hot through violet, with a thin burning rim
  float s=.02+soft*.09,wide=.16+.3*noise(q*1.3+60.);
  vec3 col=mix(cold,mix(inks[2],inks[1],.25*fine),smoothstep(-s,s*1.4,heat-.3+wide*.5));
  col=mix(col,mix(inks[2],inks[3],.35),smoothstep(-s,s,heat-.3)*.8);
  float rim=smoothstep(-s,s*.6,heat-.4);
  col=mix(col,inks[3],rim);
  col=mix(col,inks[3],edge*open*.95);
  // torn edges glow where one layer lies over the next
  float step_=abs(fract(tear*5.+isle*3.)-.5);
  col=mix(col,inks[3],smoothstep(.15,.08,step_)*slope*strata*(1.-rim)*1.3*smoothstep(.4,.55,noise(q*1.9+33.)));

  float hot=smoothstep(.47,.56+soft*.12,heat);
  // folds in the hot flesh: a coarser web of ridges
  vec3 v=tissue(q*1.25+vec2(7.,3.)+w*.8);float fold=v.x+(fine-.5)*.07;
  float crease=smoothstep(.2,.02,fold);
  vec3 flesh=mix(inks[4],inks[5],smoothstep(.55,.85,heat+(fine-.5)*.5)*(.35+.65*smoothstep(.02,.3,fold)));
  flesh=mix(flesh,inks[4]*.86,smoothstep(.16,.07,abs(fold-.13))*.4);
  col=mix(col,flesh,hot);

  // light on the wet surface
  float skin=mix(round_*.10+fine*.10-wall*.05,fine*.34+smoothstep(.0,.25,fold)*-.10+noise(q*vec2(9.,5.)+w*5.)*.10,hot)+heat*.08;
  vec2 n=vec2(dFdx(skin),-dFdy(skin))*unit;
  float lit=dot(n,vec2(-.62,-.78)),shine=smoothstep(.5,1.15,lit+.35*crease);
  col*=1.+clamp(lit,-1.,1.)*.13*gloss;
  float ridge=smoothstep(.04,.006,fold)*smoothstep(.22,.42,noise(q*2.7+80.))*smoothstep(.5,.62,heat);
  float wet=shine*mix(1.,smoothstep(.56,.72,heat),hot)*smoothstep(.36,.5,noise(q*3.1+90.));
  col=mix(col,inks[6],clamp((wet*.95+ridge)*hot,0.,1.)*gloss);
  col=mix(col,mix(inks[1],inks[6],.4),wet*(1.-rim)*.3*gloss);
  vec2 px=gl_FragCoord.xy;col+=(hash(px+mod(frame,64.)*17.)-.5)*grain*.09;
  gl_FragColor=vec4(col,1.);
}`,
};

// One WebGL context is shared by every instance on the page, because browsers only allow a few.
// Each instance draws on it in turn, then copies the picture to its own 2D canvas.
let petriShared = null;
const petriStage = () => {
  if (petriShared) return petriShared;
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
      if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('Petri: ' + gl.getProgramInfoLog(program));
      const at = {};
      return { program, at: name => name in at ? at[name] : at[name] = gl.getUniformLocation(program, name) };
    };
    const build = () => {
      gl.getExtension('OES_standard_derivatives'); // lets the shader see the slope of the surface
      for (const name in PETRI_SHADERS) stage.programs[name] = compile(PETRI_SHADERS[name]);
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
  return petriShared = stage;
};

const petriRgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);

export function createPetri(canvas, options = {}) {
  const opt = Object.assign({
    palette: 'fever',   // a built-in name, or [shade, cool, violet, rim, hot, core, light] colours
    warmth: 0.5,        // how much of the picture is hot (0–1)
    cells: 1,           // how many cells (0.5–2)
    strata: 0.6,        // torn, layered edges between cold and hot (0–1)
    gloss: 0.8,         // wet highlights (0–1)
    soft: 0.3,          // softness of the colour edges (0–1)
    grain: 0.3,         // camera noise (0–1)
    scale: 1,           // size of the picture
    speed: 1,           // how fast it grows and flows
    pulse: 0.4,         // strength of the ripples, like drops on a pond (0–1); 0 turns them off
    beat: 2.6,          // average seconds between drops
    heat: 0.7,          // how much the pointer warms the surface (0–1)
    seed: 11,           // change it for a different culture
    fps: 24,            // frames per second
    resolution: 1.25    // highest pixel ratio to draw at
  }, options);
  const ctx = canvas.getContext('2d'), stage = petriStage();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, dpr = 1, t = opt.seed * 7.31 % 60, last = 0, shown = 0, raf = 0, frame = 0;
  let visible = true, running = true, dirty = true, near = false, glow = 0, mx = 0.5, my = 0.5, px = 0.5, py = 0.5;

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
    if (!r.width || !r.height) return;
    mx = (e.clientX - r.left) / r.width; my = (e.clientY - r.top) / r.height;
    const inside = mx > 0 && mx < 1 && my > 0 && my < 1;
    if (inside && !near && glow < 0.02) { px = mx; py = my; } // start under the pointer, not across the page
    near = inside;
  };
  const onLeave = () => { near = false; };
  addEventListener('pointermove', onMove);
  document.addEventListener('pointerleave', onLeave);

  // Rain: each drop sends a ring across the dish that bends everything it crosses.
  const LIFE = 4, REACH = 0.42, D = new Float32Array(24);
  let drops = [], nextDrop = 0.6;
  const rain = step => {
    drops = drops.filter(d => (d.age += step) < LIFE);
    if ((nextDrop -= step) > 0) return;
    nextDrop = opt.beat * (0.7 + Math.random() * 0.6); // never quite regular
    drops.push({ x: Math.random(), y: Math.random(), age: 0 });
    if (drops.length > 6) drops.shift();
  };

  const render = () => {
    const w = canvas.width, h = canvas.height;
    const cols = Array.isArray(opt.palette) && opt.palette.length > 6 ? opt.palette : PETRI_PALETTES[opt.palette] || PETRI_PALETTES.fever;
    if (!stage.ready) { // no WebGL: the same colours as a plain gradient
      const g = ctx.createLinearGradient(0, 0, w, h);
      [1, 2, 3, 5].forEach((c, i) => g.addColorStop(i / 3, cols[c]));
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); return;
    }
    const unit = (Math.min(W, H * 1.1) * 0.5 + 220) * dpr * Math.max(0.1, opt.scale);
    D.fill(0);
    drops.forEach((d, i) => { const q = d.age / LIFE, rise = Math.min(1, d.age / 0.5); D.set([d.x * w / unit, d.y * h / unit, d.age * REACH, opt.pulse * rise * Math.pow(1 - q, 1.3)], i * 4); });
    stage.draw('dish', ctx, w, h, {
      inks: cols.slice(0, 7).flatMap(petriRgb), drops4: D, touch: [px * w / unit, py * h / unit, glow], unit, time: t, frame, seed: opt.seed % 97,
      warmth: opt.warmth - 0.5, cells: Math.max(0.2, opt.cells), strata: opt.strata, gloss: opt.gloss, soft: opt.soft, grain: opt.grain
    });
  };

  const draw = now => {
    raf = requestAnimationFrame(draw);
    if (!visible || !W || !H) { last = now; return; }
    if (now - shown < 1000 / Math.max(1, opt.fps) - 4 && !dirty) return;
    const dt = Math.min((now - last) / 1000 || 0, 0.1); last = shown = now;
    const raining = opt.pulse > 0 && opt.beat > 0, moving = running && (opt.speed > 0 || raining), goal = near ? opt.heat : 0;
    const warming = Math.abs(goal - glow) > 0.004 || glow > 0.004 && Math.abs(mx - px) + Math.abs(my - py) > 0.002;
    if (!moving && !warming && !dirty) return; // nothing changed, keep the last frame
    dirty = false;
    if (running) {
      const step = dt * (reduce ? 0.15 : 1);
      t += step * opt.speed; if (raining) rain(step); if (!reduce) frame++;
    }
    if (!raining) drops = [];
    glow += (goal - glow) * (goal > glow ? 0.09 : 0.03); // warms quickly, cools slowly
    px += (mx - px) * 0.14; py += (my - py) * 0.14;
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
