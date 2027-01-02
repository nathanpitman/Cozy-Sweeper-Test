// Where car wheels run, and how often. Cars push the leaves out of their wheel tracks, into the middle of the road and the gutters: clear lines where every car
// on the street goes by, next to nothing where only the last few homes are left. Worked out from the map: every home drives out by the shortest way
// Where they turn, at a corner or out of a drive, all four wheels leave their own line (from Nathan, see wheelmarks.js), and the straight lines give way to them
import { roads, rim, gates, kerb, X0, Z0, SX, SZ } from './map.js'; import { STEP, drive, bend } from './wheelmarks.js';
const WHEEL = .6, TREAD = .34, FULL = 70, THROUGH = 40, LEFT = 4, RIGHT = 5.5, OTHER = .3, HOME = 16, LEAD = 5;      // half the distance between a car's wheels; half a track's width; how many homes' cars make a track as clear as it gets; and how many homes' worth pass right through where a road carries on. How wide a bend a car takes turning left and right; how many go the other way, not towards the way out; how clear one home's own cars make the way out of its drive, in homes; and how far before and after a turn its marks go
export function tyres(homes, drives = []) {
  const P = [], bin = new Map(), key = (x, z) => Math.floor(x / 3) * 1000 + Math.floor(z / 3), about = function* (x, z) { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) yield* bin.get(key(x + i * 3, z + j * 3)) || []; };
  const half = roads.map(w => { const l = []; for (let s = 4; s < w.len - 4; s++) l.push(rim(w, s, 1), rim(w, s, -1)); l.sort((a, b) => a - b); return Math.max(1.9, Math.min(2.45, l[l.length >> 1])); });   // a road's usual width, so the lines run straight past bays and mouths
  roads.forEach((w, k) => { for (let s = 0; s <= w.len; s++) { const n = { ...w.at(s), k, s, i: P.length, cars: 0, d: 1e9, up: null, next: [] }, c = key(n.x, n.z); if (s) { n.next.push(P[n.i - 1]); P[n.i - 1].next.push(n); } P.push(n); bin.has(c) || bin.set(c, []); bin.get(c).push(n); } });
  for (const a of P) for (const b of about(a.x, a.z)) if (b.k !== a.k && Math.hypot(a.x - b.x, a.z - b.z) < 2.6) a.next.push(b);          // where one road meets another
  const closest = (x, z) => { let b = null, d = 1e9; for (const p of P) { const q = Math.hypot(p.x - x, p.z - z); if (q < d) { d = q; b = p; } } return [b, d]; };
  // the shortest way out from everywhere, starting from the main way in
  const order = [], open = new Set([closest(gates[0].x, gates[0].z)[0]]); for (const p of open) p.d = 0;
  while (open.size) { let a = null; for (const p of open) if (!a || p.d < a.d) a = p; open.delete(a); order.push(a); for (const b of a.next) { const d = a.d + Math.hypot(a.x - b.x, a.z - b.z); if (d < b.d - 1e-6) { b.d = d; b.up = a; open.add(b); } } }
  for (const h of homes) { const [p, d] = closest(h[0], h[1]); if (d < 24) p.cars++; }
  for (const g of gates.slice(1)) if (roads.includes(g.way)) closest(g.x, g.z)[0].cars += THROUGH;
  for (const p of order.reverse()) if (p.up) p.up.cars += p.cars;
  // every turn from one road into another: which way along each, and how many homes' cars
  const turns = new Map(), turn = (k, a, di, k2, b, dt, n) => { if (!di || !dt || !n) return; const id = [k, di, k2, dt, Math.round(a / 12)].join(); turns.has(id) ? turns.get(id).n += n : turns.set(id, { k, a, di, k2, b, dt, n }); };
  for (const a of P) { const b = a.up; if (!b || b.k === a.k || !a.cars) continue; const A = roads[a.k], B = roads[b.k], ends = (w, s) => s < 5 ? 0 : s > w.len - 5 ? w.len : null, ea = ends(A, a.s), eb = ends(B, b.s); let sa = a.s, sb = b.s;
    if (ea !== null) { sa = ea; const e = A.at(ea); sb = B.nearS(e.x, e.z); } else if (eb !== null) { sb = eb; const e = B.at(eb); sa = A.nearS(e.x, e.z); }
    let o = b; while (o.up && o.up.k === b.k && Math.abs(o.s - b.s) < 3) o = o.up; const dt = Math.sign(o.s - b.s); if (!dt) continue;
    for (const c of a.next) if (c.up === a && c.k === a.k) { const di = Math.sign(a.s - c.s); turn(a.k, sa, di, b.k, sb, dt, c.cars); turn(b.k, sb, -dt, a.k, sa, -di, c.cars); if ((dt > 0 ? sb : B.len - sb) > 9) { turn(a.k, sa, di, b.k, sb, -dt, c.cars * OTHER); turn(b.k, sb, dt, a.k, sa, -di, c.cars * OTHER); } } }
  // the shortest way cuts the corner where roads meet, so fill the gap it leaves in the one it cut
  { const was = P.map(p => p.cars), top = (k, i, d) => { let m = 0; for (let j = 0; j <= 10; j++) { const q = P[i + j * d]; if (!q || q.k !== k) break; m = Math.max(m, was[q.i]); } return m; }; for (const p of P) p.cars = Math.min(top(p.k, p.i, 1), top(p.k, p.i, -1)); }
  const sway = (k, s, sd) => Math.sin(s * .11 + k * 2 + sd) * .07;            // nobody drives a perfectly straight line
  // the line down the middle of a car's side of road k, going dir along it
  const lane = (k, s, dir) => { const q = roads[k].at(s, dir * (half[k] / 2 + sway(k, s, dir))); return { x: q.x, z: q.z, dx: q.dx * dir, dz: q.dz * dir }; };
  const D = 4, W = SX * D, H = SZ * D, dots = new Uint8Array(W * H), bent = new Uint8Array(W * H), soft = TREAD + .12, gone = [];   // gone: where the straight lines stop, as every car turns
  const press = (x, z, v, wide = .8) => { const r = TREAD * wide, R = r + .14; for (let j = Math.floor((z - R - Z0) * D); j <= (z + R - Z0) * D; j++) for (let i = Math.floor((x - R - X0) * D); i <= (x + R - X0) * D; i++) { if (i < 0 || j < 0 || i >= W || j >= H) continue; const l = Math.hypot(X0 + (i + .5) / D - x, Z0 + (j + .5) / D - z); if (l > R) continue; const k = v * Math.min(1, (R - l) / .2), n = j * W + i; if (k > bent[n]) bent[n] = k; } };
  // from heading a to heading b, by where their lines cross: how far before and after it a bend of that size starts and ends
  const cross = (a, b) => { const det = a.dx * b.dz - a.dz * b.dx; if (Math.abs(det) < .2) return null; const t = ((b.x - a.x) * b.dz - (b.z - a.z) * b.dx) / det; return { x: a.x + a.dx * t, z: a.z + a.dz * t, t: (det > 0 ? RIGHT : LEFT) * Math.tan(Math.acos(Math.max(-.9, Math.min(1, a.dx * b.dx + a.dz * b.dz))) / 2) }; };
  const clear = n => 255 * Math.min(1, Math.sqrt(n / FULL)), run = (guide, n, ok, wide, a) => { const g = guide, h = a ?? Math.atan2(g[4][1] - g[0][1], g[4][0] - g[0][0]), N = g.length; drive(g, h, WHEEL, 1.3, (wheels, _, at, i) => { if (i % 2) return; const v = n(at, N); if (v > 4) for (const q of wheels) if (!ok || ok(q)) press(q[0], q[1], v, wide); }); };
  for (const { k, a, di, k2, b, dt, n } of turns.values()) { const A = roads[k], B = roads[k2], c = cross(lane(k, a - di * 5, di), lane(k2, b + dt * 5, dt)); if (!c) continue;
    const from = s => lane(k, s, di), to = s => lane(k2, s, dt), s0 = A.nearS(c.x - from(a - di * 5).dx * c.t, c.z - from(a - di * 5).dz * c.t), s1 = B.nearS(c.x + to(b + dt * 5).dx * c.t, c.z + to(b + dt * 5).dz * c.t), p = from(s0), q = to(s1), guide = []; if (Math.hypot(p.x - c.x, p.z - c.z) > 14 || Math.hypot(q.x - c.x, q.z - c.z) > 14) continue;
    for (let s = LEAD; s > 0; s -= STEP) { const u = s0 - di * s; if (u >= 0 && u <= A.len) { const o = from(u); guide.push([o.x, o.z]); } } const first = guide.length, f = (e, g) => e + (g - e) * .55;
    guide.push(...bend([p.x, p.z], [f(p.x, c.x), f(p.z, c.z)], [f(q.x, c.x), f(q.z, c.z)], [q.x, q.z])); for (let s = STEP; s < LEAD + 2; s += STEP) { const u = s1 + dt * s; if (u < 0 || u > B.len) break; const o = to(u); guide.push([o.x, o.z]); } if (guide.length < 30) continue;
    const top = clear(n); run(guide, (i, N) => top * Math.min(1, (N - i) / 25, .3 + i / 25), null, .55);
    for (const [w, r, s, side] of [[A, k, s0, di], [B, k2, s1, dt]]) { const J = w === A ? a : b; if (J < 1 || J > w.len - 1) gone.push({ k: r, sd: side, a: Math.min(s, J), b: Math.max(s, J) }); } }
  // from every drive, one car driven out towards the way out and one backed in off the other side of the road, which leaves the same marks as driving out that way. Dead straight on the drive, and only turning on the road (from Nathan)
  for (const s of drives) { const e = [s.x0 + s.dx * s.l, s.z0 + s.dz * s.l], [p0, d0] = closest(s.x0, s.z0), [p1, d1] = closest(...e), out = d1 < d0, p = out ? p1 : p0, m = out ? [s.x0, s.z0] : e, g = out ? 1 : -1, dx = s.dx * g, dz = s.dz * g, way = { x: m[0], z: m[1], dx, dz }; if (Math.min(d0, d1) > 6) continue;
    const w = roads[p.k], up = p.up && p.up.k === p.k ? Math.sign(p.up.s - p.s) : 1; let edge = s.l - 1.5; while (edge < s.l + 6 && kerb(m[0] + dx * edge, m[1] + dz * edge).d > -.05) edge += .1; if (edge >= s.l + 6) continue;   // edge: how far it is from the house to the road
    const mine = ([x, z]) => { const a = (x - m[0]) * dx + (z - m[1]) * dz; return a > edge ? kerb(x, z).d < -.05 : a > .3 && Math.abs((x - m[0]) * dz - (z - m[1]) * dx) < WHEEL + .2; };
    const last = Math.round(s.x0 * 7 + s.z0 * 3) & 1; for (const [i, dir] of [up, -up].entries()) { const c = cross(way, lane(p.k, p.s, dir)); if (!c) continue; const far = (c.x - m[0]) * dx + (c.z - m[1]) * dz, t = Math.max(.6, Math.min(c.t, far - edge)), from = Math.max(edge, far - t), a = [m[0] + dx * from, m[1] + dz * from], l = lane(p.k, p.s, dir), sb = w.nearS(c.x + l.dx * t, c.z + l.dz * t), at = u => { const o = lane(p.k, u, dir); return [o.x, o.z]; }, b = at(sb), f = (e, g) => e + (g - e) * .55, guide = [];
      for (let u = Math.min(2.2, from); u < from; u += STEP) guide.push([m[0] + dx * u, m[1] + dz * u]); guide.push(...bend(a, [f(a[0], c.x), f(a[1], c.z)], [f(b[0], c.x), f(b[1], c.z)], b)); for (let u = STEP; u < LEAD + 3; u += STEP) { const v = sb + dir * u; if (v < 0 || v > w.len) break; guide.push(at(v)); } if (guide.length < 10) continue;
      const top = clear(i === last ? HOME : HOME * OTHER); run(guide, (i, N) => top * Math.min(1, (N - i) / 60), mine, .7, Math.atan2(dz, dx)); } }
  const stops = (k, s, sd) => gone.some(g => g.k === k && g.sd === sd && s > g.a && s < g.b);
  // the wheel track a spot lies in, if any: how clear it is (0 to 1), and where the leaves in it can go: the middle of the road, the gutter, or between the wheels
  const at = (x, z) => {
    let p = null, d = 1e9; for (const q of about(x, z)) { const e = Math.hypot(q.x - x, q.z - z); if (e < d) { d = e; p = q; } } if (!p) return null;
    const off = (x - p.x) * p.dz - (z - p.z) * p.dx, h = half[p.k], sd = off < 0 ? -1 : 1, u = Math.abs(off), mid = h / 2 + sway(p.k, p.s, sd);
    for (const wheel of [mid - WHEEL, mid + WHEEL]) if (Math.abs(u - wheel) < TREAD) return { p, sd, u, h, inner: wheel < mid, between: mid, clear: stops(p.k, p.s, sd) ? 0 : Math.min(1, Math.sqrt(p.cars / FULL)), was: Math.min(1, Math.sqrt(p.cars / FULL)) };
    return null;
  };
  // the same lines as a picture of the whole map, four dots to a unit, for the leaves painted on the tarmac (asphalt in gfx.js)
  for (const p of P) { const top = Math.min(1, Math.sqrt(p.cars / FULL)) * 255; for (const sd of [1, -1]) if (!stops(p.k, p.s, sd)) for (const wheel of [-WHEEL, WHEEL]) for (let t = -.5; t < .5; t += .2) for (let o = -soft; o <= soft; o += .12) {
    const w = roads[p.k], s = p.s + t; if (s < 0 || s > w.len) continue; const q = w.at(s, sd * (half[p.k] / 2 + sway(p.k, s, sd) + wheel + o)), i = Math.floor((q.z - Z0) * D) * W + Math.floor((q.x - X0) * D), v = top * Math.min(1, (soft - Math.abs(o)) / .2 + .25); if (v > dots[i]) dots[i] = v; } }
  for (let i = 0; i < dots.length; i++) if (bent[i] > dots[i]) dots[i] = bent[i];
  // how clear a turning wheel has made a spot, 0 to 1
  const turned = (x, z) => { const i = Math.floor((x - X0) * D), j = Math.floor((z - Z0) * D); return i < 0 || j < 0 || i >= W || j >= H ? 0 : bent[j * W + i] / 255; };
  return { at, turned, turns: turns.size, P, dots, W, H };
}
