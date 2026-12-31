// The farming side of a village: the ways into the fields, the mud tractors have trodden between them, and the tractor that comes down the main road now and then.
// The fields and most of the gaps in the walls follow the map (see `trails` in places.js). The gates, the mud and the tractor are made up. None of the mud counts towards the street
import * as T from './lib/three.js';
import * as M from './map.js';
import { place } from './places.js';
import { rise, slope, drape } from './ground.js';
import { Batch, G, TR, mats } from './gfx.js';
const MUD = '#5f4128', WIDE = 1.35;                                      // half the width of a gateway

// ---------- the ways into the fields. Each has the point where it meets the wall (x, z), the way into the field (fx, fz), and where along the lane it is
const barriers = M.village ? [...M.village.walls, ...M.village.hedges, ...M.village.rails] : [];
function entrance(w, s, sd, lean) {
  const c = w.at(s), nx = c.dz * sd, nz = -c.dx * sd, a = lean * Math.PI / 180, fx = nx * Math.cos(a) + c.dx * Math.sin(a), fz = nz * Math.cos(a) + c.dz * Math.sin(a); let d = 9;
  for (const l of barriers) for (let i = 0; i + 3 < l.length; i += 2) { const ex = l[i + 2] - l[i], ez = l[i + 3] - l[i + 1], k = fx * ez - fz * ex; if (Math.abs(k) < 1e-6) continue; const px = l[i] - c.x, pz = l[i + 1] - c.z, t = (px * ez - pz * ex) / k, u = (px * fz - pz * fx) / k; if (t > 0 && t < d && u > -.02 && u < 1.02) d = t; }
  const open = d > w.hw + 3.4; d = open ? w.hw + .9 : Math.max(d, w.hw + .5);   // open: no wall on the map here, so the gate gets a length of fence each side
  return { x: c.x + fx * d, z: c.z + fz * d, fx, fz, w, s, open };
}
export const trails = (place.trails || []).map(([i, s0, d0, a0, s1, d1, a1]) => { const w = M.roads[i]; return { w, s0, s1, ends: [entrance(w, s0, d0, a0), entrance(w, s1, d1, a1)] }; });
export const entrances = trails.flatMap(t => t.ends);
const DEEP = 8;                                                          // how far the wheel marks go on into the field
const into = (e, d, o = 0) => [e.x + e.fx * d + e.fz * o, e.z + e.fz * d - e.fx * o];
// whether a wall, hedge or fence here would stand in a gateway or across the way in
export const inGateway = (x, z) => entrances.some(e => { const a = (x - e.x) * e.fx + (z - e.z) * e.fz, b = (x - e.x) * e.fz - (z - e.z) * e.fx; return Math.abs(b) < WIDE + .1 && a > -1.6 && a < DEEP; });
// places to keep clear of trees and bushes: the way in, and in front of the gate so it can be seen
export const clear = entrances.flatMap(e => [0, 2, 4, 6, 8].map(d => [into(e, d), 1.6]));
// the line a tractor took: out of one field, along the lane, into the other
export const path = t => { const dir = Math.sign(t.s1 - t.s0), [a, b] = t.ends, l = []; l.push(into(a, DEEP), into(a, DEEP / 2), into(a, 0)); for (let s = t.s0 + dir * 2.6; (t.s1 - dir * 2.6 - s) * dir > 0; s += dir * 2) { const p = t.w.at(s, Math.sin(s * .13) * .3); l.push([p.x, p.z]); } l.push(into(b, 0), into(b, DEEP / 2), into(b, DEEP)); return new M.Way(l, .9, 'trail', 0); };

export function furnish(scene, { solid, info, homeAt }) {
  if (!trails.length) return; const r = M.rng(94), marks = new Batch(), S = (g, t, c) => solid.add(g, t, c), wood = '#8d7a60'; info.gateways = entrances; info.trails = trails.map(path);
  for (const w of info.trails) for (let s = 0; s < w.len; s += .42) { const end = Math.min(s, w.len - s); if (r() > .25 + end * .22) continue;   // thinning out where it goes off across the field
    for (const o of [-.62, .62]) { const p = w.at(s, o); for (const k of [-1, 1]) marks.add(G.box, TR(p.x + p.dz * k * .1, .0665, p.z - p.dx * k * .1, Math.atan2(p.dx, p.dz) + k * .6, .34, .003, .15), MUD); } }
  const o = marks.mesh(mats.mud, false); o.geometry = drape(o.geometry.toNonIndexed()); o.renderOrder = 1; scene.add(o);
  for (const e of entrances) {
    // bare earth in the gateway, tucked under the edge of the lane
    const v = [], c = [], spot = (i, j) => { const [x, z] = into(e, -1.9 + i * .9, j * (1.55 - Math.abs(i - 2) * .12)); v.push(x, .03, z); const k = j || i === 6 ? 0 : 1; c.push(k, k, k); }; for (let i = 0; i < 6; i++) for (const j of [-1, 0]) for (const [a, b] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) spot(i + a, j + b);
    const g = new T.BufferGeometry(); for (const [n, l] of [['position', v], ['normal', v.map((_, i) => i % 3 === 1 ? 1 : 0)], ['color', c]]) g.setAttribute(n, new T.Float32BufferAttribute(l, 3)); const earth = new T.Mesh(drape(g), mats.tread); earth.receiveShadow = true; scene.add(earth);
    const ry = Math.atan2(e.fx, e.fz); for (const k of [-1, 1]) { const [x, z] = into(e, 0, k * WIDE); S(G.box, TR(x, .55, z, ry, .24, 1.1, .24), '#a79d87'); S(G.box, TR(x, 1.13, z, ry, .28, .08, .28), '#bdb39c');
      if (e.open) for (let q = 0; q < 2; q++) { const [a, b] = into(e, 0, k * (WIDE + .8 + q * 1.5)), [c, d] = into(e, 0, k * (WIDE + 1.55 + q * 1.5)); if (M.near(c, d).d < .3 || homeAt(c, d, .3)) break; for (const y of [.34, .68]) S(G.box, TR(a, y, b, ry, 1.5, .08, .05), '#8a7660'); S(G.box, TR(c, .4, d, ry, .11, .86, .11), '#7d6a55'); } }
    // a five-barred gate, swung open into the field
    const [hx, hz] = into(e, .15, WIDE - .1), a = ry + 1.74, m = TR(hx, 0, hz, a), L = WIDE * 2 - .25, A = (t, c = wood) => S(G.box, m.clone().multiply(t), c); for (let i = 0; i < 5; i++) A(TR(-L / 2, .24 + i * .185, 0, 0, L, .075, .05)); for (const x of [-.04, -L + .04]) A(TR(x, .6, 0, 0, .09, .95, .07)); A(TR(-L / 2, .6, .035, 0, .07, Math.hypot(L, .74), .03, 0, Math.atan2(L, .74)));
  }
}

// ---------- the tractor: an old blue one with a cab, a farmer in a flat cap and a bale on the back. Faces +z
export function makeTractor() {
  const g = new T.Group(), body = new T.Group(), b = new Batch(), A = (q, m, c) => b.add(q, m, c), BLUE = '#3f78ad', DARK = '#2b2d30', CREAM = '#efe6d0', MUCK = '#6b4a2e'; g.add(body);
  A(G.box, TR(0, .62, .35, 0, .5, .3, 2.1), DARK); A(G.round, TR(0, .98, .95, 0, .66, .56, 1.25), BLUE); A(G.box, TR(0, .95, 1.585, 0, .5, .4, .03), DARK); for (const y of [.84, .95, 1.06]) A(G.box, TR(0, y, 1.6, 0, .46, .03, .03), '#c9c7c0'); for (const x of [-.19, .19]) A(G.ball, TR(x, 1.19, 1.56, 0, .15, .15, .1), '#fff3cf');
  A(G.pole, TR(.24, 1.55, 1.05, 0, .07, .75, .07), DARK); A(G.round, TR(0, .95, -.3, 0, .8, .5, 1.1), BLUE);
  for (const x of [-.62, .62]) { A(G.round, TR(x, 1.3, -.5, 0, .4, .1, 1.0), BLUE); A(G.box, TR(x, 1.12, .0, 0, .38, .4, .07, .3), BLUE); }                                                     // mudguards
  for (const x of [-.42, .42]) for (const z of [-.82, .22]) A(G.box, TR(x, 1.62, z, 0, .06, 1.0, .06), CREAM); A(G.round, TR(0, 2.14, -.3, 0, 1.06, .11, 1.3), CREAM); A(G.cyl, TR(-.3, 2.26, -.6, 0, .13, .14, .13), '#ff9a2a');
  A(G.round, TR(0, 1.36, -.42, 0, .46, .56, .34), '#5c6b46'); A(G.ball, TR(0, 1.78, -.38, 0, .31, .33, .31), '#e8b796'); A(G.ball, TR(0, 1.91, -.35, 0, .4, .14, .44), '#6d5a45'); A(G.cyl, TR(0, 1.4, .02, 0, .34, .04, .34, .9), DARK);
  A(G.box, TR(0, .62, -1.35, 0, 1.15, .1, .75), '#7d6a55'); A(G.box, TR(0, .9, -1.38, 0, 1.0, .46, .58), '#d9b65c'); for (const x of [-.25, .25]) A(G.box, TR(x, .9, -1.38, 0, .04, .475, .595), '#a8843a');
  for (const [x, y, z, s] of [[-.34, .86, 1.2, .16], [.34, .82, .7, .2], [-.83, 1.3, -.3, .14], [.83, 1.31, -.7, .16], [.34, .95, 1.4, .1]]) A(G.ball, TR(x, y, z, 0, .04, s, s * 1.4), MUCK);
  body.add(b.mesh());
  const wheels = [[.62, .62, -.52, .34], [-.62, .62, -.52, .34], [.5, .37, 1.15, .2], [-.5, .37, 1.15, .2]].map(([x, R, z, w]) => { const q = new Batch(), k = new T.Group(); q.add(G.cyl, TR(0, 0, 0, 0, R * 1.88, w, R * 1.88, 0, Math.PI / 2), '#1e1d1f'); for (const e of [-1, 1]) { q.add(G.cyl, TR(e * w * .48, 0, 0, 0, R * 1.05, .05, R * 1.05, 0, Math.PI / 2), '#c4532e'); q.add(G.cyl, TR(e * w * .54, 0, 0, 0, R * .36, .05, R * .36, 0, Math.PI / 2), CREAM); }
    const n = R > .5 ? 14 : 10; for (let i = 0; i < n; i++) for (const e of [-1, 1]) { const a = (i + (e > 0 ? .5 : 0)) / n * 6.2832; q.add(G.box, TR(e * w * .24, Math.cos(a) * R * .95, Math.sin(a) * R * .95, 0, w * .52, .09, .09, a), i % 3 ? '#2a2725' : MUCK); } k.add(q.mesh()); k.position.set(x, R, z); k.userData.R = R; g.add(k); return k; });
  g.visible = false; return { g, body, wheels, roll(d, t) { for (const w of wheels) w.rotation.x += d / w.userData.R; body.position.y = Math.sin(t * 31) * .008 + (d ? Math.sin(t * 9) * .012 : 0); } };
}

// ---------- the mud it leaves behind. Kept apart from the leaves, so it never counts. It lies on swept ground as well as dirty, until the brushes take it or a later tractor's mud replaces the oldest
export function mudTrail(scene) {
  const MAX = 2600, b = new Batch(); for (const k of [-1, 1]) b.add(G.box, TR(k * .1, 0, 0, k * .6, .34, .006, .15), MUD); const mesh = new T.InstancedMesh(b.mesh().geometry, mats.clod, MAX), none = new T.Matrix4().makeScale(0, 0, 0), at = new Float32Array(MAX * 2), on = new Uint8Array(MAX), a = mesh.instanceMatrix; mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.renderOrder = 1; scene.add(mesh);
  let next = 0, left = 0, last = null, run = 0; const set = (i, m) => { mesh.setMatrixAt(i, m); a.addUpdateRange(i * 16, 16); a.needsUpdate = true; };
  const wipe = () => { for (let i = 0; i < MAX; i++) mesh.setMatrixAt(i, none); on.fill(0); a.clearUpdateRanges(); a.needsUpdate = true; last = null; left = 0; }; wipe();
  const put = (x, z, ry, k) => { const [e, s] = slope(x, z, .4), m = TR(x, rise(x, z) + .072, z, ry, k, 1, k), q = new T.Matrix4().set(1, 0, 0, 0, e, 1, s, -e * x - s * z, 0, 0, 1, 0, 0, 0, 0, 1); set(next, q.multiply(m)); at[next * 2] = x; at[next * 2 + 1] = z; if (!on[next]) left++; on[next] = 1; next = (next + 1) % MAX; };   // laid flat, then tipped to the slope
  return { mesh, wipe, get left() { return left; }, at: i => on[i] ? [at[i * 2], at[i * 2 + 1]] : null, MAX,
    start() { last = null; run = 0; },
    // the tractor is at x, z facing ry. Thick at first, then less as the wheels come clean
    lay(x, z, ry) { if (!last) { last = [x, z]; return; } let dx = x - last[0], dz = z - last[1], d = Math.hypot(dx, dz); if (d > 6) { last = [x, z]; return; } const s = Math.sin(ry), c = Math.cos(ry); dx /= d || 1; dz /= d || 1; while (d >= .42) { last[0] += dx * .42; last[1] += dz * .42; d -= .42; run += .42; const thick = Math.max(.4, 1 - run / 420);
      for (const o of [-.62, .62]) if (Math.random() < thick) put(last[0] + c * o - s * .5, last[1] - s * o - c * .5, ry, .85 + Math.random() * .3); if (Math.random() < thick * .4) { const o = (Math.random() - .5) * 2.4; put(last[0] + c * o, last[1] - s * o, Math.random() * 6, .3 + Math.random() * .35); } } },
    ahead(x, z, ry, far) { if (!left) return false; const s = Math.sin(ry), c = Math.cos(ry); for (let i = 0, n = 0; i < MAX; i++) { if (!on[i]) continue; const dx = at[i * 2] - x, dz = at[i * 2 + 1] - z, v = dx * s + dz * c; if (v > -.2 && v < far && Math.abs(dx * c - dz * s) < 1.8 && ++n > 3) return true; } return false; },
    // brushes: a sweeper at x, z facing ry, clearing from l to the one side to r to the other
    sweep(x, z, ry, l, r) { if (!left) return 0; const s = Math.sin(ry), c = Math.cos(ry); let n = 0; for (let i = 0; i < MAX; i++) { if (!on[i]) continue; const dx = at[i * 2] - x, dz = at[i * 2 + 1] - z, u = dx * c - dz * s, v = dx * s + dz * c; if (v < .2 || v > 2.5 || u > r || u < -l) continue; on[i] = 0; left--; n++; set(i, none); } return n; } };
}
