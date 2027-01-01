// Timber garden fences: upright boards between posts (from Nathan), with the tops of the boards showing, as on the real ones in reference/quintilis/09.
// Each panel is level and sits a little way into the ground, so a fence steps up and down with a slope, panel by panel, and never hovers over it (from Nathan).
// The boards are worked out in the shader (mats.house in gfx.js), so a panel is one box and a post another. Which timber and posts a garden has is made up.
import { G, TR } from './gfx.js';
import { PLAIN, FENCE } from './detail.js';
import { rise } from './ground.js';

const TIMBER = ['#94704f', '#8a6c50', '#96826a', '#7f5f47', '#8f7a60'], CONCRETE = '#a8a294', BOARD = .15, DIG = .1;   // BOARD: how wide one is, about. DIG: how far into the ground the lowest corner goes
// Call run for each straight piece from a to b, then posts once. n: which garden it belongs to, so that all its sides match
export function fencing(X) {
  const b = X.b, panels = [], posts = new Map(), key = (i, j) => i + ',' + j;
  // one post wherever panels meet, also where two fences do, as tall as the tallest panel there and as deep as the deepest
  const post = (x, z, ry, top, foot, c) => { const i = Math.round(x / .3), j = Math.round(z / .3); for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) { const o = posts.get(key(i + p, j + q)); if (o && Math.hypot(o.x - x, o.z - z) < .16) { o.top = Math.max(o.top, top); o.foot = Math.min(o.foot, foot); return; } } posts.set(key(i, j), { x, z, ry, top, foot, c }); };
  return { panels,                                                 // where each panel is, and how high its foot and its top are
    run([x0, z0], [x1, z1], n, { high = 1, panel = 2, colour, concrete = n * 7 % 10 < 3 } = {}) {
      const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz); if (l < .1) return; const was = b.flat, ry = Math.atan2(dx, dz), N = Math.ceil(l / panel), w = l / N, c = colour || TIMBER[n * 3 % TIMBER.length];
      b.along = Math.max(1, Math.round(w / BOARD));
      for (let k = 0; k < N; k++) {
        const g = [0, .25, .5, .75, 1].map(u => rise(x0 + dx * (k + u) / N, z0 + dz * (k + u) / N)), low = Math.min(...g), mid = (low + Math.max(...g)) / 2, foot = low - mid - DIG, x = x0 + dx * (k + .5) / N, z = z0 + dz * (k + .5) / N;
        b.flat = mid; b.det = [FENCE + (n * 13 + k * 5 + Math.round(Math.abs(x0) * 3)) % 200, 99]; b.add(G.box, TR(x, (high + foot) / 2, z, ry, .05, high - foot, w), c);
        for (const u of [0, 1]) post(x0 + dx * (k + u) / N, z0 + dz * (k + u) / N, ry, mid + high + .04, mid + foot, concrete ? CONCRETE : c); panels.push([x, z, dx / l * w / 2, dz / l * w / 2, mid + foot, mid + high]);
      }
      b.along = 0; b.det = [PLAIN, 99]; b.flat = was;
    },
    posts() { const was = b.flat; b.det = [PLAIN, 99]; for (const { x, z, ry, top, foot, c } of posts.values()) { const g = rise(x, z); b.flat = g; b.add(G.box, TR(x, (top + foot) / 2 - g, z, ry, .13, top - foot, .12), c); } b.flat = was; },
  };
}

// Homes with no plot on the map get a fence of their own round the back. `spare` is what is left of those once every stretch beside a fence that is already there is taken out, since two gardens share one fence (from Nathan).
// What is left is run on to the fence it was going to meet, so the garden stays closed. lines: [x0, z0, x1, z1] each
export function spare(loose, laid, close = .7) {
  const all = [...laid], out = [], dir = ([a, b, c, d]) => { const l = Math.hypot(c - a, d - b); return [(c - a) / l, (d - b) / l, l]; };
  for (const s of loose) {
    const [ux, uz, l] = dir(s), at = t => [s[0] + ux * t, s[1] + uz * t], by = all.filter(o => { const [vx, vz, m] = dir(o); return m > .1 && Math.abs(ux * vx + uz * vz) > .9; });
    const shared = (x, z) => by.some(o => { const [vx, vz, m] = dir(o), q = (x - o[0]) * vx + (z - o[1]) * vz; return q > -.1 && q < m + .1 && Math.abs((x - o[0]) * vz - (z - o[1]) * vx) < close; }), N = Math.ceil(l / .1);
    // how far past t, going the way of e, the next fence across it is
    const meet = (t, e) => { const [x, z] = at(t); let best = 0, near = 1; for (const o of all) { const [vx, vz, m] = dir(o), k = (ux * vz - uz * vx) * e; if (m < .1 || Math.abs(k) < .4) continue; const g = ((o[0] - x) * vz - (o[1] - z) * vx) / k, q = (x + ux * e * g - o[0]) * vx + (z + uz * e * g - o[1]) * vz; if (g >= 0 && g < near && q > -.1 && q < m + .1) { near = g; best = g; } } return best; };
    const kept = []; for (let i = 0, from = -1; i <= N; i++) { const free = i < N && !shared(...at((i + .5) * l / N)); if (free && from < 0) from = i; if (!free && from >= 0) { if ((i - from) * l / N > .6) kept.push([from * l / N, i * l / N]); from = -1; } }
    for (const [a, b] of kept) out.push([...at(a - meet(a, -1)), ...at(b + meet(b, 1))]); all.push(...out.slice(out.length - kept.length));
  }
  return out;
}
