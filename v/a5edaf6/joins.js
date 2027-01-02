// How tarmac meets tarmac. Rule from Nathan: two surfaces never meet in a rounded end. A path runs up to the edge of the road and stops there in a straight dropped kerb,
// a path that stops on a pavement or turns to gravel is cut off square. A road that only carries on past a barrier doesn't change surface at all.
import * as T from './lib/three.js';
import * as M from './map.js';
import { place } from './places.js';
import { shut } from './closed.js';
import { openings } from './courts.js';
const EDGE = .16, KERB = .3, REACH = 3.4, RAYS = 6;

const sheet = (tris, y, col) => { const v = tris.flat(), c = new T.Color(col || '#fff'), g = new T.BufferGeometry(); const up = []; for (let i = 0; i < v.length; i += 3) { const [a, b, d] = [v[i], v[i + 1], v[i + 2]], k = (b[1] - a[1]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[1] - a[1]) > 0; for (const p of k ? [a, b, d] : [a, d, b]) up.push(p[0], y, p[1]); }
  g.setAttribute('position', new T.Float32BufferAttribute(up, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(up.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('color', new T.Float32BufferAttribute(up.map((_, i) => [c.r, c.g, c.b][i % 3]), 3)); return g; };
const quad = (a, b, c, d) => [[a, b, c], [a, c, d]], band = (l, m) => l.slice(1).flatMap((p, i) => quad(l[i], p, m[i + 1], m[i]));

// under(mesh, x, z): whether a mapped surface is there. put(geometry, material) lays it on the ground
export function lay({ put, under, mats, shape }) {
  const found = [], road = (x, z) => M.kerb(x, z).d < 0, tar = (x, z) => road(x, z) || under(shape.others, x, z), kerbs = [], tops = [], seams = [], ends = []; let sides = [];
  for (const w of M.paths) {
    let from = 0, to = w.len; const add = [];
    for (const e of [0, 1]) {
      const at = s => { const p = w.at(e ? w.len - s : s), k = e ? 1 : -1; return { x: p.x, z: p.z, dx: p.dx * k, dz: p.dz * k }; };     // s back from the end, d pointing on out of it
      const cut = s => { if (e) to = w.len - s; else from = s; }, a = at(0), other = M.near(a.x, a.z, q => q !== w && q.kind !== 'outer' && q.kind !== 'road');
      let s = 0; if (tar(a.x, a.z)) while (s < w.len / 2 && tar(at(s).x, at(s).z)) s += .1; const edge = s; s = Math.min(w.len / 2, s + (edge ? 1.5 : .9));
      const b = at(s), side = k => [b.x + b.dz * k, b.z - b.dx * k], cast = (p, dx, dz) => { for (let t = 0; t < REACH; t += .04) if (tar(p[0] + dx * t, p[1] + dz * t)) return t; return -1; };
      // straight across to the nearest bit of road, leaning a little the way the path was going
      let best = REACH, nx = 0, nz = 0; for (let i = 0; i < 48; i++) { const dx = Math.sin(i * Math.PI / 24), dz = Math.cos(i * Math.PI / 24); if (dx * b.dx + dz * b.dz < .1) continue; const t = cast([b.x, b.z], dx, dz); if (t >= 0 && t < best) { best = t; nx = dx; nz = dz; } }
      const join = best < REACH && (edge || best < s + 1) && (() => { for (const lean of edge ? [1, .5, 0] : [.35, 0]) { let dx = nx * (1 - lean) + b.dx * lean, dz = nz * (1 - lean) + b.dz * lean; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const hit = []; for (let i = 0; i <= RAYS; i++) { const p = side((i / RAYS * 2 - 1) * w.hw), t = cast(p, dx, dz); if (t < 0) break; hit.push([p[0] + dx * t, p[1] + dz * t]); } if (hit.length > RAYS && Math.hypot(hit[0][0] - hit[RAYS][0], hit[0][1] - hit[RAYS][1]) < w.hw * 3.4) return { hit, dx, dz }; } return null; })();
      if (join) { cut(s); const { hit, dx, dz } = join, back = hit.map((_, i) => side((i / RAYS * 2 - 1) * w.hw)), on = hit.map(p => [p[0] + dx * .12, p[1] + dz * .12]); add.push(...band(back, on)); const p = hit[0], q = hit[RAYS], l = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l;
        for (const [i, k] of [[0, -1], [RAYS, 1]]) { const o = side(k * (w.hw + EDGE)), h = [on[i][0] + ux * EDGE * k, on[i][1] + uz * EDGE * k]; sides.push(...quad(back[i], on[i], h, o)); }
        const line = [[p[0] - ux * EDGE, p[1] - uz * EDGE], ...hit.slice(1, -1), [q[0] + ux * EDGE, q[1] + uz * EDGE]]; let vx = -uz, vz = ux; if (vx * dx + vz * dz < 0) { vx = -vx; vz = -vz; } kerbs.push(...band(line.map(h => [h[0] - vx * KERB, h[1] - vz * KERB]), line.map(h => [h[0] + vx * .06, h[1] + vz * .06]))); found.push({ w, e, kind: 'kerb', x: (p[0] + q[0]) / 2, z: (p[1] + q[1]) / 2, line: hit }); }
      else if (other.w && other.w.kind === 'path' && other.d < .3) { cut(0); add.push(...Array.from({ length: 20 }, (_, i) => [[a.x, a.z], ...[i, i + 1].map(k => [a.x + Math.sin(k * Math.PI / 10) * w.hw, a.z + Math.cos(k * Math.PI / 10) * w.hw])])); }     // two paths of the same tarmac run into each other
      else { cut(0); const f = other.w && other.w.kind === 'track' && other.d < .3 ? .1 : w.hw * .8, P = (k, v) => [a.x + a.dz * k + a.dx * v, a.z - a.dx * k + a.dz * v]; add.push(...quad(P(-w.hw, 0), P(w.hw, 0), P(w.hw, f), P(-w.hw, f))); sides.push(...quad(P(-w.hw - EDGE, 0), P(w.hw + EDGE, 0), P(w.hw + EDGE, f + EDGE), P(-w.hw - EDGE, f + EDGE))); found.push({ w, e, kind: 'square', x: a.x + a.dx * f, z: a.z + a.dz * f }); }
    }
    // the length in between
    const l = [], r = [], L = [], R = []; const n = Math.max(1, Math.ceil(to - from)); for (let i = 0; i <= n; i++) { const p = w.at(from + (to - from) * i / n), o = k => [p.x + p.dz * k, p.z - p.dx * k]; l.push(o(w.hw)); r.push(o(-w.hw)); L.push(o(w.hw + EDGE)); R.push(o(-w.hw - EDGE)); }
    tops.push(...band(l, r), ...add); sides.push(...band(L, R));
  }
  // where a path carries on beyond the part that is swept (Holbeck), the tarmac runs through, with no stone edge across it (see courts.js)
  if (place.runOn) { const open_ = openings((x, z) => under(shape.foot, x, z)).flatMap(o => o.edge), mid = q => [0, 1].map(k => (q[0][k] + q[1][k] + q[2][k]) / 3); sides = sides.filter(q => { const [x, z] = mid(q); return !open_.some(p => Math.hypot(p[0] - x, p[1] - z) < .6); }); }
  if (M.paths.length) { put(sheet(sides, .05, '#c4bbab'), mats.edging); put(sheet(tops, .056), mats.tarpath); }
  // roads that carry on past a barrier: the map gives no change of surface there, so it is one stretch of tarmac (town.js lays both in the same material). The sides taper to the width it goes on at,
  // and where a side road leaves the edge of a road running past, the corners are eased round
  const same = [];
  for (const s of shut.filter(s => s.kind === 'road')) { const P = (u, v) => [s.x + s.dz * u + s.dx * v, s.z - s.dx * u + s.dz * v]; let v = 5; while (v > -5 && !road(...P(0, v))) v -= .05; if (v <= -5) continue; const wide = (k, v) => { let u = 0; while (u < 5 && road(...P(k * u, v))) u += .05; return u; };
    let l = 0, r = 0; for (const b of [2, 2.6, 3.2]) { l = Math.max(l, wide(-1, v - b)); r = Math.max(r, wide(1, v - b)); } const past = wide(1, v - .15) > r - .15 && wide(-1, v - .15) > l - .15, on = (k, b) => { let u = 0; while (u < 5 && under(shape.others, ...P(k * u, v + b))) u += .05; return u; };
    if (past) { for (const k of [-1, 1]) { const c = P(k * on(k, .9), v), u = on(k, .9), R = 1.5, o = Array.from({ length: 9 }, (_, i) => { const t = i / 8, a = (1 - t) ** 2, b = t * t; let e = v + .6; while (e > v - 3 && !road(...P(k * (u + R), e))) e -= .05; return P(k * (u + R * a - .05), v * (1 - a) + e * a + R * b); }); for (let i = 1; i < o.length; i++) same.push([c, o[i - 1], o[i]]); } }
    else if (under(shape.others, ...P(0, v + .5))) { const L = on(-1, 2.6), R = on(1, 2.6), n = 8, e = t => t * t * (3 - 2 * t), at = (a, b, i) => a + (b - a) * e(i / n); for (let i = 0; i < n; i++) same.push(...quad(P(-at(l, L, i), v - 2.6 + 5.2 * i / n), P(at(r, R, i), v - 2.6 + 5.2 * i / n), P(at(r, R, i + 1), v - 2.6 + 5.2 * (i + 1) / n), P(-at(l, L, i + 1), v - 2.6 + 5.2 * (i + 1) / n))); }
    found.push({ kind: 'road', x: P(0, v)[0], z: P(0, v)[1], l, r }); }
  if (same.length) put(sheet(same, .0605), mats.asphalt);
  // where a street comes out on a main road: its tarmac fills the mouth from kerb to kerb and stops in one straight line
  if (!place.turnBack) { const g = M.gates[0], P = (u, v) => [g.x + g.dz * u - g.dx * v, g.z - g.dx * u - g.dz * v], last = []; for (let u = -6; u <= 6; u += .25) for (let v = 7; v > -3; v -= .05) if (road(...P(u, v))) { last.push([u, v]); break; }
    const near = u => last.reduce((a, b) => Math.abs(b[0] - u) < Math.abs(a[0] - u) ? b : a), [a, b] = [near(-2), near(2)], k = (b[1] - a[1]) / (b[0] - a[0]), c = Math.max(...last.map(([u, v]) => v - k * u)) + .03, y = u => k * u + c;
    const out = d => { let u = 0; while (u < 11 && tar(...P(d * u, y(d * u)))) u += .05; return u; }, l = out(-1), r = out(1), [Q, I] = shape.others, box = [([u, v]) => y(u) - v, ([, v]) => v + 6, ([u]) => u + l, ([u]) => r - u];
    const uv = i => { const x = Q[i * 2] - g.x, z = Q[i * 2 + 1] - g.z; return [x * g.dz - z * g.dx, -x * g.dx - z * g.dz]; }; for (let i = 0; i < I.length; i += 3) { let q = [0, 1, 2].map(j => uv(I[i + j])); for (const f of box) { const o = []; q.forEach((p, j) => { const n = q[(j + 1) % q.length], A = f(p), B = f(n); if (A >= 0) o.push(p); if (A >= 0 !== B >= 0) { const t = A / (A - B); o.push([p[0] + (n[0] - p[0]) * t, p[1] + (n[1] - p[1]) * t]); } }); q = o; if (q.length < 3) break; } for (let j = 2; j < q.length; j++) ends.push([P(...q[0]), P(...q[j - 1]), P(...q[j])]); }
    seams.push(...quad(P(-l, y(-l) - .03), P(r, y(r) - .03), P(r, y(r) + .03), P(-l, y(-l) + .03))); g.out = Math.min(...[-2.5, 0, 2.5].map(y)) - .5; found.push({ kind: 'mouth', x: P(0, c)[0], z: P(0, c)[1], l, r, at: (u, v) => P(u, y(u) - v), turn: Math.atan2(g.dx, g.dz) - Math.atan(k) }); }   // out: how far beyond the gate the sweeper may go (see main.js)
  if (kerbs.length) put(sheet(kerbs, .0595, '#e4dccb'), mats.edging);
  if (ends.length) { put(sheet(ends, .0615), mats.asphalt); put(sheet(seams, .0635, '#4a4444'), mats.toy); }
  return found;
}
