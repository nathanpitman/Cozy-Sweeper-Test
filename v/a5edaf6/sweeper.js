// The sweeper's bodywork, after the photo in reference/sweeper: one curved cab with a big windscreen, a ribbed hopper behind it, dark skirts, and two flared yellow brushes.
// Everything is painted from one picture (see skin). Plain panels are painted by where they are on the machine, so dust gathers low down and rain streaks run down from the seams. Faces +z
import * as T from './lib/three.js';
import { TR, mats } from './gfx.js';
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), rnd = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(4242);
export const WHITE = '#f1efe8', DARK = '#33363a', BLACK = '#17181b', STEEL = '#a9abab';

// ---------------------------------------------------------------- the picture: the side, front and top of the machine, and sixteen small squares
const SIZE = 1024, SMALL = ['mesh', 'chevron', 'grain', 'tread', 'rim', 'bristle', 'plate', 'warn', 'dial', 'disc', 'louvre', 'board', 'chequer', 'pane', 'scuff', 'pair'], HALF = { lens: [0, .5], reg: [.5, 1] };   // the last five are for the van and its trailer (van.js); 'pair' is two halves
let made; function skin() {
  if (made) return made; const c = document.createElement('canvas'); c.width = c.height = SIZE; const g = c.getContext('2d'), grey = (v, a = 1) => `rgba(${v},${v},${v},${a})`, brown = a => `rgba(92,70,48,${a})`;
  const on = (x, y, w, h, f) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); g.fillStyle = '#fbfaf7'; g.fillRect(0, 0, w, h); f(w, h); g.restore(); };
  const speck = (w, h, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = rnd() < .6 ? brown(a * rnd()) : grey(255, a); const s = .6 + rnd() * 1.8; g.fillRect(rnd() * w, rnd() * h, s, s); } };
  const blot = (x, y, r, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, brown(a)); q.addColorStop(1, brown(0)); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
  const upright = (w, h) => {   // 2.4 tall: clean at the top, road dust from about the axles down
    const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, brown(0)); q.addColorStop(.52, brown(.03)); q.addColorStop(.7, brown(.2)); q.addColorStop(.86, brown(.5)); q.addColorStop(1, brown(.65)); g.fillStyle = q; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) blot(rnd() * w, h * (.66 + rnd() * .34), 8 + rnd() * 26, .16);
    for (let i = 0; i < 90; i++) { const x = rnd() * w, y = h * (.15 + rnd() * .5), l = 12 + rnd() * 60, s = g.createLinearGradient(0, y, 0, y + l); s.addColorStop(0, brown(.13)); s.addColorStop(1, brown(0)); g.fillStyle = s; g.fillRect(x, y, 1 + rnd() * 2, l); }
    speck(w, h, 1500, .2); };
  on(0, 0, 512, 512, upright); on(512, 0, 512, 512, upright);
  on(0, 512, 512, 512, (w, h) => { for (let i = 0; i < 40; i++) blot(rnd() * w, rnd() * h, 12 + rnd() * 46, .07); speck(w, h, 1400, .2); });
  const small = { 
    mesh: (w, h) => { g.fillStyle = '#1b1d20'; g.fillRect(0, 0, w, h); g.strokeStyle = '#4b4f53'; g.lineWidth = 1.6; for (let i = -w; i < w * 2; i += 9) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke(); } },
    chevron: (w, h) => { g.fillStyle = '#f2c21c'; g.fillRect(0, 0, w, h); g.fillStyle = '#c62a1f'; for (const s of [-1, 1]) for (let i = -3; i < 7; i++) { const x = w / 2 + s * i * 21; g.beginPath(); g.moveTo(x, h); g.lineTo(x + s * 10.5, h); g.lineTo(x + s * (10.5 + h * .55), 0); g.lineTo(x + s * h * .55, 0); g.save(); g.beginPath(); g.rect(s < 0 ? 0 : w / 2, 0, w / 2, h); g.clip(); g.beginPath(); g.moveTo(x, h); g.lineTo(x + s * 10.5, h); g.lineTo(x + s * (10.5 + h * .55), 0); g.lineTo(x + s * h * .55, 0); g.fill(); g.restore(); } },
    grain: (w, h) => { g.fillStyle = grey(232); g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { g.fillStyle = grey(rnd() < .5 ? 190 : 255, .35); g.fillRect(rnd() * w, rnd() * h, 1.4, 1.4); } const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(.35, 'rgba(176,140,98,0)'); q.addColorStop(1, 'rgba(176,140,98,.55)'); g.fillStyle = q; g.fillRect(0, 0, w, h); },
    tread: (w, h) => { g.fillStyle = '#3a3835'; g.fillRect(0, 0, w, h); g.strokeStyle = '#141416'; g.lineWidth = 3; for (let i = -2; i < 34; i++) { const x = i * 4 * 2; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 7, h * .32); g.moveTo(x + 7, h * .68); g.lineTo(x, h); g.stroke(); } g.fillStyle = '#141416'; g.fillRect(0, h * .34, w, 5); g.fillRect(0, h * .62, w, 5); },
    // five openings, not more, and mud on one side: with ten, the wheels seemed to stand still at full speed, as they turned by half a gap each frame
    rim: (w, h) => { const o = w / 2, ring = (r, f) => { g.fillStyle = f; g.beginPath(); g.arc(o, o, r, 0, 7); g.fill(); }; g.fillStyle = '#1b1a1b'; g.fillRect(0, 0, w, h); ring(63, '#242324'); ring(58, '#2f2d2c'); ring(47, '#17171a'); ring(44, '#c9c9c4'); ring(40, '#a3a4a1'); for (let k = 0; k < 5; k++) { g.save(); g.translate(o, o); g.rotate(k * Math.PI / 2.5); g.fillStyle = '#2f3031'; g.beginPath(); g.moveTo(-12, -35); g.quadraticCurveTo(0, -40, 12, -35); g.lineTo(5, -19); g.lineTo(-5, -19); g.fill(); g.restore(); } ring(15, '#d6d6d0'); ring(11, '#9c9d9b'); for (let k = 0; k < 5; k++) { g.fillStyle = '#4b4c4d'; g.beginPath(); g.arc(o + Math.cos(k * 1.257) * 12.5, o + Math.sin(k * 1.257) * 12.5, 1.9, 0, 7); g.fill(); } g.globalAlpha = .25; ring(48, '#6b4d33'); g.globalAlpha = .8; g.strokeStyle = '#7a5b3e'; g.lineWidth = 9; g.beginPath(); g.arc(o, o, 53, .3, 1.5); g.stroke(); g.globalAlpha = 1; },
    bristle: (w, h) => { g.fillStyle = '#b98a1c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 190; i++) { const x = rnd() * w, v = rnd(); g.strokeStyle = v < .25 ? '#7c5a12' : v < .6 ? '#e2b02a' : '#fbd65a'; g.lineWidth = .8 + rnd() * 1.3; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (rnd() - .5) * 7, h); g.stroke(); } const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(50,34,6,.6)'); q.addColorStop(.35, 'rgba(50,34,6,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); },
    plate: (w, h) => { g.fillStyle = '#f0c02c'; g.fillRect(0, 0, w, h); g.fillStyle = '#1c1c1e'; g.font = 'bold 62px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(w / 2, h / 2 + 4); g.scale(.46, 1.5); g.fillText('L34 VES', 0, 0); g.restore(); },
    warn: (w, h) => { g.fillStyle = '#f2c21c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1c1c1e'; g.lineWidth = 9; g.lineJoin = 'round'; g.beginPath(); g.moveTo(w / 2, 20); g.lineTo(w - 18, h - 24); g.lineTo(18, h - 24); g.closePath(); g.stroke(); g.fillStyle = '#1c1c1e'; g.fillRect(w / 2 - 5, 52, 10, 28); g.fillRect(w / 2 - 5, 86, 10, 9); },
    dial: (w, h) => { g.fillStyle = '#c9c9c4'; g.fillRect(0, 0, w, h); g.fillStyle = '#f7f5ec'; g.beginPath(); g.arc(w / 2, h / 2, 52, 0, 7); g.fill(); g.strokeStyle = '#222'; g.lineWidth = 6; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + 26, h / 2 - 30); g.stroke(); },
    disc: (w, h) => { g.fillStyle = '#2b2d30'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3c3f43'; g.lineWidth = 3; for (const r of [58, 40, 24]) { g.beginPath(); g.arc(w / 2, h / 2, r, 0, 7); g.stroke(); } for (let k = 0; k < 6; k++) { const a = k * 1.047; g.fillStyle = '#b9bbba'; g.beginPath(); g.arc(w / 2 + Math.cos(a) * 49, h / 2 + Math.sin(a) * 49, 5, 0, 7); g.fill(); } g.globalAlpha = .3; for (let i = 0; i < 12; i++) blot(rnd() * w, rnd() * h, 22, .9); g.globalAlpha = 1; },
    louvre: (w, h) => { g.fillStyle = grey(225); g.fillRect(0, 0, w, h); for (let y = 6; y < h; y += 15) { g.fillStyle = grey(40); g.fillRect(8, y, w - 16, 7); g.fillStyle = grey(255); g.fillRect(8, y + 7, w - 16, 3); } },
    // a deck board, its grain running down the square: worn pale along the middle, dark at the edges, with a knot and a bolt at each end
    board: (w, h) => { g.fillStyle = '#b39a78'; g.fillRect(0, 0, w, h); for (let i = 0; i < 150; i++) { const x = rnd() * w, v = rnd(); g.strokeStyle = v < .55 ? `rgba(84,62,40,${.12 + rnd() * .3})` : `rgba(232,216,188,${.1 + rnd() * .25})`; g.lineWidth = .6 + rnd() * 2.2; const y = rnd() * h, l = 20 + rnd() * 90; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (rnd() - .5) * 8, y + l / 2, x + (rnd() - .5) * 5, y + l); g.stroke(); } const q = g.createLinearGradient(0, 0, w, 0); for (const [a, b] of [[0, .6], [.09, .12], [.5, 0], [.91, .12], [1, .6]]) q.addColorStop(a, `rgba(48,34,22,${b})`); g.fillStyle = q; g.fillRect(0, 0, w, h); for (const [x, y] of [[.3, .37], [.7, .74]]) { g.fillStyle = 'rgba(66,44,26,.6)'; g.beginPath(); g.ellipse(x * w, y * h, 8, 4, 0, 0, 7); g.fill(); } for (const y of [5, h - 5]) for (const x of [.28, .72]) { g.fillStyle = '#56524c'; g.beginPath(); g.ellipse(x * w, y, 7, 2.2, 0, 0, 7); g.fill(); } blot(w * .5, h * .55, 50, .22); },
    // steel plate with raised bars laid both ways, rubbed bright on top and muddy between
    chequer: (w, h) => { g.fillStyle = grey(168); g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) blot(rnd() * w, rnd() * h, 16 + rnd() * 26, .3); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) for (const [o, c] of [[1.6, grey(92)], [0, grey(244)]]) { g.save(); g.translate(i * 16 + 8, j * 16 + 8 + o); g.rotate((i + j) % 2 ? .8 : -.8); g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, 6.4, 1.9, 0, 0, 7); g.fill(); g.restore(); } speck(w, h, 200, .3); },
    // a window you can't see into: sky at the top, dark below
    pane: (w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#5d7686'); q.addColorStop(.4, '#2e3f4b'); q.addColorStop(1, '#18222a'); g.fillStyle = q; g.fillRect(0, 0, w, h); const d = g.createLinearGradient(0, h * .7, 0, h); d.addColorStop(0, brown(0)); d.addColorStop(1, brown(.35)); g.fillStyle = d; g.fillRect(0, 0, w, h); },
    // the inside of the tipper: paint scraped off by load after load
    scuff: (w, h) => { g.fillStyle = grey(205); g.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) blot(rnd() * w, rnd() * h, 10 + rnd() * 30, .22); for (let i = 0; i < 90; i++) { const x = rnd() * w, y = rnd() * h, l = 8 + rnd() * 44; g.strokeStyle = rnd() < .5 ? grey(255, .5) : grey(96, .4); g.lineWidth = .6 + rnd() * 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - .5) * 9, y + l); g.stroke(); } speck(w, h, 260, .35); },
    // above, the ribbed glass of a lamp; below, the van's number plate
    pair: (w, h) => { g.fillStyle = grey(236); g.fillRect(0, 0, w, h / 2); for (let x = 3; x < w; x += 9) { g.fillStyle = grey(150, .7); g.fillRect(x, 0, 2.5, h / 2); g.fillStyle = grey(255); g.fillRect(x + 3, 0, 2, h / 2); } g.fillStyle = grey(70, .8); for (const [x, y, a, b] of [[0, 0, w, 4], [0, h / 2 - 4, w, 4], [0, 0, 4, h / 2], [w - 4, 0, 4, h / 2]]) g.fillRect(x, y, a, b); g.fillStyle = '#f6f5ee'; g.fillRect(0, h / 2, w, h / 2); g.fillStyle = '#1c1c1e'; g.font = 'bold 50px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(w / 2, h * .75 + 2); g.scale(.6, 1); g.fillText('T1 PPR', 0, 0); g.restore(); },
  };
  SMALL.forEach((n, i) => on(512 + i % 4 * 128, 512 + (i >> 2) * 128, 128, 128, small[n]));
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 4;
  return made = { map: t, body: new T.MeshLambertMaterial({ map: t, vertexColors: true }), dirt: () => new T.MeshLambertMaterial({ map: t, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }) };
}
const spot = (tile, u, v) => { const h = HALF[tile]; if (h) { tile = 'pair'; v = mix(h[0] + .02, h[1] - .02, clamp(v)); } const i = SMALL.indexOf(tile); return [(512 + i % 4 * 128 + 2 + clamp(u) * 124) / SIZE, (512 + (i >> 2) * 128 + 2 + clamp(v) * 124) / SIZE]; };
// where a plain panel is on the picture, from where it is on the machine and which way it faces. long: how far the machine reaches from its middle, front to back
const lay = ([x, y, z], n, long) => { const [a, b, c] = n.map(Math.abs), up = v => clamp(1 - v / 2.4, .002, .998) * 512, k = (v, r) => clamp(v / r * .5 + .5, .002, .998) * 512; return (b > a && b > c ? [k(x, 1.2), 512 + k(z, long)] : a > c ? [k(z, long), up(y)] : [512 + k(x, 1.2), up(y)]).map(v => v / SIZE); };

// ---------------------------------------------------------------- gathers shapes into one mesh
const _a = new T.Vector3(), _b = new T.Vector3(), _c = new T.Color(), _m = new T.Matrix4();
export class Shell {
  constructor(off = [0, 0, 0], long = 2) { this.long = long; this.p = []; this.n = []; this.c = []; this.u = []; this.off = off; }   // off: where its own middle is on the machine, for the paint
  tri(p, n, k, uv, a) {
    _a.set(...p[1]).sub(_b.set(...p[0])); const e = _a.clone(); _a.set(...p[2]).sub(_b); const f = e.cross(_a).normalize().toArray(); if (!isFinite(f[0])) return;
    for (let i = 0; i < 3; i++) { this.p.push(...p[i]); this.n.push(...(n ? n[i] : f)); const q = Array.isArray(k[0]) ? k[i] : k; this.c.push(q[0], q[1], q[2], a ? a[i] : 1); this.u.push(...(uv ? uv[i] : lay(p[i].map((v, d) => v + this.off[d]), f, this.long))); }
  }
  // a ready-made shape. tile: one of the small squares, stretched over each side
  add(g, m, col, tile) {
    if (g.index) g = g.toNonIndexed(); const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, k = _c.set(col).toArray(); _m.copy(m).invert().transpose();
    for (let i = 0; i < P.count; i += 3) { const q = [0, 1, 2].map(j => i + j); this.tri(q.map(j => _a.fromBufferAttribute(P, j).applyMatrix4(m).toArray()), q.map(j => _a.fromBufferAttribute(N, j).transformDirection(_m).toArray()), k, tile && q.map(j => spot(tile, U.getX(j), 1 - U.getY(j)))); }
    return this;
  }
  // a panel cut from a curved surface: f(u, v) is a point on it, out the way it faces. off: how far it stands proud
  panel(f, u0, u1, v0, v1, nu, nv, col, { off = 0, tile, out = [0, 0, 1], low, shade } = {}) {
    const k = _c.set(col).toArray(), at = (u, v) => { const p = f(u, v), e = .004, a = f(u + e, v), b = f(u, v + e); _a.set(a[0] - p[0], a[1] - p[1], a[2] - p[2]).cross(_b.set(b[0] - p[0], b[1] - p[1], b[2] - p[2])).normalize(); if (_a.dot(_b.set(...out)) < 0) _a.negate(); const n = _a.toArray(); return { p: p.map((c, i) => c + n[i] * off), n }; }, G = [];
    for (let i = 0; i <= nu; i++) { const r = []; G.push(r); for (let j = 0; j <= nv; j++) { const u = mix(u0, u1, i / nu), b = low ? low(u) : v0, v = mix(b, v1, j / nv), q = at(u, v); q.uv = tile && spot(tile, i / nu, 1 - j / nv); q.c = shade ? k.map(c => c * shade(u, v)) : k; r.push(q); } }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = [G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1]]; for (let t of [[0, 1, 2], [0, 2, 3]]) { const [a, b, c] = t.map(x => q[x].p); _a.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(_b.set(c[0] - a[0], c[1] - a[1], c[2] - a[2])); if (_a.dot(_b.set(...q[0].n)) < 0) t = [t[0], t[2], t[1]]; this.tri(t.map(x => q[x].p), t.map(x => q[x].n), t.map(x => q[x].c), tile && t.map(x => q[x].uv)); } }
    return this;
  }
  // each corner once, where neighbouring triangles agree on it
  mesh(mat = skin().body, cast = true, recv = true) {
    const all = [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 4], ['uv', this.u, 2]], seen = new Map(), keep = [], ix = [], g = new T.BufferGeometry();
    for (let i = 0; i < this.p.length / 3; i++) { let key = ''; for (const [, l, n] of all) for (let d = 0; d < n; d++) key += Math.round(l[i * n + d] * 2e3) + ','; let j = seen.get(key); if (j === undefined) { seen.set(key, j = keep.length); keep.push(i); } ix.push(j); }
    for (const [k, l, n] of all) g.setAttribute(k, new T.Float32BufferAttribute(keep.flatMap(i => l.slice(i * n, i * n + n)), n)); g.setIndex(ix); const o = new T.Mesh(g, mat); o.castShadow = cast; o.receiveShadow = recv; return o;
  }
}
const box = new T.BoxGeometry(1, 1, 1), tube = new T.CylinderGeometry(.5, .5, 1, 18), ball = new T.SphereGeometry(.5, 14, 9), bead = new T.SphereGeometry(.5, 5, 3), pipe = new T.CylinderGeometry(.5, .5, 1, 7, 1), SIDE = Math.PI / 2;
export const soft = (w, h, d, r = .05) => new T.RoundedBoxGeometry(w, h, d, Math.min(w, h, d) < .07 ? 1 : 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
// a pipe or a bar from one place to another
export const rod = (s, a, b, r, col, tile) => { const d = new T.Vector3(...b).sub(new T.Vector3(...a)), l = d.length(), q = new T.Quaternion().setFromUnitVectors ? new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()) : null; return s.add(pipe, new T.Matrix4().compose(new T.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, new T.Vector3(r * 2, l, r * 2)), col, tile); };

// a tyre and its rim at one end of an axle, about the axle's own middle so the pair can turn. R: how big, w: how wide
export function roadWheel(s, sd, x0, R, w) {
  const x = sd * x0, e = R / .34; s.add(tube, TR(x, 0, 0, 0, R * 2, w, R * 2, 0, SIDE), '#ffffff', 'tread'); s.add(tube, TR(x + sd * .006, 0, 0, 0, .63 * e, w + .005, .63 * e, 0, SIDE), '#232224'); const d = (q, r) => [x + sd * (w / 2 + .024 - .012 * clamp((.2 - r) / .1)), Math.sin(q) * r * e, Math.cos(q) * r * e], k = _c.set('#ffffff').toArray();
  for (let i = 0; i < 20; i++) for (const [r0, r1] of [[0, .2], [.2, .315]]) { const A = i / 20 * Math.PI * 2, B = (i + 1) / 20 * Math.PI * 2, q = [[A, r0], [A, r1], [B, r1], [B, r0]], V = ([a, r]) => d(a, r), U = ([a, r]) => spot('rim', .5 + Math.cos(a) * r / .64, .5 - Math.sin(a) * r / .64); for (const t of [[0, 1, 2], [0, 2, 3]]) { const w = sd > 0 ? [t[0], t[2], t[1]] : t; s.tri(w.map(j => V(q[j])), w.map(() => [sd, 0, 0]), k, w.map(j => U(q[j]))); } }
}

// ---------------------------------------------------------------- the cab: across is u from -1 to 1, up is the height
const LEAN = [[.5, 1.19], [.8, 1.22], [1.05, 1.21], [1.4, 1.14], [1.8, 1.0], [2.05, .88], [2.2, .74]], BACK = -.27;
const front = y => { let i = 1; while (i < LEAN.length - 1 && LEAN[i][0] < y) i++; const [a, b] = [LEAN[i - 1], LEAN[i]], [p, q] = [LEAN[i - 2] || a, LEAN[i + 1] || b], t = (y - a[0]) / (b[0] - a[0]), h = b[0] - a[0], m0 = (b[1] - p[1]) / (b[0] - p[0]) * h, m1 = (q[1] - a[1]) / (q[0] - a[0]) * h; return (2 * t ** 3 - 3 * t * t + 1) * a[1] + (t ** 3 - 2 * t * t + t) * m0 + (3 * t * t - 2 * t ** 3) * b[1] + (t ** 3 - t * t) * m1; };
const wide = y => .715 - .055 * clamp((y - 1.05) / 1.1) ** 1.4;
const nose = (u, y) => { const a = Math.abs(u), w = wide(y); return [Math.sign(u) * w * (a < .84 ? a : .84 + .16 * Math.sin((a - .84) / .16 * SIDE)), y, front(y) + .05 * (1 - a * a) - (a > .84 ? .15 * (1 - Math.cos((a - .84) / .16 * SIDE)) : 0)]; };
const flank = sd => (z, y) => [sd * wide(y), y, z], edge = y => front(y) - .15;
const WHEEL = .34, ARCH = .4, arch = (z0, flat) => z => { const d = Math.abs(z - z0); return d < ARCH ? Math.max(flat, WHEEL + Math.sqrt(ARCH * ARCH - d * d)) : flat; };

export function bodywork({ roof = WHITE, stripe, hat }) {
  const s = new Shell(), grime = (u, y) => mix(.72, 1, clamp((y - .4) / .5));
  // front: white pillars and lamp housings, a dark panel between them, and a black edge round the windscreen
  for (const e of [-1, 1]) { s.panel(nose, e * .845, e, .5, 2.06, 5, 16, WHITE, { shade: grime }); s.panel(nose, e * .42, e * .846, .56, 1.13, 7, 6, WHITE, { off: .022, shade: grime }); s.panel(nose, e * .4, e * .43, .56, 1.13, 1, 6, BLACK, { off: .012 }); }
  s.panel(nose, -.43, .43, .5, 1.13, 8, 4, DARK, { off: .002, tile: 'grain' }); s.panel(nose, -1, 1, .5, .565, 12, 1, DARK, { off: .03 }); s.panel(nose, -.32, .32, .64, .86, 6, 2, '#ffffff', { off: .012, tile: 'mesh' });
  for (const [a, b, c, d] of [[-.85, -.79, 1.12, 2.05], [.79, .85, 1.12, 2.05], [-.85, .85, 1.12, 1.19], [-.85, .85, 1.985, 2.06]]) s.panel(nose, a, b, c, d, b - a > 1 ? 12 : 1, d - c > .5 ? 12 : 1, BLACK, { off: .006 });
  for (const x of [-.34, .22]) { const at = (u, y, o) => { const p = nose(u, y); return [p[0], p[1], p[2] + o]; }; rod(s, at(x, 1.16, .035), at(x + .24, 1.56, .03), .011, BLACK); rod(s, at(x + .17, 1.36, .035), at(x + .33, 1.84, .028), .014, BLACK); }
  // sides: pillars and sills in white, a tall dark door with a line of trim round it, a handle and two hinges
  for (const sd of [-1, 1]) {
    const f = flank(sd), out = [sd, 0, 0], o = { out }, skew = t => (z, y) => [sd * wide(y), y, mix(BACK, edge(y), z)], F = skew();
    s.panel(F, .86, 1, .5, 2.08, 2, 16, WHITE, { out, shade: grime, low: u => arch(.55, .5)(mix(BACK, edge(.6), u)) }); s.panel(F, 0, .07, .5, 2.08, 1, 12, WHITE, { out, shade: grime }); s.panel(F, 0, 1, 2.02, 2.1, 8, 1, WHITE, o); s.panel(F, 0, 1, .7, .8, 22, 2, WHITE, { out, shade: grime, low: u => Math.min(.79, arch(.55, .5)(mix(BACK, edge(.7), u))) });
    s.panel(F, .07, .86, .8, 1.16, 6, 3, '#26262a', { ...o, tile: 'grain' }); s.panel(F, .06, .87, 1.12, 1.18, 6, 1, BLACK, { out, off: .006 }); for (const [a, b, c, d] of [[.06, .085, .8, 2.03], [.845, .87, .8, 2.03], [.06, .87, .796, .812], [.06, .87, 2.01, 2.03]]) s.panel(F, a, b, c, d, b - a > .5 ? 6 : 1, d - c > .5 ? 10 : 1, '#8f7f5e', { out, off: .007 });
    s.panel(F, .44, .46, 1.18, 2.01, 1, 8, BLACK, { out, off: .004 }); s.add(soft(.035, .05, .15, .016), TR(sd * (wide(1.1) + .018), 1.1, .12), BLACK); s.add(soft(.02, .09, .19, .01), TR(sd * (wide(1.1) + .006), 1.1, .12), DARK);
    for (const y of [.92, 1.86]) s.add(soft(.05, .09, .07, .018), TR(sd * (wide(y) + .008), y, edge(y) - .035), DARK);
    // mirrors on bent arms, as tall as a forearm
    rod(s, [sd * .6, 2.13, .9], [sd * .86, 2.2, 1.14], .018, BLACK); rod(s, [sd * .86, 2.2, 1.14], [sd * 1.0, 2.1, 1.16], .018, BLACK); rod(s, [sd * 1.0, 2.1, 1.16], [sd * 1.0, 1.9, 1.14], .016, BLACK); s.add(soft(.27, .44, .13, .05), TR(sd * 1.0, 1.84, 1.1, sd * -.18), DARK, 'grain'); s.add(soft(.22, .38, .02, .01), TR(sd * .99, 1.84, 1.03, sd * -.18), '#6c818d');
    // dark skirt behind the cab, cut away round the wheel, with seams, a step and a sticker
    const K = (z, y) => [sd * (.7 + .02 * clamp((y - .3) / .3)), y, z], low = arch(-.95, .3); s.panel(K, -1.6, -.26, .3, .8, 30, 4, '#55595e', { out, low }); s.add(soft(.03, .03, 1.34, .012), TR(sd * .725, .79, -.93), BLACK);
    for (const z of [-.44, -1.42]) s.panel(K, z, z + .012, .32, .78, 1, 1, BLACK, { out, off: .003 }); s.panel(K, -.41, -.31, .56, .68, 1, 1, '#ffffff', { out, off: .004, tile: 'warn' }); s.add(soft(.14, .04, .34, .015), TR(sd * .7, .34, -.37), STEEL, 'grain');
    // rims of both arches. The wheels are on their own, as they turn (see axle)
    for (const z0 of [.55, -.95]) { const a = (q, r) => [sd * (z0 > 0 ? .735 : .73), WHEEL + Math.sin(q) * r, z0 + Math.cos(q) * r]; s.panel(a, .12, Math.PI - .12, .375, .425, 14, 1, BLACK, { out, off: .004 }); s.add(box, TR(sd * .36, .6, z0, 0, .5, .5, .78), '#0d0d0f'); }
  }
  // roof: a shallow dome with a lip, two seams, the warning light's foot and a stub of aerial
  s.add(soft(1.44, .1, 1.24, .05), TR(0, 2.12, .33), WHITE); s.add(soft(1.34, .13, 1.1, .06), TR(0, 2.175, .3), roof); s.add(soft(.66, .05, .5, .024), TR(.18, 2.245, .2), roof); for (const x of [-.02, .18, .38]) s.add(box, TR(x, 2.271, .2, 0, .1, .004, .38), DARK); s.add(tube, TR(-.35, 2.245, .1, 0, .3, .05, .3), BLACK); rod(s, [-.55, 2.22, -.1], [-.58, 2.56, -.2], .008, BLACK);
  // back wall of the cab, floor and chassis
  s.add(box, TR(0, 1.35, BACK + .03, 0, 1.36, 1.5, .05), WHITE); s.add(soft(.9, .44, .04, .02), TR(0, 1.72, BACK - .005), BLACK); s.add(box, TR(0, .62, .3, 0, 1.3, .1, 1.5), DARK); s.add(box, TR(0, .5, -.3, 0, .9, .34, 2.5), '#1d1e21');
  // back: a mesh over the radiator, a bumper with red and yellow stripes, a number plate and a pipe
  s.add(box, TR(0, .6, -1.58, 0, 1.38, .42, .06), DARK); s.add(soft(1.46, .2, .1, .03), TR(0, .46, -1.63), DARK, 'grain');
  const rear = (x, y) => [-x, y, -1.684]; s.panel(rear, -.68, .68, .375, .475, 4, 1, '#ffffff', { out: [0, 0, -1], tile: 'chevron' }); s.panel((x, y) => [-x, y, -1.616], -.3, .3, .58, .79, 1, 1, '#ffffff', { out: [0, 0, -1], tile: 'mesh' }); s.panel((x, y) => [-x, y, -1.69], -.17, .17, .49, .55, 1, 1, '#ffffff', { out: [0, 0, -1], tile: 'plate' }); for (const x of [-.53, .53]) s.add(soft(.38, .2, .05, .02), TR(x, .67, -1.61), BLACK);
  rod(s, [.5, .3, -1.5], [.5, .3, -1.72], .035, STEEL);
  // the lamps' chrome rings, and the works at the front: hose reel, pump, gauge and pipes, then the arms that hold the brushes
  for (const x of [-.5, .5]) s.add(tube, TR(x, .9, 1.225, 0, .41, .06, .41, SIDE), STEEL), s.add(tube, TR(x, .9, 1.235, 0, .35, .06, .35, SIDE), '#4a4c4e');
  s.add(tube, TR(.02, .98, 1.32, 0, .34, .05, .34, SIDE), BLACK); s.add(tube, TR(.02, .98, 1.35, 0, .25, .1, .25, SIDE), '#1e5fa8'); s.add(tube, TR(.02, .98, 1.41, 0, .34, .03, .34, SIDE), '#232528'); s.add(tube, TR(.02, .98, 1.43, 0, .1, .04, .1, SIDE), STEEL); s.add(soft(.3, .2, .16, .03), TR(-.05, .68, 1.34), '#2a2c2f'); s.add(tube, TR(-.15, .81, 1.34, 0, .05, .1, .05), '#c8322a'); s.add(tube, TR(.14, .74, 1.42, 0, .11, .03, .11, SIDE), '#ffffff', 'dial'); s.add(box, TR(-.06, .68, 1.423, 0, .13, .07, .004), '#f2c21c');
  for (const e of [-1, 1]) { s.add(soft(.17, .16, .22, .03), TR(e * .5, .62, 1.3), '#3a3d41', 'grain'); rod(s, [e * .32, .6, 1.24], [e * .62, .56, 1.5], .035, '#3a3d41'); rod(s, [e * .44, .7, 1.24], [e * .66, .5, 1.52], .02, STEEL); rod(s, [e * .12, .72, 1.4], [e * .34, .6, 1.47], .012, '#2468b0'); rod(s, [e * .34, .6, 1.47], [e * .6, .5, 1.5], .012, '#2468b0'); }
  // inside: seat, wheel and driver in a bobble hat
  s.add(soft(.5, .6, .14, .06), TR(0, 1.25, -.08), '#26282b'); s.add(soft(.5, .12, .5, .05), TR(0, .95, .14), '#26282b'); s.add(soft(.54, .56, .36, .15), TR(0, 1.2, .14), '#f08a1d'); s.add(soft(.55, .07, .37, .03), TR(0, 1.16, .14), '#e9edc8'); for (const x of [-.27, .27]) rod(s, [x, 1.34, .18], [x * .7, 1.2, .55], .07, '#f08a1d'), s.add(ball, TR(x * .68, 1.2, .57, 0, .12), '#e8b796');
  s.add(ball, TR(0, 1.62, .2, 0, .36, .38, .36), '#e8b796'); s.add(ball, TR(0, 1.74, .18, 0, .41, .3, .41), hat); s.add(tube, TR(0, 1.7, .18, 0, .42, .07, .42), hat); s.add(ball, TR(0, 1.92, .18, 0, .14), '#f4ecdc'); for (const x of [-.07, .07]) s.add(ball, TR(x, 1.62, .375, 0, .04), '#2a2220'); s.add(ball, TR(0, 1.57, .385, 0, .06), '#dd9f7c'); s.add(soft(.36, .1, .3, .05), TR(0, 1.44, .18), stripe); s.add(tube, TR(0, 1.23, .6, 0, .38, .03, .38, 1.05), '#1e1d1f'); rod(s, [0, 1.22, .6], [0, .95, .85], .03, '#1e1d1f');
  return s.mesh();
}
// a pair of wheels about the middle of their axle, so that they can turn, and where the two pairs go
export const AXLES = { r: WHEEL, at: [.55, -.95] };
export function axle() {
  const s = new Shell([0, WHEEL, .55]);
  for (const sd of [-1, 1]) roadWheel(s, sd, .62, WHEEL, .2);
  return s.mesh();
}
// the glass: the windscreen and both doors, one piece each
export function glass(mat) { const s = new Shell(); s.panel(nose, -.8, .8, 1.18, 1.99, 12, 10, '#ffffff'); for (const sd of [-1, 1]) s.panel((u, y) => [sd * wide(y), y, mix(BACK, edge(y), u)], .08, .85, 1.18, 2.01, 6, 8, '#ffffff', { out: [sd, 0, 0] }); return s.mesh(mat, false, false); }
// what a piece of glass reflects (mats.sheen), a hair in front of it. det.x is how far across its pane each corner is, leaning with the height so the streaks slant. across and deep: how wide a pane is, facing forwards or back and facing sideways
export function sheen(pane, across = 1.6, deep = 1.2) {
  const P = pane.geometry.attributes.position, N = pane.geometry.attributes.normal, p = [], q = [], d = [], sum = {}, g = new T.BufferGeometry(), all = Array.from({ length: P.count }, (_, i) => [N.getX(i), N.getY(i), N.getZ(i)]), face = n => Math.abs(n[0]) > .7 ? Math.sign(n[0]) : Math.sign(n[2]) * 2;
  for (const n of all) (sum[face(n)] ||= new T.Vector3()).add(_a.set(...n)); for (const k in sum) sum[k].normalize();   // nearly flat: each pane bends its streaks only a little, or they would wriggle
  all.forEach((n, i) => { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), side = Math.abs(n[0]) > .7; p.push(x + n[0] * .006, y + n[1] * .006, z + n[2] * .006); q.push(..._a.set(...n).lerp(sum[face(n)], .85).normalize().toArray()); d.push((side ? z / deep * Math.sign(n[0]) : x / across) + y * .35 / across, 0, 0); });
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(q, 3)); g.setAttribute('det', new T.Float32BufferAttribute(d, 3)); g.setIndex(pane.geometry.index); return new T.Mesh(g, mats.sheen);
}

// and what a pair of mirrors reflects: x, y and z of the left one's glass, w by h, turned in by a. Shorter streaks than a window's, so that both fit
export function mirrors(x, y, z, w, h, a) { const s = new Shell(), g = new T.PlaneGeometry(w, h); for (const sd of [-1, 1]) s.add(g, TR(sd * x, y, z, Math.PI + sd * a), '#ffffff'); return sheen(s.mesh(undefined, false, false), .34); }

// ---------------------------------------------------------------- the hopper, from its hinge at the bottom of the back. Its sides stay flat at .715, because the stickers go there
export function hopper(stripe) {
  const s = new Shell([0, .8, -1.55]); s.add(soft(1.4, 1.12, 1.2, .07), TR(0, .6, .6), WHITE); s.add(soft(1.43, .1, 1.24, .04), TR(0, 1.1, .6), WHITE); s.add(soft(1.2, .03, 1.0, .014), TR(0, 1.155, .6), '#dfddd5');
  for (const sd of [-1, 1]) { const f = (z, y) => [sd * .701, y, z], out = [sd, 0, 0]; for (const y of [.42, .64, .86]) { s.add(soft(.022, .03, 1.1, .01), TR(sd * .705, y, .6), WHITE); s.panel(f, .06, 1.14, y - .032, y - .015, 1, 1, '#b9b5a8', { out, off: .002 }); } s.add(soft(.02, .17, 1.14, .008), TR(sd * .703, .17, .6), stripe); s.add(soft(.022, .025, 1.14, .008), TR(sd * .704, .285, .6), DARK); s.add(soft(.05, .12, .1, .02), TR(sd * .715, .98, .16), BLACK); for (const z of [.07, 1.13]) for (const y of [.36, .58, .8, 1.0]) s.add(bead, TR(sd * .702, y, z, 0, .024), STEEL); rod(s, [sd * .66, .03, 1.1], [sd * .66, .5, 1.21], .025, STEEL); }
  // the door at the back: louvres, two hinges, a catch each side and a handle
  const back = (x, y) => [-x, y, -.002]; s.add(soft(1.16, .86, .04, .02), TR(0, .6, 0), DARK, 'grain'); s.panel((x, y) => [-x, y, -.023], -.42, .42, .3, .66, 1, 1, '#8b8f93', { out: [0, 0, -1], tile: 'louvre' }); s.panel((x, y) => [-x, y, -.023], -.5, .5, .76, .96, 1, 1, '#ffffff', { out: [0, 0, -1], tile: 'chevron' }); for (const x of [-.4, .4]) s.add(soft(.14, .1, .08, .025), TR(x, 1.05, -.01), BLACK); for (const x of [-.6, .6]) s.add(soft(.05, .2, .06, .02), TR(x, .42, -.01), STEEL); s.add(soft(.3, .035, .05, .015), TR(0, .71, -.04), STEEL);
  return s.mesh();
}

// ---------------------------------------------------------------- a brush, turning about its middle: a bolted disc and two skirts of bristles, splayed by the road
const strands = (s, dirty) => { const n = 54; for (const [r0, r1, y0, y1, turn, k] of [[.3, .47, .25, .03, 0, .72], [.335, .545, .285, .012, .5, 1]]) for (let i = 0; i < n; i++) { const a = (i + turn) / n * Math.PI * 2, j = ((i * 7919) % 13) / 13 - .5, w = .5 / n * Math.PI * 2, R = r1 + j * .035, Y = y1 + Math.abs(j) * .02, sweep = .1, P = (q, r, y) => [Math.cos(q) * r, y, Math.sin(q) * r], col = (dirty ? [.1, .088, .085] : [1, 1, 1]).map(v => v * k * (.86 + .28 * ((i * 31 % 7) / 7))), rm = mix(r0, R, .5) + .012, ym = mix(y0, Y, .48), up = q => [Math.cos(q) * .78, .62, Math.sin(q) * .78];
  const g = [[a - w, r0, y0, 0], [a + w, r0, y0, 0], [a - w + sweep * .4, rm, ym, .5], [a + w + sweep * .4, rm, ym, .5], [a - w * .8 + sweep, R, Y, 1], [a + w * .8 + sweep, R, Y, 1]], V = g.map(([q, r, y]) => P(q, r, y)), N = g.map(([q]) => up(q)), U = g.map(([, , , t], m) => spot('bristle', ((i * .137) % .86) + (m % 2) * .14, t)), A = g.map(([, , , t]) => t < .4 ? 0 : t < .8 ? .62 + j * .5 : 1);
  for (const t of [[0, 1, 2], [1, 3, 2], [2, 3, 4], [3, 5, 4]]) s.tri(t.map(m => V[m]), t.map(m => N[m]), col, t.map(m => U[m]), dirty ? t.map(m => A[m]) : undefined); } return s; };
export function brush() {
  const s = strands(new Shell()); s.add(tube, TR(0, .28, 0, 0, .7, .06, .7), BLACK); s.add(tube, TR(0, .315, 0, 0, .66, .012, .66), '#ffffff', 'disc'); s.add(tube, TR(0, .36, 0, 0, .24, .1, .24), '#55595d'); s.add(tube, TR(0, .43, 0, 0, .15, .06, .15), STEEL); s.add(soft(.1, .04, .06, .014), TR(.2, .335, 0), '#d8d5cb'); return s.mesh();
}
export const muck = () => skin().dirt();
export const mucky = mat => strands(new Shell(), true).mesh(mat, false, true);
export const picture = () => skin().map;
export const paintM = () => skin().body;
