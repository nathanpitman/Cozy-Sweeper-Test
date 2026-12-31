// Garage courts, lay-bys and footpaths at Holbeck, drawn after Nathan's satellite pictures of the real ones (reference/holbeck/06 to 10). Where they are comes from tools/make-streets.py.
// Each court is pale concrete between two rows of garages, with KEEP CLEAR painted across the way in and a brick wall joining the two rows at the other end.
import * as T from './lib/three.js';
import * as M from './map.js';
import { drape, rise as up } from './ground.js';
import { G, TR, mats } from './gfx.js';
import { BRICK, COPE } from './detail.js';
const { streets } = M, WHITE = '#e9e2d2';

// the walls, in pieces short enough to follow the ground and to stop the sweeper. Taller than a parking wall, lower than the garages
export function walls(X, info) {
  for (const l of streets.ends || []) for (let i = 0; i + 3 < l.length; i += 2) {
    const [x0, z0, x1, z1] = l.slice(i, i + 4), L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.2)), ry = Math.atan2(-(z1 - z0), x1 - x0), at = t => [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t];
    for (let k = 0; k < n; k++) { const [x, z] = at((k + .5) / n); X.at(TR(x, 0, z, ry), up(x, z)); X.add(G.box, TR(0, .62, 0, 0, L / n + .03, 1.6, .22), '#b06d50', BRICK); X.add(G.box, TR(0, 1.46, 0, 0, L / n + .05, .09, .3), '#b3a899', COPE); info.walls.push([...at(k / n), ...at((k + 1) / n)]); }
  }
}
export const surfaces = ({ put, flat, shape }) => { if (shape.courts) put(flat(shape.courts, .024), mats.concrete); if (shape.brick) put(flat(shape.brick, .0635), mats.blocks); };

// broken white lines between the places in a lay-by, and KEEP CLEAR, to be read by a driver on the road
export function lines({ marks, scene, label }) {
  for (const [x, z, dx, dz, nose, w, d, red] of streets.bays) { if (!red) continue; const a = Math.atan2(dx, dz), l = nose ? d : w, u = nose ? w : d; for (const k of [-1, 1]) for (let i = 0, n = nose ? 6 : 3; i < n; i++) { const t = (i + .5) / n - .5; if (nose) marks.add(G.box, TR(x + dz * k * u / 2 + dx * t * l, .068, z - dx * k * u / 2 + dz * t * l, a, .08, .006, l / n * .55), WHITE); else marks.add(G.box, TR(x + dx * k * l / 2 + dz * t * u, .068, z + dz * k * l / 2 - dx * t * u, a, u / n * .55, .006, .08), WHITE); } }
  if (!streets.mouths) return; const tx = label('KEEP CLEAR', 256, 200, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = WHITE; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 100px Overpass, "Arial Narrow", Arial, sans-serif'; c.fillText('KEEP', w / 2, 52, w - 12); c.fillText('CLEAR', w / 2, 152, w - 12);
    const r = M.rng(77); c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 420; i++) { c.globalAlpha = .35 + r() * .5; c.beginPath(); c.arc(r() * w, r() * h, .8 + r() * 2.6, 0, 7); c.fill(); } }), mat = new T.MeshLambertMaterial({ map: tx, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), P = [], N = [], U = [], I = [];
  for (const [x, z, dx, dz, w] of streets.mouths) { const W = Math.min(3.7, w * .72), H = W * .74, c = H / 2 + .35, g = new T.PlaneGeometry(W, H, 6, 5).rotateX(-Math.PI / 2).applyMatrix4(TR(x + dx * c, .069, z + dz * c, Math.atan2(dx, dz))), n = P.length / 3; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); U.push(...g.attributes.uv.array); for (const i of g.index.array) I.push(n + i); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); const o = new T.Mesh(drape(g), mat); o.receiveShadow = true; scene.add(o);
}

// ---------- where a footpath carries on but the sweeper can't follow. From Nathan: the tarmac doesn't change colour there, and bollards say so
// Looks all round the edge of the swept paths, and of the road with its parking, for tarmac footpath that leads away. Each opening is the stretch of edge it leaves by, and a row of bollards across it a step further on
let found; export function openings(foot) {
  if (found) return found; const free = (x, z) => foot(x, z) && M.near(x, z, M.drivable).d > .25, rims = [], out = [];
  for (const w of M.paths) {
    const rim = [], side = k => { for (let i = 0, n = Math.ceil(w.len / .2); i <= n; i++) { const p = w.at(k > 0 ? w.len * i / n : w.len * (1 - i / n)); rim.push([p.x + p.dz * w.hw * k, p.z - p.dx * w.hw * k, p.dz * k, -p.dx * k]); } };
    const cap = (e, k) => { const p = w.at(e); for (let i = 1; i < 16; i++) { const a = i / 16 * Math.PI, c = Math.cos(a), s = Math.sin(a), dx = k * (p.dz * c + p.dx * s), dz = k * (-p.dx * c + p.dz * s); rim.push([p.x + dx * w.hw, p.z + dz * w.hw, dx, dz]); } };
    side(1); cap(w.len, 1); side(-1); cap(0, -1); rims.push(rim);
  }
  for (const r of streets.drive.flat()) { const rim = [], n = r.length / 2; for (let i = 0; i < n; i++) { const a = [r[i * 2], r[i * 2 + 1]], j = (i + 1) % n, b = [r[j * 2], r[j * 2 + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, m = Math.ceil(l / .2); let nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l; if (M.near((a[0] + b[0]) / 2 + nx * .1, (a[1] + b[1]) / 2 + nz * .1, w => w.kind === 'road').d < 0) { nx = -nx; nz = -nz; } for (let k = 0; k < m; k++) rim.push([a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m, nx, nz]); } rims.push(rim); }
  const lead = ([x, z, dx, dz]) => { let best = 0, to = null; for (const a of [0, .3, -.3, .6, -.6, .9, -.9]) { const c = Math.cos(a), s = Math.sin(a), ex = dx * c + dz * s, ez = dz * c - dx * s; let v = .5; while (v < 4 && free(x + ex * v, z + ez * v)) v += .15; if (v > best + .1) { best = v; to = [ex, ez]; } } return best > 2.6 ? to : null; };
  for (const rim of rims) { let run = []; const end = () => { if (run.length > 2) out.push(run); run = []; }; for (const q of rim) { const to = M.held(q[0], q[1]) > 1 && lead(q); to ? run.push([q[0], q[1], ...to]) : end(); } end(); }
  found = []; for (const run of out) {
    const [x, z, dx, dz] = run[run.length >> 1]; let v = .5; while (v < 1.4 && M.near(x + dx * v, z + dz * v, M.drivable).d < .55) v += .1; const cx = x + dx * v, cz = z + dz * v, reach = k => { let u = 0; while (u < 3 && free(cx + dz * k * u, cz - dx * k * u)) u += .05; return u; }, l = reach(1), r = reach(-1), W = l + r, n = Math.max(2, Math.round(W / 1.05)), row = Array.from({ length: n }, (_, k) => { const u = (k + .5) / n * W - r; return [cx + dz * u, cz - dx * u]; });
    if (W < .7 || found.some(o => o.row.some(b => row.some(c => Math.hypot(b[0] - c[0], b[1] - c[1]) < 1.3)))) { if (W >= .7) found.push({ edge: run, row: [] }); continue; } found.push({ edge: run, row }); }
  return found;
}
export function bollards({ solid, info, foot }) {
  const inWall = (x, z) => info.walls.some(([a, b, c, d]) => { const u = c - a, v = d - b, k = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))); return Math.hypot(a + u * k - x, b + v * k - z) < .3; });
  info.bollards = openings(foot).flatMap(o => o.row).filter(b => !inWall(...b));
  for (const [x, z] of info.bollards) { solid.add(G.cyl, TR(x, .42, z, 0, .2, .84, .2), '#2f3a36'); solid.add(G.cyl, TR(x, .68, z, 0, .215, .12, .215), '#f4f0e6'); solid.add(G.ball, TR(x, .84, z, 0, .2, .14, .2), '#2f3a36'); }
}
