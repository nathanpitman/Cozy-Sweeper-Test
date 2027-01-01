// The lost things neighbours are given back, small enough to hop over from the cab and bold enough to read from the height the game is seen at. Named as in places.js
import { Batch, G, TR, mats } from './gfx.js';
const GOLD = '#ffc93a', DARK = '#2b2d30', PALE = '#fff6ee';
const key = tag => p => { for (let k = 0; k < 12; k++) p(G.ball, Math.cos(k * .5236) * .2, .3 + Math.sin(k * .5236) * .2, 0, GOLD, .15); p(G.box, 0, -.16, 0, GOLD, .11, .6, .1); p(G.box, .12, -.28, 0, GOLD, .2, .1, .1); p(G.box, .1, -.42, 0, GOLD, .16, .1, .1); p(G.box, -.26, .52, 0, tag, .26, .34, .06, 0, .5); };
const ring = (p, x, y, r, c, d = .09, n = 12) => { for (let k = 0; k < n; k++) p(G.ball, x + Math.cos(k * 6.2832 / n) * r, y + Math.sin(k * 6.2832 / n) * r, 0, c, d); };
const ALL = {
  'Somebody’s door key': key('#f2a6bc'), 'Somebody’s front door key': key('#4f9fe0'),
  'A red woolly glove': p => { p(G.round, 0, -.02, 0, '#d8402f', .5, .5, .24); [-.18, -.06, .06, .18].forEach((x, k) => p(G.round, x, .28 + (k % 3 ? .05 : 0), 0, '#d8402f', .13, .34, .18)); p(G.round, .3, .06, 0, '#d8402f', .15, .34, .18, 0, -.7); p(G.round, 0, -.3, 0, PALE, .46, .2, .27); },
  'A toy car': p => { p(G.round, 0, 0, 0, '#d8402f', .84, .28, .42); p(G.round, -.04, .2, 0, '#cfe0e6', .46, .28, .36); p(G.round, -.04, .31, 0, '#d8402f', .4, .1, .36); for (const x of [-.25, .25]) for (const z of [-.2, .2]) p(G.ball, x, -.14, z, DARK, .22, .22, .12); },
  'Somebody’s bus pass': p => { p(G.box, 0, 0, 0, '#3f8fd0', .8, .52, .07); p(G.box, 0, .17, .01, PALE, .8, .1, .07); p(G.box, -.2, -.07, .03, '#f6e3c8', .24, .28, .05); p(G.box, .17, -.05, .03, PALE, .3, .06, .05); p(G.box, .17, -.15, .03, PALE, .3, .06, .05); },
  'A golden acorn button': p => { p(G.ball, 0, 0, 0, '#e0a52e', .74, .74, .2); ring(p, 0, 0, .34, GOLD, .12, 16); p(G.ball, 0, -.07, .1, '#fff0b0', .28, .34, .1); p(G.ball, 0, .1, .11, '#b87a1e', .34, .18, .1); },
  'A red yo-yo': p => { for (const z of [-.11, .11]) p(G.ball, 0, -.1, z, '#d8402f', .66, .66, .2); p(G.ball, 0, -.1, .2, PALE, .24, .24, .06); p(G.box, .03, .42, 0, PALE, .05, .5, .05); ring(p, .03, .72, .08, PALE, .06, 8); },
  'Somebody’s reading glasses': p => { for (const x of [-.25, .25]) { ring(p, x, 0, .19, '#7a4a8a', .1); p(G.ball, x, 0, 0, '#cfe6ee', .32, .32, .04); } p(G.box, 0, .05, 0, '#7a4a8a', .14, .07, .07); for (const x of [-.45, .45]) p(G.box, x, .05, -.18, '#7a4a8a', .06, .07, .4); },
  'A shiny whistle': p => { p(G.ball, -.12, -.02, 0, '#c9d4d8', .5, .5, .3); p(G.box, .2, .13, 0, '#c9d4d8', .5, .2, .24); p(G.ball, -.12, -.02, .12, DARK, .18, .18, .1); ring(p, -.4, .28, .12, '#d8402f', .08, 10); },
  'A tiny football boot': p => { p(G.round, .12, -.06, 0, '#2f6fb0', .62, .26, .3); p(G.round, -.1, .12, 0, '#2f6fb0', .32, .52, .3); p(G.round, -.1, .36, 0, PALE, .36, .13, .34); for (const k of [.02, .14]) p(G.round, k, .12 - k * .6, 0, PALE, .06, .1, .32, 0, .9); p(G.box, .1, -.2, 0, DARK, .6, .07, .28); for (const k of [-.1, .1, .32]) p(G.ball, k, -.26, 0, PALE, .1); },
  'A bowls player’s hat': p => { p(G.ball, 0, -.1, 0, PALE, .96, .12, .9); p(G.round, 0, .1, 0, PALE, .54, .42, .52); p(G.ball, 0, .02, 0, '#2f4f8f', .58, .16, .56); },
  'Somebody’s raffle prize': p => { p(G.cyl, 0, 0, 0, '#c22f4a', .5, .5, .5); p(G.cyl, 0, .3, 0, PALE, .56, .14, .56); p(G.box, 0, 0, .24, PALE, .3, .24, .06); p(G.ball, 0, 0, .28, '#d8402f', .12, .12, .04); },
  'A stripy school scarf': p => { for (let k = 0; k < 8; k++) p(G.round, (k - 3.5) * .13, Math.sin(k * .8) * .1, 0, k % 2 ? '#f0b41c' : '#2f5f9f', .17, .32, .18); for (const k of [-.08, .08]) { p(G.round, .5 + k, -.24, 0, '#2f5f9f', .13, .3, .14); } },
  'A pair of tiny binoculars': p => { for (const x of [-.2, .2]) { p(G.cyl, x, -.06, 0, '#3a4a42', .34, .5, .34); p(G.cyl, x, .24, 0, DARK, .25, .2, .25); p(G.cyl, x, -.33, 0, '#9fd0e6', .28, .05, .28); } p(G.box, 0, .05, 0, DARK, .14, .2, .16); },
  'A knitted hedgehog': p => { p(G.ball, -.06, 0, 0, '#8a5a3a', .76, .58, .56); for (let k = 0; k < 16; k++) { const a = k * 2.4, r = .1 + (k % 4) * .07; p(G.cone, -.1 + Math.cos(a) * r, .2 - r * .25, Math.sin(a) * r, k % 2 ? '#6b4026' : '#a8744a', .14, .24, .14); } p(G.ball, .3, -.06, 0, '#f0d3ae', .34, .3, .32); p(G.ball, .48, -.05, 0, DARK, .1); for (const z of [-.1, .1]) p(G.ball, .4, .05, z, DARK, .07); }
};
export const shaped = n => Object.hasOwn(ALL, n);
export function lostThing(n) { const b = new Batch(); ALL[n]?.((shape, x, y, z, c, sx, sy = sx, sz = sx, rx = 0, rz = 0) => b.add(shape, TR(x, y, z, 0, sx, sy, sz, rx, rz), c)); return b.m.size ? b.mesh(mats.toy, true, false) : null; }
