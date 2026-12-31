/* eslint-disable -- vendored as-is from the UI library */
// Gekko, from the UI library. Dependency-free.

/**
 * Gekko — a living reptile among LED lights, for web backgrounds.
 * Dependency-free, WebGL drawn onto a 2D canvas. See README.md for options and framework examples.
 */
// [back, patches, band, belly, eye, light, light, light]
const GEKKO_PALETTES = {
  ember:  ['#a9cbdb', '#ff4517', '#17120f', '#ffb596', '#7a3028', '#d8ff45', '#ff8f2e', '#7d5cff'],
  moss:   ['#b9d59a', '#3f9e4a', '#10190f', '#e9e3a8', '#b8862a', '#6dffb0', '#ffe04a', '#2fa8ff'],
  azure:  ['#d5ecff', '#1f7bff', '#0b1024', '#ffc36b', '#d9a02a', '#4af0ff', '#ff5fc4', '#8f7bff'],
  albino: ['#fff3e6', '#ffb13d', '#8a5a52', '#ffe0e0', '#d8304a', '#ffffff', '#ffb0c8', '#ffd27a'],
};

// The animal in profile, facing right, measured from its eye. The map holds four pictures of it:
// depth of the body, depth of the leg, height from back to belly, and distance to the mouth.
const GEKKO_BOX = [-960, -340, 1580, 1120];
const gekkoBody = () => {
  const [bx, by, bw, bh] = GEKKO_BOX, w = 790, h = 560, k = w / bw, c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.width = w; c.height = h;
  const curve = (pts, closed) => { g.beginPath(); const n = pts.length, at = i => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]; g.moveTo(...pts[0]); for (let i = 0; i < (closed ? n : n - 1); i++) { const [a, b, d, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; g.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, d[0], d[1]); } };
  const read = draw => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(k, 0, 0, k, -bx * k, -by * k); g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; draw(); const d = g.getImageData(0, 0, w, h).data, m = new Uint8Array(w * h); for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 127 ? 1 : 0; return m; };
  const depth = (m, want) => { // distance to the nearest pixel that is not want
    const d = new Float32Array(w * h); for (let i = 0; i < d.length; i++) d[i] = m[i] === want ? 9999 : 0; const q = Math.SQRT2;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!d[i]) continue; let v = d[i]; if (x) v = Math.min(v, d[i - 1] + 1); if (y) { v = Math.min(v, d[i - w] + 1); if (x) v = Math.min(v, d[i - w - 1] + q); if (x < w - 1) v = Math.min(v, d[i - w + 1] + q); } d[i] = v; }
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (!d[i]) continue; let v = d[i]; if (x < w - 1) v = Math.min(v, d[i + 1] + 1); if (y < h - 1) { v = Math.min(v, d[i + w] + 1); if (x < w - 1) v = Math.min(v, d[i + w + 1] + q); if (x) v = Math.min(v, d[i + w - 1] + q); } d[i] = v; }
    return d.map(v => v / k);
  };
  const back = [[-1100, -120], [-860, -196], [-620, -226], [-400, -212], [-230, -172], [-120, -150], [-30, -146], [70, -132], [130, -92], [190, -84], [250, -76], [330, -18], [410, 44], [474, 92]];
  const under = [[508, 142], [506, 186], [468, 212], [370, 216], [240, 204], [110, 186], [10, 186], [-90, 214], [-190, 262], [-290, 286], [-420, 296], [-620, 330], [-1100, 420]];
  const spikes = () => { for (let i = 0; i < back.length - 3; i++) for (let j = 0; j < 4; j++) { const q = j / 4, [ax, ay] = back[i], [dx, dy] = back[i + 1], x = ax + (dx - ax) * q, y = ay + (dy - ay) * q + 7, big = 15 + 26 * Math.abs(Math.sin(i * 5.3 + j * 2.9)), s = x > 60 ? 0.65 : 1; g.beginPath(); g.moveTo(x - 10 * s, y + 6); g.quadraticCurveTo(x - 6, y - big * 0.4 * s, x - 13 * s, y - big * s); g.quadraticCurveTo(x + 8 * s, y - big * 0.4 * s, x + 12 * s, y + 6); g.fill(); } };
  const body = read(() => { curve([...back, ...under], true); g.fill(); spikes(); });
  const leg = read(() => {
    const limb = (pts, a, b) => { for (let i = 0; i <= 40; i++) { const q = i / 40, n = pts.length - 1, f = Math.min(n - 1e-6, q * n), j = Math.floor(f), u = f - j, p = pts[j], r = pts[j + 1]; g.beginPath(); g.arc(p[0] + (r[0] - p[0]) * u, p[1] + (r[1] - p[1]) * u, a + (b - a) * q, 0, 7); g.fill(); } };
    limb([[-560, 130], [-470, 215], [-385, 315], [-300, 415], [-232, 475]], 118, 48);
    for (const [x, y, x1, y1, r] of [[-70, 455, -8, 448, 32], [-85, 562, -32, 602, 35], [-195, 625, -175, 682, 37], [-322, 596, -362, 655, 34], [-270, 425, -152, 376, 20]]) { limb([[-236, 478], [(x - 236) / 2, (y + 478) / 2 + 6], [x, y]], 38, 20); limb([[x, y], [x1, y1]], r, r * 0.82); }
  });
  const inside = depth(body, 1), limb = depth(leg, 1), lips = depth(read(() => { curve([[512, 160], [440, 172], [330, 164], [220, 146], [120, 128], [40, 124], [-30, 104]]); g.lineWidth = 5; g.stroke(); }), 0), data = new Uint8Array(w * h * 4);
  for (let x = 0; x < w; x++) { let a = -1, b = 0; for (let y = 0; y < h; y++) if (body[y * w + x]) { if (a < 0) a = y; b = y; } for (let y = 0; y < h; y++) { const i = (y * w + x), o = i * 4; data[o] = Math.min(255, inside[i] * 1.7); data[o + 1] = Math.min(255, limb[i] * 2.4); data[o + 2] = a < 0 ? 0 : Math.max(0, Math.min(255, (y - a) / Math.max(1, b - a) * 255)); data[o + 3] = Math.min(255, lips[i] * 3); } }
  return { w, h, data };
};

const GEKKO_SHADERS = {
  skin: `
precision highp float;
uniform vec2 size;uniform sampler2D cells4;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 hash2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
// each texel holds a random value and those of its three neighbours, so one read is enough
float noise(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);vec4 c=texture2D(cells4,(i+.5)/256.);
  return mix(mix(c.x,c.y,f.x),mix(c.z,c.w,f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s/.9375;}
uniform sampler2D body;uniform vec3 inks[8];uniform vec3 paper;uniform vec4 drops4[6];uniform vec2 origin,look;
uniform float unit,face,time,pupil,plates,led,gloss,lick,breath,seed,wave;
const vec4 BOX=vec4(-960.,-340.,1580.,1120.);
vec4 map(vec2 p){vec2 q=(p-BOX.xy)/BOX.zw;q.x=clamp(q.x,.002,.998);if(q.y<.002||q.y>.998)return vec4(0.,0.,1.,1.);return texture2D(body,q);}
// One scale: distance to its edge, and where its middle is.
vec4 scale_(vec2 p){
  vec2 i=floor(p),f=p-i,near=vec2(0.),mid=vec2(0.);float a=9.,b=9.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec2 g=vec2(x,y),c=i+g,h=hash2(c+3.);vec2 o=g+vec2(.5+.5*mod(c.y,2.)-.25,.5)+(h-.5)*.42-f;float d=dot(o,o);
    if(d<a){b=a;a=d;near=o;mid=c+h;}else b=min(b,d);
  }
  return vec4(sqrt(b)-sqrt(a),near,hash(mid));
}
float ribbon(float x){return 430.+.00016*(x+500.)*(x+500.)-.23*(x+300.)-60.*sin(x*.0017+.6);}
vec3 rainbow(float k){k=fract(k)*3.;return k<1.?mix(inks[5],inks[6],k):k<2.?mix(inks[6],inks[7],k-1.):mix(inks[7],inks[5],k-2.);}
void main(){
  vec2 px=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y);vec2 p=(px-origin)/unit;p.x*=face;
  vec3 col=paper;float hum=0.;
  for(int i=0;i<6;i++){vec4 d=drops4[i];if(d.w<=0.)continue;float w=(length(p-d.xy)-d.z)/60.;hum+=d.w*exp(-w*w)*(.6+.4*cos(w*4.));}

  // loose lights in the dark
  if(led>0.){
    vec2 c=p/11.;vec2 id=floor(c),f=fract(c)-.5;float row=floor(id.y/7.),r1=hash(vec2(row,seed+1.));
    float run=id.x+floor(time*(4.+8.*r1))*(r1>.5?1.:-1.),seg=floor(run/18.),on=step(.86,hash(vec2(seg,row+seed)))*step(mod(id.y,7.),floor(1.+4.*hash(vec2(seg,row+9.))))*step(.12,hash(vec2(run,id.y)));
    float high=smoothstep(-60.,-190.,p.y+.12*p.x)*smoothstep(-640.,-330.,p.y);
    float cell=smoothstep(.34,.24,max(abs(f.x),abs(f.y)));vec3 hue=rainbow(run*.045+row*.31);
    col+=hue*on*high*led*(cell*1.05+.16);

    // the curved screen it stands on
    float y0=ribbon(p.x),y=p.y-y0;
    if(y>0.){
      float v=pow(y/300.,.62)*22.,bend=p.x+y*.55;vec2 g=vec2(bend/(5.+y*.018),v);g.x+=mod(floor(g.y),2.)*.5;vec2 k=floor(g),q=fract(g)-.5;
      vec2 at=vec2(bend*.0042,k.y*.13);float a=fbm(at*vec2(1.,1.4)+vec2(time*.22,-time*.09)),b=fbm(at*vec2(2.6,1.2)+vec2(-time*.3,8.));
      float dot_=smoothstep(.42,.14,length(q*vec2(1.,1.25)));
      vec3 hue=rainbow(at.x*.42+a*.8-time*.03);float lum=.22+1.5*smoothstep(.45,.75,a);
      vec3 glow=mix(inks[7],vec3(.75,.95,1.),.55)*smoothstep(.62,.8,b);
      col=paper+(hue*dot_*lum+glow*(.35+dot_*.9))*led*smoothstep(0.,26.,y)*(1.-.35*smoothstep(260.,520.,y));
      col+=vec3(1.)*pow(max(0.,1.-abs(y-9.)/9.),2.)*.05*led;
      float shade_=map(p-vec2(-14.,34.)).g+map(p-vec2(-30.,70.)).g*.6;col*=1.-.75*smoothstep(0.,.25,shade_);
    }
  }

  // a quick lick
  if(lick>0.){
    vec2 a=vec2(488.,172.),b=a+vec2(150.*lick,18.*lick-70.*lick*lick);vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/max(dot(ba,ba),1.),0.,1.),d=length(pa-ba*h-vec2(0.,16.*sin(h*3.14)))-(9.+9.*h*h);
    vec3 pink=mix(vec3(.95,.38,.44),vec3(1.,.72,.72),smoothstep(-4.,-12.,d));col=mix(col,pink*(.55+.45*smoothstep(8.,-12.,pa.y-ba.y*h)),smoothstep(1.5,-1.5,d));
  }

  // breathing moves the throat, more than the head
  float throat=smoothstep(60.,-260.,p.x);vec2 s=p;s.y-=breath*(2.+9.*throat*smoothstep(-40.,260.,p.y))+breath*2.;s.x+=breath*1.5;
  vec4 m=map(s);float legs=smoothstep(.012,.03,m.g),depth_=mix(m.r/1.7*255.,m.g/2.4*255.,legs);
  float mask=max(smoothstep(.004,.018,m.r),legs);
  if(mask>.002){
    // which way the surface faces, from how fast it gets deeper
    vec2 e=vec2(7.,0.);vec4 a=map(s+e.xy),b=map(s-e.xy),c=map(s+e.yx),d=map(s-e.yx);
    vec2 slope=mix(vec2(b.r-a.r,d.r-c.r),vec2(b.g-a.g,d.g-c.g)*.8,legs)*9.;slope*=1.-smoothstep(45.,140.,depth_)*.7;
    slope.y+=mix((m.b-.5)*.9,0.,legs);
    float turn=legs*.8-.12;vec2 r=vec2(s.x*cos(turn)-s.y*sin(turn),s.x*sin(turn)+s.y*cos(turn));
    float fine_=plates/10.2;vec2 q=r*fine_+vec2(noise(s*.011),noise(s*.011+9.))*3.2;
    vec4 k=scale_(q);vec2 mid=s+k.yz/fine_;vec4 mm=map(mid);

    // every scale takes one colour from the pattern under its middle
    float n1=fbm(mid*.0085+seed*1.7),n2=fbm(mid*.017+20.+seed),v=mm.b+(n2-.5)*.16;
    vec3 ice=mix(inks[0],inks[0]*.55,step(.55,k.w)*.7),hot=inks[1]*(.8+.35*k.w),night=inks[2]*(.7+.8*k.w),soft=mix(inks[3],mix(inks[1],inks[3],.45),smoothstep(.35,.65,n1));
    vec3 skin=mix(ice,hot,smoothstep(.53,.55,n1));skin=mix(skin,night,smoothstep(.62,.64,n2)*.95);
    float band=smoothstep(.25,.28,v+(n1-.5)*.35);skin=mix(skin,night,band);skin=mix(skin,mix(inks[0],inks[3],.5)*.62,band*smoothstep(.6,.62,n2)*step(mid.x,-250.));
    float low=smoothstep(.56,.585,v+(n1-.5)*.5-.12*smoothstep(-100.,300.,mid.x));vec3 belly=mix(hot,soft,smoothstep(.6,.72,v+(k.w-.5)*.12));belly=mix(belly,vec3(1.,.95,.9),step(.86,k.w)*.75);skin=mix(skin,belly,low);
    skin=mix(skin,hot,step(200.,mid.x)*smoothstep(.56,.58,n2+.04)*(1.-low));
    if(legs>.5){float z=fbm(mid*.013+40.+seed);skin=mix(mix(inks[2]*1.6,inks[3]*.7,k.w*.8),mix(inks[0],vec3(1.),.35),smoothstep(.55,.57,z));skin=mix(skin,hot,smoothstep(.5,.48,z)*step(.45,k.w)*smoothstep(420.,300.,mid.y));}

    // the plates along the lips
    float mouth=m.a*85.,lip=(1.-legs)*smoothstep(31.,28.,mouth)*smoothstep(-10.,40.,s.x),low_=step(108.+.17*s.x-.00009*s.x*s.x,s.y),px1=(s.x+4.*sin(s.y*.09))/(24.+6.*low_)+low_*.37,pl=min(fract(px1),1.-fract(px1))*24.;
    float edge=mix(k.x*9.5,min(pl,31.-mouth),lip);
    vec3 plate=mix(mix(inks[3],inks[0],.35)*.6,inks[2]*2.4,step(.55,hash(vec2(floor(px1),4.+seed)))*.8);plate=mix(plate,inks[2]*1.7,smoothstep(120.,330.,floor(px1)*24.)*(1.-low_)*.9);skin=mix(skin,plate,lip);

    // light: a hard cold one above, a soft warm one below
    float dome=smoothstep(0.,3.6,edge);vec2 tilt=mix(k.yz*-2.1,vec2(0.),lip)*(1.-dome*.45);
    vec3 nrm=normalize(vec3(slope*1.15+tilt*.62,1.));
    float key=max(0.,dot(nrm,normalize(vec3(-.25,-.82,.5)))),fill=max(0.,dot(nrm,normalize(vec3(.35,.75,.35)))),shine=pow(max(0.,dot(nrm,normalize(vec3(-.18,-.62,.95)))),26.);
    vec3 lit=skin*(.07+1.5*key+.16*max(0.,nrm.z))+skin*mix(inks[1],vec3(1.,.92,.88),.85)*fill*.8;
    lit+=mix(vec3(1.),inks[0],.35)*shine*gloss*.55*dome;
    lit*=.16+.84*dome;lit*=mix(1.,.12,(1.-legs)*smoothstep(6.,1.5,mouth)); // the mouth itself
    float rim=smoothstep(26.,4.,depth_)*max(0.,-nrm.y);lit+=mix(inks[0],vec3(.6,.85,1.),.5)*rim*.55*(.4+.6*dome);
    if(led>0.)lit+=rainbow(s.x*.002+time*.05)*led*.16*max(0.,nrm.y)*dome*smoothstep(150.,420.,s.y);
    float near_=exp(-dot(s-vec2(0.),s-vec2(0.))/52000.);lit*=1.+.12*near_;
    lit+=(skin*1.1+rainbow(s.x*.0016+s.y*.001+.2)*.35)*hum*dome*wave; // a shiver of colour running over the scales
    lit*=smoothstep(-980.,-560.,s.x)*.55+.45;
    if(legs<.5)lit*=1.-.8*smoothstep(.0,.2,map(s-vec2(16.,-20.)).g); // the leg throws a shadow on the body

    // the eye: rim, lashes, and a globe with a slit
    if(legs<.5){
      float R=92.,l=length(s),ang=atan(s.x,-s.y);
      float t1=ang*4.7+.35*sin(ang*7.),up=smoothstep(-.35,.5,-s.y/max(l,1.)),lash=pow(1.-abs(fract(t1)*2.-1.),1.5)*(24.+22.*hash(vec2(floor(t1),2.)))*up;
      float ring=l-R-10.;
      float sock=smoothstep(34.,8.,ring);lit*=1.-.55*sock*step(0.,ring);
      float th=ring-1.-lash;if(th<3.&&ring>-14.){float bead=smoothstep(.5,.1,abs(fract(ang*9.5)-.5))*smoothstep(-13.,-7.,ring)*smoothstep(4.,-1.,ring);vec3 horn=ring<1.?mix(inks[2],mix(inks[1],inks[0],step(.6,hash(vec2(floor(ang*9.5),7.)))),bead)*(.35+.8*max(0.,.45-s.y/l*.7)):mix(inks[1]*.55,inks[0],smoothstep(4.,34.,ring))*(.2+1.1*max(0.,.3-s.y/l*.6+1.1*(.5-fract(t1))));lit=mix(lit,horn,smoothstep(2.,-2.,th));}
      if(l<R+2.){
        vec2 u=s/R;float z=sqrt(max(0.,1.-dot(u,u)));vec2 iris=u-look*.2*(1.-dot(u,u)*.55);iris=vec2(iris.x*.985-iris.y*.17,iris.x*.17+iris.y*.985);
        float vein=scale_(vec2(iris.x*9.,iris.y*5.)*1.7+vec2(noise(iris*7.)*2.,noise(iris*7.+5.)*2.)).x,fibre=noise(vec2(iris.x*34.,iris.y*9.));
        vec3 ball=inks[4]*.82*(.35+.9*smoothstep(.02,.3,vein))*(.65+.6*fibre);ball=mix(ball,mix(inks[4],inks[1],.5)*1.25,smoothstep(.5,.05,abs(iris.x))*.4);
        float jag=(noise(vec2(iris.y*13.,3.))-.5)*.07+(noise(vec2(iris.y*31.,8.))-.5)*.035,slit=abs(iris.x+jag)-(.025+pupil*.34)*sqrt(max(0.,1.-iris.y*iris.y*1.45));
        ball=mix(ball,inks[4]*2.1+.1,smoothstep(.07,.0,slit)*.5);ball=mix(ball,vec3(.012),smoothstep(.02,-.012,slit)*step(abs(iris.y),.83));
        ball*=.25+.95*z;ball*=.75+.5*smoothstep(.5,-.7,u.y);
        float hi=smoothstep(.115,.08,length(u-vec2(-.3,-.42))),hi2=smoothstep(.06,.03,length(u-vec2(.34,.3)));ball+=vec3(1.)*(hi+hi2*.35);
        vec2 w=vec2(u.x*1.1,u.y+.62+u.x*u.x*.35);ball+=rainbow(u.x*.7+time*.08)*smoothstep(.09,.03,abs(w.y-.98))*smoothstep(.75,.3,abs(u.x))*step(.4,fract(u.x*17.))*.5*led;
        ball+=inks[0]*pow(1.-z,3.)*smoothstep(.1,-.8,u.y)*.55;
        lit=mix(lit,ball,smoothstep(R+1.5,R-1.,l));lit*=1.-.9*smoothstep(7.,0.,abs(l-R-1.));
      }
    }
    col=mix(col,lit,mask);
  }
  col=pow(max(col,0.),vec3(.94));col+=(hash(px+fract(time)*91.)-.5)*.022;
  gl_FragColor=vec4(col,1.);
}`,
};

// One WebGL context is shared by every instance on the page, because browsers only allow a few.
// Each instance draws on it in turn, then copies the picture to its own 2D canvas.
let gekkoShared = null;
const gekkoStage = () => {
  if (gekkoShared) return gekkoShared;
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
      if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('Gekko: ' + gl.getProgramInfoLog(program));
      const at = {};
      return { program, at: name => name in at ? at[name] : at[name] = gl.getUniformLocation(program, name) };
    };
    const build = () => {
      gl.getExtension('OES_standard_derivatives'); // lets the shader see the slope of the surface
      for (const name in GEKKO_SHADERS) stage.programs[name] = compile(GEKKO_SHADERS[name]);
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
      // the animal's outline, on a second texture
      const map = gekkoBody();
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, map.w, map.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, map.data);
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
      gl.activeTexture(gl.TEXTURE0); gl.useProgram(stage.programs.skin.program); gl.uniform1i(stage.programs.skin.at('body'), 1);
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
  return gekkoShared = stage;
};

const gekkoRgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);

export function createGekko(canvas, options = {}) {
  const opt = Object.assign({
    palette: 'ember',   // a built-in name, or [back, patches, band, belly, eye, light, light, light] colours
    paper: '#030304',   // the dark behind it
    facing: 'left',     // 'left' | 'right'
    x: 0.7, y: 0.4,     // where its eye is, as fractions of the canvas
    size: 1,            // size of the animal
    scales: 1,          // how fine the scales are (0.5–2)
    gloss: 0.8,         // shine on the scales (0–1)
    led: 0.9,           // the curved screen and the loose lights (0–1)
    gaze: 0.9,          // how much the eye follows the pointer (0–1); 0 lets it look around
    pulse: 0.5,         // colour rippling over the scales, like drops on a pond (0–1); 0 turns it off
    lick: true,         // sticks out its tongue now and then, and when pressed
    speed: 1,           // overall animation speed
    seed: 1,            // change it for different markings
    fps: 30,            // frames per second
    resolution: 1.5     // highest pixel ratio to draw at
  }, options);
  const ctx = canvas.getContext('2d'), stage = gekkoStage();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, dpr = 1, t = 4, last = 0, shown = 0, raf = 0, unit = 1;
  let visible = true, running = true, dirty = true, near = false, mx = 0, my = 0, lx = 0, ly = 0, gx = 0, gy = 0, glance = 0, slit = 0.25, tongue = -1, nextLick = 3;

  const fit = () => {
    W = canvas.clientWidth; H = canvas.clientHeight;
    dpr = Math.min(devicePixelRatio || 1, Math.max(0.25, opt.resolution));
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    dirty = true;
  };
  const ro = new ResizeObserver(fit); ro.observe(canvas); fit();
  const io = new IntersectionObserver(e => { visible = e[e.length - 1].isIntersecting; }); io.observe(canvas);
  const side = () => opt.facing === 'right' ? 1 : -1;
  const spot = () => [(mx - opt.x * W) / unit * side(), (my - opt.y * H) / unit]; // the pointer, seen from the eye
  const onMove = e => { const r = canvas.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; near = mx > 0 && mx < r.width && my > 0 && my < r.height; };
  const onDown = e => { onMove(e); if (!near) return; const [x, y] = spot(); drops.push({ x, y, age: 0, big: 1.5 }); if (opt.lick && tongue < 0) tongue = 0; };
  const onLeave = () => { near = false; };
  addEventListener('pointermove', onMove); addEventListener('pointerdown', onDown); document.addEventListener('pointerleave', onLeave);

  const LIFE = 2.8, D = new Float32Array(24);
  let drops = [], nextDrop = 0.8;
  const live = step => {
    drops = drops.filter(d => (d.age += step) < LIFE).slice(-6);
    if (opt.pulse > 0 && (nextDrop -= step) <= 0) { nextDrop = 1.8 + Math.random() * 2; drops.push({ x: -700 + Math.random() * 1100, y: -120 + Math.random() * 260, age: 0, big: 1 }); }
    if ((glance -= step) <= 0) { glance = 0.8 + Math.random() * 2.4; gx = (Math.random() - 0.4) * 1.5; gy = (Math.random() - 0.5) * 1.1; } // quick looks, then stillness
    let wx = gx, wy = gy, wide = 0.22 + 0.12 * Math.sin(t * 0.6);
    if (near && opt.gaze > 0) { const [x, y] = spot(), d = Math.hypot(x, y) || 1, k = Math.min(1, d / 260); wx += (x / d * k - wx) * opt.gaze; wy += (y / d * k - wy) * opt.gaze; wide = 0.1 + 0.75 * Math.exp(-d / 190); } // the slit opens when something comes close
    const quick = Math.min(1, step * 9); lx += (wx - lx) * quick; ly += (wy - ly) * quick; slit += (wide - slit) * Math.min(1, step * 5);
    if (tongue >= 0) { tongue += step; if (tongue > 0.75) { tongue = -1; nextLick = 6 + Math.random() * 7; } } else if (opt.lick && (nextLick -= step) <= 0) tongue = 0;
  };

  const render = () => {
    const w = canvas.width, h = canvas.height, cols = Array.isArray(opt.palette) && opt.palette.length > 7 ? opt.palette : GEKKO_PALETTES[opt.palette] || GEKKO_PALETTES.ember;
    if (!stage.ready) { ctx.fillStyle = opt.paper; ctx.fillRect(0, 0, w, h); return; } // no WebGL: a plain dark ground
    D.fill(0); drops.forEach((d, i) => { const q = d.age / LIFE; D.set([d.x, d.y, d.age * 300, Math.min(1, d.age / 0.25) * Math.pow(1 - q, 1.4) * d.big], i * 4); });
    stage.draw('skin', ctx, w, h, {
      inks: cols.slice(0, 8).flatMap(gekkoRgb), paper: gekkoRgb(opt.paper), drops4: D, origin: [opt.x * w, opt.y * h], look: [lx, ly], unit: unit * dpr, face: side(), time: t, pupil: slit,
      plates: Math.max(0.3, opt.scales), led: opt.led, gloss: opt.gloss, lick: tongue < 0 ? 0 : Math.pow(Math.sin(Math.min(1, tongue / 0.75) * Math.PI), 0.7), breath: Math.sin(t * 1.7) * 0.6 + Math.sin(t * 0.8) * 0.4, seed: opt.seed % 97, wave: opt.pulse
    });
  };

  const draw = now => {
    raf = requestAnimationFrame(draw);
    if (!visible || !W || !H) { last = now; return; }
    if (now - shown < 1000 / Math.max(1, opt.fps) - 4 && !dirty) return;
    const dt = Math.min((now - last) / 1000 || 0, 0.1), moving = running && opt.speed > 0; last = shown = now;
    if (!moving && !dirty) return; // nothing changed, keep the last frame
    dirty = false; unit = Math.min(H * 1.02, W * 1.55) * opt.size / 1000;
    if (moving) { const step = dt * opt.speed * (reduce ? 0.15 : 1); t += step; live(step); }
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
      removeEventListener('pointermove', onMove); removeEventListener('pointerdown', onDown); document.removeEventListener('pointerleave', onLeave);
    }
  };
}
