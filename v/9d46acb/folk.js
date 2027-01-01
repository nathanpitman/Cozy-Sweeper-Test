// The people and animals: soft, matte and a little fuzzy, like the figures in a model village, with big heads and round shapes so they read from the height the game is seen at.
// Each part is one mesh. The fuzz is the same shape twice more, each standing a little further off (`pile`) and with fewer fibres (mats.soft in gfx.js), so it costs triangles but no extra draws.
import * as T from './lib/three.js';
import { Batch, G, TR, mats } from './gfx.js';
// The camera stays high up, so these are as plain as they can be without it showing from there: a ball has no more sides than its size calls for, and the fuzz hides the corners. Faces on cards are pictures
const smooth = (g, shape = v => v) => { const p = g.attributes.position, n = g.attributes.normal, v = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); n.setXYZ(i, v.x, v.y, v.z); shape(v); p.setXYZ(i, v.x, v.y, v.z); } return g; };
const BALLS = [[.13, smooth(new T.IcosahedronGeometry(1, 0), v => v.multiplyScalar(.5))], [.6, smooth(new T.IcosahedronGeometry(1, 1), v => v.multiplyScalar(.5))], [9, smooth(new T.SphereGeometry(1, 12, 8), v => v.multiplyScalar(.5))]];
const ROUND = smooth(new T.SphereGeometry(1, 8, 6), v => { const k = .5 / (Math.abs(v.x) ** 4 + Math.abs(v.y) ** 4 + Math.abs(v.z) ** 4) ** .25; v.multiplyScalar(k); });
const FUZZ = [.45, 1];
// collects shapes like Batch. fur: how far the fuzz stands off, less on a small animal so it doesn't bury the face. bare: no fuzz, for eyes, noses and buttons
export class Soft {
  constructor(fur = .055) { this.fur = fur; this.a = new Batch(); this.b = new Batch(); }
  add(geo, mat, col, bare) { if (geo === G.ball) { const r = mat.getMaxScaleOnAxis(); geo = BALLS.find(b => r < b[0])[1]; } else if (geo === G.round) geo = ROUND; (bare ? this.b : this.a).add(geo, mat, col, '0'); }
  mesh() {
    const p = [], n = [], c = [], k = [], ix = [], put = (batch, l) => { const o = batch.m.get('0'); if (!o) return; const first = p.length / 3; for (const i of o.i) ix.push(first + i); for (const [to, from] of [[p, o.p], [n, o.n], [c, o.c]]) for (const v of from) to.push(v); for (let i = 0; i < o.p.length / 3; i++) k.push(l, l * this.fur); };
    put(this.b, 0); put(this.a, 0); const shape = ix.length; for (const l of FUZZ) put(this.a, l);
    const g = new T.BufferGeometry(); for (const [name, list, size] of [['position', p, 3], ['normal', n, 3], ['color', c, 3], ['pile', k, 2]]) g.setAttribute(name, new T.Float32BufferAttribute(list, size)); g.setIndex(ix);
    const m = new T.Mesh(g, mats.soft); m.castShadow = m.receiveShadow = true;
    m.onBeforeShadow = () => g.setDrawRange(0, shape); m.onAfterShadow = () => g.setDrawRange(0, Infinity); return m;   // the shadow is the shape's alone
  }
}
const INK = '#1d1310', CREAM = '#fff0da', WOOL = '#fbf7f0';
const SKIN = [['#f6cdb2', '#ee9a86'], ['#c98d67', '#d0795c'], ['#96603f', '#a85f42'], ['#f8d0b0', '#f09a86']];
const COATS = ['#c9574a', '#4f86a8', '#e0a94a', '#739a62', '#a06a94', '#dd8a5a', '#4f8f88', '#a9784f', '#d9c08a'], HATS = ['#f4ead2', '#3f7a86', '#c9574a', '#e0a94a'];
// Sizes are in heads, as the figure was drawn: H of them to the ground. Arms and legs hang from the shoulder and the hip, and main.js swings them
// One person, or one person and a dog, fits on a pavement a metre wide (Nathan's rule), and a person fits in the sweeper's cab
export const SIZE = .65;
const H = 3.02, HIP = -1.85, ARM = -1.12;
// look: what one person looks like, where they aren't one of the crowd: { skin, blush, hair, beard, glasses, head (bobble, cap, curls, bun, short or helmet), hat, coat, scarf, mit, leg, boot, band, mug }
export function makePerson(i, small, look) {
  const o = { skin: SKIN[i % 4][0], blush: SKIN[i % 4][1], hair: WOOL, coat: COATS[i % 9], hat: HATS[i % 4], scarf: HATS[(i + 1) % 4], leg: '#4a5068', boot: '#6b4630', head: !small && i % 10 === 7 ? 'curls' : !small && i % 10 === 3 ? 'cap' : 'bobble', ...look }, g = new T.Group(), s = small ? .38 : .5, { coat, hat, scarf, head, hair } = o; if (!look && head === 'cap') { o.hat = '#4f7a68'; o.beard = WOOL; }
  const part = (x, y, f) => { const b = new Soft(); f((q, X, Y, Z, c, sx, sy = sx, sz = sx, rx = 0, rz = 0, bare) => b.add(q, TR((X - x) * s, (Y - y) * s, Z * s, 0, sx * s, sy * s, sz * s, rx, rz), c, bare)); const m = b.mesh(); m.position.set(x * s, (y + H) * s, 0); return m; };
  const body = part(0, -H, A => {
    const fringe = (y, r) => { for (let k = 0; k < 9; k++) { const a = -1 + k * .25; A(G.ball, Math.sin(a), y - Math.abs(a) * .2, Math.cos(a) * .88, hair, r); } };
    A(G.ball, 0, 0, 0, o.skin, 2.08, 1.94, 2, 0, 0, 1); A(G.ball, 0, -.1, 1, o.skin, .28, .28, .28, 0, 0, 1);
    for (const e of [-1, 1]) { A(G.ball, e * .32, .03, .96, INK, .2, .24, .14, 0, 0, 1); A(G.ball, e * .55, -.2, .8, o.blush, .36, .26, .2, 0, 0, 1); }
    A(G.cone, 0, -1.3, 0, coat, 1.72, 2.3, 1.5); A(G.round, 0, -1.72, 0, coat, 1.5, .62, 1.22); A(G.ball, 0, -1.05, 0, scarf, 1.45, .62, 1.35); A(G.round, .3, -1.45, .62, scarf, .36, .8, .18, -.15);
    if (o.band) A(G.round, 0, -1.72, 0, o.band, 1.54, .2, 1.26);
    if (head === 'bobble') { if (look) fringe(.42, .34); A(G.ball, 0, .52, -.05, hat, 2.2, 1.75, 2.16); A(G.cyl, 0, .45, 0, '#fff3e0', 2.26, .42, 2.22, -.06); A(G.ball, 0, 1.5, -.1, '#fff3e0', .7); }
    if (head === 'curls') { A(G.ball, 0, .2, -.16, hair, 2.36, 2.1, 2.1); for (let k = 0; k < 13; k++) { const a = -1.5 + k * .25; A(G.ball, Math.sin(a), .62 - Math.abs(a) * .28, Math.cos(a) * .86, hair, .52); } }
    if (head === 'bun' || head === 'short') { A(G.ball, 0, .26, -.17, hair, 2.26, 1.94, 2.06); fringe(.66, .44); if (head === 'bun') { A(G.ball, 0, 1.34, -.2, hair, .9, .8, .86); A(G.ball, 0, 1.06, -.18, hat, .78, .2, .74); } }
    if (head === 'cap') { A(G.ball, 0, .52, -.06, o.hat, 2.3, 1.1, 2.25, -.06); A(G.ball, 0, .42, .95, o.hat, 1.4, .2, .9, .2); }
    if (o.beard) for (let k = 0; k < 11; k++) { const a = -1.3 + k * .26; A(G.ball, Math.sin(a) * .94, -.55 + Math.abs(a) * .25, Math.cos(a) * .82, o.beard, .56); }
    if (o.glasses) for (const e of [-1, 1]) for (let k = 0; k < 8; k++) A(G.ball, e * .32 + Math.cos(k * .785) * .2, .03 + Math.sin(k * .785) * .2, 1.03, o.glasses, .09, .09, .09, 0, 0, 1);
    if (head === 'helmet') { A(G.ball, 0, .5, -.05, WOOL, 2.3, 1.7, 2.3, 0, 0, 1); A(G.cyl, 0, .42, .12, WOOL, 2.4, .14, 2.6, 0, 0, 1); }
  });
  const legs = [-1, 1].map(e => part(e * .36, HIP, A => { A(G.round, e * .36, -2.3, 0, o.leg, .5, .95, .5); A(G.round, e * .36, -2.76, .16, o.boot, .58, .5, .95); }));
  const arms = [-1, 1].map(e => part(e * .62, ARM, A => { A(G.round, e * .82, -1.55, .08, coat, .42, 1, .42, 0, e * .36); A(G.ball, e * 1.02, -2.08, .1, o.mit || scarf, .46); if (o.mug && e < 0) { A(G.cyl, e * 1.02, -2.4, .25, '#2f6fb0', .42, .46, .42, Math.PI / 2, 0, 1); A(G.cyl, e * 1.02, -2.4, .49, '#8a5a34', .36, .03, .36, Math.PI / 2, 0, 1); } }));   // the mug is level once the arm is raised
  g.add(body, ...legs, ...arms); g.rotation.order = 'YXZ'; g.scale.setScalar(SIZE); return { g, body, legs, arms };
}
// puts a walking person's arms, legs and body where they are at ph, from -1 to 1 through each step. st: 0 standing, 1 walking
export function stride(q, ph, st) { q.legs[0].rotation.x = ph * .85 * st; q.legs[1].rotation.x = -ph * .85 * st; q.arms[0].rotation.x = -ph * .8 * st; q.arms[1].rotation.x = ph * .8 * st; q.g.rotation.z = ph * .1 * st; }

// four paws, each hung from its hip: [side, along]. Paws across from each other step together
const paws = (list, fur, f) => list.map(([x, y, z, way]) => { const b = new Soft(fur); f((q, m, c, bare) => b.add(q, m, c, bare)); const m = b.mesh(); m.position.set(x, y, z); return { m, way }; });
export const trot = (paws, a, st) => { for (const p of paws) p.m.rotation.x = Math.sin(a) * p.way * .8 * st; };
export function makeDog(i) {
  const [c, d] = [['#c98a4b', '#8a5430'], ['#efe2c8', '#b98a58'], ['#4a403a', '#2e2724'], ['#d9a05c', '#9a6232']][i % 4], g = new T.Group(), b = new Soft(.04), Y = .1, A = (q, x, y, z, k, sx, sy = sx, sz = sx, rx = 0, rz = 0, bare) => b.add(q, TR(x, y + Y, z, 0, sx, sy, sz, rx, rz), k, bare);
  A(G.ball, 0, .42, -.08, c, .5, .46, .78); A(G.ball, 0, .78, .36, c, .58, .54, .52); A(G.ball, 0, .7, .6, CREAM, .3, .24, .26); A(G.ball, 0, .75, .73, INK, .12, .09, .09, 0, 0, 1);
  for (const x of [-1, 1]) { A(G.ball, x * .15, .84, .59, INK, .07, .08, .05, 0, 0, 1); A(G.ball, x * .3, .74, .34, d, .16, .42, .26, 0, x * .2); } A(G.cyl, 0, .58, .22, '#d94b3a', .44, .09, .42, .9); g.add(b.mesh());
  const legs = paws([[-.19, .44, .2, 1], [.19, .44, .2, -1], [-.19, .44, -.34, -1], [.19, .44, -.34, 1]], .04, A => { A(G.round, TR(0, -.16, 0, 0, .17, .42, .17), c); A(G.round, TR(0, -.36, .05, 0, .2, .13, .26), CREAM); }); g.add(...legs.map(p => p.m));
  const tail = new T.Group(), t = new Soft(.04); t.add(G.round, TR(0, .14, -.05, 0, .12, .34, .12, -.4), d); tail.add(t.mesh()); tail.position.set(0, .64, -.42); g.add(tail); g.scale.setScalar(SIZE); return { g, tail, paws: legs };
}
// asleep in the road, then off on its feet, then sitting to watch
export function makeCat(c, d) {
  const g = new T.Group(), up = new T.Group(), made = f => { const b = new Soft(.025); f((q, x, y, z, k, sx, sy = sx, sz = sx, rx = 0, rz = 0, bare) => b.add(q, TR(x, y, z, 0, sx, sy, sz, rx, rz), k, bare)); const o = new T.Group(); o.add(b.mesh()); return o; };
  const face = (A, y, z) => { A(G.ball, 0, y, z, c, .46, .4, .4); A(G.ball, 0, y - .07, z + .17, CREAM, .2, .13, .12); for (const x of [-1, 1]) { A(G.cone, x * .15, y + .22, z - .02, d, .17, .22, .12); A(G.ball, x * .1, y + .04, z + .19, INK, .06, .07, .04, 0, 0, 1); } for (const x of [-.08, 0, .08]) A(G.box, x, y + .17, z + .07, d, .035, .1, .12, -.5); };
  const sleep = made(A => { A(G.ball, 0, .17, 0, c, .78, .38, .64); A(G.ball, .24, .25, .2, c, .38, .33, .35); for (const x of [.13, .36]) A(G.cone, x, .44, .19, d, .14, .17, .1); for (let i = 0; i < 7; i++) A(G.ball, -.34 + i * .085, .09, .28 + Math.sin(i * .5) * .07, i % 2 ? c : d, .16, .15, .16); for (const x of [-.18, 0]) A(G.round, x, .34, -.04, d, .06, .06, .4); });
  const sit = made(A => { A(G.ball, 0, .26, -.06, c, .44, .5, .46); A(G.ball, 0, .26, .13, CREAM, .24, .32, .18); face(A, .6, .1); for (const x of [-.09, .09]) A(G.round, x, .08, .16, c, .12, .18, .16); A(G.round, .22, .08, -.05, d, .4, .13, .13); });
  const walk = made(A => { A(G.ball, 0, .36, -.08, c, .36, .34, .66); A(G.ball, 0, .3, .16, CREAM, .22, .24, .18); face(A, .56, .34); A(G.round, 0, .6, -.44, d, .11, .42, .11, -.3); }), legs = paws([[-.11, .3, .16, 1], [.11, .3, .16, -1], [-.11, .3, -.28, -1], [.11, .3, -.28, 1]], .025, A => { A(G.round, TR(0, -.13, 0, 0, .11, .28, .11), c); A(G.round, TR(0, -.25, .03, 0, .13, .1, .17), CREAM); }); walk.add(...legs.map(p => p.m));
  sit.visible = false; up.add(walk, sit); up.visible = false; g.add(sleep, up); g.scale.setScalar(.8);
  return { g, sleep, up, go(a, moving) { walk.visible = moving; sit.visible = !moving; if (moving) trot(legs, a, 1); } };
}
// legs: how long they are, for one that comes ashore. It is measured from the water, which a swimming duck sits in
export function duck(k, legs = 0) {
  const b = new Soft(.025), [c, d, head] = [['#a98a68', '#7d6248', '#2f7a55'], ['#efe8da', '#d9cfba', '#efe8da'], ['#b39a78', '#84694c', '#a07f5a']][k], A = (q, x, y, z, k, sx, sy = sx, sz = sx, rx = 0, bare) => b.add(q, TR(x, y, z, 0, sx, sy, sz, rx), k, bare), BEAK = '#f0a020';
  A(G.ball, 0, .1, -.03, c, .34, .29, .52); for (const x of [-1, 1]) { A(G.ball, x * .15, .13, -.07, d, .1, .23, .4); A(G.ball, x * .065, .42, .27, INK, .036, .036, .036, 0, 1); } A(G.ball, 0, .18, -.3, d, .16, .12, .23, .5);
  A(G.pole, 0, .26, .16, CREAM, .17, .07, .17); A(G.ball, 0, .385, .17, head, .25); A(G.round, 0, .36, .33, BEAK, .14, .06, .17, 0, 1); const g = new T.Group(); g.add(b.mesh()); g.userData.feet = [];
  if (legs) for (const x of [-.07, .07]) { const f = new Soft(); f.add(G.box, TR(0, -legs / 2, 0, 0, .035, legs + .06, .035), BEAK, 1); f.add(G.round, TR(0, -legs + .015, .05, 0, .11, .035, .15), BEAK, 1); const m = f.mesh(); m.position.set(x, 0, .01); g.add(m); g.userData.feet.push(m); }
  return g;
}
// one sheep, added to b, which holds the whole field of them
export function sheep(b, x, y, z, a, graze, size) {
  const m = TR(x, y, z, a, size * .75), A = (q, x, y, z, k, sx, sy = sx, sz = sx, rx = 0, rz = 0, bare) => b.add(q, m.clone().multiply(TR(x, y, z, 0, sx, sy, sz, rx, rz)), k, bare), DARK = '#4a3d36';
  for (let i = 0; i < 18; i++) { const h = 1 - 2 * (i + .5) / 18, t = i * 2.4, q = Math.sqrt(1 - h * h); A(G.ball, Math.cos(t) * q * .28, .78 + h * .25, Math.sin(t) * q * .43, i % 3 ? '#f7efdf' : '#e9dfca', .42); }
  for (const x of [-.18, .18]) for (const z of [-.28, .28]) A(G.pole, x, .22, z, DARK, .12, .46, .12, 0, 0, 1);
  const [Y, Z, tip] = graze ? [.36, .72, .8] : [.94, .66, 0]; A(G.ball, 0, Y, Z, DARK, .34, .4, .36, tip, 0, 1); for (const x of [-1, 1]) { A(G.ball, x * .25, Y + .1, Z - .1, DARK, .24, .1, .14, 0, x * .18, 1); A(G.ball, x * .08, Y + .06, Z + .16, '#fff6ee', .06, .06, .06, 0, 0, 1); } for (let i = 0; i < 3; i++) A(G.ball, (i - 1) * .1, Y + .22, Z - .1, '#f7efdf', .22);
}
