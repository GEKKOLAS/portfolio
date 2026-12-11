// Silhouettes the gradient blob can melt into, each turned into a signed
// distance field once, so the blob's outline can blend smoothly towards it.
//
// Every shape is drawn in a 100 × 100 box, filled white. Bold, simple forms
// only: anything thinner than ~7 units disappears at the blob's sampling grid.

type Draw = (ctx: CanvasRenderingContext2D) => void;

const stroke = (ctx: CanvasRenderingContext2D, width: number) => {
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();
};

// International business.
const globe: Draw = (ctx) => {
  ctx.beginPath();
  ctx.arc(50, 50, 40, 0, Math.PI * 2);
  stroke(ctx, 8);
  ctx.save();
  ctx.beginPath();
  ctx.arc(50, 50, 40, 0, Math.PI * 2);
  ctx.clip();
  ctx.beginPath();
  ctx.ellipse(50, 50, 17, 40, 0, 0, Math.PI * 2);
  ctx.moveTo(50, 8);
  ctx.lineTo(50, 92);
  ctx.moveTo(6, 50);
  ctx.lineTo(94, 50);
  ctx.moveTo(6, 29);
  ctx.lineTo(94, 29);
  ctx.moveTo(6, 71);
  ctx.lineTo(94, 71);
  stroke(ctx, 7);
  ctx.restore();
};

// Development.
const code: Draw = (ctx) => {
  ctx.beginPath();
  ctx.moveTo(31, 26);
  ctx.lineTo(10, 50);
  ctx.lineTo(31, 74);
  ctx.moveTo(58, 18);
  ctx.lineTo(42, 82);
  ctx.moveTo(69, 26);
  ctx.lineTo(90, 50);
  ctx.lineTo(69, 74);
  stroke(ctx, 11);
};

// Automation.
const gear: Draw = (ctx) => {
  const teeth = 8;
  const outer = 45;
  const root = 34;
  ctx.beginPath();
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const step = Math.PI / teeth;
    const pts: [number, number][] = [
      [root, a - step * 0.95],
      [outer, a - step * 0.45],
      [outer, a + step * 0.45],
      [root, a + step * 0.95],
    ];
    pts.forEach(([r, ang], k) => {
      const x = 50 + Math.cos(ang) * r;
      const y = 50 + Math.sin(ang) * r;
      if (i === 0 && k === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
  }
  ctx.closePath();
  ctx.moveTo(64, 50);
  ctx.arc(50, 50, 14, 0, Math.PI * 2, true);
  ctx.fill("evenodd");
};

// Growth.
const chart: Draw = (ctx) => {
  ctx.beginPath();
  ctx.roundRect(6, 86, 88, 8, 4);
  [
    [10, 62],
    [33, 46],
    [56, 30],
    [79, 10],
  ].forEach(([x, top]) => ctx.roundRect(x, top, 15, 90 - top, 3));
  ctx.fill();
};

// Ideas.
const bulb: Draw = (ctx) => {
  ctx.beginPath();
  ctx.arc(50, 37, 31, Math.PI * 0.78, Math.PI * 2.22);
  ctx.lineTo(62, 70);
  ctx.lineTo(38, 70);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(36, 74, 28, 7, 3.5);
  ctx.roundRect(38, 84, 24, 7, 3.5);
  ctx.roundRect(44, 93, 12, 5, 2.5);
  ctx.fill();
};

export const SHAPES: Draw[] = [globe, code, gear, chart, bulb];

// Field resolution: one texel ≈ a few CSS pixels at the blob's size.
export const SDF_SIZE = 160;

// Squared distance transform along one line (Felzenszwalb & Huttenlocher).
const edt1d = (f: Float64Array, n: number, d: Float64Array, v: Int32Array, z: Float64Array) => {
  let k = 0;
  v[0] = 0;
  z[0] = -Infinity;
  z[1] = Infinity;
  for (let q = 1; q < n; q++) {
    let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) {
      k--;
      s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    }
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = Infinity;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    d[q] = (q - v[k]) ** 2 + f[v[k]];
  }
};

// Squared distance from every texel to the nearest texel where `feature` is true.
const edt2d = (feature: Uint8Array, n: number) => {
  const INF = 1e20;
  const grid = new Float64Array(n * n);
  for (let i = 0; i < n * n; i++) grid[i] = feature[i] ? 0 : INF;
  const f = new Float64Array(n);
  const d = new Float64Array(n);
  const v = new Int32Array(n);
  const z = new Float64Array(n + 1);
  for (let x = 0; x < n; x++) {
    for (let y = 0; y < n; y++) f[y] = grid[y * n + x];
    edt1d(f, n, d, v, z);
    for (let y = 0; y < n; y++) grid[y * n + x] = d[y];
  }
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) f[x] = grid[y * n + x];
    edt1d(f, n, d, v, z);
    for (let x = 0; x < n; x++) grid[y * n + x] = d[x];
  }
  return grid;
};

/**
 * Signed distance field of a shape, SDF_SIZE² texels covering its 100 × 100
 * box: negative inside, positive outside, in texels.
 */
export function shapeField(draw: Draw): Float32Array {
  const n = SDF_SIZE;
  const canvas = document.createElement("canvas");
  canvas.width = n;
  canvas.height = n;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.scale(n / 100, n / 100);
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#fff";
  draw(ctx);
  const pixels = ctx.getImageData(0, 0, n, n).data;
  const inside = new Uint8Array(n * n);
  const outside = new Uint8Array(n * n);
  for (let i = 0; i < n * n; i++) {
    inside[i] = pixels[i * 4 + 3] > 127 ? 1 : 0;
    outside[i] = 1 - inside[i];
  }
  const toInside = edt2d(inside, n);
  const toOutside = edt2d(outside, n);
  const sdf = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) {
    sdf[i] = inside[i] ? 0.5 - Math.sqrt(toOutside[i]) : Math.sqrt(toInside[i]) - 0.5;
  }
  return sdf;
}
