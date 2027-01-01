// Streams and ponds: where the water lies, how deep the ground is dug for it, and the banks, bridges and stones that go with it.
// The ground is a coarse sheet (see ground.js). Wherever water runs, those squares are taken out and put back in fine pieces that dip down to a bed,
// with the water as its own surface in the hollow. rise() still gives the ground as it was before digging, so roads and houses are not touched.
import * as T from './lib/three.js';
import * as M from './map.js';
import { rise, grid } from './ground.js';
import { G, TR, mats } from './gfx.js';
import { BRICK, DRY } from './detail.js';
import { bridge } from './bridges.js';
const { step: C, x0: X, z0: Z, nx: NX, nz: NZ } = grid, FINE = 8, WIDE = .72, REACH = 3.4, DROP = .64;
const smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); }, hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = smooth(0, 1, x - i), v = smooth(0, 1, z - j); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };

// ---------- where each stream runs. A real bank needs more room than a painted line, so a stream is eased aside where a path or a house stands close to it
function course(w, homeAt) {
  const pts = []; for (let s = 0; s < w.len; s += 1) { const p = w.at(s); pts.push([p.x, p.z]); } pts.push([...w.pts[w.pts.length - 1]]);
  const lines = [...M.tracks.map(t => [t, M.village ? 3.3 : 3]), ...M.strolls.map(t => [t, 2.3])];
  const push = [];                                              // for each path beside it: which side the stream is on, and how far off it must stay
  for (const [t, far] of lines) {
    const by = pts.map(([x, z]) => { let b = null; for (let i = 1; i < t.pts.length; i++) { const [ax, az] = t.pts[i - 1], [bx, bz] = t.pts[i], l = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / l, uz = (bz - az) / l, k = Math.max(0, Math.min(l, (x - ax) * ux + (z - az) * uz)), d = Math.hypot(x - ax - ux * k, z - az - uz * k); if (!b || d < b.d) b = { d, side: ((x - ax) * uz - (z - az) * ux) < 0 ? -1 : 1 }; } return b; });
    for (let i = 0; i < pts.length; i++) { if (by[i].d > far) continue; let j = i, sum = 0; while (j < pts.length && by[j].d <= far) sum += by[j].d * by[j++].side; if (j - i > 9) push.push({ t, far, from: i, to: j, side: sum < 0 ? -1 : 1 }); i = j; }   // a short run is a path going over it, which gets a bridge
  }
  for (let n = 0; n < 24; n++) {
    for (let i = 1; i < pts.length - 1; i++) { const [x, z] = pts[i]; if (!homeAt(x, z, 1.7)) continue; find: for (let r = .3; r < 4.5; r += .3) for (let k = 0; k < 24; k++) { const a = x + Math.cos(k * .2618) * r, b = z + Math.sin(k * .2618) * r; if (!homeAt(a, b, 1.7)) { pts[i] = [a, b]; break find; } } }
    for (const { t, far, from, to, side } of push) for (let i = from; i < to; i++) { const [x, z] = pts[i]; let b = null; for (let k = 1; k < t.pts.length; k++) { const [ax, az] = t.pts[k - 1], [bx, bz] = t.pts[k], l = Math.hypot(bx - ax, bz - az) || 1, ux = (bx - ax) / l, uz = (bz - az) / l, q = Math.max(0, Math.min(l, (x - ax) * ux + (z - az) * uz)), px = ax + ux * q, pz = az + uz * q, d = Math.hypot(x - px, z - pz); if (!b || d < b.d) b = { d, px, pz, ux, uz, off: (x - px) * uz - (z - pz) * ux }; } if (b.off * side < far) { pts[i] = [b.px + b.uz * side * far, b.pz - b.ux * side * far]; } }
    if (n < 23) for (let k = 0; k < 2; k++) for (let i = 1; i < pts.length - 1; i++) pts[i] = [(pts[i - 1][0] + 2 * pts[i][0] + pts[i + 1][0]) / 4, (pts[i - 1][1] + 2 * pts[i][1] + pts[i + 1][1]) / 4];
  }
  return new M.Way(pts, WIDE, 'stream', 0);
}
// (one that the map gives in pieces is joined up first)
const whole = []; for (const w of M.streams) { const e = w.pts[w.pts.length - 1], k = whole.findIndex(p => Math.hypot(p[0][0] - e[0], p[0][1] - e[1]) < .5), j = whole.findIndex(p => { const q = p[p.length - 1]; return Math.hypot(q[0] - w.pts[0][0], q[1] - w.pts[0][1]) < .5; }); if (k >= 0) whole[k] = [...w.pts, ...whole[k].slice(1)]; else if (j >= 0) whole[j].push(...w.pts.slice(1)); else whole.push([...w.pts]); }
export let streams = [];

// ---------- how high the water stands: level across, and always downhill along a stream
const edge = (p, x, z) => { let d = 1e9; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], ux = b[0] - a[0], uz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz || 1e-9))); d = Math.min(d, Math.hypot(x - a[0] - ux * t, z - a[1] - uz * t)); } return M.inside(p, x, z) ? -d : d; };
const pools = M.ponds.map((p, k) => { const xs = p.map(q => q[0]), zs = p.map(q => q[1]); return { p, k, level: Math.min(...p.map(q => rise(...q))) - .4, box: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)] }; });
const levels = w => {
  const n = Math.ceil(w.len / .5), at = i => w.at(Math.min(w.len, i * .5)), ends = [w.pts[0], w.pts[w.pts.length - 1]], down = rise(...ends[0]) >= rise(...ends[1]); let L = [];
  for (let i = 0; i <= n; i++) { const p = at(i), q = [-1.2, 0, 1.2].map(k => rise(p.x + p.dz * k, p.z - p.dx * k)); L.push(Math.min(...q) - DROP); }
  if (!down) L.reverse(); L = L.map((_, i) => { let t = 0, c = 0; for (let k = -3; k <= 3; k++) if (L[i + k] !== undefined) { t += L[i + k]; c++; } return t / c; }); for (let i = 1; i < L.length; i++) L[i] = Math.min(L[i], L[i - 1]); if (!down) L.reverse();
  ends.forEach((e, k) => { const q = pools.find(q => edge(q.p, ...e) < 1.5); if (q) L = L.map((v, i) => { const far = (k ? n - i : i) * .5; return Math.max(Math.min(v, q.level + .02 + Math.max(0, far - 1.5) * .12), q.level); }); });   // coming down to a pond
  return { w, n, L, down, calm: ends.map(e => pools.some(q => edge(q.p, ...e) < 1.5)) };
};
let runs = []; const bins = new Map(), CELL = 4, settle = homeAt => { streams = whole.map(pts => course(new M.Way(pts, WIDE, 'stream', 0), homeAt)); runs = streams.map(levels); bins.clear(); runs.forEach((r, k) => { for (let i = 0; i <= r.n; i++) { const p = r.w.at(Math.min(r.w.len, i * .5)); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const key = (Math.floor(p.x / CELL) + a) * 1000 + Math.floor(p.z / CELL) + b; bins.has(key) || bins.set(key, []); bins.get(key).push([p.x, p.z, k, i]); } } }); };
// the stretch of water nearest a place. d: how far from its edge (less than nothing is in it), level: how high it stands, s and u: along it and across it
function nearest(x, z) {
  const all = []; for (const q of pools) if (x > q.box[0] - REACH && x < q.box[1] + REACH && z > q.box[2] - REACH && z < q.box[3] + REACH) { const d = edge(q.p, x, z) + (noise(x * .9, z * .9) - .5) * .3; if (d < REACH) all.push({ d, level: q.level, s: x, u: z, pond: q.k, speed: 0, still: 1 }); }
  const best = new Map(); for (const [a, b, k, i] of bins.get(Math.floor(x / CELL) * 1000 + Math.floor(z / CELL)) || []) { const d = Math.hypot(a - x, b - z), o = best.get(k); if (!o || d < o.d) best.set(k, { d, i }); }
  for (const [k, { i }] of best) { const r = runs[k], w = r.w; let o = null; for (const j of [i - 1, i]) { if (j < 0 || j >= r.n) continue; const s0 = j * .5, a = w.at(s0), b = w.at(Math.min(w.len, s0 + .5)), l = Math.hypot(b.x - a.x, b.z - a.z) || 1e-6, ux = (b.x - a.x) / l, uz = (b.z - a.z) / l, t_ = ((x - a.x) * ux + (z - a.z) * uz) / l, t = Math.max(0, Math.min(1, t_)), past = (j === 0 && t_ < 0 && !r.calm[0] ? -t_ * l : j === r.n - 1 && t_ > 1 && !r.calm[1] ? (t_ - 1) * l : 0), px = a.x + ux * l * t, pz = a.z + uz * l * t, d = Math.hypot(x - px, z - pz) + past * 5;   // it stops short at the wall it comes out of
      if (!o || d < o.d) o = { d, s: s0 + t * .5, u: (x - px) * uz - (z - pz) * ux, level: r.L[j] + (r.L[j + 1] - r.L[j]) * t, fall: Math.abs(r.L[Math.min(r.n, j + 3)] - r.L[Math.max(0, j - 3)]) / 3 }; }
    if (!o || o.d > REACH + WIDE) continue; const wide = WIDE * (.82 + .36 * noise(o.s * .35, k * 9)) + (noise(x * 1.3, z * 1.3) - .5) * .22, still = Math.min(1, ...r.calm.map((c, e) => c ? (e ? w.len - o.s : o.s) / 4 : 1));
    all.push({ ...o, d: o.d - wide, s: r.down ? o.s : -o.s, stream: k, speed: (.55 + Math.min(1.1, o.fall * 9)) * still, still: 0 }); }
  return all;
}
// ground heights round water: a bed, then a bank that steepens until it meets the land
const bank = o => o.d > 0 ? (o.pond === undefined ? .7 * o.d + .4 * o.d * o.d : .52 * o.d + .2 * o.d * o.d) : (o.pond === undefined ? -.34 : -.6) * (1 - Math.exp(o.d * (o.pond === undefined ? 3.4 : 1.6)));
const smin = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k / 4; };
let keep = () => 1;                                             // 0 where nothing may be dug, 1 where it's free; set by dig()
const cache = new Map();
export function look(x, z) {
  const key = Math.round(x * 64) * 65536 + Math.round(z * 64); let r = cache.get(key); if (r) return r; const y = rise(x, z), all = nearest(x, z);
  if (!all.length) r = { y, ground: y, o: null }; else { let g = 1e9; for (const o of all) g = g > 1e8 ? o.level + bank(o) : smin(g, o.level + bank(o), .2); const o = all.reduce((a, b) => b.d < a.d ? b : a); g = smin(y, g, .22); if (y - g > .001) g = y - (y - g) * keep(x, z); r = { y, ground: Math.min(y, g), o }; }
  cache.set(key, r); return r;
}
export const any = whole.length + pools.length > 0;
let open = null; const whole_ = (x, z) => open && !open.has(Math.floor((z - Z) / C) * NX + Math.floor((x - X) / C));   // a square nobody has dug in: the quick answer for nearly everywhere
export const dug = (x, z) => { if (!any || whole_(x, z)) return 0; const l = look(x, z); return l.y - l.ground; };
// how far below the old ground a thing left here comes to rest: on the bank, or afloat
export const sunk = (x, z) => { if (!any || whole_(x, z)) return 0; const l = look(x, z); return l.ground >= l.y ? 0 : l.y - Math.max(l.ground, l.o.d < 0 ? l.o.level : -1e9); };
export const inWater = (x, z, m = 0) => { if (!any || whole_(x, z)) return false; const l = look(x, z); return !!l.o && l.o.d < m && l.y - l.ground > .02; };
// the nearest dry spot to a place in the water
export const ashore = (x, z, m = .5) => { for (let r = .2; r < 6; r += .2) for (let k = 0; k < 16; k++) { const a = x + Math.cos(k * .393) * r, b = z + Math.sin(k * .393) * r; if (!inWater(a, b, m)) return { x: a, z: b }; } return { x, z }; };
export const pondLevel = k => pools[k].level;

// ---------- the pieces. free(x, z): how much of a bank there may be at a place. Returns the squares taken out of the big sheet, and what to put there
export function dig(free, homeAt) {
  keep = free; open = null; settle(homeAt); cache.clear(); const out = new Set(), beds = new Map(), waters = new Map(), f = C / FINE;
  if (!any) return { out, meshes: [] };
  const touch = new Set(), mark = (x, z, R) => { for (let i = Math.floor((x - R - X) / C); i <= (x + R - X) / C; i++) for (let j = Math.floor((z - R - Z) / C); j <= (z + R - Z) / C; j++) { if (i >= 0 && j >= 0 && i < NX - 1 && j < NZ - 1) touch.add(j * NX + i); } };   // every square within reach: one missed leaves a slit in the bank with the sky showing through
  for (const r of runs) for (let i = 0; i <= r.n; i++) { const p = r.w.at(Math.min(r.w.len, i * .5)); mark(p.x, p.z, REACH + .8); } for (const q of pools) for (let x = q.box[0]; x < q.box[1] + 2; x += 2) for (let z = q.box[2]; z < q.box[3] + 2; z += 2) if (edge(q.p, x, z) < 1) mark(x, z, REACH);
  const cells = []; for (const k of touch) { const i = k % NX, j = k / NX | 0; let deep = false; for (let b = 0; b <= FINE && !deep; b++) for (let a = 0; a <= FINE && !deep; a++) deep = dug(X + (i * FINE + a) * f, Z + (j * FINE + b) * f) > .002; if (deep) { out.add(k); cells.push([i, j]); } }
  open = out;
  const lot = (m, i, j) => { const k = (i >> 4) + ',' + (j >> 4); m.has(k) || m.set(k, { p: [], n: [], c: [], d: [], i: [], at: new Map() }); return m.get(k); };
  for (const [i, j] of cells) {
    const b = lot(beds, i, j), w = lot(waters, i, j), id = (a, c) => { const x = X + a * f, z = Z + c * f, key = a * 65536 + c; let v = b.at.get(key); if (v !== undefined) return v; v = b.p.length / 3; b.at.set(key, v); const l = look(x, z), h = (u, q) => look(x + u, z + q).ground, sx = (h(f, 0) - h(-f, 0)) / (2 * f), sz = (h(0, f) - h(0, -f)) / (2 * f), n = Math.hypot(sx, 1, sz); b.p.push(x, l.ground, z); b.n.push(-sx / n, 1 / n, -sz / n); b.c.push(l.y - l.ground, l.o ? l.ground - l.o.level : 9, 1 / n); return v; };
    for (let c = 0; c < FINE; c++) for (let a = 0; a < FINE; a++) { const A = i * FINE + a, B = j * FINE + c, q = [id(A, B), id(A, B + 1), id(A + 1, B), id(A + 1, B + 1)]; b.i.push(q[0], q[1], q[2], q[2], q[1], q[3]);
      const corner = [[A, B], [A, B + 1], [A + 1, B], [A + 1, B + 1]].map(([m, n]) => look(X + m * f, Z + n * f)); if (!corner.some(l => l.o && l.o.d < .35 && l.ground < l.o.level + .03)) continue;
      // water: each small square belongs to one stretch, so the flow never smears from a stream into a pond
      const own = corner.reduce((m, l) => l.o && (!m || l.o.d < m.d) ? l.o : m, null), base = w.p.length / 3; [[A, B], [A, B + 1], [A + 1, B], [A + 1, B + 1]].forEach(([m, n], k) => { const x = X + m * f, z = Z + n * f, o = nearest(x, z).find(o => o.pond === own.pond && o.stream === own.stream && Math.abs(o.s - own.s) < 3) || own; w.p.push(x, o.level, z); w.n.push(0, 1, 0); w.c.push(o.level - corner[k].ground, o.speed, o.still); w.d.push(o.s, o.u * 256, 0); }); w.i.push(base, base + 1, base + 2, base + 2, base + 1, base + 3); }
    // a hem hanging down where fine pieces meet the big sheet, so no light shows through the join
    for (const [di, dj, e] of [[-1, 0, [0, 0, 0, 1]], [1, 0, [1, 0, 1, 1]], [0, -1, [0, 0, 1, 0]], [0, 1, [0, 1, 1, 1]]]) { if (out.has((j + dj) * NX + i + di)) continue; const [p, q] = [[e[0], e[1]], [e[2], e[3]]].map(([a, c]) => [X + (i + a) * C, Z + (j + c) * C]), v = b.p.length / 3; for (const [[x, z], h] of [[p, 0], [q, 0], [p, .3], [q, .3]]) { b.p.push(x, rise(x, z) - h, z); b.n.push(0, 1, 0); b.c.push(0, 9, 1); } b.i.push(v, v + 1, v + 2, v + 1, v + 3, v + 2, v, v + 2, v + 1, v + 1, v + 2, v + 3); }
  }
  const meshes = []; for (const [m, mat] of [[beds, mats.bank], [waters, mats.water]]) for (const b of m.values()) { if (!b.i.length) continue; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(b.c, 3)); if (b.d.length) g.setAttribute('det', new T.Float32BufferAttribute(b.d, 3)); g.setIndex(b.i); const o = new T.Mesh(g, mat); o.receiveShadow = true; meshes.push(o); }
  return { out, meshes };
}
// something flat lying over a channel (a path) stops at the bank: small pieces of it over the dip are left out
export function gap(g) {
  if (!any) return g; if (g.index) g = g.toNonIndexed(); const names = Object.keys(g.attributes), at = names.map(n => g.attributes[n]), out = names.map(() => []), P = names.indexOf('position');
  const go = (t, deep) => { const xs = t.map(v => v[P][0]), zs = t.map(v => v[P][2]), x = (xs[0] + xs[1] + xs[2]) / 3, z = (zs[0] + zs[1] + zs[2]) / 3, r = Math.max(...xs.map((q, i) => Math.hypot(q - x, zs[i] - z))); let hit = false; for (let a = -1; a <= 1 && !hit; a++) for (let b = -1; b <= 1 && !hit; b++) hit = dug(x + a * r * .8, z + b * r * .8) > .012;
    if (hit && r < .16) return; if (!hit && (r < 1.4 || deep > 7)) { t.forEach(v => v.forEach((q, m) => out[m].push(...q))); return; } const mid = (a, b) => a.map((q, m) => q.map((k, c) => (k + b[m][c]) / 2)), [a, b, c] = t; const l = [[a, b, c], [b, c, a], [c, a, b]].reduce((m, e) => { const d = Math.hypot(e[0][P][0] - e[1][P][0], e[0][P][2] - e[1][P][2]); return !m || d > m.d ? { d, e } : m; }, null).e, h = mid(l[0], l[1]); go([l[0], h, l[2]], deep + 1); go([h, l[1], l[2]], deep + 1); };
  // laid over the hill it is already cut along the squares, so most of it can be passed straight through
  for (let i = 0; i < at[P].count; i += 3) { const p = at[P].array, k = i * 3; if (whole_((p[k] + p[k + 3] + p[k + 6]) / 3, (p[k + 2] + p[k + 5] + p[k + 8]) / 3)) { at.forEach((a, m) => { for (let q = i * a.itemSize; q < (i + 3) * a.itemSize; q++) out[m].push(a.array[q]); }); continue; } go([0, 1, 2].map(k => at.map(a => Array.from(a.array.slice((i + k) * a.itemSize, (i + k + 1) * a.itemSize)))), 0); }
  const r = new T.BufferGeometry(); names.forEach((n, m) => r.setAttribute(n, new T.Float32BufferAttribute(out[m], at[m].itemSize))); return r;
}

// ---------- what stands by the water. over(x, z): is there a path lying here. path(x, z): the middle of it, which way it goes and half its width, if it is known
export function furnish({ solid, X: B, info, over, path, homeAt, clear }) {
  const pebble = new T.IcosahedronGeometry(.56, 0), r = M.rng(4417), stone = () => ['#a39a86', '#8f887a', '#b3aa95', '#7f7b72'][r() * 4 | 0], village = !!M.village, rock = (x, z, y, k) => { solid.flat = y; solid.add(pebble, TR(x, 0, z, r() * 3, k * (1.2 + r() * .5), k * (.7 + r() * .4), k * (.95 + r() * .4)), stone()); solid.flat = null; };
  info.culverts = []; info.slabs = []; info.bridges = []; info.reeds = []; const was = [B.m, B.b.flat];
  runs.forEach(({ w, n, L }, k) => {
    // a stone bridge wherever a path goes over. A front path that runs on to a track's bridge stops at the edge of it, so the two floors never lie in one another
    const due = [], floor = (x, z) => info.bridges.some(b => { const u = x - b.x, v = z - b.z, t = u * b.dx + v * b.dz; return b.track && t > b.a && t < b.b && Math.abs(u * b.dz - v * b.dx) < b.hw; });
    for (let s = 0; s < w.len; s += .25) { const on = q => { const p = w.at(q); return over(p.x, p.z); }; if (!on(s)) continue; let e = s; while (e < w.len && on(e)) e += .25; const m = (s + e) / 2, p = w.at(m), way = path(p.x, p.z), across = way || { at: [p.x, p.z], d: [p.dz, -p.dx], hw: Math.min(.7, (e - s) / 2) }; s = e; if (dug(p.x, p.z) < .15) continue; info.slabs.push([p.x, p.z]);
      due.push({ solid, X: B, ...across, flow: [p.dx, p.dz], level: L[Math.max(0, Math.min(n, Math.round(m * 2)))], dug }); }
    for (const b of due.sort((a, b) => !!b.track - !!a.track)) info.bridges.push(bridge({ ...b, homeAt: (x, z, m) => homeAt(x, z, m) || !b.track && floor(x, z) }));
    // where it goes underground: a wall with a dark round mouth
    [0, w.len].forEach((s, e) => { const p = w.at(s), q = [p.x, p.z]; if (pools.some(o => edge(o.p, ...q) < 1.5)) return; let i = 0; const inn = e ? -1 : 1; while (i < 5 && dug(...(o => [o.x, o.z])(w.at(s + inn * i))) < .4) i += .1; if (i >= 5) return;
      const f = w.at(s + inn * i), level = L[Math.max(0, Math.min(n, Math.round((s + inn * i) * 2)))], top = Math.max(rise(f.x, f.z), ...[-1, 1].map(t => rise(f.x + f.dz * t, f.z - f.dx * t))) + .2, a = Math.atan2(f.dx * inn, f.dz * inn), m = TR(f.x, 0, f.z, a), high = top - level + .4; info.culverts.push([f.x, f.z]);
      B.at(m, level); B.add(G.box, TR(0, high / 2 - .4, -.02, 0, 3, high, .34), village ? '#b3aa95' : '#96685a', village ? DRY : BRICK); B.add(G.box, TR(0, top - level + .04, -.02, 0, 3.14, .1, .44), village ? '#a39a86' : '#a59c90'); solid.flat = level;
      solid.add(G.cyl, m.clone().multiply(TR(0, .12, .13, 0, .98, .1, .98, Math.PI / 2)), village ? '#c2b9a4' : '#8f887a'); solid.add(G.cyl, m.clone().multiply(TR(0, .12, .16, 0, .76, .1, .76, Math.PI / 2)), '#11100e'); solid.flat = null; });
    // loose stones along both edges and a few in the water
    for (let s = .8; s < w.len - .8; s += .35 + r() * 1.3) { const t = r() < .2 ? (r() - .5) * .9 : (r() < .5 ? -1 : 1) * (.62 + r() * .3), p = w.at(s, t), l = look(p.x, p.z); if (!l.o || l.y - l.ground < .25 || over(p.x, p.z) || !clear(p.x, p.z)) continue; rock(p.x, p.z, Math.max(l.ground + .02, l.o.level - .05), .13 + r() * r() * .26); }
    for (let s = 1; s < w.len - 1; s += 1.2 + r() * 5) { const n = 1 + (r() * 3 | 0), sd = r() < .5 ? -1 : 1; for (let i = 0; i < n; i++) { const p = w.at(s + i * .34, sd * (.72 + r() * .22)), l = look(p.x, p.z); if (l.y - l.ground > .2 && !over(p.x, p.z) && clear(p.x, p.z)) info.reeds.push([p.x, p.z, l.ground - .03, .5 + r() * .35]); } }
  });
  for (const { p } of pools) { const cx = p.reduce((a, q) => a + q[0], 0) / p.length, cz = p.reduce((a, q) => a + q[1], 0) / p.length, turn = r() * 6; for (let i = 0; i < p.length; i++) { const [x, z] = p[i], a = Math.atan2(z - cz, x - cx); if (Math.sin(a * 2 + turn) < .25) continue; for (let n = 0; n < 2; n++) { const k = .02 + r() * .14, a = x + (cx - x) * k + (r() - .5) * .5, b = z + (cz - z) * k + (r() - .5) * .5, l = look(a, b); if (l.o && l.o.d < -.12 && l.o.d > -1.1 && l.y - l.ground > .2 && r() < .8) info.reeds.push([a, b, l.o.level - .12, .75 + r() * .5]); } } }
  B.m = was[0]; B.b.flat = was[1];
}
// a clump of rushes: thin bent blades, some with a brown head
export function rushes() {
  const r = M.rng(66), p = [], c = [], n = [], tri = (v, col, nn) => { for (const q of [v, [v[0], v[2], v[1]]]) for (const a of q) { p.push(...a); c.push(...col); n.push(...nn); } };
  for (let i = 0; i < 13; i++) { const a = r() * 6.28, d = r() * .2, h = .6 + r() * .6, lean = .1 + r() * .3, x = Math.cos(a) * d, z = Math.sin(a) * d, tx = x + Math.cos(a) * lean, tz = z + Math.sin(a) * lean, w = .032, b = r() * 3.14, ex = Math.cos(b) * w, ez = Math.sin(b) * w, k = r(), col = [[.33, .36, .12], [.5, .42, .16], [.62, .5, .22]][k * 3 | 0], mx = x + (tx - x) * .4, mz = z + (tz - z) * .4, m = h * .62, nn = [Math.cos(a) * .5, .8, Math.sin(a) * .5];
    tri([[x - ex, 0, z - ez], [x + ex, 0, z + ez], [mx + ex * .8, m, mz + ez * .8]], col.map(v => v * .55), nn); tri([[x - ex, 0, z - ez], [mx + ex * .8, m, mz + ez * .8], [mx - ex * .8, m, mz - ez * .8]], col.map(v => v * .75), nn); tri([[mx - ex * .8, m, mz - ez * .8], [mx + ex * .8, m, mz + ez * .8], [tx, h, tz]], col, nn);
    if (i % 5 === 0) for (const [u, q] of [[.05, 0], [0, .05]]) { const y = h * .95; tri([[tx - u, y, tz - q], [tx + u, y, tz + q], [tx, y + .26, tz]], [.24, .12, .05], nn); tri([[tx - u, y, tz - q], [tx, y - .06, tz], [tx + u, y, tz + q]], [.2, .1, .04], nn); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g;
}
