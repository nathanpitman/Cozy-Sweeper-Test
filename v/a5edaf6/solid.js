// Whatever stands beside the ways is solid to the whole sweeper, brushes and all: everything but people, animals, plants and trees, and the depot's cones, which are there to be knocked over (Nathan, 1 January 2027).
// What is solid is already known from planting the bushes (see bushes.js). Here it is cut down to what the sweeper can reach, as square blocks: { x, z, ux, uz, w, d, to }, w and d being half its width and depth, ux, uz the way its width runs, and to the way to the road or path.
// Parked cars, the van and garage walls are circles in `solids` instead, as they were before (see main.js). Plain sums, and ported to the iPhone app (Core/Game.swift): change both.
import * as M from './map.js';
const LOW = .3, HIGH = 1.5, FAR = 2.3, CELL = 4;   // nothing lower than LOW stops it, such as a kerb or a step, or hung higher than HIGH. FAR: as far past the edge of a way as its brushes ever get
export const BODY = [.85, -1.7, 2.35], YARD = [[1.5, .9, 2.4], [.85, -1.7, 1.2]], SIDE = 1.5, TUCK = .6;   // half the width of the sweeper, and from where to where along it. On the streets that is with its brushes tucked in, as they are wider than a path; in the depot's yard the brushes are solid as they stand. SIDE: how far out the brushes are when they aren't tucked. TUCK: how far they come in
export function blocks(hard, solids) {
  const seen = new Set(), all = []; for (const l of hard.cells.values()) for (const o of l) seen.add(o);
  for (const o of seen) { if (o.y0 > HIGH || o.y1 < LOW) continue;
    let n = null; const k = Math.max(1, Math.ceil(o.L / .6)); for (let i = -k; i <= k; i++) { const x = o.x + o.dx * o.L * i / k, z = o.z + o.dz * o.L * i / k, e = M.near(x, z, M.drivable); if (e.w && (!n || e.d < n.d)) n = { d: e.d, x, z, px: e.px, pz: e.pz }; } if (!n || n.d - o.W > FAR) continue;
    // the box round an L-shaped or slanting building takes in ground beside it: one that seems to stand on a way isn't to be trusted
    if (o.W > 1) { let on = false; for (let i = -6; i <= 6 && !on; i++) for (let j = -6; j <= 6 && !on; j++) on = M.near(o.x + o.dx * o.L * i / 6 - o.dz * o.W * j / 6, o.z + o.dz * o.L * i / 6 + o.dx * o.W * j / 6, M.drivable).d < -.3; if (on) continue; }
    if (o.y1 < .55 && M.near(o.x, o.z, M.drivable).d < -.5) continue;   // the planks of a bridge, to drive over
    if (solids.some(s => s.tag !== 'wall' && s.tag !== 'yard' && Math.hypot(s.x - o.x, s.z - o.z) < s.r + .35)) continue;   // part of a car
    const l = Math.hypot(n.px - n.x, n.pz - n.z); all.push({ x: o.x, z: o.z, ux: o.dx, uz: o.dz, w: Math.max(o.L, .05), d: Math.max(o.W, .05), to: l > .01 ? [(n.px - n.x) / l, (n.pz - n.z) / l] : null }); }
  // a sign on its post, or the slats of a bench: whatever lies wholly inside something bigger is left out
  const within = (a, b) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].every(([p, q]) => { const x = a.x + a.ux * a.w * p - a.uz * a.d * q - b.x, z = a.z + a.uz * a.w * p + a.ux * a.d * q - b.z; return Math.abs(x * b.ux + z * b.uz) <= b.w + .02 && Math.abs(z * b.ux - x * b.uz) <= b.d + .02; });
  all.sort((a, b) => b.w * b.d - a.w * a.d); const keep = [], near = grid(keep); for (const a of all) if (!near(a.x, a.z).some(b => within(a, b))) { keep.push(a); near.add(a); } return keep;
}
// which blocks are close enough to a sweeper at x, z to matter
function grid(list) { const cells = new Map(), key = (i, j) => i * 100003 + j, none = [], at = (x, z) => cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) || none;
  at.add = b => { const X = Math.abs(b.ux) * b.w + Math.abs(b.uz) * b.d + 3, Z = Math.abs(b.uz) * b.w + Math.abs(b.ux) * b.d + 3; for (let i = Math.floor((b.x - X) / CELL); i <= Math.floor((b.x + X) / CELL); i++) for (let j = Math.floor((b.z - Z) / CELL); j <= Math.floor((b.z + Z) / CELL); j++) { const k = key(i, j); cells.has(k) ? cells.get(k).push(b) : cells.set(k, [b]); } };
  list.forEach(at.add); return at; }
// how far a part of a sweeper at o, pointing along a, is into a block: the ways out, always to the side its middle is on, the shortest first, each as [x, z, how far]. Nothing if they don't touch
export function exits(x, z, a, [w, z0, z1], b) { const sa = Math.sin(a), ca = Math.cos(a), m = (z0 + z1) / 2, h = (z1 - z0) / 2, dx = x + sa * m - b.x, dz = z + ca * m - b.z, out = [];
  for (const [e, f] of [[ca, -sa], [sa, ca], [b.ux, b.uz], [-b.uz, b.ux]]) { const d = dx * e + dz * f, side = (x - b.x) * e + (z - b.z) * f < 0 ? -1 : 1, far = w * Math.abs(ca * e - sa * f) + h * Math.abs(sa * e + ca * f) + b.w * Math.abs(b.ux * e + b.uz * f) + b.d * Math.abs(b.ux * f - b.uz * e); if (Math.abs(d) >= far) return null; out.push([e * side, f * side, far - d * side]); }
  return out.sort((p, q) => p[2] - q[2]); }
// keeps a sweeper out of them all. P: the sweeper. pushing: whether the stick is held
// yard: whether this is the depot
export function keeper(list, yard) {
  let slim = 0; const at = grid(list), part = [...BODY], into = (x, z, a, near) => { let s = 0; for (const b of near) { const o = exits(x, z, a, part, b); if (o) s = Math.max(s, o[0][2]); } return s; };
  // which way along the road or path the stick, or the sweeper itself, points, from 1, straight on, to -1, straight back
  const along = (c, a) => Math.sin(a) * c.dx + Math.cos(a) * c.dz;
  // leads it towards the middle of the way it is on, and round to face the way just ahead. Caught, that is where the stick points. Squeezed between two walls, it is the way it faces already, unless the stick points back: then it is turning round, and has to be let
  const lead = (P, by, dt, squeezed) => { const { w, d } = M.near(P.x, P.z, squeezed ? M.drivable : w => M.drivable(w) && Math.abs(along(w.at(w.nearS(P.x, P.z)), P.aim)) >= .6); if (!w || d > 0) return null; const s = w.nearS(P.x, P.z), c = w.at(s), aim = along(c, P.aim), on = squeezed ? Math.sign(along(c, P.a)) || 1 : Math.sign(aim); if (squeezed ? aim * on < -.35 : Math.abs(aim) < .6) return null;
    const g = w.at(s + on * 1.2), t = w.at(s + on * 2.4), l = Math.hypot(g.x - P.x, g.z - P.z) || 1, turn = Math.atan2(t.dx * on, t.dz * on) - P.a; P.x += (g.x - P.x) / l * by * dt; P.z += (g.z - P.z) / l * by * dt; P.a += Math.max(-4.5 * dt, Math.min(4.5 * dt, Math.atan2(Math.sin(turn), Math.cos(turn)))); return [(g.x - P.x) / l, (g.z - P.z) / l]; };
  return { at,
    // how far a sweeper standing here is into anything
    deep: (x, z, a) => into(x, z, a, at(x, z)),
    // beside: whether another sweeper is close by. Then it is never led to the middle of the way, where the other one is, and only its middle part counts, or its nose would catch on a wall as it turns in to pass, and neither could go on. give: 0 to 1, how far it is breathing in where there is no room for two (`pinch` in edges.js)
    settle(P, pushing, dt, beside = false, give = 0) { slim = beside ? Math.min(1, slim + dt * 4) : Math.max(0, slim - dt * 1.5); part[0] = BODY[0] - .25 * slim - .18 * give; part[1] = BODY[1] + .85 * slim; part[2] = BODY[2] - 1.5 * slim;
      if (yard) { for (const b of at(P.x, P.z)) for (const part of YARD) { const o = exits(P.x, P.z, P.a, part, b)?.[0]; if (!o) continue; const k = Math.min(o[2], (P.v + 9) * dt); P.x += o[0] * k; P.z += o[1] * k; P.v *= 1 - Math.min(1, dt * 2); } return; }   // there is room all round in the yard, so the shortest way out is always fine
      P.boxed = Math.max(0, (P.boxed || 0) - dt);
      // caught between an end on one side and another across from it, still pushing along the way: it is led to the middle and turned to the way just ahead, where there is always room
      const h = P.hung ||= [P.x, P.z]; for (const [i, v] of [P.x, P.z].entries()) h[i] += (v - h[i]) * Math.min(1, dt * 2); if (Math.hypot(P.x - h[0], P.z - h[1]) > 4) { h[0] = P.x; h[1] = P.z; }   // where it has been this last half second: it may rock to and fro without getting anywhere
      P.caught = pushing && !beside && P.boxed > 0 && Math.hypot(P.x - h[0], P.z - h[1]) < .35 ? Math.min(1.5, (P.caught || 0) + dt) : Math.max(0, (P.caught || 0) - dt);
      // being led hasn't freed it: the stick alone has a go, then it is led again, and so on. Leading it for good could hold it for good
      P.own = Math.max(0, (P.own || 0) - dt); if (P.caught >= 1.5) { P.own = 1.2; P.caught = 0; }
      const led = P.caught > .4 && !P.own ? lead(P, 1.6, dt) : null; P.led = !!led;
      for (const b of at(P.x, P.z)) {
        const ways = exits(P.x, P.z, P.a, part, b); if (!ways) continue; const near = at(P.x, P.z), was = into(P.x, P.z, P.a, near), edge = Math.max(-.3, M.near(P.x, P.z, M.drivable).d);
        // a little further is fine if it is towards the middle of the way, or not straight back, so that it slips round an end instead of stopping dead. With a way on both sides, a rail between a path and a parking bay say, it is the side the sweeper is on
        const side = b.to && (P.x - b.x) * b.to[0] + (P.z - b.z) * b.to[1] < 0 ? -1 : 1, [tx, tz] = led || (b.to ? [b.to[0] * side, b.to[1] * side] : [0, 0]);
        if (b.to) { const sa = Math.sin(P.a), ca = Math.cos(P.a), cost = ([e, f, r]) => r - .5 * Math.max(0, e * tx + f * tz) + .5 * Math.max(0, -e * sa - f * ca); ways.sort((p, q) => cost(p) - cost(q)); }
        // the best way out that isn't off the road, much longer than the shortest, or further into something else. Where there is none, as between two walls, it straightens up, and gives if it has to: nobody is ever wedged
        const most = Math.min(...ways.map(o => o[2])) + .6, o = ways.find(([e, f, r]) => { if (r > most) return false; const x = P.x + e * (r + .001), z = P.z + f * (r + .001); return M.near(x, z, M.drivable).d <= edge + .01 && into(x, z, P.a, near) < was - .001; }); if (!o) { P.boxed = .6; if (pushing && !beside && !P.own) { const a = P.a; lead(P, .8, dt, true); if (P.caught < .2 && into(P.x, P.z, P.a, near) > was + .05) P.a = a; } continue; }   // turning it mustn't swing its nose further in, unless it is getting nowhere
        P.boxed = .6;   // for a moment a parked car on the other side doesn't turn it away, or the two would hold it crosswise between them
        const k = Math.min(o[2], (P.v + 9) * dt); P.x += o[0] * k; P.z += o[1] * k; P.v *= 1 - Math.min(1, dt * 2);
        if (pushing && !beside) { const by = (1 + P.v * .6) * dt, e = tx * o[0] + tz * o[1]; const sx = tx - o[0] * e, sz = tz - o[1] * e; if (sx * Math.sin(P.aim) + sz * Math.cos(P.aim) > -.3 * Math.hypot(sx, sz)) { P.x += sx * by; P.z += sz * by; } }   // along it, but no more than 17 degrees back against the stick
      } },
    // how far each brush (on the sweeper's +x side, then the other) has to come in to clear what is beside it, or just ahead
    tuck(P) { const near = at(P.x, P.z), sa = Math.sin(P.a), ca = Math.cos(P.a); return [1, -1].map(s => { let most = 0; for (let w = SIDE; w > SIDE - TUCK && most < TUCK; w -= .1) { const c = s * (w - .05), x = P.x + ca * c, z = P.z - sa * c; if (near.some(b => exits(x, z, P.a, [.05, .8, 2.5 + P.v * .12], b))) most = Math.min(TUCK, SIDE - w + .15); } return most; }); } };
}
