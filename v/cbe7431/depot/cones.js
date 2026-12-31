// The cones that mark the way out of the bay. They aren't solid: the sweeper sends them sliding, over they go, and they lie where they stop until the depot is opened again
import * as T from '../lib/three.js';
import * as M from '../map.js';
import { place } from '../places.js';
import { rise } from '../ground.js';
import { Batch, G, TR } from '../gfx.js';
const R = .23, FLAT = Math.PI / 2 + .28, up = new T.Vector3(0, 1, 0), axis = new T.Vector3(), q = new T.Quaternion(), turn = new T.Quaternion();   // FLAT: lying down, it rests on its tip and the edge of its foot

export function cones(scene, knock) {
  const b = new Batch(); b.add(G.box, TR(0, .035, 0, 0, .46, .07, .46), '#d9541f'); b.add(G.cone, TR(0, .385, 0, 0, .38, .74, .38), '#ea6a24'); b.add(G.cyl, TR(0, .355, 0, 0, .235, .14, .235), '#f1ede2'); const first = b.mesh();
  const all = place.cones.map(([x, z], i) => { const m = i ? first.clone() : first; scene.add(m); return { m, x, z, vx: 0, vz: 0, yaw: x, spin: 0, tilt: 0, fall: 0, down: false, dx: 1, dz: 0 }; });
  const pose = c => { q.setFromAxisAngle(axis.set(c.dz, 0, -c.dx), c.tilt); c.m.quaternion.copy(q).multiply(turn.setFromAxisAngle(up, c.yaw)); c.m.position.set(c.x, .065 + rise(c.x, c.z) + R * Math.abs(Math.sin(c.tilt)), c.z); };
  all.forEach(pose); let quiet = 0;
  // something w wide each side, from `back` to `front` of its middle, facing a and moving at v
  const push = ({ x, z, a, v }, w, back, front) => { const s = Math.sin(a), c = Math.cos(a); for (const o of all) {
    const dx = o.x - x, dz = o.z - z, lx = dx * c - dz * s, lz = dx * s + dz * c, side = w + R - Math.abs(lx), nose = front + R - lz, tail = lz - back + R; if (side <= 0 || nose <= 0 || tail <= 0) continue;
    // out by the nearest edge, and off with a bit more speed than it was hit at
    const k = lx < 0 ? -1 : 1, least = Math.min(side, nose, tail), [ox, oz, d] = least === side ? [k, 0, side] : least === nose ? [0, 1, nose] : [0, -1, tail], hit = Math.max(.6, Math.abs(v)), sx = ox * hit * .8 + k * hit * .22, sz = oz * hit * 1.25 + (oz ? 0 : v * .5);
    o.x += (ox * c + oz * s) * d; o.z += (-ox * s + oz * c) * d; o.vx = sx * c + sz * s; o.vz = -sx * s + sz * c; o.spin = k * hit * 1.4;
    if (!o.down && hit > 1.3) { o.down = true; const l = Math.hypot(o.vx, o.vz) || 1; o.dx = o.vx / l; o.dz = o.vz / l; o.fall = 2 + hit * .6; }
    if (quiet <= 0) { quiet = .18; knock(hit); } } };
  const tick = dt => { quiet -= dt; for (const o of all) {
    const v = Math.hypot(o.vx, o.vz), falling = o.down && o.tilt < FLAT; if (!v && !falling) continue;
    if (v) { const k = Math.max(0, v - 5.5 * dt) / v; o.vx *= k; o.vz *= k; o.x += o.vx * dt; o.z += o.vz * dt; o.spin *= Math.exp(-3 * dt); o.yaw += o.spin * dt; if (o.down) { const t = o.spin * dt, c = Math.cos(t), s = Math.sin(t), x = o.dx; o.dx = x * c + o.dz * s; o.dz = o.dz * c - x * s; } }
    if (falling) { o.fall += 14 * dt; o.tilt += o.fall * dt; if (o.tilt >= FLAT) { o.tilt = FLAT; } }
    for (const p of all) if (p !== o) { const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz) || .01, over = .5 - d; if (over > 0) { p.x += dx / d * over; p.z += dz / d * over; if (v > .5) { p.vx += o.vx * .5; p.vz += o.vz * .5; } o.vx *= .6; o.vz *= .6; pose(p); } }
    const n = M.near(o.x, o.z, M.drivable); if (n.w && n.d > -.45) { const l = Math.hypot(o.x - n.px, o.z - n.pz) || 1, k = n.d + .45, ux = (n.px - o.x) / l, uz = (n.pz - o.z) / l, into = o.vx * ux + o.vz * uz; o.x += ux * k; o.z += uz * k; if (into < 0) { o.vx -= 1.4 * into * ux; o.vz -= 1.4 * into * uz; } }   // they stay in the yard
    pose(o); } };
  return { all, push, tick };
}
