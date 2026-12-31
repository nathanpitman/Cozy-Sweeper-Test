import * as T from './lib/three.js';
import { Batch, G, TR, mats } from './gfx.js';
const glassM = new T.MeshLambertMaterial({ color: '#1b2630', transparent: true, opacity: .62, emissive: '#26333d' });
const GREEN = '#4c9a3b', WHITE = '#f3f1ea', DARK = '#2b2d30';
export const lampM = new T.MeshBasicMaterial({ color: '#fff3cf' }), beaconM = new T.MeshBasicMaterial({ color: '#ff7a0a' });
const wheel = (b, x, z, r = .34, w = .28) => { b.add(G.cyl, TR(x, r, z, 0, r * 2, w, r * 2, 0, Math.PI / 2), '#1e1d1f'); b.add(G.cyl, TR(x + Math.sign(x) * w * .45, r, z, 0, r * 1.15, .06, r * 1.15, 0, Math.PI / 2), '#c9c7c0'); };

// The warning light's glow as it gets dark: a soft halo that always faces the camera, and two beams that sweep round on the ground
const spot = (n, f) => { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), d = x.createImageData(n, n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = (i + .5) / n * 2 - 1, v = (j + .5) / n * 2 - 1, k = (j * n + i) * 4; d.data[k] = d.data[k + 1] = d.data[k + 2] = 255; d.data[k + 3] = 255 * f(Math.hypot(u, v), Math.atan2(v, u)); } x.putImageData(d, 0, 0); return new T.CanvasTexture(c); };
const haloT = spot(64, r => Math.max(0, 1 - r) ** 2.4), sweepT = spot(128, (r, a) => Math.max(0, 1 - r) ** 1.3 * Math.min(1, r * 5) * (.16 + .84 * Math.cos(a) ** 6));
const shine = (map, color) => new T.MeshBasicMaterial({ map, color, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0 });
const at = new T.Vector3(), size = new T.Vector3(), off = new T.Vector3();

// The sweeper: round headlight eyes, mirror ears, two yellow brushes. Faces +z.
// With friends, each has a roof, stripe and hat in their own colour, and the blue one's beacon is blue too. Alone, it's white and green.
export const TEAM = { A: '#d3302b', B: '#2f7fc4', C: '#f5c21c', D: '#8a45b5' }, NAMES = { A: 'Red', B: 'Blue', C: 'Yellow', D: 'Purple' };
export function makeSweeper(slot) {
  const beacon = slot ? beaconM.clone() : beaconM, STRIPE = TEAM[slot] || GREEN, HAT = TEAM[slot] || '#b3352c';
  const g = new T.Group(), body = new T.Group(), b = new Batch(), A = (q, m, c) => b.add(q, m, c); g.add(body);
  A(G.round, TR(0, .55, -.35, 0, 1.36, .5, 2.5), DARK); wheel(b, -.62, -.95); wheel(b, .62, -.95); wheel(b, -.62, .55); wheel(b, .62, .55);
  A(G.round, TR(0, .82, .82, 0, 1.44, .5, .7), WHITE);                                             // nose
  A(G.round, TR(0, 2.13, .35, 0, 1.42, .16, 1.36), TEAM[slot] || WHITE);                                          // roof
  for (const x of [-.64, .64]) { A(G.box, TR(x, 1.55, .98, 0, .1, 1.15, .1, -.1), WHITE); A(G.box, TR(x, 1.5, -.25, 0, .1, 1.25, .12), WHITE); A(G.box, TR(x, 1.0, .35, 0, .09, .22, 1.2), WHITE); }
  A(G.box, TR(0, 1.1, -.3, 0, 1.3, 1.9, .1), WHITE); A(G.box, TR(0, .98, 1.17, 0, .5, .3, .06), DARK); A(G.cyl, TR(0, .98, 1.22, 0, .34, .2, .34, 0, Math.PI / 2), '#3a3d40');
  for (const x of [-.5, .5]) { A(G.cyl, TR(x, .9, 1.14, 0, .46, .14, .46, Math.PI / 2), '#dcd9d0'); A(G.ball, TR(x, 1.17, 1.13, 0, .15, .13, .1), '#ef7f1a'); }
  for (const x of [-1, 1]) { A(G.box, TR(x * .84, 2.06, 1.0, 0, .42, .05, .05), DARK); A(G.round, TR(x * 1.04, 1.78, 1.02, x * -.15, .3, .56, .13), DARK); A(G.box, TR(x * .705, .95, .35, 0, .03, .12, 1.2), STRIPE); }
  A(G.box, TR(.62, .55, 1.25, 0, .1, .1, .6, 0, 0), DARK); A(G.box, TR(-.62, .55, 1.25, 0, .1, .1, .6), DARK);
  // driver with a bobble hat
  A(G.round, TR(0, 1.12, .2, 0, .56, .6, .4), '#f08a1d'); A(G.ball, TR(0, 1.6, .24, 0, .38, .4, .38), '#e8b796'); A(G.ball, TR(0, 1.74, .22, 0, .42, .3, .42), HAT); A(G.ball, TR(0, 1.93, .22, 0, .15, .15, .15), '#f4ecdc'); A(G.cyl, TR(0, 1.25, .62, 0, .4, .04, .4, 1.1), '#1e1d1f');
  body.add(b.mesh());
  const gl = new T.Group(), P = (w, h, x, y, z, rx, ry) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), glassM); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); gl.add(m); }; P(1.2, 1.12, 0, 1.55, 1.04, -.1, 0); P(1.1, 1, .69, 1.58, .36, 0, Math.PI / 2); P(1.1, 1, -.69, 1.58, .36, 0, -Math.PI / 2); body.add(gl);
  for (const x of [-.5, .5]) { const e = new T.Mesh(new T.SphereGeometry(.17, 14, 10), lampM); e.scale.z = .5; e.position.set(x, .9, 1.21); body.add(e); }
  const bc = new T.Mesh(new T.CylinderGeometry(.09, .11, .17, 10), beacon); bc.position.set(-.35, 2.29, .1); body.add(bc);
  const tone = slot === 'B' ? '#2f8fff' : '#ff7a0a', halo = new T.Mesh(new T.PlaneGeometry(2.6, 2.6), shine(haloT, tone)), sweep = new T.Mesh(new T.PlaneGeometry(11, 11).rotateX(-Math.PI / 2), shine(sweepT, tone)); halo.position.copy(bc.position); sweep.position.set(bc.position.x, .1, bc.position.z); body.add(halo); g.add(sweep);
  halo.onBeforeRender = (r, s, cam) => { const m = halo.matrixWorld; size.setScalar(m.getMaxScaleOnAxis()); at.setFromMatrixPosition(m).addScaledVector(off.set(0, 0, 1).applyQuaternion(cam.quaternion), .6 * size.x); m.compose(at, cam.quaternion, size); };   // a little nearer the camera, so the roof doesn't cut it
  // hopper, hinged at the back so it can tip
  const hop = new T.Group(), hb = new Batch(); hop.position.set(0, .8, -1.55); hb.add(G.round, TR(0, .58, .6, 0, 1.4, 1.16, 1.22), WHITE); for (const y of [.42, .66, .9]) for (const x of [-.71, .71]) hb.add(G.box, TR(x, y, .6, 0, .03, .04, 1.1), '#cfccc2'); for (const x of [-.715, .715]) { hb.add(G.box, TR(x, .17, .6, 0, .03, .17, 1.12), STRIPE); } hb.add(G.box, TR(0, .6, -.03, 0, 1.1, .8, .04), DARK); hop.add(hb.mesh()); body.add(hop);
  // the compactor: a plate on two rams that lifts off the top of the hopper, then squashes what's inside. The hopper stays the same size
  const press = new T.Group(), pb = new Batch(); pb.add(G.round, TR(0, 1.2, .6, 0, 1.24, .12, 1.04), DARK); for (const z of [.28, .6, .92]) pb.add(G.box, TR(0, 1.265, z, 0, 1.0, .02, .13), STRIPE); for (const x of [-.4, .4]) pb.add(G.cyl, TR(x, .96, .6, 0, .14, .4, .14), '#c9c7c0'); press.add(pb.mesh()); press.visible = false; hop.add(press);
  // brushes
  const brushes = [-1, 1].map(s => { const piv = new T.Group(), sp = new T.Group(), q = new Batch(); for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283; for (const k of [0, 1]) q.add(G.box, TR(Math.cos(a + k * .1) * (.38 + k * .12), .16, Math.sin(a + k * .1) * (.38 + k * .12), -a, .1, .42, .055, 0, .62), (i + k) % 3 ? '#f4c21f' : '#d99f12'); } q.add(G.cyl, TR(0, .3, 0, 0, .74, .1, .74), DARK); q.add(G.cyl, TR(0, .4, 0, 0, .26, .16, .26), '#55595d'); q.add(G.box, TR(.2, .37, 0, 0, .12, .05, .12), '#d8d5cb'); sp.add(q.mesh()); piv.add(sp); piv.position.set(s * .68, .05, 1.62); g.add(piv); return { piv, sp, s, rest: .68 }; });
  // the wide brushes: the same two, a little bigger, on arms that slide out, and a roller between them to fill the gap. Each half is one metre long and stretched to reach its brush
  const wide = new T.Group(), rolls = [1, -1].map(s => { const piv = new T.Group(), sp = new T.Group(), arm = new T.Group(), q = new Batch(), k = new Batch(); q.add(G.cyl, TR(s * .5, 0, 0, 0, .3, 1, .3, 0, Math.PI / 2), DARK); for (let i = 0; i < 12; i++) for (let j = 0; j < 9; j++) { const a = (j + i / 12 * 2) / 9 * 6.283; q.add(G.box, TR(s * (i + .5) / 12, Math.cos(a) * .22, Math.sin(a) * .22, 0, .075, .2, .05, a), (i + j) % 3 ? '#f4c21f' : '#d99f12'); } sp.add(q.mesh()); k.add(G.box, TR(s * .5, 0, 0, 0, 1, .12, .16), '#55595d'); k.add(G.box, TR(s * .5, .07, 0, 0, 1, .03, .09), STRIPE); arm.add(k.mesh()); arm.position.set(0, .2, -.3); piv.add(sp, arm); piv.position.set(0, .3, 1.55); wide.add(piv); return { s, piv, sp, arm }; }); wide.visible = false; g.add(wide);
  // headlights on the road: as wide as the sweeper's front where they start, then wider and fainter. The picture's top row is the near end
  const N = 128, len = 8.5, across = 6.4, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), gr = x.createImageData(N, N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const v = j / (N - 1), half = .7 + v * 2.3, u = Math.abs(i / (N - 1) - .5) * across / half, q = Math.max(0, 1 - u ** (5 - v * 3)) ** (1 + v) * (1 - v) ** 1.5 * Math.min(1, v * 25), k = (j * N + i) * 4; gr.data[k] = 255; gr.data[k + 1] = 214; gr.data[k + 2] = 140; gr.data[k + 3] = q * 215; } x.putImageData(gr, 0, 0);
  const beam = new T.Mesh(new T.PlaneGeometry(across, len).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0 })); beam.position.set(0, .11, 1.1 + len / 2); g.add(beam);
  return { g, body, hop, press, wide, rolls, brushes, beam, beacon, halo, sweep };
}
// Tipper van and trailer. Faces +z; the van group is the van alone.
export function makeVan() {
  const van = new T.Group(), b = new Batch(), A = (q, m, c) => b.add(q, m, c);
  A(G.round, TR(0, .5, -.2, 0, 1.7, .4, 4.5), DARK); for (const [x, z] of [[-.74, 1.35], [.74, 1.35], [-.74, -1.45], [.74, -1.45]]) wheel(b, x, z, .36);
  A(G.round, TR(0, .95, 1.62, 0, 1.78, .75, 1.35), WHITE); A(G.van, TR(0, 1.72, 1.22, 0, 1.72, .92, 1.5), WHITE); A(G.box, TR(0, 1.7, 1.875, 0, 1.4, .64, .06, -.226), '#22303a'); for (const x of [-.8, .8]) { A(G.box, TR(x, 1.68, 1.25, 0, .06, .55, .8, 0, x > 0 ? .09 : -.09), '#22303a'); A(G.box, TR(x * 1.12, .92, 1.5, 0, .02, .16, 1.2), GREEN); A(G.round, TR(x * 1.25, 1.5, 1.9, 0, .16, .34, .12), DARK); A(G.ball, TR(x * .82, .92, 2.27, 0, .3, .26, .12), '#fff2cf'); }
  A(G.box, TR(0, .68, 2.28, 0, 1.6, .16, .08), DARK);
  const bed = -1.0; A(G.box, TR(0, .84, bed, 0, 1.8, .1, 2.7), '#6b6f72'); for (const x of [-.9, .9]) { A(G.box, TR(x, 1.2, bed, 0, .07, .7, 2.7), WHITE); A(G.box, TR(x * 1.045, 1.1, bed, 0, .02, .18, 2.6), GREEN); A(G.box, TR(x, 1.72, bed, 0, .05, .05, 2.7), '#9a9d9e'); for (let k = -1.3; k < 1.4; k += .52) A(G.box, TR(x, 1.55, bed + k, 0, .04, .36, .04), '#9a9d9e'); } A(G.box, TR(0, 1.3, bed + 1.33, 0, 1.8, .9, .07), WHITE); A(G.box, TR(0, 1.15, bed - 1.33, 0, 1.8, .6, .07), WHITE);
  A(G.box, TR(0, 2.24, 1.1, 0, .7, .1, .2), '#ff9a2a'); van.add(b.mesh());
  const heap = new T.Group(); heap.position.set(0, .88, bed); van.add(heap);
  const tr = new T.Group(), t = new Batch(); t.add(G.box, TR(0, .42, 0, 0, 1.8, .12, 3.3), '#7d6a55'); for (const x of [-.95, .95]) { t.add(G.box, TR(x, .56, 0, 0, .08, .26, 3.3), '#4c5053'); wheel(t, x * 1.08, -.2, .3, .22); } t.add(G.box, TR(0, .42, 2.0, 0, .12, .1, 1.0), '#4c5053'); for (const x of [-.7, .7]) t.add(G.box, TR(x, .45, -1.68, 0, .3, .12, .05), '#b3261e'); tr.add(t.mesh());
  const ramp = new T.Group(), q = new Batch(); for (const x of [-.55, .55]) { q.add(G.box, TR(x, 0, -.85, 0, .5, .06, 1.7), '#8f9497'); for (let k = .2; k < 1.7; k += .25) q.add(G.box, TR(x, .04, -k, 0, .5, .03, .05), '#5d6265'); } ramp.add(q.mesh()); ramp.position.set(0, .42, -1.65); tr.add(ramp);
  return { van, heap, tr, ramp };
}
const skin = ['#e8b796', '#c98d67', '#8a5a3f', '#f0c9ac'];
export function makePerson(i, small) {
  const g = new T.Group(), coat = ['#b8433a', '#35597a', '#d59a2e', '#5b7350', '#7a4a6b', '#c9764a', '#3e6e6a', '#8c8f94', '#e0c9a0'][i % 9], hat = ['#efe3c8', '#d9622a', '#2f4858', '#8a2f3c'][i % 4], s = small ? .68 : 1;
  const part = f => { const b = new Batch(); f((q, m, c) => b.add(q, m, c)); return b.mesh(); };
  const body = part(A => { A(G.round, TR(0, .98, 0, 0, .52, .72, .36), coat); A(G.ball, TR(0, 1.55, 0, 0, .36, .38, .36), skin[i % 4]); A(G.ball, TR(0, 1.66, -.02, 0, .4, .28, .4), hat); A(G.ball, TR(0, 1.83, -.02, 0, .13, .13, .13), '#f7f1e3'); A(G.cyl, TR(0, 1.34, .01, 0, .4, .12, .36), hat); A(G.box, TR(.1, 1.18, .19, 0, .11, .34, .04), hat); for (const x of [-.07, .07]) A(G.ball, TR(x, 1.55, .17, 0, .045, .055, .03), '#2a2220'); });
  const limb = (x, y, h, w, c, foot) => { const p = part(A => { A(G.round, TR(0, -h / 2, 0, 0, w, h, w), c); foot && A(G.round, TR(0, -h + .04, .05, 0, w * 1.1, .12, w * 1.7), '#3a2c25'); }); p.position.set(x, y, 0); return p; };
  const legs = [limb(-.13, .66, .66, .19, '#3d4250', 1), limb(.13, .66, .66, .19, '#3d4250', 1)], arms = [limb(-.33, 1.26, .56, .15, coat), limb(.33, 1.26, .56, .15, coat)]; g.add(body, ...legs, ...arms); g.scale.setScalar(s); return { g, body, legs, arms };
}
export function makeDog(i) {
  const c = ['#8a5a34', '#e9dfca', '#3a322e', '#c98a4b'][i % 4], g = new T.Group(), b = new Batch(), A = (q, m, k) => b.add(q, m, k); A(G.round, TR(0, .38, 0, 0, .26, .28, .62), c); A(G.ball, TR(0, .58, .36, 0, .28, .27, .3), c); A(G.round, TR(0, .54, .52, 0, .13, .11, .16), c); A(G.ball, TR(0, .57, .61, 0, .06, .05, .05), '#1d1a19'); for (const x of [-.13, .13]) { A(G.ball, TR(x, .6, .32, 0, .07, .2, .13), '#4a3526'); for (const z of [-.22, .22]) A(G.box, TR(x * .75, .13, z, 0, .07, .26, .07), c); } A(G.cyl, TR(0, .48, .24, 0, .27, .05, .27, 1.1), '#c4281f'); g.add(b.mesh());
  const tail = new T.Group(), t = new Batch(); t.add(G.round, TR(0, .12, -.05, 0, .06, .28, .06, -.4), c); tail.add(t.mesh()); tail.position.set(0, .45, -.3); g.add(tail); return { g, tail };
}
export function makeCat(c, d) {
  const g = new T.Group(), sleep = new T.Group(), up = new T.Group(), b = new Batch(), s = new Batch();
  b.add(G.ball, TR(0, .13, 0, 0, .62, .3, .5), c); b.add(G.ball, TR(.2, .17, .16, 0, .25, .22, .24), c); for (const x of [.12, .28]) b.add(G.cone, TR(x, .3, .16, 0, .08, .1, .06), d); for (let i = 0; i < 6; i++) b.add(G.ball, TR(-.28 + i * .07, .06, .2 + Math.sin(i * .6) * .06, 0, .11, .1, .11), i % 2 ? c : d); for (const x of [-.12, .02]) b.add(G.box, TR(x, .275, -.02, 0, .04, .02, .3), d); sleep.add(b.mesh());
  s.add(G.ball, TR(0, .24, 0, 0, .28, .44, .36), c); s.add(G.ball, TR(0, .5, .1, 0, .27, .24, .25), c); for (const x of [-.08, .08]) { s.add(G.cone, TR(x, .64, .1, 0, .09, .12, .06), d); s.add(G.ball, TR(x * .7, .52, .22, 0, .04, .05, .02), '#2a2a18'); s.add(G.box, TR(x, .1, .14, 0, .06, .2, .07), c); } s.add(G.ball, TR(.2, .07, -.08, 0, .3, .08, .09), d); up.add(s.mesh()); up.visible = false; g.add(sleep, up); return { g, sleep, up };
}
