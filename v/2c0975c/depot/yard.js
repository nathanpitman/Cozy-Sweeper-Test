// What stands in the depot: the fence and its gates, the big shed, the hut with the kettle, grit, bins and a spare van. The outlines of the fence and the shed are
// real (see data.js); the rest is made up. Whatever stands on the tarmac is handed back in info.posts, so the sweeper goes round it, and info.off, so no leaves lie under it
import * as T from '../lib/three.js';
import * as M from '../map.js';
import { place } from '../places.js';
import { fence, shed, roof } from './data.js';
import { Batch, G, TR } from '../gfx.js';
import { SLAT, FELT } from '../detail.js';
import { makeVan } from '../machines.js';
import { makePerson } from '../folk.js';
const GREEN = '#3f6b4a', STEEL = '#8d9290', DARK = '#33383a', WHITE = '#f1ede2';
const pairs = a => a.flatMap((_, i) => i % 2 ? [] : [[a[i], a[i + 1]]]), sides = p => p.map((a, i) => { const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a, l, ux: (b[0] - a[0]) / l, uz: (b[1] - a[1]) / l }; });
const prism = (p, y0, y1, grow = 0) => { const v = [], s = sides(p), area = p.reduce((t, a, i) => { const b = p[(i + 1) % p.length]; return t + a[0] * b[1] - b[0] * a[1]; }, 0), k = area > 0 ? 1 : -1, q = grow ? p.map((a, i) => { const e = s[(i + p.length - 1) % p.length], f = s[i], nx = (e.uz + f.uz) * k, nz = -(e.ux + f.ux) * k, l = Math.hypot(nx, nz) || 1, c = Math.max(.5, (nx * f.uz - nz * f.ux) * k / l); return [a[0] + nx / l * grow / c, a[1] + nz / l * grow / c]; }) : p;
  q.forEach((a, i) => { const b = q[(i + 1) % q.length], [c, d] = k > 0 ? [a, b] : [b, a]; v.push(c[0], y0, c[1], c[0], y1, c[1], d[0], y1, d[1], c[0], y0, c[1], d[0], y1, d[1], d[0], y0, d[1]); }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; };

export function furnish(scene, { solid, win, info, label, X }) {
  const S = (g, m, c) => solid.add(g, m, c), on = (x, z, a) => (g, m, c) => solid.add(g, TR(x, 0, z, a).multiply(m), c), road = M.eastMain; info.posts = []; info.shutTo = []; info.off = []; info.fenceAt = [];   // fenceAt: the fence posts, for tools/check-depot.mjs
  const words = (t, w, h, back, ink, x, y, z, ry, size = 84) => { const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map: label(t, 1024, Math.round(1024 * h / w), (c, W, H) => { c.fillStyle = back; c.fillRect(0, 0, W, H); c.strokeStyle = ink; c.lineWidth = 10; c.strokeRect(16, 16, W - 32, H - 32); c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; t.split('|').forEach((s, i, l) => { c.font = `700 ${i ? size * .5 : size}px Overpass, "Arial Narrow", Arial, sans-serif`; c.fillText(s, W / 2, H / 2 + 6 + (l.length > 1 ? (i ? size * .5 : -size * .34) : 0), W - 80); }); }) })); p.position.set(x, y, z); p.rotation.y = ry; scene.add(p); };
  // ---------- the fence: green steel pales, open where the two ways go through
  const gap = (x, z) => road.pts.some(p => Math.hypot(p[0] - x, p[1] - z) < 2.75), ring = pairs(fence);
  for (const { a, l, ux, uz } of sides(ring)) { const ry = Math.atan2(ux, uz), n = Math.max(1, Math.round(l / 2)); for (let i = 0; i < n; i++) { const s = (i + .5) * l / n, x = a[0] + ux * s, z = a[1] + uz * s; if (gap(x, z)) continue; info.fenceAt.push([x - ux * l / n / 2, z - uz * l / n / 2], [x + ux * l / n / 2, z + uz * l / n / 2]);
    S(G.box, TR(x - ux * l / n / 2, .95, z - uz * l / n / 2, ry, .14, 1.95, .14), GREEN); for (const y of [.35, 1.5]) S(G.box, TR(x, y, z, ry, .05, .07, l / n), GREEN); const m = Math.round(l / n / .3); for (let k = 0; k < m; k++) { const t = (k + .5) / m * l / n - l / n / 2; S(G.box, TR(x + ux * t, .97, z + uz * t, ry, .035, 1.7, .13), '#4c7c58'); } } }
  // the gates: a pair of leaves each. The way in is shut, and the way out stands open for the van. d points back into the yard; main.js keeps the whole sweeper on that side
  const across = from => { let s = from; const d = from ? -.1 : .1; for (; s >= 0 && s <= road.len; s += d) { const p = road.at(s); if (M.inside(ring, p.x, p.z)) return s; } return from; };
  for (const [s, open] of [[across(0), 0], [across(road.len), 1]]) { const p = road.at(s), k = open ? -1 : 1, a0 = Math.atan2(p.dx, p.dz); info.shutTo.push({ x: p.x, z: p.z, dx: p.dx * k, dz: p.dz * k, w: 2.75, open }); for (const sd of [1, -1]) { const w = 2.75, hx = p.x + p.dz * w * sd, hz = p.z - p.dx * w * sd, a = a0 - sd * Math.PI / 2 + (open ? sd * 1.75 * k * -1 : 0), B = on(hx, hz, a);
    S(G.box, TR(hx, 1.1, hz, a0, .22, 2.2, .22), DARK); for (const y of [.25, 1, 1.75]) B(G.box, TR(0, y, w / 2, 0, .07, .08, w - .15), GREEN); for (let q = .2; q < w - .1; q += .28) B(G.box, TR(0, 1, q, 0, .04, 1.6, .05), '#4c7c58'); if (!open) B(G.box, TR(0, 1, w / 2, 0, .08, .3, .75), '#c4281f'); if (!open) B(G.box, TR(0, 1, w / 2, 0, .085, .08, .6), WHITE); } }
  // ---------- the big shed: ribbed steel walls under a low roof, a row of doors facing the yard, and one of them up
  const P = pairs(shed), H = 4.2, xs = P.map(p => p[0]), zs = P.map(p => p[1]), box = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]; info.shed = P;
  X.at(TR(0, 0, 0), 0); X.add(prism(P, 0, .9), TR(0, 0, 0), '#9a8f82', 1, 99); X.add(prism(P, .9, H, .06), TR(0, 0, 0), '#8fa39a', SLAT, H); X.add(prism(P, H, H + .45, .16), TR(0, 0, 0), GREEN, 5, 99);
  { const [p, t] = roof, v = []; for (const i of t) v.push(p[i * 2], H + .36, p[i * 2 + 1]); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); X.add(g, TR(0, 0, 0), '#7f8683', FELT); }
  const faces = sides(P).map(s => { let nx = s.uz, nz = -s.ux; const x = s.a[0] + s.ux * s.l / 2, z = s.a[1] + s.uz * s.l / 2; if (M.inside(P, x + nx * .2, z + nz * .2)) { nx = -nx; nz = -nz; } return { ...s, x, z, nx, nz, ry: Math.atan2(nx, nz) }; });
  const long = faces.filter(f => f.nx < -.5).sort((a, b) => b.l - a.l); info.doors = [];
  for (const f of long) { const n = Math.floor(f.l / 4.4); for (let i = 0; i < n; i++) { const u = (i + .5) * f.l / n, x = f.a[0] + f.ux * u, z = f.a[1] + f.uz * u, B = on(x, z, f.ry), up = f === long[0] && i === 1; info.doors.push([x, z]); B(G.box, TR(0, 1.6, .08, 0, 3.3, 3.3, .16), WHITE); B(G.box, TR(0, 1.55, .13, 0, 2.95, 3.1, .16), up ? '#25282a' : '#4a6f8a'); if (up) B(G.box, TR(0, 2.85, .17, 0, 2.95, .5, .14), '#4a6f8a'); else for (let y = .3; y < 3; y += .32) B(G.box, TR(0, y, .22, 0, 2.95, .05, .03), '#3d5d75'); const m = TR(x, 0, z, f.ry).multiply(TR(0, 3.62, .25, 0, .5, .16, .2)); win.add(G.box, m, '#ffd48c'); } }
  // roof lights and vents, since the roof is what you see most of
  const spots = []; for (let x = box[0] + 1.5; x < box[1]; x += 2.9) for (let z = box[2] + 1.5; z < box[3]; z += 3.6) if ([[0, 0], [1, 1.4], [-1, 1.4], [1, -1.4], [-1, -1.4]].every(([a, b]) => M.inside(P, x + a, z + b))) spots.push([x, z]);
  spots.forEach(([x, z], i) => i % 5 === 3 ? (S(G.cyl, TR(x, H + .65, z, 0, .7, .6, .7), STEEL), S(G.cone, TR(x, H + 1.1, z, 0, .95, .35, .95), '#6d7270')) : win.add(G.box, TR(x, H + .42, z, .45, .9, .12, 2), i % 3 ? '#c9d6d2' : '#ffd48c'));
  { const f = faces.filter(f => f.nz > .3 && f.l > 3).sort((a, b) => b.l - a.l)[0]; if (f) words('STORES', 3.2, .8, GREEN, WHITE, f.x + f.nx * .22, 3.1, f.z + f.nz * .22, f.ry, 150); }
  // ---------- the sign by the way in
  { const x = -24.6, z = 9.1, a = .25, B = on(x, z, a); for (const k of [-1.7, 1.7]) B(G.box, TR(k, 1.1, -.08, 0, .13, 2.2, .13), DARK); B(G.box, TR(0, 1.65, -.03, 0, 4, 1.2, .08), '#2c4b34'); words('COUNCIL DEPOT|Drivers, please mind the cat', 3.9, 1.1, GREEN, WHITE, x + Math.sin(a) * .03, 1.65, z + Math.cos(a) * .03, a, 124); }
  // ---------- the hut, with the stove lit and the kettle on
  { const x = -32.6, z = 5.75, a = -.45, B = on(x, z, a), W = (m, c) => win.add(G.box, TR(x, 0, z, a).multiply(m), c); B(G.box, TR(0, .15, 0, 0, 5, .3, 2.3), '#6f6a60'); B(G.box, TR(0, 1.35, 0, 0, 5.1, 2.1, 2.4), '#d9cfae'); B(G.box, TR(0, 2.45, 0, 0, 5.4, .14, 2.7), '#6b6f68'); for (const k of [1, -1]) for (const u of [-1.6, 1.5]) { B(G.box, TR(u, 1.55, k * 1.2, 0, 1.15, .95, .06), WHITE); W(TR(u, 1.55, k * 1.23, 0, 1, .8, .05), '#ffc56e'); } B(G.box, TR(0, 1.25, -1.21, 0, .85, 1.75, .06), GREEN); B(G.box, TR(0, .15, -1.5, 0, 1.1, .3, .55), '#8b8478'); B(G.cyl, TR(2, 3, .4, 0, .2, 1.1, .2), DARK); B(G.cone, TR(2, 3.6, .4, 0, .4, .2, .4), DARK); const c = TR(x, 0, z, a).multiply(TR(2, 3.7, .4)).elements; info.chimneys.push(new T.Vector3(c[12], c[13], c[14]));
    const Q = on(-28.7, 6.6, -.45); Q(G.cyl, TR(0, .5, 0, 0, .8, .06, .8), '#9a7252'); Q(G.pole, TR(0, .25, 0, 0, .1, .5, .1), DARK); Q(G.ball, TR(0, .66, 0, 0, .3, .26, .3), '#c4281f'); Q(G.pole, TR(.2, .68, 0, 0, .05, .2, .05, 0, -1), '#c4281f'); Q(G.ball, TR(0, .81, 0, 0, .08, .08, .08), DARK); Q(G.cyl, TR(-.25, .58, .1, 0, .13, .13, .13), WHITE); }
  // ---------- grit in its bay, with a shovel stuck in it, steel boxes along the back fence, bins, pallets and spare signs
  { const B = on(25.2, -6.2, -2.65); B(G.box, TR(0, .7, -1.7, 0, 5, 1.4, .4), '#a9a49a'); for (const k of [-2.4, 2.4]) B(G.box, TR(k, .7, -.2, 0, .4, 1.4, 3), '#b3aea3'); B(G.cone, TR(-.3, .75, -.3, .4, 4, 1.6, 2.9), '#c08d6d'); B(G.cone, TR(1, .45, .1, 1, 2.2, 1, 2), '#b58262'); B(G.pole, TR(.4, 1.5, .1, 0, .07, 1.3, .07, .35), '#8b6547'); }
  for (const [x, z, c] of [[3.6, -18.6, '#3f6f8f'], [10.1, -14.8, '#a5503a']]) { const B = on(x, z, .54); B(G.box, TR(0, 1.15, 0, Math.PI / 2, 2, 2.2, 5.2), c); for (let k = -2.4; k <= 2.4; k += .4) B(G.box, TR(k, 1.15, 1.02, 0, .12, 2, .06), new T.Color(c).multiplyScalar(.82)); B(G.box, TR(0, 2.27, 0, Math.PI / 2, 2.06, .06, 5.26), new T.Color(c).multiplyScalar(1.1)); }
  ['#3d7a3f', '#2f5f93', '#33383a', '#3d7a3f', '#6b4a33'].forEach((c, i) => { const z = -2.5 - i * .75, B = on(-37.1 + i * .17, z, Math.PI / 2 - .2); B(G.box, TR(0, .5, 0, 0, .55, .9, .55), c); B(G.box, TR(0, .98, .02, 0, .6, .08, .64), c); });
  for (let k = 0; k < 6; k++) S(G.box, TR(-15.5 + (k % 2) * .06, .1 + k * .17, -28.1, .47 + (k % 3) * .05, 1.5, .1, 1.3), k % 2 ? '#a98a5f' : '#98794f');
  { const B = on(-19.8, 9.6, -.3); for (const [k, c] of [[0, '#c4281f'], [.12, '#2f5f93'], [.24, '#f0b41c']]) B(G.cyl, TR(k * 2, .55, k, 0, 1, .05, 1, Math.PI / 2 - .25), c); }
  // ---------- on the tarmac (the cones are in cones.js): the bay the sweeper starts in, and the other van
  info.posts.push({ x: place.mate[0], z: place.mate[1], r: .3 });
  { const paint = new Batch(), [x, z] = place.startAt; for (const k of [-1.7, 1.7]) paint.add(G.box, TR(x + .1, .066, z + k, 0, 4.6, .008, .1), '#efe9da'); for (const k of [-6.4, -3.2, 0]) paint.add(G.box, TR(-3.2 + k, .066, -17.8 + k * -.05, 0, .1, .008, 4.2), '#efe9da'); const o = paint.mesh(undefined, false); scene.add(o); }
  { const { van } = makeVan(), x = -8, z = -18.4, a = Math.PI; van.position.set(x, .06, z); van.rotation.y = a; van.visible = true; scene.add(van); for (const k of [-1.5, 0, 1.5]) info.posts.push({ x, z: z + k, r: .95 }); info.off.push({ x, z, dx: 0, dz: -1, l: 2.4, w: .95 }); }
}

// the workmate by the hut, in orange, holding a mug. They stay where they are, turn to look when you come by and wave when you beep
export function workmate(scene) {
  const m = makePerson(0, false, { head: 'helmet', coat: '#f07a1c', scarf: '#f2ee9a', band: '#f2ee9a', mug: 1 }), [x, z, a] = place.mate; scene.add(m.g);
  return { ...m, w: M.eastMain, s: 5, d: 1, off: 0, cur: 0, side: 0, sp: 0, t: 0, wave: 0, hold: 0, said: false, x, z, a, dog: null, post: { x, z, a } };
}
