// Years of wear on the roads: cracks, tarred-over cracks, patches, trenches dug for pipes and filled in, and here and there a stretch laid new. All of it is made up, has dice of its own, and never moves anything else.
// Every piece is a thin sheet lying on the road, in the same tarmac, so leaves, dirt and sweeping show on it as they do on the road
import * as T from './lib/three.js';
import * as M from './map.js';

export function wear({ put, mats, level = 1 }) {
  let r = M.rng(4471), die = 0; const FULL = 1.9, pos = [], col = [], pick = (a, b) => a + (b - a) * r(), found = { cracks: 0, sealed: 0, patches: 0, trenches: 0, relaid: 0, at: [] };
  const quad = (a, b, c, d, y, k) => { const f = (a, b, c) => { const up = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) > 0; for (const p of up ? [a, b, c] : [a, c, b]) { pos.push(p[0], y, p[1]); col.push(k, k, k); } }; f(a, b, c); f(a, c, d); };
  const on = (w, p, m = .16) => { const n = M.near(p[0], p[1], q => q.kind === 'road'); return n.w === w && M.kerb(p[0], p[1]).d < -m; };
  const line = (w, pts, wide, y, k) => { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; if (!on(w, a) || !on(w, b)) continue; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, W = t => wide * (.35 + .65 * Math.sin(Math.PI * Math.min(1, Math.max(0, t)))) / 2, p = W((i - 1) / (pts.length - 1)), q = W(i / (pts.length - 1)); quad([a[0] + nx * p, a[1] + nz * p], [b[0] + nx * q, b[1] + nz * q], [b[0] - nx * q, b[1] - nz * q], [a[0] - nx * p, a[1] - nz * p], y, k); } };
  const at = (w, s, o) => { const p = w.at(s, o); return [p.x, p.z]; };
  // a wandering crack: heads along the road or across it, with a few short branches
  const crack = (w, s, o, along, n, seal) => { const pts = [at(w, s, o)]; let a = s, b = o, d = along ? 0 : Math.PI / 2 * (b > 0 ? -1 : 1), t = d; for (let i = 0; i < n; i++) { t += (r() - .5) * 1.1 + (d - t) * .45; a += Math.cos(t) * .24; b += Math.sin(t) * .24; if (a < .5 || a > w.len - .5) break; pts.push(at(w, a, b)); if (!seal && r() < .11) { const q = [at(w, a, b)]; let u = t + (r() < .5 ? -1 : 1) * pick(.7, 1.3), x = a, z = b; for (let j = 0; j < 2 + r() * 4; j++) { u += (r() - .5) * .9; x += Math.cos(u) * .2; z += Math.sin(u) * .2; q.push(at(w, x, z)); } line(w, q, .034, .0631, .55); } }
    line(w, pts, seal ? .14 : .058, seal ? .0636 : .0633, seal ? .55 : .46); found[seal ? 'sealed' : 'cracks']++; found.at.push([M.roads.indexOf(w), Math.round(s), 'c']); };
  // a piece cut out and filled: straight sides, lined up with the road, with a dark sealed edge
  // Two at one height would flicker where they overlap, so one that would lie over an earlier one is left out; side by side is fine
  const cut = []; const slab = (w, s0, s1, o0, o1, k, y = .0626) => { if (cut.some(c => c[0] === w && s0 < c[2] + .04 && s1 > c[1] - .04 && o0 < c[4] - .01 && o1 > c[3] + .01)) return false; const n = Math.max(1, Math.ceil((s1 - s0) / .7)), m = Math.max(1, Math.ceil((o1 - o0) / .7)), S = i => s0 + (s1 - s0) * i / n, O = j => o0 + (o1 - o0) * j / m; for (let i = 0; i <= n; i++) for (const o of [o0, o1]) if (!on(w, at(w, S(i), o), .08)) return false; cut.push([w, s0, s1, o0, o1]);
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) quad(at(w, S(i), O(j)), at(w, S(i + 1), O(j)), at(w, S(i + 1), O(j + 1)), at(w, S(i), O(j + 1)), y, k);
    const e = .035; for (const o of [o0, o1]) for (let i = 0; i < n; i++) quad(at(w, S(i), o - e), at(w, S(i + 1), o - e), at(w, S(i + 1), o + e), at(w, S(i), o + e), y + .0003, .5); for (const s of [s0, s1]) quad(at(w, s - e, o0), at(w, s + e, o0), at(w, s + e, o1), at(w, s - e, o1), y + .0003, .5); return true; };
  // a whole width laid new: darker, with a straight join across at both ends
  const relaid = (w, s0, s1) => { const n = Math.ceil((s1 - s0) / .6), E = i => { const s = s0 + (s1 - s0) * i / n; return [-1, 1].map(k => k * (M.rim(w, s, k) - .1)); }; const e = Array.from({ length: n + 1 }, (_, i) => E(i)); if (e.some(([a, b]) => b - a > w.hw * 2 + .9)) return; const S = i => s0 + (s1 - s0) * i / n, m = 6;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const o = (i, j) => at(w, S(i), e[i][0] + (e[i][1] - e[i][0]) * j / m); quad(o(i, j), o(i + 1, j), o(i + 1, j + 1), o(i, j + 1), .0622, .72); } for (const i of [0, n]) quad(at(w, S(i) - .04, e[i][0]), at(w, S(i) + .04, e[i][0]), at(w, S(i) + .04, e[i][1]), at(w, S(i) - .04, e[i][1]), .0624, .48); found.relaid++; };
  for (const w of M.roads) {
    const h = w.hw - .25, many = (d, f) => { for (let i = 0; i < Math.round(w.len / d * FULL); i++) { r = M.rng(4471 + 97 * ++die); r(); if (r() * FULL < level) f(); } }, s = () => pick(2, w.len - 2), sd = () => r() < .5 ? -1 : 1;
    if (w.len > 30) many(150, () => { const a = pick(6, w.len - 22), l = pick(9, 15); relaid(w, a, a + l); });
    many(75, () => { const a = s(), k = sd(), o = k * pick(.25, .6) * h, l = pick(5, 12), t = r() < .6 ? pick(.55, .7) : pick(1.2, 1.4); if (slab(w, a, Math.min(w.len - 1, a + l), o - .24, o + .24, t)) { found.trenches++; found.at.push([M.roads.indexOf(w), Math.round(a + l / 2), 't']); const c = a + pick(.2, .8) * l; slab(w, c, c + .45, k > 0 ? o + .24 : -h - .1, k > 0 ? h + .1 : o - .24, t); } });
    many(24, () => { const a = s(), l = pick(.7, 2), b = pick(.6, 1.3), o = pick(-h, Math.max(-h, h - b)); if (slab(w, a, a + l, o, o + b, r() < .68 ? pick(.55, .7) : pick(1.25, 1.45))) { found.patches++; found.at.push([M.roads.indexOf(w), Math.round(a), 'p']); } });
    many(9, () => crack(w, s(), sd() * pick(.1, .95) * h, r() < .6, 6 + r() * 16 | 0, false));
    many(34, () => crack(w, s(), sd() * pick(.1, .8) * h, r() < .5, 8 + r() * 14 | 0, true));
    many(48, () => { const a = s(), o = sd() * (h - .25); for (let j = 0; j < 7; j++) crack(w, a + pick(-.7, .7), o + pick(-.35, .35), j % 2, 3 + r() * 3 | 0, false); });     // broken up at the edge
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); found.mesh = put(g, mats.worn); found.tris = pos.length / 9; return found;
}
