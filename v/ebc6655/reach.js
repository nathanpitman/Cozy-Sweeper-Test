// Where the middle of the sweeper can be. One answer, shared by the layer in the game (area.js) and the level editor; plain sums, so it loads in Node too.
//   reach(M, solids, free)   M: map.js. solids: solid things, round { x, z, r, tag } or square { x, z, ux, uz, w, d } as in solid.js (the game's own list; saved for each street by tools/solids.mjs). free: the game's test for standing on the grass (edges.js), which Node doesn't have
// People, cats, the other sweeper and whatever is driving about are left out: they move.
import { BODY as BOX, exits } from './solid.js';
export const IN = .62, BODY = .72, ENDS = .75, NARROW = .5;   // how far inside an edge the middle is held; how wide the sweeper is to something solid, and how far before and behind its middle that is measured; a strip narrower than NARROW is a tight spot
export function reach(M, solids, free = null, grass = .5) {
  const bins = new Map(), key = (x, z) => Math.floor(x / 4) * 1000 + Math.floor(z / 4);
  for (const o of solids) { const far = o.w ? Math.hypot(o.w, o.d) + 2.5 : o.r + BODY + ENDS; for (let x = Math.floor((o.x - far) / 4); x <= Math.floor((o.x + far) / 4); x++) for (let z = Math.floor((o.z - far) / 4); z <= Math.floor((o.z + far) / 4); z++) { const k = x * 1000 + z; bins.has(k) ? bins.get(k).push(o) : bins.set(k, [o]); } }
  // the solid thing in the way of a sweeper standing here and pointing along dx, dz, or the other way; or nothing
  const blocked = (x, z, dx, dz) => (bins.get(key(x, z)) || []).find(o => o.w ? exits(x, z, Math.atan2(dx, dz), BOX, o) && exits(x, z, Math.atan2(-dx, -dz), BOX, o) : [ENDS, -ENDS].some(k => Math.hypot(x + dx * k - o.x, z + dz * k - o.z) < o.r + BODY));
  // 0: no. 1: yes. 2: only by easing on to the grass. -1: it would be on the road or path, but something solid is there
  const at = (x, z, dir) => {
    const m = M.near(x, z, M.drivable); if (!m.w || M.gates.some(g => { const a = x - g.x, b = z - g.z, f = a * g.dx + b * g.dz; return f < 1.6 && f > -4 && Math.abs(a * g.dz - b * g.dx) < g.w + 1; })) return 0;
    // where a path meets a road, or two cross, the game lets the corner be cut
    const corner = m.d > -.8 && M.near(x, z, w => w !== m.w && w.kind !== (m.w.kind === 'road' ? 'road' : '') && M.drivable(w)).d < .35, on = m.d <= (corner ? 0 : -IN); if (!on && !(free && m.d <= grass && !(m.w.kind === 'road' && Math.abs(M.kerb(x, z).d - m.d) < .25))) return 0;   // no grass behind a road's kerb
    const [dx, dz] = dir || [m.dx, m.dz]; if (blocked(x, z, dx, dz)) return on ? -1 : 0; return on ? 1 : free(x, z) ? 2 : 0;
  };
  // the strip the middle can use without leaving the road or path, across a way at distance s: how wide, and where its middle is. Anything wider than `most` counts as that
  const strip = (w, s, most = 3) => { const c = w.at(s), side = Math.min(w.hw + .8, most), N = Math.round(side / .1); let best = { wide: 0, off: 0 }, from = null; for (let i = -N; i <= N + 1; i++) { const o = i * .1, p = w.at(s, o), ok = i <= N && at(p.x, p.z, [c.dx, c.dz]) === 1; if (ok) from ??= o; else if (from !== null) { const wide = o - .1 - from + .1; if (wide > best.wide) best = { wide, off: (o - .1 + from) / 2 }; from = null; } } return best; };
  // every stretch of road or path where that strip is narrower than NARROW: { way, kind, s, to, x, z, wide, why }. The closed ends of ways are left out, where nobody can go on anyway
  const tight = () => { const out = []; for (const [kind, ways] of [['road', M.roads], ['path', M.paths], ['track', M.tracks]]) ways.forEach((w, i) => { let run = null; for (let s = 2.5; s <= w.len - 2; s += .5) {
    const e = w.at(s), held = M.held(e.x, e.z) < 2.5, t = held || s > w.len - 2.5 ? null : strip(w, s); if (t && t.wide < NARROW) { const c = w.at(s), o = [.3, .6, 1, 1.5, 2, 0].flatMap(k => [k, -k]).map(k => { const p = w.at(s, k); return blocked(p.x, p.z, c.dx, c.dz); }).find(Boolean); if (!run) out.push(run = { way: kind + i, kind, s, to: s, x: +c.x.toFixed(2), z: +c.z.toFixed(2), wide: 9, why: '' }); run.to = s; if (t.wide < run.wide) Object.assign(run, { wide: +t.wide.toFixed(2), x: +c.x.toFixed(2), z: +c.z.toFixed(2), why: o ? o.tag || 'something solid' : 'the edges' }); } else run = null; } }); return out; };
  // the sharp turns on paths and tracks, where the sweeper swings wide: { way, kind, s, x, z, turn }, turn being how many degrees it comes round within 3 units. Not a fault, only somewhere to look
  const turns = (least = 60) => { const out = []; for (const [kind, ways] of [['path', M.paths], ['track', M.tracks]]) ways.forEach((w, i) => { let best = null; for (let s = 2.5; s <= w.len - 2.5; s += .5) { const a = w.at(s - 1.5), b = w.at(s + 1.5), turn = Math.round(57.3 * Math.acos(Math.max(-1, Math.min(1, a.dx * b.dx + a.dz * b.dz)))); if (turn >= least) { if (!best || s - best.to > 1) out.push(best = { way: kind + i, kind, s, to: s, turn: 0 }); best.to = s; if (turn > best.turn) { const c = w.at(s); Object.assign(best, { s, turn, x: +c.x.toFixed(2), z: +c.z.toFixed(2) }); } } } }); for (const o of out) delete o.to; return out; };
  return { at, strip, tight, turns, blocked };
}
