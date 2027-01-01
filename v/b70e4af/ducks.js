// Ducks sitting in the road by the village ponds, in place of the cats other streets have (`ducks` in places.js). When the sweeper comes near they get up, quack
// and waddle down to the water one behind the other, fluttering over any wall in the way. They also make way for the tractor, passing cars and a friend's sweeper, but come back once it has gone,
// so the player never misses them.
import * as M from './map.js';
import { rise } from './ground.js';
import { sunk, pondLevel } from './water.js';
import { duck } from './folk.js';
const WALK = 1.5, NEAR = 9, LEGS = .13 * 1.35, STEP = .25, SIZE = 1.35, clamp = v => Math.max(0, Math.min(1, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// where each sits, along and across the road from the middle of the group, which way it faces, and which kind it is
const SEATS = [[0, .1, .4, 0], [1.05, -.4, 2.2, 1], [-.95, -.5, -.9, 2], [.4, .9, 3.6, 0], [-.8, .85, 1.3, 1]];
// how far along the line from a to b it meets a wall, from 0 to 1
const meets = ([ax, , az], [bx, , bz], [cx, cz, dx, dz]) => { const rx = bx - ax, rz = bz - az, sx = dx - cx, sz = dz - cz, q = rx * sz - rz * sx; if (Math.abs(q) < 1e-9) return -1; const t = ((cx - ax) * sz - (cz - az) * sx) / q, u = ((cx - ax) * rz - (cz - az) * rx) / q; return t >= 0 && t < 1 && u >= 0 && u <= 1 ? t : -1; };

function flock(scene, [way, s, off, pond], walls) {
  const w = M.named(way), from = w.at(s, off), p = M.ponds[pond];
  const bank = p.reduce((a, q) => Math.hypot(q[0] - from.x, q[1] - from.z) < Math.hypot(a[0] - from.x, a[1] - from.z) ? q : a), to = [[(from.x * 2 + bank[0]) / 3, (from.z * 2 + bank[1]) / 3], bank], cx = p.reduce((a, q) => a + q[0], 0) / p.length - bank[0], cz = p.reduce((a, q) => a + q[1], 0) / p.length - bank[1], L = Math.hypot(cx, cz), ux = cx / L, uz = cz / L;   // by the nearest bit of bank, then out towards the middle
  const level = pondLevel(pond), wet = (x, z) => M.inside(p, x, z) && rise(x, z) - sunk(x, z) < level + .03;   // the nearest bit of bank
  const birds = SEATS.map(([a, b, face, kind], i) => {
    const seat = w.at(s + a, off + b), side = (i - 2) * .75; let deep = 2.1 + (i % 2) * 1.1, x, z; do { x = bank[0] + ux * deep + uz * side; z = bank[1] + uz * deep - ux * side; deep += .2; } while (!wet(x, z) && deep < 7);
    // one line down to the bank, then each to its own bit of water. Heights are worked out once: this is on the move every frame
    const pts = [[seat.x, seat.z], ...to, [x, z]], path = [], add = (x, z) => { const w = wet(x, z); path.push([x, w ? level - .01 : rise(x, z) - sunk(x, z) + .05 + LEGS, z, w]); };
    for (let k = 1; k < pts.length; k++) { const [ax, az] = pts[k - 1], [bx, bz] = pts[k], n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / STEP)); for (let q = k > 1 ? 1 : 0; q <= n; q++) add(ax + (bx - ax) * q / n, az + (bz - az) * q / n); }
    const over = []; for (let k = 1; k < path.length; k++) for (const l of walls) { const t = meets(path[k - 1], path[k], l); if (t >= 0) over.push((k - 1 + t) * STEP); }
    const g = duck(kind, LEGS / SIZE); g.scale.setScalar(SIZE); scene.add(g); return { g, path, over, far: (path.length - 1) * STEP, d: 0, wait: 0, home: face, i };
  });
  const c = { from, birds, t: -1, away: false, quiet: 0, back: 0 };
  const seat = (b, now) => { const k = Math.min(b.path.length - 1, b.d / STEP), i = Math.min(b.path.length - 2, Math.floor(k)), f = k - i, A = b.path[i], B = b.path[i + 1]; b.wet = (f > .5 ? B : A)[3]; b.x = A[0] + (B[0] - A[0]) * f; b.z = A[2] + (B[2] - A[2]) * f; b.y = A[1] + (B[1] - A[1]) * f; b.way = Math.atan2(B[0] - A[0], B[2] - A[2]); b.up = Math.max(0, ...b.over.map(s => 1.25 * (1 - ((b.d - s) / 1.6) ** 2))); b.g.scale.x = SIZE * (b.up > .1 ? 1.3 + Math.sin(now * 34 + b.i) * .3 : 1);
    const sat = b.d === 0, afloat = b.d >= b.far; b.g.position.set(b.x + (afloat ? Math.sin(now * .31 + b.i) * .18 : 0), b.y + b.up - (sat ? LEGS - .01 : 0) + (b.wet ? Math.sin(now * 1.7 + b.i) * .012 : b.moving && !b.up ? Math.abs(Math.sin(b.d * 9)) * .04 : 0), b.z + (afloat ? Math.cos(now * .27 + b.i * 2) * .18 : 0)); const step = b.moving && !b.wet && !b.up ? Math.sin(b.d * 9) : 0; b.g.rotation.z = step * .16; b.g.userData.feet.forEach((f, i) => f.rotation.x = (i ? step : -step) * .7); };
  c.reset = () => { c.t = -1; c.away = false; for (const b of birds) { b.d = 0; b.wait = b.up = 0; b.moving = false; b.g.rotation.y = b.home; seat(b, 0); } };
  // others: anything else on the road that they should get out of the way of. Says 'wake' when the player gets them up and 'shoo' when something else does
  c.step = (dt, now, me, others) => {
    let said; const gap = o => Math.hypot(o.x - from.x, o.z - from.z), up = () => { c.away = true; birds.forEach(b => { if (b.d === 0) b.wait = b.i * .11; }); };
    const busy = others.some(o => gap(o) < NEAR + 3);
    if (me && c.t < 0 && gap(me) < NEAR) { c.t = 0; if (!c.away) up(); said = 'wake'; } else if (c.t < 0 && busy && !c.away) { up(); said = 'shoo'; }
    c.quiet = busy ? 0 : c.quiet + dt; if (c.t < 0 && c.away && c.quiet > 8) c.away = false;
    for (const b of birds) {
      const goal = c.away ? b.far : 0; b.wait -= dt; b.moving = false;
      if (b.d !== goal && (b.wait <= 0 || !c.away)) { const near = Math.min(...[...(me ? [me] : []), ...others].map(o => Math.hypot(o.x - b.x, o.z - b.z))), v = b.up ? 4 : b.wet ? .8 : WALK * (c.away ? 1 + 5 * clamp((5.5 - near) / 3) : .8), left = goal - b.d; b.d += Math.sign(left) * Math.min(Math.abs(left), v * dt); b.moving = true; }
      seat(b, now); const face = b.moving ? b.way + (c.away ? 0 : Math.PI) : b.d === 0 ? b.home + Math.sin(now * .4 + b.i * 2) * .25 : b.way + Math.sin(now * .21 + b.i * 1.7) * 1.1; b.g.rotation.y += wrap(face - b.g.rotation.y) * Math.min(1, dt * (b.moving ? 9 : 1.5));
    }
    return said;
  };
  c.reset(); return c;
}
// walls: every piece of wall, fence or hedge as drawn
export const ducks = (scene, list, walls) => list.map(d => flock(scene, d, walls));
