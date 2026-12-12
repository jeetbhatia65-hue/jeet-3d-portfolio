// Velvet Prism – procedural particle sculptures. No 3D model downloads:
// every shape is generated here, sampled by surface area, normalised to radius 1.
export const SHAPE_NAMES = ['rose', 'orbits', 'knot', 'gem', 'plane', 'heart', 'face'];

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const rotX = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c]; };
const rotY = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]; };
const rotZ = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]]; };

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class Sink {
  constructor(n) { this.n = n; this.i = 0; this.pos = new Float32Array(n * 3); this.nrm = new Float32Array(n * 3); }
  push(p, q) {
    if (this.i >= this.n) return;
    const k = this.i * 3;
    this.pos[k] = p[0]; this.pos[k + 1] = p[1]; this.pos[k + 2] = p[2];
    this.nrm[k] = q[0]; this.nrm[k + 1] = q[1]; this.nrm[k + 2] = q[2];
    this.i++;
  }
}

// Area-weighted samples of a parametric surface f(u, v). Points are evaluated on the
// true surface; normals come from central differences.
function sampleSurface(sink, count, f, u0, u1, nu, v0, v1, nv, rng) {
  const du = (u1 - u0) / nu, dv = (v1 - v0) / nv, w = nv + 1;
  const grid = new Array((nu + 1) * w);
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) grid[i * w + j] = f(u0 + i * du, v0 + j * dv);
  const tris = nu * nv * 2, cdf = new Float64Array(tris);
  let total = 0;
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = grid[i * w + j], b = grid[(i + 1) * w + j], c = grid[(i + 1) * w + j + 1], d = grid[i * w + j + 1];
    const t = (i * nv + j) * 2;
    total += 0.5 * len(cross(sub(b, a), sub(c, a))); cdf[t] = total;
    total += 0.5 * len(cross(sub(c, a), sub(d, a))); cdf[t + 1] = total;
  }
  const eu = du * 0.3, ev = dv * 0.3;
  for (let k = 0; k < count; k++) {
    const r = rng() * total;
    let lo = 0, hi = tris - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (cdf[mid] < r) lo = mid + 1; else hi = mid; }
    const cell = lo >> 1, second = lo & 1, i = Math.floor(cell / nv), j = cell % nv;
    let r1 = rng(), r2 = rng();
    if (r1 + r2 > 1) { r1 = 1 - r1; r2 = 1 - r2; }
    const pu = second ? i + r1 : i + r1 + r2, pv = second ? j + r1 + r2 : j + r2;
    const u = u0 + pu * du, v = v0 + pv * dv;
    const n = norm(cross(sub(f(u + eu, v), f(u - eu, v)), sub(f(u, v + ev), f(u, v - ev))));
    sink.push(f(u, v), n);
  }
}

// Area-weighted samples of flat triangles with face normals (pointing away from the origin).
function sampleTris(sink, count, tris, rng) {
  const cdf = new Float64Array(tris.length), nrms = [];
  let total = 0;
  tris.forEach((t, i) => {
    const c = cross(sub(t[1], t[0]), sub(t[2], t[0]));
    let n = norm(c);
    const mid = mul(add(add(t[0], t[1]), t[2]), 1 / 3);
    if (n[0] * mid[0] + n[1] * mid[1] + n[2] * mid[2] < 0) n = mul(n, -1);
    nrms.push(n); total += 0.5 * len(c); cdf[i] = total;
  });
  for (let k = 0; k < count; k++) {
    const r = rng() * total;
    let lo = 0, hi = tris.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (cdf[mid] < r) lo = mid + 1; else hi = mid; }
    let r1 = rng(), r2 = rng();
    if (r1 + r2 > 1) { r1 = 1 - r1; r2 = 1 - r2; }
    const t = tris[lo];
    sink.push(add(t[0], add(mul(sub(t[1], t[0]), r1), mul(sub(t[2], t[0]), r2))), nrms[lo]);
  }
}

// ---- Rose: parametric bloom (z-up formula, turned to y-up), tube stem, two leaves ----
function bloom(x, t) {
  const p = (Math.PI / 2) * Math.exp(-t / (8 * Math.PI));
  const u = 1 - Math.pow(1 - ((3.6 * t) % (2 * Math.PI)) / Math.PI, 4) / 2 + Math.sin(15 * t) / 150;
  const y = 2 * Math.pow(x * x - x, 2) * Math.sin(p);
  const r = u * (x * Math.sin(p) + y * Math.cos(p));
  return [r * Math.cos(t), u * (x * Math.cos(p) - y * Math.sin(p)), -r * Math.sin(t)];
}
const stemCurve = (s) => [0.05 * Math.sin(Math.PI * s * 1.3), 0.02 - 0.95 * s, 0.04 * Math.sin(2 * Math.PI * s)];
function stem(s, th) {
  const c = stemCurve(s);
  const T = norm(sub(stemCurve(Math.min(1, s + 0.01)), stemCurve(Math.max(0, s - 0.01))));
  const N = norm(cross(T, [0, 0, 1])), B = cross(T, N), r = 0.03 * (1 - 0.3 * s);
  return add(c, add(mul(N, r * Math.cos(th)), mul(B, r * Math.sin(th))));
}
function leaf(side, at) {
  const base = stemCurve(at), d = norm([side * 0.85, 0.42, 0.18]);
  const w = norm(cross([0, 0, 1], d)), n = norm(cross(d, w));
  return (u, v) => add(base, add(mul(d, u * 0.42),
    add(mul(w, v * 0.12 * Math.sin(Math.PI * u)), mul(n, 0.07 * Math.sin(Math.PI * u) - 0.035 * v * v))));
}
function rose(sink, count, rng) {
  const nb = Math.floor(count * 0.74), ns = Math.floor(count * 0.1), nl = Math.floor(count * 0.08);
  sampleSurface(sink, nb, bloom, 0, 1, 40, 4 * Math.PI, 24 * Math.PI, 1500, rng);
  sampleSurface(sink, ns, stem, 0, 1, 120, 0, 2 * Math.PI, 12, rng);
  sampleSurface(sink, nl, leaf(1, 0.42), 0, 1, 40, -1, 1, 8, rng);
  sampleSurface(sink, count - nb - ns - nl, leaf(-1, 0.66), 0, 1, 40, -1, 1, 8, rng);
}

// ---- Two orbits joined by an infinity ribbon ----
function orbits(sink, count, rng) {
  const ns = Math.floor(count * 0.41);
  for (const cx of [-0.62, 0.62]) {
    for (let k = 0; k < ns; k++) {
      const z = 2 * rng() - 1, ph = 2 * Math.PI * rng(), s = Math.sqrt(1 - z * z);
      const q = [s * Math.cos(ph), z, s * Math.sin(ph)];
      sink.push([cx + 0.42 * q[0], 0.42 * q[1], 0.42 * q[2]], q);
    }
  }
  const loop = (t, w) => {
    const d = 1 + Math.sin(t) ** 2;
    return rotX([1.14 * Math.cos(t) / d, 0.08 * Math.sin(2 * t) + w * 0.035, 1.14 * Math.sin(t) * Math.cos(t) / d], 0.55);
  };
  sampleSurface(sink, count - 2 * ns, loop, 0, 2 * Math.PI, 600, -1, 1, 2, rng);
}

// ---- Love knot: torus knot p = 2, q = 3 ----
const knotCurve = (u) => { const q = 1.5 * u, cs = Math.cos(q); return [(2 + cs) * 0.5 * Math.cos(u), (2 + cs) * 0.5 * Math.sin(u), Math.sin(q) * 0.5]; };
function knotTube(u, th) {
  const p1 = knotCurve(u), p2 = knotCurve(u + 0.01), T = sub(p2, p1);
  let N = add(p2, p1);
  const B = norm(cross(T, N));
  N = norm(cross(B, T));
  return add(p1, add(mul(N, 0.26 * Math.cos(th)), mul(B, 0.26 * Math.sin(th))));
}
function knot(sink, count, rng) { sampleSurface(sink, count, knotTube, 0, 4 * Math.PI, 800, 0, 2 * Math.PI, 24, rng); }

// ---- Faceted gem: icosahedron, one subdivision, stretched upright ----
function gem(sink, count, rng) {
  const g = (1 + Math.sqrt(5)) / 2;
  const v = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map(norm);
  const f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const tris = [];
  for (const [a, b, c] of f) {
    const A = v[a], B = v[b], C = v[c], ab = norm(add(A, B)), bc = norm(add(B, C)), ca = norm(add(C, A));
    tris.push([A, ab, ca], [ab, B, bc], [ca, bc, C], [ab, bc, ca]);
  }
  sampleTris(sink, count, tris.map((t) => t.map((p) => rotY([p[0], p[1] * 1.22, p[2]], 0.3))), rng);
}

// ---- Paper plane: folded dart, banked ----
function plane(sink, count, rng) {
  const N = [1.1, 0, 0], T = [-0.9, 0, 0], WL = [-0.95, 0.1, 0.72], WR = [-0.95, 0.1, -0.72];
  const KL = [-0.9, -0.3, 0.012], KR = [-0.9, -0.3, -0.012];
  const place = (p) => rotY(rotZ(rotX(p, 0.32), 0.14), -0.45);
  sampleTris(sink, count, [[N, T, WL], [N, WR, T], [N, KL, T], [N, T, KR]].map((t) => t.map(place)), rng);
}

// ---- Heart: implicit surface, shell sampled by rejection (z-up turned to y-up) ----
function heart(sink, count, rng) {
  let guard = 0;
  const target = sink.i + count;
  while (sink.i < target && guard++ < 8e6) {
    const x = (rng() * 2 - 1) * 1.4, y = (rng() * 2 - 1) * 1.4, z = (rng() * 2 - 1) * 1.4;
    const A = x * x + 2.25 * y * y + z * z - 1;
    const F = A * A * A - x * x * z * z * z - 0.1125 * y * y * z * z * z;
    if (F <= 0 && F > -0.035) {
      const gx = 6 * A * A * x - 2 * x * z * z * z;
      const gy = 13.5 * A * A * y - 0.225 * y * z * z * z;
      const gz = 6 * A * A * z - 3 * x * x * z * z - 0.3375 * y * y * z * z;
      sink.push([x, z, y], norm([gx, gz, gy]));
    }
  }
}

const BUILDERS = { rose, orbits, knot, gem, plane, heart };

// Points made at build time from a licensed photo (face.bin): int16 xyz + int8 normals.
export function fromPoints(name, q, n, m, count, seed = 7) {
  const rng = makeRng(seed * 7919 + 17);
  const sink = new Sink(count);
  for (let i = 0; i < count; i++) {
    const j = i % m, k = j * 3, jit = i >= m ? 0.006 : 0;
    sink.push([q[k] / 32767 + jit * (rng() - 0.5), q[k + 1] / 32767 + jit * (rng() - 0.5), q[k + 2] / 32767 + jit * (rng() - 0.5)],
      norm([n[k] / 127, n[k + 1] / 127, n[k + 2] / 127]));
  }
  return finish(sink, name, count, rng);
}

export function generate(name, count, seed = 1) {
  const rng = makeRng(seed * 7919 + 17);
  const sink = new Sink(count);
  BUILDERS[name](sink, count, rng);
  return finish(sink, name, count, rng);
}

function finish(sink, name, count, rng) {
  while (sink.i < count) { // safety: fill any shortfall by repeating points
    const k = Math.floor(rng() * Math.max(1, sink.i)) * 3;
    sink.push([sink.pos[k], sink.pos[k + 1], sink.pos[k + 2]], [sink.nrm[k], sink.nrm[k + 1], sink.nrm[k + 2]]);
  }
  const { pos, nrm } = sink;
  const tip = name === 'rose' ? 0.45 : name === 'face' ? -0.32 : 0; // rose: show the bloom; face: cancel the scene tilt
  if (tip) {
    for (let i = 0; i < pos.length; i += 3) {
      const a = rotX([pos[i], pos[i + 1], pos[i + 2]], tip), b = rotX([nrm[i], nrm[i + 1], nrm[i + 2]], tip);
      pos[i] = a[0]; pos[i + 1] = a[1]; pos[i + 2] = a[2]; nrm[i] = b[0]; nrm[i + 1] = b[1]; nrm[i + 2] = b[2];
    }
  }
  // centre on the bounding box and scale to radius 1
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < pos.length; i += 3) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], pos[i + a]); hi[a] = Math.max(hi[a], pos[i + a]); }
  const c = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2];
  let r = 0;
  for (let i = 0; i < pos.length; i += 3) r = Math.max(r, Math.hypot(pos[i] - c[0], pos[i + 1] - c[1], pos[i + 2] - c[2]));
  for (let i = 0; i < pos.length; i += 3) for (let a = 0; a < 3; a++) pos[i + a] = (pos[i + a] - c[a]) / r;
  // shuffle so any prefix is a fair subset (lets slower devices draw fewer grains)
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    for (let a = 0; a < 3; a++) {
      let t = pos[i * 3 + a]; pos[i * 3 + a] = pos[j * 3 + a]; pos[j * 3 + a] = t;
      t = nrm[i * 3 + a]; nrm[i * 3 + a] = nrm[j * 3 + a]; nrm[j * 3 + a] = t;
    }
  }
  return { pos, nrm };
}
