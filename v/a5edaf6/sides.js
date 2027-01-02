// The rule for gates in a village (from Nathan): a gate never stands on its own. On each side of it a wall, a hedge or a fence runs on until the next opening.
// Most gates are cut into something that is on the map. Where nothing is there, or it stops short, this works out the piece that is missing: it runs along the edge of the road,
// or straight on where there is no road, and ends at a house, at the next path, drive or road, at water, or where it joins a wall that is already there.
// Made up, all of it, so it only ever goes where nothing is mapped.
import * as M from './map.js';

const STEP = .4, REACH = 60;
export const pieces = l => l.flatMap(q => q.slice(0, -2).flatMap((_, i) => i % 2 ? [] : [q.slice(i, i + 4)]));
const from = (x, z, [a, b, c, d]) => { const u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))); return [Math.hypot(a + u * t - x, b + v * t - z), a + u * t, b + v * t]; };
// the two ends of every gate: where it is, and which way leads off along the wall
export const endsOf = ({ gates = [], shut = [], fields = [], wide = 1.35 }) => [
  ...gates.map(g => ({ g, x: g.x, z: g.z, ux: g.dx, uz: g.dz, half: g.w / 2 + .05, sort: 'wall' })),
  ...shut.filter(s => ['gate', 'chain', 'stile', 'wicket'].includes(s.kind)).map((s, i) => ({ g: s, x: s.x, z: s.z, ux: s.dz, uz: -s.dx, half: s.hw + .12, sort: i % 3 === 1 ? 'hedge' : 'wall' })),
  ...fields.map(e => ({ g: e, x: e.x, z: e.z, ux: e.fz, uz: -e.fx, half: wide + .14, sort: 'rail' })),
].flatMap((o, i) => [1, -1].map(k => ({ i, g: o.g, sort: o.sort, x: o.x + o.ux * o.half * k, z: o.z + o.uz * o.half * k, ux: o.ux * k, uz: o.uz * k })));

// the lines that come within .6 of a place, or nearly, in the order they were added. They are sorted into squares, and a list that has grown since is carried on with
const SQ = 4, sorted = new WeakMap(), by = (lines, x, z) => {
  let o = sorted.get(lines); if (!o) sorted.set(lines, o = { n: 0, at: new Map() });
  for (; o.n < lines.length; o.n++) { const l = lines[o.n], q = v => Math.floor(v / SQ); for (let i = q(Math.min(l[0], l[2]) - .6); i <= q(Math.max(l[0], l[2]) + .6); i++) for (let j = q(Math.min(l[1], l[3]) - .6); j <= q(Math.max(l[1], l[3]) + .6); j++) { const k = i * 100003 + j; o.at.has(k) ? o.at.get(k).push(l) : o.at.set(k, [l]); } }
  return o.at.get(Math.floor(x / SQ) * 100003 + Math.floor(z / SQ)) || []; };
// follows whatever starts at the end of a gate. lines: [a, b, c, d, sort]. Says what it comes to: 'none' if nothing starts here, or the loose ends it leaves in the open
export function follow(e, lines, ends, stops) {
  const near = (x, z, m) => by(lines, x, z).filter(l => Math.abs(l[0] - x) < 40 && Math.abs(l[1] - z) < 40 && from(x, z, l)[0] < m), start = near(e.x, e.z, .55), seen = new Set(start), todo = [...start], loose = []; let shut = false;
  if (!start.length) return { none: true, loose };
  for (const l of todo) for (const [x, z, a, b] of [[l[0], l[1], l[2], l[3]], [l[2], l[3], l[0], l[1]]]) {
    if (Math.hypot(x - e.x, z - e.z) < .6) continue; const on = near(x, z, .4).filter(o => o !== l); for (const o of on) if (!seen.has(o)) { seen.add(o); todo.push(o); } if (on.length) continue;
    const L = Math.hypot(x - a, z - b) || 1, ux = (x - a) / L, uz = (z - b) / L; if (ends.some(o => o !== e && Math.hypot(o.x - x, o.z - z) < .6) || stops(x, z, .55) || stops(x + ux * .5, z + uz * .5, .3)) shut = true; else loose.push({ x, z, ux, uz, sort: l[4], l, d: Math.hypot(x - e.x, z - e.z) }); }
  return { shut: shut || !loose.length, loose: loose.sort((a, b) => a.d - b.d) };
}
// a line from here along the edge of the road, up to whatever comes next. own: the piece it carries on from
export function walk(e, lines, ends, stops, own, reach) {
  const way = (x, z) => M.near(x, z, M.drivable), q0 = way(e.x, e.z), along = !reach && q0.w && q0.d < 4 && Math.abs(q0.dx * e.ux + q0.dz * e.uz) > .5, from_ = Math.max(.3, q0.d); let keep = from_, was = 9, x = e.x, z = e.z, ux = e.ux, uz = e.uz; const out = [[x, z]];
  for (let s = 0; s < (reach || (along ? REACH : 14)); s += STEP) {
    if (along) { const q = way(x, z), k = Math.sign(q.dx * ux + q.dz * uz) || 1, l = Math.hypot(x - q.px, z - q.pz) || 1, by = Math.max(-.5, Math.min(.5, (keep - q.d) * .6)); if (q.d > 4 || k * (q.dx * ux + q.dz * uz) < .6) return { line: out, to: 'corner' }; const a = q.dx * k + (x - q.px) / l * by, b = q.dz * k + (z - q.pz) / l * by, m = Math.hypot(a, b); ux = a / m; uz = b / m; }
    let X = x + ux * STEP, Z = z + uz * STEP; const q = way(X, Z), l = Math.hypot(X - q.px, Z - q.pz) || 1; if (along && stops.walked(X, Z)) for (let i = 1; i < 16; i++) { const a = X + (X - q.px) / l * .1 * i, b = Z + (Z - q.pz) / l * .1 * i; if (!stops.walked(a, b)) { keep = Math.max(keep, way(a, b).d); X = a; Z = b; break; } }   // round the back of a pavement
    // join a wall that comes close, where it is closest
    const hit = lines.filter(l => l !== own && Math.abs(l[0] - X) < 40 && Math.abs(l[1] - Z) < 40).map(l => from(X, Z, l)).filter(h => h[0] < 2.6 && (h[1] - e.x) * e.ux + (h[2] - e.z) * e.uz > -.2 && !stops((X + h[1]) / 2, (Z + h[2]) / 2, .1, true)).sort((a, b) => a[0] - b[0])[0];
    if (hit && (s > .5 || !own) && (hit[0] < .55 || hit[0] > was - .02)) { out.push([hit[1], hit[2]]); return { line: out, to: 'wall' }; } was = hit ? hit[0] : 9;
    const gate = ends.find(o => o !== e && o.g !== e.g && Math.hypot(o.x - X, o.z - Z) < .7); if (gate) { out.push([gate.x, gate.z]); return { line: out, to: 'gate' }; }
    const why = stops(X, Z, .12, s < .8); if (why) { if (why === 'house') out.push([X, Z]); else if (hit && hit[0] < 1.8) { out.push([hit[1], hit[2]]); return { line: out, to: 'wall' }; } return { line: out, to: why }; }
    x = X; z = Z; out.push([x, z]); }
  return { line: out, to: '' };
}
// every piece that is missing: [line, sort, what it comes to]
export function missing(o, lines, stops) {
  const all = [...lines], ends = endsOf(o), out = [], add = (e, w, sort) => { const l = w.line; if (l.length < 2) return; let p = [l[0]]; for (let i = 3; i < l.length - 1; i += 3) p.push(l[i]); p.push(l.at(-1)); p = p.map(([x, z]) => { const q = M.near(x, z, M.drivable), l = Math.hypot(x - q.px, z - q.pz) || 1, k = q.w && q.d < .28 ? .28 - q.d : 0; return [x + (x - q.px) / l * k, z + (z - q.pz) / l * k]; }).flat(); out.push([p, sort, w.to]); for (const q of pieces([p])) all.push([...q, sort]); };
  for (let n = -1, i = 0; n < out.length && i < 4; i++) { n = out.length; for (const e of ends) { const f = follow(e, all, ends, stops); if (f.none) { add(e, walk(e, all, ends, stops), e.sort); continue; } 
    for (const t of f.shut ? f.loose : f.loose.slice(1)) { if (t.d > 16) continue; const w = walk(t, all, ends, stops, t.l, 3.6); if (w.to === 'house' || w.to === 'wall') add(t, w, t.sort); } if (f.shut) continue;   // close a gap beside a house
    const t = f.loose[0], w = walk(t, all, ends, stops, t.l); if (w.to) add(t, w, t.sort); } }   // again, because a piece may join a wall that stops short itself
  return { out, ends };
}
// the same line a little further from the road
export const behind = (l, d) => l.flatMap((_, i) => { if (i % 2) return []; const x = l[i], z = l[i + 1], q = M.near(x, z), k = Math.hypot(x - q.px, z - q.pz) || 1; return q.w && q.d < 4 ? [x + (x - q.px) / k * d, z + (z - q.pz) / k * d] : [x, z]; });
