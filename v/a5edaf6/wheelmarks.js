// A car driven along a line, to find where each of its four wheels really goes (from Nathan). Only the front wheels steer, after a point a little way ahead, and the back ones follow:
// in a bend the front pair swings wide and the back pair cuts in towards the inside corner. Used for garage lines (garagetracks.js) and for the marks in leaves and snow (tyres.js)
export const STEP = .08;
const BASE = 1.82, LOCK = .73;   // from the front wheels to the back ones (2.6 m), and how far the front ones steer (42 degrees)
// guide: points STEP apart. h: which way the car faces at first. wheels: from its middle to a wheel. ahead: how far ahead the driver looks. see(wheels, middles, at): told at every step where the wheels are (front +, front -, back +, back -), the middles of front, car and back, and how far along the guide it has come
export function drive(guide, h, wheels, ahead, see) {
  let [x, z] = guide[0], at = 0;
  for (let i = 0; i < 4000; i++) { const c = Math.cos(h), e = Math.sin(h), rx = x - c * BASE, rz = z - e * BASE;
    see([[x, z, 1], [x, z, -1], [rx, rz, 1], [rx, rz, -1]].map(([a, b, k]) => [a - e * wheels * k, b + c * wheels * k]), [[x, z], [x - c * BASE / 2, z - e * BASE / 2], [rx, rz]], at, i);
    let best = 1e9; for (let k = at; k < Math.min(guide.length, at + 30); k++) { const d = Math.hypot(guide[k][0] - x, guide[k][1] - z); if (d < best) { best = d; at = k; } } const aim = guide[at + Math.round(ahead / STEP)]; if (!aim) break;
    let t = Math.atan2(aim[1] - z, aim[0] - x) - h; t = Math.atan2(Math.sin(t), Math.cos(t)); t = Math.max(-LOCK, Math.min(LOCK, t)); x += Math.cos(h + t) * STEP; z += Math.sin(h + t) * STEP; h += Math.sin(t) / BASE * STEP; }
}
// a smooth bend from a to b by way of two points between, as points STEP apart or closer
export const bend = (a, p, q, b) => { const n = Math.ceil((Math.hypot(p[0] - a[0], p[1] - a[1]) + Math.hypot(q[0] - p[0], q[1] - p[1]) + Math.hypot(b[0] - q[0], b[1] - q[1])) / STEP) || 1; return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map(m => u * u * u * a[m] + 3 * u * u * t * p[m] + 3 * u * t * t * q[m] + t * t * t * b[m]); }); };
