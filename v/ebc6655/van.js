// The tipper van and the trailer the sweeper rides on. Painted from the same picture as the sweeper (sweeper.js), so its dust and rain streaks match. Faces +z.
// Where things are matters to the game: the deck's top is .48 up, the ramp hinges at the back of it, and the heap of leaves sits on the tipper's floor at .89
import * as T from './lib/three.js';
import { TR } from './gfx.js';
import { Shell, soft, rod, roadWheel, sheen, mirrors, WHITE, DARK, BLACK, STEEL } from './sweeper.js';
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), SIDE = Math.PI / 2, GREEN = '#4c9a3b', GALV = '#8f9497', IRON = '#4c5053', AMBER = '#ff9a2a', RED = '#c4281f';
const box = new T.BoxGeometry(1, 1, 1), tube = new T.CylinderGeometry(.5, .5, 1, 16), ball = new T.SphereGeometry(.5, 12, 8), BACK = [0, 0, -1];
const grime = y => mix(.74, 1, clamp((y - .45) / .5));

// ---------------------------------------------------------------- the cab, as one sheet bent over from the bumper to the back of the roof: u is across from -1 to 1, t how far along
const round = l => { for (let n = 0; n < 2; n++) l = [l[0], ...l.slice(1).flatMap((b, i) => { const a = l[i]; return [[mix(a[0], b[0], .25), mix(a[1], b[1], .25)], [mix(a[0], b[0], .75), mix(a[1], b[1], .75)]]; }), l.at(-1)]; return l; };
const LINE = round([[2.28, .5], [2.29, .84], [2.24, 1.14], [1.84, 1.31], [1.24, 2.1], [.92, 2.19], [.44, 2.17]]), LONG = LINE.reduce((l, p, i) => [...l, i ? l[i - 1] + Math.hypot(p[0] - LINE[i - 1][0], p[1] - LINE[i - 1][1]) : 0], []), ALL = LONG.at(-1), R = .1;
const line = t => { const d = t * ALL; let i = 1; while (i < LINE.length - 1 && LONG[i] < d) i++; const a = LINE[i - 1], b = LINE[i], k = (d - LONG[i - 1]) / (LONG[i] - LONG[i - 1]), l = LONG[i] - LONG[i - 1]; return { z: mix(a[0], b[0], k), y: mix(a[1], b[1], k), nz: (b[1] - a[1]) / l, ny: (a[0] - b[0]) / l }; };
const half = y => .89 - .1 * clamp((y - 1.2) / .95) ** 1.3, up = y => { let a = 0, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; line(m).y < y ? a = m : b = m; } return a; };
const skin = (u, t) => { const p = line(t), a = Math.abs(u), e = a > .88 ? (a - .88) / .12 * SIDE : 0, w = half(p.y), x = a > .88 ? w - R + R * Math.sin(e) : a / .88 * (w - R), d = R * (1 - Math.cos(e)) - .03 * (1 - a * a) * clamp(p.nz); return [Math.sign(u) * x, p.y - p.ny * d, p.z - p.nz * d]; };
// the top of the side at each z: the sheet's own edge
const EDGE = Array.from({ length: 61 }, (_, i) => skin(1, i / 60)).map(p => [p[2], p[1]]), FRONT = Math.max(...EDGE.map(p => p[0])), top = z => { let y = .5; for (let i = 1; i < EDGE.length; i++) { const [a, b] = [EDGE[i - 1], EDGE[i]]; if ((z - a[0]) * (z - b[0]) <= 0 && a[0] !== b[0]) y = Math.max(y, mix(a[1], b[1], (z - a[0]) / (b[0] - a[0]))); } return y; };
const AXLE = [1.35, -1.45], ARCH = .44, sill = z => { const d = Math.abs(z - AXLE[0]); return d < ARCH ? Math.max(.5, .36 + Math.sqrt(ARCH * ARCH - d * d)) : .5; };

const head = z => Math.min(2.02, top(z) - .09);   // the top of a door's window

function cab(s) {
  const white = { shade: (u, t) => grime(line(t).y) }, S = (u0, u1, y0, y1, nu, nv, c, o) => s.panel(skin, u0, u1, up(y0), up(y1), nu, nv, c, { out: [0, .6, 1], ...o });
  // the sheet, with a hole left for the windscreen
  const lo = up(1.42), hi = up(2.03), sheet = (from, c, d, nu, nv) => { for (const e of [-1, 1]) s.panel(skin, Math.min(e, e * from), Math.max(e, e * from), c, d, nu, nv, WHITE, { out: [e * .5, .6, 1], ...white }); }; sheet(0, 0, lo, 10, 18); sheet(.84, lo, hi, 5, 8); sheet(0, hi, 1, 10, 9);
  // the windscreen's black edge, two wipers, the bonnet's shut line, the grille and the lamps
  S(-.9, .9, 1.35, 1.42, 12, 1, BLACK, { off: .004 }); S(-.9, .9, 2.03, 2.07, 12, 1, BLACK, { off: .004 }); for (const e of [-1, 1]) S(Math.min(e * .9, e * .84), Math.max(e * .9, e * .84), 1.35, 2.07, 1, 8, BLACK, { off: .004 });
  for (const u of [-.5, .12]) { const a = skin(u, up(1.4)), b = skin(u + .42, up(1.52)); rod(s, [a[0], a[1] + .02, a[2] + .03], [b[0], b[1] + .02, b[2] + .03], .012, BLACK); }
  S(-.84, .84, 1.1, 1.112, 10, 1, '#77756e', { off: .004 }); for (const e of [-1, 1]) S(e * .84, e * .855, 1.1, 1.33, 1, 6, '#77756e', { off: .004 });
  S(-.5, .5, .68, .96, 8, 3, BLACK, { off: .01 }); S(-.47, .47, .7, .94, 6, 2, '#ffffff', { off: .014, tile: 'mesh' }); S(-.47, .47, .81, .83, 6, 1, STEEL, { off: .022 });
  for (const e of [-1, 1]) { S(e * .55, e * .95, .74, 1.0, 5, 3, BLACK, { off: .008 }); S(e * .57, e * .84, .76, .98, 3, 2, '#fff2cf', { off: .016, tile: 'lens' }); S(e * .86, e * .94, .76, .98, 2, 2, AMBER, { off: .016, tile: 'lens' }); }
  s.add(soft(1.78, .24, .2, .06), TR(0, .53, 2.24), DARK, 'grain'); s.panel((x, y) => [x, y, 2.345], -.27, .27, .48, .6, 1, 1, '#ffffff', { tile: 'reg' }); for (const x of [-.66, .66]) s.add(tube, TR(x, .53, 2.335, 0, .13, .03, .13, SIDE), '#f4ead0');
  for (const sd of [-1, 1]) {
    const out = [sd, 0, 0], o = { out }, F = (z, y) => [sd * half(y), y, z], P = (a, b, c, d, nz, ny, k, q) => s.panel(F, a, b, c, d, nz, ny, k, { out, off: .005, ...q });
    const W0 = .56, W1 = 1.62, wall = (a, b, from, to, nz, ny, k = WHITE, off = 0) => s.panel((z, v) => { const y = mix(from(z), to(z), v); return [sd * half(y), y, z]; }, a, b, 0, 1, nz, ny, k, { out, off, shade: k === WHITE ? (z, v) => grime(mix(from(z), to(z), v)) : undefined });
    wall(.44, W0, sill, top, 2, 9); wall(W1, FRONT, sill, top, 16, 9); wall(W0, W1, sill, () => 1.36, 26, 6); wall(W0, W1, head, top, 14, 2);
    // the door: its window, shut lines, a handle and a rubbing strip, with the green band running through
    wall(W0 - .03, W1 + .03, () => 1.33, () => 1.36, 12, 1, BLACK, .005); wall(W0 - .03, W1 + .03, head, z => head(z) + .03, 14, 1, BLACK, .005); P(W0 - .03, W0, 1.35, 2.03, 1, 4, BLACK); wall(W1, W1 + .03, () => 1.35, z => head(z) + .02, 1, 1, BLACK, .005); P(1.3, 1.325, 1.35, 1.99, 1, 4, BLACK, { off: .012 });
    P(.46, 2.1, .92, 1.06, 14, 1, GREEN); for (const z of [.5, 1.44]) P(z, z + .014, z > 1 ? .8 : .52, 1.34, 1, 6, '#77756e', { off: .009 }); P(.5, .91, .6, .635, 3, 1, DARK, { off: .014 });
    s.add(soft(.03, .05, .17, .012), TR(sd * (half(1.2) + .012), 1.2, .66), BLACK); P(.55, .78, 1.15, 1.25, 1, 1, '#b9b6ab', { off: .004 });
    // the arch and what shows inside it, a step, and the mirror on its arm
    const a = (q, r) => [sd * half(.6), .36 + Math.sin(q) * r, AXLE[0] + Math.cos(q) * r]; s.panel(a, .3, Math.PI - .3, .4, .46, 16, 1, BLACK, { out, off: .006 }); s.add(box, TR(sd * .52, .62, AXLE[0], 0, .5, .46, .84), '#0d0d0f');
    s.add(soft(.14, .05, .42, .02), TR(sd * .86, .46, .68), IRON, 'grain'); rod(s, [sd * .84, 1.42, 1.68], [sd * 1.02, 1.5, 1.74], .022, BLACK); s.add(soft(.2, .36, .13, .045), TR(sd * 1.02, 1.56, 1.73, sd * -.14), DARK, 'grain'); s.add(soft(.16, .3, .02, .01), TR(sd * 1.02, 1.56, 1.66, sd * -.14), '#6c818d');
  }
  // inside: lined in dark trim up to the windows, with a dashboard, a wheel on the right and two seats
  const TRIM = '#3a3d41'; s.add(box, TR(0, .78, 1.1, 0, 1.6, .04, 1.3), '#232528'); for (const e of [-1, 1]) s.panel((z, y) => [e * .83, y, z], .48, 1.75, .78, 1.37, 1, 1, TRIM, { out: [-e, 0, 0], tile: 'grain' }); s.add(soft(1.62, .5, .42, .08), TR(0, 1.1, 1.58), TRIM, 'grain'); s.add(soft(.4, .12, .2, .04), TR(-.42, 1.36, 1.5), '#26282b'); s.panel((x, y) => [x, y, .487], -.8, .8, .8, 2.1, 1, 1, '#8b8e8f', { tile: 'grain' });
  for (const e of [-1, 1]) { s.add(soft(.52, .16, .5, .06), TR(e * .42, 1.0, .9), '#2c3f52', 'grain'); s.add(soft(.52, .66, .14, .06), TR(e * .42, 1.34, .62), '#2c3f52', 'grain'); s.add(soft(.28, .17, .1, .04), TR(e * .42, 1.76, .61), '#26282b'); } s.add(tube, TR(-.42, 1.4, 1.27, 0, .36, .03, .36, 1.05), BLACK);
  // the back of the cab, with a small window, and the light bar on the roof
  s.add(box, TR(0, 1.3, .46, 0, 1.56, 1.68, .05), WHITE); s.panel((x, y) => [-x, y, .43], -.5, .5, 1.62, 1.98, 1, 1, '#ffffff', { out: BACK, tile: 'pane' });
  s.add(soft(1.02, .05, .24, .02), TR(0, 2.215, 1.0), BLACK); for (const e of [-1, 1]) s.add(soft(.34, .11, .2, .04), TR(e * .32, 2.285, 1.0), AMBER, 'lens'); s.add(soft(.28, .09, .18, .03), TR(0, 2.275, 1.0), WHITE); rod(s, [.56, 2.17, .62], [.56, 2.52, .5], .008, BLACK);
  for (const x of [-.45, 0, .45]) s.add(soft(.05, .015, .36, .006), TR(x, 2.187, .68), '#dddbd2');   // pressed ribs in the roof
}

// the glass, as on the sweeper, and whoever drives the van while the sweeper's own driver rides behind
const glassM = new T.MeshLambertMaterial({ color: '#1b2630', transparent: true, opacity: .5, emissive: '#26333d' });
function windows() {
  const g = new Shell(); g.panel(skin, -.84, .84, up(1.42), up(2.03), 10, 6, '#ffffff', { out: [0, .6, 1] }); g.panel((x, y) => [-x, y, .428], -.5, .5, 1.62, 1.98, 1, 1, '#ffffff', { out: BACK });
  for (const sd of [-1, 1]) g.panel((z, v) => { const y = mix(1.36, head(z), v); return [sd * half(y), y, z]; }, .56, 1.62, 0, 1, 14, 4, '#ffffff', { out: [sd, 0, 0] });
  const o = g.mesh(glassM, false, false); return [o, sheen(o), mirrors(1.02, 1.56, 1.649, .145, .28, -.14)];
}
function driver(s) {
  const x = -.42, SKIN = '#c98f6b', VEST = '#f08a1d'; s.add(soft(.46, .52, .32, .14), TR(x, 1.3, .84), VEST); s.add(soft(.47, .06, .33, .03), TR(x, 1.27, .84), '#e9edc8'); for (const e of [-1, 1]) { rod(s, [x + e * .23, 1.42, .88], [x + e * .15, 1.42, 1.2], .06, VEST); s.add(ball, TR(x + e * .14, 1.43, 1.24, 0, .1), SKIN); s.add(ball, TR(x + e * .06, 1.7, 1.045, 0, .035), '#2a2220'); }
  s.add(ball, TR(x, 1.69, .88, 0, .33, .35, .33), SKIN); s.add(ball, TR(x, 1.655, 1.05, 0, .055), '#b87a58'); s.add(ball, TR(x, 1.79, .87, 0, .36, .24, .36), '#2f5d46'); s.add(soft(.26, .03, .18, .014), TR(x, 1.775, 1.07, 0), '#2f5d46');
}

// ---------------------------------------------------------------- the tipper behind it: a steel floor and sides that drop on hinges
function tipper(s) {
  const z0 = -1, L = 2.7;
  s.add(box, TR(0, .84, z0, 0, 1.8, .09, L), IRON, 'grain'); for (const i of [0, 1, 2]) for (const e of [-1, 1]) s.panel((x, z) => [x, .8905, z], e > 0 ? 0 : -.88, e > 0 ? .88 : 0, z0 - L / 2 + .04 + i * .875, z0 - L / 2 + .04 + (i + 1) * .875, 1, 1, '#7c8184', { out: [0, 1, 0], tile: 'scuff' });
  for (const sd of [-1, 1]) {
    const x = sd * .9, face = x + sd * .036, out = [sd, 0, 0]; s.add(box, TR(x, 1.2, z0, 0, .07, .7, L), WHITE); s.add(soft(.1, .06, L + .02, .02), TR(x, 1.55, z0), '#e4e2da');
    for (const i of [0, 1, 2]) s.panel((z, y) => [x - sd * .0365, y, z], z0 - L / 2 + .04 + i * .875, z0 - L / 2 + .04 + (i + 1) * .875, .89, 1.53, 1, 1, '#e9e6dc', { out: [-sd, 0, 0], tile: 'scuff' });
    // stiffening ribs, the green band between them, hinges along the bottom and a catch at each end
    s.panel((z, y) => [face, y, z], z0 - L / 2 + .02, z0 + L / 2 - .02, 1.02, 1.2, 1, 1, GREEN, { out, off: .002 }); for (let k = 0; k < 6; k++) { const z = z0 - 1.25 + k * .5; s.add(soft(.03, .6, .07, .01), TR(face, 1.2, z), '#e9e7df'); s.add(soft(.05, .07, .1, .015), TR(face, .87, z), IRON); }
    for (const e of [-1, 1]) { const z = z0 + e * 1.31; s.add(soft(.045, .22, .05, .012), TR(face, 1.38, z), STEEL); s.add(soft(.06, .05, .09, .015), TR(face + sd * .01, 1.45, z), BLACK); }
    // a rail on posts above the side
    s.add(soft(.05, .05, L, .02), TR(x, 1.745, z0), GALV, 'grain'); for (let k = 0; k < 6; k++) s.add(box, TR(x, 1.65, z0 - 1.3 + k * .52, 0, .035, .17, .035), GALV, 'grain');
    // under it: side lamps, a guard over the wheel, a flap behind it, and a tool locker on one side with the fuel tank on the other
    for (const z of [-.5, .1]) s.add(soft(.02, .05, .09, .008), TR(sd * .905, .83, z), AMBER); const a = (q, e) => [sd * mix(.56, .93, e), .36 + Math.sin(q) * .43, AXLE[1] + Math.cos(q) * .43]; s.panel(a, .1, Math.PI - .1, 0, 1, 12, 1, DARK, { out: [0, 1, 0], tile: 'grain' }); s.panel(a, .1, Math.PI - .1, 0, 1, 12, 1, '#1b1c1e', { out: [0, 1, 0], off: -.012 }); s.add(box, TR(sd * .75, .42, -1.93, 0, .32, .42, .015), BLACK);
    s.add(soft(.3, .3, .72, sd > 0 ? .03 : .13), TR(sd * .72, .6, -.42), sd > 0 ? '#6c7174' : '#2a2c2f', 'grain'); if (sd > 0) s.add(soft(.02, .06, .14, .01), TR(.875, .63, -.42), BLACK);
  }
  // headboard with a mesh above it, to keep the load off the cab
  s.add(box, TR(0, 1.3, z0 + 1.33, 0, 1.8, .9, .06), WHITE); s.panel((x, y) => [-x, y, z0 + 1.298], -.86, .86, .89, 1.72, 1, 1, '#e9e6dc', { out: BACK, tile: 'scuff' }); for (const x of [-.87, 0, .87]) s.add(box, TR(x, 1.92, z0 + 1.33, 0, .045, .4, .045), GALV, 'grain'); for (const y of [1.84, 1.93, 2.02]) s.add(box, TR(0, y, z0 + 1.33, 0, 1.74, .018, .018), GALV); s.add(soft(1.8, .05, .06, .02), TR(0, 2.1, z0 + 1.33), GALV, 'grain');
  // tailgate: stripes, catches, lamps and the number plate under it
  const t = z0 - 1.33; s.add(box, TR(0, 1.17, t, 0, 1.8, .6, .07), WHITE); s.panel((x, z) => [x, 1.4705, z], -.9, .9, t - .035, t + .035, 1, 1, '#d8d5ca', { out: [0, 1, 0] }); s.panel((x, y) => [x, y, t + .0365], -.86, .86, .89, 1.46, 1, 1, '#e9e6dc', { tile: 'scuff' }); s.panel((x, y) => [-x, y, t - .037], -.84, .84, 1.0, 1.22, 1, 1, '#ffffff', { out: BACK, tile: 'chevron' }); for (const x of [-.82, .82]) s.add(soft(.06, .2, .05, .015), TR(x, 1.36, t - .04), STEEL);
  s.add(soft(1.7, .17, .1, .03), TR(0, .68, t + .02), DARK, 'grain'); for (const e of [-1, 1]) for (const [x, w, c] of [[.72, .15, RED], [.58, .11, AMBER], [.475, .08, '#f4f1e6']]) s.add(soft(w, .11, .03, .012), TR(e * x, .68, t - .035), c, 'lens'); s.panel((x, y) => [-x, y, t - .033], -.24, .24, .62, .74, 1, 1, '#ffd23a', { out: BACK, tile: 'reg' });
}

// ---------------------------------------------------------------- the trailer: boards on a galvanised frame
function trailer() {
  const s = new Shell([0, 0, 0], 2.4), L = 3.3; s.add(box, TR(0, .4, 0, 0, 1.78, .07, L), IRON, 'grain');
  for (let i = 0; i < 9; i++) for (const e of [-1, 1]) s.add(box, TR((i - 4) * .2, .455, e * L / 4, e > 0 ? 0 : Math.PI, .192, .05, L / 2 - .008), ['#dcd6cb', '#c3bcb0', '#e6ddcc', '#b5aea3', '#d0c4b0'][(i * 7 + (e > 0 ? 0 : 3)) % 5], 'board');
  for (const sd of [-1, 1]) {
    const x = sd * .95; s.add(soft(.08, .26, L, .02), TR(x, .56, 0), GALV, 'grain'); s.panel((z, y) => [x + sd * .0405, y, z], -1.45, 1.45, .6, .645, 8, 1, '#f2c21c', { out: [sd, 0, 0], off: .002 }); for (const z of [-1.3, -.72, .34, .9, 1.45]) { s.add(soft(.03, .24, .06, .01), TR(x + sd * .04, .55, z), IRON); s.add(soft(.05, .03, .09, .012), TR(x, .705, z), STEEL); }
    // a mudguard of chequer plate, in three flats
    for (const [y, z, a, l] of [[.66, -.2, 0, .34], [.57, .07, .72, .27], [.57, -.47, -.72, .27]]) s.add(box, TR(sd * 1.09, y, z, 0, .25, .02, l, a), '#b9bcbd', 'chequer');
    // the two arms that meet at the hitch
    rod(s, [sd * .8, .4, L / 2 - .05], [sd * .05, .42, 2.42], .045, IRON, 'grain');
    s.add(soft(.3, .15, .05, .02), TR(sd * .72, .41, -1.67), BLACK); for (const [q, c] of [[.78, RED], [.65, AMBER]]) s.add(soft(.12, .1, .03, .012), TR(sd * q, .41, -1.69), c, 'lens');
  }
  // front board, hitch, and the little jockey wheel wound up beside it
  s.add(soft(1.82, .24, .06, .02), TR(0, .57, L / 2), GALV, 'grain'); s.add(soft(.14, .12, .4, .04), TR(0, .44, 2.44), DARK, 'grain'); s.add(tube, TR(.17, .46, 2.16, 0, .06, .5, .06), STEEL); s.add(tube, TR(.17, .17, 2.16, 0, .2, .07, .2, 0, SIDE), BLACK); rod(s, [.17, .72, 2.16], [.3, .74, 2.16], .014, BLACK); rod(s, [-.06, .5, 2.3], [-.06, .68, 2.1], .018, RED);
  s.add(soft(.72, .15, .04, .02), TR(0, .4, -1.665), DARK, 'grain'); s.panel((x, y) => [-x, y, -1.687], -.24, .24, .345, .455, 1, 1, '#ffd23a', { out: BACK, tile: 'reg' });
  return s.mesh();
}
// two runners of chequer plate with a lip each side, from the hinge back
function runners() {
  const s = new Shell([0, .42, -1.65], 3.4); for (const x of [-.55, .55]) { for (const z of [-.28, -.85, -1.42]) s.add(box, TR(x, .005, z, 0, .46, .05, .56), '#c3c6c7', 'chequer'); for (const e of [-1, 1]) s.add(soft(.035, .1, 1.7, .012), TR(x + e * .235, .005, -.85), GALV, 'grain'); for (let k = .2; k < 1.7; k += .25) s.add(box, TR(x, .036, -k, 0, .44, .022, .04), '#5d6265'); s.add(soft(.5, .035, .08, .012), TR(x, -.005, -1.69), '#f2c21c', 'grain'); }
  return s.mesh();
}

// a pair of wheels on an axle of its own, so that they can turn
const axle = (on, x, z, r, w) => { const s = new Shell([0, r, 0]); for (const sd of [-1, 1]) roadWheel(s, sd, x, r, w); const o = s.mesh(); o.position.set(0, r, z); on.add(o); return { o, r }; };

// empty: parked with nobody in it
export function makeVan(empty = false) {
  const van = new T.Group(), s = new Shell([0, 0, 0], 2.4); s.add(soft(1.1, .26, 4.4, .04), TR(0, .55, -.15), '#1d1e21'); cab(s); tipper(s); if (!empty) driver(s); van.add(s.mesh(), ...windows()); const axles = AXLE.map(z => axle(van, .75, z, .36, .22));
  const heap = new T.Group(); heap.position.set(0, .88, -1); van.add(heap);
  const tr = new T.Group(), ramp = new T.Group(); tr.add(trailer()); ramp.add(runners()); ramp.position.set(0, .42, -1.65); tr.add(ramp); const trAxles = [axle(tr, 1.08, -.2, .3, .2)];
  return { van, heap, tr, ramp, axles, trAxles };
}
