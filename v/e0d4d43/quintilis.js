// The play area and the way in to Quintilis, drawn after photographs of the real ones (reference/quintilis, looked at, never used in the game).
// Nothing here throws the town's dice or is counted by the leaves, so saved streets stay as they are
import * as T from './lib/three.js';
import * as M from './map.js';
import { Batch, G, TR } from './gfx.js';
import { rise } from './ground.js';

const RED = '#c02b30', BLUE = '#2b4a8f', YELLOW = '#e6bd2c', GREEN = '#2f7a4d', LEG = '#2a6156', STEEL = '#c3c8ca', BLACK = '#24262a', TIMBER = ['#77684c', '#6b5e45', '#82724f'];
const on = (S, m) => (g, t, c) => S.add(g, m.clone().multiply(t), c);
// a bar from one place to another, all measured from the middle of the thing it belongs to
const bar = (A, a, b, w, c) => { const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(); A(G.pole, new T.Matrix4().compose(new T.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), new T.Vector3(w, l, w)), c); };

// ---------- the play area: a log slide, swings with two toddler seats and a spinner, on bark chippings held back by old timbers. No fence round it
export const FLOOR = [.56, .31, .13];
export function playground(solid, info) {
  const P = M.playArea, r = M.rng(733), C = info.play, L = [(P[1][0] + P[2][0]) / 2 - (P[0][0] + P[4][0]) / 2, (P[1][1] + P[2][1]) / 2 - (P[0][1] + P[4][1]) / 2], l = Math.hypot(...L), ux = L[0] / l, uz = L[1] / l;
  const level = (x, z, f) => { solid.flat = rise(x, z); f(); solid.flat = null; }, at = (s, o = 0) => [C[0] + ux * s + uz * o, C[1] + uz * s - ux * o];
  // swings: a red bar on blue legs, with a green leg out to each side
  const x = C[0] + .3, z = C[1] - 1.6; level(x, z, () => { const A = on(solid, TR(x, 0, z)); bar(A, [-1.62, 2.12, 0], [1.62, 2.12, 0], .1, '#a5382c');
    for (const k of [-1, 1]) { A(G.round, TR(k * 1.5, 2.12, 0, 0, .2, .2, .2), '#b23b2d'); for (const q of [-1, 1]) bar(A, [k * 1.5, 2.1, 0], [k * 1.55, 0, q * .95], .085, '#3b5f9e'); bar(A, [k * 1.52, 2.1, 0], [k * 2.3, 0, .35], .085, GREEN); } });
  info.swing = [x, 2.1 + rise(x, z), z];
  // the slide: two slopes of painted logs leaning together, open underneath, with a steel chute down one of them
  { const [x, z] = at(4.6), H = 1.75, E = .55, R = 1.5, n = Math.hypot(H - E, R), t = Math.atan2(H - E, R), W = 2.3, A = on(solid, TR(x, 0, z, Math.atan2(-ux, -uz))); info.slide = [x, z];
    level(x, z, () => {
      for (const q of [1, -1]) { A(G.box, TR(0, (H + E) / 2 - .07, q * R / 2, 0, W, .05, n, q * t), '#7a5a3a'); const logs = 11; for (let i = 0; i < logs; i++) { const a = -W / 2 + .1 + (W - .2) * i / (logs - 1); bar(A, [a, H, 0], [a, E, q * R], .19, [BLUE, RED, YELLOW][(i < 6 ? i : 10 - i) % 3]); }
        for (const [k, f] of [.2, .42, .64, .86].entries()) for (const s of [-1, 1]) { const y = H + (E - H) * f + .13, b = q * (R * f + .08); bar(A, [s * .36, y, b], [s * 1.08, y, b], .13, [YELLOW, BLUE, YELLOW, RED][k]); }
        for (const s of [-1, 1]) { bar(A, [s * 1.0, E - .02, q * R * .96], [s * 1.12, 0, q * R * .7], .1, LEG); bar(A, [s * 1.0, E, q * R * .9], [s * 1.0, H - .25, q * .1], .07, LEG); A(G.cyl, TR(s * .8, .2, q * 1.42, 0, .26, .05, .26), BLACK); bar(A, [s * .8, 0, q * 1.42], [s * .8, .2, q * 1.42], .06, LEG); } }
      bar(A, [-W / 2 - .06, H + .06, 0], [W / 2 + .06, H + .06, 0], .2, RED); for (const q of [1, -1]) bar(A, [-W / 2 - .04, E + .02, q * R], [W / 2 + .04, E + .02, q * R], .15, RED);
      const run = [[2.0, -.12], [1.92, .1], [.74, 1.62], [.42, 2.2], [.28, 2.75], [.2, 3.7]]; for (let i = 1; i < run.length; i++) { const [y0, z0] = run[i - 1], [y1, z1] = run[i], a = Math.atan2(y0 - y1, z1 - z0), d = Math.hypot(y0 - y1, z1 - z0) + .03; A(G.box, TR(0, (y0 + y1) / 2, (z0 + z1) / 2, 0, .52, .04, d, a), STEEL); for (const s of [-1, 1]) A(G.box, TR(s * .27, (y0 + y1) / 2 + .06, (z0 + z1) / 2, 0, .035, .13, d, a), '#aab0b3'); }
      A(G.box, TR(0, .1, 3.45, 0, .3, .2, .1), LEG);
      for (const s of [-1, 1]) { const loop = [[1.75, .3], [2.2, .12], [2.42, -.1], [2.38, -.32], [2.1, -.42]]; for (let i = 1; i < loop.length; i++) bar(A, [s * .3, ...loop[i - 1]], [s * .3, ...loop[i]], .05, '#d6dadb'); } }); }
  // the spinner: a striped post with two wings to sit on and a ring to stand on
  { const [x, z] = at(-6.6, .5), A = on(solid, TR(x, 0, z, .7)); info.spinner = [x, z]; level(x, z, () => {
      A(G.cyl, TR(0, .13, 0, 0, .3, .26, .3), BLACK); for (const [y, h, c, w] of [[.33, .12, YELLOW, .34], [.5, .22, BLACK, .32], [.72, .22, YELLOW, .33], [.93, .2, BLACK, .32], [1.08, .1, YELLOW, .34], [1.27, .12, '#eadc98', .32]]) A(G.cyl, TR(0, y, 0, 0, w, h, w), c); A(G.ball, TR(0, 1.33, 0, 0, .32, .14, .32), '#eadc98');
      for (const [y, R, w] of [[.32, .46, .09], [1.17, .3, .1]]) for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, b = a + Math.PI / 6; bar(A, [Math.cos(a) * R, y, Math.sin(a) * R], [Math.cos(b) * R, y, Math.sin(b) * R], w, RED); }
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; bar(A, [0, .3, 0], [Math.cos(a) * .44, .32, Math.sin(a) * .44], .06, BLACK); }
      for (const s of [-1, 1]) { A(G.box, TR(s * .32, .72, 0, 0, .4, .16, .2, 0, s * .2), BLACK); A(G.box, TR(s * .52, .82, 0, 0, .5, .08, .42, 0, s * -.12), RED); A(G.box, TR(s * .9, .95, 0, 0, .42, .07, .34, 0, s * .55), RED); A(G.box, TR(s * 1.08, 1.12, 0, 0, .2, .06, .2, 0, s * .8), RED); } }); }
  // timbers along the uphill side and both ends, stepping up and down. The side by the track is open
  for (const [i, tall] of [[0, .42], [1, .3], [4, .34]]) { const p = P[i], q = P[(i + 1) % 5], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz), n = Math.max(1, Math.round(l / 1.7)), a = Math.atan2(dx, dz); for (let k = 0; k < n; k++) { const h = tall + [0, .1, .2, .08][(k + i) % 4], f = (k + .5) / n; for (const y of [.25, .75]) solid.add(G.box, TR(p[0] + dx * f, h * y, p[1] + dz * f, a, .15, h * .47, l / n - .03), TIMBER[(k * 2 + (y > .5) + i) % 3]); solid.add(G.box, TR(p[0] + dx * k / n, h / 2 + .06, p[1] + dz * k / n, a, .2, h + .12, .18), '#5f533c'); } }
  // loose chippings
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const pos = [], col = [], c = new T.Color(); for (let i = 0; i < 2600; i++) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0), a = r() * 6.28, w = .035 + r() * .035, d = .015 + r() * .015, k = r(); if (!M.inside(P, x, z)) continue; c.set(['#dca050', '#c07c34', '#e6b46a', '#9a622c', '#cf8c3e'][k * 5 | 0]); const s = Math.sin(a), q = Math.cos(a), at = (u, v) => [x + s * u + q * v, rise(x, z) + .03 + r() * .02, z + q * u - s * v], e = [at(-w, -d), at(w, -d), at(w, d), at(-w, d)]; for (const j of [0, 1, 2, 0, 2, 3]) { pos.push(...e[j]); col.push(c.r, c.g, c.b); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); return g;
}
// a toddler's swing seat: a black cradle on two chains, hung from [0, 0]
export function cradle(b, x) { for (const k of [-.2, .2]) { b.add(G.pole, TR(x + k, -.62, 0, 0, .025, 1.24, .025), '#3a3c40'); b.add(G.box, TR(x + k, -1.32, 0, 0, .04, .24, .3), BLACK); } for (const q of [-.15, .15]) b.add(G.box, TR(x, -1.21, q, 0, .44, .05, .05), BLACK); b.add(G.box, TR(x, -1.43, 0, 0, .44, .05, .28), BLACK); }

// ---------- the way in, from the main road. label: draws words on a sheet. Yellow lines follow the kerb round both corners
const blue = (c, x, y, s) => { c.fillStyle = '#1f4fa3'; c.fillRect(x, y, s, s); c.strokeStyle = '#f7f4ea'; c.lineWidth = s * .05; c.strokeRect(x + s * .06, y + s * .06, s * .88, s * .88); c.fillStyle = '#f7f4ea'; c.fillRect(x + s * .43, y + s * .36, s * .15, s * .48); c.fillStyle = '#c4281f'; c.fillRect(x + s * .24, y + s * .2, s * .53, s * .17); };
export const noThrough = blue;
export function lines({ marks, put, flat, mats }) {
  const E = M.eastMain, main = (x, z) => M.near(x, z, w => w.kind === 'outer').d;
  for (const ring of M.road.l) for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / .5); if (l < .01) continue; const nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], s = M.inShape(M.road, m[0] + nx * .06, m[1] + nz * .06) ? 1 : -1;
    for (let k = 0; k < n; k++) { const x = a[0] + (b[0] - a[0]) * (k + .5) / n, z = a[1] + (b[1] - a[1]) * (k + .5) / n, e = E.at(E.nearS(x, z)); if (E.nearS(x, z) > 23 || Math.hypot(e.x - x, e.z - z) > 6 || main(x, z) < .25) continue; marks.add(G.box, TR(x + nx * s * .3, .068, z + nz * s * .3, Math.atan2(b[0] - a[0], b[1] - a[1]), .1, .008, l / n + .05), '#d9b04a'); } }
  for (let s = 5.4; s < 27; s += 2.7) { const p = E.at(s); marks.add(G.box, TR(p.x, .068, p.z, Math.atan2(p.dx, p.dz), .1, .008, 1.35), '#e9e2d2'); }
  // where the way in has been dug up and laid again
  const piece = (l, k) => { const p = l.flatMap(([s, o]) => { const a = E.at(s, o); return [a.x, a.z]; }), idx = []; for (let i = 1; i < l.length - 1; i++) idx.push(0, i, i + 1); const A = (p[2] - p[0]) * (p[5] - p[1]) - (p[3] - p[1]) * (p[4] - p[0]); if (A > 0) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; const c = new T.Color(k, k, k); put(flat([p, idx], .0615, c), mats.worn); };
  piece([[3.4, .2], [3.4, 2.3], [6.2, 1.9], [6.2, .5]], .66); piece([[4.2, -2], [4.2, .2], [7.4, .5], [7.4, -1.9]], .74);
}
// free(x, z, m): open grass with room to spare. seek(x, z, m): the nearest such place
export function wayIn({ solid, scene, info, label, seek, clipped, lampAt, flat, put, mats }) {
  const E = M.eastMain, e = E.at(6), face = Math.atan2(-e.dx, -e.dz), posts = [], plate = (x, y, z, ry, w, h, draw, W = 128, H = 128) => { const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map: label('', W, H, draw) })); p.position.set(x + Math.sin(ry) * .05, rise(x, z) + y, z + Math.cos(ry) * .05); p.rotation.y = ry; scene.add(p); solid.add(G.box, TR(x + Math.sin(ry) * .02, y, z + Math.cos(ry) * .02, ry, w, h, .03), '#8d9092'); };
  // the blue sign on the lamp post at the corner
  const corner = E.at(11, 3.2), [lx, lz] = lampAt.reduce((a, p) => Math.hypot(p[0] - corner.x, p[1] - corner.z) < Math.hypot(a[0] - corner.x, a[1] - corner.z) ? p : a); plate(lx + Math.sin(face) * .08, 2.35, lz + Math.cos(face) * .08, face, .62, .62, (c, w) => blue(c, 0, 0, w));
  // a small orange notice on a post each side
  for (const sd of [1, -1]) { const p = E.at(6.2, sd * (sd > 0 ? 5.2 : 4.3)), [x, z] = seek(p.x, p.z, .3); posts.push([x, z]); solid.add(G.pole, TR(x, 1, z, 0, .08, 2, .08), '#8d9296'); plate(x, 1.82, z, face, .34, .3, (c, w, h) => { c.fillStyle = '#e0852a'; c.fillRect(0, 0, w, h); c.fillStyle = '#4a2c12'; for (const y of [26, 48, 70, 92]) c.fillRect(18, y, w - 36, 7); }); }
  // where the footways cross: slabs with bumps, each side
  info.tactile = []; for (const sd of [1, -1]) { let s = 5; const wide = sd > 0 ? 1 : 1; while (s < 14) { const p = E.at(s, sd * (M.rim(E, s, sd) + .7)); if (M.near(p.x, p.z).d < -.1) break; s += .2; } const a = E.at(s + 1, sd * (M.rim(E, s + 1, sd) + .62)), k = M.kerb(a.x, a.z), ry = Math.atan2(k.tx, k.tz), nx = (a.x - k.bx) / (k.d || 1), nz = (a.z - k.bz) / (k.d || 1), cx = k.bx + nx * .62, cz = k.bz + nz * .62; info.tactile.push([cx, cz]); solid.add(G.box, TR(cx, .078, cz, ry, .8, .012, 1.5 * wide), '#bfa27e'); for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) { const u = (i - 1.5) * .19, v = (j - 3) * .2; solid.add(G.box, TR(cx + Math.cos(ry) * u + Math.sin(ry) * v, .088, cz - Math.sin(ry) * u + Math.cos(ry) * v, ry, .08, .014, .08), '#ad8f6c'); } }
  // a grey box on a post on the left, where the post box was, and a little green cabinet on the right
  { const [x, z] = info.box, n = M.near(x, z), m = TR(x, 0, z, Math.atan2(n.px - x, n.pz - z)), A = on(solid, m); A(G.box, TR(0, .3, 0, 0, .12, .6, .1), '#4d3a2c'); A(G.box, TR(0, .95, 0, 0, .56, .8, .42), '#77807b'); A(G.cyl, TR(0, 1.35, 0, 0, .42, .56, .3, 0, Math.PI / 2), '#8b938e'); }
  // the garden on the left has a wooden fence along the footpath, with ivy on top, and a hedge round the corner beside the road
  const f = M.place.entrance.fence.map(p => M.toW(...p)), [p, q] = f, dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz), a = Math.atan2(dx, dz), n = Math.round(l / 1.8); for (let k = 0; k < n; k++) { const x = p[0] + dx * (k + .5) / n, z = p[1] + dz * (k + .5) / n; solid.add(G.box, TR(x, .5, z, a, .07, 1, l / n - .04), k % 2 ? '#8d8068' : '#978a71'); solid.add(G.box, TR(p[0] + dx * k / n, .54, p[1] + dz * k / n, a, .13, 1.1, .13), '#7b6f5a'); }
  for (let s = 0; s < l; s += .36) clipped.push([p[0] + dx * s / l, p[1] + dz * s / l, 1.04, .26, .2, s % .72 < .3 ? '#7d8f3c' : '#8a963f']);
  const h = f[2], hx = h[0] - p[0], hz = h[1] - p[1], hl = Math.hypot(hx, hz); for (let s = 0; s < hl; s += .3) clipped.push([p[0] + hx * s / hl, p[1] + hz * s / hl, .5, .42, .58, '#4f6a2c']);
  info.rails = [[...posts, ...Array.from({ length: Math.ceil(l) + 1 }, (_, k) => [p[0] + dx * k / Math.ceil(l), p[1] + dz * k / Math.ceil(l)])]];
}
// the glass room on the back of the grey house, over the end of its long flat extension. at: the house's own place on the map, base: the height it stands at
export function conservatory(solid, m, base) {
  solid.flat = base; const A = on(solid, m), W = 2.7, D = 2.6, x = -1.1, z = -3.95, H = 1.62, white = '#eceae2'; A(G.box, TR(x, .2, z, 0, W, .42, D), '#e2dfd5'); A(G.box, TR(x, H / 2 + .2, z, 0, W - .08, H - .4, D - .08), '#5d6e76');
  for (const [w, d, n] of [[1, 0, 5], [0, 1, 5]]) for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const u = -.5 + i / (n - 1); A(G.box, TR(x + (w ? u * W : s * W / 2), H / 2, z + (w ? s * D / 2 : u * D), 0, .08, H, .08), white); }
  for (const y of [.42, 1.2, H]) { A(G.box, TR(x, y, z, 0, W + .06, .07, D + .06), white); } A(G.gable, TR(x, H + .03, z, 0, W + .12, .62, D + .1), '#d5d6c4'); for (const s of [-1, 0, 1]) for (const q of [-1, 1]) bar(A, [x + s * W * .45, H + .66, z], [x + s * W * .45, H + .05, z + q * (D / 2 + .05)], .05, white); bar(A, [x - W / 2, H + .66, z], [x + W / 2, H + .66, z], .07, white); solid.flat = null;
}
