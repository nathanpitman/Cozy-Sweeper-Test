// Electricity substations: a small brick hut or a green metal box, inside a metal fence with a yellow warning sign on the gate and on the doors.
// Where each stands is real (`power` in places.js). How each looks is made up, but for which are tall enough to be huts, which the height survey shows.
import * as T from './lib/three.js';
import * as M from './map.js';
import { place } from './places.js';
import { G, TR } from './gfx.js';
import { rise } from './ground.js';
import { BRICK, TILE, FELT, PLAIN, SLAT } from './detail.js';
const { near } = M, STEEL = '#8e979b', GREEN = '#4c6b50';
const KINDS = { hut: { w: 2.5, d: 2, h: 2.3 }, box: { w: 2.3, d: 1.9, h: 1.85 } };   // in the game's own units. Widths are 0.7 of life and heights 0.86, like the homes
const edge = ([a, b, c, d], x, z) => { const u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))); return Math.hypot(a + u * t - x, b + v * t - z); };

// yellow, with a black edged triangle and a bolt of lightning in it
function warning() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 160; const g = c.getContext('2d'), path = l => { g.beginPath(); l.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
  g.fillStyle = '#ffd21c'; g.fillRect(0, 0, 128, 160); g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = '#17130c'; g.lineWidth = 9; path([[64, 14], [116, 104], [12, 104]]); g.stroke();
  path([[70, 34], [46, 72], [62, 72], [54, 98], [84, 60], [67, 60], [78, 34]]); g.fill(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 25px sans-serif'; g.fillText('DANGER', 64, 136);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}

// taken(x, z, m): something already stands within m of there. Each goes at its real place, or the nearest one where all of it is clear of everything.
// Gives back where they stand, for whatever is put in afterwards
export function substations({ scene, X, solid, taken }) {
  const out = [], mat = place.power.length && (t => new T.MeshLambertMaterial({ map: t, emissive: '#fff', emissiveMap: t, emissiveIntensity: .35 }))(warning()), plate = new T.PlaneGeometry(1, 1.25);
  for (const [sx, sy, kind, turn] of place.power) {
    const [x0, z0] = M.toW(sx, sy); let at = null;
    // the fence stands well off the box where there is room, and close to it where there isn't. In the tightest places the box is smaller too
    for (const [gap, size, reach] of [[.75, 1, 1.5], [.5, 1, 2.5], [.32, 1, 2.5], [.3, .8, 6]]) { const w = KINDS[kind].w * size, d = KINDS[kind].d * size, h = KINDS[kind].h;
      for (let q = 0; q <= reach && !at; q += .25) for (let k = 0; k < (q ? 24 : 1) && !at; k++) {
        const x = x0 + Math.cos(k * .2618) * q, z = z0 + Math.sin(k * .2618) * q, n = near(x, z);
        for (let i = 0; i < 4; i++) { const ry = turn + i * Math.PI / 2, s = Math.sin(ry), c = Math.cos(ry), f = n.w ? ((n.px - x) * s + (n.pz - z) * c) / (Math.hypot(n.px - x, n.pz - z) || 1) : i ? -1 : 1; if (f < .7) continue;   // its doors face the way it is reached by
          const W = w / 2 + gap, D = d / 2 + gap, P = (a, b) => [x + c * a + s * b, z - s * a + c * b]; let ok = true;
          for (let a = -W; a <= W + .01 && ok; a += W / 4) for (let b = -D; b <= D + .01 && ok; b += D / 4) { const [e, g] = P(a, b); ok = near(e, g).d > .4 && !taken(e, g, .22); }
          if (ok) { at = { x, z, ry, W, D, P, w, d, h, kind, moved: q / M.SCALE }; break; } } }
      if (at) break; }
    if (!at) { out.push({ missing: [x0, z0] }); continue; } out.push(at); const { x, z, ry, W, D, P, w, d, h } = at;
    const hs = [-1, 0, 1].flatMap(a => [-1, 0, 1].map(b => rise(...P(a * w / 2, b * d / 2)))), base = Math.max(...hs), dig = base - Math.min(...hs) + .15, m = TR(x, 0, z, ry), B = (a, y, b, sx, sy, sz, col, k = PLAIN, eave) => X.add(G.box, TR(a, y, b, 0, sx, sy, sz), col, k, eave);
    X.at(m, base); B(0, .03 - dig / 2, 0, w + .3, dig + .06, d + .3, '#a9a49a');   // its slab
    const lift = .06, front = d / 2, door = kind === 'hut' ? 1.62 : 1.5;
    if (kind === 'hut') { B(0, lift + h / 2, 0, w, h, d, '#a8664a', BRICK, h); if (place.village) { X.add(G.gable, TR(0, h + .04, 0, 0, w, .8, d), '#a8664a', BRICK); const a = Math.atan2(.8, d / 2), l = (d / 2 + .18) / Math.cos(a); for (const s of [-1, 1]) X.add(G.box, TR(0, h + .84 - Math.sin(a) * l / 2 + .05, s * Math.cos(a) * l / 2, 0, w + .24, .09, l, s * a), '#6b5f55', TILE); } else { B(0, h + .1, 0, w + .24, .14, d + .24, '#e4dfd3'); B(0, h + .18, 0, w + .16, .04, d + .16, '#6a6662', FELT); } }
    else { B(0, lift + h / 2, 0, w, h, d, GREEN, SLAT, h); for (const s of [-1, 1]) B(s * (w / 2 - .04), lift + h / 2, 0, .12, h, d + .04, '#40593f'); B(0, h + .1, 0, w + .16, .1, d + .16, '#59795c'); X.add(G.gable, TR(0, h + .15, 0, 0, w + .1, .16, d + .1), '#59795c'); }
    // two doors, each with slats to let the heat out
    const col = kind === 'hut' ? '#4f6f57' : '#5b7d5f'; for (const s of [-1, 1]) { B(s * w * .19, lift + door / 2, front + .02, w * .37, door, .06, col); for (let i = 0; i < 4; i++) B(s * w * .19, lift + door * .2 + i * .11, front + .06, w * .27, .045, .04, '#33493a'); } B(0, lift + door / 2, front + .06, .04, door, .03, '#2b3a2f'); B(.12, lift + door * .55, front + .08, .05, .16, .05, '#c9c7c0');
    if (kind === 'hut') for (const s of [-1, 1]) for (let i = 0; i < 3; i++) B(s * (w / 2 + .01), h * .72 + i * .1, 0, .04, .05, .8, '#4a3b33');   // and air bricks
    X.foot({ a: 0, b: 0, w, d });
    // the fence: pointed pales on two rails, following the ground, with a gate across the front
    const S = (a, y, b, sx, sy, sz, c, r = 0) => { const [e, g] = P(a, b); solid.add(G.box, TR(e, y, g, ry + r, sx, sy, sz), c); }, tall = 1.42;
    for (const [a0, b0, a1, b1] of [[-W, D, W, D], [W, D, W, -D], [W, -D, -W, -D], [-W, -D, -W, D]]) { const l = Math.hypot(a1 - a0, b1 - b0), n = Math.round(l / .2), r = b0 === b1 ? 0 : Math.PI / 2; for (let i = 0; i < n; i++) { const t = i / n, a = a0 + (a1 - a0) * t, b = b0 + (b1 - b0) * t, post = !i; S(a, tall / 2, b, .1, tall + (post ? .1 : 0), post ? .1 : .035, post ? '#79838a' : STEEL, r); }
      for (const y of [.3, 1.12]) for (let i = 0, k = Math.ceil(l / 1.2); i < k; i++) S(a0 + (a1 - a0) * (i + .5) / k, y, b0 + (b1 - b0) * (i + .5) / k, l / k, .055, .05, '#79838a', r); }
    for (const s of [-.62, .62]) S(s, .8, D + .02, .1, 1.6, .1, '#79838a'); S(.5, .78, D + .07, .12, .14, .05, '#c9a227');
    // the warning, on the gate, on a door, and on the side of the fence that is turned most to the camera
    const sign = (a, y, b, r, size, hill) => { const [e, g] = P(a, b), o = new T.Mesh(plate, mat); o.position.set(e, (hill ? rise(e, g) : base) + y, g); o.rotation.y = ry + r; o.scale.setScalar(size); scene.add(o); };
    sign(0, .82, D + .06, 0, .62, true); sign(-w * .19, 1.12, front + .07, 0, .42); const side = [[W, 0, Math.PI / 2], [0, -D, Math.PI], [-W, 0, -Math.PI / 2]].map(([a, b, r]) => ({ a, b, r, f: Math.cos(ry + r - M.VIEW) })).sort((p, q) => q.f - p.f)[0]; at.seen = side.f > Math.cos(ry - M.VIEW); if (at.seen) sign(side.a + Math.sin(side.r) * .06, .82, side.b + Math.cos(side.r) * .06, side.r, .8, true);
  }
  return out.filter(o => { if (o.missing) console.warn('no room for the substation at', o.missing.map(v => v.toFixed(1)).join()); return !o.missing; });
}
// is a place inside one of their fences, or within m of it?
export const within = (l, x, z, m = 0) => l.some(o => { const a = x - o.x, b = z - o.z, s = Math.sin(o.ry), c = Math.cos(o.ry); return Math.abs(a * c - b * s) < o.W + m && Math.abs(a * s + b * c) < o.D + m; });
export { edge };
