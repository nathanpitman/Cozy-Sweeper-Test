// The lie of the land. The ground is one sheet of triangles over a square grid; everything flat is cut along the same grid before it is
// laid on top, so thin layers (grass, pavement, kerb, tarmac) follow the hill together and never poke through each other.
import * as T from './lib/three.js';
import * as quintilis from './hills.js';
import * as holbeck from './holbeck/hills.js';
import * as tawnyowl from './tawnyowl/hills.js';
import * as northcott from './northcott/hills.js';
import * as parwich from './parwich/hills.js';
import { hills as depot } from './depot/data.js';
import { place } from './places.js';
const { step: C, x0, z0, nx, nz, changes } = { quintilis, holbeck, tawnyowl, parwich, northcott, depot }[place.id];
const h = new Float32Array(nx * nz); { let v = 0; changes.forEach((d, i) => { v += d; h[i] = v / 100; }); }
export const grid = { step: C, x0, z0, nx, nz };
const lim = (v, n) => v < 0 ? 0 : v > n ? n : v;
// height of the ground at a place. Past the edge of the survey it carries on level
export function rise(x, z) {
  const a = lim((x - x0) / C, nx - 1), b = lim((z - z0) / C, nz - 1), i = Math.min(nx - 2, a | 0), j = Math.min(nz - 2, b | 0), u = a - i, v = b - j, k = j * nx + i;
  return u + v <= 1 ? h[k] + (h[k + 1] - h[k]) * u + (h[k + nx] - h[k]) * v : h[k + nx + 1] + (h[k + nx] - h[k + nx + 1]) * (1 - u) + (h[k + 1] - h[k + nx + 1]) * (1 - v);
}
export const slope = (x, z, r = 1.6) => [(rise(x + r, z) - rise(x - r, z)) / (2 * r), (rise(x, z + r) - rise(x, z - r)) / (2 * r)];   // climb per unit going east, and going south
const normal = (x, z) => { const [a, b] = slope(x, z, C), l = Math.hypot(a, 1, b); return [-a / l, 1 / l, -b / l]; };
// stand something on the ground, y above it and facing a, leaning with the hill
export function seat(o, x, y, z, a) { const [e, s] = slope(x, z), c = Math.cos(a), n = Math.sin(a); o.rotation.order = 'YXZ'; o.position.set(x, rise(x, z) + y, z); o.rotation.set(-Math.atan(e * n + s * c), a, Math.atan(e * c - s * n)); }

// a patch of light on the ground round something that moves, as wide and long as asked. It belongs to the thing that casts it, but every corner follows the ground under it, so a dip can't swallow the far end
export class Patch extends T.Mesh {
  constructor(wide, long, mat) { const g = new T.PlaneGeometry(wide, long, Math.ceil(wide / .8), Math.ceil(long / .8)).rotateX(-Math.PI / 2); super(g, mat); g.attributes.position.setUsage(T.DynamicDrawUsage); g.computeBoundingSphere(); g.boundingSphere.radius += 2; this.flat = g.attributes.position.array.slice(); }
  updateMatrixWorld(force) {
    super.updateMatrixWorld(force); if (!this.visible || this.material.opacity < .002) return;
    const e = this.matrixWorld.elements, o = this.parent.matrixWorld.elements, at = this.geometry.attributes.position, p = at.array, q = this.flat, up = o[13] - rise(o[12], o[14]) + this.position.y, k = 1 / (e[1] ** 2 + e[5] ** 2 + e[9] ** 2);
    for (let i = 0; i < p.length; i += 3) { const x = q[i], z = q[i + 2], d = (rise(e[0] * x + e[8] * z + e[12], e[2] * x + e[10] * z + e[14]) + up - e[1] * x - e[9] * z - e[13]) * k; p[i] = x + e[1] * d; p[i + 1] = e[5] * d; p[i + 2] = z + e[9] * d; }
    at.needsUpdate = true;
  }
}

// lay flat shapes over the hill: cut every triangle along the grid, then lift each corner
export function drape(g) {
  if (g.index) g = g.toNonIndexed(); const names = Object.keys(g.attributes), at = names.map(n => g.attributes[n]), P = names.indexOf('position'), Q = names.indexOf('normal'), off = []; let n = 0; for (const a of at) { off.push(n); n += a.itemSize; } const px = off[P], out = names.map(() => []);
  const cut = (poly, f) => { let lo = 1e9, hi = -1e9; const d = poly.map(v => { const q = f(v); lo = Math.min(lo, q); hi = Math.max(hi, q); return q; }), k0 = Math.floor(lo + 1e-5), k1 = Math.ceil(hi - 1e-5); if (k1 - k0 < 2) return [poly]; const r = [];
    for (let k = k0; k < k1; k++) { let p = poly, e = d; for (const [s, lim_] of [[1, k], [-1, k + 1]]) { const q = [], w = []; for (let i = 0; i < p.length; i++) { const j = (i + 1) % p.length, a = s * (e[i] - lim_), b = s * (e[j] - lim_); if (a >= 0) { q.push(p[i]); w.push(e[i]); } if ((a > 0 && b < 0) || (a < 0 && b > 0)) { const t = a / (a - b); q.push(p[i].map((v, m) => v + (p[j][m] - v) * t)); w.push(lim_); } } p = q; e = w; if (p.length < 3) break; } if (p.length > 2) r.push(p); } return r; };
  for (let i = 0; i < at[P].count; i += 3) {
    const t = [0, 1, 2].map(k => at.flatMap(a => { const o = []; for (let c = 0; c < a.itemSize; c++) o.push(a.array[(i + k) * a.itemSize + c]); return o; }));
    for (const a of cut(t, v => (v[px] - x0) / C)) for (const b of cut(a, v => (v[px + 2] - z0) / C)) for (const p of cut(b, v => (v[px] - x0 + v[px + 2] - z0) / C)) for (let k = 2; k < p.length; k++) for (const v of [p[0], p[k - 1], p[k]]) at.forEach((a, m) => { for (let c = 0; c < a.itemSize; c++) out[m].push(v[off[m] + c]); });
  }
  const r = new T.BufferGeometry(), p = out[P]; for (let i = 0; i < p.length; i += 3) { if (Q >= 0 && out[Q][i + 1] > .9) { const [a, b, c] = normal(p[i], p[i + 2]); out[Q][i] = a; out[Q][i + 1] = b; out[Q][i + 2] = c; } p[i + 1] += rise(p[i], p[i + 2]); }
  names.forEach((n, m) => r.setAttribute(n, new T.Float32BufferAttribute(out[m], at[m].itemSize))); return r;
}
// the grass itself, with a wide level apron beyond the survey. out: squares left open, where water.js puts a dip
export function sheet(out = new Set(), far = 450) {
  const X = [-far, ...Array.from({ length: nx }, (_, i) => x0 + i * C), far], Z = [-far, ...Array.from({ length: nz }, (_, i) => z0 + i * C), far], p = [], n = [], t = [], w = X.length;
  for (const z of Z) for (const x of X) { p.push(x, rise(x, z), z); n.push(...normal(x, z)); }
  for (let j = 0; j + 1 < Z.length; j++) for (let i = 0; i + 1 < w; i++) { const k = j * w + i; if (i && j && out.has((j - 1) * nx + i - 1)) continue; t.push(k, k + w, k + 1, k + 1, k + w, k + w + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setIndex(t); return g;
}
const half = v => { const a = Math.abs(v), s = v < 0 ? 0x8000 : 0; if (a < 6.2e-5) return s; const e = Math.floor(Math.log2(a)); return s | (e + 15 << 10) + Math.min(1023, Math.round((a / 2 ** e - 1) * 1024)); };
// the same heights as a picture, for the shaders
export const riseMap = () => { const d = new Uint16Array(nx * nz * 4); h.forEach((v, i) => { d[i * 4] = half(v); }); const t = new T.DataTexture(d, nx, nz, T.RGBAFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t; };
export const RISE = `uniform sampler2D uRise;float lie(vec2 p){return texture2D(uRise,((p-vec2(${x0.toFixed(1)},${z0.toFixed(1)}))/${C.toFixed(1)}+.5)/vec2(${nx.toFixed(1)},${nz.toFixed(1)})).r;}`;
