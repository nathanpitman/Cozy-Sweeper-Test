// The edge of a road with no kerb. Rule from Nathan (his picture of Kiln Lane, Parwich, is in reference/parwich): the tarmac doesn't stop in a clean line, the grass and dirt creep over it unevenly.
// This lays a strip of the same grass along every such edge, and the ragged front of it is cut out as it is drawn (`verge` in gfx.js). Kerbs, pavements, paths, drives and dropped kerbs keep their clean edges.
// It is only a picture: what can be driven and swept stays the same
import * as T from './lib/three.js';
import * as M from './map.js';
const STEP = .6, FADE = 1.2, ACROSS = [[-.36, .004], [-.02, .0655], [.3, .0655], [.78, .0655]];

// rings: outlines of the roads. firm(x, z): something with a clean edge is there. tar(x, z): more tarmac is there
export function verge({ put, mats, rings, firm, tar }) {
  const pos = [], col = [], idx = []; let metres = 0, runs = 0; const at = [];
  for (const ring of rings.flat(2)) {
    const n = ring.length / 2, pts = []; for (let i = 0; i < n; i++) { const a = [ring[i * 2], ring[i * 2 + 1]], j = (i + 1) % n, b = [ring[j * 2], ring[j * 2 + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .01) continue; const m = Math.max(1, Math.round(l / STEP)); for (let k = 0; k < m; k++) pts.push([a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m]); }
    const N = pts.length; if (N < 8) continue;
    const out = pts.map((p, i) => { const a = pts[(i + N - 1) % N], b = pts[(i + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let x = (b[1] - a[1]) / l, z = -(b[0] - a[0]) / l; if (tar(p[0] + x * .1, p[1] + z * .1) && !tar(p[0] - x * .1, p[1] - z * .1)) { x = -x; z = -z; } return [x, z]; });
    const open = pts.map((p, i) => { const [x, z] = out[i]; return !tar(p[0] + x * .12, p[1] + z * .12) && tar(p[0] - x * .2, p[1] - z * .2) && ![.05, .14, .3].some(o => firm(p[0] + x * o, p[1] + z * o)); });
    pts.forEach(([x, z], i) => { if (x < M.X0 + 1.5 || z < M.Z0 + 1.5 || x > M.X0 + M.SX - 1.5 || z > M.Z0 + M.SZ - 1.5) open[i] = false; });      // the edge of the map itself
    const start = open.indexOf(false), first = start < 0 ? 0 : start; let run = [];
    const lay = () => { if (run.length > 3) { const s = [0]; for (let k = 1; k < run.length; k++) s.push(s[k - 1] + Math.hypot(pts[run[k]][0] - pts[run[k - 1]][0], pts[run[k]][1] - pts[run[k - 1]][1])); const L = s.at(-1), whole = start < 0; metres += L; runs++; run.forEach((i, k) => { const f = whole ? 1 : Math.min(1, s[k] / FADE, (L - s[k]) / FADE), b = pos.length / 3; for (const [d, y] of ACROSS) { pos.push(pts[i][0] - out[i][0] * d, y, pts[i][1] - out[i][1] * d); col.push((d + .4) / 1.2, f, 0); } if (k) for (let q = 0; q < ACROSS.length - 1; q++) { const A = b - ACROSS.length + q, B = b + q, u = [pos[A * 3], pos[A * 3 + 2]], v = [pos[B * 3], pos[B * 3 + 2]], w = [pos[A * 3 + 3], pos[A * 3 + 5]], up = (v[1] - u[1]) * (w[0] - u[0]) - (v[0] - u[0]) * (w[1] - u[1]) > 0; idx.push(...(up ? [A, B, A + 1, B, B + 1, A + 1] : [A, A + 1, B, B, A + 1, B + 1])); } if (k % 8 === 4) at.push([...pts[i], ...out[i]]); }); } run = []; };
    for (let k = 0; k <= N; k++) { const i = (first + k) % N; if (open[i] && k < N + (start < 0 ? 1 : 0)) run.push(i); else lay(); } lay();
  }
  if (!idx.length) return { metres: 0, runs, at };
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  return { metres: Math.round(metres / .7), runs, at, tris: idx.length / 3, mesh: put(g, mats.verge, true) };
}
