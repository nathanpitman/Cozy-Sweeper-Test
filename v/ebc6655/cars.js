// Cars: a shaped body with real wheel arches, set-in glass, door lines, lights, number plates and soft shade worked into the colours. All made up.
// Every kind keeps to the same footprint (1.55 wide, 3.5 long, before scaling), because main.js and town.js steer the sweeper round that size.
// Shade and shine are fixed in the corners' colours, so cars join the street's big meshes and cost nothing extra for each pixel.
import * as T from './lib/three.js';
import { Batch } from './gfx.js';
import { rise } from './ground.js';

export const paint = ['#c8452f', '#3f6f8f', '#e9e4d6', '#4b4f55', '#7d9a76', '#d9a441', '#8a2f3c', '#9fb7c4', '#2f4858'];
// len; top: height of the bodywork from back to front [z, y]; the glasshouse's front and back at the bottom and at the roof; roof: its height; posts: where the side windows divide
const KINDS = [
  { len: 3.4, top: [[-1.7, .8], [-1.2, .84], [.62, .8], [1.3, .71], [1.7, .6]], f: [.88, .3], b: [-1.62, -1.3], roof: 1.34, posts: [-.42], doors: [.66, -.38, -1.12] },                      // hatchback
  { len: 3.5, top: [[-1.75, .8], [-1.2, .82], [.6, .78], [1.35, .7], [1.75, .59]], f: [.86, .24], b: [-1.7, -1.52], roof: 1.33, posts: [-.3, -1.02], doors: [.64, -.26, -1.0], rails: 1 },   // estate
  { len: 3.2, top: [[-1.6, .84], [-1.1, .86], [.75, .82], [1.25, .75], [1.6, .62]], f: [1.02, .5], b: [-1.54, -1.34], roof: 1.42, posts: [-.42], doors: [.72, -.38], two: 1 },                // little town car
  { len: 3.5, top: [[-1.75, .9], [-1.2, .92], [.66, .89], [1.4, .84], [1.75, .72]], f: [.84, .34], b: [-1.66, -1.5], roof: 1.5, posts: [-.32, -1.0], doors: [.62, -.28, -1.0], rails: 1, tall: 1 },   // tall family car
  { len: 3.5, top: [[-1.75, .76], [-1.05, .82], [.6, .78], [1.35, .7], [1.75, .59]], f: [.86, .26], b: [-1.2, -.76], roof: 1.31, posts: [-.3], doors: [.64, -.26, -.98] },                // saloon, with a boot
];
const W = .775, AXLE = 1.08, WHEEL = .3, ARCH = .365, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const RUBBER = '#1c1b1d', TRIM = '#232528', DEEP = '#0d0d0f', SILVER = '#c3c1ba', CHROME = '#d8d5cc';

function model(K) {
  const P = [], N = [], C = [], H = K.len / 2, tmp = new T.Color(), a3 = new T.Vector3(), b3 = new T.Vector3();
  // a corner's colour: a tint, how light it is, how much shine is mixed in, and whether it takes the car's own paint
  const rgb = (c, k = 1) => { tmp.set(c); return [tmp.r * k, tmp.g * k, tmp.b * k, 0, 0]; }, coat = (k, shine = 0) => [k, k, k, 1, shine];
  const flat = (a, b, c) => { a3.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); b3.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); return a3.cross(b3).normalize().toArray(); };
  const tri = (p, n, c) => { const m = n || Array(3).fill(flat(...p)); for (let i = 0; i < 3; i++) { P.push(...p[i]); N.push(...m[i]); C.push(...c[i]); } };
  const quad = (p, c, n) => { c = Array.isArray(c[0]) ? c : [c, c, c, c]; tri([p[0], p[1], p[2]], n && [n[0], n[1], n[2]], [c[0], c[1], c[2]]); tri([p[0], p[2], p[3]], n && [n[0], n[2], n[3]], [c[0], c[2], c[3]]); };
  // a sheet of rows by columns with smooth corners; col(i, j, point, normal) colours each one
  const sheet = (g, col, loop) => {
    const R = g.length, S = g[0].length, n = g.map(r => r.map(() => [0, 0, 0])), Q = [];
    for (let i = 1; i < R; i++) for (let j = 1; j < S + (loop ? 1 : 0); j++) { const q = [[i - 1, j - 1], [i, j - 1], [i, j % S], [i - 1, j % S]]; Q.push(q); for (const t of [[0, 1, 2], [0, 2, 3]]) { const p = t.map(k => g[q[k][0]][q[k][1]]); a3.set(p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]); b3.set(p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]); const f = a3.cross(b3).toArray(); for (const k of t) f.forEach((v, d) => { n[q[k][0]][q[k][1]][d] += v; }); } }
    n.forEach(r => r.forEach(v => { const l = Math.hypot(...v) || 1; v.forEach((_, d) => { v[d] /= l; }); }));
    for (const q of Q) quad(q.map(([i, j]) => g[i][j]), q.map(([i, j]) => col(i, j, g[i][j], n[i][j])), q.map(([i, j]) => n[i][j]));
  };
  const box = (x, y, z, w, h, d, c) => { const [X, Y, Z] = [w / 2, h / 2, d / 2], v = (a, b, e) => [x + a * X, y + b * Y, z + e * Z], k = rgb(c); for (const q of [[[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]], [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]]]) quad(q.map(p => v(...p)), k); };

  // ---- bodywork: a cross-section at each place along the car, from the bottom edge up over the shoulder to the middle
  const lift = K.tall ? .06 : 0, topAt = z => { const t = K.top; let i = 1; while (i < t.length - 1 && t[i][0] < z) i++; return mix(t[i - 1][1], t[i][1], smooth(0, 1, clamp((z - t[i - 1][0]) / (t[i][0] - t[i - 1][0]), 0, 1)) * .5 + clamp((z - t[i - 1][0]) / (t[i][0] - t[i - 1][0]), 0, 1) * .5); };
  const under = z => { const d = Math.min(Math.abs(z - AXLE), Math.abs(z + AXLE)), e = H - Math.abs(z); return Math.max(.19 + lift + .05 * smooth(.25, 0, e), d < ARCH ? WHEEL + Math.sqrt(ARCH * ARCH - d * d) : 0); };
  const cut = z => { const e = H - Math.abs(z), q = clamp((.24 - e) / .24, 0, 1), pull = 1 - Math.sqrt(1 - q * q * .97), w = W - .17 * pull, t = topAt(z) - .1 * pull, b = under(z), s = t - .055; return [[w * .965, b], [w, mix(b, s, .42)], [w * .99, mix(b, s, .82)], [w * .945, s + .012], [w * .84, t], [0, t + .025]]; };
  const at = (z, v, sd = 1, off = 0) => { const c = cut(z), i = Math.min(4, Math.floor(v)), f = v - i, a = c[i], b = c[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [sd * (mix(a[0], b[0], f) + (b[1] - a[1]) / l * off), mix(a[1], b[1], f) + (a[0] - b[0]) / l * off, z + Math.sign(z) * off * smooth(.24, 0, H - Math.abs(z)) * 1.5]; };
  const zs = [...new Set([-H, -H + .02, -H + .08, -H + .24, 0, .45, -.45, H - .24, H - .08, H - .02, H, ...[-AXLE, AXLE].flatMap(a => [-ARCH - .001, -.364, -.31, -.2, -.07, .07, .2, .31, .364, ARCH + .001].map(d => a + d))].map(v => +v.toFixed(4)))].filter(z => Math.abs(z) <= H).sort((a, b) => a - b);
  const shadeAt = (x, y, z, n) => { const d = Math.min(Math.hypot(z - AXLE, y - WHEEL), Math.hypot(z + AXLE, y - WHEEL)); return (.5 + .5 * smooth(.12, .62, y)) * (.78 + .22 * smooth(ARCH, ARCH + .16, d)) * (n[1] > .7 ? 1.04 : 1) * (z > K.b[0] && z < K.f[0] && n[1] > .5 ? .72 : 1); };   // darker low down, round the wheels and at the foot of the glass
  sheet(zs.map(z => { const c = cut(z); return [...c.slice(0, 5).map(([x, y]) => [-x, y, z]), ...c.reverse().map(([x, y]) => [x, y, z])]; }), (i, j, p, n) => coat(shadeAt(...p, n), j === 3 || j === 7 ? .1 : n[1] > .7 ? .03 : 0));
  for (const e of [1, -1]) { const s = cut(e * H), ring = [...s, ...s.slice(0, 5).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [x, y, e * H]), mid = [0, .45, e * H], k = p => coat(shadeAt(p[0], p[1], 0, [0, 0, 1]) * .97); ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; e > 0 ? tri([mid, p, q], null, [k(mid), k(p), k(q)]) : tri([mid, q, p], null, [k(mid), k(q), k(p)]); }); }
  // dark insides of the wheel arches, a rim round each, and the floor
  for (const sd of [1, -1]) for (const a of [AXLE, -AXLE]) { const z = zs.filter(z => Math.abs(z - a) < ARCH); for (let i = 1; i < z.length; i++) { const p = z.slice(i - 1, i + 1).map(z => cut(z)[0]), [u, v] = [z[i - 1], z[i]], O = .012, r = (z, y, g) => { const d = z - a, h = y - WHEEL, l = Math.hypot(d, h) || 1; return [sd * (W * .975 + O), WHEEL + h / l * (ARCH + g), a + d / l * (ARCH + g)]; }, q = [[sd * p[0][0], p[0][1], u], [sd * .5, p[0][1], u], [sd * .5, p[1][1], v], [sd * p[1][0], p[1][1], v]]; quad(sd > 0 ? q.reverse() : q, rgb(DEEP)); const l = [r(u, p[0][1], -.012), r(v, p[1][1], -.012), r(v, p[1][1], .034), r(u, p[0][1], .034)]; quad(sd > 0 ? [l[1], l[0], l[3], l[2]] : l, K.tall ? rgb(TRIM) : coat(.6)); } }
  box(0, .36, 0, 1.06, .3, K.len - .3, DEEP); for (const a of [AXLE, -AXLE]) box(0, .46, a, 1.0, .4, .74, DEEP); for (const s of [-1, 1]) box(s * .735, .2 + lift, 0, .07, .07, 1.44, TRIM);
  // a strip laid on the bodywork: from place z0 to z1 and height v0 to v1 on the cross-section
  const strip = (z0, z1, v0, v1, c, nz = 1, nv = 1, off = .014) => { for (const sd of [1, -1]) for (let i = 0; i < nz; i++) for (let j = 0; j < nv; j++) { const A = mix(z0, z1, i / nz), B = mix(z0, z1, (i + 1) / nz), D = mix(v0, v1, j / nv), E = mix(v0, v1, (j + 1) / nv), q = [at(A, D, sd, off), at(A, E, sd, off), at(B, E, sd, off), at(B, D, sd, off)]; quad(sd > 0 ? q : q.reverse(), c); } };
  const LINE = coat(.42), g = .009;
  K.doors.forEach(z => strip(z - g, z + g, Math.abs(z) > AXLE - ARCH ? 1 : .12, 3.6, LINE, 1, 3)); strip(K.doors[0], K.doors.at(-1), .1, .16, LINE, 2);                                           // doors
  K.doors.slice(0, K.two ? 1 : 2).forEach((_, i) => { const z = K.doors[i + 1] + .16; strip(z - .07, z + .07, 2.25, 2.45, K.tall || i % 2 ? rgb(TRIM) : rgb(CHROME, .75), 1, 1, .022); });                     // handles
  strip(K.f[0] + .02, H - .1, 4.28, 4.31, LINE, 4);                                                                                                                                         // edges of the bonnet
  if (K.tall) strip(-.68, .68, .16, .7, rgb(TRIM), 2);

  // ---- glasshouse: rings from the bottom of the windows to the roof. t: 0 at the bottom, 1 at the roof
  const belt = z => topAt(z) - .06, lo = Math.min(belt(K.f[0] - .1), belt(K.b[0] + .1)), wide = t => mix(.7, .555, t), zf = t => mix(K.f[0], K.f[1], t), zb = t => mix(K.b[0], K.b[1], t), hy = t => mix(lo, K.roof - .06, t);
  const ring = (w, f, b, y, c) => { const o = []; for (const [sx, end, a] of [[1, f, 0], [1, b, 1], [-1, b, 2], [-1, f, 3]]) for (const k of [0, .5, 1]) { const q = (a + k) * Math.PI / 2, s = Math.sign(end - (f + b) / 2); o.push([sx * (w - c) + Math.sin(q) * c, y, end - s * c + Math.cos(q) * c]); } return o; };   // corners rounded
  const rings = [0, .5, 1].map(t => ring(wide(t), zf(t), zb(t), hy(t), .09)); rings.push(ring(.52, K.f[1] - .06, K.b[1] + .05, K.roof - .018, .09), ring(.4, K.f[1] - .2, K.b[1] + .18, K.roof, .08));
  sheet(rings.map(r => [...r].reverse()), (i, j, p, n) => coat(i ? 1.02 : .7, i > 2 ? .045 : .02), true); { const r = rings[4], m = [0, K.roof + .008, (K.f[1] + K.b[1]) / 2]; r.forEach((p, i) => tri([m, p, r[(i + 1) % r.length]], [[0, 1, 0], [0, 1, 0], [0, 1, 0]], [coat(1.02, .045), coat(1.02, .045), coat(1.02, .045)])); }
  // glass, a black seal round it, and a pale streak of sky across it. at(t, u): a point on the pane, u running from 0 to 1 along it
  const pane = (at, streak) => { const glow = t => rgb('#1a242c', 1).map((v, i) => i < 3 ? v * mix(.8, 1.9, t) + mix(0, [.03, .045, .055][i], t) : v), put = (t0, t1, a, b, c0, c1, o) => quad([at(t0, a, o), at(t0, b, o), at(t1, b, o), at(t1, a, o)], [c0, c0, c1, c1]); put(.1, .95, -.035, 1.035, rgb(DEEP), rgb(DEEP), .006); put(.15, .905, 0, 1, glow(0), glow(1), .012);
    if (streak) { const c = [.115, .15, .175, 0, 0], [a, b] = streak; quad([at(.15, a, .016), at(.15, b, .016), at(.905, b + .16, .016), at(.905, a + .16, .016)], [glow(.25), glow(.25), c, c]); } };
  const slope = (f, t0) => { const d = f(1) - f(0), h = hy(1) - hy(0), l = Math.hypot(d, h); return [h / l, -d / l]; }, [fz, fy] = slope(zf), [bz, by] = slope(zb), roomy = t => wide(t) - .085;
  pane((t, u, o) => [mix(-roomy(t), roomy(t), u), hy(t) + fy * o, zf(t) + fz * o], [.56, .7]); pane((t, u, o) => [mix(roomy(t), -roomy(t), u), hy(t) - by * o * -1 * -1, zb(t) - bz * o], [.2, .32]);
  const tilt = (wide(0) - wide(1)) / (hy(1) - hy(0)), ends = [t => zf(t) - .13, ...K.posts.flatMap(z => [() => z + .035, () => z - .035]), t => zb(t) + .13];
  for (const sd of [1, -1]) for (let i = 0; i < ends.length; i += 2) pane((t, u, o) => [sd * (wide(t) + o), hy(t) + tilt * o, sd > 0 ? mix(ends[i](t), ends[i + 1](t), u) : mix(ends[i + 1](t), ends[i](t), u)], i ? 0 : [.4, .55]);
  // wipers, mirrors, roof bars and a stubby aerial
  for (const x of [-.36, .1]) { const o = .024, p = (dx, t) => [x + dx, hy(t) + fy * o, zf(t) + fz * o]; quad([p(0, .13), p(.36, .2), p(.355, .235), p(-.01, .165)], rgb(DEEP)); }
  for (const s of [-1, 1]) { const z = zf(.1) - .13, y = hy(.14); box(s * .74, y, z, .1, .035, .05, TRIM); const g = [[-.07, -.045], [-.075, .055], [.06, .06], [.075, -.055]], v = (q, d) => [s * .81 + q[0] * .75, y + .03 + q[1] * .85, z + d], F = g.map(q => v(q, .06)), B = g.map(q => v(q, -.05)); quad([F[0], F[3], F[2], F[1]], coat(.92)); quad([B[0], B[1], B[2], B[3]], rgb('#5b6a74')); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad([F[i], F[j], B[j], B[i]], coat(i === 1 ? 1.05 : .8, i === 1 ? .1 : 0)); } if (K.rails) box(s * .45, K.roof + .035, (K.f[1] + K.b[1]) / 2, .035, .035, (K.f[1] - K.b[1]) * .72, K.tall ? TRIM : SILVER), [.3, -.3].forEach(q => box(s * .45, K.roof + .005, (K.f[1] + K.b[1]) / 2 + q * (K.f[1] - K.b[1]), .035, .05, .06, TRIM)); }
  box(0, K.roof + .05, K.b[1] + .24, .018, .1, .018, DEEP);

  // ---- front and back: lights that wrap round the corners, grille, bumpers, and plates, white in front and yellow behind
  const face = (e, x, y, w, h, c, o = .012, lean = 0) => { const z = e * (H + o), q = [[x - w / 2 + lean, y - h / 2, z], [x + w / 2 - lean, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]]; quad(e > 0 ? q : q.reverse(), c); };
  const tf = cut(H)[4][1], tb = cut(-H)[4][1], hl = tf - .085, bl = tb - .12, lamp = [rgb('#d9cfae'), rgb('#d9cfae'), rgb('#fff6dc'), rgb('#fff6dc')], red = [rgb('#7d120f'), rgb('#7d120f'), rgb('#d2342a'), rgb('#d2342a')];
  const wrap = (e, y, h, c, from, to) => { for (const sd of [1, -1]) { const z = [0, .02, .08, .16].filter(d => d <= to).map(d => e * (H - d)), P = (z, y, o = .014) => { const s = cut(z); let i = 0; while (i < 3 && s[i + 1][1] < y) i++; const f = clamp((y - s[i][1]) / (s[i + 1][1] - s[i][1]), 0, 1), k = smooth(.2, 0, H - Math.abs(z)); return [sd * (mix(s[i][0], s[i + 1][0], f) + o), y, z + e * o * k]; }; for (let i = 1; i < z.length; i++) { const q = [P(z[i - 1], y - h / 2), P(z[i], y - h / 2), P(z[i], y + h / 2), P(z[i - 1], y + h / 2)]; quad(e * sd > 0 ? q : [q[1], q[0], q[3], q[2]], c); } const x = P(e * H, y)[0]; const a = Math.abs(x), q = [[sd * from, y - h / 2], [sd * a, y - h / 2], [sd * a, y + h / 2], [sd * (from - .03), y + h / 2]].map(([x, y]) => [x, y, e * (H + .014)]); quad(e * sd > 0 ? q : [q[1], q[0], q[3], q[2]], c); } };
  wrap(1, hl, .12, lamp, .36, .16); wrap(-1, bl, K.tall || K.rails ? .2 : .14, red, .44, .16);
  for (const s of [-1, 1]) face(1, s * .47, hl, .09, .075, rgb('#fffdf2'), .02), face(-1, s * .5, bl - .035, .09, .035, rgb('#f1e6d2'), .022);
  face(1, 0, hl - .005, .62, .1, rgb(DEEP), .01, .03); for (const y of [-.022, .018]) face(1, 0, hl + y, .58, .012, rgb('#8b8d8c'), .016, .02); face(1, 0, hl, .085, .085, rgb(CHROME), .022, .012);
  for (const e of [1, -1]) { const y = .285 + lift; box(0, y, e * (H + .004), 1.2, .13, .05, TRIM); face(e, 0, e > 0 ? .385 + lift * .5 : (K.tall ? .55 : .5), .46, .1, rgb(e > 0 ? '#f4f1e6' : '#efbd2a'), .034); [-.115, .1].forEach((x, i) => { for (let k = 0; k < (i ? 3 : 4); k++) face(e, e * (x + (k - 1.5) * .05), e > 0 ? .385 + lift * .5 : (K.tall ? .55 : .5), .03, .055, rgb('#25262a'), .037); }); }
  for (const s of [-1, 1]) face(1, s * .46, .3 + lift, .13, .045, rgb('#e9ddb8'), .034), face(-1, s * .46, .3 + lift, .16, .035, rgb('#a3231c'), .034);

  // ---- wheels: tyre, a rim with five spokes, and a hub
  const SEG = 15, prof = [[.27, -.2], [WHEEL, -.17], [WHEEL, -.045], [.275, 0], [.205, .002], [.19, -.022], [.06, -.004]], ink = (b, k) => b < 4 ? rgb(RUBBER, b < 2 ? .8 : b < 3 ? 1.1 : 1.6) : b < 5 ? rgb(SILVER, 1) : k % 3 === 0 ? rgb(DEEP, 1.6) : rgb(SILVER, .92);
  const from = [P.length / 3]; for (const a of [AXLE, -AXLE]) { for (const sd of [1, -1]) { const pt = (r, x, k) => { const q = k / SEG * Math.PI * 2; return [sd * (W - .012 + x), WHEEL + Math.cos(q) * r, a + Math.sin(q) * r]; }, nn = (b, k) => { const [r0, x0] = prof[b], [r1, x1] = prof[b + 1], l = Math.hypot(r1 - r0, x1 - x0) || 1, q = k / SEG * Math.PI * 2, nr = (x1 - x0) / l, nx = (r0 - r1) / l; return [sd * nx, Math.cos(q) * nr, Math.sin(q) * nr]; };
    for (let k = 0; k < SEG; k++) { for (let b = 1; b < prof.length - 1; b++) { const c = ink(b, k), q = [pt(...prof[b], k), pt(...prof[b + 1], k), pt(...prof[b + 1], k + 1), pt(...prof[b], k + 1)], n = [nn(b, k), nn(b, k), nn(b, k + 1), nn(b, k + 1)]; quad(sd > 0 ? q.reverse() : q, c, sd > 0 ? n.reverse() : n); } const m = pt(0, 0, 0), u = pt(.06, -.004, k), v = pt(.06, -.004, k + 1), w = rgb(SILVER, .9); tri(sd > 0 ? [m, v, u] : [m, u, v], null, [w, w, w]); } } from.push(P.length / 3); }   // from: where the wheels begin, front pair then back
  // where fallen leaves can lie: on the bonnet, the roof and against the wipers
  const rest = r => { const q = r(); if (q < .4) { const z = mix(K.f[0] + .1, H - .3, r()); return [(r() - .5) * 1.1, topAt(z) + .024, z]; } if (q < .75) return [(r() - .5) * .8, K.roof + .014, mix(K.b[1] + .15, K.f[1] - .15, r())]; const x = (r() - .5) * 1.1; return [x, topAt(K.f[0]) + .035, K.f[0] + .03 + r() * .05]; };
  // each corner once, where neighbouring triangles agree on it
  const seen = new Map(), I = [], keep = []; for (let i = 0; i < P.length / 3; i++) { const key = [...P.slice(i * 3, i * 3 + 3), ...N.slice(i * 3, i * 3 + 3), ...C.slice(i * 5, i * 5 + 5)].map(v => Math.round(v * 2e3)).join(); let j = seen.get(key); if (j === undefined) { seen.set(key, j = keep.length); keep.push(i); } I.push(j); }
  const part = (a, b) => { const l = I.slice(a, b), v = l.reduce((m, k) => Math.min(m, k), 1e9), top = l.reduce((m, k) => Math.max(m, k), 0); return { i: l.map(k => k - v), v, n: top - v + 1 }; };   // no corner belongs to two parts: their colours or places differ
  const pick = (a, n) => Float32Array.from(keep.flatMap(i => a.slice(i * n, i * n + n)));
  return { P: pick(P, 3), N: pick(N, 3), C: pick(C, 5), I, rest, all: { i: I, v: 0, n: keep.length }, body: part(0, from[0]), axle: part(from[0], from[1]) };
}
const made = [], leafy = ['#c4561d', '#d98a25', '#a8431c', '#e0ab3a', '#8a4a22'], _n = new T.Vector3(), _p = new T.Vector3(), _r = new T.Matrix4(), _c = new T.Color();
// adds a car to a Batch. kind: which shape, or any number; leaves: how many have settled on it. The Batch's own shading is skipped, since a car brings its own
// part: 'all' for a parked car, or 'body' or 'axle' (the front pair of wheels) for one that moves
export function car(b, m, col, { kind = 0, leaves = 0, part = 'all' } = {}) {
  kind = Math.floor(Math.abs(kind)); const g = made[kind % KINDS.length] ||= model(KINDS[kind % KINDS.length]), e = m.elements; b.log?.add(g.solid ||= new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(g.P, 3)), m, b.flat); const key = b.cell ? Math.floor(e[12] / b.cell) + ',' + Math.floor(e[14] / b.cell) : '0';
  let o = b.m.get(key); if (!o) b.m.set(key, o = { p: [], n: [], c: [], d: [], i: [] }); _r.copy(m).invert().transpose(); _c.set(col); const { r, g: gg, b: bb } = _c;
  const put = (x, y, z, nx, ny, nz, cr, cg, cb) => { _p.set(x, y, z).applyMatrix4(m); _n.set(nx, ny, nz).transformDirection(_r); o.p.push(_p.x, _p.y + (b.hill ? b.flat ?? rise(_p.x, _p.z) : 0), _p.z); o.n.push(_n.x, _n.y, _n.z); o.c.push(Math.min(1, cr), Math.min(1, cg), Math.min(1, cb)); }, one = i => { const k = i * 5, s = g.C[k + 4], on = g.C[k + 3], q = (v, own, sky) => on ? mix(v * own, sky, s) : v; i *= 3; put(g.P[i], g.P[i + 1], g.P[i + 2], g.N[i], g.N[i + 1], g.N[i + 2], q(g.C[k], r, .8), q(g.C[k + 1], gg, .82), q(g.C[k + 2], bb, .85)); };
  const join = (list, n, f) => { const at = o.p.length / 3; for (const k of list) o.i.push(at + k); for (let k = 0; k < n; k++) f(k); };   // corners shared between triangles
  const own = g[part]; join(own.i, own.n, i => one(own.v + i));
  let s = kind * 7919 + 13; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647; rnd();
  for (let i = 0; i < leaves; i++) { const [x, y, z] = g.rest(rnd), a = rnd() * 6.28, l = .075 + rnd() * .045, w = l * .55, c = new T.Color(leafy[rnd() * 5 | 0]), q = [[0, l], [w, 0], [0, -l], [-w, 0]].map(([u, v], j) => [x + u * Math.cos(a) + v * Math.sin(a), y + (j % 2 ? .012 : 0), z - u * Math.sin(a) + v * Math.cos(a)]); join([0, 1, 2, 0, 2, 3], 4, j => put(...q[j], 0, 1, 0, c.r, c.g, c.b)); }
}
// a car that can be driven, with wheels that turn: the mesh, and its axles in m.axles for wheels.js
let axle;
export function driven(col, opts) {
  const b = new Batch(); car(b, new T.Matrix4(), col, { ...opts, part: 'body' }); const m = b.mesh();
  if (!axle) { const q = new Batch(); car(q, new T.Matrix4().makeTranslation(0, -WHEEL, -AXLE), '#ffffff', { part: 'axle' }); axle = q.mesh(); }
  m.axles = [AXLE, -AXLE].map(z => { const o = axle.clone(); o.position.set(0, WHEEL, z); m.add(o); return { o, r: WHEEL }; }); return m;
}
// the same car always gets the same shape and leaves, from where it stands, without touching the street's own random numbers
export const looks = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453, v = s - Math.floor(s); return { kind: Math.floor(v * 9973), leaves: v * 10 % 1 < .7 ? 3 + Math.floor(v * 100 % 1 * 9) : 0 }; };

// ---- soft shade on the ground under a car, darkest beneath it and fading out just past the bodywork
const shadeM = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
export function shade(list) {   // list of places (Matrix4) on the hill, or none for one car's shade to move about with it
  const p = [], c = [], X = [-1.3, -.8, -.5, .5, .8, 1.3], Z = [-2.3, -1.75, -1.4, 1.4, 1.75, 2.3], v = new T.Vector3(), edge = (i, n) => i === 0 || i === n ? 0 : i === 1 || i === n - 1 ? .7 : 1;
  for (const m of list || [null]) { const at = (i, j) => { const ci = (i === 0 || i === 5) && (j === 0 || j === 5) ? .82 : 1; v.set(X[i] * ci, 0, Z[j] * ci); if (m) v.applyMatrix4(m); p.push(v.x, v.y + (m ? rise(v.x, v.z) : 0) + .07, v.z); c.push(.05, .025, .02, .85 * edge(i, 5) * edge(j, 5)); }; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const q = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]]; for (const k of (i < 2) === (j < 2) ? [0, 1, 3, 1, 2, 3] : [0, 1, 2, 0, 2, 3]) at(...q[k]); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 4)); const o = new T.Mesh(g, shadeM); o.renderOrder = -1; return o;
}
