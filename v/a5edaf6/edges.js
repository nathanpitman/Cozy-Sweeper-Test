import { inWater } from './water.js';
// The edges of roads and paths as something to drive over, not a wall, and two sweepers meeting. Nathan approved it for all five streets on 1 January 2027, after trying it out.
// - A road's kerb holds as it always has. (A hard push that hopped it was tried, and Nathan didn't like it: 1 January 2027.)
// - A path, and the back of a pavement, has no kerb: pushing at the edge eases a little way on to the grass, enough for two sweepers to pass.
// Nothing solid can be driven into: how far the grass goes is measured against everything the street is built of (town.hard), water and the ends of the patch.
// Two sweepers are solid to each other, as long smooth shapes, so they slide past instead of catching; they never drive through one another.
export const LONG = .85, WIDE = 1.46;   // from the middle of a sweeper to where its rounded ends start; and how far apart two must be, side by side
// how far apart two sweepers are (middle line to middle line), and which way leads from b to a
export function between(a, b) {
  const ends = o => [[o.x - Math.sin(o.a) * LONG, o.z - Math.cos(o.a) * LONG], [o.x + Math.sin(o.a) * LONG, o.z + Math.cos(o.a) * LONG]], A = ends(a), B = ends(b); let best = { d: 1e9 };
  const near = (p, [u, v], k) => { const ux = v[0] - u[0], uz = v[1] - u[1], t = clamp(((p[0] - u[0]) * ux + (p[1] - u[1]) * uz) / (ux * ux + uz * uz)), x = (p[0] - u[0] - ux * t) * k, z = (p[1] - u[1] - uz * t) * k, d = Math.hypot(x, z); if (d < best.d) best = { d, x: x / (d || 1), z: z / (d || 1) }; };
  for (const p of A) near(p, B, 1); for (const p of B) near(p, A, -1);
  const turn = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); if (turn(A[0], A[1], B[0]) !== turn(A[0], A[1], B[1]) && turn(B[0], B[1], A[0]) !== turn(B[0], B[1], A[1])) { const s = (a.x - b.x) * Math.cos(b.a) - (a.z - b.z) * Math.sin(b.a) < 0 ? -1 : 1; best = { d: 0, x: Math.cos(b.a) * s, z: -Math.sin(b.a) * s }; }
  return best;
}
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const RAMP = .4;   // how steeply the edge of where it may go closes in on something solid
export const IN = .62, FEEL = { soft: .35, ease: .12, path: .5, pavement: .5 };   // IN: how far inside an edge the middle of the sweeper is held. soft: how hard it must be pushed at an edge with no kerb (the stick, times the sine of the angle); ease: for how long. The rest: how far past each edge the middle may go
export function edges({ P, M, hard, shrubs, bumped, scraped }) {
  const touching = new Map(), knock = { x: 0, z: 0 }; let clock = 0, rubbed = -9;
  let stuck = 0, led = null, trying = 0, at0 = null, last = null, give = 0, over = false, reach = -IN, pinch = 0;   // pinch: 0 to 1, how far it is breathing in to squeeze past another sweeper where walls or hedges leave no room for two
  const ways = [...M.roads, ...M.paths, ...M.tracks];
  const wet = (x, z) => inWater(x, z, .7) && !(M.near(x, z, M.drivable).d < -.3);   // over a bridge is fine
  const rows = new Map(); for (const s of shrubs) { const k = Math.floor(s[0] / 2); rows.has(k) ? rows.get(k).push(s) : rows.set(k, [s]); }   // the bushes, in strips 2 m wide
  const bush = (x, z) => { const k = Math.floor(x / 2); for (let i = k - 1; i <= k + 1; i++) for (const s of rows.get(i) || []) { const a = s[0] - x; if (Math.abs(a) < 2 && Math.hypot(a, s[1] - z) < .5 + s[3] * .7) return true; } return false; };
  const free = (x, z) => !hard.touches(x, z, .6, .68 - .26 * pinch, .5) && M.held(x, z) > .7 && !(M.near(x, z, w => w.kind === 'outer').d < .4) && !wet(x, z) && !bush(x, z);
  // past where the way itself lets it go (P.lim, wider at corners), a step may end only where it is free, or, if it began pressed against something, no deeper into it. from: where it began
  const into = (x, z) => [.6, .5, .4, .3, .2].filter(r => hard.touches(x, z, .6, r, .5)).length;
  const allowed = from => { const d = M.near(from.x, from.z, M.drivable).d, tight = !free(from.x, from.z), k = tight ? into(from.x, from.z) : 0; return (x, z) => { const e = M.near(x, z, M.drivable).d; return e < Math.max(-.58, P.lim + .04) || free(x, z) || tight && e < d + .002 && into(x, z) <= k; }; };
  const self = {
    on: true, led: 0, lead: null, grass: 0, lift: 0, get over() { return over; }, get pinch() { return pinch; }, free, allowed,
    reset() { give = stuck = pinch = 0; led = self.lead = null; over = false; reach = -IN; self.grass = self.lift = 0; },
    // how far past the edge the middle of the sweeper may be just now. lim is what the game allows without this
    outer(m, lim, go, raw, dt) {
      if (!self.on || !m.w) return lim; const l = Math.hypot(P.x - m.px, P.z - m.pz); if (l < .01) { reach = -IN; return lim; }
      const nx = (P.x - m.px) / l, nz = (P.z - m.pz) / l, out = raw * (Math.sin(go) * nx + Math.cos(go) * nz), road = m.w.kind === 'road', kerbed = road && Math.abs(M.kerb(P.x, P.z).d - m.d) < .25;
      if (m.d < -IN - .08) { over = false; give = 0; } else if (kerbed) over = false; else { give = out > FEEL.soft ? give + dt : 0; if (give > FEEL.ease) over = true; }
      if (!over) { reach = Math.max(-IN, Math.min(reach, m.d) - 2.5 * dt); return Math.max(lim, reach); }
      const most = road ? FEEL.pavement : FEEL.path, ahead = Math.min(.9, P.v * .3), at = q => { const x = P.x + nx * (q - m.d), z = P.z + nz * (q - m.d); return free(x, z) && free(x + Math.sin(P.a) * ahead, z + Math.cos(P.a) * ahead); };
      let q = -IN; while (q < most - .01 && at(q + .13)) q += .13;
      // smooth: something solid further along narrows the way in gently from both sides, never as a square step
      const t = Math.sin(go) * m.dx + Math.cos(go) * m.dz < 0 ? -1 : 1; for (const u of [.6, 1.2, 1.8]) { let k = -IN; const X = P.x + m.dx * t * u - nx * m.d, Z = P.z + m.dz * t * u - nz * m.d; if (RAMP * u + k >= q) break; while (k + RAMP * u < q && free(X + nx * (k + .13), Z + nz * (k + .13))) k += .13; q = Math.min(q, k + RAMP * u); }
      reach = Math.max(Math.min(q, most), Math.min(reach, m.d) - (free(P.x, P.z) ? 4 : 12) * dt); return Math.max(lim, reach);
    },
    // other sweepers: whatever this step was, take as much of it as doesn't run into one or push into anything solid, sliding along instead. Turning counts too, as the sweeper is longer than it is wide. was: where it stood before the step
    meet(all, was, miss, dt) {
      clock += dt; if (Math.hypot(knock.x, knock.z) > .05) { const x = P.x + knock.x * dt, z = P.z + knock.z * dt; if (!all.some(Q => between({ x, z, a: P.a }, Q).d < WIDE) && (M.near(x, z, M.drivable).d < -IN || free(x, z))) { P.x = x; P.z = z; } knock.x *= Math.exp(-dt * 7); knock.z *= Math.exp(-dt * 7); }
      // a knock: how hard is how fast the two were closing, along the line between them, when they first touched. Rubbing along each other afterwards is a scrape
      for (const Q of all) { const g = between(P, Q); if (g.d > WIDE + .25) { touching.delete(Q.slot); continue; } if (g.d > WIDE + .04) continue; const vx = (P.x - was.x) / dt - (Q.vx || 0), vz = (P.z - was.z) / dt - (Q.vz || 0), into = -(vx * g.x + vz * g.z), along = Math.abs(vx * g.z - vz * g.x);
        if (!touching.has(Q.slot)) { touching.set(Q.slot, clock); if (into > .25) { const k = clamp(into / 6); knock.x += g.x * k * 2.6; knock.z += g.z * k * 2.6; P.v *= 1 - .6 * k; bumped?.(k, g, Q); } }
        else if (along > .8 && clock - rubbed > .55 && clock - touching.get(Q.slot) > .3) { rubbed = clock; scraped?.(clamp(along / 6), g, Q); } }
      const wide = WIDE - .08 * pinch; let by_ = false;
      for (const Q of all) {
        const d0 = between(was, Q).d; if (Math.hypot(P.x - Q.x, P.z - Q.z) > 4) continue; const by = between(P, Q); if (by.d < WIDE + .25) over = by_ = true;
        // alongside, it lines up with the other one rather than wedging across the path, unless it is being turned away
        if (by.d < WIDE + .15 && miss < 1.3 && Math.abs(by.x * Math.sin(Q.a) + by.z * Math.cos(Q.a)) < .85) { const d = wrap(Q.a - was.a), e = Math.abs(d) > Math.PI / 2 ? wrap(d + Math.PI) : d; P.a = wrap(was.a + clamp(e * 8, -4, 4) * dt); }
        const least = Math.min(wide, d0) - .002, ok = allowed(was), fine = (x, z, a) => between({ x, z, a }, Q).d >= least && ok(x, z);
        if (d0 >= wide && fine(P.x, P.z, P.a)) continue;
        const X = P.x, Z = P.z, mx = X - was.x, mz = Z - was.z, w = M.near(X, Z, M.drivable), tries = []; let front = 0;
        for (const a of [P.a, was.a]) { const g = between({ x: X, z: Z, a }, Q), by = Math.min(wide - g.d, 5 * dt), into = Math.min(0, mx * g.x + mz * g.z), k = mx * w.dx + mz * w.dz; front = Math.max(front, -(g.x * Math.sin(a) + g.z * Math.cos(a)));
          if (by > 0) tries.push([X + g.x * by, Z + g.z * by, a]); tries.push([X, Z, a], [X - g.x * into, Z - g.z * into, a], [was.x + w.dx * k, was.z + w.dz * k, a], [was.x, was.z, a]); }
        const to = tries.find(t => fine(...t)) || (d0 < wide ? tries[0] : [was.x, was.z, was.a]); [P.x, P.z, P.a] = to; if (front > .6) P.v *= 1 - Math.min(1, dt * 8 * front);
      }
      // no room for two and no way on: it breathes in, up to a hand's width into the hedge or wall and right up against the other one, until they are past
      pinch = !by_ ? Math.max(0, pinch - dt * 2) : Math.hypot(P.x - was.x, P.z - was.z) < .8 * dt ? Math.min(1, pinch + dt * .8) : pinch;
    },
    // never caught: if an edge or something solid has all but stopped the sweeper while the stick still points along the way, it is led round, back towards the middle and onwards, as if the corner were rounded off
    // lead: the way round it has found, which drive() steers by for as long as it is held up
    guide(m, was, go, raw, solids, all, dt, deep) {
      if (last && Math.hypot(was.x - last.x, was.z - last.z) > 1) stuck = 0; last = { x: P.x, z: P.z };   // put down somewhere else: not held up there yet
      self.lead = null;
      // a thumb that swings about is aiming at something close by, such as a last leaf, and isn't asking to be led along the way
      const swing = Math.abs(wrap(go - (self.was ?? go))) / dt; self.was = go; self.calm = swing > 1 ? 0 : (self.calm ?? 1) + dt; if (self.calm < .15) { stuck = 0; return; }
      if (!self.on || !m.w || raw < .5 || m.w.kind === 'outer') { stuck = 0; return; }
      const moved = Math.hypot(P.x - was.x, P.z - was.z) / dt, gone = (P.x - was.x) * Math.sin(go) + (P.z - was.z) * Math.cos(go); stuck = Math.max(0, moved < Math.max(.5, P.v * .45) || gone / dt < .3 ? stuck + dt : stuck - dt * .7); if (!stuck) { led = null; trying = 0; } if (stuck < .12) return; if (!trying || trying < 2 && Math.hypot(P.x - at0.x, P.z - at0.z) > .8) { trying = 0; at0 = { x: P.x, z: P.z }; } trying += dt; if (trying > 2) { if (trying > 2.8) trying = 0; led = null; return; }   // no way round found in 2 s: it may be pulling the wrong way, so the thumb alone steers for a moment
      if (stuck > 1.2 && over && !all.some(Q => Math.hypot(Q.x - P.x, Q.z - P.z) < 4)) { over = false; give = -.6; }   // caught out on the grass: back to the way, and no grass for a moment
      const near = ways.map(w => { const s = w.nearS(P.x, P.z), e = w.at(s), along = Math.sin(go) * e.dx + Math.cos(go) * e.dz, dir = along < 0 ? -1 : 1; return { w, s, d: Math.hypot(e.x - P.x, e.z - P.z) - w.hw, dir, along: Math.abs(along) + (led && led.w === w && led.dir === dir ? 1 : 0) }; }).filter(o => o.d < 3.5 && o.along > .5 && (o.dir > 0 ? o.w.len - o.s : o.s) > 2.5).sort((a, b) => b.along - a.along);
      const gap = (x, z, dx = Math.sin(P.a), dz = Math.cos(P.a)) => Math.min(9, ...solids.filter(o => Math.abs(o.x - x) < 6).map(o => Math.min(Math.hypot(o.x - x - dx * .75, o.z - z - dz * .75), Math.hypot(o.x - x + dx * .75, o.z - z + dz * .75)) - o.r - .74)), clear = (x, z) => M.near(x, z, M.drivable).d < -.45 && M.held(x, z) > .7, slack = clamp((stuck - .5) * .6, 0, .6);   // the longer it is held up, the closer past something solid it will try
      const here = M.near(P.x, P.z, M.drivable).d; let best = null; for (const n of near) { for (const u of stuck > .6 ? [4, 2.6, 1.5, .5, -.8] : [1.5, 2.6, 4]) for (const o of [0, .5, -.5, 1, -1, 1.5, -1.5]) { if (Math.abs(o) > n.w.hw - .5) continue; const p = n.w.at(n.s + n.dir * u, o), l = Math.hypot(p.x - P.x, p.z - P.z); if (l < .4 || gap(p.x, p.z, n.w.at(n.s + n.dir * u).dx, n.w.at(n.s + n.dir * u).dz) < 0 || !clear(p.x, p.z)) continue; const dx = (p.x - P.x) / l, dz = (p.z - P.z) / l, off = M.near(P.x + dx * .7, P.z + dz * .7, M.drivable).d, mid = gap(P.x + dx * .7, P.z + dz * .7, dx, dz); if (mid < Math.min(0, gap(P.x, P.z)) - slack || off > Math.max(-.3, here + .25)) continue; const score = dx * Math.sin(go) + dz * Math.cos(go) + Math.min(.3, mid) - Math.abs(o) * .1; if (!best || score > best.score) best = { score, dx, dz, n }; } if (best) break; }
      if (best) led = best.n;
      if (!best) return; const e = best.n.w.at(best.n.s); if ((best.dx * e.dx + best.dz * e.dz) * best.n.dir > -.35) self.lead = Math.atan2(best.dx, best.dz);   // it may be eased back a little, but never turned round
       const v = Math.min(2.2, .8 + stuck * 3) * raw * dt, from = [P.x, P.z, P.a], apart = all.map(Q => between(P, Q).d); P.x += best.dx * v; P.z += best.dz * v; if (!P.led) P.a = wrap(P.a + clamp(wrap(Math.atan2(best.dx, best.dz) - P.a) * 6, -3.5, 3.5) * dt); if (all.some((Q, i) => between(P, Q).d < Math.min(WIDE - .08 * pinch, apart[i]) - .001) || !allowed({ x: from[0], z: from[1] })(P.x, P.z) || deep(P.x, P.z, P.a) > deep(...from) + .001) { [P.x, P.z, P.a] = from; return; }   // never into another sweeper, or off the edge into something
      // P.led: `settle` in solid.js is turning it to face the way, so only the turning is left to that, or each undoes the other
      self.led++;
    },
    // how far on to the grass it is, which the speed, the brushes and the jogging about go by
    settle(dt) { const t = M.near(P.x, P.z, M.drivable).d, g = self.on ? clamp((t + .35) / .6) : 0; self.grass += (g - self.grass) * Math.min(1, dt * 8); self.lift = self.grass * P.v * .006 * Math.sin(P.x * 5 + P.z * 7);
    },
  };
  return self;
}
// the wobble after a knock: a loose spring under the body, rolling and nodding away from where it was hit. o: a sweeper; x, z: which way it was pushed
export const jolt = (o, x, z, k) => { const w = o.wob ||= { r: 0, n: 0, vr: 0, vn: 0 }, side = x * Math.cos(o.a) - z * Math.sin(o.a), on = x * Math.sin(o.a) + z * Math.cos(o.a); w.vr -= side * k * 3.4; w.vn += on * k * 2.6; };
export const wobble = (o, dt) => { const w = o.wob; if (!w) return; for (let t = Math.min(dt, .1); t > 0; t -= .01) { const h = Math.min(t, .01); w.vr += (-w.r * 260 - w.vr * 5) * h; w.vn += (-w.n * 260 - w.vn * 5) * h; w.r += w.vr * h; w.n += w.vn * h; } };
