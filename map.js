// Quintilis, traced from OpenStreetMap (c) OpenStreetMap contributors, ODbL.
// Tree canopy: National Trees Outside Woodland Map v1 (c) Forestry Commission 2025, OGL v3.
// Two footpaths are nudged by a metre or two to run in the strips between HM Land Registry plots.
// Source units are metres (x east, y south). The game shrinks everything evenly by SCALE.
import * as streets from './streets.js';
export const SCALE = 0.7, OX = 235, OY = 290;
export const X0 = -128, Z0 = -192, SX = 256, SZ = 384;      // world bounds covered by the ground maps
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
// Quintilis itself: the council's real road outline, with a centre line for traffic and the guide arrow (see streets.js)
const pairs = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i], a[i + 1]]); return o; };
export const roads = streets.centres.map((c, i) => new Way(pairs(c), streets.half - (i > 1 ? .15 : 0), 'road', i === 1 || i === 4 ? 2 : 1));
export const [eastMain, westMain] = roads;
// the footpaths the council lists under Quintilis, away from the road (the pavements beside it are part of the road's own shape)
export const paths = streets.paths.map(([c, side]) => new Way(pairs(c), PATH, 'path', side));
export const tracks = way('M299 452L279 434L259 401L256 399L246 392L242 389L239 366L246 325L249 307L241 287L249 248L254 230M256 399L256 389L261 369L264 363L270 359M246 392L241 399L240 403L237 404L233 406L224 405L212 405.8L200 405.6L194.5 407.5L191.3 412.5L187.4 423.5L184.6 432L185.4 436L188 438', PATH, 'track', 0);
export const outer = [...way('M81 407L94 375L107 342L125 297L151 243L178 184L214 108L233 72L250 42', 3.6, 'outer', 0),
  ...way('M96 517L127 512L180 502L192 500L258 488L308 480L365 469L420 458', 3.2, 'outer', 0),
  ...way('M215 12L261 41L293 62L321 79L336 89L365 109L410 140', 3, 'outer', 0)];
export const stream = way('M291 464L287 461L274 452L260 443L250 433L241 418L235 405L233 375L233 339L238 298L243 259L246 249L245 240', .7, 'stream', 0)[0];
export const woods = ['214,473 221,455 228,436 214,418 194,401 211,343 201,294 215,264 231,256 239,238 256,237 253,247 252,251 245,284 252,312 277,299 264,340 264,357 273,385 286,405 283,417 298,438 332,424 365,425 365,464 334,470 207,493',
  '252,42 226,91 100,378 76,480 85,471 103,439 143,308 221,148 260,70 267,59 269,54', '77,495 85,471 97,476 150,496 164,481 214,473 207,493 147,503 119,506 91,502'].map(poly);
export const playArea = poly('250,367 246,388 253,394 255,385 259,369');
// larger canopy patches, outlines simplified on the sweeping plan
export const canopies = lines('M325 411L318 405L318 402L324 398L325 393L334 394L335 412L325 413ZM182 478L185 470L194 473L202 471L214 458L207 476ZM216 429L207 421L187 415L182 410L182 405L185 403L189 407L218 419L221 424L219 431ZM347 475L342 472L338 477L317 481L315 475L349 468L350 475ZM306 436L312 429L311 425L315 422L324 426L325 413L329 412L335 412L334 417L343 418L354 413L356 420L361 417L369 417L371 414L378 415L381 412L384 419L390 417L399 420L330 422L305 442L300 435ZM205 341L201 341L200 327L196 324L196 319L192 315L193 310L197 307L203 319L208 345ZM192 291L190 283L195 278L195 269L199 272L205 270L195 295L195 303L191 300ZM180 249L177 261L171 265L168 285L161 292L184 228L188 237ZM170 214L170 208L180 191L173 208L183 213L181 223L166 216L155 241L155 230L162 223L165 215ZM224 248L223 241L233 235L241 234L246 238L249 249L248 251L246 241L241 237L232 242L221 255ZM277 330L283 331L285 336L279 346L275 344L274 339ZM256 214L260 208L265 209L268 214L274 216L274 224L263 231ZM338 105L344 101L350 102L349 108L353 111L351 117L344 120L338 114ZM147 443L155 438L162 439L165 443L165 450L158 462L157 473L151 472L146 465L144 458ZM301 323L316 312L313 308L308 313L304 312L305 306L309 303L307 299L314 292L313 276L309 270L315 264L322 266L324 272L330 270L327 264L335 265L339 277L351 278L350 281L338 284L337 298L327 291L329 286L325 286L320 294L319 302L324 314L321 321L325 325L322 333L322 351L324 353L331 350L344 351L347 344L351 347L361 345L368 347L373 335L381 337L384 333L386 337L385 349L382 354L376 353L374 349L367 354L356 352L353 357L344 354L331 361L330 370L336 380L331 382L332 386L328 388L326 373L320 366L316 365L317 362L322 361L321 355L314 352L310 355L312 351L305 342L305 334L301 332ZM306 208L318 205L321 213L318 222L321 227L317 231L319 233L318 250L315 254L308 248L315 242L312 238L312 224L307 216ZM283 204L286 197L289 197L295 207L289 205L286 208L289 216L281 220L278 207ZM326 191L325 184L329 178L326 174L326 168L328 168L330 175L333 175L334 167L342 164L339 156L341 153L340 149L343 148L349 158L348 164L342 166L342 171L336 181L338 186L342 186L345 191L352 187L354 204L350 207L342 205L337 210L335 219L327 215L325 209L327 201L323 201L322 196Z');
export const singleTrees = [[189,385,5.1],[125,386,5.7],[203,365,5],[289,420,5.7],[269,365,4.3],[267,336,2.5],[278,302,3.6],[138,344,2.3],[147,316,4.8],[159,300,2.3],[157,221,2],[185,179,2.6],[192,163,3.1],[205,136,2.3],[201,125,2],[213,119,2],[217,90,4.2],[179,438,3.7],[157,426,2.1],[160,404,2.1],[161,363,2.8],[302,400,2.8],[299,393,4.4],[170,338,2],[170,290,3.9],[180,266,2.3],[236,180,3],[316,259,2.9],[255,241,3.7],[265,238,2.5],[306,236,2.2],[246,227,3.9],[249,201,3],[294,145,2.3],[278,144,2.2],[273,139,2.4],[261,134,2.1],[297,109,3.9],[289,103,2.4],[187,249,4.1],[346,87,5.5]]
  .map(([x, y, r]) => [...toW(x, y), r * SCALE]);
// deepest leaves, lettered as on the plan (plan pixels -> metres)
const spot = (px, py) => toW((px + 107.25) / 1.75, (py + 6) / 1.75);
export const spots = { A: spot(337, 396), B: spot(367, 577), F: spot(361, 368), G: spot(145, 780), E: spot(194, 454) };
export const VIEW = 2.65;                                     // which way round the camera stands: north-east, where Quintilis meets the main road
export const vanAt = toW(269, 352), parkedFrom = toW(287, 188), bridgeAt = toW(235, 405);

export const all = [...roads, ...paths, ...tracks, ...outer];
const CELL = 8, bins = new Map();
for (const w of all) for (let i = 1; i < w.pts.length; i++) {
  const a = w.pts[i - 1], b = w.pts[i], g = { ax: a[0], az: a[1], bx: b[0], bz: b[1], w }, R = 14;
  for (let cx = Math.floor((Math.min(a[0], b[0]) - R) / CELL); cx <= Math.floor((Math.max(a[0], b[0]) + R) / CELL); cx++)
    for (let cz = Math.floor((Math.min(a[1], b[1]) - R) / CELL); cz <= Math.floor((Math.max(a[1], b[1]) + R) / CELL); cz++) {
      const k = cx * 1000 + cz; bins.has(k) || bins.set(k, []); bins.get(k).push(g);
    }
}
// outlines, with their edges sorted into squares for quick lookup: the road between its kerbs, and all the sweeper may use (road and pavements)
const EC = 6, sorted = rings => { const l = rings.flat().map(pairs), bin = new Map(); for (const r of l) r.forEach((p, i) => { const q = r[(i + 1) % r.length], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2) || 1; for (let k = 0; k < n; k++) { const a = [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n], b = [p[0] + (q[0] - p[0]) * (k + 1) / n, p[1] + (q[1] - p[1]) * (k + 1) / n], c = Math.floor(a[0] / EC) * 1000 + Math.floor(a[1] / EC); bin.has(c) || bin.set(c, []); bin.get(c).push([a[0], a[1], b[0], b[1]]); } }); return { l, bin }; };
export const road = sorted(streets.road), wide = sorted(streets.drive), inShape = (o, x, z) => o.l.reduce((a, r) => a !== inside(r, x, z), false);
// signed distance to an outline's edge (negative inside), with the nearest point on it and which way the edge runs
export function kerb(x, z, o = road) {
  let d = 1e9, bx = x, bz = z, tx = 0, tz = 1; const cx = Math.floor(x / EC), cz = Math.floor(z / EC);
  for (let R = 1; R <= 3 && d > 1e8; R++) for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) for (const [ax, az, ex, ez] of o.bin.get((cx + i) * 1000 + cz + j) || []) {
    const ux = ex - ax, uz = ez - az, l2 = ux * ux + uz * uz || 1e-9, t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / l2)), px = ax + ux * t, pz = az + uz * t, q = Math.hypot(x - px, z - pz);
    if (q < d) { const l = Math.sqrt(l2); d = q; bx = px; bz = pz; tx = ux / l; tz = uz / l; }
  }
  return { d: inShape(o, x, z) ? -d : d, bx, bz, tx, tz };
}
// closest way to a point, measured from its edge (negative = on it). For the road that is the real outline, pavements included;
// px, pz is then a point hw inside the edge, so stepping from it through the point always leads straight off the road
export function near(x, z, ok = () => true) {
  let best = { d: 99, w: null, px: x, pz: z, dx: 0, dz: 1 }, road = null, rd = 99, all = null, ad = 99;
  for (const g of bins.get(Math.floor(x / CELL) * 1000 + Math.floor(z / CELL)) || []) {
    const ux = g.bx - g.ax, uz = g.bz - g.az, l2 = ux * ux + uz * uz || 1e-6;
    const t = Math.max(0, Math.min(1, ((x - g.ax) * ux + (z - g.az) * uz) / l2)), px = g.ax + ux * t, pz = g.az + uz * t;
    const d = Math.hypot(x - px, z - pz) - g.w.hw, isRoad = g.w.kind === 'road'; if (isRoad && d < ad) { ad = d; all = g.w; }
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
  const g = roads[0].at(3.6), out = [{ x: g.x, z: g.z, dx: g.dx, dz: g.dz, w: 9, way: roads[0] }];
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
export const inWood = (x, z) => woods.some(p => inside(p, x, z));
export function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
