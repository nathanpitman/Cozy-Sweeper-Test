import * as T from './lib/three.js';
import * as M from './map.js';
import * as homesQ from './houses.js';
import * as homesH from './holbeck/houses.js';
import * as homesT from './tawnyowl/houses.js';
import * as homesP from './parwich/houses.js';
import * as greenQ from './green.js';
import * as greenH from './holbeck/green.js';
import * as greenT from './tawnyowl/green.js';
import * as greenP from './parwich/green.js';
import * as tallQ from './heights.js';
import * as tallH from './holbeck/heights.js';
import * as tallT from './tawnyowl/heights.js';
import * as tallP from './parwich/heights.js';
import * as plantP from './parwich/planting.js';
import * as drainsQ from './drains.js';
import * as drainsH from './holbeck/drains.js';
import * as drainsT from './tawnyowl/drains.js';
import * as drainsP from './parwich/drains.js';
import { sheltered, flows, dips } from './life.js';
import { tyres } from './tyres.js';
import { rise as up, drape, sheet } from './ground.js';
import { Builder, BRICK, TILE, FELT, storeys, columns, afar } from './detail.js';
import { Batch, G, TR, U, mats, ribbon, canopyGeo } from './gfx.js';
import * as V from './village.js';
import { landmark, inn } from './landmarks.js';
import * as Water from './water.js';
import { Grove } from './grove.js';
import { car, paint, shade, looks } from './cars.js';
const { near, inWood, inside, rng, place, streets, village } = M;
const [{ homes, parts, plots, fences, drives, garages = [], landmarks = [], props = [] }, green, tall, { drains, covers, salt }] = { quintilis: [homesQ, greenQ, tallQ, drainsQ], holbeck: [homesH, greenH, tallH, drainsH], tawnyowl: [homesT, greenT, tallT, drainsT], parwich: [homesP, greenP, tallP, drainsP] }[place.id];

export { car, paint, shade, looks };
const label = (text, w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h, text); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
export function nameplate(x, z, ry) {
  const g = new T.Group(), b = new Batch(); b.add(G.box, TR(-1.05, .5, -.06, 0, .1, 1, .1), '#3a3733'); b.add(G.box, TR(1.05, .5, -.06, 0, .1, 1, .1), '#3a3733'); g.add(b.mesh());
  const tx = label(place.name.toUpperCase(), 512, 128, (c, w, h, t) => { c.fillStyle = '#f7f4ea'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1b1b1b'; c.lineWidth = 8; c.strokeRect(9, 9, w - 18, h - 18); c.fillStyle = '#1b1b1b'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 74px Overpass, "Arial Narrow", Arial, sans-serif'; c.fillText(t, w / 2, h / 2 + 5, w - 60); });
  const p = new T.Mesh(new T.PlaneGeometry(2.7, .675), new T.MeshLambertMaterial({ map: tx, side: T.DoubleSide })); p.position.y = .82; p.castShadow = true; g.add(p); g.position.set(x, up(x, z), z); g.rotation.y = ry; return g;
}

export function build(scene) {
  const r = rng(1859), pick = a => a[r() * a.length | 0], solid = new Batch(44, true, true, true), win = new Batch(44, false, true, true), info = { chimneys: [], lamps: [], views: [], swing: null };
  // ---------- trees: surveyed ones first, then fill woodland and the edges of the map
  const rings = l => l.map(rs => { const o = rs.map(a => { const p = []; for (let i = 0; i < a.length; i += 2) p.push([a[i], a[i + 1]]); return p; }); const xs = o[0].map(p => p[0]), zs = o[0].map(p => p[1]); return { o, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }; }), within = (l, x, z) => l.some(g => x > g.x0 && x < g.x1 && z > g.z0 && z < g.z1 && g.o.reduce((a, p) => a !== inside(p, x, z), false)), lawns = rings([...green.grass, ...streets.verges]), paved = rings(streets.paved), copses = rings(green.copses), borders = rings(green.shrubs), hedges = rings(green.hedges), mown = (x, z) => within(lawns, x, z) && !within(copses, x, z), lampAt = [];
  const trees = [], add = (x, z, rad, kind) => { if (Math.abs(x) > (village ? 300 : 250) || near(x, z).d < .75 || within(paved, x, z)) return; for (const t of trees) if ((t.x - x) ** 2 + (t.z - z) ** 2 < (kind ? 6 : (t.r + rad) * .8)) return; trees.push({ x, z, r: rad, k: kind || 0 }); };
  const size = { p: 1.7, c: 1.5, b: 1.45, o: 2.3, r: 1.25, g: 1.9 };
  // measured heights (see heights.js). Homes keep their true proportions; trees over 6 m are pressed down, so the tallest don't hide the street
  const treeTop = m => m < 6 ? Math.max(2.6, m * .86) : 5.16 + (m - 6) * .4;
  for (const [i, [x, z, sp]] of green.trees.entries()) { const m_ = tall.councilTops[i] || 4; const n = near(x, z), m = n.w && n.d < .45 ? n.w.hw + .6 : 0, l = Math.hypot(x - n.px, z - n.pz) || 1, tx = m ? n.px + (x - n.px) / l * m : x, tz = m ? n.pz + (z - n.pz) / l * m : z; if (trees.some(t => Math.hypot(t.x - tx, t.z - tz) < .7)) continue; trees.push({ x: tx, z: tz, r: size[sp] * (.85 + r() * .25) * Math.min(1.25, .62 + m_ * .032), k: sp === 'c' ? 1 : 0, sp, top: treeTop(m_), m: m_ }); }   // none in this version
  info.council = trees.length;
  for (const [x, z, m] of tall.others) {                      // and every other tree the survey can see, with a crown that fits between its neighbours
    const n = near(x, z), g = n.w && n.d < .45 ? n.w.hw + .6 : 0, l = Math.hypot(x - n.px, z - n.pz) || 1, tx = g ? n.px + (x - n.px) / l * g : x, tz = g ? n.pz + (z - n.pz) / l * g : z; let gap = 9; for (const o of tall.others) if (o[0] !== x || o[1] !== z) gap = Math.min(gap, Math.hypot(o[0] - x, o[1] - z));
    if (within(paved, tx, tz)) continue; trees.push({ x: tx, z: tz, r: Math.max(.75, Math.min(gap * .68, .75 + m * .105)) * (.92 + r() * .16), k: m > 6 && (within(copses, x, z) || M.woods.some(p => inside(p, x, z))) && r() < .16 ? 1 : 0, sp: 'x', top: treeTop(m), m });
  }
  if (village) for (let i = trees.length - 1; i >= 0; i--) if ([...village.bowls, ...village.tennis].some(q => inside([[q[0], q[1]], [q[2], q[3]], [q[4], q[5]], [q[6], q[7]]], trees[i].x, trees[i].z))) trees.splice(i, 1);
  const surveyed = trees.length;
  const isPlay = (x, z) => inside(M.playArea, x, z);
  for (let i = trees.length - 1; i >= 0; i--) if (isPlay(trees[i].x, trees[i].z)) trees.splice(i, 1);

  // every pane carries the moment its light comes on, the same for all the panes of a window (see mats.glass)
  let room = 0, rooms = 0; { const put = win.add.bind(win); win.add = (g, m, c) => { const e = m.elements, n = room || Math.round(e[12] * 13 + e[13] * 37 + e[14] * 29); win.det = [1 + (Math.imul(n, 7919) >>> 3) % 100, e[13] + e[5] / 2]; put(g, m, c); }; }
  // ---------- houses, standing on their real outlines and plots (see houses.js). Colours, windows and planting are made up.
  const inHome = (h, x, z, m) => { const a = x - h.x, b = z - h.z; return Math.abs(a * h.dx + b * h.dz) < h.d / 2 + m && Math.abs(a * h.dz - b * h.dx) < h.w / 2 + m; };
  const houses = homes.map(([x, z, dx, dz, w, d, b, k, row, ridge, pl]) => ({ x, z, dx, dz, w, d, b, k, row, ridge, pl })), hBins = new Map();
  houses.forEach(h => h.parts = []); parts.forEach(([i, x, z, w, d, big], k) => { const h = houses[i], a = x - h.x, b = z - h.z; h.parts.push({ of: h, x, z, w, d, dx: h.dx, dz: h.dz, big, a: a * h.dz - b * h.dx, b: a * h.dx + b * h.dz, top: tall.partTops[k] }); });
  const sheds = garages.map(([x, z, dx, dz, w, d, m]) => ({ x, z, dx, dz, w, d, top: Math.max(1.9, m * .86) })); info.sheds = sheds;
  [...houses.flatMap(h => [h, ...h.parts]), ...sheds].forEach(h => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = (Math.floor(h.x / 12) + i) * 1000 + Math.floor(h.z / 12) + j; hBins.has(k) || hBins.set(k, []); hBins.get(k).push(h); } });
  // the school, the community centre and the shop (see landmarks in houses.js)
  const blocks = landmarks.map(([kind, top, p, tri]) => { const P = []; for (let i = 0; i < p.length; i += 2) P.push([p[i], p[i + 1]]); const xs = P.map(q => q[0]), zs = P.map(q => q[1]); return { kind, top: top * .86, P, tri, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }; }); info.blocks = blocks;
  const inBlock = (x, z, m) => blocks.some(b => x > b.x0 - m && x < b.x1 + m && z > b.z0 - m && z < b.z1 + m && (inside(b.P, x, z) || (m > 0 && [0, 1, 2, 3, 4, 5, 6, 7].some(k => inside(b.P, x + Math.cos(k * .785) * m, z + Math.sin(k * .785) * m)))));
  const homeAt = (x, z, m, skip) => inBlock(x, z, m) || (hBins.get(Math.floor(x / 12) * 1000 + Math.floor(z / 12)) || []).some(h => h !== skip && !(skip && h.of === skip) && inHome(h, x, z, m));
  const clear = (x, z, h) => { const n = near(x, z); return n.d > (n.w && n.w.kind === 'road' ? .3 : n.w && n.w.kind === 'outer' ? 1.45 : .45) && !homeAt(x, z, .12, h) && !isPlay(x, z) && !within(paved, x, z) && !M.stream.pts.some(p => Math.abs(p[0] - x) < 1.2 && Math.abs(p[1] - z) < 1.2); };
  const land = plots.map(p => { const o = []; for (let i = 0; i < p.length; i += 2) o.push([p[i], p[i + 1]]); return o; }), own = (h, x, z) => h.pl < 0 || inside(land[h.pl], x, z), foreign = (h, x, z) => land.some((p, i) => i !== h.pl && Math.abs(p[0][0] - x) < 40 && Math.abs(p[0][1] - z) < 40 && inside(p, x, z));
  // Quintilis is drawn after photographs of its houses: buff and brown brick, brown roofs, red tiles or white boards upstairs and round the ends, and flat garage roofs edged in white
  const quin = place.id === 'quintilis', styles = village ? V.styles : quin ? [{ wall: '#a07c5c', trim: '#dcd8cc', roof: '#6b5046' }, { wall: '#ab8763', trim: '#e2ddd0', roof: '#5c4640' }, { wall: '#94725a', trim: '#d8d6cd', roof: '#75594b' }, { wall: '#a8735a', trim: '#dfe0da', roof: '#5f4d45' }] : [{ wall: '#a3705a', trim: '#e8dfcd', roof: '#6b5046' }, { wall: '#b58a68', trim: '#f0e8d8', roof: '#5c4640' }, { wall: '#c6a681', trim: '#efe7d6', roof: '#7b5747' }, { wall: '#96685a', trim: '#dfe3dc', roof: '#54484a' }];
  const doors = village ? V.doors : ['#2f5d50', '#8d2f2f', '#2d4a6b', '#d6a23c', '#e7e1d2', '#5b3b5e'], bins = ['#3d7a3f', '#2f5f93', '#6b4a33', '#33383a'];
  for (let i = trees.length - 1; i >= 0; i--) { const t = trees[i]; if (t.sp && !homeAt(t.x, t.z, .25)) { while (t.r > .8 && homeAt(t.x, t.z, .3 + t.r * .4)) t.r -= .1; continue; } if (homeAt(t.x, t.z, .4 + t.r * .35)) trees.splice(i, 1); }
  // every home near Quintilis has a drive from its wall to the road (worked out in tools/make-houses.mjs)
  const lots = drives.map(([i, x0, z0, x1, z1, hw]) => { const l = Math.hypot(x1 - x0, z1 - z0); return { i, x0, z0, l, hw, dx: (x1 - x0) / l, dz: (z1 - z0) / l }; }), driveOf = new Map(lots.map(d => [d.i, d])), onDrive = (x, z, m = 0) => lots.some(d => { const a = x - d.x0, b = z - d.z0, t = a * d.dx + b * d.dz; return t > -m && t < d.l && Math.abs(a * d.dz - b * d.dx) < d.hw + m; });
  for (let i = trees.length - 1; i >= 0; i--) if ((!trees[i].sp || trees[i].sp === 'x') && onDrive(trees[i].x, trees[i].z, .35)) trees.splice(i, 1);
  // front paths run on until their whole width meets something hard: pavement, kerb, footpath or drive. Paving lies just under those, so an overlap never shows
  const tarred = rings(streets.others), hard = (x, z) => near(x, z).d < .05 || within(paved, x, z) || within(tarred, x, z), strips = [];
  const strip = (x0, z0, x1, z1, hw, c, y) => { const l = Math.hypot(x1 - x0, z1 - z0); if (l < .1) return; const dx = (x1 - x0) / l, dz = (z1 - z0) / l; paving.add(G.box, TR((x0 + x1) / 2, y, (z0 + z1) / 2, Math.atan2(dx, dz), hw * 2, .012, l), c); strips.push({ x0, z0, l, hw, dx, dz, y }); };
  const paveTo = (x, z, dx, dz, hw, max, stop) => { for (let t = .2; t < max; t += .15) { let n = 0; for (const k of [-1, 0, 1]) { const a = x + dx * t + dz * k * hw, b = z + dz * t - dx * k * hw; if (hard(a, b)) n++; else if (stop(a, b)) return 0; } if (n === 3) return t + .1; } return 0; };
  const paving = new Batch(60), parked = [], yard = []; info.plots = []; info.fronts = []; info.bases = [];
  const X = new Builder(44);                                    // walls, roofs, windows and doors (see detail.js)
  // the pub and the cottage on its end are drawn whole, from what they really look like (see inn in landmarks.js). What the loop below makes up for them goes into a set that is never shown, so all that comes after stays the same
  const build = X, unseen = new Builder(44), special = new Set(); if (village) { const [, px, pz] = village.spots.find(s => s[0] === 'pub'), far = h => Math.hypot(h.x - px, h.z - pz), first = houses.filter(h => h.w * h.d > 13).reduce((a, b) => far(b) < far(a) ? b : a); special.add(first); houses.forEach(h => { if (h !== first && first.parts.some(p => Math.hypot(p.x - h.x, p.z - h.z) < 4)) special.add(h); }); inn(first, { X, win, info, scene, label }); }
  const pick2 = (r, a) => a[r() * a.length | 0];
  // walls up to the eaves and the roof above them, from the measured height of the ridge
  const small = h => h.w < (place.narrow || 3.3) || h.d < 2.6 || h.w * h.d < 13, wallsOf = (h, i) => { const garage = small(h), top = tall.homeTops[i] ? Math.max(garage ? 2.4 : 5.4, Math.min(garage ? 4.4 : place.tallest, tall.homeTops[i])) * .86 : garage ? 2.7 : 5.5, rise = Math.min(garage ? .9 : 2.3, top - (garage ? 1.95 : 3.3), (h.ridge ? h.d : h.w) * (garage ? .22 : .33)); return [top, rise, top - rise]; };
  // joined houses about as high as each other have their windows at one height
  const rows = new Map(); houses.forEach((h, i) => { if (!small(h)) rows.has(h.b) ? rows.get(h.b).push(wallsOf(h, i)[2]) : rows.set(h.b, [wallsOf(h, i)[2]]); }); const level = (h, hh) => { const l = [...rows.get(h.b)].sort((a, b) => a - b); let low = l[0]; for (const e of l) { if (e > hh + 1e-6) break; if (e - low > .55) low = e; } return low; };
  // Quintilis (from Nathan): half the houses have red tiles upstairs and half white boards. Joined houses match, and each building in turn takes whichever has fewer so far
  const tops = new Map(), dressed = { tiles: 0, boards: 0 }; if (quin) rows.forEach((l, b) => { const c = dressed.boards < dressed.tiles ? 'boards' : 'tiles'; tops.set(b, c); dressed[c] += l.length; }); info.dressed = dressed;
  const clipped = info.clipped = [];                            // garden hedges, clipped but leafy: a row of small tufts, left out where a path or drive runs through. Each is [x, z, height of its middle, half its width, half its height, colour]
  info.windows = [];                                              // for tools/check-windows.mjs, seven numbers each: house, wall (1 front, 0 back, others the sides), extension, along the wall, middle, width, height
  // homes never seen close to are made simpler. Parking bays and garage yards count as places to be, but only by the streets that are swept
  const go = [...M.roads, ...M.paths, ...M.tracks].flatMap(w => w.pts), away = afar([...go, ...[...(streets.bays || []), ...garages].filter(([x, z]) => go.some(p => Math.hypot(p[0] - x, p[1] - z) < 32)), M.vanAt], M.VIEW); info.away = [];
  houses.forEach((h, i) => {
    const far = away(h.x, h.z, Math.hypot(h.w, h.d) / 2); if (far) info.away.push(i);
    const shown = !special.has(h), X = shown ? build : unseen;
    const m = TR(h.x, 0, h.z, Math.atan2(h.dx, h.dz)), A = (g, t, c) => solid.add(g, m.clone().multiply(t), c), W = (t, c) => shown && win.add(G.box, m.clone().multiply(t), c), { wall, trim, roof } = styles[(h.b * 7) % 4], w = h.w, f = h.d / 2, garage = small(h);
    const at = (a, b) => [h.x + h.dz * a + h.dx * b, h.z - h.dx * a + h.dz * b];                                                     // house-relative to map
    // how far the walls come forward (dir 1) or back (dir -1) anywhere between two places across the house, extensions included
    const wallAt = (a0, a1, dir) => h.parts.reduce((m, p) => p.a - p.w / 2 < Math.max(a0, a1) && p.a + p.w / 2 > Math.min(a0, a1) ? Math.max(m, dir * p.b + p.d / 2) : m, f);
    const reach = (a0, a1, dir, max) => { const f = wallAt(a0, a1, dir); let t = .3; for (; t < max; t += .25) for (let q = 0; q <= 4; q++) { const [x, z] = at(a0 + (a1 - a0) * q / 4, dir * (f + t)); if (!clear(x, z, h) || (dir < 0 ? !own(h, x, z) : foreign(h, x, z))) return Math.max(0, t - .3); } return max; };   // open ground before a path, road or neighbour
    // a house stands level, at the height of the ground by its front door, on footings that reach down wherever the hill falls away
    const base = up(...at(0, f + .3)), dig = [h, ...h.parts].map(p => { const [a, b] = p === h ? [0, 0] : [p.a, p.b]; return base + .15 - Math.min(...[-1, 1].flatMap(u => [-1, 1].map(v => up(...at(a + u * p.w / 2, b + v * p.d / 2))))); }); solid.flat = win.flat = base; info.bases.push([base, Math.max(...dig) - .15, Math.max(...[-1, 0, 1].map(u => up(...at(u * w / 2, -f - .2)))) - base]);
    const O = (g, t, c) => { solid.flat = null; A(g, t, c); solid.flat = base; };   // garden things follow the hill
    [h, ...h.parts].forEach((p, k) => { if (dig[k] > .16) A(G.box, TR(k ? p.a : 0, -dig[k] / 2, k ? p.b : 0, 0, p.w - .01, dig[k], p.d - .01), village ? '#a39b88' : '#8b7566'); });
    const [top, rise, hh] = wallsOf(h, i);
    const shut = (quin ? ['#efece3', '#5d7684', '#e6e2d6'] : ['#e9e4d6', '#5f7d8c', '#7b8f72'])[h.b % 3]; X.start(h, i, m, base, styles[(h.b * 7) % 4], (a, b) => homeAt(...at(a, b), 0), far);
    if (garage) { X.lone(hh, rise, Math.min(2.3, w * .8), shut); return; }
    X.hung = quin && '#a0604a'; X.boards = quin && '#efece2'; X.flats = quin; X.body(top, rise, !village && (quin ? tops.get(h.b) : h.b % 3 !== 1 && (h.b % 2 ? 'boards' : 'tiles')));
    // extensions and second wings, measured like the rest: tall ones get a house roof, low ones a shallow one, and a low one facing the front is a garage
    const drv = driveOf.get(i), lw = Math.min(2.05, w * .4), sx = wallAt(w * .3 - .5, w * .3 + .5, 1) > f + .1 && wallAt(-w * .3 - .5, -w * .3 + .5, 1) < f + .1 ? -1 : wallAt(-w * .3 - .5, -w * .3 + .5, 1) > f + .1 || !drv || drv.dx * h.dx + drv.dz * h.dz < .7 ? 1 : ((drv.x0 - h.x) * h.dz - (drv.z0 - h.z) * h.dx) > 0 === Math.abs((drv.x0 - h.x) * h.dz - (drv.z0 - h.z) * h.dx) - w * .3 > drv.hw * .6 ? 1 : -1, lx = -w * .22 * sx, dx = w * .3 * sx, ff = wallAt(dx - .5, dx + .5, 1);
    // the flat roofs in Quintilis come to about the top of the ground floor windows (from Nathan), or just clear of the front door where that is in one
    const flatTop = p => p.b + p.d / 2 > f + .1 && Math.abs(p.a - dx) < p.w / 2 + .5 ? 1.88 : 1.74;
    let door = 0; for (const p of h.parts) { const tp = p.big ? Math.max(4.6, Math.min(top - .05, (p.top || 6) * .86)) : Math.max(1.95, Math.min(3.1, (p.top || 2.7) * .86)), rs = p.big ? Math.min(1.9, Math.min(p.w, p.d) * .33) : Math.min(.55, Math.min(p.w, p.d) * .16), e = p.e = quin && !p.big ? flatTop(p) : tp - rs, garageHere = !p.big && !door && p.w > 1.7 && p.b + p.d / 2 > f + .5 && Math.abs(p.a) > w * .12;
      X.wing(p, e, rs, garageHere && Math.min(2.1, p.w * .78), shut); if (garageHere) door = 1; else if (p.b < 0 && p.d > .8) { W(TR(p.a, 1.15, p.b - p.d / 2 - .03, 0, p.w * .5, 1, .08), '#ffc56e'); } }
    const cx = (h.k % 2 ? 1 : -1) * w * .3; if (h.ridge) { X.chimney(cx, hh + rise * .8, -.4); if (i % 4 === 0 && shown) info.chimneys.push(new T.Vector3(cx, base + hh + rise * .8 + 1.1, -.4).applyMatrix4(m)); }
    const lit = r() < .85, gl = r => r() < .72 && lit ? pick2(r, ['#ffc56e', '#ffb65a', '#ffd48c']) : '#2b3440', mine = rng(977 + i * 31), pane = () => { const c = gl(mine), n = i * 7 + ++rooms; return t => { room = n; W(t, c); room = 0; }; };
    // the dice the first windows were thrown with, so that all that is made up after them stays where saved games have it
    { const many = (place.anyDrive || village) && hh > 5 ? 2 : 1, nw = (place.anyDrive || village) && w > 7 ? Math.round(w / 2.6) : 2; let n = many * 2 * nw + 1 + (wallAt(lx - lw / 2, lx + lw / 2, 1) < f + .1) + (wallAt(-w * .25, w * .25, -1) < f + .1);
      const ends = (p, e, l) => { for (const [ux, uz] of l) { const L = ux ? p.d : p.w, off = (ux ? p.w : p.d) / 2, k = Math.floor((L - .6) / 2.7), up = (e > 5 ? [1.2, 2.75, 4.3] : e > 3.1 ? [1.2, 2.6] : [1.2]).filter(y => y + .5 <= e).length; for (let i = 0; i < k; i++) { const u = (i + .5) * L / k - L / 2, a = p.a + ux * off + uz * u, b = p.b + uz * off - ux * u; if (![-.55, 0, .55].some(q => X.covered(a + ux * .3 + uz * q, b + uz * .3 - ux * q))) n += up; } } };
      if (village) { ends({ a: 0, b: 0, w, d: h.d }, hh, [[1, 0], [-1, 0]]); h.parts.forEach(p => p.big && ends(p, p.e, [[1, 0], [-1, 0], [0, 1], [0, -1]])); } while (n--) gl(r); }
    // windows: the same columns on every floor, front and back (see storeys and columns in detail.js). One is left out only where an extension stands in front of it
    const floors = storeys(level(h, hh)), [xs, ww] = columns(w, dx), note = (...v) => shown && info.windows.push(i, ...v), big = !village && xs.length === 2 && h.b % 3 === 0 ? Math.min(1.9, w * .4 - .3) : ww;                // some homes on the estates have a wide window to the living room
    for (const side of [1, -1]) { const shut = (x, half, low) => h.parts.some(p => side * p.b + p.d / 2 > f + .1 && Math.abs(p.a - x) < p.w / 2 + half && p.e + .2 > low), patio = side < 0 && xs.reduce((a, x) => shut(x, ww / 2, 0) ? a : a === undefined || Math.abs(x + dx) < Math.abs(a + dx) ? x : a, undefined);
      floors.forEach(([y, t], k) => { for (const x of xs) { if (side > 0 && !k && Math.abs(x - dx) < .01) continue; const wide = side > 0 && !k ? Math.max(big, ww) : ww; if (shut(x, wide / 2, y - t / 2)) continue; const tall = !k && x === patio; X.window(side, x, tall ? .9 : y, wide, tall ? 1.64 : t, pane(), wide > 1.5 ? 2 : wide < .7 ? 0 : 1); note(side > 0 ? 1 : 0, -1, x, tall ? .9 : y, wide, tall ? 1.64 : t); } }); }
    if (village) { const ends = (p, k, l) => { const e = k < 0 ? hh : p.e, mine_ = floors.every(([y, t], j) => j > 1 || y + t / 2 < e - .1) ? floors.filter(([y, t]) => y + t / 2 < e - .1) : storeys(e); V.sideWindows(X, p, mine_, l, pane, (wall, ...v) => note(wall, k, ...v)); }; ends({ a: 0, b: 0, w, d: h.d }, -1, [[1, 0], [-1, 0]]); h.parts.forEach((p, k) => p.big && ends(p, k, [[1, 0], [-1, 0], [0, 1], [0, -1]])); }
    X.door(dx, 1.0, 1.75, doors[(i * 5) % 6], pane(), ff); X.finish();
    // the front only gets what fits before the pavement; the back garden stops short of any path
    const ga = reach(dx - .95, dx + .95, 1, 9), q0 = sx * (-w / 2 + .1), q1 = dx - sx * 1.1, gb = reach(Math.min(q0, q1), Math.max(q0, q1), 1, 9), fg = wallAt(q0, q1, 1), plot = [];
    if (ga > .55 && shown) { A(G.box, TR(dx, 1.95, ff + .3, 0, 1.3, .1, .6), roof); A(G.box, TR(dx, 1.87, ff + .28, 0, 1.22, .1, .54), '#efe9dc'); }
    // paving always starts at the front face of the house, running in alongside a garage or porch that stands forward of it
    const toFace = v => { const c = v.dx * h.dx + v.dz * h.dz; return c < .5 ? 0 : Math.max(0, (v.x0 - h.x) * h.dx + (v.z0 - h.z) * h.dz - f) / c + .25; };
    const pad = place.drives && !drv && ga > 3.4; if (drv) { const e = Math.max(drv.l, paveTo(drv.x0, drv.z0, drv.dx, drv.dz, drv.hw, drv.l + 3, () => false)); const b = toFace(drv); strip(drv.x0 - drv.dx * b, drv.z0 - drv.dz * b, drv.x0 + drv.dx * e, drv.z0 + drv.dz * e, drv.hw, '#8f8378', .026); let own = 0; while (own < drv.l && ![-.8, .8].some(k => { const x = drv.x0 + drv.dx * own + drv.dz * k, z = drv.z0 + drv.dz * own - drv.dx * k, n = near(x, z); return n.d < .2 || within(paved, x, z); })) own += .2; if (own > 4 && r() < .62) parked.push({ m: TR(drv.x0 + drv.dx * 2.15, 0, drv.z0 + drv.dz * 2.15, Math.atan2(drv.dx, drv.dz) + (r() < .5 ? 0 : Math.PI), .92), c: paint[(i * 5) % 9] }); }
    { const [x, z] = at(dx, ff), no = far => (a, b) => homeAt(a, b, .05, h) || isPlay(a, b) || (!far && foreign(h, a, b)) || M.stream.pts.some(p => Math.hypot(p[0] - a, p[1] - b) < 1.2), go = (t, how) => { const wide = pad && t > 3.6 ? .95 : .5; strip(x, z, x + h.dx * t, z + h.dz * t, wide, '#a08d7d', .028); if (wide > .6 && ga > 4 && r() < .6) parked.push({ m: m.clone().multiply(TR(dx, 0, ff + ga - 1.75, r() < .5 ? 0 : Math.PI, .92)), c: paint[(i * 5) % 9] }); plot.push([dx, ff + Math.min(t, ga)]); info.fronts.push({ i, x, z, t, how }); };
      // the path runs right beside the drive, as one piece of paving, with a short link to the door
      const beside = () => { if (!drv) return 0; const [px, pz] = at(dx, ff + .45), D = (t, u) => [drv.x0 + drv.dx * t + drv.dz * u, drv.z0 + drv.dz * t - drv.dx * u], tD = (px - drv.x0) * drv.dx + (pz - drv.z0) * drv.dz, uD = (px - drv.x0) * drv.dz - (pz - drv.z0) * drv.dx;
        for (const sd of uD >= 0 ? [1, -1] : [-1, 1]) { const gap = sd * uD - drv.hw, near_ = gap > -.4 && gap < 1.15, hw = near_ ? Math.max(.42, (gap + .5) / 2) : .45, u = sd * (drv.hw + hw - .02), t0 = Math.max(.5, tD), [ax, az] = D(t0, u), t = paveTo(ax, az, drv.dx, drv.dz, hw, 32, (a, b) => homeAt(a, b, .02) || isPlay(a, b)); if (!t) continue;
          const [bx, bz] = D(t0, uD), legs = near_ ? [] : [[px, pz, bx, bz], [bx, bz, ax, az]]; if (legs.some(([a, b, c, d]) => [.2, .5, .8, 1].some(k => homeAt(a + (c - a) * k, b + (d - b) * k, .05)))) continue;
          const [sx_, sz_] = D(Math.min(near_ ? tD - .45 : t0 - .45, -toFace(drv)), u), [ex, ez] = D(t0 + t, u); strip(sx_, sz_, ex, ez, hw, '#a08d7d', .028); const [wx_, wz_] = at(dx, ff); strip(wx_, wz_, px, pz, .5, '#a08d7d', .028); for (const [a, b, c, d] of legs) { const l = Math.hypot(c - a, d - b) || 1; strip(a - (c - a) / l * .4, b - (d - b) / l * .4, c, d, .45, '#a08d7d', .0275); } plot.push([dx, ff + Math.min(1, ga)]); info.fronts.push({ i, x, z, t: t0 + t, how: 'beside' }); return 1; } return 0; };
      let t = 0, o = 1.1, bend = null; if (beside()) ; else if ((t = paveTo(x, z, h.dx, h.dz, .5, 14, no(false)))) go(t, 'pavement');
      else { if (drv) for (; o > .5 && !bend; o -= .2) { const [ax, az] = at(dx, ff + o); let b = 1e9; for (let q = .6; q < drv.l; q += .2) { const px = drv.x0 + drv.dx * q, pz = drv.z0 + drv.dz * q, l = Math.hypot(px - ax, pz - az); if (l < b && ![.25, .5, .75, 1].some(k => homeAt(ax + (px - ax) * k, az + (pz - az) * k, .1))) { b = l; bend = [ax, az, px, pz, o]; } } if (b > 12) bend = null; }
        if (!bend) for (o = 1.1; o > .3 && !bend; o -= .4) { const [ax, az] = at(dx, ff + o); let b = 1e9; for (let g = -90; g <= 90; g += 10) { const c = Math.cos(g / 57.3), q = Math.sin(g / 57.3), ux = h.dx * c - h.dz * q, uz = h.dx * q + h.dz * c, l = paveTo(ax, az, ux, uz, .45, Math.min(b, 26), (a, b) => homeAt(a, b, .05) || isPlay(a, b)); if (l) { b = l; bend = [ax, az, ax + ux * l, az + uz * l, o]; } } }   // no straight way out: turn towards the nearest path or road
        if (bend) { strip(bend[0], bend[1], bend[2], bend[3], .45, '#a08d7d', .027); go(bend[4] + .45, 'turned'); } else if ((t = paveTo(x, z, h.dx, h.dz, .5, 20, no(true)))) go(t, 'pavement'); else if (ga > .5 && !drv) go(ga, 'short'); else info.fronts.push({ i, x, z, t: 0, how: 'none' }); } }
    if (gb > 1.0) for (let k = 0; k < 1 + (r() * 3 | 0); k++) { const u = sx * (-w / 2 + .4 + k * .52); if (-w / 2 + .4 + k * .52 < w * .3 - 1.2 && !onDrive(...at(u, fg + .5), .25)) { O(G.box, TR(u, .38, fg + .5, 0, .42, .72, .46), bins[k]); O(G.box, TR(u, .77, fg + .5, 0, .46, .07, .5), bins[k]); } }
    if (gb > 1.9 && r() < .75) { const hw = w * .8 - 1.3, y = fg + Math.min(gb, 5), u = q => sx * (-w / 2 + .15 + hw * q); if (hw > .8 && ![0, .25, .5, .75, 1].some(q => onDrive(...at(u(q), y - .4), .3))) { (info.tubs ||= []).push([...at(u(.5), y - .4), hw / 2]); const c = pick(['#4f6a2c', '#5d7633', '#9c5a2e']), n = Math.max(2, Math.round(hw / .36)); for (let k = 0; k < n; k++) clipped.push([...at(u((k + .5) / n), y - .4), .3, .44, .46, c]); plot.push([u(0), y - .15], [u(1), y - .15]); } }
    if (ga > .8 && r() < .4) O(G.ball, TR(dx + sx * .62, .2, ff + .4, 0, .38, .32, .38), '#e07a25');                                           // pumpkin
    const back = reach(-w * .4, w * .4, -1, 7), fb = wallAt(-w * .4, w * .4, -1);
    if (back > 1.6) { const y = -fb - back; plot.push([-w * .4, y], [w * .4, y]);
      if (h.pl < 0 && !village) { for (const x of [-w / 2, w / 2]) O(G.box, TR(x, .5, -fb - back / 2, 0, .08, 1, back), '#7c5b41'); O(G.box, TR(0, .5, y, 0, w, 1, .08), '#7c5b41'); }
      if (back > 3.4 && r() < .5) { yard.push([...at(w * .24, y + 1), 1.15]); O(G.box, TR(w * .24, .75, y + 1, 0, 1.5, 1.5, 1.2), '#8a6547'); O(G.gable, TR(w * .24, 1.5, y + 1, 0, 1.7, .5, 1.5), '#5a4338'); }
      else if (back > 2.6 && r() < .4) { for (const q of [-.32, -.16, 0, .16, .32]) yard.push([...at(w * q, -fb - back * .5), .65]); for (const x of [-w * .32, w * .32]) O(G.pole, TR(x, .8, -fb - back * .5, 0, .06, 1.6, .06), '#ddd'); for (let k = 0; k < 3; k++) O(G.box, TR((k - 1) * w * .19, 1.2, -fb - back * .5, 0, .5, .6, .03), pick(['#f3ead8', '#d9775a', '#7fa3b5', '#e8c46a'])); } }
    info.plots.push(plot.map(([a, b]) => at(a, b)));
  });
  // ---------- the big buildings: brick walls on their real outline, rows of windows, and a sign over the door
  info.homeAt_ = homeAt; for (const b of blocks) {
    if (village) { landmark(b, { X, win, info }); continue; }
    const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, at = TR(cx, 0, cz), hs = b.P.map(p => up(...p)), base = Math.max(...hs), dig = base - Math.min(...hs) + .2, school = b.kind === 'school', small = b.x1 - b.x0 < 8, wall = school ? '#b98d6a' : b.kind === 'community' ? '#a86e54' : '#b07a5c', H = Math.max(small ? 2.2 : 3.6, b.top);
    solid.flat = win.flat = base;
    const prism = (y0, y1, grow, lid) => { const P = b.P.map((p, i) => { if (!grow) return [p[0] - cx, p[1] - cz]; const a = b.P[(i + b.P.length - 1) % b.P.length], c = b.P[(i + 1) % b.P.length], n = (u, v) => { const l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return [(v[1] - u[1]) / l, -(v[0] - u[0]) / l]; }, [e, f] = n(a, p), [g, h] = n(p, c), k = grow / Math.max(.4, 1 + e * g + f * h); return [p[0] - cx + (e + g) * k, p[1] - cz + (f + h) * k]; }), v = [], g = new T.BufferGeometry();
      P.forEach((p, i) => { const q = P[(i + 1) % P.length]; v.push(p[0], y0, p[1], p[0], y1, p[1], q[0], y1, q[1], p[0], y0, p[1], q[0], y1, q[1], q[0], y0, q[1]); });
      if (lid) for (let i = 0; i < b.tri.length; i += 3) for (const k of [0, 2, 1]) v.push(P[b.tri[i + k]][0], y1, P[b.tri[i + k]][1]);
      g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; };
    const eaves = small ? H : b.P.length === 4 ? H - 1.7 : H - .1; X.at(at, base); X.add(prism(-dig, eaves, 0, false), TR(0, 0, 0), wall, BRICK, eaves); X.add(prism(eaves, eaves + .22, .22, true), TR(0, 0, 0), school ? '#6d747a' : '#5f5a57', FELT); if (small) continue;
    // a plain block has a pitched roof along its length
    const sides = b.P.map((p, i) => { const q = b.P[(i + 1) % b.P.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return { p, l, ux: (q[0] - p[0]) / l, uz: (q[1] - p[1]) / l, nx: (q[1] - p[1]) / l, nz: -(q[0] - p[0]) / l }; });
    if (b.P.length === 4) { const long = sides[0].l > sides[1].l ? sides[0] : sides[1], other = long === sides[0] ? sides[1] : sides[0]; X.at(TR(0, 0, 0), base); X.add(G.gable, TR(b.P.reduce((a, p) => a + p[0], 0) / 4, eaves + .2, b.P.reduce((a, p) => a + p[1], 0) / 4, Math.atan2(-long.uz, long.ux), long.l + .5, 1.6, other.l + .5), '#5c4640', TILE); }
    const floors = Math.max(1, Math.round((eaves - .4) / 2.35)), fh = eaves / floors;
    // the sign goes on the wall that looks on to the square or the nearest road
    const front = sides.filter(s => s.l > 5).map(s => { const x = s.p[0] + s.ux * s.l / 2, z = s.p[1] + s.uz * s.l / 2, n = near(x + s.nx * 3, z + s.nz * 3); return { s, x, z, d: n.d + (school ? 0 : b.kind === 'community' ? (s.nz < -.5 ? -9 : 0) : (s.nx < -.5 ? -9 : 0)) }; }).reduce((a, q) => q.d < a.d ? q : a);
    for (const s of sides) { const n = Math.floor(s.l / 2.3), ry = Math.atan2(s.nx, s.nz), P_ = (u, out) => [s.p[0] + s.ux * u + s.nx * out, s.p[1] + s.uz * u + s.nz * out]; if (n < 1) continue;
      for (let f = 0; f < floors; f++) { const shopfront = f === 0 && (b.kind === 'shops' ? s === front.s : b.kind === 'community' && s === front.s), w = shopfront ? s.l / n - .3 : 1.25, h = shopfront ? 1.6 : school ? 1.2 : 1.1, y = f * fh + (shopfront ? 1.05 : Math.min(1.45, fh * .58));
        for (let i = 0; i < n; i++) { const u = (i + .5) * s.l / n, [x, z] = P_(u, .02), [a, c] = P_(u, .06); solid.add(G.box, TR(x, y, z, ry, w + .2, h + .2, .08), '#f1ece0'); win.add(G.box, TR(a, y, c, ry, w, h, .06), shopfront || r() < .55 ? pick(['#ffc56e', '#ffd48c', '#ffb65a']) : '#2b3440'); const [e, g] = P_(u, .1); solid.add(G.box, TR(e, y, g, ry, .06, h, .03), '#f1ece0'); } } }
    { const { s, x, z } = front, ry = Math.atan2(s.nx, s.nz), w = Math.min(7.5, s.l * .7), text = school ? 'SCHOOL' : b.kind === 'community' ? 'COMMUNITY CENTRE' : b.top > 5 && b.z1 > 20 && b.z0 < 30 ? 'SHOP' : '', col = school ? '#2f5f93' : b.kind === 'community' ? '#7a3f5e' : '#3f7f33';
      if (text) { const tx = label(text, 1024, 128, (c, w, h, t) => { c.fillStyle = col; c.fillRect(0, 0, w, h); c.fillStyle = '#fbf8ee'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 84px Overpass, "Arial Narrow", Arial, sans-serif'; c.fillText(t, w / 2, h / 2 + 6, w - 60); }), p = new T.Mesh(new T.PlaneGeometry(w, w / 8), new T.MeshLambertMaterial({ map: tx })); p.position.set(x + s.nx * .2, base + 2.18, z + s.nz * .2); p.rotation.y = ry; scene.add(p); info.signs = [...info.signs || [], text]; } }
  }
  solid.flat = win.flat = null;
  // ---------- garage rows round the back, and cars in the parking bays
  for (const g of sheds) { const m = TR(g.x, 0, g.z, Math.atan2(g.dx, g.dz)), at = (a, b) => up(g.x + g.dz * a + g.dx * b, g.z - g.dx * a + g.dz * b), n = Math.max(1, Math.round(g.w / 1.95)), A = (geo, t, c) => solid.add(geo, m.clone().multiply(t), c), hs = [-1, 0, 1].flatMap(a => [-1, 1].map(b => at(a * g.w / 2, b * g.d / 2))), lo = Math.min(...hs);
    solid.flat = Math.max(...[-1, 0, 1].map(a => at(a * g.w / 2, g.d / 2))); const dig = solid.flat - lo + .1;
    X.row(m, solid.flat, g, n, dig);  A(G.box, TR(0, g.top - .1, g.d / 2 + .05, 0, g.w + .16, .2, .1), '#e8dfcd');
    for (let i = 0; i < n; i++) X.shutter((i + .5) / n * g.w - g.w / 2, g, n, ['#5f7d8c', '#e9e4d6', '#7b8f72', '#8d4a3c', '#e9e4d6', '#48606b'][r() * 6 | 0]); }
  solid.flat = win.flat = null; info.bays = [];   // every car left in a bay is something to steer round; none right by the van
  for (const [x, z, dx, dz, deep, w, d] of streets.bays || []) { if (r() < .45 && Math.hypot(x - M.vanAt[0], z - M.vanAt[1]) > 9) info.bays.push({ x: x + (deep ? dx * .12 : 0), z: z + (deep ? dz * .12 : 0), dx, dz, l: (deep ? d : w) / 2 + .1, w: (deep ? w : d) / 2 + .04, k: deep ? Math.min(.9, (d + .1) / 3.55) : .9 }) && parked.push({ m: TR(x + (deep ? dx * .12 : 0), 0, z + (deep ? dz * .12 : 0), Math.atan2(dx, dz) + (r() < .7 ? Math.PI : 0) + (r() - .5) * .05, deep ? Math.min(.9, (d + .1) / 3.55) : .9), c: paint[r() * 9 | 0], bay: 1 }); }
  parked.forEach(p => car(solid, p.m, p.c, looks(p.m.elements[12], p.m.elements[14]))); if (parked.length) scene.add(shade(parked.map(p => p.m)));
  // garden fences along the real plot edges, open at the front
  const ways = village && V.gateways(strips); info.fences = []; if (village) { info.fieldWalls = V.walls(X, village.walls, .82, homeAt, ways); info.fences = V.walls(X, fences, .62, homeAt, ways, info.fieldWalls); V.rails(solid, homeAt, ways); for (const l of village.hedges) for (let i = 0; i + 3 < l.length; i += 2) ways.cut(...l.slice(i, i + 4)); info.gates = ways.draw(X, parked.map(p => p.m)); }
  if (!village) for (const q of fences) for (let i = 0; i + 3 < q.length; i += 2) { const dx = q[i + 2] - q[i], dz = q[i + 3] - q[i + 1], l = Math.hypot(dx, dz); if (l < .1) continue; const ry = Math.atan2(dx, dz), n = Math.ceil(l / 2); for (let k = 0; k < n; k++) { const x = q[i] + dx * (k + .5) / n, z = q[i + 1] + dz * (k + .5) / n; solid.add(G.box, TR(x, .46, z, ry, .08, 1, l / n + .06), (i >> 1) % 2 ? '#7c5b41' : '#84634a'); solid.add(G.box, TR(x, .98, z, ry, .13, .05, l / n + .06), '#6a4c36'); } info.fences.push([q[i], q[i + 1], q[i + 2], q[i + 3]]); }

  // ---------- fill the rest of the world with garden trees and hedges
  for (let i = 0; i < 1700; i++) { const x = -245 + r() * 480, z = -300 + r() * 540; if ((village ? r() < .55 || !(M.inWood(x, z) || x < M.X0 || x > M.X0 + M.SX || z < M.Z0 || z > M.Z0 + M.SZ) : x > -132 && x < 132 && z > -198 && z < 198) || homeAt(x, z, 2.2)) continue; add(x, z, 1.7 + r() * 1.8, r() < .3 ? 1 : 0); }
  const bushes = []; for (let i = 0; i < 5200; i++) { const x = village ? M.X0 + r() * M.SX : -110 + r() * 220, z = village ? M.Z0 + r() * M.SZ : -170 + r() * 340, w = inWood(x, z), n = near(x, z); if ((village && !w) || n.d < .7 || isPlay(x, z) || (!w && n.d < 7) || homeAt(x, z, 1) || mown(x, z)) continue; if (within(paved, x, z)) continue; if (Math.hypot(x - M.vanAt[0], z - M.vanAt[1]) < 6) continue; bushes.push({ x, z, r: .3 + r() * .45, w }); }

  for (const [l, step, h] of [[borders, .62, .5], [hedges, .4, .55]]) for (const g of l) for (let x = g.x0; x <= g.x1; x += step) for (let z = g.z0; z <= g.z1; z += step) { const a = x + r() * step * .6, b = z + r() * step * .6; if (within([g], a, b) && near(a, b).d > .45 && !within(paved, a, b) && !homeAt(a, b, .3)) bushes.push({ x: a, z: b, r: h * (.85 + r() * .35), w: l === borders && r() < .45, hedge: l === hedges }); }

  if (village) bushes.push(...V.hedges(homeAt, (x, z) => !within(tarred, x, z)));
  const onStrip = (x, z, m = 0) => strips.some(d => { const a = x - d.x0, b = z - d.z0, t = a * d.dx + b * d.dz; return t > -m && t < d.l && Math.abs(a * d.dz - b * d.dx) < d.hw + m; });
  for (let i = trees.length - 1; i >= 0; i--) if ((!trees[i].sp || trees[i].sp === 'x') && onStrip(trees[i].x, trees[i].z, .3) && !hard(trees[i].x, trees[i].z)) trees.splice(i, 1);
  for (let i = bushes.length - 1; i >= 0; i--) if (onDrive(bushes[i].x, bushes[i].z, .3) || onStrip(bushes[i].x, bushes[i].z, .3)) bushes.splice(i, 1);
  // ---------- round trampolines, in about one in six of the back gardens with room for one. Made up: no data says who has one
  { const q = M.rng(613), net = new Batch(44, false, true), wall = new T.CylinderGeometry(.5, .5, 1, 20, 1, true).toNonIndexed(), drum = new T.CylinderGeometry(.5, .5, 1, 24).toNonIndexed(), hoop = new T.TorusGeometry(.5, .012, 5, 24).toNonIndexed(), edge = (o, x, z) => { let d = 99; for (let i = 0; i < o.length; i++) { const [a, b] = o[i], [c, e] = o[(i + 1) % o.length], u = c - a, v = e - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))); d = Math.min(d, Math.hypot(a + u * t - x, b + v * t - z)); } return d; }, back = []; info.trampolines = [];
    houses.forEach(h => { if (h.pl < 0 || h.w < (place.narrow || 3.3) || h.d < 2.6 || h.w * h.d < 13) return; const R = .88 + q() * .3, mx = houses.some(o => o !== h && o.pl === h.pl && o.w * o.d >= 13); let best = null; if (mx) return;
      // most is the best a spot could score, so spots that can't win are passed over before the slow tests
      for (let b = h.d / 2 + R + .5; b < h.d / 2 + 13; b += .4) for (let a = -9; a <= 9; a += .4) { const x = h.x + h.dz * a - h.dx * b, z = h.z - h.dx * a - h.dz * b, most = 3 - Math.abs(a) * .12 - Math.abs(b - h.d / 2 - 3.2) * .25; if ((best && most <= best.s) || !inside(land[h.pl], x, z) || homeAt(x, z, R + .35) || near(x, z).d < R + .5 || edge(land[h.pl], x, z) < R + .3 || onDrive(x, z, R + .2) || onStrip(x, z, R + .2) || within(paved, x, z) || [0, 1, 2, 3, 4, 5, 6, 7].some(k => within(tarred, x + Math.cos(k * .785) * (R + .1), z + Math.sin(k * .785) * (R + .1))) || isPlay(x, z) || yard.some(p => Math.hypot(p[0] - x, p[1] - z) < p[2] + R)) continue;
        if (info.fences.some(([a, b, c, d]) => Math.abs(a - x) < 30 && Math.abs(b - z) < 30 && edge([[a, b], [c, d]], x, z) < R + .25)) continue; let gap = 9; for (const t of trees) gap = Math.min(gap, Math.hypot(t.x - x, t.z - z) - t.r); if (gap < R * .75) continue;   // out from under the trees
        const s = Math.min(gap, 3) - Math.abs(a) * .12 - Math.abs(b - h.d / 2 - 3.2) * .25; if (!best || s > best.s) best = { x, z, R, s, h }; }
      if (best) back.push(best); });
    info.roomy = back.length; const n = Math.round(back.length / 6); for (let i = back.length - 1; i > 0; i--) { const j = q() * (i + 1) | 0; [back[i], back[j]] = [back[j], back[i]]; }
    for (const near_ of [16, 9, 0]) for (const g of back) if (info.trampolines.length < n && !info.trampolines.includes(g) && info.trampolines.every(o => Math.hypot(o.x - g.x, o.z - g.z) > near_)) info.trampolines.push(g);   // spread out, not all in a row
    for (const { x, z, R } of info.trampolines) { const y = up(x, z), pad = ['#4a97de', '#4a97de', '#55b56a', '#3f6fb8'][q() * 4 | 0], D = R * 2, A = (g, t, c) => solid.add(g, t, c); solid.flat = net.flat = y; const caged = q() < .75;
      for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + .3, c = Math.cos(a) * R * .93, s = Math.sin(a) * R * .93, drop = Math.max(0, y - up(x + c, z + s)); A(G.pole, TR(x + c, .22 - drop / 2, z + s, 0, .07, .46 + drop, .07), '#b9bcbd'); if (caged) A(G.pole, TR(x + Math.cos(a) * R, 1.12, z + Math.sin(a) * R, 0, .075, 1.35, .075), '#33475c'); }
      A(drum, TR(x, .47, z, 0, D, .1, D), pad); A(drum, TR(x, .5, z, 0, D * .8, .07, D * .8), '#23252a');
      for (let k = 0; k < 6; k++) { const a = q() * 6.3, d = Math.sqrt(q()) * R * .7; A(G.box, TR(x + Math.cos(a) * d, .55, z + Math.sin(a) * d, q() * 6, .15, .015, .1), ['#e97c1c', '#f2a51f', '#b8431f'][k % 3]); }
      if (caged) { A(hoop, TR(x, 1.79, z, 0, D, D, D, Math.PI / 2), '#33475c'); net.add(wall, TR(x, 1.16, z, 0, D * .985, 1.26, D * .985), '#5b6b78'); } }
    solid.flat = null; for (let i = bushes.length - 1; i >= 0; i--) if (info.trampolines.some(o => Math.hypot(o.x - bushes[i].x, o.z - bushes[i].z) < o.R + bushes[i].r)) bushes.splice(i, 1);
    net.meshes(new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .3, side: T.DoubleSide, depthWrite: false }), false, false).forEach(o => { o.renderOrder = 2; scene.add(o); }); }
  info.lots = lots; info.strips = strips; info.onDrive = onDrive; info.parked = parked;
  // ---------- ground maps: red = leaf litter, blue = road, plus a wide apron beyond them
  const W = M.SX, HH = M.SZ, data = new Uint8Array(W * HH * 4), lit = new Float32Array(W * HH), cut = new Uint8Array(W * HH);
  for (let j = 0; j < HH; j++) for (let i = 0; i < W; i++) { const x = M.X0 + i + .5, z = M.Z0 + j + .5; cut[j * W + i] = mown(x, z) ? 1 : 0; lit[j * W + i] = cut[j * W + i] ? .1 : inWood(x, z) || within(copses, x, z) ? .82 : .06; }
  // big trees drop the most, and drop it furthest. m is the tree's measured height
  const shed = (trees, lit) => { for (const t of trees) { if (t.k) continue; const big = Math.min(1, (t.m || 5) / 18), R = t.r * (1.4 + big), much = .4 + .5 * big; for (let j = Math.floor(t.z - R - M.Z0); j <= t.z + R - M.Z0; j++) for (let i = Math.floor(t.x - R - M.X0); i <= t.x + R - M.X0; i++) if (i >= 0 && j >= 0 && i < W && j < HH) { const d = Math.hypot(M.X0 + i + .5 - t.x, M.Z0 + j + .5 - t.z) / R; if (d < 1) lit[j * W + i] = Math.min(.95, 1 - (1 - lit[j * W + i]) * (1 - (1 - d * d) * much)); } } };
  shed(trees, lit);
  const soak = lit => { for (let j = 0; j < HH; j++) for (let i = 0; i < W; i++) { let s = 0, n = 0; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b; if (x >= 0 && y >= 0 && x < W && y < HH) { s += lit[y * W + x]; n++; } } const k = (j * W + i) * 4, d = near(M.X0 + i + .5, M.Z0 + j + .5, M.drivable).d; data[k] = s / n * 255; data[k + 1] = cut[j * W + i] * 255; data[k + 2] = Math.max(0, Math.min(1, .5 - d * .6)) * 255; data[k + 3] = 255; } };
  soak(lit);
  const map = new T.DataTexture(data, W, HH, T.RGBAFormat); map.magFilter = map.minFilter = T.LinearFilter; map.needsUpdate = true; U.uMap.value = map; info.litter = (x, z) => lit[Math.max(0, Math.min(HH - 1, Math.floor(z - M.Z0))) * W + Math.max(0, Math.min(W - 1, Math.floor(x - M.X0)))];
  info.tyres = tyres(homes); { const { dots, W, H } = info.tyres, t = new T.DataTexture(dots, W, H, 1028);   // 1028 is three.js’s RedFormat, which lib/three.js leaves out
    t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; U.uTyre.value = t; }
  const ground = new T.Mesh(sheet(), mats.grass); ground.receiveShadow = true; scene.add(ground);

  // ---------- roads and paths, painted in thin layers
  const put = (g, m, cut) => { const o = new T.Mesh(cut ? Water.gap(drape(g)) : drape(g), m); o.receiveShadow = true; scene.add(o); return o; };
  // the council's own outlines: pavements, kerbs and the roads around the estate (see streets.js)
  const flat = ([p, idx], y, col) => { const n = p.length / 2, v = new Float32Array(n * 3), c = new Float32Array(n * 3), u = new Float32Array(n * 3), k = new T.Color(col || '#fff'); for (let i = 0; i < n; i++) { v.set([p[i * 2], y, p[i * 2 + 1]], i * 3); u[i * 3 + 1] = 1; c.set([k.r, k.g, k.b], i * 3); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(v, 3)); g.setAttribute('normal', new T.BufferAttribute(u, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setIndex(idx); return g; }, shape = streets.meshes;
  // the ground is dug out for streams and ponds, but never under anything built or driven on (see water.js)
  const under = (m, x, z) => { if (!m) return false; const [p, t] = m; for (let k = 0; k < t.length; k += 3) { const a = t[k] * 2, b = t[k + 1] * 2, c = t[k + 2] * 2; if (Math.min(p[a], p[b], p[c]) > x || Math.max(p[a], p[b], p[c]) < x) continue; const s = (u, v) => (p[v] - p[u]) * (z - p[u + 1]) - (p[v + 1] - p[u + 1]) * (x - p[u]), e = s(a, b), f = s(b, c), g = s(c, a); if ((e >= 0 && f >= 0 && g >= 0) || (e <= 0 && f <= 0 && g <= 0)) return true; } return false; };
  const laid = (x, z) => strips.some(s => { const a = x - s.x0, b = z - s.z0, t = a * s.dx + b * s.dz; return t > -.05 && t < s.l + .05 && Math.abs(a * s.dz - b * s.dx) < s.hw; }), crossed = (x, z) => laid(x, z) || under(streets.meshes.worn, x, z) || under(streets.meshes.gravel, x, z);   // a footpath, a front path or a drive: it gets a stone bridge
  const firm = w => w.kind !== 'track', wet = Water.dig((x, z) => { const n = near(x, z, firm), k = Math.max(0, Math.min(1, (n.d - .12) / .28)); if (!k || homeAt(x, z, .12) || ((within(paved, x, z) || within(tarred, x, z)) && !crossed(x, z)) || isPlay(x, z)) return 0; return homeAt(x, z, .45) ? k * .5 : k; }, homeAt);
  if (Water.any) ground.geometry = sheet(wet.out); wet.meshes.forEach(o => scene.add(o)); info.water = wet.meshes;
  M.tracks.forEach(w => put(ribbon(w, w.hw + .15, .012), mats.track, true));
  paving.meshes(mats.paving, false).forEach(o => { o.geometry = Water.gap(drape(o.geometry)); scene.add(o); });
  if (shape.square) put(flat(shape.square, .054), mats.slabs);
  if (shape.yards) { put(flat(shape.yards, .022), mats.asphalt); put(flat(shape.bays, .058), mats.asphalt); }
  if (shape.worn) put(flat(shape.worn, .024), mats.track, true); if (shape.gravel) put(flat(shape.gravel, .03, '#a79a85'), mats.paving, true);
  put(flat(shape.foot, .034, '#a59c90'), mats.paving); put(flat(shape.okerb, .046, '#cbc2b3'), mats.paving); put(flat(shape.kerb, .046, '#cbc2b3'), mats.paving); put(flat(shape.others, .055, '#6a625c'), mats.paving); put(flat(shape.islands, .066, '#a59c90'), mats.paving);
  M.paths.forEach(w => { put(ribbon(w, w.hw + .1, .05, '#8d8375'), mats.paving); put(ribbon(w, w.hw, .056), mats.tarpath); });
  put(flat(shape.road, .062), mats.asphalt);
  const marks = new Batch(); for (const w of place.calm ? [] : M.outer) for (let s = 2; s < w.len; s += 5) { const p = w.at(s); marks.add(G.box, TR(p.x, .062, p.z, Math.atan2(p.dx, p.dz), .14, .008, 2.2), '#e9e2d2'); }
  // give way: two broken lines across the lane that leaves, one across the lane that comes in, and the sign on the verge beside it
  if (!place.turnBack) { const g = M.gates[0], a = Math.atan2(g.dx, g.dz), P_ = (s, u) => [g.x + g.dx * s + g.dz * u, g.z + g.dz * s - g.dx * u]; for (const [s, l] of [[-.15, [-2.4, -1.45, -.5, .5, 1.45, 2.4]], [.2, [-2.4, -1.45, -.5]]]) for (const u of l) { const [x, z] = P_(s, u); marks.add(G.box, TR(x, .07, z, a, .62, .008, .16), '#f1ebdc'); } }
  // where the patch simply stops and the road goes on: a broken line across, and a cone on each kerb
  if (place.turnBack) for (const g of M.gates.filter(g => g.way.kind === 'road')) { const a = Math.atan2(g.dx, g.dz), P_ = (s, u) => [g.x + g.dx * s + g.dz * u, g.z + g.dz * s - g.dx * u]; for (const u of [-1.8, -.9, 0, .9, 1.8]) { const [x, z] = P_(-.1, u); marks.add(G.box, TR(x, .07, z, a, .6, .008, .16), '#f1ebdc'); } for (const u of [-2.75, 2.75]) { const [x, z] = P_(-.3, u); solid.add(G.box, TR(x, .1, z, a, .42, .07, .42), '#d9541f'); solid.add(G.cone, TR(x, .42, z, a, .34, .66, .34), '#ea6a24'); solid.add(G.cyl, TR(x, .4, z, a, .21, .13, .21), '#f7f4ea'); } }
  for (const [x, z, dx, dz, deep, w, d] of streets.bays || []) { const a = Math.atan2(dx, dz), l = deep ? d : w, u = deep ? w : d; for (const k of deep ? [-1, 1] : []) marks.add(G.box, TR(x + dz * k * u / 2, .064, z - dx * k * u / 2, a, .07, .006, l * .94), '#e9e2d2'); if (!deep) for (const k of [-1, 1]) marks.add(G.box, TR(x + dx * k * l / 2, .064, z + dz * k * l / 2, a, u * .9, .006, .07), '#e9e2d2'); }
  { const o = marks.mesh(mats.toy, false); o.geometry = drape(o.geometry); scene.add(o); }

  // ---------- street drains and manhole covers, made up here. Each drain starts out clogged, with a puddle round it
  { const iron = new Batch(60), flat_ = (x, z, ry, w, l, y, c) => iron.add(G.box, TR(x, y, z, ry, w, .002, l), c), disc = new T.CylinderGeometry(1, 1, .002, 20).toNonIndexed();
    for (const [x, z, nx, nz] of drains) { const ry = Math.atan2(nx, nz); flat_(x, z, ry, .72, .5, .072, '#4a4c4e'); flat_(x, z, ry, .6, .38, .0745, '#141516'); for (let k = -2; k <= 2; k++) flat_(x + nz * k * .125, z - nx * k * .125, ry, .055, .4, .077, '#6d7073'); }
    for (const [x, z] of covers) { const ry = (x * 7 + z * 3) % 3; iron.add(disc, TR(x, .072, z, 0, .43, 1, .43), '#3d3f41'); iron.add(disc, TR(x, .0745, z, 0, .37, 1, .37), '#5a5c5d'); for (const [a, b] of [[-.16, -.16], [.16, -.16], [-.16, .16], [.16, .16], [0, 0]]) flat_(x + a * Math.cos(ry) + b * Math.sin(ry), z - a * Math.sin(ry) + b * Math.cos(ry), ry, .13, .13, .077, '#45474a'); }
    iron.meshes(mats.toy, false).forEach(o => { o.geometry = drape(o.geometry); scene.add(o); });
    info.drains = drains.length; info.puddles = [...drains, ...dips].map(([x, z, nx, nz], i) => { const dip = i >= drains.length, size = dip ? nx : flows[i]; if (dip) { nx = 0; nz = 1; }   // the more rain comes down to it, the bigger the puddle. After the drains come the dips that have none
      const p = [], c = [], on = dip || (M.paths.length && i === drains.length - 1), A = dip ? 1 + 1.5 * size : on ? .7 : 2 * size, B = dip ? A : on ? .7 : 1.15 * Math.min(1.25, size), a0 = on ? -Math.PI : 0, N = 16, at = (a, r) => { const u = Math.cos(a) * r * A, v = Math.sin(a) * r * B - (on ? 0 : .26); return [x + nz * u + nx * v, .068, z - nx * u + nz * v]; };
      for (let k = 0; k < N; k++) for (let r = 0; r < 4; r++) { const a = a0 + (Math.PI - a0) * k / N, b = a0 + (Math.PI - a0) * (k + 1) / N, q = r / 4, s = (r + 1) / 4; for (const [e, g] of [[a, q], [b, s], [a, s], [a, q], [b, q], [b, s]]) { const q = at(e, g); p.push(...q); c.push(1, dip && near(q[0], q[2], M.tarmac).d > -.12 ? 2 : g, 0); } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
      const m = new T.Mesh(drape(g), mats.puddle); m.receiveShadow = true; m.renderOrder = 1; scene.add(m); const o = { x: x + (dip ? 0 : nx * .35), z: z + (dip ? 0 : nz * .35), R: Math.max(A, B), level: 1, set(v) { o.level = v; m.visible = v > .01; const a = m.geometry.attributes.color; for (let i = 0; i < a.count; i++) a.setX(i, v); a.needsUpdate = true; } }; return o; }); }

  // ---------- lamp posts, post box, bench, footbridge, play area
  const lampG = new Batch(60, false, true); for (const [lx, lz] of green.lights) {
    let n = near(lx, lz), x = lx, z = lz; const gap = n.w && n.w.kind === 'road' ? .32 : .4; if (n.w && n.d < gap) { const l = Math.hypot(x - n.px, z - n.pz) || 1; x = n.px + (x - n.px) / l * (n.w.hw + gap); z = n.pz + (z - n.pz) / l * (n.w.hw + gap); }   // roads are drawn a little wide, so step the post back to the pavement
    if (near(x, z).d < .3) find: for (let r = .4; r < 5; r += .3) for (let k = 0; k < 16; k++) { const a = lx + Math.cos(k * .393) * r, b = lz + Math.sin(k * .393) * r; if (near(a, b).d > .31 && !homeAt(a, b, .15) && !isPlay(a, b)) { x = a; z = b; break find; } }   // a yard lies behind that strip: take the nearest spot clear of both
    if (homeAt(x, z, .12) || isPlay(x, z) || (Math.hypot(x - M.vanAt[0], z - M.vanAt[1]) < 3 && n.d < 0)) continue;
    n = near(x, z); const by = n.w && n.d < 5, l = Math.hypot(n.px - x, n.pz - z) || 1, arm = by ? Math.min(1.1, n.d + .3) : 0, ax = x + (n.px - x) / l * arm, az = z + (n.pz - z) / l * arm, ry = Math.atan2(n.px - x, n.pz - z); lampAt.push([x, z]);
    solid.add(G.pole, TR(x, 2, z, 0, .13, 4, .13), '#5d6660'); if (by) solid.add(G.box, TR((x + ax) / 2, 4, (z + az) / 2, ry, .1, .08, arm), '#5d6660'); lampG.add(G.round, TR(ax, 3.96, az, by ? ry : 0, .3, .13, .6), '#ffd9a0'); if (by) info.lamps.push([ax, az]);
  }
  lampG.meshes(mats.window, false).forEach(o => scene.add(o));
  const S = (g, t, c) => solid.add(g, t, c), va = M.eastMain.nearS(...M.vanAt);
  // the nearest free bit of verge to a place along a road, on one side: clear of every road, path, pavement, drive, home and tree
  const spot = (w, s, sd, gap, wide = .8) => { for (let k = 0; k < 60; k++) for (const e of k ? [1, -1] : [1]) for (let o = w.hw; o < w.hw + 6; o += .2) { const p = w.at(s + e * k * .3, sd * o); if ([[0, 0], [wide, 0], [-wide, 0], [0, wide], [0, -wide]].every(([a, b]) => { const x = p.x + a, z = p.z + b; return near(x, z).d > gap - .45 && !within(paved, x, z) && !homeAt(x, z, .3) && !onDrive(x, z, .1) && !isPlay(x, z); }) && near(p.x, p.z).d > gap && !trees.some(t => Math.hypot(t.x - p.x, t.z - p.z) < 1.3) && !lampAt.some(t => Math.hypot(t[0] - p.x, t[1] - p.z) < 1)) return [p.x, p.z]; } const p = w.at(s, sd * (w.hw + 3)); return [p.x, p.z]; };
  { const [x, z] = place.box ? M.toW(...place.box) : spot(M.eastMain, 13, 1, .6), p = { x, z }; info.box = [x, z]; if (village) { const n = near(x, z, w => w.kind === 'road'), m = TR(x, 0, z, Math.atan2(n.px - x, n.pz - z)); S(G.pole, TR(x, .5, z, 0, .12, 1, .12), '#201d1d'); S(G.round, m.clone().multiply(TR(0, 1.2, 0, 0, .44, .72, .4)), '#c4281f'); S(G.box, m.clone().multiply(TR(0, 1.4, .2, 0, .28, .06, .03)), '#201d1d'); S(G.box, m.clone().multiply(TR(0, 1.12, .2, 0, .24, .24, .02)), '#f7f4ea'); } else { S(G.cyl, TR(p.x, .75, p.z, 0, .62, 1.5, .62), '#c4281f'); S(G.ball, TR(p.x, 1.5, p.z, 0, .7, .3, .7), '#c4281f'); S(G.cyl, TR(p.x, .08, p.z, 0, .68, .16, .68), '#201d1d'); } }
  // yellow salt bins
  for (const [x, z, ry] of salt) { const A = (a, b, c, w, h, d, col, rx = 0) => S(G.box, TR(x, 0, z, ry).multiply(TR(a, b, c, 0, w, h, d, rx)), col); A(0, .3, 0, .92, .56, .5, '#e6b012'); A(0, .05, 0, .8, .1, .4, '#b98a08'); A(0, .63, .01, 1, .1, .58, '#f2c21f', .14); A(0, .6, .3, .3, .05, .05, '#2b2a28');
    const p = new T.Mesh(new T.PlaneGeometry(.6, .22), new T.MeshLambertMaterial({ map: label('SALT', 256, 96, (c, w, h, s) => { c.fillStyle = '#e6b012'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b1b1b'; c.font = '800 74px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, w / 2, h / 2 + 4); }) })); p.position.set(x + Math.sin(ry) * .256, up(x, z) + .32, z + Math.cos(ry) * .256); p.rotation.y = ry; scene.add(p); }
  info.bridge = { x: 1e4, z: 1e4 }; if (M.bridgeAt) { const [bx, bz] = M.bridgeAt, t = near(bx, bz, w => w.kind === 'track'), a = Math.atan2(t.dx, t.dz), m = TR(t.px, 0, t.pz, a); info.bridge = { x: t.px, z: t.pz }; for (let k = -5; k <= 5; k++) S(G.box, m.clone().multiply(TR(0, .3 - k * k * .009, k * .37, 0, 2.7, .1, .32)), k % 2 ? '#8b6547' : '#9a7252'); for (const x of [-1.32, 1.32]) { for (const z of [-1.9, 0, 1.9]) S(G.box, m.clone().multiply(TR(x, .75, z, 0, .12, 1.1, .12)), '#6f4f38'); S(G.box, m.clone().multiply(TR(x, 1.24, 0, 0, .12, .1, 4)), '#7c5a40'); S(G.box, m.clone().multiply(TR(x, .8, 0, 0, .06, .1, 4)), '#7c5a40'); } }
  { const c = M.playArea.reduce((a, p) => [a[0] + p[0] / 5, a[1] + p[1] / 5], [0, 0]), pts = M.playArea; info.play = c;
    const sh = new T.BufferGeometry(), v = []; pts.forEach((p, i) => { const q = pts[(i + 1) % 5]; v.push(c[0], .018, c[1], q[0], .018, q[1], p[0], .018, p[1]); }); const fl = v.slice(); for (let i = 0; i < fl.length; i += 9) { const t = fl.slice(i + 3, i + 6); fl.splice(i + 3, 6, ...fl.slice(i + 6, i + 9), ...t); } sh.setAttribute('position', new T.Float32BufferAttribute([...v, ...fl], 3)); sh.setAttribute('normal', new T.Float32BufferAttribute([...v, ...fl].map((_, i) => i % 3 === 1 ? 1 : 0), 3)); sh.setAttribute('color', new T.Float32BufferAttribute([...v, ...fl].map((_, i) => [.52, .3, .16][i % 3]), 3)); put(sh, mats.paving);
    pts.forEach((p, i) => { const q = pts[(i + 1) % 5], l = Math.hypot(q[0] - p[0], q[1] - p[1]), a = Math.atan2(q[0] - p[0], q[1] - p[1]); for (let s = 0; s < l; s += .55) { if (i === 4 && s < 2.2) continue; S(G.box, TR(p[0] + (q[0] - p[0]) * s / l, .4, p[1] + (q[1] - p[1]) * s / l, a, .05, .8, .07), '#4f7d5c'); } S(G.box, TR((p[0] + q[0]) / 2, .74, (p[1] + q[1]) / 2, a, .05, .06, i === 4 ? l * .7 : l), '#4f7d5c'); });
    const sx = c[0] + .3, sz = c[1] - 1.6; for (const k of [-1.5, 1.5]) for (const q of [-1, 1]) S(G.pole, TR(sx + k, 1.1, sz + q * .5, 0, .1, 2.3, .1, q * -.42), '#c8452f'); S(G.box, TR(sx, 2.12, sz, 0, 3.1, .1, .1), '#c8452f'); info.swing = [sx, 2.1 + up(sx, sz), sz];
    const lx = c[0] - .6, lz = c[1] + 3.6; S(G.box, TR(lx, 1.05, lz + 1.3, 0, .8, .08, .8), '#e0a93a'); for (const k of [-.35, .35]) for (const q of [-.35, .35]) S(G.pole, TR(lx + k, .75, lz + 1.3 + q, 0, .08, 1.5, .08), '#e0a93a'); S(G.gable, TR(lx, 1.5, lz + 1.3, 0, 1, .6, 1), '#3f6f8f'); S(G.box, TR(lx, .58, lz + .1, 0, .6, .06, 2.0, .52 * -1), '#d9dcd8'); 
    const seats = props.filter(p => p[0] === 'bench'); if (seats.length) info.bench = [seats[0][1], seats[0][2]]; else { const [bx, bz] = spot(M.eastMain, va + 5.6, -1, .9), k0 = near(bx, bz, w => w.kind === 'road'), m = TR(bx, 0, bz, Math.atan2(k0.px - bx, k0.pz - bz)); info.bench = [bx, bz]; for (const k of [0, .17, .34]) S(G.box, m.clone().multiply(TR(0, .45, k - .1, 0, 1.6, .05, .14)), '#8b6547'); for (const k of [.68, .88]) S(G.box, m.clone().multiply(TR(0, k, -.2, 0, 1.6, .14, .05)), '#8b6547'); for (const k of [-.65, .65]) S(G.box, m.clone().multiply(TR(k, .3, 0, 0, .08, .6, .5)), '#33383a'); } }
  // benches, bins, cycle stands and bottle banks, where OpenStreetMap has them
  for (const [kind, x, z, fx, fz] of props) { const m = TR(x, 0, z, Math.atan2(fx, fz)), A = (g, t, c) => S(g, m.clone().multiply(t), c);
    if (kind === 'bench') { for (const k of [-.18, 0, .18]) A(G.box, TR(0, .46, k, 0, 1.35, .06, .15), '#8b6547'); for (const k of [-.5, .5]) A(G.box, TR(k, .23, 0, 0, .12, .44, .46), '#8d8a84'); }
    else if (kind === 'waste_basket') { A(G.cyl, TR(0, .42, 0, 0, .46, .84, .46), '#2f4a3c'); A(G.cyl, TR(0, .88, 0, 0, .52, .1, .52), '#22352b'); A(G.box, TR(0, .7, .2, 0, .26, .12, .1), '#141a17'); }
    else if (kind === 'bicycle_parking') for (const k of [-.7, 0, .7]) { for (const q of [-.28, .28]) A(G.pole, TR(k, .3, q, 0, .06, .62, .06), '#b9bcbd'); A(G.box, TR(k, .62, 0, 0, .06, .06, .62), '#b9bcbd'); }
    else if (kind === 'recycling') ['#3d7a3f', '#2f5f93', '#8a4a6b'].forEach((c, i) => { A(G.round, TR((i - 1) * 1.05, .55, 0, 0, .92, 1.1, .92), c); A(G.cyl, TR((i - 1) * 1.05, .75, .46, 0, .24, .06, .24, Math.PI / 2), '#141516'); }); }
  if (village) V.furnish(scene, { solid, info, homeAt, put, flat, label, houses, pick, onHard: (x, z) => hard(x, z) || onStrip(x, z, .2), spare: (x, z, m) => !within(tarred, x, z) && !within(paved, x, z) && !inWood(x, z) && !onStrip(x, z, m) && !land.some(p => inside(p, x, z)) && !trees.some(t => Math.hypot(t.x - x, t.z - z) < m) && !M.stream.pts.some(p => Math.hypot(p[0] - x, p[1] - z) < m + 1) && !isPlay(x, z) && [...village.bowls, ...village.tennis].every(q => Math.hypot((q[0] + q[4]) / 2 - x, (q[1] + q[5]) / 2 - z) > 20 + m) });
  // where a lane that isn't yours joins, a cone on each side of its mouth
  if (village) for (const w of M.outer) for (const e of [0, 1]) { const at = (d, u) => w.at(e ? w.len - d : d, u), hits = d => { const p = at(d, 0); return near(p.x, p.z, q => q.kind === 'road').d; }; if (hits(0) > .6 || M.gates.some(g => Math.hypot(g.x - at(0, 0).x, g.z - at(0, 0).z) < 7)) continue; let d = 0; while (hits(d) < .5 && d < 9) d += .2; for (const u of [-1, 1]) { const { x, z } = at(d, u * Math.max(.5, w.hw - .35)); if (near(x, z, q => q.kind === 'road').d < .25 || homeAt(x, z, .2)) continue; solid.add(G.box, TR(x, .1, z, .3, .42, .07, .42), '#d9541f'); solid.add(G.cone, TR(x, .42, z, 0, .34, .66, .34), '#ea6a24'); solid.add(G.cyl, TR(x, .4, z, 0, .21, .13, .21), '#f7f4ea'); } }
  if (Water.any) {
    Water.furnish({ solid, X, info, over: crossed, clear: (x, z) => Math.hypot(x - info.bridge.x, z - info.bridge.z) > 1.9 && !homeAt(x, z, .3) }); }
  solid.meshes(mats.solid).forEach(o => scene.add(o)); win.meshes(mats.glass, false).forEach(o => scene.add(o)); X.into(scene);
  { const [x0, z0] = place.signAt ? spot(M.eastMain, M.eastMain.nearS(...M.toW(...place.signAt[0])), place.signAt[1], .75, 1.1) : spot(M.eastMain, 7, -1, .75, 1.1); const ry = M.VIEW + .05, feet = (x, z) => [-1.35, -.9, -.45, 0, .45, .9, 1.35].map(u => [x + Math.cos(ry) * u, z - Math.sin(ry) * u]);
    // the rule for street signs, on every map (from Nathan): always on solid ground. The whole width stands on firm grass, clear of water, roads, paths, buildings and garden walls. If the first choice breaks that, it takes the nearest place by the road that doesn't
    const walls = village ? village.walls : [], byWall = (x, z) => walls.some(l => { for (let i = 0; i + 3 < l.length; i += 2) { const dx = l[i + 2] - l[i], dz = l[i + 3] - l[i + 1], t = Math.max(0, Math.min(1, ((x - l[i]) * dx + (z - l[i + 1]) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - l[i] - dx * t, z - l[i + 1] - dz * t) < .45) return true; } return false; });
    const firm = (x, z) => near(x, z).d > .75 && feet(x, z).every(([a, b]) => !Water.inWater(a, b, .6) && !hard(a, b) && near(a, b).d > .15 && !onStrip(a, b, .1) && !onDrive(a, b, .1) && !homeAt(a, b, .3) && !byWall(a, b));
    let [x, z] = [x0, z0]; if (!firm(x, z)) seek: for (let q = .2; q < 14; q += .2) for (let k = 0; k < 24; k++) { const a = x0 + Math.cos(k * .2618) * q, b = z0 + Math.sin(k * .2618) * q; if (near(a, b).d < 4 && firm(a, b)) { x = a; z = b; break seek; } }
    info.sign = [x, z]; scene.add(nameplate(x, z, ry)); }   // one sign, where you turn in
  if (!place.turnBack) { const g = M.gates[0], [x, z] = spot(M.eastMain, 3.9, -1, .5, .5), o = new T.Group(), b = new Batch(); info.giveWay = [x, z]; b.add(G.box, TR(0, .85, 0, 0, .09, 1.7, .09), '#8d9092'); o.add(b.mesh());
    const tx = label('GIVE WAY', 256, 224, (c, w, h, s) => { c.clearRect(0, 0, w, h); c.lineJoin = 'round'; c.beginPath(); c.moveTo(20, 20); c.lineTo(w - 20, 20); c.lineTo(w / 2, h - 16); c.closePath(); c.fillStyle = '#f7f4ea'; c.fill(); c.lineWidth = 30; c.strokeStyle = '#c4281f'; c.stroke(); c.fillStyle = '#1b1b1b'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 27px Overpass, "Arial Narrow", Arial, sans-serif'; c.fillText('GIVE', w / 2, 68); c.fillText('WAY', w / 2, 98); });
    for (const k of [1, -1]) { const p = new T.Mesh(new T.PlaneGeometry(1.15, 1), new T.MeshLambertMaterial({ map: tx, alphaTest: .5 })); p.position.set(0, 1.75, k * .06); p.rotation.y = k > 0 ? 0 : Math.PI; p.castShadow = k > 0; o.add(p); } o.position.set(x, up(x, z), z); o.rotation.y = Math.atan2(g.dx, g.dz); scene.add(o); }   // both faces are printed, so it reads from where the camera stands

  // a village is greener than its tallest trees: fuller crowns, gardens, lane trees and the woods round about (see planting in village.js). Added last, so nothing else moves and
  // the leaves to sweep, which are laid by the first count of trees, stay where they were for anyone part way through
  let extras = []; if (village) {
    extras = V.planting({ trees, bushes, houses, info, seen: tall.others, data: { parwich: plantP }[place.id], homeAt, lampAt, treeTop, built: (x, z, m) => within(paved, x, z) || within(tarred, x, z) || onDrive(x, z, m) || onStrip(x, z, m) || isPlay(x, z), mown, land });
    const lit2 = new Float32Array(W * HH); for (let j = 0; j < HH; j++) for (let i = 0; i < W; i++) { const x = M.X0 + i + .5, z = M.Z0 + j + .5, n = j * W + i; if (cut[n] && V.rough(x, z, lawns)) cut[n] = 0; lit2[n] = cut[n] ? .1 : inWood(x, z) || within(copses, x, z) ? .82 : .1; } shed(trees, lit2); soak(lit2); map.needsUpdate = true;
  }
  // ---------- plant everything
  const cr = rng(5), broad = [canopyGeo(cr, 96, .92), canopyGeo(cr, 84, 1.12)], tuft = canopyGeo(cr, 34, .8), pineG = (() => { const b = new Batch(); [[1.0, 1.25, .1], [.8, 1.15, .85], [.58, 1.05, 1.55], [.36, .9, 2.2]].forEach(([w, h, y], i) => { const g = G.cone.clone(), p = g.attributes.position; for (let k = 0; k < p.count; k++) if (p.getY(k) < 0) { const a = Math.atan2(p.getX(k), p.getZ(k)), q = 1 + .18 * Math.sin(a * 6 + i); p.setX(k, p.getX(k) * q); p.setZ(k, p.getZ(k) * q); p.setY(k, p.getY(k) - .1 * Math.sin(a * 6 + i)); } g.computeVertexNormals(); b.add(g, TR(0, y + h / 2, 0, i, w * 2, h, w * 2), ['#5c7a4c', '#688757', '#769462', '#83a06d'][i]); }); return b.mesh().geometry; })(), trunkG = (() => { const g = new T.CylinderGeometry(.55, 1, 1, 7).toNonIndexed(); g.translate(0, .5, 0); g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; })();
  const kinds = new Map(), into = (geo, mat, m, c) => { let q = kinds.get(geo); if (!q) kinds.set(geo, q = { geo, mat, l: [] }); m.elements[13] += up(m.elements[12], m.elements[14]) - Water.dug(m.elements[12], m.elements[14]); q.l.push([m, c]); }, gold = ['#f0a428', '#e8842a', '#d9622a', '#f2bb3c', '#c94f26', '#e0962f', '#b8b041', '#f5c851'], col = c => new T.Color(c).multiplyScalar(.92 + r() * .2);
  for (const t_ of trees) {
    const ry = r() * 6.28, t = Water.inWater(t_.x, t_.z, .35) ? { ...t_, ...Water.ashore(t_.x, t_.z) } : t_;   // nothing grows in the water
    if (t.k) { const s = t.r * .62, sy = t.top ? (t.top - .6) / 3.1 : s * 1.75; into(pineG, mats.trunk, TR(t.x, .6, t.z, ry, s, sy, s), col('#ffffff')); into(trunkG, mats.trunk, TR(t.x, 0, t.z, ry, .16, 1 + sy * .3, .16), col('#6b4a35')); continue; }
    if (t.sp === 'p') {                                       // Scots and Corsican pine: a tall warm trunk with dark cushions on top
      const s = t.r * .8, h = t.top ? Math.max(1.6, t.top - s * 1.1) : 3.1 + t.r * .7; into(trunkG, mats.trunk, TR(t.x, 0, t.z, ry, .17, h + s * .4, .17), col('#a8623f')); const c = pick(['#5b7046', '#4f6644', '#667a4a']);
      into(broad[0], mats.canopy, TR(t.x, h + s * .55, t.z, ry, s, s * .62, s), col(c)); into(broad[0], mats.canopy, TR(t.x + Math.cos(ry) * s * .7, h - s * .25, t.z + Math.sin(ry) * s * .7, ry, s * .6, s * .4, s * .6), col(c)); continue;
    }
    const birch = t.sp && t.sp !== 'x' ? t.sp === 'b' : r() < .28, s = t.r * (birch ? .78 : 1), sy = t.top ? s * Math.max(.85, Math.min(1.75, t.top * .33 / s)) : s * (birch ? 1.25 : .95), mid = t.top ? Math.max(sy * .9, t.top - sy) : 1.5 + t.r * (birch ? .9 : .62) + s * .75, h = mid - sy * .75;
    into(trunkG, mats.trunk, TR(t.x, 0, t.z, ry, birch ? .13 : .1 + t.r * .07, Math.max(.3, h + s * .3), birch ? .13 : .1 + t.r * .07), col(birch ? '#e6ded0' : '#6e4c36'));
    const c = birch ? pick(['#f5c851', '#f2bb3c', '#dcc04a']) : pick(t.sp === 'o' ? ['#b9772e', '#c98a34', '#a8652c'] : t.sp === 'r' ? ['#d0402a', '#e0603a', '#c23a3c', '#e8802f'] : t.sp === 'g' ? ['#f0b83a', '#e3c04a', '#d9a02f'] : gold), v = r() < .5 ? 0 : 1; into(broad[v], mats.canopy, TR(t.x, mid, t.z, ry, s, sy, s), col(c));
    if (t.r > 2 && !birch) into(broad[v], mats.canopy, TR(t.x + Math.cos(ry) * s * .72, mid - sy * .4, t.z + Math.sin(ry) * s * .72, ry, s * .62), col(c));
  }
  for (const b_ of bushes) { const b = Water.inWater(b_.x, b_.z, .5) ? { ...b_, ...Water.ashore(b_.x, b_.z, .7) } : b_; const t = [tuft, mats.canopy, TR(b.x, b.r * .45, b.z, r() * 6, b.r * 1.3, b.r, b.r * 1.3), col(pick(b.hedge ? ['#55702f', '#5f7a35'] : b.w ? ['#b5622c', '#9c5a2e', '#7f7a37', '#c07a35'] : ['#6d7d38', '#7c8a3f', '#a8683a']))]; if (!(village && b.hedge && ways.over(b.x, b.z, .3))) into(...t); }
  { const q = rng(608); for (const [x, z, y, w, t, c] of clipped) if (!onStrip(x, z, .3) && !onDrive(x, z, .3)) into(tuft, mats.canopy, TR(x + (q() - .5) * .08, y * (.95 + q() * .1), z + (q() - .5) * .08, q() * 6.28, w * (.95 + q() * .15), t * (.94 + q() * .12), w * (.95 + q() * .15)), new T.Color(c).multiplyScalar(.9 + q() * .22)); }
  for (const e of extras) into(tuft, mats.canopy, TR(e.x, e.y, e.z, e.a, e.w, e.h, e.d), new T.Color(e.c));
  if (info.reeds?.length) { const g = Water.rushes(), q = rng(31), l = info.reeds.map(([x, z, y, k]) => [TR(x, y, z, q() * 6.28, k * (.85 + q() * .3), k, k), new T.Color('#fff').multiplyScalar(.85 + q() * .3)]); kinds.set(g, { geo: g, mat: mats.trunk, l }); }
  info.grove = new Grove(scene, [...kinds.values()].map(q => [q.geo, q.mat, q.l, village && q.geo === tuft]));
  info.trees = trees; info.lampAt = lampAt; info.houses = houses; info.homeAt = homeAt; info.surveyed = surveyed;

  // ---------- pools of lamplight
  const disc = label('', 64, 64, (c) => { const g = c.createRadialGradient(32, 32, 1, 32, 32, 32); g.addColorStop(0, 'rgba(255,190,110,.85)'); g.addColorStop(.45, 'rgba(255,165,80,.3)'); g.addColorStop(1, 'rgba(255,150,60,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  info.pool = new T.MeshBasicMaterial({ map: disc, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0 });
  for (const [x, z] of info.lamps) scene.add(new T.Mesh(drape(new T.PlaneGeometry(9, 9).rotateX(-Math.PI / 2).translate(x, .1, z)), info.pool));
  return info;
}

// ---------- the leaves you sweep. Deepest under the biggest trees, in corners out of the wind, and at the lettered spots on the Quintilis plan. Wet where the rain gathers.
export function makeLeaves(info) {
  const r = rng(77), L = { x: [], z: [], y: [], side: [], tar: [] };
  const lump = (x, z) => { let d = 0; for (const [sx, sz, a] of M.spots) { d += a * Math.exp(-((x - sx) ** 2 + (z - sz) ** 2) / 75); } return d; };
  const push = (x, z, y, sd, tar) => { L.x.push(x); L.z.push(z); L.y.push(y); L.side.push(sd); L.tar.push(tar && M.held(x, z) > 0 ? 1 : 0); };
  const hid = (x, z) => info.standing.some(o => { const a = x - o.x, b = z - o.z, f = a * o.dx + b * o.dz, q = a * o.dz - b * o.dx; return Math.abs(f) < o.l && Math.abs(q) < o.w; });   // under a parked car or the van
  const lay = (w, x, z, side, m) => {   // side: 0 in the middle, 1 at the edge. m scales the chance of a leaf here
    const clump = .55 + .9 * Math.abs(Math.sin((x + z) * .19) * Math.sin((x - z * .6) * .083 + 1.3)), dens = (1.6 + .5 * lump(x, z) + 1.3 * info.litter(x, z)) * (.3 + 1.5 * sheltered(x, z)) * clump * (.55 + 1.1 * side ** 3);
    for (let c = dens * m; c > 0 && r() < c; c--) { const a = x + (r() - .5) * .5, b = z + (r() - .5) * .5, n = near(a, b, M.tarmac); if (n.w === w && n.d < -.06 && M.held(a, b) > .1) push(a, b, .075 + r() * .05 + Math.min(.12, dens * .008), w.side, hid(a, b) ? 0 : 1); }
  };
  const lo = streets.drive[0][0]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < lo.length; i += 2) { x0 = Math.min(x0, lo[i]); x1 = Math.max(x1, lo[i]); z0 = Math.min(z0, lo[i + 1]); z1 = Math.max(z1, lo[i + 1]); }
  for (let x = x0; x < x1; x += .5) for (let z = z0; z < z1; z += .5) { const n = near(x, z, M.tarmac); if (n.w && n.w.kind === 'road' && n.d < .2) { const kd = M.kerb(x, z).d; lay(n.w, x, z, kd < 0 ? Math.max(0, 1 + kd / n.w.hw) : .45, .59); } }   // every corner of the real road and its pavements, turning heads and all
  for (const w of M.paths) for (let s = 0; s < w.len; s += .5) for (let o = -1; o <= 1; o += .5) { const p = w.at(s, o * (w.hw - .2)); lay(w, p.x, p.z, Math.abs(o), .5); }
  for (const w of [...M.roads, ...M.paths, ...M.tracks]) for (let s = 0; s < w.len; s += .4) for (let k = 0; k < 3; k++) {   // the ones that stay on the verge and in the woods
    const tr = w.kind === 'track', sd = r() < .5 ? -1 : 1, off = tr ? (r() * 2 - 1) * 3 : sd * (w.hw + .25 + r() * 5), p = w.at(s, off), n = near(p.x, p.z, M.tarmac), a = info.litter(p.x, p.z);
    if (n.d < .2 || r() > (n.d < 1.4 ? .1 : .05) + a * .9) continue; push(p.x, p.z, .05 + r() * .06, w.side, 0);
  }
  // ---------- pushed out of the wheel tracks by passing cars. Moved, never removed, and always in the same order, so there is just as much to sweep and a saved street still fits
  const tr = rng(515), tracks = info.tyres, on = (x, z) => M.kerb(x, z).d < -.06;
  for (let i = 0; i < L.x.length; i++) {
    const x = L.x[i], z = L.z[i], t = L.tar[i] && on(x, z) && tracks.at(x, z); if (!t || tr() > .92 * t.clear) continue;
    for (let k = 0; k < 4; k++) { const u = tr() < .35 ? t.between + (tr() - .5) * .4 : t.inner ? (tr() - .5) * .4 : t.h - .04 - tr() * .25, o = t.sd * u - t.sd * t.u, a = x + t.p.dz * o, b = z - t.p.dx * o; if (!on(a, b) || hid(a, b) || M.held(a, b) <= .1 || near(a, b, M.tarmac).w.side !== L.side[i]) continue; L.x[i] = a; L.z[i] = b; break; }
  }
  // ---------- leaves washed down to each drain and stuck there
  const dr = rng(808), clog = drains.map(([x, z, nx, nz], k) => { const ids = [], q = near(x, z, M.tarmac), on = M.paths.length && k === drains.length - 1; for (let i = 0, n = Math.round(26 * flows[k]); i < n; i++) { const u = (dr() + dr() - 1) * (on ? .6 : 1.25 * flows[k]), v = on ? (dr() + dr() - 1) * .6 : dr() * dr() * .95 - .15, a = x + nz * u + nx * v, b = z - nx * u + nz * v, n = near(a, b, M.tarmac); if (!n.w || n.d > -.06) continue; const free_ = !hid(a, b); push(a, b, .09 + .16 * Math.exp(-(u * u + v * v) * 3) * dr(), (q.w || n.w).side, free_ ? 1 : 0); if (free_) ids.push(L.x.length - 1); } return ids; });
  // ---------- and gathered in the dips where rain stands with no drain to take it
  for (const [x, z, size] of dips) { const ids = [], R = .8 + 1.3 * size; for (let i = 0, n = 16 + Math.round(48 * size); i < n; i++) { const t = dr() * 6.283, d = Math.sqrt(dr()) * R, a = x + Math.cos(t) * d, b = z + Math.sin(t) * d, q = near(a, b, M.tarmac); if (!q.w || q.d > -.06) continue; const free_ = !hid(a, b); push(a, b, .08 + .05 * dr(), q.w.side, free_ ? 1 : 0); if (free_) ids.push(L.x.length - 1); } clog.push(ids); }
  // ---------- deep banks: where the wind has piled everything against the kerb, and right across a path or two
  const b = rng(404), banks = [], cand = [], first = L.x.length, bank = new Array(first).fill(0);
  for (const w of [...M.roads, ...M.paths]) for (let s = 7; s < w.len - 6; s += 2) for (const sd of w.kind === 'path' ? [0] : [1, -1]) {
    const p = w.at(s, sd * w.hw * .7), n = near(p.x, p.z, M.tarmac), e = sd ? M.rim(w, s, sd) : w.hw; if (n.w !== w || e > w.hw + .8 || [-5, 5].some(o => { const e = w.at(s + o, sd * w.hw * .7); return near(e.x, e.z, q => M.tarmac(q) && q !== w).d < 1; }) || info.standing.some(o => Math.hypot(o.x - p.x, o.z - p.z) < 7)) continue;
    const q = w.at(s, sd * (w.hw + 1.5)); cand.push({ w, s, sd, e, x: p.x, z: p.z, v: lump(p.x, p.z) / 5 + info.litter(q.x, q.z) * 1.2 + sheltered(p.x, p.z) * 1.1 + b() * .4 });
  }
  cand.sort((p, q) => q.v - p.v); for (const c of cand) if (banks.length < (village ? 40 : 22) && banks.every(o => Math.hypot(o.x - c.x, o.z - c.z) > (banks.length < 9 ? 15 : 19))) { c.h = banks.length < 8 ? 1.15 : .7 + b() * .3; c.l = 3.2 + b() * 2.2 + (banks.length < 8 ? 1 : 0); banks.push(c); }
  const inPile = [], pile = i => i < first ? -1 : inPile[i - first][0];
  for (const c of banks) for (let i = 0, n = Math.round(c.l * (c.sd ? 62 : 48)); i < n; i++) {
    const u = b() * 2 - 1, v = c.sd ? b() : b() * 2 - 1, wob = Math.sin(c.s + u * 5) * .22, off = c.sd ? c.sd * (.75 + wob + v * (c.e - .45 - wob)) : v * (c.w.hw + .1), p = c.w.at(c.s + u * c.l, off), n = near(p.x, p.z, M.tarmac);
    if (n.w !== c.w || n.d > .3 || hid(p.x, p.z)) continue;
    const e = Math.pow(1 - u * u, .7) * (c.sd ? (v < .7 ? v / .7 : (1 - v) / .3 * .6 + .4) : 1 - v * v * .6), h = c.h * e * e * (3 - 2 * e) * (.85 + .15 * Math.sin(u * 9 + c.s)); push(p.x, p.z, .1 + h * (.75 + b() * .3), c.w.side, 1); bank[L.x.length - 1] = Math.max(.02, h); inPile.push([banks.indexOf(c), u, v]);
  }
  // ---------- other places for them, for when they drift back (see drift.js). Each pile has up to three more spots of the same kind, on the same side of the street, and place 0 is where it starts
  const sites = banks.map(c => [c]), used = banks.slice(); for (let t = 0; t < 3; t++) for (const s of sites) { const c = s[0], find = m => cand.find(q => q.w.side === c.w.side && !q.sd === !c.sd && used.every(u => Math.hypot(u.x - q.x, u.z - q.z) > m)), o = find(10) || find(5.5); if (o) { used.push(o); s.push({ ...o, l: c.l, h: c.h }); } }
  const pileTo = (i, t) => { const [k, u, v] = inPile[i - first], c = sites[k][t]; for (let m = 1; m > .1; m *= .8) { const wob = Math.sin(c.s + u * m * 5) * .22, off = c.sd ? c.sd * (.75 + wob + v * m * (c.e - .45 - wob)) : v * m * (c.w.hw + .1), p = c.w.at(c.s + u * m * c.l, off), n = near(p.x, p.z, M.tarmac); if (n.w === c.w && n.d <= .3 && !hid(p.x, p.z) && M.held(p.x, p.z) > 0) return [p.x, p.z]; } return [c.x, c.z]; };
  // a single leaf comes down near where another one lies, so it's still deepest under the trees and out of the wind, in patches that differ each time. It keeps to its own 12 m square, as the drawing needs
  const inDrain = new Set(clog.flat()), squares = new Map(), square = (x, z, sd) => (Math.floor(x / 12) * 1000 + Math.floor(z / 12)) * 8 + sd, X = L.x.slice(), Z = L.z.slice();
  const roams = i => i < first && L.tar[i] === 1 && !wet[i] && !inDrain.has(i);
  const leafTo = (i, t) => { if (!squares.size) for (let j = 0; j < first; j++) if (roams(j)) { const k = square(X[j], Z[j], L.side[j]); squares.has(k) || squares.set(k, []); squares.get(k).push(j); }
    const q = rng(i * 13 + t * 7919 + 1), k = square(X[i], Z[i], L.side[i]), l = squares.get(k); q(); for (let n = 0; n < 9; n++) { const j = l[q() * l.length | 0], x = X[j] + (q() - .5) * 1.4, z = Z[j] + (q() - .5) * 1.4; if (n < 6 && q() > .15 + 1.3 * Math.abs(Math.sin((x + z * .6) * .37 + t * 2.1) * Math.sin((x * .7 - z) * .33 + t * 4.7))) continue; if (square(x, z, L.side[i]) !== k || hid(x, z) || M.held(x, z) <= .1) continue; const e = near(x, z, M.tarmac); if (e.w && e.w.side === L.side[i] && e.d < -.06) return [x, z]; } return [X[i], Z[i]]; };
  const wet = L.x.map((x, i) => bank[i] ? 0 : info.puddles.some(p => Math.hypot(p.x - x, p.z - L.z[i]) < p.R * .72) ? 1 : 0);
  if (Water.any) L.x.forEach((x, i) => { if (!L.tar[i]) L.y[i] -= Water.sunk(x, L.z[i]); });   // those by the water lie on its banks or float
  return { ...L, wet, n: L.x.length, targets: L.tar.reduce((a, b) => a + b, 0), first, bank, banks, clog, sites, pile, pileTo, roams, leafTo };
}
