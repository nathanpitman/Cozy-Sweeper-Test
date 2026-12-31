// The big buildings round Tawny Owl Square: the school, the community centre, and the shops with flats above.
// Where each stands and how high it is come from OpenStreetMap and the height survey. How each looks was drawn by eye from photographs (none is used in the game). Backs and sides the photographs don't show are guesses.
import * as T from './lib/three.js';
import { G, TR } from './gfx.js';
import { BRICK, TILE, PLAIN, SLAT } from './detail.js';
const WHITE = '#f1ede2', RENDER = '#ebe6d9', RED = '#c67c5c', BUFF = '#cfae74', ORANGE = '#d19a68', METAL = '#b9c0c4', SLATE = '#5b616a', FRAME = '#8f979b', DARK = '#2b3440', LIT = '#ffc56e';
// flat pieces in map metres, four corners each. Drawn from both sides, or walls only from outside, so nothing shows through where the view cuts a building away
const sheet = (l, out) => { const v = []; for (const [a, b, c, d] of l) { v.push(...a, ...c, ...b, ...a, ...d, ...c); if (!out) v.push(...a, ...b, ...c, ...a, ...c, ...d); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; };

// b: the building (see blocks in town.js), sides: its walls, front: the one the sign goes on, dig: how far the footings reach down. lit: which windows glow at dusk, always the same ones
export function estate(b, { X, win, base, dig, sides, front, sign }) {
  let n = 0; const seed = b.x0 * 7.3 + b.z0, lit = () => { const s = Math.sin(++n * 12.99 + seed) * 43758.5; return s - Math.floor(s) < .55 ? LIT : DARK; }, WORLD = TR(0, 0, 0), at = m => X.at(m, base), box = (x, y, z, w, h, d, c, k = PLAIN, e = 99) => X.add(G.box, TR(x, y, z, 0, w, h, d), c, k, e), glass = (g, t, c = DARK) => win.add(g, X.m.clone().multiply(t), c);
  const pane = (x, y, z, w, h, cols = 1, c = lit(), rim = WHITE) => { box(x, y, z, w + .18, h + .18, .1, rim); const p = w / cols; for (let i = 0; i < cols; i++) glass(G.box, TR(x - w / 2 + (i + .5) * p, y, z + .05, 0, p - .07, h - .04, .06), c); };
  const face = s => TR(s.p[0] + s.ux * s.l / 2, 0, s.p[1] + s.uz * s.l / 2, Math.atan2(s.nx, s.nz)), tri = (x, y, z, w, h, d) => TR(x, y, z, Math.PI / 2, d, h, w);        // a gable end facing out
  // a pitched roof whose ridge runs back from the wall: across w, from z0 back to z1
  const roof = (x, e, w, tall, z0, z1, c, k, over = .3) => { const a = Math.atan2(tall, w / 2), run = w / 2 + over, sl = run / Math.cos(a), len = z0 - z1; for (const s of [-1, 1]) { X.add(G.box, TR(x + s * run / 2, e + tall - run * Math.tan(a) / 2 + .06, (z0 + z1) / 2, 0, sl, .14, len, 0, -s * a), c, k); X.add(G.box, TR(x + s * run / 2, e + tall - run * Math.tan(a) / 2 + .02, z0 + .02, 0, sl, .24, .1, 0, -s * a), WHITE); } };
  const walls = (c, e, y0 = -dig) => { at(WORLD); X.add(sheet(b.P.map((p, i) => { const q = b.P[(i + 1) % b.P.length]; return [[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], e, q[1]], [p[0], e, p[1]]]; }), true), WORLD, c, BRICK, e); };

  if (b.kind === 'community') {                                 // red brick, a wide gable to the square with a tall glass front in the middle of it
    const e = 2.45, W = front.l, L = sides.find(s => s !== front && Math.abs(s.l - W) > 1).l, tall = b.top - e; walls(RED, e); at(face(front));
    for (const z of [-.05, .05 - L]) X.add(G.gable, tri(0, e, z, W, tall, .1), RED, BRICK); roof(0, e, W, tall, .55, -L - .4, METAL, SLAT, .5);
    const w = 3.9, h = e + .35, up = tall * w / W; box(0, h / 2, .02, w + .3, h, .14, FRAME); X.add(G.gable, tri(0, h, .02, w + .3, up + .12, .14), FRAME);
    for (let i = 0; i < 6; i++) { const u = (i + .5) * w / 6 - w / 2; for (const [y, t] of [[.95, 1.7], [2.3, .86]]) glass(G.box, TR(u, y, .1, 0, w / 6 - .07, t, .06), i < 2 || y > 2 ? LIT : DARK); } glass(G.gable, tri(0, h, .1, w - .25, up - .1, .06), LIT);
    for (const s of [-1, 1]) { pane(s * (w / 2 + .95), 1.02, .03, 1.2, 1.8, 2, lit(), FRAME); box(-w / 3 + s * .12, .95, .16, .05, .5, .05, '#d5d8d8'); }
    box(-W / 2 + 1.35, 1.15, .06, 1.15, .8, .08, WHITE); box(-W / 2 + 1.35, 1.15, .1, 1.0, .66, .06, '#2f62a8'); box(0, .03, .5, 3.2, .06, 1, '#a9a39a');
    for (const s of sides) if (Math.abs(s.l - L) < 1) { at(face(s)); for (let i = 0; i < 6; i++) pane((i + .5) * s.l / 6 - s.l / 2, 1.35, .02, 1.1, .9, 2); }
    sign('COMMUNITY CENTRE', 2.62, 3.7, '#5d6a70');
  } else if (b.kind === 'shops') {                              // brick, with a white gable to every bay and the roofs running back from them. The longer block has shops along the ground floor, and railings across the tall windows above
    const L = front.l, D = sides.find(s => Math.abs(s.l - L) > 1).l, bays = Math.round(L / 7.7), w = L / bays, tall = 2.3, e = b.top - tall, shop = L > 27, fl = (e - 2.5) / 2; walls(ORANGE, e); at(face(front));
    for (let i = 0; i < bays; i++) { const x = (i + .5) * w - L / 2, g = w * .66; for (const z of [-.05, .05 - D]) X.add(G.gable, tri(x, e, z, w, tall, .1), ORANGE, BRICK); roof(x, e, w, tall, .35, -D - .3, SLATE, TILE, 0);
      box(x, (2.5 + e) / 2, .28, g, e - 2.5, .56, RENDER); X.add(G.gable, tri(x, e, .28, g, tall * .66, .56), RENDER); roof(x, e, g, tall * .66, .95, 0, SLATE, TILE, .2);
      for (let f = 0; f < 2; f++) { const y = 2.5 + fl * (f + .5); for (const s of [-1, 1]) pane(x + s * g * .24, y, .57, 1.15, 1.15, 2); if (i < bays - 1) { pane(x + w / 2, y, .02, 1, 1.4, 2); box(x + w / 2, y - .02, .3, 1.36, .05, .05, '#33383c'); box(x + w / 2, y - .72, .3, 1.36, .05, .05, '#33383c'); for (let k = 0; k < 8; k++) box(x + w / 2 - .66 + k * 1.32 / 7, y - .37, .3, .035, .7, .035, '#33383c'); for (const k of [-1, 1]) box(x + w / 2 + k * .66, y - .37, .15, .035, .7, .3, '#33383c'); } }
      if (shop) { const mid = i > 0 && i < bays - 1; pane(x, 1.1, .03, mid ? w - .5 : w - .9, 1.75, 4, LIT, '#50565b'); if (!mid) box(x, 2.2, .3, w - .3, .36, .6, i ? '#2f4a3c' : '#27324a'); } else for (const s of [-1, 0, 1]) pane(x + s * w * .3, 1.2, .02, 1.15, 1.2, 2); }
    for (const s of sides) if (s !== front) { at(face(s)); const k = Math.floor(s.l / 2.5); for (let i = 0; i < k; i++) for (let f = 0; f < 3; f++) pane((i + .5) * s.l / k - s.l / 2, f ? 2.5 + fl * (f - .5) : 1.2, .02, 1.05, 1.1, 2); }
    if (shop) { at(face(front));                                // from Nathan: an estate agent's, then a food shop with a made-up name across the middle under one long grey ribbed front, then a small cafe
      const cw = w * (bays - 2); X.add(G.box, TR(0, 2.24, .33, 0, cw - .1, .62, .66), '#66747d', SLAT); box(0, 1.94, .34, cw - .06, .06, .7, '#4b565d'); box(-cw / 2 + .02, 1.05, .1, .7, 1.85, .2, '#4b565d'); box(-cw / 2 + .02, 1.2, .22, .5, .8, .06, '#3f9fc4'); glass(G.box, TR(-cw / 2 + .02, 1.32, .26, 0, .34, .26, .04));   // the cash machine
      sign('ESTATE AGENTS', 2.2, 2.7, '#27324a', -L / 2 + w / 2, .62); sign('cooop', 2.26, 3.6, '#66747d', -cw / 2 + 2.2, .68, '#9fe0ea'); sign('CAFE', 2.2, 2.7, '#2f4a3c', L / 2 - w / 2, .62); }
  } else {                                                      // the school: buff brick under one long bent roof of pale metal with a row of windows along its ridge, and a hall towards the square with a tall glass front
    const e = 2.95, H = b.top + .2, P = b.P, mix = (a, c, t) => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]; walls(BUFF, e);
    // three cuts across the building, at each end and at the bend: its outer wall, then its inner one
    const cuts = [[P[2], P[1]], [mix(P[3], P[5], .5), mix(P[0], P[8], .5)], [P[6], P[7]]], grow = cuts.map((c, i) => { if (i === 1) return c; const o = cuts[1], k = i ? 1.03 : 1.04; return c.map((p, j) => mix(o[j], p, k)); }), row = (t, y) => grow.map(([a, c]) => { const [x, z] = mix(a, c, t); return [x, y, z]; });
    const A = row(-.05, e - .05), B = row(.5, H), C = row(.5, H - 1), D = row(1.05, e - .05), strip = (p, q) => [0, 1].map(i => [p[i], p[i + 1], q[i + 1], q[i]]), metal = (l, c = METAL, k = SLAT) => X.add(sheet(l), WORLD, c, k);
    metal(strip(A, B)); metal(strip(C, D)); metal(strip(B, C), WHITE, PLAIN); const lift = (r, d) => r.map(([x, y, z]) => [x, y + d, z]); metal([...strip(A, lift(A, -.28)), ...strip(D, lift(D, -.28))], WHITE, PLAIN); metal(strip(lift(A, -.04), lift(D, -.04)), '#8d8a84', PLAIN);
    for (const i of [0, 2]) X.add(sheet([[A[i], B[i], C[i], D[i]]]), WORLD, BUFF, BRICK);
    for (const i of [0, 1]) { const p = C[i], q = C[i + 1], l = Math.hypot(q[0] - p[0], q[2] - p[2]), k = Math.floor(l / 1.7); for (let j = 0; j < k; j++) { const u = (j + .5) / k; win.add(G.box, TR(p[0] + (q[0] - p[0]) * u, H - .5, p[2] + (q[2] - p[2]) * u, Math.atan2(-(q[2] - p[2]), q[0] - p[0]), l / k - .14, .62, .1), lit()); } }
    const hall = sides.find(s => s.p === P[9]);                 // the end of the wing nearest the square
    for (const s of sides) { if (s === hall || s.l < 6) continue; at(face(s)); const k = Math.floor(s.l / 2.4); for (let i = 0; i < k; i++) pane((i + .5) * s.l / k - s.l / 2, 1.45, .02, 1.6, 1.15, 2); }
    at(face(hall)); { const w = hall.l, tall = H - e - .1; X.add(G.gable, tri(0, e, -.05, w, tall, .1), BUFF, BRICK); roof(0, e, w, tall, .7, -19, METAL, SLAT, .5);
      const g = 2.3, y = H - 1.1; box(0, y / 2, .03, g + .24, y, .12, WHITE); for (const s of [-1, 1]) for (let j = 0; j < 4; j++) glass(G.box, TR(s * g / 4, (j + .5) * y / 4, .1, 0, g / 2 - .08, y / 4 - .08, .06), j < 2 ? LIT : DARK); for (const s of [-1, 1]) for (const u of [.24, .36]) pane(s * w * u, 1.4, .02, .62, 1.2);
      sign('SCHOOL', 2.3, 2.6, '#2f5f93', -w * .3, .06); }
    }
}
