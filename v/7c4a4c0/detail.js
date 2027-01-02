// Well-made houses: brick courses, rows of roof tiles, roofs that overhang on white boards with gutters, windows and doors set back into the wall,
// and soft shade under the eaves and round the foot. All made up, like the colours: only the outlines and heights are measured.
// The patterns are worked out in the shader (mats.house in gfx.js) from where a point is and which way its wall faces, so there are no pictures to load.
import * as T from './lib/three.js';
import { Batch, G, TR, mats } from './gfx.js';
import { rise } from './ground.js';

export const PLAIN = 5, BRICK = 1, TILE = 2, HUNG = 3, BOARD = 4, SOLDIER = 6, FELT = 7, STONE = 8, DRY = 9, QUOIN = 10, COPE = 11, SLAT = 12, SHEET = 13, FENCE = 100, GRIT = 20, CONCRETE = 21, CLAY = 22, ROCK = 23, WOOD = 24, PRESSED = 25, STEEL = 26, BIN = 27, NUMBER = 1000;   // 8 to 11 are for villages: rubble walls, dry stone walls, dressed corners, and stones on edge. SLAT is boards that run up and down. SHEET (and 14) is a corrugated roof. FENCE and up are the panels of a garden fence, each number with boards of its own (see fences.js). GRIT to BIN are for things that aren't buildings, and NUMBER and up is a house number painted on a bin
const WHITE = '#efe9dc', GUTTER = '#4a4a4b', SAND = '#c9ac7c', SET = .15;                        // SET: how far windows and doors sit back

// a wall face w wide from y0 to y1 with holes [x0, x1, y0, y1], its front at z = 0, with the sides of the holes and its own edges going back `deep`
function face(w, y0, y1, holes, deep) {
  const p = [], n = [], quad = (a, b, c, d, v) => { p.push(...a, ...b, ...c, ...a, ...c, ...d); for (let i = 0; i < 6; i++) n.push(...v); }, a = w / 2;
  holes = holes.map(h => [Math.max(-a, h[0]), Math.min(a, h[1]), Math.max(y0, h[2]), Math.min(y1, h[3])]).filter(h => h[1] - h[0] > .01 && h[3] - h[2] > .01);
  const cuts = (l, i) => [...new Set([...l, ...holes.flatMap(h => [h[i], h[i + 1]])])].sort((a, b) => a - b), X = cuts([-a, a], 0), Y = cuts([y0, y1], 2);
  for (let i = 1; i < X.length; i++) for (let j = 1; j < Y.length; j++) { const l = X[i - 1], r = X[i], b = Y[j - 1], t = Y[j], x = (l + r) / 2, y = (b + t) / 2; if (!holes.some(h => x > h[0] && x < h[1] && y > h[2] && y < h[3])) quad([l, b, 0], [r, b, 0], [r, t, 0], [l, t, 0], [0, 0, 1]); }
  for (const [l, r, b, t] of holes) { quad([l, b, 0], [l, t, 0], [l, t, -deep], [l, b, -deep], [1, 0, 0]); quad([r, b, 0], [r, b, -deep], [r, t, -deep], [r, t, 0], [-1, 0, 0]); quad([l, t, 0], [r, t, 0], [r, t, -deep], [l, t, -deep], [0, -1, 0]); quad([l, b, 0], [l, b, -deep], [r, b, -deep], [r, b, 0], [0, 1, 0]); }
  quad([-a, y0, -deep], [-a, y0, 0], [-a, y1, 0], [-a, y1, -deep], [-1, 0, 0]); quad([a, y0, 0], [a, y0, -deep], [a, y1, -deep], [a, y1, 0], [1, 0, 0]); quad([-a, y0, -deep], [a, y0, -deep], [a, y0, 0], [-a, y0, 0], [0, -1, 0]);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); return g;
}

// a wall seen from the end: triangles given as points in depth and height, drawn w wide across the house
function prism(w, tris) {
  const p = [], n = [], tri = (a, b, c, v) => { p.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) n.push(...v); }, P = ([z, y], x) => [x, y, z];
  for (const [a, b, c] of tris) for (const s of [-1, 1]) { const A = P(a, s * w / 2), B = P(b, s * w / 2), C = P(c, s * w / 2), cross = (B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]); cross * s > 0 ? tri(A, B, C, [s, 0, 0]) : tri(A, C, B, [s, 0, 0]); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); return g;
}

// ---------- where windows go
// Every house is laid out in columns, and a window has the same middle and the same width as those above and below it. The front door has a column to itself.
// The floors come from how high the walls really are (e: height of the eaves), with a band of bare wall between them that is never less than two thirds of a window.
// Gives each floor as [middle of its windows, how tall they are], the ground floor first
export function storeys(e) {
  const n = Math.max(1, Math.round(e / 2.15) - 1), head = 1.72, out = [[head - .55, 1.1]]; if (e < 2.95) return out;                    // 2.15 is a storey, 2.5 metres in life
  const each = (e - .16 - head) / n, h = Math.min(n > 1 ? 1 : 1.1, Math.max(each * .5, each - .95)), gap = Math.min(1.35, each - h); for (let i = 0, y = head; i < n; i++) { y += gap + h; out.push([y - h / 2, h]); } return out;
}
// the columns across a wall w wide with a door at dx, and how wide their windows are
export function columns(w, dx) {
  const n = Math.max(1, Math.round(w * .6 / 2.1)), step = w * .6 / n, wide = Math.max(.56, Math.min(1.25, w * .4 - .56, step - .55)), xs = []; for (let k = -9; k <= 9; k++) { const x = dx + k * step; if (Math.abs(x) + wide / 2 < w / 2 - .2) xs.push(x); } return [xs, wide];
}

export { afar } from './map.js';   // houses only ever seen from afar are made simpler

export class Builder {
  constructor(cell) { this.b = new Batch(cell, false, true, true); this.b.det = [0, 99]; this.shades = new Map(); this.k = BRICK; }
  // starts house h, standing at height `base`. covered(a, b) says if a spot, measured from the middle of the house, is inside this house or a neighbour
  start(h, i, m, base, look, covered, far = false) {
    const v = k => { const s = Math.sin((i + 1) * k) * 43758.5453; return s - Math.floor(s) - .5; }, vary = (c, a) => new T.Color(c).offsetHSL(v(12.99) * .02, v(78.23) * .08, v(37.72) * a);     // each house its own shade
    this.k = look.stone ? STONE : look.render ? PLAIN : BRICK; Object.assign(this, { h, m, covered, far, wall: vary(look.wall, .07), roof: vary(look.roof, .06), trim: look.trim, pipe: h.b % 4 ? WHITE : GUTTER, front: [], back: [], clad: null, jut: 0, wrap: false }); this.b.flat = base;
  }
  at(m, base) { this.m = m; this.b.flat = base; }                // for anything that isn't a house: where it stands
  // eave: height of the roof edge above, for the shade under it; along: only on walls facing this way, across the house (0) or front and back (1), so gable ends stay clear
  add(g, t, c, kind = PLAIN, eave = 99, along) { const e = this.m.elements; this.b.det = [kind, eave, along === undefined ? null : along ? [e[8], e[10]] : [e[0], e[2]]]; this.b.add(g, this.m.clone().multiply(t), c); }
  // a pitched roof: brick gable ends, two tiled slopes with some thickness, white boards along every open edge, and gutters. q: 0 ridge across the house, 1 front to back
  pitched(x, y, z, q, long, span, high, eo, vo) {
    const R = TR(x, y, z, q ? Math.PI / 2 : 0), A = (g, t, c, k) => this.add(g, R.clone().multiply(t), c, k), out = (a, b) => q ? !this.covered(x + b, z - a) : !this.covered(x + a, z + b);
    const ends = [-1, 1].map(s => out(s * (long / 2 + .3), 0) ? vo : .02), L = long + ends[0] + ends[1], mid = (ends[1] - ends[0]) / 2, a = Math.atan2(high, span / 2), run = span / 2 + eo, low = high - run * Math.tan(a), sl = run / Math.cos(a), thick = .1;
    A(G.gable, TR(0, 0, 0, 0, long, high, span), this.wall, this.k);
    for (const s of [-1, 1]) {
      const slope = (x, w, t, off, c, k) => A(G.box, TR(x, (high + low) / 2 + Math.cos(a) * off, s * (run / 2 + Math.sin(a) * off), 0, w, t, sl, s * a), c, k);
      slope(mid, L, thick, thick / 2, this.roof, TILE);
      [-1, 1].forEach((e, i) => { if (ends[i] > .03) slope(e * (long / 2 + ends[i] - .02), .05, .17, -.03, WHITE); });
      if (!out(0, s * (span / 2 + .25))) continue;
      A(G.box, TR(mid, low - .06, s * (span / 2 + eo / 2), 0, L - .02, .15, eo), WHITE); if (!this.far) A(G.pole, TR(mid, low - .01, s * (run + .04), 0, .09, L, .09, 0, Math.PI / 2), this.pipe);
    }
    A(G.pole, TR(mid, high + .07, 0, 0, .2, L, .24, 0, Math.PI / 2), this.roof.clone().multiplyScalar(.72));
    return low;
  }
  // the main walls wait until every window and door is known (see finish)
  body(top, tall, clad) { const { h } = this; this.hh = top - tall; this.rise = tall; this.clad = clad; const low = h.ridge ? this.pitched(0, this.hh, 0, 0, h.w, h.d, tall, .3, .16) : this.pitched(0, this.hh, 0, 1, h.d, h.w, tall, .26, .2); this.eave = this.hh + low; }
  // Northcott's roof: a low slope at the front running up to a tall tiled wall, and one long slope down the back. jut: how far upstairs stands out over the ground floor
  split(top, tall, clad, jut) {
    const { h } = this, f = h.d / 2, e = this.hh = top - tall, z = h.d * .04, F = f + jut, k = Math.min(.5, tall * .55 / (F - z)), up = e + (F - z) * k, out = s => !this.covered(s * (h.w / 2 + .3), 0), l = out(-1) ? .1 : 0, g = out(1) ? .1 : 0, L = h.w + l + g, x = (g - l) / 2, dark = this.roof.clone().multiplyScalar(.72); this.rise = tall; this.clad = clad; this.jut = jut; this.slope = [z, up, k];
    this.add(prism(h.w, [[[-f, e], [z, e], [z, top]], [[z, e], [f, e], [z, up]], [[f, e], [f, e + jut * k], [z, up]]]), TR(0, 0, 0), this.wall, this.k);
    const lay = (z0, y0, z1, y1) => { const w = Math.hypot(z1 - z0, y1 - y0), a = Math.atan2(y0 - y1, z1 - z0); this.add(G.box, TR(x, (y0 + y1) / 2 + Math.cos(a) * .05, (z0 + z1) / 2 + Math.sin(a) * .05, 0, L, .1, w, a), this.roof, TILE); };
    const fall = (top - e) / (z + f); lay(z, up, F + .16, e - .16 * k); lay(-f - .2, e - .2 * fall, z + .06, top + .06 * fall);
    this.add(G.box, TR(x, (up + top) / 2, z + .05, 0, L, top - up + .1, .1), this.roof.clone().multiplyScalar(1.12), HUNG); this.add(G.box, TR(x, top + .1, z + .03, 0, L + .02, .1, .2), dark);
    if (!this.far) { this.add(G.pole, TR(x, e - .06, F + .18, 0, .1, L, .1, 0, Math.PI / 2), '#2b2b2c'); this.add(G.pole, TR(x, e - .2 * fall, -f - .24, 0, .1, L, .1, 0, Math.PI / 2), '#2b2b2c'); }
    this.eave = e;
  }
  // a window lying in the front slope of that roof
  skylight(x, pane) { const [z, y, k] = this.slope, F = this.h.d / 2 + this.jut, c = z + (F - z) * .45, a = Math.atan(k), Y = y - (c - z) * k; this.add(G.box, TR(x, Y + .12, c + .06, 0, .62, .1, .8, a), WHITE); pane(TR(x, Y + .16, c + .08, 0, .5, .06, .66, a)); }
  // a window up in a boarded gable
  loft(side, y, pane) { const f = this.h.d / 2; this.add(G.box, TR(0, y, side * (f + .07), 0, .86, 1, .07), WHITE); pane(TR(0, y, side * (f + .1), 0, .7, .84, .05)); }
  // four storeys of plain brick with a flat top
  block(top) { const { h } = this; this.hh = this.eave = top; this.rise = 0; this.clad = null; this.add(G.box, TR(0, top + .06, 0, 0, h.w + .1, .14, h.d + .1), '#8d8578'); this.add(G.box, TR(0, top + .14, 0, 0, h.w - .1, .03, h.d - .1), '#5f5a57', FELT); }
  // a brick wall standing out from the front between two homes, a little taller than the ground floor
  fin(x, out) { const f = this.h.d / 2; this.add(G.box, TR(x, 1.02, f + out / 2, 0, .2, 2.04, out), this.wall, BRICK); this.add(G.box, TR(x, 2.07, f + out / 2, 0, .24, .07, out + .04), this.wall.clone().multiplyScalar(.8), SOLDIER); }
  // a balcony with dark railings, its door behind it
  balcony(x, y, w, pane) { const f = this.h.d / 2, D = '#2f3134'; this.add(G.box, TR(x, y + .8, f + .02, 0, w - .2, 1.6, .04), WHITE); for (const s of [-1, 1]) pane(TR(x + s * (w - .3) / 4, y + .8, f + .04, 0, (w - .3) / 2 - .06, 1.44, .06)); this.add(G.box, TR(x, y - .05, f + .4, 0, w + .1, .14, .8), WHITE); this.add(G.box, TR(x, y + .72, f + .78, 0, w + .06, .06, .05), D); for (const s of [-1, 1]) this.add(G.box, TR(x + s * (w / 2 + .01), y + .72, f + .4, 0, .05, .06, .78), D); if (this.far) return; for (let i = 0, n = Math.round(w / .16); i <= n; i++) this.add(G.box, TR(x - w / 2 + w * i / n, y + .36, f + .78, 0, .03, .72, .03), D); }
  // a garage standing on its own
  lone(e, tall, door, colour) { const { h } = this; this.wing({ a: 0, b: 0, w: h.w, d: h.d }, e, tall, door, colour, !h.ridge); this.foot({ a: 0, b: 0, w: h.w, d: h.d }); }
  // a row of n flat-roofed garages: the walls, then each door
  row(m, base, g, n, dig) {
    this.m = m; this.b.flat = base; this.k = BRICK; this.wall = new T.Color('#a3705a'); const cell = g.w / n, holes = Array.from({ length: n }, (_, i) => { const c = (i + .5) * cell - g.w / 2; return [c - cell / 2 + .14, c + cell / 2 - .14, 0, 1.53]; });
    this.add(G.box, TR(0, (g.top - dig) / 2, -SET / 2, 0, g.w, g.top + dig, g.d - SET), this.wall, BRICK, g.top - .15); this.add(G.box, TR(0, -dig / 2, 0, 0, g.w, dig, g.d), this.wall, BRICK); this.add(face(g.w, 0, g.top, holes, SET), TR(0, 0, g.d / 2), this.wall, BRICK, g.top - .15); if (g.sheet) this.add(G.box, TR(0, g.top + .1, 0, 0, g.w + .2, .15, g.d + .3, -.05), '#918f89', Math.abs(g.dz) > .7 ? SHEET : SHEET + 1); else this.add(G.box, TR(0, g.top + .05, 0, 0, g.w + .16, .14, g.d + .16), '#5f5a57', FELT); this.foot({ a: 0, b: 0, w: g.w, d: g.d });
  }
  shutter(x, g, n, colour) { const w = g.w / n - .28; this.add(G.box, TR(x, .765, g.d / 2 - SET, 0, w, 1.53, .06), WHITE, PLAIN, 1.53); this.add(G.box, TR(x, .74, g.d / 2 - SET + .02, 0, w - .12, 1.47, .08), colour, BOARD, 1.53); }
  // an extension or second wing; door: width of a garage door in its front
  wing(p, e, tall, door, colour, turn = p.w < p.d) {
    const long = !turn, f = p.b + p.d / 2, eo = p.big ? .26 : .14, flat = this.flats && !p.big; if (flat) { this.add(G.box, TR(p.a, e + .02, p.b, 0, p.w + .2, .26, p.d + .2), WHITE); this.add(G.box, TR(p.a, e + .16, p.b, 0, p.w + .12, .05, p.d + .12), '#6a6662', FELT); }
    let low = flat ? -.1 : this.pitched(p.a, e, p.b, long ? 0 : 1, long ? p.w : p.d, long ? p.d : p.w, tall, eo, p.big ? .16 : .1); low += e;
    this.add(G.box, TR(p.a, e / 2, p.b - (door ? SET / 2 : 0), 0, p.w, e, p.d - (door ? SET : 0)), this.wall, this.k, low, long ? 1 : 0);
    if (door) { const t = Math.min(1.6, e - .22); this.add(face(p.w, 0, e, [[-door / 2, door / 2, 0, t]], SET), TR(p.a, 0, f), this.wall, this.k, low, long ? 1 : 0); this.add(G.box, TR(p.a, t / 2, f - SET, 0, door, t, .06), WHITE, PLAIN, t); this.add(G.box, TR(p.a, t / 2 - .03, f - SET + .02, 0, door - .14, t - .06, .08), colour, BOARD, t); this.add(G.box, TR(p.a, t + .08, f + .005, 0, door + .2, .16, .02), this.wall.clone().multiplyScalar(.86), SOLDIER, low); }
  }
  // a window or door: `side` 1 front, -1 back. pane(t) draws the glass, which glows at dusk
  hole(side, x, y, w, t) { (side > 0 ? this.front : this.back).push(side > 0 ? [x - w / 2, x + w / 2, y - t / 2, y + t / 2] : [-x - w / 2, -x + w / 2, y - t / 2, y + t / 2]); }
  window(side, x, y, w, t, pane, bars = 1) {
    if (this.far) bars = 0;
    this.hole(side, x, y, w, t); const f = this.h.d / 2, at = (dx, dy, dz, sx, sy, sz) => TR(x + dx, y + dy, side * (f + (side > 0 && this.clad && y > 2 ? this.jut : 0) + dz), 0, sx, sy, sz), on = side > 0 && this.clad && y > 2 ? .06 : 0, deep = (on ? .04 : SET), W = (g, c) => this.add(G.box, g, c, PLAIN);
    W(at(0, 0, -deep + .02, w, t, .06), WHITE); const pw = (w - .1) / (bars + 1);
    for (let i = 0; i <= bars; i++) { const c = -w / 2 + .05 + pw * (i + .5); pane(at(c, 0, -deep + .04, pw - .07, t - .16, .06)); if (i && w > 1) W(at(c, t * .2, -deep + .06, pw - .07, .05, .06), WHITE); }
    if (this.far) return; W(at(0, -t / 2 - .035, on + .02, w + .2, .07, .16), '#d9d0c0');                                                                                  // sill
    if (this.k === STONE) { const over = Math.max(.04, Math.min(.2, this.eave - .14 - y - t / 2)); W(at(0, t / 2 + over / 2 - .01, .01, w + .34, over, .05), SAND); for (const s of [-1, 1]) W(at(s * (w / 2 + .07), 0, .01, .14, t, .05), SAND); } else if (!on && this.k !== PLAIN) this.add(G.box, at(0, t / 2 + .08, .005, w + .2, .16, .02), this.wall.clone().multiplyScalar(.86), SOLDIER, this.eave, this.h.ridge ? 1 : 0);              // bricks on end over the top
  }
  door(x, w, t, colour, pane, at) {                             // at: how far forward the wall is there. On an extension it stands on the wall, with no hole
    const f = this.h.d / 2, set = at < f + .02, out = set ? f : at + SET - .02, W = (dx, y, dz, sx, sy, sz, c) => this.add(G.box, TR(x + dx, y, out + dz, 0, sx, sy, sz), c, PLAIN); if (set) this.hole(1, x, t / 2, w, t);
    W(0, t / 2, -SET + .01, w, t, .06, WHITE); W(0, t / 2 - .03, -SET + .03, w - .16, t - .08, .08, colour); W(-w * .3, t * .5, -SET + .085, .05, .12, .04, '#d9c48a'); pane(TR(x, t * .77, out - SET + .05, 0, w * .4, .32, .06)); W(0, .04, set ? .1 : 0, w + .16, .1, .3, '#b7ab9b');
  }
  // the lean-to by the door of a Holbeck terrace: a boarded store from x0 to x1, coming `out` from the wall, under a flat roof that carries on over the door
  store(x0, x1, out, door, e = 1.82) {
    const f = this.h.d / 2, w = x1 - x0, x = (x0 + x1) / 2, a = Math.min(x0, door - .62), b = Math.max(x1, door + .62), W = '#e9e5db'; this.add(G.box, TR(x, e / 2, f + out / 2, 0, w, e, out), W, BOARD, e); this.foot({ a: x, b: f + out / 2, w, d: out });
    this.add(G.box, TR(x, e + .06, f + out / 2 + .03, 0, w + .12, .16, out + .06), W); this.add(G.box, TR(x, e + .15, f + out / 2 + .02, 0, w + .04, .03, out), '#77736d', FELT); this.add(G.box, TR((a + b) / 2, e + .07, f + .34, 0, b - a, .13, .68), W); this.add(G.box, TR((a + b) / 2, e + .145, f + .33, 0, b - a - .06, .03, .64), '#77736d', FELT);
  }
  // the white boarding that runs up the front and back of the flats, round one column of windows. Call it once the windows are in
  panel(side, x, w, y0, y1) { const l = side > 0 ? this.front : this.back, u = side * x, f = this.h.d / 2; this.add(face(w, y0, y1, l.map(([a, b, c, d]) => [a - u, b - u, c, d]), .05), side > 0 ? TR(x, 0, f + .045) : TR(x, 0, -f - .045, Math.PI), '#e9e5db', SLAT, this.eave); }
  // a window in the front of the roof, under a little flat roof of its own
  dormer(x, pane) { const { h, hh, rise: R } = this, s = h.d / 2, z = s * .6, y = hh + R * .4 - .12, t = 1.2, back = Math.min(z, t / R * s + .1); this.add(G.box, TR(x, y + t / 2, z - back / 2, 0, 1.35, t, back), this.roof.clone().multiplyScalar(.9)); this.add(G.box, TR(x, y + t / 2, z + .01, 0, 1.35, t, .06), WHITE); for (const d of [-.29, .29]) pane(TR(x + d, y + t / 2 + .02, z + .05, 0, .5, .84, .06)); this.add(G.box, TR(x, y + t + .05, z - back / 2 + .1, 0, 1.6, .11, back + .32), WHITE); this.add(G.box, TR(x, y + t + .115, z - back / 2 + .1, 0, 1.52, .03, back + .26), '#6d7176', FELT); }
  // a way through the ground floor of the flats, dark inside
  arch(x, w, t) { this.hole(1, x, t / 2, w, t); this.add(G.box, TR(x, t / 2, this.h.d / 2 - SET + .02, 0, w, t, .04), '#2c2622', PLAIN, .5); this.add(G.box, TR(x, t + .09, this.h.d / 2 + .005, 0, w + .24, .18, .03), '#d9d3c4'); }
  chimney(x, y, z) { this.add(G.box, TR(x, y, z, 0, .58, 1.4, .58), this.wall, this.k); if (this.far) return; this.add(G.box, TR(x, y + .6, z, 0, .7, .16, .7), this.wall.clone().multiplyScalar(.86), this.k); this.add(G.cab, TR(x, y + .71, z, 0, .58, .07, .58), '#9a9082', CONCRETE); for (const d of [-.13, .13]) this.add(G.pole, TR(x + d, y + .85, z, 0, .2, .32, .2), '#b9623f', CLAY, y + 1.01); }   // a brick cap, a bed of mortar and two clay pots
  // draws something finer than `shapes`, [what, where] each, which is what bushes keep clear of: so making a thing better never moves a bush
  as(shapes, draw) { const b = this.b, log = b.log; for (const [g, t] of shapes) log?.add(g, this.m.clone().multiply(t), b.flat, log.house); b.log = null; draw(); b.log = log; }
  // a tiled roof over a front door, leaning on the wall at z, on a white frame
  porch(x, z) { this.add(G.box, TR(x, 2.03, z + .3, 0, 1.34, .07, .7, .38), this.roof, TILE); this.add(G.box, TR(x, 1.99, z + .29, 0, 1.28, .07, .66, .38), WHITE); this.add(G.box, TR(x, 1.86, z + .56, 0, 1.3, .13, .06), WHITE); for (const s of [-1, 1]) this.add(G.box, TR(x + s * .6, 1.86, z + .28, 0, .06, .1, .56), WHITE); }
  // a garden shed: lapped boards, a felt roof, a door and a little window. look: 0 to 1, which colour it was painted
  shed(t, look, floor) {
    const [wall, trim, felt] = [['#9a7350', '#7d5b40', '#6f6c66'], ['#a98159', '#856344', '#7a6859'], ['#8b694c', '#6d5039', '#687069'], ['#7f8f76', '#dcd6c6', '#6f6c66'], ['#7c909b', '#dcd6c6', '#7a7169']][look * 5 | 0], A = (g, q, c, k, e) => this.add(g, t.clone().multiply(q), c, k, e), a = Math.atan2(.5, .75), w = Math.hypot(.5, .75);
    this.as([[G.box, t.clone().multiply(TR(0, .75, 0, 0, 1.5, 1.5, 1.2))], [G.gable, t.clone().multiply(TR(0, 1.5, 0, 0, 1.7, .5, 1.5))]], () => {
      A(G.box, TR(0, .75, 0, 0, 1.5, 1.5, 1.2), wall, BOARD, 1.6); A(G.gable, TR(0, 1.5, 0, 0, 1.5, .44, 1.3), wall, BOARD);
      for (const s of [-1, 1]) { A(G.box, TR(0, 1.75 + .02, s * .375, 0, 1.7, .05, w, s * a), felt, FELT); for (const e of [-1, 1]) { A(G.box, TR(e * .74, .75, s * .59, 0, .07, 1.5, .07), trim); A(G.box, TR(e * .84, 1.74, s * .375, 0, .04, .1, w, s * a), trim); } }
      A(G.box, TR(-.3, .7, .61, 0, .62, 1.3, .05), trim, SLAT, 1.6); for (const y of [.3, 1.1]) A(G.box, TR(-.3, y, .64, 0, .56, .07, .03), wall); A(G.box, TR(-.07, .72, .65, 0, .04, .1, .04), '#3b3d3e');
      A(G.box, TR(.36, .98, .61, 0, .46, .42, .05), trim); A(G.box, TR(.36, .98, .625, 0, .36, .32, .05), '#2b3440'); });
  }
  // a wheelie bin, its front to +z: narrower at the foot, a lid that slopes forward with a bar behind it, two wheels. number: the house's, painted on the front, or 0
  bin(t, colour, number, s = 1, log = [[G.box, TR(0, .38, 0, 0, .42, .72, .46)], [G.box, TR(0, .77, 0, 0, .46, .07, .5)]]) {
    const A = (g, q, c, k) => this.add(g, t.clone().multiply(q), c, k), lid = new T.Color(colour).multiplyScalar(1.12);
    this.as(log.map(([g, q]) => [g, t.clone().multiply(q)]), () => {
      A(G.tub, TR(0, .4 * s, 0, 0, .4 * s, .7 * s, .42 * s), colour, BIN); A(G.box, TR(0, .775 * s, .01, 0, .48 * s, .05 * s, .53 * s, .1), lid, BIN); A(G.box, TR(0, .77 * s, -.28 * s, 0, .38 * s, .05 * s, .06 * s), colour, BIN);
      for (const e of [-1, 1]) A(G.pole, TR(e * .2 * s, .1 * s, -.19 * s, 0, .2 * s, .06, .2 * s, 0, Math.PI / 2), '#1f2122');
      if (number) { this.b.along = 1; A(G.box, TR(0, .45, .222, -Math.PI / 2, .02, .24, .26, 0, -.035), colour, NUMBER + number); this.b.along = 0; } });
  }
  finish() {
    const { h, hh, eave } = this, f = h.d / 2, R = TR(0, 0, -f, Math.PI), way = h.ridge ? 1 : 0;
    this.add(G.box, TR(0, hh / 2, 0, 0, h.w, hh, h.d - SET * 2), this.wall, this.k, eave, way); if (this.jut) this.add(face(h.w, 0, 1.92, this.front, SET), TR(0, 0, f), this.wall, this.k, 1.92, way); else this.add(face(h.w, 0, hh, this.front, SET), TR(0, 0, f), this.wall, this.k, eave, way); this.add(face(h.w, 0, hh, this.back, SET), R, this.wall, this.k, eave, way);
    if (this.clad) { const tiles = this.clad === 'tiles', c = !tiles ? (this.boards ? new T.Color(this.boards) : this.trim) : this.hung ? this.roof.clone().lerp(new T.Color(this.hung), .8) : this.roof.clone().lerp(new T.Color('#a5563c'), .35), k = tiles ? HUNG : this.upright ? SLAT : BOARD; this.add(face(h.w - .04, 1.92, hh, this.front, .06 + this.jut), TR(0, 0, f + .06 + this.jut), c, k, eave, way); if (this.wrap) { this.add(face(h.w - .04, 1.92, hh, this.back, .06), TR(0, 0, -f - .06, Math.PI), c, k, eave, way); for (const s of [-1, 1]) { this.add(G.box, TR(s * (h.w / 2 + .02), (1.92 + hh) / 2, 0, 0, .05, hh - 1.92, h.d + .08), c, k); this.add(G.gable, h.ridge ? TR(s * (h.w / 2 + .02), hh, 0, 0, .05, this.rise, h.d) : TR(0, hh, s * (f + .04), Math.PI / 2, .05, this.rise, h.w), c, k); } }
      // tiles or boards that carry on round the ends and up the gables
      if (this.hung && h.ridge) for (const s of [-1, 1]) { this.add(G.box, TR(s * (h.w / 2 + .02), (1.92 + hh) / 2, .02, 0, .05, hh - 1.92, h.d + .08), c, k); this.add(G.gable, TR(s * (h.w / 2 + .02), hh, 0, 0, .05, this.rise, h.d), c, k); } }
    if (h.ridge && !this.far && !this.jut && this.rise) for (const s of [-1, 1]) { const x = [h.w / 2 - .16, .16 - h.w / 2].find(x => ![-.12, .12].some(d => this.covered(x + d, s * (f + .15)))); if (x !== undefined) this.add(G.pole, TR(x, eave / 2, s * (f + (s > 0 && this.clad ? .11 : .05)), 0, .08, eave, .08), this.pipe); }                       // downpipes
    if (this.k === STONE) for (const a of [-1, 1]) for (const b of [-1, 1]) if (!this.covered(a * (h.w / 2 + .12), b * (h.d / 2 + .12))) this.add(G.box, TR(a * (h.w / 2 - .13), eave / 2, b * (f - .13), 0, .3, eave, .3), SAND, QUOIN, eave);   // dressed corners
    for (const q of [{ a: 0, b: 0, w: h.w, d: h.d }, ...h.parts]) this.foot(q);
  }
  // soft shade on the ground round the foot of the walls, fading out over half a metre or so
  foot({ a, b, w, d }) {
    const e = this.m.elements, key = Math.floor(e[12] / 44) + ',' + Math.floor(e[14] / 44), { p, c } = this.shades.get(key) || this.shades.set(key, { p: [], c: [] }).get(key), at = (x, z, k) => { const X = e[0] * x + e[8] * z + e[12], Z = e[2] * x + e[10] * z + e[14]; p.push(X, rise(X, Z) + .045, Z); c.push(.1, .05, .03, k); }, O = .75, K = .62;
    for (const [ux, uz, half, off] of [[1, 0, w / 2, d / 2], [-1, 0, w / 2, d / 2], [0, 1, d / 2, w / 2], [0, -1, d / 2, w / 2]]) {
      const n = Math.ceil(half * 2 / .8), P = (s, o, k) => ux ? at(a + ux * s, b + ux * (off + o), k) : at(a + uz * (off + o), b - uz * s, k);
      for (let i = 0; i < n; i++) { const s0 = -half + half * 2 * i / n, s1 = -half + half * 2 * (i + 1) / n; P(s0, 0, K); P(s0, O, 0); P(s1, O, 0); P(s0, 0, K); P(s1, O, 0); P(s1, 0, K); }
      for (let i = 0; i < 3; i++) { const g = i * Math.PI / 6, k = (i + 1) * Math.PI / 6; P(half, 0, K); P(half + Math.sin(g) * O, Math.cos(g) * O, 0); P(half + Math.sin(k) * O, Math.cos(k) * O, 0); }
    }
  }
  into(scene) {
    this.b.meshes(mats.house).forEach(m => scene.add(m));
    const mat = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    for (const { p, c } of this.shades.values()) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.BufferAttribute(new Uint8Array(c.map(v => v * 255)), 4, true)); const m = new T.Mesh(g, mat); m.renderOrder = -1; scene.add(m); }
  }
}
