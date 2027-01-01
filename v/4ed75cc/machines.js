import * as T from './lib/three.js';
import { Batch, G, TR, mats } from './gfx.js';
import { Patch } from './ground.js';
import { bodywork, axle, AXLES, glass, shine as streaks, hopper, brush, mucky, muck, picture, Shell } from './sweeper.js';
const glassM = new T.MeshLambertMaterial({ color: '#1b2630', transparent: true, opacity: .62, emissive: '#26333d' });
const streakM = new T.MeshBasicMaterial({ color: '#dfeaf2', transparent: true, opacity: .2, depthWrite: false });
const GREEN = '#4c9a3b', WHITE = '#f3f1ea', DARK = '#2b2d30';
export const lampM = new T.MeshBasicMaterial({ color: '#fff3cf' }), beaconM = new T.MeshBasicMaterial({ color: '#ff7a0a' });
// a pair of wheels that turn together (see wheels.js). Five dark holes in each hub show it
const pair = (on, x, z, r, w) => { const b = new Batch(); wheel(b, -x, 0, r, w, 0); wheel(b, x, 0, r, w, 0); const o = b.mesh(); o.position.set(0, r, z); on.add(o); return { o, r }; };
const wheel = (b, x, z, r, w, y) => { b.add(G.cyl, TR(x, y, z, 0, r * 2, w, r * 2, 0, Math.PI / 2), '#1e1d1f'); b.add(G.cyl, TR(x + Math.sign(x) * w * .45, y, z, 0, r * 1.15, .06, r * 1.15, 0, Math.PI / 2), '#c9c7c0'); for (let k = 0; k < 5; k++) b.add(G.cyl, TR(x + Math.sign(x) * (w * .45 + .028), y + Math.cos(k * 1.2566) * r * .36, z + Math.sin(k * 1.2566) * r * .36, 0, r * .25, .01, r * .25, 0, Math.PI / 2), '#3a3b3d'); };

// The warning light's glow as it gets dark: a soft halo that always faces the camera, and two beams that sweep round on the ground. The light is up on the roof, so the sweeper keeps it off the ground right beside it
const ease = t => t * t * (3 - 2 * t);
const spot = (n, f) => { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), d = x.createImageData(n, n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = (i + .5) / n * 2 - 1, v = (j + .5) / n * 2 - 1, k = (j * n + i) * 4; d.data[k] = d.data[k + 1] = d.data[k + 2] = 255; d.data[k + 3] = 255 * f(Math.hypot(u, v), Math.atan2(v, u)); } x.putImageData(d, 0, 0); return new T.CanvasTexture(c); };
const haloT = spot(64, r => Math.max(0, 1 - r) ** 2.4), sweepT = spot(128, (r, a) => Math.max(0, 1 - r) ** 1.3 * ease(Math.max(0, Math.min(1, (r - .28) / .2))) * (.16 + .84 * Math.cos(a) ** 6));
const shine = (map, color) => new T.MeshBasicMaterial({ map, color, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0 });
const at = new T.Vector3(), size = new T.Vector3(), off = new T.Vector3();

// The sweeper's moving parts and lights. Its bodywork is in sweeper.js. Faces +z.
// With friends, each has a roof, stripe and hat in their own colour, and the blue one's beacon is blue too. Alone, it's white and green.
export const TEAM = { A: '#d3302b', B: '#2f7fc4', C: '#f5c21c', D: '#8a45b5' }, NAMES = { A: 'Red', B: 'Blue', C: 'Yellow', D: 'Purple' };
export function makeSweeper(slot) {
  const beacon = slot ? beaconM.clone() : beaconM, STRIPE = TEAM[slot] || GREEN, HAT = TEAM[slot] || '#b3352c';
  const g = new T.Group(), body = new T.Group(); g.add(body);
  body.add(bodywork({ roof: TEAM[slot] || WHITE, stripe: STRIPE, hat: HAT }), glass(glassM), streaks(streakM));
  const one = axle(), axles = AXLES.at.map((z, i) => { const o = i ? one.clone() : one; o.position.set(0, AXLES.r, z); g.add(o); return { o, r: AXLES.r }; });   // not on the body, which rocks and settles on them
  const lamp = (w, h, d, x, y, z, m) => { const e = new T.Mesh(new T.BoxGeometry(w, h, d), m); e.position.set(x, y, z); body.add(e); return e; };
  for (const x of [-.5, .5]) { const e = new T.Mesh(new T.SphereGeometry(.15, 16, 10), lampM); e.scale.z = .45; e.position.set(x, .9, 1.25); body.add(e); }
  const bc = new T.Mesh(new T.CylinderGeometry(.09, .11, .17, 10), beacon); bc.position.set(-.35, 2.29, .1); body.add(bc);
  const tone = slot === 'B' ? '#2f8fff' : '#ff7a0a', halo = new T.Mesh(new T.PlaneGeometry(2.6, 2.6), shine(haloT, tone)), sweep = new Patch(11, 11, shine(sweepT, tone)); halo.position.copy(bc.position); sweep.position.set(bc.position.x, .1, bc.position.z); body.add(halo); g.add(sweep);
  halo.onBeforeRender = (r, s, cam) => { const m = halo.matrixWorld; size.setScalar(m.getMaxScaleOnAxis()); at.setFromMatrixPosition(m).addScaledVector(off.set(0, 0, 1).applyQuaternion(cam.quaternion), .6 * size.x); m.compose(at, cam.quaternion, size); };   // a little nearer the camera, so the roof doesn't cut it
  // hopper, hinged at the back so it can tip
  const hop = new T.Group(); hop.position.set(0, .8, -1.55); hop.add(hopper(STRIPE)); body.add(hop);
  // the compactor: a plate on two rams that lifts off the top of the hopper, then squashes what's inside. The hopper stays the same size
  const press = new T.Group(), pb = new Batch(); pb.add(G.round, TR(0, 1.2, .6, 0, 1.24, .12, 1.04), DARK); for (const z of [.28, .6, .92]) pb.add(G.box, TR(0, 1.265, z, 0, 1.0, .02, .13), STRIPE); for (const x of [-.4, .4]) pb.add(G.cyl, TR(x, .96, .6, 0, .14, .4, .14), '#c9c7c0'); press.add(pb.mesh()); press.visible = false; hop.add(press);
  // the headlights are above the brushes, so they shine down on them: the same bristles again, adding light. lit goes up as it gets dark
  const lit = new T.MeshBasicMaterial({ color: '#ffe2a8', map: picture(), vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), glowing = m => { const o = new T.Mesh(m.geometry, lit); m.add(o); return m; };
  // brake lights, low at the back, and the red they throw on the ground behind
  const tail = new T.MeshBasicMaterial({ color: '#5a0f0b' }), red = new Patch(4.2, 3.4, shine(haloT, '#ff2a14')); for (const x of [-.46, .46]) lamp(.2, .13, .05, x, .67, -1.63, tail);
  // indicators, one pair each side: above the headlight and at the corner of the back. x above 0 is the left, as the sweeper faces +z
  const blink = [1, -1].map(s => { const m = new T.MeshBasicMaterial({ color: '#8a4408' }), e = new T.Mesh(new T.SphereGeometry(.062, 12, 8), m); e.scale.z = .5; e.position.set(s * .5, 1.088, 1.235); body.add(e); lamp(.11, .13, .05, s * .64, .67, -1.63, m); return m; });
  red.position.set(0, .11, -2.3); g.add(red);
  // brushes
  const dirt = muck(), brushes = [-1, 1].map(s => { const piv = new T.Group(), sp = new T.Group(); sp.add(glowing(brush()), mucky(dirt)); piv.add(sp); piv.position.set(s * .68, .05, 1.62); g.add(piv); return { piv, sp, s, rest: .68 }; });
  // the wide brushes: the same two, a little bigger, on arms that slide out, and a roller between them to fill the gap. Each half is one metre long and stretched to reach its brush
  const wide = new T.Group(), rolls = [1, -1].map(s => { const piv = new T.Group(), sp = new T.Group(), arm = new T.Group(), q = new Shell(), k = new Batch(); q.add(G.cyl, TR(s * .5, 0, 0, 0, .3, 1, .3, 0, Math.PI / 2), DARK, 'grain'); for (let i = 0; i < 12; i++) for (let j = 0; j < 9; j++) { const a = (j + i / 12 * 2) / 9 * 6.283; q.add(G.box, TR(s * (i + .5) / 12, Math.cos(a) * .22, Math.sin(a) * .22, 0, .075, .2, .05, a), (i + j) % 3 ? '#ffffff' : '#d8cdb0', 'bristle'); } sp.add(glowing(q.mesh())); k.add(G.box, TR(s * .5, 0, 0, 0, 1, .12, .16), '#55595d'); k.add(G.box, TR(s * .5, .07, 0, 0, 1, .03, .09), STRIPE); arm.add(k.mesh()); arm.position.set(0, .2, -.3); piv.add(sp, arm); piv.position.set(0, .3, 1.55); wide.add(piv); return { s, piv, sp, arm }; }); wide.visible = false; g.add(wide);
  // headlights on the road: they come down over the brushes, so the light begins just past them, then gets wider and fainter. The picture's top row is the near end
  const N = 128, len = 8.5, across = 6.4, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), gr = x.createImageData(N, N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const v = j / (N - 1), half = .7 + v * 2.3, u = Math.abs(i / (N - 1) - .5) * across / half, q = Math.max(0, 1 - u ** (5 - v * 3)) ** (1 + v) * (1 - v) ** 1.5 * ease(Math.max(0, Math.min(1, (v - .09) / .12))), k = (j * N + i) * 4; gr.data[k] = 255; gr.data[k + 1] = 214; gr.data[k + 2] = 140; gr.data[k + 3] = q * 215; } x.putImageData(gr, 0, 0);
  const beam = new Patch(across, len, new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0 })); beam.position.set(0, .11, 1.1 + len / 2); g.add(beam);
  return { g, body, axles, hop, press, wide, rolls, brushes, beam, beacon, halo, sweep, lit, tail, red, blink, dirt, brake: 0, held: 0, was: 0, side: 0, sign: 0, ticks: 0 };
}
// Tipper van and trailer. Faces +z; the van group is the van alone.
export function makeVan() {
  const van = new T.Group(), b = new Batch(), A = (q, m, c) => b.add(q, m, c);
  A(G.round, TR(0, .5, -.2, 0, 1.7, .4, 4.5), DARK); const axles = [1.35, -1.45].map(z => pair(van, .74, z, .36, .28));
  A(G.round, TR(0, .95, 1.62, 0, 1.78, .75, 1.35), WHITE); A(G.van, TR(0, 1.72, 1.22, 0, 1.72, .92, 1.5), WHITE); A(G.box, TR(0, 1.7, 1.875, 0, 1.4, .64, .06, -.226), '#22303a'); for (const x of [-.8, .8]) { A(G.box, TR(x, 1.68, 1.25, 0, .06, .55, .8, 0, x > 0 ? .09 : -.09), '#22303a'); A(G.box, TR(x * 1.12, .92, 1.5, 0, .02, .16, 1.2), GREEN); A(G.round, TR(x * 1.25, 1.5, 1.9, 0, .16, .34, .12), DARK); A(G.ball, TR(x * .82, .92, 2.27, 0, .3, .26, .12), '#fff2cf'); }
  A(G.box, TR(0, .68, 2.28, 0, 1.6, .16, .08), DARK);
  const bed = -1.0; A(G.box, TR(0, .84, bed, 0, 1.8, .1, 2.7), '#6b6f72'); for (const x of [-.9, .9]) { A(G.box, TR(x, 1.2, bed, 0, .07, .7, 2.7), WHITE); A(G.box, TR(x * 1.045, 1.1, bed, 0, .02, .18, 2.6), GREEN); A(G.box, TR(x, 1.72, bed, 0, .05, .05, 2.7), '#9a9d9e'); for (let k = -1.3; k < 1.4; k += .52) A(G.box, TR(x, 1.55, bed + k, 0, .04, .36, .04), '#9a9d9e'); } A(G.box, TR(0, 1.3, bed + 1.33, 0, 1.8, .9, .07), WHITE); A(G.box, TR(0, 1.15, bed - 1.33, 0, 1.8, .6, .07), WHITE);
  A(G.box, TR(0, 2.24, 1.1, 0, .7, .1, .2), '#ff9a2a'); van.add(b.mesh());
  const heap = new T.Group(); heap.position.set(0, .88, bed); van.add(heap);
  const tr = new T.Group(), t = new Batch(); t.add(G.box, TR(0, .42, 0, 0, 1.8, .12, 3.3), '#7d6a55'); for (const x of [-.95, .95]) { t.add(G.box, TR(x, .56, 0, 0, .08, .26, 3.3), '#4c5053'); } t.add(G.box, TR(0, .42, 2.0, 0, .12, .1, 1.0), '#4c5053'); for (const x of [-.7, .7]) t.add(G.box, TR(x, .45, -1.68, 0, .3, .12, .05), '#b3261e'); tr.add(t.mesh()); const trAxles = [pair(tr, .95 * 1.08, -.2, .3, .22)];
  const ramp = new T.Group(), q = new Batch(); for (const x of [-.55, .55]) { q.add(G.box, TR(x, 0, -.85, 0, .5, .06, 1.7), '#8f9497'); for (let k = .2; k < 1.7; k += .25) q.add(G.box, TR(x, .04, -k, 0, .5, .03, .05), '#5d6265'); } ramp.add(q.mesh()); ramp.position.set(0, .42, -1.65); tr.add(ramp);
  return { van, heap, tr, ramp, axles, trAxles };
}
