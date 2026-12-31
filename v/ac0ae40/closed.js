// Where a way looks as if it carries on but the patch stops, something stands across it that says so: a barrier over a road, bollards on an estate path,
// a stile, a gate or a fallen tree on a footpath, a gate on a private drive, or a chain with a Private sign if it is long enough to be taken for a path. A normal short drive needs nothing. The ways are real (see `shut` in places.js); what stands on them is made up.
import * as T from './lib/three.js';
import * as M from './map.js';
import { place } from './places.js';
import { rise as up } from './ground.js';
import { Batch, G, TR, mats } from './gfx.js';
const WOOD = '#8d7a60', DARK = '#6f5b45', STONE = '#b3a98f', PALE = '#b9a682', PAINT = '#efeadc', RED = '#c4281f', WHITE = '#f4f0e6';

// ---------- the list. x, z is where it stands, dx, dz points on into the closed way, hw is half the width to be filled
const lines = M.village ? [...M.village.walls, ...M.village.hedges, ...M.village.rails] : [];
const ahead = (x, z, dx, dz) => { let d = 9; for (const l of lines) for (let i = 0; i + 3 < l.length; i += 2) { const ex = l[i + 2] - l[i], ez = l[i + 3] - l[i + 1], k = dx * ez - dz * ex; if (Math.abs(k) < 1e-6) continue; const px = l[i] - x, pz = l[i + 1] - z, t = (px * ez - pz * ex) / k, u = (px * dz - pz * dx) / k; if (t > -.6 && t < d && u > -.02 && u < 1.02) d = t; } return d; };
const DEEP = { tree: 1.5, road: .75 }, HALF = { wicket: .75, tree: 1.7 };
const drv = (x, z) => M.near(x, z, M.drivable).d, SQUARE = { gate: 1, chain: 1, stile: 1, wicket: 1, road: 1 };
export const shut = (place.shut || []).filter(s => s[0] !== 'drive').map(([kind, x, z, a, w, board, set]) => { let dx = Math.sin(a), dz = Math.cos(a), hw = HALF[kind] || w / 2 + .15, d = 0; const wall = kind === 'gate' || kind === 'chain' || kind === 'stile' ? ahead(x, z, dx, dz) : 9, px = dx, pz = dz;
  if (set) return { kind, x, z, dx, dz, hw, path: board === 0 };                 // measured by hand, to stand between the ends of two walls
  if (wall < 2.6) d = Math.max(.1, wall); else if (SQUARE[kind]) { const q = M.near(x, z, M.drivable), s = Math.sign(q.dz * dx - q.dx * dz) || 1, c = Math.abs(q.dz * dx - q.dx * dz); if (c > .5) { dx = q.dz * s; dz = -q.dx * s; if (w) hw = Math.max(hw, w / 2 / c + .12); } }   // in line with the wall where one crosses, or else square to the edge of the road
  const from = d, close = () => { const X = x + px * d, Z = z + pz * d, e = kind === 'road' ? hw + .55 : hw + .16; return drv(X, Z) < (DEEP[kind] || .5) || (SQUARE[kind] && (drv(X + dz * e, Z - dx * e) < .2 || drv(X - dz * e, Z + dx * e) < .2)); }; while (kind !== 'posts' && d < from + 3 && close()) d += .05;   // and never on ground that is driven
  return { kind, x: x + px * d, z: z + pz * d, dx, dz, hw, path: board === 0 }; });
for (const g of M.gates) if (g.way.kind === 'path') shut.push({ kind: 'bollards', x: g.x - g.dx * .7, z: g.z - g.dz * .7, dx: -g.dx, dz: -g.dz, hw: g.way.hw }); else if (place.turnBack && !place.depot) shut.push({ kind: 'road', x: g.x - g.dx * 1.1, z: g.z - g.dz * 1.1, dx: -g.dx, dz: -g.dz, hw: g.way.hw });
// whether a wall, hedge or fence here would stand in one of the openings
export const opening = (x, z) => shut.some(s => { if (s.kind !== 'gate' && s.kind !== 'chain' && s.kind !== 'stile' && s.kind !== 'wicket') return false; const a = x - s.x, b = z - s.z; return Math.abs(a * s.dx + b * s.dz) < 1 && Math.abs(a * s.dz - b * s.dx) < s.hw + .05; });
// places to keep clear of made-up trees and bushes, so that each one can be seen
export const clear = shut.flatMap(s => (s.kind === 'posts' ? [-.8, -.4, 0, .4, .8] : [0]).flatMap(k => [[s.x + s.dz * s.hw * k, s.z - s.dx * s.hw * k], [s.x + s.dz * s.hw * k + Math.sin(M.VIEW) * 1.6, s.z - s.dx * s.hw * k + Math.cos(M.VIEW) * 1.6]]).map(p => [p, s.kind === 'posts' ? 1.2 : s.hw + .5]));

export function furnish(scene, { info, label }) {
  const all = new Batch(60, true, true); all.log = info.rigid; let feet = []; const solid = { add(g, m, c) { all.add(g, m, c); feet.push([m.elements[12], m.elements[14]]); } };   // feet: where everything stands, for tools/check-closed.mjs
  info.shut = shut; info.leaves = []; if (!shut.length) return; const boards = { road: [], private: [] };
  const face = (list, x, y, z, a, tilt = 0) => { for (const k of [0, Math.PI]) list.push(TR(x + Math.sin(a + k) * .035, y, z + Math.cos(a + k) * .035, a + k, 1, 1, 1, k ? tilt : -tilt)); };
  // a five-barred gate, shut, between two posts: c is its middle and hw half its width
  const gate = (P, c, hw, wood, post) => { const L = hw * 2 - .16; for (const e of [-1, 1]) { P(G.box, c + e * (hw + .02), .56, 0, .22, 1.16, .22, post); P(G.box, c + e * (hw + .02), 1.16, 0, .27, .07, .27, post === STONE ? '#bdb39c' : post); }
    for (let i = 0; i < 5; i++) P(G.box, c, .22 + i * .18, 0, L, .095, .06, wood); for (const e of [-1, 1]) P(G.box, c + e * (L / 2 - .05), .58, 0, .11, .95, .08, wood); P(G.box, c, .58, .035, .07, Math.hypot(L, .72), .04, wood, 0, 0, Math.atan2(L, .72)); };
  for (const s of shut) {
    feet = s.feet = []; const ry = Math.atan2(s.dx, s.dz), r = M.rng(Math.round(s.x * 13 + s.z * 7) + 5), at = (u, v) => [s.x + s.dz * u + s.dx * v, s.z - s.dx * u + s.dz * v], P = (g, u, y, v, w, h, d, c, turn = 0, rx = 0, rz = 0) => { const [x, z] = at(u, v); solid.add(g, TR(x, y, z, ry + turn, w, h, d, rx, rz), c); };
    if (s.kind === 'road') {                                             // two leaves of red and white boards, big cones, and a sign facing along the road, turned a little so it can be read. Both sides are printed
      const far = Math.sign(-(s.dz * Math.sin(M.VIEW) - s.dx * Math.cos(M.VIEW))) || 1;
      for (const e of [-1, 1]) { const b = new Batch(), L = s.hw, [x, z] = at(e * s.hw, 0), o = new T.Group(); for (const u of [.12, L - .22]) { b.add(G.box, TR(-e * u, .05, 0, 0, .16, .1, .8), '#3a3733'); b.add(G.box, TR(-e * u, .5, 0, 0, .08, 1, .08), '#d9dad6'); }
        const n = Math.max(4, Math.round(L / .4)); for (const y of [.42, .84]) for (let i = 0; i < n; i++) b.add(G.box, TR(-e * (i + .5) * (L - .06) / n, y, 0, 0, (L - .06) / n, .22, .1), (i + (y > .5)) % 2 ? RED : WHITE); b.add(G.ball, TR(-e * .12, 1.08, 0, 0, .15), '#ff9a2a');
        o.add(b.mesh(mats.toy)); o.position.set(x, up(x, z), z); o.rotation.y = ry; o.userData = { ry, e, k: 0, x: s.x, z: s.z }; scene.add(o); info.leaves.push(o); }
      for (const [u, v] of [[-s.hw - .3, .35], [s.hw + .3, .35], [far * -s.hw * .55, .75]]) { P(G.box, u, .05, v, .56, .08, .56, '#d9541f'); P(G.cone, u, .5, v, .46, .92, .46, '#ea6a24'); P(G.cyl, u, .44, v, .3, .16, .3, WHITE); P(G.cyl, u, .7, v, .17, .1, .17, WHITE); }
      const [x, z] = at(far * (s.hw + .1), 1.15), wrap = v => Math.atan2(Math.sin(v), Math.cos(v)), on = Math.cos(ry - M.VIEW) < 0 ? ry + Math.PI : ry, a = on + Math.max(-.95, Math.min(.95, wrap(M.VIEW - on))); for (const k of [-.55, .55]) solid.add(G.box, TR(x + Math.cos(a) * k, .6, z - Math.sin(a) * k, a, .07, 1.2, .07), '#8d9092'); all.flat = up(x, z); solid.add(G.box, TR(x, 1.36, z, a, 1.62, .84, .05), '#8d9092'); all.flat = null; face(boards.road, x, 1.36, z, a); s.sign = [x, z];
    } else if (s.kind === 'bollards') for (const u of [-.52, .52]) { P(G.cyl, u, .42, 0, .2, .84, .2, '#2f3a36'); P(G.cyl, u, .68, 0, .215, .12, .215, WHITE); P(G.ball, u, .84, 0, .2, .14, .2, '#2f3a36'); }
    else if (s.kind === 'stile') {                                       // the way into a field: a field gate, and a stile beside it for people on foot
      const mid = s.hw - 1.2, c = (mid + s.hw) / 2; gate(P, (mid - s.hw) / 2, (mid + s.hw) / 2, PALE, DARK); P(G.box, s.hw, .66, 0, .18, 1.32, .18, DARK); P(G.box, s.hw, 1.36, 0, .24, .09, .24, '#e8c33c');
      for (const y of [.3, .58, .86]) P(G.box, c, y, 0, 1.2, .13, .08, PALE); P(G.box, c, .38, 0, .36, .08, 1.2, '#cdb98f'); for (const v of [-.42, .42]) P(G.box, c, .17, v, .2, .34, .1, DARK);
    } else if (s.kind === 'wicket') { for (const e of [-1, 1]) { P(G.box, e * s.hw, .6, 0, .22, 1.2, .22, STONE); P(G.ball, e * s.hw, 1.26, 0, .24, .24, .24, '#bdb39c'); } for (const y of [.26, .8]) P(G.box, 0, y, 0, s.hw * 2 - .24, .06, .05, '#2f4a3c'); for (let i = 0; i < 7; i++) P(G.box, (i - 3) * .185, .56 + .06 * Math.cos((i - 3) * .5), 0, .05, .9, .04, '#2f4a3c'); }
    else if (s.kind === 'gate') { gate(P, 0, s.hw, s.path ? PALE : PAINT, STONE);
    } else if (s.kind === 'chain') {                                     // two posts and a sagging chain, the sign hung from the middle
      for (const e of [-1, 1]) { P(G.box, e * s.hw, .6, 0, .2, 1.22, .2, PAINT); P(G.box, e * s.hw, 1.23, 0, .25, .08, .25, DARK); } const n = 14, sag = u => 1.12 - .2 * (1 - (u / s.hw) ** 2); for (let i = 0; i < n; i++) { const a = (i / n * 2 - 1) * s.hw, b = ((i + 1) / n * 2 - 1) * s.hw, h = sag(b) - sag(a); P(G.box, (a + b) / 2, (sag(a) + sag(b)) / 2, 0, Math.hypot(b - a, h) * 1.02, i % 2 ? .05 : .1, i % 2 ? .1 : .05, '#3f4345', 0, 0, Math.atan2(h, b - a)); }
      const [x, z] = at(0, 0), a = Math.cos(ry - M.VIEW) < 0 ? ry + Math.PI : ry; all.flat = up(x, z); solid.add(G.box, TR(x, .58, z, a, 1.36, .62, .04, -.35), DARK); all.flat = null; face(boards.private, x, .58, z, a, .35);
    } else if (s.kind === 'posts') { s.at = []; for (let u = -s.hw; u <= s.hw + .01; u += 1.1) { let [x, z] = at(u, 0); for (let i = 0; i < 40 && M.near(x, z).d < .4; i++) { x += s.dx * .05; z += s.dz * .05; } s.at.push([x, z]); solid.add(G.box, TR(x, .27, z, ry, .17, .54, .17), WOOD); solid.add(G.box, TR(x, .56, z, ry, .2, .05, .2), WHITE); } }
    else if (s.kind === 'tree') {                                        // an old one, down across the path: its roots torn up on one side, its top in the grass on the other
      const t = .22, bark = '#9a7f60', moss = '#8a9a48', Q = TR(s.x, 0, s.z, ry + t), A = (g, m, c) => solid.add(g, Q.clone().multiply(m), c); for (const [x, l, w] of [[-1.35, 1.1, .62], [-.35, 1.1, .54], [.6, 1, .46], [1.45, .9, .36]]) A(G.cyl, TR(x, .1 + w / 2, 0, 0, w, l, w, 0, Math.PI / 2), bark);
      A(G.cyl, TR(-2, .52, 0, 0, 1.25, .22, 1.25, 0, Math.PI / 2 + .1), '#7a5f43'); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; A(G.pole, TR(-2.12, .55 + Math.cos(a) * .62, Math.sin(a) * .62, 0, .09, .6, .09, a, .3), '#6b523a'); } for (const [x, w] of [[-1.1, .42], [-.1, .36], [.8, .28]]) A(G.ball, TR(x, .1 + .52 - (x + 1.1) * .06, .04, .2, .7, .16, w), moss);
      for (const [x, a, l, k] of [[.2, .9, .9, 1], [1, -.8, 1.1, -1], [1.5, .6, .9, 1], [-.5, -.6, .55, -1]]) { A(G.pole, TR(x + Math.abs(Math.sin(a)) * l * .3, .5 + l * .32, k * l * .28, 0, .13, l, .13, k * .8, -.5), bark); if (l > .8) for (let i = 0; i < 4; i++) A(G.ball, TR(x + .35 + r() * .5, .55 + l * .5 + r() * .25, k * (l * .5 + r() * .3), r() * 3, .5, .34, .46), ['#a8683a', '#b08a3c', '#8a5a34'][r() * 3 | 0]); }
    }
  }
  all.meshes(mats.toy).forEach(o => scene.add(o));   // never dissolved: they have to be seen from close by
  // the boards themselves, all of one sort drawn together
  const pen = (c, w, h, back, edge, ink, text, size) => { c.fillStyle = back; c.fillRect(0, 0, w, h); c.strokeStyle = edge; c.lineWidth = h * .07; c.strokeRect(h * .07, h * .07, w - h * .14, h - h * .14); c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${size}px Overpass, "Arial Narrow", Arial, sans-serif`; text.forEach((t, i) => c.fillText(t, w / 2, h * (.53 + (i - (text.length - 1) / 2) * .38))); };
  for (const [k, w, h, tx] of [['road', 1.56, .78, () => label('ROAD CLOSED', 256, 128, (c, w, h) => pen(c, w, h, RED, WHITE, '#ffffff', ['ROAD', 'CLOSED'], 50))], ['private', 1.28, .54, () => label('PRIVATE', 256, 104, (c, w, h) => pen(c, w, h, WHITE, '#3f5548', '#26332b', ['PRIVATE'], 56))]]) { const l = boards[k]; if (!l.length) continue;
    const o = new T.InstancedMesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map: tx() }), l.length); l.forEach((m, i) => { m.elements[13] += up(m.elements[12], m.elements[14]); o.setMatrixAt(i, m); }); o.receiveShadow = true; o.frustumCulled = false; scene.add(o); }
}
// a barrier across a road that the odd car or tractor uses swings open for it, and shuts behind it
export function live(info, m, dt) { for (const o of info.leaves || []) { const u = o.userData, want = m.on && Math.hypot(m.m.position.x - u.x, m.m.position.z - u.z) < 7.5 ? 1 : 0; if (want === u.k) continue; u.k += Math.sign(want - u.k) * Math.min(Math.abs(want - u.k), dt * 1.3); const k = u.k * u.k * (3 - 2 * u.k); o.rotation.y = u.ry + u.e * k * 1.5; } }
