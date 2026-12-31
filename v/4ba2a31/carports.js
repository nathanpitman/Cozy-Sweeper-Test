// The timber car ports behind the homes at Tawny Owl Square, by eye from Nathan's picture from the air (reference/tawnyowl/06): open frames of dark beams on posts, one row over the parked cars.
// The sweeper fits underneath, and the posts are solid. Where each stands is `ports` in make-streets.py
import { Batch, G, TR, mats } from './gfx.js';

export const BLOCKS = { red: '#a8625a', brown: '#a98a74', sand: '#cfae80', stone: '#aa9f95', buff: '#c2ac90', pale: '#b9b2a6' };   // what each kind of paving looks like when it is clean
const WOOD = '#5d4a3a', DARK = '#4a3b2f', TOP = 2.15;

export function carports({ info, scene, ports }) {
  const wood = new Batch(44, true, true);
  info.ports = ports; info.posts ||= []; info.off ||= [];
  for (const [x, z, fx, fz, w, d, n] of ports) {
    // u along the back, v out from it
    const at = (u, v) => [x + fz * u + fx * v, z - fx * u + fz * v], ry = Math.atan2(fx, fz), bar = (u, v, y, a, h, l, c = WOOD) => { const [X, Z] = at(u, v); wood.add(G.box, TR(X, y, Z, ry, a, h, l), c); };
    const rows = n > 3 ? [-1, 0, 1] : [-1, 1];
    for (const k of rows) for (const v of [-.12, d - .1]) { const u = k * (w / 2 - .08); bar(u, v, TOP / 2, .16, TOP, .16, DARK); const [X, Z] = at(u, v); info.posts.push({ x: X, z: Z, r: .1 }); info.off.push({ x: X, z: Z, dx: fx, dz: fz, l: .9, w: .9 }); }   // off: no leaf lies where the brushes can't get at it
    // nor under a port for one car or two, which is too tight to turn in, nor in the thin strip behind the cars, or between the end car and the fence
    for (const [u, v, l, k] of [[0, -.4, 1.05, w / 2 + 1.1], ...(n < 3 ? [[0, d / 2, d * .65, w / 2 + (n < 2 ? 1.9 : .3)]] : []), ...[-1, 1].map(k => [k * (w / 2 + .7), d * .4, d * .6, 1])]) { const [X, Z] = at(u, v); info.off.push({ x: X, z: Z, dx: fx, dz: fz, l, w: k }); }
    for (const v of [-.12, d - .1]) bar(0, v, TOP + .07, w + .3, .16, .12, DARK);                                       // the two long beams
    const m = Math.round(w / .52); for (let i = 0; i <= m; i++) bar((i / m - .5) * (w - .1), d / 2, TOP + .2, .08, .13, d + .5);     // rafters over them, front to back
    const q = Math.round(d / .85); for (let i = 1; i < q; i++) bar(0, i / q * d, TOP + .29, w + .2, .05, .07, DARK);       // and thin battens across
  }
  info.carports = wood.meshes(mats.toy); info.carports.forEach(o => scene.add(o));       // open enough to see through, so it never fades
}
