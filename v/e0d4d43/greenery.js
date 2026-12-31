// What makes the estates leafy. The height survey says how wide each tree is, what stands between them and where the shrubs are (see tools/make-planting.mjs).
// The rest is made up: big trees on the greens, young ones along the verges, and borders inside the garden fences. How much of that each street gets is `greener` in places.js.
import * as T from './lib/three.js';
import * as M from './map.js';
import { place } from './places.js';
import { dug } from './water.js';
const { near, rng, inside } = M;
const GREENS = ['#5b7034', '#6d7d38', '#4f6636', '#7c8a3f', '#66763a'], AUTUMN = ['#9c7136', '#a8683a', '#b08a3c', '#8a5a34'], FLOWERS = ['#b98298', '#c9a0ac', '#9c90b4', '#d9bc6a', '#e6dcc6'];

// widens the trees already there, gives back those to add and the low growth. Nothing here throws the dice that the rest of the town is made with
export function greenery({ trees, info, seen, data, homeAt, lampAt, treeTop, built, mown, garden }) {
  const r = rng(1213), pick = a => a[r() * a.length | 0], more = [], low = [], { greens = 0, verges = 0, borders = 0 } = place.greener;
  const tuft = (x, z, k, c) => low.push({ x, y: k * .45, z, a: r() * 6.28, w: k * (1.3 + r() * .35), h: k * .86, d: k * (1.3 + r() * .35), c: new T.Color(c).multiplyScalar(.9 + r() * .22) });
  const B = 6, bins = new Map(), key = (x, z) => Math.floor(x / B) * 1000 + Math.floor(z / B), note = t => { const k = key(t.x, t.z); bins.has(k) || bins.set(k, []); bins.get(k).push(t); }, gap = (x, z) => { let d = B; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const t of bins.get(key(x + a * B, z + b * B)) || []) d = Math.min(d, Math.hypot(t.x - x, t.z - z) - t.r); return d; };
  // what must stay in the open. In front of a sign or the end of the patch that means towards the camera too
  const v = [Math.sin(M.VIEW), Math.cos(M.VIEW)], ahead = (p, d) => p ? [[p, d], [[p[0] + v[0] * 2, p[1] + v[1] * 2], d], [[p[0] + v[0] * 4, p[1] + v[1] * 4], d]] : [];
  const kept = [...ahead(info.sign, 2.2), ...ahead(info.giveWay, 1.6), ...M.gates.flatMap(g => ahead([g.x, g.z], 3)), [info.box, 2], [info.bench, 2], [M.vanAt, 7], ...info.lamps.map(p => [p, 1.4]), ...lampAt.map(p => [p, 1.2]), ...info.trampolines.map(t => [[t.x, t.z], t.R + .4]), ...(info.rails || []).flat().map(p => [p, .5]), ...(info.young || []).map(t => [[t.x, t.z], 1.2])].filter(k => k[0]);
  const walled = (x, z, m) => info.blocks.some(b => { let d = 99; const P = b.P; if (inside(P, x, z)) return true; P.forEach((p, i) => { const q = P[(i + 1) % P.length], a = q[0] - p[0], c = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * a + (z - p[1]) * c) / (a * a + c * c || 1))); d = Math.min(d, Math.hypot(p[0] + a * t - x, p[1] + c * t - z)); }); return d < m; });
  const fenced = (x, z, m) => [...info.fences, ...(info.sideLines || [])].some(([a, b, c, d]) => { const e = c - a, f = d - b, t = Math.max(0, Math.min(1, ((x - a) * e + (z - b) * f) / (e * e + f * f || 1))); return Math.hypot(a + e * t - x, b + f * t - z) < m; });
  const free = (x, z, m) => !homeAt(x, z, m) && !built(x, z, m) && !walled(x, z, m + .3) && !(info.sheds || []).some(g => Math.hypot(g.x - x, g.z - z) < Math.max(g.w, g.d) / 2 + m) && !kept.some(([p, d]) => Math.hypot(p[0] - x, p[1] - z) < d + m) && dug(x, z) < .02;
  const fits = (x, z, k, least) => { while (k > least && (homeAt(x, z, k * .6) || walled(x, z, k * .6))) k -= .1; return k; };

  // crowns as wide as the survey found them, but no wider than leaves the house beside them in the open
  const wide = new Map(seen.map(([x, z], i) => [Math.round(x * 10) * 1e5 + Math.round(z * 10), data.crowns[i]]));
  for (const t of trees) { const w = t.sp === 'x' && !t.k && wide.get(Math.round(t.x * 10) * 1e5 + Math.round(t.z * 10)); if (w) { t.was = t.r; t.r = Math.max(t.r, fits(t.x, t.z, Math.min(3.2, w * 1.05), t.r)); } note(t); }
  const add = (x, z, k, m, o = {}) => { const t = { x, z, r: k, k: 0, sp: 'x', top: treeTop(m), m, ...o }; more.push(t); note(t); return t; };
  for (const [x, z, m] of data.between) { if (near(x, z).d < .7 || !free(x, z, .35) || gap(x, z) < .35) continue; add(x, z, fits(x, z, Math.min(1.9, 1 + m * .07), .8) * (.9 + r() * .2), m); }
  info.greenTrees = []; info.verge = [];
  // big trees on the greens, fewer of them where they would stand between the camera and the way
  const way = (x, z) => { const n = near(x, z), a = x - n.px, b = z - n.pz, l = Math.hypot(a, b) || 1; return [n, (a * v[0] + b * v[1]) / l]; };
  if (greens) for (let X = M.X0 + 3; X < M.X0 + M.SX - 3; X += 3.2) for (let Z = M.Z0 + 3; Z < M.Z0 + M.SZ - 3; Z += 3.2) { const x = X + (r() - .5) * 2.6, z = Z + (r() - .5) * 2.6, k = 2.1 + r() * .8, luck = r(), m = 11 + r() * 7, sort = r(); const [n, front] = way(x, z); if (n.d < 1.3 || n.d > 24 || luck > greens * (front > .35 && n.d < 7 ? .4 : 1) || !(mown(x, z) || !garden(x, z)) || !free(x, z, .8) || homeAt(x, z, 1.7) || walled(x, z, 2.4) || fenced(x, z, .9) || gap(x, z) < k * .55 || n.d > 10 && luck > greens * .5) continue; info.greenTrees.push(add(x, z, fits(x, z, k, 1.6), m, sort < .55 ? { sp: 'o' } : sort < .7 ? { sp: 'b', r: 1.7 } : {})); }
  // young street trees on the grass beside the roads
  if (verges) for (const w of M.roads) for (const sd of [1, -1]) for (let s = 4 + r() * 4; s < w.len - 4; s += 5.5 + r() * 3) { const { x, z } = w.at(s, sd * (w.hw + 1.3 + r() * 1.8)), k = .95 + r() * .35, luck = r(), m = 4.5 + r() * 2.5; if (luck > verges || near(x, z).d < .8 || !free(x, z, .5) || homeAt(x, z, 1.7) || walled(x, z, 1.8) || fenced(x, z, .5) || gap(x, z) < 1.4) continue; info.verge.push(add(x, z, k, m, r() < .45 ? { sp: 'r' } : {})); }
  // shrubs where the survey has low growth
  for (const [x, z, m] of data.low) { const n = near(x, z).d; if (n < .7 || !free(x, z, .25) || fenced(x, z, .25)) continue; const k = Math.min(.8, .3 + m * .22), by = homeAt(x, z, 3); tuft(x + (r() - .5) * .3, z + (r() - .5) * .3, k * (.85 + r() * .3), pick(by && r() < .2 ? FLOWERS : r() < .2 ? AUTUMN : GREENS)); if (r() < .4) { const a = r() * 6.28, X = x + Math.cos(a) * k * 1.2, Z = z + Math.sin(a) * k * 1.2; if (near(X, Z).d > .7 && free(X, Z, .2) && !fenced(X, Z, .2)) tuft(X, Z, k * .55, pick(GREENS)); } }
  // borders along the inside of garden fences: the side away from the way
  if (borders) for (const [a, b, c, d] of info.fences) { const l = Math.hypot(c - a, d - b); if (l < 1) continue; for (let t = r(); t < l - .3; t += .7 + r() * 1.3) { const u = t / l, x0 = a + (c - a) * u, z0 = b + (d - b) * u, luck = r(); if (luck > borders || near(x0, z0).d > 16) continue; const nx = (d - b) / l, nz = -(c - a) / l, q = [1, -1].map(e => ({ x: x0 + nx * e * .42, z: z0 + nz * e * .42 })).sort((p, q) => near(q.x, q.z).d - near(p.x, p.z).d)[0]; if (near(q.x, q.z).d < .7 || !free(q.x, q.z, .2) || !garden(q.x, q.z)) continue; tuft(q.x, q.z, .28 + r() * .26, pick(r() < .2 ? FLOWERS : r() < .22 ? AUTUMN : GREENS)); } }
  return { more, low };
}
