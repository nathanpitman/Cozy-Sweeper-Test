// Where car wheels run, and how often. Cars push the leaves out of their wheel tracks, into the middle of the road and the gutters: clear lines where every car
// on the street goes by, next to nothing where only the last few homes are left. Worked out from the map: every home drives out by the shortest way
import { roads, rim, gates, X0, Z0, SX, SZ } from './map.js';
const WHEEL = .6, TREAD = .34, FULL = 70, THROUGH = 40;      // half the distance between a car's wheels; half a track's width; how many homes' cars make a track as clear as it gets; and how many homes' worth pass right through where a road carries on
export function tyres(homes) {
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
  // the shortest way cuts the corner where roads meet, so fill the gap it leaves in the one it cut
  { const was = P.map(p => p.cars), top = (k, i, d) => { let m = 0; for (let j = 0; j <= 10; j++) { const q = P[i + j * d]; if (!q || q.k !== k) break; m = Math.max(m, was[q.i]); } return m; }; for (const p of P) p.cars = Math.min(top(p.k, p.i, 1), top(p.k, p.i, -1)); }
  const sway = (k, s, sd) => Math.sin(s * .11 + k * 2 + sd) * .07;            // nobody drives a perfectly straight line
  // the wheel track a spot lies in, if any: how clear it is (0 to 1), and where the leaves in it can go: the middle of the road, the gutter, or between the wheels
  const at = (x, z) => {
    let p = null, d = 1e9; for (const q of about(x, z)) { const e = Math.hypot(q.x - x, q.z - z); if (e < d) { d = e; p = q; } } if (!p) return null;
    const off = (x - p.x) * p.dz - (z - p.z) * p.dx, h = half[p.k], sd = off < 0 ? -1 : 1, u = Math.abs(off), mid = h / 2 + sway(p.k, p.s, sd);
    for (const wheel of [mid - WHEEL, mid + WHEEL]) if (Math.abs(u - wheel) < TREAD) return { p, sd, u, h, inner: wheel < mid, between: mid, clear: Math.min(1, Math.sqrt(p.cars / FULL)) };
    return null;
  };
  // the same lines as a picture of the whole map, four dots to a unit, for the leaves painted on the tarmac (asphalt in gfx.js)
  const D = 4, W = SX * D, H = SZ * D, dots = new Uint8Array(W * H), soft = TREAD + .12;
  for (const p of P) { const top = Math.min(1, Math.sqrt(p.cars / FULL)) * 255; for (const sd of [1, -1]) for (const wheel of [-WHEEL, WHEEL]) for (let t = -.5; t < .5; t += .2) for (let o = -soft; o <= soft; o += .12) {
    const w = roads[p.k], s = p.s + t; if (s < 0 || s > w.len) continue; const q = w.at(s, sd * (half[p.k] / 2 + sway(p.k, s, sd) + wheel + o)), i = Math.floor((q.z - Z0) * D) * W + Math.floor((q.x - X0) * D), v = top * Math.min(1, (soft - Math.abs(o)) / .2 + .25); if (v > dots[i]) dots[i] = v; } }
  return { at, P, dots, W, H };
}
