// The named neighbours, three to a street (`neighbours` in places.js). Each has lost one of the lost things. Once it's in the cab they come out of their front door as you pull up and wait outside;
// a beep gives it back, and they go in, fetch something to say thank you and put it out. It stays for good, even when the street is started again
import * as T from './lib/three.js';
import { Batch, G, TR, mats } from './gfx.js';
import { makePerson, stride } from './folk.js';
import { gift, homeOf, pieces, GIFTS, SMALLER } from './gifts.js';
import { lostThing } from './lost.js';
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), part = u => Math.max(0, Math.min(1, u)), ease = u => { u = part(u); return u * u * (3 - 2 * u); }, over = u => u <= 0 ? 0 : u >= 1 ? 1 : 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2;   // over: a little too far, then back
export const face = n => { const e = new Image(); e.src = new URL(`./faces/${n.id}.webp`, import.meta.url); e.alt = ''; e.className = 'face'; e.style.background = n.look.behind; e.draggable = false; return e; };

// how fast they trot, how near you are when they come out, how far off nobody would see, and how long the lost thing is in the air, they jump about with it, and they are indoors
const PACE = 2.3, NEAR = 24, AWAY = 45, FLY = .9, JOY = 1.3, INDOORS = .8, ROOM = 1.3, SIZE = .65;

// S.finds: which lost things have been found. S.given: which neighbours have theirs back. finds: the lost things. free(x, z, r): nothing solid there (see walkers.js). calm: no show, for anyone who has asked for less motion.
// tell(what, n): 'catch', they have it in their hands; 'card', time for their story; 'pop', something lands; 'put', all of it is out
// n.act is what they are doing: nothing (indoors, or outside with everything done), 'out', 'here' waiting for a beep, 'catch', 'card', 'in', 'inside', 'bring', 'put', 'back'. n.at is for how long
export function neighbours({ scene, town, list, S, finds = [], rise, free = () => true, calm, tell = () => {} }) {
  const all = list.map((n, i) => {
    const h = homeOf(town, n.home), m = makePerson(i, n.look.small, n.look), g = gift(n.gift, h, n.spots), [x, z] = n.at; m.g.position.set(x, rise(x, z) + .02, z); m.g.visible = g.visible = false; scene.add(m.g, g);
    return { ...n, ...m, i, x, z, px: x, pz: z, h, a: h.turn, t: i * 2, wave: 0, thanks: g, act: '', at: 0, steps: 0, pic: face(n) };
  });
  const has = n => S.finds.includes(n.find), done = n => S.given.includes(n.i), waits = n => has(n) && !done(n);
  const close = (P, ok, r) => all.filter(ok).map(n => [n, Math.hypot(n.px - P.x, n.pz - P.z)]).filter(([, d]) => d < r).sort((a, b) => a[1] - b[1])[0]?.[0];
  const from = (n, a, o) => [n.h.x + n.h.dz * a + n.h.dx * o, n.h.z - n.h.dx * a + n.h.dz * o], step = n => from(n, 0, .45), hall = n => from(n, 0, .08), far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const small = (f, m = mats.toy) => { const b = new Batch(); f((s, x, y, z, c, sx, sy = sx, sz = sx, rx = 0) => b.add(s, TR(x, y, z, 0, sx, sy, sz, rx), c)); const o = b.mesh(m, false, false); o.visible = false; return o; };

  // ---------- the way from one place to another, round anything in between and never through it (Nathan's rule): the corners to turn at, or null if there is no way
  const green = [...(town.trees || []).map(t => [t.x, t.z, .35]), ...(town.shrubs || []).map(t => [t[0], t[1], .3])];
  function route(n, a, b, avoid = []) {
    const d = step(n), near = [...green, ...avoid].filter(o => Math.hypot(o[0] - n.h.x, o[1] - n.h.z) < 12), ok = (x, z) => (Math.hypot(x - d[0], z - d[1]) < .5 || free(x, z, .24)) && !near.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2] + .24);
    const line = (a, b) => { const l = far(a, b), k = Math.ceil(l / .12); for (let i = 1; i < k; i++) if (!ok(a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k)) return false; return true; }; if (line(a, b)) return [a, b];
    const C = .3, R = 20, W = R * 2 + 1, at = k => [a[0] + (k % W - R) * C, a[1] + (Math.floor(k / W) - R) * C], from = new Map([[R * W + R, [0, -1]]]), open = new Set(from.keys()); let end = -1;
    while (open.size) { let k = -1, least = 1e9; for (const o of open) { const c = from.get(o)[0] + far(at(o), b); if (c < least) { least = c; k = o; } } open.delete(k); if (far(at(k), b) < C && line(at(k), b)) { end = k; break; }
      for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const x = k % W + i, y = Math.floor(k / W) + j, o = y * W + x, c = from.get(k)[0] + Math.hypot(i, j) * C; if (!i && !j || x < 0 || y < 0 || x >= W || y >= W || from.get(o)?.[0] <= c || !ok(...at(o))) continue; from.set(o, [c, k]); open.add(o); } }
    if (end < 0) return null; const path = [b]; for (let k = end; k >= 0; k = from.get(k)[1]) path.unshift(at(k)); const out = [a]; for (let i = 0; i < path.length - 1;) { let j = path.length - 1; while (j > i + 1 && !line(path[i], path[j])) j--; out.push(path[j]); i = j; } return out;
  }
  const beside = P => [[P.x, P.z, ROOM]];
  // sets them walking. Returns false if there is no way there, and they are simply put there instead
  const go = (n, to, avoid = []) => { n.to = to; n.avoid = avoid; n.way = route(n, [n.px, n.pz], to, avoid) || (n.px = to[0], n.pz = to[1], null); n.stood = 0; return !!n.way; };
  // one moment of a walk: true once they are there. They wait for a sweeper in the way, and after a moment go round it
  function walk(n, dt, P) {
    if (!n.way) return true; let left = dt * PACE; n.going = true;
    while (left > 0 && n.way.length > 1) { const [, b] = n.way, l = Math.hypot(b[0] - n.px, b[1] - n.pz), k = Math.min(1, left / (l || 1e-9)), x = n.px + (b[0] - n.px) * k, z = n.pz + (b[1] - n.pz) * k, gap = Math.hypot(x - P.x, z - P.z);
      if (gap < ROOM && gap < Math.hypot(n.px - P.x, n.pz - P.z)) { n.going = false; n.stood += dt; if (n.stood > 1) { n.stood = 0; n.way = route(n, [n.px, n.pz], n.to, [...n.avoid, ...beside(P)]) || n.way; } return false; }
      if (l > .01) n.face = Math.atan2(b[0] - n.px, b[1] - n.pz); n.px = x; n.pz = z; left -= l; if (k === 1) n.way.shift(); }
    if (n.way.length > 1) return false; n.way = null; n.going = false; return true;
  }

  // ---------- the front door, which swings back into a dark hall while somebody is in it. Houses are all one piece, so it is drawn over the one that is there. A way through to a building has no door to open
  const swing = (n, u, k) => { if (!n.h.front) return; if (!n.door) { if (u < .01) return; const { c, out } = n.h.front, y = rise(...from(n, 0, .1)), set = (o, a, b) => { const [x, z] = from(n, a, b); o.position.set(x, y, z); o.rotation.y = n.h.turn; scene.add(o); return o; };
      n.door = [set(small(p => { p(G.box, 0, .87, 0, '#2e2018', .96, 1.7, .02); p(G.box, 0, .9, .01, '#54371f', .78, 1.6, .02); p(G.box, 0, .14, .016, '#8a5f3a', .78, .24, .02); p(G.ball, 0, 1.32, .016, '#ffe2a0', .2, .2, .03); }), 0, out), set(small(p => { p(G.box, .43, .87, 0, c, .86, 1.68, .04); p(G.box, .43, 1.33, .016, '#cfe0e6', .4, .32, .03); p(G.ball, .74, .85, .03, '#d9c48a', .08); }), -.43, out + .035)]; }
    n.ajar = Math.max(0, Math.min(1, (n.ajar || 0) + Math.sign(u - (n.ajar || 0)) * Math.min(k, Math.abs(u - (n.ajar || 0))))); n.door.forEach(o => { o.visible = n.ajar > .01; }); n.door[1].scale.x = 1 - .86 * ease(n.ajar); };

  // ---------- hearts, and the leaves that fly up where something lands. One set for the street, since only one sweeper is here to see them
  const heart = c => small(p => { for (const x of [-.11, .11]) p(G.ball, x, .08, 0, c, .27, .27, .18); p(G.cone, 0, -.11, 0, c, .4, .34, .18, Math.PI); }), spark = () => small(p => p(G.ball, 0, 0, 0, '#ffd23a', .22));
  let hearts = [], bits = [], puffs = [], love = null; const dress = () => { if (hearts.length) return; hearts = ['#ff5f8f', '#ff8fb0', 0, '#ff5f8f', '#ff8fb0'].map(c => c ? heart(c) : spark()); bits = Array.from({ length: 30 }, (_, k) => small(p => p(G.ball, 0, 0, 0, ['#e08a2e', '#d9601f', '#f0b43a', '#fff3e0'][k % 4], .17, .06, .13))); scene.add(...hearts, ...bits); };
  const cheer = n => { dress(); love = { n, t: 0 }; }, puff = (x, y, z) => { dress(); puffs.push({ x, y, z, t: 0 }); if (puffs.length > 3) puffs.shift(); };
  const sparkle = (dt, yaw) => {
    if (love) { love.t += dt; const { n, t } = love, c = Math.cos(yaw), s = Math.sin(yaw), y = rise(n.px, n.pz) + 1.5; hearts.forEach((g, k) => { const v = (t - k * .13) / 1.35, w = (k - 2) * .5 * (.7 + v); g.visible = v > 0 && v < 1; if (!g.visible) return; g.position.set(n.px + c * w, y + v * 1.35 + (k % 2) * .35, n.pz - s * w); g.rotation.set(0, yaw, Math.sin(t * 5 + k) * .25); g.scale.setScalar(1.15 * over(part(v * 5)) * (1 - ease((v - .7) / .3)) + .001); }); if (t > 2) love = null; }
    if (!puffs.length) return; for (const p of puffs) p.t += dt; bits.forEach((g, i) => { const p = puffs[Math.floor(i / 10)], v = p ? p.t / .75 : 1; g.visible = v < 1; if (v >= 1) return; const a = i * 2.4, r = .35 + v * .75; g.position.set(p.x + Math.cos(a) * r, p.y + .1 + Math.sin(v * Math.PI) * (.45 + i % 3 * .2), p.z + Math.sin(a) * r); g.rotation.set(v * 6 + i, a, v * 4); g.scale.setScalar(1 - v * v); }); if (puffs.every(p => p.t > .75)) puffs = [];
  };

  // ---------- putting it out: for the show it is in pieces, each with the middle of where it ends up. Afterwards the whole thing, all one, takes their place
  function ready(n) {
    const N = pieces(n.gift, n.h, n.spots), d = GIFTS[n.gift]; n.bits = Array.from({ length: N }, (_, k) => { const g = gift(n.gift, n.h, n.spots, [k, N]); let c; if (d.r) { const [x, z] = n.spots[k]; c = [x, rise(x, z), z]; } else { const b = new T.Box3().setFromObject(g).getCenter(new T.Vector3()); c = [b.x, b.y, b.z]; } g.visible = false; scene.add(g); return { g, c, landed: false }; });
    if (d.r) { const r = d.r * SMALLER, [x, z] = n.spots[0], a = Math.atan2(n.x - x, n.z - z); n.reach = r + .28; n.small = Math.min(1, .34 / r); n.from = n.till = null;   // stood beside the first one, on the side they came from if there is room
      for (let k = 0; k < 16 && !n.from; k++) { const t = a + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 8, q = [x + Math.sin(t) * n.reach, z + Math.cos(t) * n.reach]; if (free(...q, .24) && !green.some(o => far(o, q) < o[2] + .2) && n.spots.every((s, i) => !i || far(s, q) > r + .24) && route(n, step(n), q)) n.from = q; }
      n.from ||= [n.x, n.z]; n.till = n.from; n.busy = .5 + .4 * (N - 1) + .9; return; }
    // along the front of the house, as far as it goes and there is room to walk
    const along = n.bits.map(({ c }) => (c[0] - n.h.x) * n.h.dz - (c[2] - n.h.z) * n.h.dx), lo = Math.min(...along, 0), hi = Math.max(...along, 0); let best = -1;
    for (const o of [.95, 1.2, .75, 1.5]) { const ok = a => free(...from(n, a, o), .24) && !green.some(t => far(t, from(n, a, o)) < t[2] + .2); if (!ok(0)) continue; let a = 0, b = 0; while (a - .15 >= lo && ok(a - .15)) a -= .15; while (b + .15 <= hi && ok(b + .15)) b += .15; if (b - a > best + .3) { best = b - a; n.from = from(n, a, o); n.till = from(n, b, o); } }
    if (best < 0) n.from = n.till = step(n); n.busy = Math.max(1, Math.min(2.4, .3 + .17 * N)) + .5;
  }
  const drop = n => { if (!n.lost) return; scene.remove(n.lost); n.lost.geometry.dispose(); n.lost = null; }, clear = n => { for (const { g } of n.bits || []) { scene.remove(g); g.traverse(o => o.geometry?.dispose()); } n.bits = null; drop(n); };
  const finish = n => { clear(n); n.act = ''; n.way = null; n.going = false; n.px = n.x; n.pz = n.z; n.thanks.visible = true; n.grow = 1; tell('put', n); };
  const land = (n, b, leaves) => { b.landed = true; tell('pop', n); if (leaves) puff(...b.c); };
  // moves a piece that was made where it belongs: how big, about its own middle or foot, and how far from where it belongs
  const set = ({ g, c }, s, tall = s, x = 0, y = 0, z = 0) => { g.visible = s > .001; g.scale.set(s, tall, s); g.position.set(c[0] * (1 - s) + x, c[1] * (1 - tall) + y, c[2] * (1 - s) + z); };
  function putting(n) {
    const t = n.at, N = n.bits.length, ground = GIFTS[n.gift].r;
    n.bits.forEach((b, k) => {
      if (!ground) { const v = (t - .25 - k * (n.busy - .8) / Math.max(1, N - 1) * (N > 1)) / .35; if (v <= 0) return; if (!b.landed) land(n, b, N < 3); set(b, over(part(v)) * (1 + .4 * Math.max(0, 1 - Math.abs(v - 1)))); return; }
      const v = t - (k ? .55 + (k - 1) * .4 : 0), f = part(v / .28), wob = v > .28 ? Math.exp(-(v - .28) * 6) * Math.cos((v - .28) * 22) * .22 : 0; if (v <= 0) return; if (v > .28 && !b.landed) land(n, b, true);
      if (k) set(b, over(part(v / .25)) * (1 + wob * .7), over(part(v / .25)) * (1 - wob), 0, (1 - f * f) * 1.5); else { const s = n.small + (1 - n.small) * f, x = n.px + Math.sin(n.a) * n.reach, z = n.pz + Math.cos(n.a) * n.reach; set(b, s * (1 + wob * .7), s * (1 - wob), (x - b.c[0]) * (1 - f), (1 - f * f) * .42, (z - b.c[2]) * (1 - f)); }
    });
  }

  const next = (n, act) => { n.act = act; n.at = 0; };
  return {
    all, done, waits, route, waiting: () => all.filter(waits), owner: find => all.find(n => n.find === find && !done(n)), near: (P, r) => close(P, n => n.act === 'here' && waits(n), r), friend: (P, r) => close(P, n => done(n) && !n.act, r),
    give(n, P) { S.given.push(n.i); n.way = null; n.cab = [P.x, rise(P.x, P.z) + 1.5, P.z]; n.lost = calm ? null : lostThing(finds[n.find]?.n); if (n.lost) { n.lost.visible = false; scene.add(n.lost); } next(n, 'catch'); },
    show(n) { n.wave = 1; if (calm) finish(n); else { ready(n); n.off = false; next(n, 'in'); } },
    tick(dt, P, yaw = 0) {
      sparkle(dt, yaw);
      for (const n of all) {
        const given = done(n), gap = Math.hypot(P.x - n.x, P.z - n.z); n.at += dt; n.t += dt; n.wave -= dt;
        if (!given && (!has(n) || n.act && !['out', 'here'].includes(n.act))) { if (n.act) { clear(n); n.act = ''; n.way = null; n.going = false; n.px = n.x; n.pz = n.z; } n.g.visible = n.thanks.visible = false; swing(n, 0, 9); continue; }   // the street has been started again
        // what happens next
        if (!given && !n.act && gap < NEAR) { if (calm) { next(n, 'here'); n.wave = 2.2; } else { [n.px, n.pz] = hall(n); n.a = n.h.turn; next(n, 'out'); n.off = false; } }
        let face = null, both = 0, hop = 0, hold = false, lean = 0, open = 0; n.going = false;
        if (n.act === 'out') { open = n.at < 1.05 ? 1 : 0; if (n.at > .45 && !n.off) { n.off = true; go(n, [n.x, n.z]); } if (gap > AWAY) { n.px = n.x; n.pz = n.z; n.way = null; next(n, 'here'); } else if (n.off && walk(n, dt, P)) { next(n, 'here'); n.wave = 2.2; } }
        else if (n.act === 'here') { if (gap < NEAR && n.wave < -2.5) n.wave = 2.2; }
        else if (n.act === 'catch') { n.wave = 0; const v = n.at - FLY; both = v < 0 ? ease(n.at / .25) * .75 : 1; hop = v < 0 ? Math.abs(Math.sin(n.at * 9)) * .05 : v < 1.2 ? Math.abs(Math.sin(v * Math.PI / .4)) * .34 * (1 - v / 1.5) : 0; if (v >= 0 && !n.caught) { n.caught = true; if (!calm) cheer(n); tell('catch', n); } if (v > JOY || calm) { n.caught = false; next(n, 'card'); n.asked = false; } }
        else if (n.act === 'card') { both = 1; if (!n.asked) n.asked = tell('card', n); }
        else if (n.act === 'in') { if (n.at > .7 && !n.way && !n.off) { n.off = true; go(n, hall(n)); } const left = far([n.px, n.pz], hall(n)); open = n.off && left < 1.5 ? 1 : 0; if (n.off && walk(n, dt, P)) { n.off = false; next(n, 'inside'); } if (n.at < .7) n.wave = .5; }
        else if (n.act === 'inside') { open = 1; if (n.at > INDOORS) { next(n, 'bring'); n.a = n.h.turn; go(n, n.from); } }
        else if (n.act === 'bring') { open = n.at < .7 ? 1 : 0; hold = !!GIFTS[n.gift].r; if (walk(n, dt, P)) { next(n, 'put'); if (!hold) { n.a = n.h.turn; } } }
        else if (n.act === 'put') {
          if (GIFTS[n.gift].r) { const [x, z] = n.spots[0]; face = Math.atan2(x - n.px, z - n.pz); lean = Math.sin(part(n.at / .7) * Math.PI) * .5; if (n.at > .9) { both = .55; hop = Math.abs(Math.sin((n.at - .9) * 8)) * .06; } }
          else { const u = part((n.at - .2) / (n.busy - .7)), l = far(n.from, n.till), x = n.from[0] + (n.till[0] - n.from[0]) * u, z = n.from[1] + (n.till[1] - n.from[1]) * u; both = .85; if (l > .5 && u > 0 && u < 1) { n.going = true; face = Math.atan2(n.till[0] - n.from[0], n.till[1] - n.from[1]); } else { face = n.h.turn + Math.PI; hop = Math.abs(Math.sin(n.at * 8)) * .1; } n.px = x; n.pz = z; }
          if (n.at > n.busy) { clear(n); n.thanks.visible = true; next(n, 'back'); const r = (GIFTS[n.gift].r || 0) * SMALLER; go(n, [n.x, n.z], n.spots.map(([x, z]) => [x, z, r])); } }
        else if (n.act === 'back' && walk(n, dt, P)) { finish(n); n.wave = 3; if (!calm && gap < AWAY) cheer(n); }
        if (['in', 'inside', 'bring', 'put', 'back'].includes(n.act) && gap > AWAY) { finish(n); hold = false; both = hop = lean = open = 0; face = null; }

        // and how it looks
        const show = n.act ? n.act !== 'inside' && !(n.act === 'out' && n.at < .35) : given; n.g.visible = show; if (!n.bits && !['catch', 'card', 'in', 'inside'].includes(n.act)) n.thanks.visible = given; else if (n.act !== 'back') n.thanks.visible = false; swing(n, open, dt / .3); if (!show || gap > 60) continue;
        if (n.act === 'put') putting(n);
        const want = face ?? (n.going ? n.face : n.act === 'out' || Math.hypot(P.x - n.px, P.z - n.pz) > 18 ? n.h.turn : Math.atan2(P.x - n.px, P.z - n.pz)); n.a = wrap(n.a + wrap(want - n.a) * Math.min(1, dt * (n.act && n.act !== 'here' ? 11 : 5))); if (n.going) n.steps += dt;
        const ph = Math.sin(n.steps * 11), up = n.wave > 0 && !n.going && !both, v = n.at - FLY, spin = n.act === 'catch' && v > 0 && v < .8 ? ease(v / .8) * Math.PI * 2 : 0, grow = n.act === 'out' ? part((n.at - .35) / .2) : n.act === 'bring' ? part(n.at / .2) : 1, flat = n.act === 'catch' && v > 0 && v < .12 ? .14 : 0, y = rise(n.px, n.pz) + .02 + (n.going ? Math.abs(Math.cos(n.steps * 11)) * .06 : up ? Math.abs(Math.sin(n.t * 6)) * .07 : hop);
        n.g.position.set(n.px, y, n.pz); n.g.rotation.set(lean, n.a + spin, 0); n.g.scale.set(SIZE * (1 + flat), SIZE * (1 - flat) * (.3 + .7 * grow), SIZE * (1 + flat)); stride(n, ph, n.going ? 1 : 0); if (!n.going) n.g.rotation.z = Math.sin(n.t * 1.7) * .025; const [l, r] = n.arms; l.rotation.z = r.rotation.z = 0;
        if (hold) { l.rotation.x = r.rotation.x = -1.35; l.rotation.z = .3; r.rotation.z = -.3; } else if (both) { l.rotation.x = r.rotation.x = -2.75 * both; l.rotation.z = -.75; r.rotation.z = .75; } else if (up) { r.rotation.x = -2.75; r.rotation.z = .35 + Math.sin(n.t * 13) * .35; l.rotation.x = 0; } else if (!n.going) r.rotation.x = Math.sin(n.t * 1.7) * .08;
        if (hold) { const b = n.bits[0], s = n.small * grow; set(b, s, s, n.px + Math.sin(n.a) * n.reach - b.c[0], y + .42 - b.c[1], n.pz + Math.cos(n.a) * n.reach - b.c[2]); }
        // the lost thing hops over from the cab, and is held up high until the story has been read
        if (n.lost) { const u = part((n.at - .1) / (FLY - .1)), up = rise(n.px, n.pz) + 1.62 + hop; n.lost.visible = true; if (n.act === 'catch' && u < 1) { const [x, y, z] = n.cab; n.lost.position.set(x + (n.px - x) * u, y + (up - y) * u + Math.sin(u * Math.PI) * 2.1, z + (n.pz - z) * u); n.lost.rotation.set(0, yaw, -u * Math.PI * 2); n.lost.scale.setScalar(1.05 * over(part(u * 4)) + .001); } else { const s = n.act === 'in' ? 1 - ease(n.at / .3) : 1; n.lost.position.set(n.px, up, n.pz); n.lost.rotation.set(0, yaw, Math.sin(n.t * 9) * .15); n.lost.scale.setScalar(.85 * s + .001); if (!s) drop(n); } }
      }
    }
  };
}
