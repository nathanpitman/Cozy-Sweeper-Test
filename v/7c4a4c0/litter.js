// the odd bit of litter on the roads and paths: cans, cups, bottles, crisp packets and cartons. Each piece is made up, but there is more where more people walk (see life.js),
// and it's cans and cups on the way back from the shops, cartons and crisps on the way to school. Always in the same places
import * as T from './lib/three.js';
import * as M from './map.js';
import { rise } from './ground.js';
import { busy, snacks } from './life.js';
import { G, TR, Batch } from './gfx.js';
import { COLOURS } from './colours.js';
export const PAINT = {};   // the colours each was made with, for tools/check-colours.mjs
const LIE = [Math.PI / 2, 0], made = (n, f) => { const b = new Batch(), used = PAINT[n] = []; f((g, x, y, z, w, h, d, c, rx = 0, rz = 0) => { used.push(c); b.add(g, TR(x, y, z, 0, w, h, d, rx, rz), c); }, COLOURS[n]); return [n, b]; };
const KINDS = [
  made('can', (A, k) => { A(G.cyl, 0, .12, 0, .24, .4, .24, k.paint, ...LIE); for (const z of [-.21, .21]) A(G.cyl, 0, .12, z, .21, .03, .21, k.ends, ...LIE); A(G.cyl, 0, .12, 0, .246, .07, .246, k.band, ...LIE); }),
  made('coffee cup', (A, k) => { A(G.cyl, 0, .14, 0, .27, .36, .27, k.cup, ...LIE); A(G.cyl, 0, .14, .02, .282, .15, .282, k.sleeve, ...LIE); A(G.cyl, 0, .14, .2, .31, .05, .31, k.lid, ...LIE); }),
  made('bottle', (A, k) => { A(G.cyl, 0, .11, 0, .22, .42, .22, k.plastic, ...LIE); A(G.cyl, 0, .11, .27, .1, .14, .1, k.plastic, ...LIE); A(G.cyl, 0, .11, .35, .12, .06, .12, k.cap, ...LIE); A(G.cyl, 0, .11, -.02, .227, .14, .227, k.label, ...LIE); }),
  made('crisp packet', (A, k) => { A(G.box, 0, .07, 0, .36, .05, .44, k.packet, .16, .1); A(G.box, 0, .1, .02, .2, .04, .18, k.badge, .16, .1); for (const z of [-.24, .24]) A(G.box, 0, .07 - z * .16, z, .37, .02, .05, k.ends, .1, .1); }),
  made('juice carton', (A, k) => { A(G.box, 0, .1, 0, .24, .2, .36, k.carton); A(G.box, 0, .1, .1, .246, .206, .08, k.band); A(G.pole, .05, .24, .16, .03, .2, .03, k.straw, .5, .2); }),
];
export function scatter(solids, sheds = []) {
  const r = M.rng(4207), at = [], shop = [0, 0, 1, 2, 3], other = [2, 3, 3, 4, 4];
  // t adds up footsteps along the way: one bit of litter for every so many, so quiet closes have next to none
  [...M.roads, ...M.paths].forEach((w, wi) => { let t = r(); for (let s = 4; s < w.len - 3; s++) { const b = busy(wi, s); t += .006 + .1 * b ** 1.7; if (t < 1) continue; t = r() * .5; for (let k = 0; k < 8; k++) {
    const road = w.kind === 'road', o = (r() < .5 ? -1 : 1) * (road ? .45 + r() * .4 : r() * .6) * (road ? M.rim(w, s, 1) : w.hw), p = w.at(s, o), n = M.near(p.x, p.z, M.tarmac);
    if (n.d > -.5 || M.held(p.x, p.z) < 1 || solids.some(q => Math.hypot(q.x - p.x, q.z - p.z) < q.r + 1.6) || at.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 7)) continue;
    at.push({ x: p.x, z: p.z, a: r() * 6.28, b, k: (r() < snacks(wi, s) * 1.4 ? shop : other)[r() * 5 | 0] }); break;
  } } });
  // and a little more blown up against the garages, a dozen bits at most, spread over the yards
  let left = 12; for (const g of [...sheds].map(g => [r(), g]).sort((a, b) => a[0] - b[0]).map(e => e[1])) for (let k = 0; k < 30 && left; k++) {
    const u = (r() - .5) * (g.w - .6), v = g.d / 2 + .7 + r() * 1.5, x = g.x + g.dz * u + g.dx * v, z = g.z - g.dx * u + g.dz * v;
    if (M.near(x, z, M.tarmac).d > -.5 || M.held(x, z) < 1 || solids.some(q => Math.hypot(q.x - x, q.z - z) < q.r + 1.6) || at.some(q => Math.hypot(q.x - x, q.z - z) < 6)) continue;
    at.push({ x, z, a: r() * 6.28, b: 1, yard: 1, k: r() * KINDS.length | 0 }); left--; break;
  }
  while (at.length > 40) at.splice(at.reduce((m, p, i) => p.b < at[m].b ? i : m, 0), 1);   // sweeping with a friend can tell the other phone about 40 at most
  const g = new T.Group(), zero = new T.Matrix4().makeScale(0, 0, 0), sets = KINDS.map(([, b], k) => { const l = at.filter(p => p.k === k), src = b.mesh(), m = new T.InstancedMesh(src.geometry, src.material, l.length || 1); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; if (!l.length) m.visible = false; l.forEach((p, i) => { p.i = i; p.m = m; }); g.add(m); return m; });
  const show = (i, on) => { const p = at[i]; p.gone = !on; p.m.setMatrixAt(p.i, on ? TR(p.x, rise(p.x, p.z) + .1, p.z, p.a, 1.25) : zero); p.m.instanceMatrix.needsUpdate = true; }; at.forEach((p, i) => { p.n = KINDS[p.k][0]; show(i, true); });
  return { at, g, show, sets, sig: Math.round(at.reduce((a, p, i) => a + (i + 1) * (p.x * 3 + p.z), 0)) };   // sig: which layout this is, so a save from an older one isn't read as this one
}
