// the odd bit of litter on the roads and paths: cans, cups, bottles, crisp packets and cartons. Made up, not surveyed, and always in the same places
import * as T from './lib/three.js';
import * as M from './map.js';
import { rise } from './ground.js';
import { G, TR, Batch } from './gfx.js';
const LIE = [Math.PI / 2, 0], made = f => { const b = new Batch(); f((g, x, y, z, w, h, d, c, rx = 0, rz = 0) => b.add(g, TR(x, y, z, 0, w, h, d, rx, rz), c)); return b; };
const KINDS = [
  ['can', made(A => { A(G.cyl, 0, .12, 0, .24, .4, .24, '#c9362c', ...LIE); for (const z of [-.21, .21]) A(G.cyl, 0, .12, z, .21, .03, .21, '#cfd3d4', ...LIE); A(G.cyl, 0, .12, 0, .246, .07, .246, '#f4efe4', ...LIE); })],
  ['coffee cup', made(A => { A(G.cyl, 0, .14, 0, .27, .36, .27, '#f4efe4', ...LIE); A(G.cyl, 0, .14, .02, .282, .15, .282, '#9a6b43', ...LIE); A(G.cyl, 0, .14, .2, .31, .05, .31, '#3a2f2a', ...LIE); })],
  ['bottle', made(A => { A(G.cyl, 0, .11, 0, .22, .42, .22, '#8fc4d8', ...LIE); A(G.cyl, 0, .11, .27, .1, .14, .1, '#b8dde8', ...LIE); A(G.cyl, 0, .11, .35, .12, .06, .12, '#2f6fb0', ...LIE); A(G.cyl, 0, .11, -.02, .227, .14, .227, '#f4efe4', ...LIE); })],
  ['crisp packet', made(A => { A(G.box, 0, .07, 0, .36, .05, .44, '#2c8f5a', .16, .1); A(G.box, 0, .1, .02, .2, .04, .18, '#f2c230', .16, .1); for (const z of [-.24, .24]) A(G.box, 0, .07 - z * .16, z, .37, .02, .05, '#dfe5e2', .1, .1); })],
  ['juice carton', made(A => { A(G.box, 0, .1, 0, .24, .2, .36, '#f08a24'); A(G.box, 0, .1, .1, .246, .206, .08, '#f7f4ea'); A(G.pole, .05, .24, .16, .03, .2, .03, '#f7f4ea', .5, .2); })],
];
export function scatter(solids) {
  const r = M.rng(4207), at = [];
  for (const w of [...M.roads, ...M.paths]) for (let s = 5 + r() * 14; s < w.len - 3; s += 13 + r() * 26) for (let k = 0; k < 8; k++) {
    const road = w.kind === 'road', o = (r() < .5 ? -1 : 1) * (road ? .45 + r() * .4 : r() * .6) * (road ? M.rim(w, s, 1) : w.hw), p = w.at(s, o), n = M.near(p.x, p.z, M.tarmac);
    if (n.d > -.5 || M.held(p.x, p.z) < 1 || solids.some(q => Math.hypot(q.x - p.x, q.z - p.z) < q.r + 1.6) || at.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 9)) continue;
    at.push({ x: p.x, z: p.z, a: r() * 6.28, k: r() * KINDS.length | 0 }); break;
  }
  const g = new T.Group(), zero = new T.Matrix4().makeScale(0, 0, 0), sets = KINDS.map(([, b], k) => { const l = at.filter(p => p.k === k), src = b.mesh(), m = new T.InstancedMesh(src.geometry, src.material, l.length || 1); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; if (!l.length) m.visible = false; l.forEach((p, i) => { p.i = i; p.m = m; }); g.add(m); return m; });
  const show = (i, on) => { const p = at[i]; p.gone = !on; p.m.setMatrixAt(p.i, on ? TR(p.x, rise(p.x, p.z) + .1, p.z, p.a, 1.25) : zero); p.m.instanceMatrix.needsUpdate = true; }; at.forEach((p, i) => { p.n = KINDS[p.k][0]; show(i, true); });
  return { at, g, show, sets };
}
