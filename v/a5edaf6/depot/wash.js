// The drive-through car wash in the depot's yard (Nathan's idea, 2 January 2027): pull up at either end and it takes over. The first arch sprays foam, three spinning rollers go round the sweeper as it
// rolls through, and the second arch rinses it. How it looks, where it stands and how long it takes are Claude's. What gets clean is in ../grime.js
import * as T from '../lib/three.js';
import { place } from '../places.js';
import { rise } from '../ground.js';
import { Batch, G, TR, mats } from '../gfx.js';
import { grime } from '../grime.js';
const BLUE = '#2f7fa3', WHITE = '#f6f1e4', DARK = '#33383a', STEEL = '#9aa5a8', RED = '#c4281f';
const [X0, Z0, TURN] = place.wash || [0, 0, 0], sa = Math.sin(TURN), ca = Math.cos(TURN);   // v runs through it, u across it
const HALF = 4, SIDE = 2.25, ARCH = 2.7, IN = -7.2, OUT = 7.6, R = .5;   // how long it is each way, how far out its walls are, where the arches stand, where a sweeper is taken over and let go, and a roller's radius
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), mix = (a, b, t) => a + (b - a) * t;
const world = (u, v) => [X0 + ca * u + sa * v, Z0 - sa * u + ca * v], local = (x, z) => [(x - X0) * ca - (z - Z0) * sa, (x - X0) * sa + (z - Z0) * ca];

// the guide arrow goes round it, never through
export const within = (x, z) => { if (!place.wash) return false; const [u, v] = local(x, z); return Math.abs(u) < 4.6 && Math.abs(v) < HALF + 3; };

// what stands there. block and info: as in yard.js. words: paints a sign
export function buildWash(scene, { block, info, words }) {
  const b = new Batch(), at = TR(X0, 0, Z0, TURN), B = (g, m, c) => b.add(g, at.clone().multiply(m), c), box = (u, y, v, w, h, d, c) => B(G.box, TR(u, y, v, 0, w, h, d), c);
  box(0, .05, 0, 4.9, .06, HALF * 2 + 1, '#566064'); box(0, .083, 0, .5, .01, HALF * 2, '#23282a'); for (let v = -HALF + .2; v < HALF; v += .3) box(0, .09, v, .5, .012, .06, '#7b8588');   // a wet slab, with a drain down the middle
  for (const s of [-1, 1]) { box(s * 1.75, .13, 0, .1, .1, HALF * 2, '#f0b41c'); for (let v = -HALF + .25; v < HALF; v += 1) box(s * 1.75, .131, v, .104, .104, .5, DARK); }   // low rails for the wheels to follow
  // arrows on the ground at both ends, pointing in
  for (const e of [-1, 1]) for (const k of [0, 1.05]) for (const s of [-1, 1]) B(G.box, TR(s * .42, .068, e * (HALF + 1.15 + k), s * e * .75, 1.15, .01, .2), '#efe9da');
  // walls: a low one each side, clear above it on the near side and a painted back to it on the far side
  for (const s of [-1, 1]) { box(s * SIDE, .45, 0, .16, .9, HALF * 2, WHITE); box(s * SIDE, .62, 0, .18, .16, HALF * 2, BLUE); for (const v of [-HALF, 0, HALF]) box(s * SIDE, 1.55, v, .16, 3.1, .16, WHITE); box(s * SIDE, 3.12, 0, .18, .14, HALF * 2 + .16, BLUE); }
  box(SIDE, 1.95, 0, .08, 2.2, HALF * 2, '#58a9c4'); for (const [v, y, r] of [[-3.5, 1.3, .3], [-3.1, 1.9, .2], [-2, 1.5, .24], [-1.3, 2.3, .32], [-.6, 1.3, .18], [.6, 2.1, .22], [1.3, 1.4, .34], [1.9, 2.4, .18], [3, 1.7, .28], [3.5, 2.4, .2]]) { B(G.cyl, TR(SIDE - .05, y, v, 0, r * 2, .03, r * 2, 0, Math.PI / 2), '#d8eff5'); B(G.cyl, TR(SIDE - .07, y, v, 0, r * 1.6, .03, r * 1.6, 0, Math.PI / 2), '#8ccbdd'); }
  // the spray arches, and the frame the rollers hang from
  for (const e of [-1, 1]) { for (const s of [-1, 1]) { box(s * 2.02, 1.5, e * ARCH, .18, 3, .22, BLUE); for (const y of [.5, 1.1, 1.7, 2.3]) box(s * 1.9, y, e * ARCH, .1, .09, .12, STEEL); } box(0, 2.98, e * ARCH, 4.2, .2, .24, BLUE); for (const u of [-1.2, -.4, .4, 1.2]) box(u, 2.85, e * ARCH, .1, .1, .12, STEEL); }
  for (const e of [-1, 1]) { box(0, 3.14, e * HALF, 4.5, .24, .2, WHITE); for (let u = -2; u < 2; u += .8) box(u + .2, 3.14, e * HALF, .4, .25, .21, RED); } box(0, 3.1, 0, 4.4, .12, .14, STEEL);
  const m = b.mesh(mats.toy); scene.add(m);
  const clear = new T.Mesh(G.box, new T.MeshLambertMaterial({ color: '#bfe6f2', transparent: true, opacity: .2, depthWrite: false })); clear.applyMatrix4(at.clone().multiply(TR(-SIDE, 1.95, 0, 0, .04, 2.2, HALF * 2))); scene.add(clear);
  { const [x, z] = world(SIDE - .05, 0); words('CAR WASH', 4.4, .95, BLUE, WHITE, x, 3.72, z, TURN - Math.PI / 2, 150); }
  for (const s of [-1, 1]) { const [x, z] = world(s * SIDE, 0); block(x, z, TURN, .3, HALF * 2 + .2); for (let v = -HALF; v <= HALF; v += 1) { const [a, c] = world(s * SIDE, v); info.posts.push({ x: a, z: c, r: .15 }); } }
  info.off.push({ x: X0, z: Z0, dx: sa, dz: ca, l: 8, w: 2.5 });   // no leaves inside, or where you line up
}

// ---------------------------------------------------------------- and what moves in it. P: the player's sweeper, sw: its model
export function carwash(scene, { P, sw, audio, calm }) {
  const g = new T.Group(); g.position.set(X0, 0, Z0); g.rotation.y = TURN; scene.add(g);
  const roller = len => { const b = new Batch(); b.add(G.cyl, TR(0, 0, 0, 0, .3, len, .3), DARK); for (let i = 0, n = Math.round(len / .2); i < n; i++) for (let k = 0; k < 11; k++) { const a = (k + i * .37) / 11 * 6.283; b.add(G.box, TR(Math.cos(a) * .32, (i + .5) / n * len - len / 2, Math.sin(a) * .32, -a, .36, .17, .07), (k + i) % 4 === 0 ? WHITE : (k + i) % 4 === 2 ? '#e0574a' : '#3a8fb7'); } const o = b.mesh(mats.toy), spin = new T.Group(); spin.add(o); g.add(spin); return { spin, o }; };
  const sides = [-1, 1].map(s => ({ s, ...roller(2.3), at: 1.6 })), top = { ...roller(2.3), at: 2.9 }; top.o.rotation.z = Math.PI / 2; for (const r of sides) r.spin.position.y = 1.36;
  const lamps = [-1, 1].map(e => { const m = new T.Mesh(G.ball, new T.MeshBasicMaterial({ color: '#56d364' })); m.scale.setScalar(.26); m.position.set(-SIDE, 3.4, e * HALF); g.add(m); return m; });
  const many = (n, geo, mat) => { const m = new T.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.visible = false; return m; }, none = new T.Matrix4().makeScale(0, 0, 0), ball = new T.IcosahedronGeometry(.5, 2);
  // foam, sitting on the sweeper: on its roof, hopper, sides, nose and back
  const rnd = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(771), spots = Array.from({ length: 210 }, (_, i) => { const k = i % 7, r = () => rnd() * 2 - 1, q = k < 2 ? [r() * .6, 2.27, .3 + r() * .55] : k < 4 ? [r() * .62, 1.98, -.95 + r() * .52] : k < 6 ? [(k === 4 ? -1 : 1) * .76, .55 + rnd() * 1.5, -1.45 + rnd() * 2.5] : [r() * .6, .7 + rnd() * 1.4, rnd() < .75 ? 1.2 : -1.6]; return { q, r: .2 + rnd() * .26, t: rnd() }; });
  const foam = many(spots.length, ball, new T.MeshLambertMaterial({ color: '#ffffff', emissive: '#6f8790' })); sw.g.add(foam);
  const water = many(200, G.ball, new T.MeshBasicMaterial({ color: '#d3eef8', transparent: true, opacity: .6, depthWrite: false })), drops = Array.from({ length: 200 }, (_, i) => ({ e: i % 2 ? 1 : -1, side: i % 5 < 2 ? 0 : i % 5 < 4 && i % 4 < 2 ? -1 : 1, a: rnd(), b: rnd(), t: rnd(), v: rnd() - .5 })); g.add(water);
  const bubbles = many(34, ball, new T.MeshLambertMaterial({ color: '#ffffff', emissive: '#7fa8b8', transparent: true, opacity: .6, depthWrite: false })), floats = Array.from({ length: 34 }, () => ({ u: rnd() * 3.6 - 1.8, v: rnd() * 5 - 2.5, t: rnd(), r: .09 + rnd() * .16, w: rnd() * 6 })); g.add(bubbles);
  // a few glints once it is done
  const starG = new T.BufferGeometry(); { const p = []; for (let i = 0; i < 8; i++) { const c = k => { const a = k * Math.PI / 4, d = k % 2 ? .1 : .5; return [Math.cos(a) * d, Math.sin(a) * d, 0]; }; p.push(0, 0, 0, ...c(i), ...c(i + 1)); } starG.setAttribute('position', new T.Float32BufferAttribute(p, 3)); }
  const glints = [[.5, 2.4, .8], [-.6, 1.9, 1.1], [.3, 2.2, -.9], [-.5, 2.3, -.3], [.75, 1.3, -.6], [-.8, 1.2, .4]].map(([x, y, z], i) => { const m = new T.Mesh(starG, new T.MeshBasicMaterial({ color: '#fffbe6', side: T.DoubleSide, depthTest: false, transparent: true })); m.position.set(x, y, z); m.renderOrder = 8; m.visible = false; sw.g.add(m); return { m, at: i * .17 }; });
  const M = new T.Matrix4(); let run = null, shine = 9, now = 0, spinning = 0, done = 0, still = false, fresh = false;   // fresh: just out, and not yet clear of the door
  // how far along it the sweeper is, going its own way: 0 is the middle, under the rollers
  const along = () => { const [, v] = local(P.x, P.z); return run ? v * run.dir : 99; };
  return {
    get on() { return !!run; }, get done() { return done; }, get at() { return along(); },
    // pulled up at one of the ends, pointing in
    // Turning round just outside doesn't count as wanting another go, unless it heads right back in
    ready() { const [u, v] = local(P.x, P.z), dir = v < 0 ? 1 : -1, far = -v * dir; if (fresh && (Math.abs(u) > 1.8 || far > 9.2 || far < 6.2)) fresh = false; return !fresh && Math.abs(u) < 1.5 && far < -IN + .1 && -far > -9.2 && far > 5.6 && P.v > .25 && Math.cos(P.a - TURN) * dir > .55 ? dir : 0; },
    start(dir) { const [x, z] = world(0, IN * dir), a = TURN + (dir < 0 ? Math.PI : 0), [, v] = local(P.x, P.z), on = Math.max(IN, v * dir); run = { dir, t: 0, x: P.x, z: P.z, a: P.a, to: a, v: on, from: on, long: .9 + Math.hypot(P.x - x, P.z - z) * .15 }; audio.do('wash'); },
    // moves the sweeper on. True once it's through
    carry(dt) { const r = run, ox = P.x, oz = P.z; r.t += dt; const k = step(0, r.long, r.t); r.v += dt * (k < 1 ? .9 : Math.abs(r.v) < 3.4 ? 1.35 : 2.3); const [x, z] = world(0, r.v * r.dir); P.x = mix(r.x, x, k); P.z = mix(r.z, z, k); P.a = wrap(r.a + wrap(r.to - r.a) * k); P.vx = (P.x - ox) / dt; P.vz = (P.z - oz) / dt; P.v = Math.hypot(P.vx, P.vz); P.brush += -P.brush * Math.min(1, dt * 5); P.steer += -P.steer * Math.min(1, dt * 6); P.y = 0;
      sw.soil.wipe.value = -r.v; grime.rinse(1 - step(-2.4, 1.7, r.v)); sw.soil.held = true;   // the rollers wipe it clean from the nose back
      if (r.v < OUT) return false; grime.clean(); sw.soil.held = false; sw.soil.dirt.value = 0; sw.soil.wipe.value = 99; run = null; fresh = true; done++; shine = 0; return true; },
    tick(dt, cam) {
      now += dt; shine += dt; const v = along(), on = !!run && v > -5.5 && v < 5; spinning += ((on ? 1 : 0) - spinning) * Math.min(1, dt * 2); lamps.forEach(m => m.material.color.set(run ? '#ff5a42' : '#56d364'));
      // the rollers keep to the sweeper's shape as it goes by: l is which part of it they are beside, its nose at the top end
      const l = -v, near = l > -1.9 && l < 2.6, wide = !run || !near ? .62 : l > 1.15 ? 1.32 : .8, high = !run || !near || l > 1.5 ? 1.7 : l > -.35 ? 2.4 : 2.08, ease = Math.min(1, dt * 5);
      for (const r of sides) { r.at += ((run ? wide + R * .8 : 1.55) - r.at) * ease; r.spin.position.x = r.s * r.at; r.spin.rotation.y += dt * spinning * 9 * r.s; } top.at += ((run ? high + R * .8 : 2.55) - top.at) * ease; top.spin.position.y = top.at; top.spin.rotation.x += dt * spinning * 9;
      const busy = !!run || shine < 2.5; if (!busy && still) return; still = !busy;   // nothing more to work out until the next one
      foam.visible = !!run; if (run) spots.forEach(({ q, r, t }, i) => { const b = v + q[2], s = r * step(-ARCH + t * .5, -ARCH + .5 + t * .6, b) * (1 - step(ARCH - .7 + t * .5, ARCH + t * .5, b)) * (calm ? 1 : 1 + .12 * Math.sin(now * 6 + i)); foam.setMatrixAt(i, s > .01 ? M.copy(TR(q[0], q[1], q[2], i, s * 1.5, s, s * 1.5)) : none); }); foam.instanceMatrix.needsUpdate = true;
      water.visible = on; if (on) { drops.forEach((d, i) => { const e = d.e * run.dir, dv = v - d.e * ARCH; if (dv < -2.6 || dv > 1.9) { water.setMatrixAt(i, none); return; } const t = (d.t + now * 2.1) % 1, s = .075 * (1 - t * .4);
        if (d.side) { const y = .5 + d.a * 1.9; water.setMatrixAt(i, TR(d.side * (1.85 - t * 1.05), y + .25 * t - .7 * t * t, e * ARCH + d.v * t * 1.5, 0, s * 2.4, s, s)); } else water.setMatrixAt(i, TR((d.a - .5) * 3, 2.8 - t * .75, e * ARCH + d.v * t * 1.5, 0, s, s * 2.6, s)); }); water.instanceMatrix.needsUpdate = true; }
      bubbles.visible = on && !calm; if (bubbles.visible) { floats.forEach((f, i) => { const t = (f.t + now * .28) % 1, s = f.r * Math.sin(Math.PI * t) * step(-2.5, -1, v); bubbles.setMatrixAt(i, TR(f.u + Math.sin(now * 1.4 + f.w) * .2, 1.7 + t * 3.2, f.v * run.dir, 0, s, s, s)); }); bubbles.instanceMatrix.needsUpdate = true; }
      for (const { m, at } of glints) { const t = (shine - at) / .8, s = t > 0 && t < 1 ? Math.sin(Math.PI * t) : 0; m.visible = s > .01; if (m.visible) { m.scale.setScalar(s * 1.1); m.quaternion.copy(sw.g.quaternion).invert().multiply(cam.quaternion); } } },
  };
}
