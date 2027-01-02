// The street being played, as shapes to draw and drive on. What makes one street different from another is in places.js.
// On Quintilis, two footpaths are nudged by a metre or two to run in the strips between HM Land Registry plots.
// Source units are metres (x east, y south). The game shrinks everything evenly by SCALE.
import * as quintilis from './streets.js';
import * as holbeck from './holbeck/streets.js';
import * as tawnyowl from './tawnyowl/streets.js';
import * as northcott from './northcott/streets.js';
import * as parwich from './parwich/streets.js';
import { streets as depot } from './depot/data.js';
import * as parwichV from './parwich/village.js';
import { place } from './places.js';
export { place };
export const shapes = { quintilis, holbeck, tawnyowl, parwich, northcott, depot }, streets = shapes[place.id];
const V = { parwich: parwichV }[place.id], mend = l => { l = [...l]; for (const [a, b, c, d] of place.mend || []) for (const i of [0, l.length - 2]) if (Math.hypot(l[i] - a, l[i + 1] - b) < .1) { l[i] = c; l[i + 1] = d; } return l; };
export const village = V && { ...V, walls: V.walls.map(mend) };       // walls, hedges, ponds and the like, where a street has them (see tools/make-village.py)
export const SCALE = 0.7, [OX, OY] = place.centre;
export const [X0, Z0, SX, SZ] = place.world || [-128, -192, 256, 384];      // world bounds covered by the ground maps
export const toW = (x, y) => [(x - OX) * SCALE, (y - OY) * SCALE];
const lines = d => d.replace(/Z/g, '').split('M').filter(Boolean).map(s => s.split('L').map(p => toW(...p.trim().split(' ').map(Number))));
const poly = s => s.split(' ').map(p => toW(...p.split(',').map(Number)));

export function smooth(pts, step = 1) {                      // rounded, evenly spaced version of a polyline
  const out = [], P = i => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2);
    const n = Math.max(2, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(j => { const m1 = (c[j] - a[j]) * .42, m2 = (d[j] - b[j]) * .42;
        return (2 * t3 - 3 * t2 + 1) * b[j] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * c[j] + (t3 - t2) * m2; }));
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
export class Way {
  constructor(pts, hw, kind, side) {
    this.pts = smooth(pts); this.hw = hw; this.kind = kind; this.side = side; this.s = [0];
    for (let i = 1; i < this.pts.length; i++) this.s.push(this.s[i - 1] + Math.hypot(this.pts[i][0] - this.pts[i - 1][0], this.pts[i][1] - this.pts[i - 1][1]));
    this.len = this.s[this.s.length - 1];
  }
  at(s, off = 0) {                                            // point at distance s; off > 0 is the left-hand side
    s = Math.max(0, Math.min(this.len, s));
    let lo = 0, hi = this.s.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (this.s[m] <= s) lo = m; else hi = m; }
    const a = this.pts[lo], b = this.pts[hi], l = this.s[hi] - this.s[lo] || 1, t = (s - this.s[lo]) / l;
    const p0 = this.pts[Math.max(0, lo - 1)], p1 = this.pts[Math.min(this.pts.length - 1, hi + 1)];
    let dx = p1[0] - p0[0], dz = p1[1] - p0[1]; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
    return { x: a[0] + (b[0] - a[0]) * t + dz * off, z: a[1] + (b[1] - a[1]) * t - dx * off, dx, dz };
  }
  nearS(x, z) { let b = 1e9, r = 0; this.pts.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - z); if (d < b) { b = d; r = this.s[i]; } }); return r; }
}
const PATH = 1.15;
const way = (d, hw, kind, side) => lines(d).map(p => new Way(p, hw, kind, side));
// the street itself: the council's real road outline, with a centre line for traffic and the guide arrow (see streets.js)
const pairs = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i], a[i + 1]]); return o; };
export const roads = streets.centres.map((c, i) => Object.assign(new Way(pairs(c), streets.halves ? streets.halves[i] : streets.half - (i > 1 ? .15 : 0), 'road', streets.sides ? streets.sides[i] : place.sides[i]), { lane: !!streets.lanes?.[i] }));   // a lane is too narrow for two to pass
export const [eastMain, westMain] = roads;
// the footpaths the council lists under Quintilis, away from the road (the pavements beside it are part of the road's own shape)
export const paths = streets.paths.map(([c, side]) => new Way(pairs(c), PATH, 'path', side));
export const tracks = [...way(place.tracks, PATH, 'track', 0), ...(streets.tracks || []).map(c => new Way(pairs(c), PATH, 'track', 0))];
export const outer = [...place.outer.flatMap(([d, hw]) => way(d, hw, 'outer', 0)), ...(streets.outers || []).map(([p, hw]) => new Way(pairs(p), hw, 'outer', 0))];
export const streams = [...way(place.stream, .7, 'stream', 0).slice(0, 1), ...(village?.streams || []).map(p => new Way(pairs(p), .7, 'stream', 0))], ponds = (village?.ponds || []).map(pairs), stream = { pts: streams.flatMap(w => w.pts) };
export const strolls = way(place.strolls || '', .9, 'stroll', 0);          // only for walking: nothing is drawn or swept
export const woods = [...place.woods.map(poly), ...(village?.woods || []).map(pairs)];
export const playArea = poly(place.playArea);
export const canopies = lines(place.canopies);
export const singleTrees = place.singleTrees.map(([x, y, r]) => [...toW(x, y), r * SCALE]);
export const spots = place.spots.map(([x, y, a]) => [...toW(x, y), a]);
export const VIEW = place.view;
export const vanAt = toW(...place.vanAt), parkedFrom = toW(...place.parkedFrom), bridgeAt = place.bridgeAt && toW(...place.bridgeAt);
export const named = n => n === 'E' ? eastMain : n === 'W' ? westMain : ({ r: roads, p: paths, t: tracks, s: strolls })[n[0]][+n.slice(1)];

export const all = [...roads, ...paths, ...tracks, ...outer];
const courts = (streets.yards || []).map(r => [0, 1].map(k => pairs(r[0]).reduce((s, p) => s + p[k], 0) / r[0].length * 2));
const CELL = 8, bins = new Map();
for (const w of all) for (let i = 1; i < w.pts.length; i++) {
  const a = w.pts[i - 1], b = w.pts[i], g = { ax: a[0], az: a[1], bx: b[0], bz: b[1], w, n: all.indexOf(w) }, R = w.kind === 'road' && (streets.yards ? courts.some(([x, z]) => Math.hypot(a[0] - x, a[1] - z) < 40) : streets.meshes.yards) ? 30 : 14;   // garage yards and car parks reach well back from the road
  for (let cx = Math.floor((Math.min(a[0], b[0]) - R) / CELL); cx <= Math.floor((Math.max(a[0], b[0]) + R) / CELL); cx++)
    for (let cz = Math.floor((Math.min(a[1], b[1]) - R) / CELL); cz <= Math.floor((Math.max(a[1], b[1]) + R) / CELL); cz++) {
      const k = cx * 1000 + cz; bins.has(k) || bins.set(k, []); bins.get(k).push(g);
    }
}
// outlines, with their edges sorted into squares (and, for telling inside from outside, into rows 2 m deep) for quick lookup: the road between its kerbs, and all the sweeper may use (road and pavements)
const EC = 6, sorted = rings => { const l = rings.flat().map(pairs), bin = new Map(), rows = new Map(); for (const r of l) r.forEach((p, i) => { const q = r[(i + 1) % r.length], o = r[(i || r.length) - 1]; for (let k = Math.floor(Math.min(p[1], o[1]) / 2); k <= Math.floor(Math.max(p[1], o[1]) / 2); k++) { rows.has(k) || rows.set(k, []); rows.get(k).push([p, o]); } const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2) || 1; for (let k = 0; k < n; k++) { const a = [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n], b = [p[0] + (q[0] - p[0]) * (k + 1) / n, p[1] + (q[1] - p[1]) * (k + 1) / n], c = Math.floor(a[0] / EC) * 1000 + Math.floor(a[1] / EC); bin.has(c) || bin.set(c, []); bin.get(c).push([a[0], a[1], b[0], b[1]]); } }); return { l, bin, rows }; };
export const road = sorted(streets.road), wide = sorted(streets.drive), inShape = (o, x, z) => { let r = false; for (const [a, b] of o.rows.get(Math.floor(z / 2)) || []) if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) r = !r; return r; };
// Laying a street out asks where the nearest kerb or path is millions of times, nearly always somewhere it has just asked about. So the ground is also cut into squares a metre across, and each remembers the few edges that could be nearest from anywhere in it, in the same order as before. The answers are the same to the last digit: an edge is only left out when another is nearer wherever in the square you stand.
// A square is worked out from the bigger one it lies in, EDGES or WAYS across, which is worked out the same way from everything close by. nearest() does both: how much further off than the nearest an edge may be, measured from the middle, is the square from corner to corner
const EDGES = 3, WAYS = 4, off = (x, z, ax, az, bx, bz) => { const ux = bx - ax, uz = bz - az; let t = ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1e-9); t = t > 0 ? t < 1 ? t : 1 : 0; const a = ax + ux * t - x, b = az + uz * t - z; return Math.sqrt(a * a + b * b); }, far = [];
const nearest = (all, x, z, size) => {
  const X = (Math.floor(x / size) + .5) * size, Z = (Math.floor(z / size) + .5) * size, reach = size * Math.SQRT2 + 1e-6, l = []; let low = Infinity, n = 0;
  for (let k = 0; k < all.length; k++) { const e = all[k], d = off(X, Z, e[0], e[1], e[2], e[3]); if (d > low + reach) continue; if (d < low) low = d; far[l.length] = d; l.push(e); }
  for (let k = 0; k < l.length; k++) if (far[k] <= low + reach) l[n++] = l[k]; l.length = n; return l;
};
const kept = new WeakMap(), edgesBy = (o, x, z) => {
  let m = kept.get(o); if (!m) kept.set(o, m = { big: new Map(), small: new Map() }); const key = Math.floor(x) * 1e5 + Math.floor(z); let l = m.small.get(key); if (l) return l;
  const up = Math.floor(x / EDGES) * 1e5 + Math.floor(z / EDGES); l = m.big.get(up);
  if (!l) { const cx = Math.floor(x / EC), cz = Math.floor(z / EC), all = []; for (let R = 1; R <= 3 && !all.length; R++) for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) { const s = o.bin.get((cx + a) * 1000 + cz + b); if (s) for (let k = 0; k < s.length; k++) all.push(s[k]); } m.big.set(up, l = nearest(all, x, z, EDGES)); }
  m.small.set(key, l = nearest(l, x, z, 1)); return l;
};
// signed distance to an outline's edge (negative inside), with the nearest point on it and which way the edge runs
export function kerb(x, z, o = road) {
  let d = 1e9, bx = x, bz = z, tx = 0, tz = 1;
  for (const e of edgesBy(o, x, z)) {
    const ax = e[0], az = e[1], ex = e[2], ez = e[3], ux = ex - ax, uz = ez - az, l2 = ux * ux + uz * uz || 1e-9, t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / l2)), px = ax + ux * t, pz = az + uz * t, X = x - px, Z = z - pz; if (X * X + Z * Z > d * d * 1.000001) continue; const q = Math.hypot(X, Z);   // further off than the nearest so far: no need for the exact distance
    if (q < d) { const l = Math.sqrt(l2); d = q; bx = px; bz = pz; tx = ux / l; tz = uz / l; }
  }
  return { d: inShape(o, x, z) ? -d : d, bx, bz, tx, tz };
}
// the stretches of way that could be the nearest of their own way from anywhere in a square, whichever ways are asked for
const close = new Map(), wider = new Map(), lows = new Float64Array(all.length), nearestOf = (all, x, z, size) => {
  const X = (Math.floor(x / size) + .5) * size, Z = (Math.floor(z / size) + .5) * size, reach = size * Math.SQRT2 + 1e-6, l = []; let n = 0; for (let k = 0; k < all.length; k++) lows[all[k].n] = Infinity;
  for (let k = 0; k < all.length; k++) { const g = all[k], d = off(X, Z, g.ax, g.az, g.bx, g.bz); if (d > lows[g.n] + reach) continue; if (d < lows[g.n]) lows[g.n] = d; far[l.length] = d; l.push(g); }
  for (let k = 0; k < l.length; k++) if (far[k] <= lows[l[k].n] + reach) l[n++] = l[k]; l.length = n; return l;
}, waysBy = (x, z) => {
  const key = Math.floor(x) * 1e5 + Math.floor(z); let l = close.get(key); if (l) return l;
  const up = Math.floor(x / WAYS) * 1e5 + Math.floor(z / WAYS); l = wider.get(up); if (!l) wider.set(up, l = nearestOf(bins.get(Math.floor(x / CELL) * 1000 + Math.floor(z / CELL)) || [], x, z, WAYS));
  close.set(key, l = nearestOf(l, x, z, 1)); return l;
};
// closest way to a point, measured from its edge (negative = on it). For the road that is the real outline, pavements included;
// px, pz is then a point hw inside the edge, so stepping from it through the point always leads straight off the road
export function near(x, z, ok = () => true) {
  let best = { d: 99, w: null, px: x, pz: z, dx: 0, dz: 1 }, road = null, rd = 99, all = null, ad = 99;
  for (const g of waysBy(x, z)) {
    const ux = g.bx - g.ax, uz = g.bz - g.az, l2 = ux * ux + uz * uz || 1e-6;
    const t = Math.max(0, Math.min(1, ((x - g.ax) * ux + (z - g.az) * uz) / l2)), px = g.ax + ux * t, pz = g.az + uz * t;
    const isRoad = g.w.kind === 'road', X = x - px, Z = z - pz, far = (isRoad ? Math.max(ad, rd) : best.d) + g.w.hw; if (far > 0 && X * X + Z * Z > far * far * 1.000001) continue;   // can't be the closest
    const d = Math.hypot(X, Z) - g.w.hw; if (isRoad && d < ad) { ad = d; all = g.w; }
    if (!ok(g.w)) continue;
    const l = Math.sqrt(l2); if (isRoad) { if (d < rd) { rd = d; road = { d, w: g.w, px, pz, dx: ux / l, dz: uz / l }; } } else if (d < best.d) best = { d, w: g.w, px, pz, dx: ux / l, dz: uz / l };
  }
  if (road && road.w === all) { const k = kerb(x, z, wide), s = k.d < 0 ? -1 : 1, q = Math.abs(k.d); if (q < 1e8) { let nx = (x - k.bx) * s, nz = (z - k.bz) * s; if (q > 1e-4) { nx /= q; nz /= q; } else { nx = k.tz; nz = -k.tx; if (inShape(wide, x + nx * .05, z + nz * .05)) { nx = -nx; nz = -nz; } } road = { d: k.d, w: road.w, px: x - nx * (k.d + road.w.hw), pz: z - nz * (k.d + road.w.hw), dx: k.tx, dz: k.tz, bx: k.bx, bz: k.bz }; } }
  return road && road.d < best.d ? road : best;
}
// how far the kerb really is from a road's centre line, along the way and to one side of it (1 or -1); wide mouths and turning heads are capped
export const rim = (w, s, sd) => { if (w.kind !== 'road') return w.hw; for (let o = .6; o < w.hw + 1.3; o += .1) { const p = w.at(s, sd * o); if (kerb(p.x, p.z).d > 0) return o; } return w.hw + 1.3; };
// where the sweeper must stop: the give way line at the end of Quintilis, and the end of any path that comes out on another road. d points back into the estate
export const gates = (() => {
  const WIDE = place.gateWide || 9, g = roads[0].at(3.6), out = [{ x: g.x, z: g.z, dx: g.dx, dz: g.dz, w: WIDE, way: roads[0] }];
  for (const n of place.ends || []) { const w = named(n), p = w.at(w.len - 3.6); out.push({ x: p.x, z: p.z, dx: -p.dx, dz: -p.dz, w: WIDE, way: w }); }   // a road that carries on out of the map at its far end too
  for (const w of paths) for (const e of [0, 1]) { let s = 0, hit = -1; for (; s < 8 && s < w.len / 2; s += .1) { const p = w.at(e ? w.len - s : s), o = near(p.x, p.z, q => q.kind === 'outer'); if (o.w && o.d < 0) hit = s; } if (hit >= 0) { const p = w.at(e ? w.len - hit - .3 : hit + .3), k = e ? -1 : 1; out.push({ x: p.x, z: p.z, dx: p.dx * k, dz: p.dz * k, w: 2.2, way: w }); } }
  return out;
})();
// how far a point is on the estate's side of the nearest such line (negative = out on the other road), or 99 away from them all
export const held = (x, z) => { let d = 99; for (const g of gates) { const a = x - g.x, b = z - g.z, f = a * g.dx + b * g.dz; if (Math.abs(f) < 7 && Math.abs(a * g.dz - b * g.dx) < g.w) d = Math.min(d, f - Math.max(0, Math.abs(a * g.dz - b * g.dx) - 2.5) * .7); } return d; };
export const drivable = w => w.kind !== 'outer', tarmac = w => w.kind === 'road' || w.kind === 'path';
export function inside(p, x, z) {
  let r = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r;
  return r;
}
// the same answer as inside, for an outline that is asked about over and over and never changes: its edges are sorted into rows 2 m deep, so only those level with the spot are looked at
const ROW = 2; export const sieve = p => {
  let rows = null; return (x, z) => {
    if (!rows) { rows = new Map(); for (let i = 0, j = p.length - 1; i < p.length; j = i++) for (let k = Math.floor(Math.min(p[i][1], p[j][1]) / ROW), e = Math.floor(Math.max(p[i][1], p[j][1]) / ROW); k <= e; k++) { rows.has(k) || rows.set(k, []); rows.get(k).push(p[i][0], p[i][1], p[j][0], p[j][1]); } }
    const l = rows.get(Math.floor(z / ROW)); let r = false; if (l) for (let i = 0; i < l.length; i += 4) { const ax = l[i], az = l[i + 1], bx = l[i + 2], bz = l[i + 3]; if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) r = !r; } return r; }; };
const wooded = woods.map(sieve); export const inWood = (x, z) => wooded.some(f => f(x, z));
export function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------- houses only ever seen from afar
// The camera always looks the same way as it follows the sweeper, so most homes away from the street are only in the whole-street views at the start and end of a shift.
// Those do without sills, glazing bars, gutters, downpipes and chimney pots. Gives a test for whether a spot, r across, is one of them.
// go: everywhere the sweeper can be, view: which way the camera looks. The picture covers a patch of ground wider at the far side: half its width near and far, then how far it reaches ahead and behind.
// Both are for the camera pulled right back (see look in main.js), on a phone held upright and on a wide screen, with some to spare
export const SEES = [[10, 15, 36, 25], [34, 48, 28, 19]], SPARE = 9;
export function afar(go, view, SPARE_ = SPARE) {
  const s = Math.sin(view), c = Math.cos(view);
  return (x, z, r) => !go.some(([a, b]) => { const u = Math.abs((x - a) * c - (z - b) * s) - r - SPARE_, f = -(x - a) * s - (z - b) * c, R = r + SPARE_; return SEES.some(([near, far, on, back]) => f < on + R && f > -back - R && u < near + (far - near) * Math.max(0, Math.min(1, (f + back) / (on + back)))); });
}
