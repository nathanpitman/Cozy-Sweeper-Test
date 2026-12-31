// Bus stops: a white flag on a post with a timetable, and a stone shelter where there is one.
// Where they stand is OpenStreetMap's (bus_stop in a village's `spots`) or the national list's (`stops` in places.js, on main roads), and only stops that have a sign in real life are drawn: the national list of stops says which do (see docs/quintilis-inputs.md).
// The shelter by the green in Parwich was drawn by eye from a photograph; the photograph isn't used in the game. How the flags look is made up.
import * as T from './lib/three.js';
import * as M from './map.js';
import { G, TR } from './gfx.js';
import { rise } from './ground.js';
import { hip } from './landmarks.js';
import { STONE, QUOIN, TILE, BOARD } from './detail.js';
const { near } = M, W = 2.7, D = 2.2, E = 1.95, LIME = '#cfc8b6', SAND = '#c9ac7c', POST = '#8b8f91';   // the shelter's width along the road, depth and height to the eaves, in the game's own units

const flag = () => {
  const c = document.createElement('canvas'); c.width = 128; c.height = 176; const g = c.getContext('2d'), box = (x, y, w, h, r, f) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  g.fillStyle = '#f7f4ea'; g.fillRect(0, 0, 128, 176); box(0, 0, 128, 104, 0, '#1f3f5b'); box(24, 18, 80, 62, 10, '#f7f4ea'); box(32, 27, 64, 27, 4, '#1f3f5b'); for (const x of [34, 80]) { box(x, 62, 14, 9, 3, '#1f3f5b'); box(x, 78, 14, 12, 3, '#f7f4ea'); }   // the front of a bus
  g.fillStyle = '#1f3f5b'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 26px sans-serif'; g.fillText('Bus stop', 64, 130, 116); box(0, 156, 128, 20, 0, '#3fa39a');
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
};

// taken(x, z, m): something already stands within m of there. Each goes at the roadside nearest its real place where all of it is clear.
// Gives back the shelters and posts, for whatever is put in afterwards
export function busStops({ scene, X, solid, stops, sheltered, taken }) {
  const out = [], mat = stops.length && (t => new T.MeshLambertMaterial({ map: t }))(flag());
  stops.forEach(([, x0, z0, main], n) => {   // main: on a main road, which isn't swept
    const q = near(x0, z0, w => w.kind === (main ? 'outer' : 'road')), w = q.w, s0 = w.nearS(q.px, q.pz), side = Math.sign((x0 - q.px) * (w.at(s0, 1).x - w.at(s0, 0).x) + (z0 - q.pz) * (w.at(s0, 1).z - w.at(s0, 0).z)) || 1, roof = sheltered.includes(n); let at = null;
    for (const gap of [.75, .95, 1.2, 1.6, 2.1, 2.7]) for (let k = 0; k < 33 && !at; k++) {   // gap: from the edge of the road to the front of the shelter, or to the post
      const s = s0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .25, r = M.rim(w, s, side) + gap, c = w.at(s, side * w.hw), b = w.at(s, side * (w.hw + 1)), ux = b.x - c.x, uz = b.z - c.z, o = w.at(s, 0), x = o.x + ux * (r + (roof ? D / 2 : 0)), z = o.z + uz * (r + (roof ? D / 2 : 0)), ry = Math.atan2(-ux, -uz), P = (a, d) => [x + Math.cos(ry) * a + Math.sin(ry) * d, z - Math.sin(ry) * a + Math.cos(ry) * d];
      let ok = true; if (roof) { for (let a = -W / 2 - .5; a <= W / 2 + .3 && ok; a += .3) for (let d = -D / 2 - .15; d <= D / 2 + .2 && ok; d += .25) { const [e, f] = P(a, d); ok = near(e, f).d > .35 && !taken(e, f, .2); } } else ok = near(x, z).d > .35 && !taken(x, z, .3);
      if (ok) at = { x, z, ry, P, w: roof ? W : .3, d: roof ? D : .3, roof, moved: Math.hypot(x - x0, z - z0) / M.SCALE };
    }
    if (!at) { console.warn('no room for the bus stop at', x0, z0); return; } out.push(at);
    const { x, z, ry, P } = at, end = Math.cos(ry - Math.PI / 2 - M.VIEW) > Math.cos(ry + Math.PI / 2 - M.VIEW) ? -1 : 1;   // the end of the shelter the camera sees has the window, bin and post
    const [px, pz] = at.post = roof ? P(end * (W / 2 - .1), D / 2 + .32) : [x, z], S = (g, t, c) => solid.add(g, TR(px, 0, pz, ry).multiply(t), c);
    S(G.pole, TR(0, 1.45, 0, 0, .09, 2.9, .09), POST); S(G.box, TR(0, 1.3, .07, 0, .3, .44, .05), '#2b2e31'); S(G.box, TR(0, 1.3, .1, 0, .24, .38, .02), '#f7f4ea');
    // the flag reaches out along the kerb line, and is turned a little to the camera
    const face = ry + end * Math.PI / 2, off = Math.atan2(Math.sin(M.VIEW - face), Math.cos(M.VIEW - face)), a = face + Math.max(-.7, Math.min(.7, off)); for (const k of [0, 1]) { const f = new T.Mesh(new T.PlaneGeometry(.5, .69), mat), e = k ? -.01 : .01; f.position.set(px + Math.cos(a) * .3 + Math.sin(a) * e, rise(px, pz) + 2.5, pz - Math.sin(a) * .3 + Math.cos(a) * e); f.rotation.y = a + k * Math.PI; f.castShadow = !k; scene.add(f); }   // printed on both sides
    if (!roof) return;
    const hs = [-1, 0, 1].flatMap(a => [-1, 0, 1].map(b => rise(...P(a * W / 2, b * D / 2)))), base = Math.max(...hs), dig = base - Math.min(...hs) + .2, B = (a, y, b, sx, sy, sz, col, k, eave) => X.add(G.box, TR(a, y, b, 0, sx, sy, sz), col, k, eave), T_ = .24, H = E + dig, y = (E - dig) / 2;
    X.at(TR(x, 0, z, ry), base); B(0, .04 - dig / 2, .1, W + .1, dig + .08, D + .3, '#a9a49a');
    B(0, y, -D / 2 + T_ / 2, W, H, T_, LIME, STONE, E); for (const s of [-1, 1]) { B(s * (W / 2 - T_ / 2), y, 0, T_, H, D, LIME, STONE, E); B(s * (W / 2 - .2), y, D / 2 - .17, .46, H, .4, SAND, QUOIN, E); B(s * (W / 2 - .17), y, -D / 2 + .17, .4, H, .4, SAND, QUOIN, E); }   // rubble walls, dressed stone at the corners
    B(0, E - .14, D / 2 - .17, W, .28, .34, '#4a4038', BOARD); B(0, .5, -D / 2 + .5, W - .6, .08, .42, '#8b6547'); for (const s of [-.7, .7]) B(s, .25, -D / 2 + .5, .1, .5, .36, '#6b4f39');   // a beam over the open front, and a bench
    B(0, E + .03, 0, W + .36, .1, D + .36, '#3a3a3b'); X.add(hip(W + .44, D + .44, 1.5), TR(0, E + .07, 0), '#6a6863', TILE); X.add(G.ball, TR(0, E + 1.56, 0, 0, .3, .2, .2), '#4b4a48');
    { const u = end * (W / 2 + .01), g = -.12; B(u, 1.15, g, .08, .98, 1.12, SAND); for (const s of [-.25, .25]) B(u + end * .02, 1.15, g + s, .08, .76, .38, '#2b3440'); }   // a window with a stone bar down the middle
    { const [e, g] = P(end * (W / 2 + .36), -.35), b = (y, r, h, c) => solid.add(G.cyl, TR(e, y, g, 0, r, h, r), c); b(.36, .4, .72, '#26292c'); b(.76, .46, .1, '#1b1d20'); }   // and a bin
  });
  return out;
}
// is a place in a shelter, or within m of one or of a post?
export const within = (l, x, z, m = 0) => l.some(o => { const a = x - o.x, b = z - o.z, s = Math.sin(o.ry), c = Math.cos(o.ry); return Math.hypot(x - o.post[0], z - o.post[1]) < .15 + m || Math.abs(a * c - b * s) < o.w / 2 + m && Math.abs(a * s + b * c) < o.d / 2 + m; });
// would something growing here hide a shelter from the camera?
export const hides = (l, x, z) => l.some(o => { const a = x - o.x, b = z - o.z, s = Math.sin(M.VIEW), c = Math.cos(M.VIEW), f = a * s + b * c; return o.roof && f > 0 && f < 5.5 && Math.abs(a * c - b * s) < 2.6; });
