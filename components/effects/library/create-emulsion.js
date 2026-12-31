/* eslint-disable -- vendored as-is from the UI library */
// Emulsion, from the UI library. Dependency-free.

/**
 * Emulsion — film eaten away by chemicals, slowly dripping, for web backgrounds.
 * Dependency-free, WebGL drawn onto a 2D canvas. See README.md for options and framework examples.
 */
// [shadow, stain, bleach, burn, membrane, membrane tint]
const EMULSION_PALETTES = {
  amber:    ['#7a4526', '#c98a4b', '#f8e8cc', '#0b0a07', '#c98a92', '#6f8f8c'],
  cyanotype:['#12305c', '#3f7fb0', '#e6f0ea', '#050a14', '#8fb4c8', '#d8b98a'],
  rose:     ['#6e2338', '#d0687a', '#fbe6dc', '#12060b', '#e0a060', '#7a6fae'],
  verdigris:['#1f4a40', '#5f9f82', '#f0efd2', '#060c0a', '#c9925a', '#4a7f98'],
};

const EMULSION_SHADERS = {
  film: `precision highp float;
uniform vec2 size;uniform sampler2D cells4;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 hash2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
// each texel holds a random value and those of its three neighbours, so one read is enough
float noise(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);vec4 c=texture2D(cells4,(i+.5)/256.);
  return mix(mix(c.x,c.y,f.x),mix(c.z,c.w,f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s/.9375;}
uniform vec3 shadow,stain,bleach,char_,skin,tint;
uniform vec2 heatAt;
uniform float unit,time,frame,burn,bubbles,drips,membrane,grain,heat,seed;
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
// Distance to a crowd of teardrops; x is the distance, y the height inside the nearest drop.
vec2 drops(vec2 p,float n,float odds,float salt){
  p*=n;p.y+=time*.02*n;vec2 i=floor(p),f=fract(p);float d=9.,up=0.,best=9.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec2 g=vec2(x,y),c=i+g+salt;vec2 h=hash2(c);
    float crowd=smoothstep(.86-odds*.42,.98-odds*.36,noise((i+g)/n*1.9+salt+seed)+.34*(hash(c+9.)-.5));
    if(crowd<=0.)continue;
    vec2 q=f-g-.2-.6*h;
    float r=(.07+.5*hash(c+4.)*hash(c+5.))*crowd;
    float run=hash(c+6.);run*=run;
    q.x*=1.+max(q.y,0.)*3.*run;q.y*=q.y>0.?1.-.6*run:1.; // the tail points up, the drop hangs down
    float e=length(q)-r;d=smin(d,e,.16);
    if(e<best){best=e;up=q.y/r;}
  }
  return vec2(d/n,up);
}
// Cracks between the cells of the membrane.
float cells(vec2 p){
  vec2 i=floor(p),f=fract(p);float a=9.,b=9.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);float d=length(g+hash2(i+g)-f);if(d<a){b=a;a=d;}else b=min(b,d);}
  return b-a;
}
float specks(vec2 p,float odds){vec2 i=floor(p);float r=hash(i+5.3);r=.07+.26*r*r;return step(1.-odds,hash(i+.7))*smoothstep(r,r*.5,length(fract(p)-.3-.4*hash2(i)));}
void main(){
  vec2 px=gl_FragCoord.xy,p=px/unit+seed*3.7;float v=px.y/size.y,fall=time*.05;
  vec2 far=min(px,size-px)/unit;
  vec2 w=vec2(fbm(p*1.7+vec2(0.,fall*.6)),fbm(p*1.7+vec2(31.,fall*.5)))-.5;
  float touch=heat*exp(-dot(px/unit-heatAt,px/unit-heatAt)*(9.+14.*w.x));

  // the stained film
  float cloud=fbm(p*1.5+w*1.6),fine=fbm(p*5.+w*3.);
  float tone=v*1.1-.03+(cloud-.5)*1.9+(fine-.5)*.4-touch*.8;
  vec3 col=mix(bleach,stain,smoothstep(.22,.66,tone));
  col=mix(col,shadow,smoothstep(.62,1.25,tone));
  float vein=abs(fbm(p*1.1+w+50.)-.5);
  col=mix(col,mix(bleach,skin,.55),smoothstep(.02,.004,vein)*.5*smoothstep(.45,.6,noise(p*2.+4.)));

  // the burn: smoky columns climbing from the bottom and creeping in from the sides
  float comb=noise(vec2(p.x*4.2+w.x*3.,p.y*.8+fall))*.6+noise(vec2(p.x*13.+w.x*5.,p.y*1.3+fall*1.6))*.4;
  float hair=noise(vec2(p.x*42.+w.x*9.,p.y*2.2+fall*2.))*.6+noise(vec2(p.x*95.+w.x*9.,p.y*4.+fall*2.))*.4;
  comb=smoothstep(.22,.78,comb);
  float top=burn*(.04+1.05*comb)+(hair-.5)*.13-.25*(1.-min(1.,burn*5.));
  float dark=smoothstep(.17,-.06,v-top);
  float creep=burn*(.62*pow(fbm(vec2(p.y*1.5+fall*.4,px.x<size.x*.5?3.:8.)+w*1.2),2.2)+.05*(fine-.5))*smoothstep(1.15,.5,v)-.012;
  dark=max(dark,smoothstep(.02,-.008,far.x-creep));
  dark=max(dark,smoothstep(.3,.55,touch+(fine-.5)*.6*step(.01,touch)));
  col=mix(col,mix(col*col,bleach,.25),smoothstep(0.,.4,dark)*(1.-dark)*.5);
  vec3 smoke=char_+stain*.16*fbm(vec2(p.x*9.,p.y*2.+fall))*fbm(p*3.);
  col=mix(col,smoke,dark);
  float ash=specks(p*170.,.12)*smoothstep(.45,.7,noise(p*6.));
  col=mix(col,bleach,ash*dark);

  // the membrane: what is left at the bottom, once everything above has run
  float peak=1.-abs(2.*noise(vec2(p.x*3.1+w.x*1.2,fall*.5+3.))-1.);
  peak=pow(peak,3.)*.75+pow(1.-abs(2.*noise(vec2(p.x*7.7+w.x*2.,fall*.6+20.))-1.),3.)*.4;
  float line=membrane*(.08+.55*peak)+(fine-.5)*.035,m=line-v;
  vec2 cp=p*vec2(34.,20.)+w*12.;
  float crack=smoothstep(.03,.16,cells(cp));
  vec3 flesh=mix(skin,tint,smoothstep(.35,.68,fbm(p*3.4+w*2.+12.)))*(.45+.55*crack);
  flesh=mix(flesh,bleach,.18*fine);
  col=mix(col,flesh,smoothstep(.0,.02,m)*step(.001,membrane));
  col=mix(col,bleach,exp(-m*m*mix(700.,5000.,noise(p*7.)))*.95*step(.001,membrane));

  // rivulets: pale trails that have run down the film, outlined where the dye piled up
  float slim=1.;
  for(int i=0;i<4;i++){
    float k=float(i),h=hash(vec2(k,seed+2.));if(h>drips*1.15)continue;
    float at=mod(hash(vec2(k+7.,seed))*size.x/unit,size.x/unit);
    float y=px.y/unit,run=y+fall*(.6+h);
    float bend=(noise(vec2(run*1.5,k*9.+seed))-.5)*.36+(noise(vec2(run*6.,k*5.))-.5)*.05;
    float low=1.-v,thick=mix(.0005,.028,low*low*low)*(.5+noise(vec2(run*4.,k+3.)));
    float bead=noise(vec2(run*16.,k));
    float d=abs(px.x/unit-at-bend)-thick-.009*low*bead*bead+.011*(1.-low)*(1.-bead);
    slim=smin(slim,d,.03);
  }
  slim+=(fbm(p*16.)-.5)*.016;
  col=mix(col,char_,smoothstep(.006,.002,slim)*.85);
  vec3 milk=mix(bleach*1.04,skin*.72,smoothstep(-.008,-.017,slim)*smoothstep(.38,.6,fbm(p*vec2(16.,8.)+3.)));
  milk=mix(milk,char_,specks(p*75.,.16)*.8);
  col=mix(col,milk,smoothstep(.0012,-.0012,slim));

  // blisters: dark drops with a bright lip and a speckled inside
  float room=smoothstep(.5,.0,dark)*smoothstep(.03,-.03,m);
  float knobs=(fbm(p*26.)-.5)*.022;
  for(int i=0;i<2;i++){
    vec2 b=drops(p+w*.12,i==0?6.:21.,bubbles*(i==0?.8:1.),float(i)*40.+3.);
    float s=i==0?1.:.5,d=b.x+knobs*s,own=1.;
    if(i==0){ // some drops have fused into ragged patches
      float patch_=(.82-bubbles*.2-fbm(p*vec2(5.5,4.2)+w*2.+70.)-.22*smoothstep(.55,.75,noise(p*1.4+seed+60.)))*.16;
      own=smoothstep(-.004,.012,patch_+knobs-d);
      d=smin(d,patch_+knobs,.02);
    }
    d+=.03*(1.-room);
    col=mix(col,bleach,smoothstep(.007*s,.002*s,d)*.6*room);
    float deep=smoothstep(-.001,-.007*s,d),spark=max(specks(p*110.,.3)*smoothstep(.42,.62,noise(p*17.)),specks(p*48.+9.,.1));
    float lip=own*smoothstep(-.2,-.9,b.y)*smoothstep(-.045*s,-.01*s,d)*smoothstep(.35,.55,noise(p*38.+4.));
    vec3 inside=mix(char_,bleach,spark*deep);
    inside=mix(inside,mix(bleach,skin,.6*smoothstep(.4,.6,noise(p*55.))),lip*deep);
    col=mix(col,inside,smoothstep(.0012,-.0012,d));
  }

  float dust=specks(p*120.+3.,.09);
  col=mix(col,shadow*.4,dust*.7*(1.-dark));
  float g=hash(px+mod(frame,64.)*17.)+hash(floor(px*.5)+mod(frame,64.)*31.)-1.;
  col*=1.-.22*smoothstep(.35,0.,min(far.x,far.y)*2.)*.6;
  gl_FragColor=vec4(col+g*grain*.13,1.);
}`,
};

// One WebGL context is shared by every instance on the page, because browsers only allow a few.
// Each instance draws on it in turn, then copies the picture to its own 2D canvas.
let emulsionShared = null;
const emulsionStage = () => {
  if (emulsionShared) return emulsionShared;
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
      if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('Emulsion: ' + gl.getProgramInfoLog(program));
      const at = {};
      return { program, at: name => name in at ? at[name] : at[name] = gl.getUniformLocation(program, name) };
    };
    const build = () => {
      for (const name in EMULSION_SHADERS) stage.programs[name] = compile(EMULSION_SHADERS[name]);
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
  return emulsionShared = stage;
};

const emulsionRgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);

export function createEmulsion(canvas, options = {}) {
  const opt = Object.assign({
    palette: 'amber',   // a built-in name, or [shadow, stain, bleach, burn, membrane, tint] colours
    burn: 0.5,          // how much of the film has burned (0–1)
    bubbles: 0.5,       // blisters and drops (0–1)
    drips: 0.6,         // pale trails running down (0–1)
    membrane: 0.5,      // cracked layer along the bottom (0–1)
    grain: 0.5,         // film grain (0–1)
    scale: 1,           // size of the texture
    speed: 0.6,         // animation speed
    seed: 7,            // change it for a different piece of film
    fps: 15,            // frames per second; the film moves slowly, so it needs few
    resolution: 1.25,   // highest pixel ratio to draw at
    heat: 0.7           // how strongly the pointer burns the film (0–1); 0 turns it off
  }, options);
  const ctx = canvas.getContext('2d'), stage = emulsionStage();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, dpr = 1, t = opt.seed * 7.31 % 60, last = 0, shown = 0, raf = 0;
  let visible = true, running = true, dirty = true, mx = 0.5, my = 0.5, px = 0.5, py = 0.5, frame = 0, warmth = 0, near = false;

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
    if (inside && !near && warmth < 0.02) { px = mx; py = my; } // start under the pointer, not across the page
    near = inside;
  };
  const onLeave = () => { near = false; };
  addEventListener('pointermove', onMove);
  document.addEventListener('pointerleave', onLeave);

  const render = () => {
    const w = canvas.width, h = canvas.height;
    const cols = Array.isArray(opt.palette) ? opt.palette : EMULSION_PALETTES[opt.palette] || EMULSION_PALETTES.amber;
    if (!stage.ready) { // no WebGL: the same colours as a plain gradient
      const g = ctx.createLinearGradient(0, 0, 0, h);
      [0, 1, 2, 3].forEach(i => g.addColorStop([0, 0.35, 0.7, 1][i], cols[i]));
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); return;
    }
    const unit = Math.min(W, H * 1.1) * 0.55 * dpr * Math.max(0.1, opt.scale) + 260 * dpr * opt.scale;
    const [shadow, stain, bleach, char_, skin, tint] = cols.map(emulsionRgb);
    stage.draw('film', ctx, w, h, {
      shadow, stain, bleach, char_, skin, tint, unit, time: t, frame, seed: opt.seed % 97,
      burn: opt.burn, bubbles: opt.bubbles, drips: opt.drips, membrane: opt.membrane * 0.6, grain: opt.grain,
      heat: warmth, heatAt: [px * w / unit, (1 - py) * h / unit]
    });
  };

  const draw = now => {
    raf = requestAnimationFrame(draw);
    if (!visible || !W || !H) { last = now; return; }
    if (now - shown < 1000 / Math.max(1, opt.fps) - 4 && !dirty) return;
    const dt = Math.min((now - last) / 1000 || 0, 0.1); last = shown = now;
    const goal = near ? opt.heat : 0, warming = Math.abs(goal - warmth) > 0.004 || warmth > 0.004 && Math.abs(mx - px) + Math.abs(my - py) > 0.002;
    if (!running && !warming && !dirty) return; // nothing changed, keep the last frame
    dirty = false;
    if (running) { t += dt * opt.speed * (reduce ? 0.15 : 1); if (!reduce) frame++; }
    warmth += (goal - warmth) * (goal > warmth ? 0.08 : 0.03); // burns quickly, heals slowly
    px += (mx - px) * 0.12; py += (my - py) * 0.12;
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
