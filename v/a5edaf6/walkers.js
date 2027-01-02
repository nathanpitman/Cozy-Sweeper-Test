// Where walkers and their dogs may tread. Nobody goes through a wall, a fence, a hedge or a car, and nobody stands in front of a sweeper (Nathan's rule): they step to whichever side has room,
// and where there is none, between two walls say, they walk on ahead until there is.
// Everything solid is already known from planting the bushes (see bushes.js); the cars that come and go are asked about as they are
const BODY = .24, PAW = .17, CLEAR = 1.25, STEP = .12, STRIDE = [.3, .6];   // BODY, PAW: half the width of a person and a dog. CLEAR: from the middle of a sweeper to the middle of a person, with its brushes out
import * as M from './map.js'; import * as Water from './water.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function walkers({ hard, solids, mover }) {
  // the van and the parked cars out of everything solid, sorted out again when a car has left or come back. This is asked many times a step for every walker
  let some = [], n = -1, last, x0, x1, z0, z1; const parked = (x, z, r) => {
    if (n !== solids.length || last !== solids[n - 1]) { n = solids.length; last = solids[n - 1]; some = solids.filter(o => o.tag === 'van' || o.tag[0] === 'f').map(o => [o.x, o.z, o.r]); const box = (i, k) => k * Math.max(...some.map(o => o[i] * k + o[2])); x0 = box(0, -1); x1 = box(0, 1); z0 = box(1, -1); z1 = box(1, 1); }
    if (!(x > x0 - r && x < x1 + r && z > z0 - r && z < z1 + r)) return false; for (const o of some) if (Math.hypot(o[0] - x, o[1] - z) < o[2] + r) return true; return false; };
  const car = (x, z, r) => parked(x, z, r) || mover.on && [-1.05, 0, 1.05].some(k => Math.hypot(mover.m.position.x + Math.sin(mover.m.rotation.y) * k - x, mover.m.position.z + Math.cos(mover.m.rotation.y) * k - z) < .82 + r);
  const wet = (x, z) => Water.inWater(x, z, .1) && M.near(x, z).d > 0;   // over a bridge is fine
  const free = (x, z, r = BODY) => !hard.touches(x, z, .5, r, .45) && !car(x, z, r) && !wet(x, z);
  // how near somebody at x, z is to where this sweeper (or car) is going: the ground it stands on and the way it is heading
  const gap = (f, x, z) => { const s = Math.sin(f.a), c = Math.cos(f.a), a = (x - f.x) * s + (z - f.z) * c, b = (x - f.x) * c - (z - f.z) * s; return Math.hypot(a - clamp(a, -.9, f.far), b); };
  const warned = (q, foes) => foes.filter(f => Math.hypot(f.x - q.x, f.z - q.z) < f.near);
  return {
    free, gap,
    // one moment of a walk. line: how far to the side of the way they like to be. stop: standing to look at someone. Sets q.s, q.d and q.cur
    step(q, dt, line, stop, foes) {
      const w = q.w, ok = (s, o) => { const p = w.at(s, o); return free(p.x, p.z); }, jump = Math.abs(q.s - (q.was ?? 1e9)) > 2, side = Math.sign(line) || 1, road = w.kind === 'road' && !w.lane, near = warned(q, foes);
      const on = near.map(f => { const a = w.nearS(f.x, f.z) - q.s, c = w.at(q.s + a), o = (f.x - c.x) * c.dz - (f.z - c.z) * c.dx; const same = Math.abs(o) < w.hw + 1.2 && Math.abs(Math.sin(f.a) * c.dx + Math.cos(f.a) * c.dz) > .6, track = []; if (same) for (let k = -3; k <= 3; k += .5) { const t = w.at(q.s + k, o); track.push([t.x, t.z]); } return { f, a, o: same ? o : null, track }; });   // a, o: where a sweeper following the same way is, along it and across it. track: the ground it will cover near them, since it is taken to go on round the bends
      const cross = o => on.some(e => e.o !== null && (o - e.o) * (q.cur - e.o) < 0 && Math.abs(e.a) < 2 + e.f.v * 1.2) ? 12 : 0;   // no darting across in front of one that is close
      const room = (s, o) => { const p = w.at(s, o); let g = 9; for (const { f, track } of on) g = Math.min(g, track.length ? Math.min(...track.map(t => Math.hypot(t[0] - p.x, t[1] - p.z))) : gap(f, p.x, p.z)); return g; };
      const lo = road ? (side > 0 ? line - 1.2 : line - 2.2) : -w.hw - 1.5, hi = road ? (side > 0 ? line + 2.2 : line + 1.2) : w.hw + 1.5;
      if (!ok(q.s, q.cur)) { let to = null; for (let d = 0; d < 4 && to === null; d += STEP) for (const o of [line + d, line - d]) if (ok(q.s, o)) { to = o; break; } if (to !== null) { if (jump) q.cur = to; else { const k = to - q.cur; q.cur += Math.sign(k) * Math.min(Math.abs(k), 2.6 * dt); } } }   // set down somewhere silly, or a car has pulled up: out of it
      let to = line, go = q.d, pace = stop ? 0 : q.sp, held = false;
      const ahead = o => STRIDE.every(k => { const s = q.s + go * k; return s < 1 || s > w.len - 1 || ok(s, o); });
      const threat = near.length && room(q.s, q.cur) < CLEAR, plain = !threat && Math.abs(q.cur - line) < .02 && ok(q.s, line) && ahead(line);
      if (!plain) {
        // everywhere they could step to without going through something, and the best of it
        const spots = []; for (const k of [1, -1]) for (let o = q.cur + (k < 0 ? -STEP : 0); o >= lo - STEP && o <= hi + STEP || Math.abs(o - q.cur) < STEP * 1.5; o += k * STEP) { if (!ok(q.s, o)) break; spots.push(o); }
        if (ok(q.s, line) && spots.some(o => Math.abs(o - line) <= STEP)) spots.push(line);
        let best = 1e9; held = true; for (const o of spots) { const r = near.length ? room(q.s, o) : 9, a = pace > 0 && !near.length ? ahead(o) : true, cost = Math.max(0, CLEAR - r) * 30 + Math.abs(o - line) + (near.length ? Math.abs(o - q.cur) * 1.5 : 0) + (a ? 0 : 50) + cross(o); if (cost < best) { best = cost; to = o; held = !a; } }
        if (near.length && spots.length) { const r = room(q.s, to); if (r < CLEAR - .05) { const e = on.reduce((a, b) => Math.hypot(b.f.x - q.x, b.f.z - q.z) < Math.hypot(a.f.x - q.x, a.f.z - q.z) ? b : a); go = e.a > 0 ? -1 : 1; pace = Math.max(q.sp, Math.min(4.2, (e.f.v || 0) + .5)); q.d = go; } }
        if (!spots.length) to = q.cur;
      }
      const rush = near.length ? 2.8 : 1.2, k = (to - q.cur) * Math.min(1, dt * (near.length ? 6 : 2.2)), next = q.cur + clamp(k, -rush * dt, rush * dt); if (ok(q.s, next) || !ok(q.s, q.cur)) q.cur = next;
      if (pace) { const s = clamp(q.s + go * pace * dt, 0, w.len); if (ok(s, q.cur) || !ok(q.s, q.cur)) { q.s = s; q.stuck = 0; } else q.stuck = (q.stuck || 0) + dt; if (held && !near.length || q.stuck > 1.5) { q.stuck = (q.stuck || 0) + dt; if (q.stuck > .5) { q.d = -q.d; q.stuck = 0; } } }   // no way on, a closed gate perhaps: back they go
      if (q.s < 2) q.d = 1; if (q.s > w.len - 2) q.d = -1; q.was = q.s;
    },
    // where the dog goes: beside its person and a little ahead if it can, or wherever round them there is room, and never on the far side of a fence from them
    dog(q, dt, foes) {
      const k = q.post || q.w.kind === 'road' && q.cur * q.d < 0 ? .34 : -.34, like = Math.atan2(k, .72), near = warned(q, foes), open = (x, z) => free(x, z, PAW) && free((x + q.x) / 2, (z + q.z) / 2, PAW), has = q.dx || q.dz;
      let to = null, best = 1e9; for (const r of [.78, .55]) for (let i = 0; i < 12; i++) { const t = i * Math.PI / 6, a = q.a + like + t, x = q.x + Math.sin(a) * r, z = q.z + Math.cos(a) * r; let cost = Math.min(t, Math.PI * 2 - t) * .5 + (r < .7 ? .5 : 0) + (has ? Math.hypot(x - q.dx, z - q.dz) * .4 : 0); for (const f of near) cost += Math.max(0, CLEAR - gap(f, x, z)) * 20; if (cost < best && open(x, z)) { best = cost; to = [x, z]; } if (!near.length && !i && r > .7 && to) break; }
      to ||= [q.x - Math.sin(q.a) * .3, q.z - Math.cos(q.a) * .3]; if (!has || Math.hypot(q.dx - q.x, q.dz - q.z) > 2.5) { [q.dx, q.dz] = to; return; }
      const e = 1 - Math.exp(-dt * (near.length ? 7 : 5)), x = q.dx + (to[0] - q.dx) * e, z = q.dz + (to[1] - q.dz) * e;
      for (const [a, b] of [[x, z], [x, q.dz], [q.dx, z]]) if (free(a, b, PAW)) { q.dx = a; q.dz = b; return; }
      const d = Math.hypot(q.x - q.dx, q.z - q.dz); if (d > 1.1 || !free(q.dx, q.dz, PAW)) { q.dx = to[0]; q.dz = to[1]; }   // round a corner from them, or something has come to stand on it
    }
  };
}
