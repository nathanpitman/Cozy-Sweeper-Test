// The way to a garage that stands nowhere near a road (from Nathan): two faint wheel lines over the grass, from its door to the nearest track. Fewer cars come this way than
// along the track itself, so there is less stone showing. They are looked at, not driven: like a drive, the sweeper keeps off them, and nothing on them counts.
// `garageTracks` in places.js says where each one runs. It starts square to the garage door, wherever that is now, and ends in the middle of a track or of another of these.
import * as M from './map.js'; import { STEP, drive as car } from './wheelmarks.js';
const HALF = .95, GATE = 1.35, TURN = 4;   // half as wide as the way is kept clear, how wide a gate is (half of it: a turning car needs more room than a straight one), and how far back from the track a car starts to turn
const WHEELS = .53;   // from the middle of the car to a wheel

// doorways: every garage door, from town.js. Gives a Way for each garage, and the short straight pieces it is made of, which walls open for and plants keep off
export function garageTracks(doorways) {
  const ways = [], pieces = [];
  for (const line of M.place.garageTracks || []) {
    const [first, ...rest] = line.map(([x, z]) => M.toW(x, z)), g = doorways.reduce((a, b) => !a || Math.hypot(b.x - first[0], b.z - first[1]) < Math.hypot(a.x - first[0], a.z - first[1]) ? b : a, null);
    if (!g || Math.hypot(g.x - first[0], g.z - first[1]) > 2.5) continue;
    const end = rest.pop(), to = [...M.tracks, ...ways].map(w => { const p = w.at(w.nearS(...end)); return [p.x, p.z, Math.hypot(p.x - end[0], p.z - end[1]), w]; }).sort((a, b) => a[2] - b[2])[0], next = rest[0] || to, out = Math.min(1.1, Math.hypot(next[0] - g.x, next[1] - g.z) * .45);
    const w = new M.Way([[g.x - g.dx * .1, g.z - g.dz * .1], [g.x + g.dx * out, g.z + g.dz * out], ...rest, to.slice(0, 2)], HALF, 'garage', 0); w.faint = true; w.home = g.i; w.onto = to[3]; ways.push(w);
    for (let i = 1; i < w.pts.length; i++) { const [a, b] = w.pts[i - 1], [c, d] = w.pts[i], l = Math.hypot(c - a, d - b); if (l > .01) pieces.push({ x0: a, z0: b, dx: (c - a) / l, dz: (d - b) / l, l, end: l + .1, hw: GATE, way: w }); }
  }
  // how far a spot is from the edge of the nearest one
  const gap = (x, z) => { let d = 99; for (const s of pieces) { const a = x - s.x0, b = z - s.z0, t = Math.max(0, Math.min(s.l, a * s.dx + b * s.dz)); d = Math.min(d, Math.hypot(a - s.dx * t, b - s.dz * t) - HALF); } return d; };
  // the marks themselves (from Nathan): a car with four wheels is driven out of every garage, once for each way it can turn, and each wheel leaves its own line where it really goes.
  // Only the front wheels steer, so in a bend the back ones cut in towards the inside corner. Run once the gates are known, as nobody turns until they are through one
  const marks = [], swept = [], stuck = [], drives = [];
  const drive = blocked => { const laid = new Map(), cell = (x, z) => Math.floor(x * 2) * 1e4 + Math.floor(z * 2);
    const drawn = (x, z) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of laid.get(cell(x + i * .5, z + j * .5)) || []) if (Math.hypot(q[0] - x, q[1] - z) < .05) return true; return false; };
    const inRut = (x, z) => M.tracks.some(t => t.pts.some((q, i) => { const o = t.pts[i + 1]; if (!o || Math.hypot(q[0] - x, q[1] - z) > 4) return false; const l = Math.hypot(o[0] - q[0], o[1] - q[1]) || 1, a = ((x - q[0]) * (o[0] - q[0]) + (z - q[1]) * (o[1] - q[1])) / l, b = Math.abs((x - q[0]) * (o[1] - q[1]) - (z - q[1]) * (o[0] - q[0])) / l; return a >= -.05 && a <= l + .05 && Math.abs(b - .62) < .13; }));
    for (const w of ways) for (const side of w.onto.kind === 'track' ? [-1, 1] : [1]) {
      // a driver picks the way of taking the turn that touches nothing: how far ahead to look, and how early to begin. If there is none, nobody goes that way
      let lines, least = 1e9; for (const ahead of [1.3, 1.8, 2.4, .8, 3]) for (const early of [1, .7, 1.4]) { if (!least) break; const l = run(w, side, ahead, early), hits = l.reduce((n, q) => n + q.filter((p, i) => i % 3 === 0 && blocked(...p)).length, 0); if (hits < least) { least = hits; lines = l; } }
      if (least > 2) { stuck.push([w.home, side]); continue; } drives.push({ home: w.home, side, lines }); const fresh = [];
      for (const line of lines) { let part = []; const end = () => { if (part.length > 3) marks.push(fewer(part)); part = []; };
        for (const q of line) { if (drawn(...q) || inRut(...q)) { if (part.length) { part.push(q); end(); } part.last = q; continue; } if (!part.length && part.last) part = [part.last]; part.push(q); } end();
        for (const q of line) { const k = cell(...q); fresh.push([k, q]); } for (const [k, q] of fresh.splice(0)) laid.has(k) ? laid.get(k).push(q) : laid.set(k, [q]); }
      swept.push(Object.assign(lines.middle, { box: [0, 1].flatMap(k => { const v = lines.middle.map(q => q[k]); return [Math.min(...v) - 2, Math.max(...v) + 2]; }) })); } };
  // the same line with only the points it needs, to within 2 cm
  const fewer = l => { const [a, b] = [l[0], l[l.length - 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let d = 0, k = 0; l.forEach((q, i) => { const e = L < .1 ? Math.hypot(q[0] - a[0], q[1] - a[1]) : Math.abs((q[0] - a[0]) * (b[1] - a[1]) - (q[1] - a[1]) * (b[0] - a[0])) / L; if (e > d) { d = e; k = i; } }); return d < .014 ? [a, b] : [...fewer(l.slice(0, k + 1)).slice(0, -1), ...fewer(l.slice(k))]; };
  // one drive: where the two front wheels and the two back ones go, a point every STEP
  const run = (w, side, ahead, early) => { const o = w.onto, s = o.nearS(...w.pts[w.pts.length - 1]), back = Math.min(TURN * early, w.len - .05, w.gate ? w.gate * early : 9), from = w.at(w.len - back), J = o.at(s), guide = [], off = [];
    for (let d = 0; d < w.len - back; d += STEP) { const p = w.at(d); guide.push([p.x, p.z]); }
    const to = o.at(s + side * back), l = Math.hypot(to.x - J.x, to.z - J.z) * .55, g = Math.hypot(J.x - from.x, J.z - from.z) * .55, P = [[from.x, from.z], [from.x + from.dx * g, from.z + from.dz * g], [to.x - to.dx * side * l, to.z - to.dz * side * l], [to.x, to.z]], n = Math.ceil(back * 1.7 / STEP);
    for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; guide.push([0, 1].map(m => u * u * u * P[0][m] + 3 * u * u * t * P[1][m] + 3 * u * t * t * P[2][m] + t * t * t * P[3][m])); }
    for (let d = STEP; d < 12; d += STEP) { const a = s + side * (back + d); if (a < 0 || a > o.len) break; const p = o.at(a); guide.push([p.x, p.z]); }
    const A = w.at(0), B = w.at(.5), h0 = Math.atan2(B.z - A.z, B.x - A.x), lines = [[], [], [], []]; lines.middle = [];
    car(guide, h0, WHEELS, ahead, (wheels, middles, _, i) => { wheels.forEach((q, j) => { if (lines[j].length || (q[0] - A.x) * Math.cos(h0) + (q[1] - A.z) * Math.sin(h0) > .2) lines[j].push(q); }); if (i % 4 === 0) lines.middle.push(...middles); });
    return lines; };
  // the ground a car goes over: nothing may grow there
  const turning = (x, z, m = 0) => swept.some(l => x > l.box[0] && x < l.box[1] && z > l.box[2] && z < l.box[3] && l.some(q => Math.abs(q[0] - x) < 2 && Math.hypot(q[0] - x, q[1] - z) < HALF - .15 + m));
  return { ways, pieces, gap, marks, stuck, drives, drive, turning, on: (x, z, m = 0) => gap(x, z) < m || turning(x, z, m + .3) };
}
