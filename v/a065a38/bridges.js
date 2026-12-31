// Small stone bridges where a path or a track goes over a stream: a low arch each side with its ring of cut stones, and a floor of setts or flagstones that carries the
// path across. A track gets walls to lean on, with a post at each end; a front path only a kerb of stones on edge. Everything is measured from the ground as it was
// before the stream was dug, so the floor is always level with the path.
import * as T from './lib/three.js';
import * as M from './map.js';
import { rise } from './ground.js';
import { G, TR } from './gfx.js';
import { DRY, COPE } from './detail.js';
const LIME = '#b3aa95';
// one side of a bridge, seen from the stream: t runs along the path from a to b, with an arch over the water round c. top: how high it stands there
function side(a, b, c, half, spring, crown, foot, top, thick) {
  const p = [], n = [], idx = [], quad = (vs, nn) => { const i = p.length / 3; for (const v of vs) { p.push(...v); n.push(...nn); } idx.push(i, i + 1, i + 2, i, i + 2, i + 3); }, h = thick / 2;
  const under = t => Math.abs(t - c) < half ? spring + (crown - spring) * Math.sqrt(1 - ((t - c) / half) ** 2) : null, cuts = [a, b]; for (let t = a + .3; t < b - .1; t += .3) if (Math.abs(t - c) > half + .08) cuts.push(t); for (let i = 0; i <= 14; i++) { const t = c - half * Math.cos(i / 14 * Math.PI); if (t > a && t < b) cuts.push(t); } cuts.sort((x, y) => x - y);
  for (let i = 1; i < cuts.length; i++) { const u = cuts[i - 1], v = cuts[i], open = under((u + v) / 2) !== null, lo = t => open ? under(t) ?? spring : foot, U = [lo(u), top(u)], V = [lo(v), top(v)];
    quad([[h, U[0], v], [h, U[0], u], [h, U[1], u], [h, V[1], v]].map((q, k) => k ? q : [h, V[0], v]), [1, 0, 0]); quad([[-h, U[0], u], [-h, V[0], v], [-h, V[1], v], [-h, U[1], u]], [-1, 0, 0]); quad([[-h, U[1], u], [-h, V[1], v], [h, V[1], v], [h, U[1], u]], [0, 1, 0]);
    if (open) quad([[-h, U[0], u], [h, U[0], u], [h, V[0], v], [-h, V[0], v]], [0, -1, 0]); }
  for (const [t, d] of [[c - half, 1], [c + half, -1]]) if (t > a && t < b) quad(d > 0 ? [[-h, foot, t], [-h, spring, t], [h, spring, t], [h, foot, t]] : [[h, foot, t], [h, spring, t], [-h, spring, t], [-h, foot, t]], [0, 0, d]);
  for (const [t, d] of [[a, -1], [b, 1]]) quad(d > 0 ? [[-h, foot, t], [h, foot, t], [h, top(t), t], [-h, top(t), t]] : [[h, foot, t], [-h, foot, t], [-h, top(t), t], [h, top(t), t]], [0, 0, d]);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setIndex(idx); return g;
}
// at: a spot in mid-stream, d: which way the path goes, hw: half its width, flow: which way the stream goes, level: the height of the water, track: is it one the sweeper drives, ends: how far the path goes on each way.
// dug and homeAt say where the bank ends and where a house stands. Gives where it lies, for the leaves and the checks
export function bridge({ solid, X, at: [x, z], d: [dx, dz], hw, flow, level, track, ends = [-9, 9], dug, homeAt }) {
  const r = M.rng(Math.round(x * 31 + z * 17 + 9000)), m = TR(x, 0, z, Math.atan2(dx, dz)), g = (u, t) => [x + dz * u + dx * t, z - dx * u + dz * t], put = (geo, t, c) => solid.add(geo, m.clone().multiply(t), c), tint = (c, k = .16) => new T.Color(c).multiplyScalar(1 - k / 2 + r() * k);
  const reach = e => { let t = 0; while (t < 6 && t < e * ends[e > 0 ? 1 : 0] && [-hw, 0, hw].some(u => dug(...g(u, e * t)) > .012) && !homeAt(...g(0, e * (t + .1)), .02)) t += .1; return e * (t + .12); }, a = reach(-1), b = reach(1), L = b - a;
  const cross = Math.max(.45, Math.abs(dx * flow[1] - dz * flow[0])), slant = (dx * flow[0] + dz * flow[1]) / ((dz * flow[0] - dx * flow[1]) || 1), W = hw + (track ? .3 : .12), thick = track ? .3 : .24, wet = level - rise(x, z), spring = wet + .06, crown = -.2, half = Math.min(.92 / cross, L / 2 - .25), foot = wet - .6;
  const tall = track ? t => .4 + .16 * (1 - ((t - (a + b) / 2) / (L / 2)) ** 2) : () => .05;
  X.at(m, null);
  const [a0, b0] = [a, b], off = (s, t) => M.near(...g(s * W, t), w => w.kind !== 'track').d > .5;   // a wall stops short of a road
  for (const s of [-1, 1]) { let a = a0, b = b0; if (track) { while (a < -1 && !off(s, a)) a += .1; while (b > 1 && !off(s, b)) b -= .1; } const L = b - a, c = Math.max(a + half + .2, Math.min(b - half - .2, Math.max(-1, Math.min(1, slant * s * W)))); X.add(side(a, b, c, half, spring, crown, foot, tall, thick), TR(s * W, 0, 0), tint(LIME, .1), DRY);
    for (let i = 0; i < 9; i++) { const q = (i + .5) / 9 * Math.PI, t = c - Math.cos(q) * (half + .07), y = spring + Math.sin(q) * (crown - spring + .07); put(G.box, TR(s * W, y, t, 0, thick + .07, .2, half * 3.1 / 9 * (.6 + .4 * Math.sin(q)), Math.atan2(-Math.cos(q) * (crown - spring), Math.sin(q) * half)), tint('#c9bfa8')); }   // the ring of cut stones
    const n = Math.max(3, Math.round(L / (track ? .42 : .34))); for (let i = 0; i < n; i++) { const t = a + (i + .5) / n * L, col = r() < .2 ? tint('#a5a07c') : tint(track ? '#bdb39c' : '#b7ad98', .24); if (track) put(G.box, TR(s * W, tall(t) + .05, t, (r() - .5) * .05, thick + .1, .13 + r() * .04, L / n - .02, 0, (r() - .5) * .05), col); else put(G.box, TR(s * W, .1, t, (r() - .5) * .08, thick - .02, .17 + r() * .05, L / n - .025, 0, (r() - .5) * .08), col); }
    if (track) for (const t of [a, b]) { X.add(G.box, TR(s * W, .02, t, 0, .42, 1.2, .42), tint(LIME, .1), DRY); put(G.box, TR(s * W, .66, t, 0, .52, .09, .52), tint('#c4baa3')); put(G.cone, TR(s * W, .79, t, Math.PI / 4, .5, .17, .5), tint('#b9af99')); } }
  // the floor: a bed of mortar with the stones set in it, paler and barer where wheels go
  const base = Math.ceil(L / .4); for (let i = 0; i < base; i++) put(G.box, TR(0, -.075, a + (i + .5) / base * L, 0, W * 2, .17, L / base + .005), '#857d6d');
  for (let t = a; t < b - .04;) { const l = Math.min(b - t, track ? .24 + r() * .08 : .4 + r() * .22); for (let u = -W + thick / 2; u < W - thick / 2 - .03;) { let w = track ? .24 + r() * .2 : .42 + r() * .4; const left = W - thick / 2 - u; if (left - w < .18) w = left; const mid = u + w / 2, rut = track && Math.abs(Math.abs(mid) - hw * .44) < .24; put(G.box, TR(mid, .012, t + l / 2, (r() - .5) * .04, w - .028, .05 + r() * .008, l - .028), track ? rut ? tint('#cfc6b3', .12) : r() < .3 ? tint('#9f9a7a', .16) : tint('#a89f8a', .2) : tint(r() < .12 ? '#aaa388' : '#b9ae99', .2)); u += w; } t += l; }
  return { x, z, dx, dz, hw: W, a, b, track: !!track };
}
