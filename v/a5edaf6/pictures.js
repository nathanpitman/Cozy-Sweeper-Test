// a small picture for each message: the tips by the name main.js calls them, the litter and lost things by their own names. Flat shapes in the style of the stickers, about the middle of a 100 wide square
import * as machines from './machines.js';
import { COLOURS } from './colours.js';
const INK = '#2b211a', PAPER = '#fffaf0', R = '#c9362c', G = '#3f7f33', B = '#2f7fa3', Y = '#f0b41c', O = '#e0702a';
const c = (x, y, r, f, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${more}/>`, b = (f, x, y, w, h, r = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
const p = (d, f = 'none', s = 'none', w = 0) => `<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, g = (t, ...k) => `<g transform="${t}">${k.join('')}</g>`, around = (n, k) => Array.from({ length: n }, (_, i) => g(`rotate(${i * 360 / n})`, k)).join('');
const leaf = (x, y, s, a, f) => g(`translate(${x} ${y}) rotate(${a}) scale(${s})`, p('M0-20Q17-4 0 20Q-17-4 0-20', f), p('M0-13V24', 'none', '#0003', 2));
const star = (x, y, r, f = Y) => { const k = r * .11; return p(`M${x} ${y - r}Q${x + k} ${y - k} ${x + r} ${y}Q${x + k} ${y + k} ${x} ${y + r}Q${x - k} ${y + k} ${x - r} ${y}Q${x - k} ${y - k} ${x} ${y - r}Z`, f); };
const van = tip => { const bed = b('#22303a', -42, -12, 46, 22) + leaf(-30, -16, .55, 30, R) + leaf(-17, -18, .6, -35, Y) + leaf(-5, -16, .5, 60, O); return (tip ? g('rotate(-24 -40 12)', bed) + leaf(-38, 24, .5, 80, O) + leaf(-44, 34, .45, 20, Y) : bed) + b(INK, -42, 12, 82, 6, 2) + b('#e9e4d6', 8, -18, 32, 32, 6) + b('#8fc4d8', 22, -12, 15, 13) + b(G, 8, 4, 32, 5, 0) + [-26, 25].map(x => c(x, 20, 9, INK) + c(x, 20, 3.5, PAPER)).join(''); };
const of = (n, draw) => draw(COLOURS[n]);   // lost things and litter: the same colours as their models
const ALL = {
  // tips and street news
  steer: c(0, 0, 40, '#e2d9c3') + c(0, 0, 40, 'none', `stroke="${INK}" stroke-width="5"`) + around(4, p('M0-33L7-24H-7Z', INK)) + c(5, -5, 17, Y) + c(5, -8, 17, '#f7cc56'),
  keys: [[0, -20, 0, 1], [-30, 14, -90], [0, 14, 180], [30, 14, 90]].map(([x, y, r, on]) => b(INK, x - 14, y - 12, 28, 30, 6) + b(on ? Y : '#fffdf6', x - 12, y - 12, 24, 24, 5) + g(`translate(${x} ${y}) rotate(${r})`, p('M0-6L7 5H-7Z', INK))).join(''),
  way: p('M-38-32H38L0 34Z', '#fffdf6', R, 12),
  back: b(B, -38, -38, 76, 76, 12) + p('M-15 28V-6A15 15 0 0 1 15-6V10', 'none', PAPER, 9) + p('M31 6H-1L15 26Z', PAPER),
  full: van() + p('M-19-46V-34M-26-40L-19-32L-12-40', 'none', R, 6),
  tip: van(true),
  wash: p('M-36 36V-30H36V36', 'none', B, 10) + b('#e9e4d6', -20, -4, 40, 32, 6) + b('#8fc4d8', -13, 2, 26, 11) + [-12, 12].map(x => c(x, 31, 7, INK)).join('') + p('M-16-20v7M0-20v7M16-20v7', 'none', '#5bb5dc', 5) + [[-20, 24, 8], [-9, -5, 8], [4, -7, 10], [17, -3, 7], [22, 20, 9]].map(([x, y, r]) => c(x, y, r, '#fff', 'stroke="#a9d3e2" stroke-width="2"')).join(''),
  press: b('#e9e4d6', -34, -6, 68, 40, 6) + b(G, -34, 14, 68, 7, 0) + leaf(-20, -10, .5, 80, R) + leaf(0, -11, .5, 100, Y) + leaf(20, -10, .5, 75, O) + b(INK, -32, -24, 64, 9, 3) + p('M0-46V-30M-9-38L0-28L9-38', 'none', G, 7) + [-20, 20].map(x => c(x, 36, 8, INK) + c(x, 36, 3, '#c9c7c0')).join(''),
  gear: p('M-40 18A40 40 0 1 1 40 18Z', PAPER, INK, 6) + p('M18-20A27 27 0 0 1 27 4', 'none', G, 8) + p('M-27 4A27 27 0 0 1 8-26', 'none', '#cfc6ae', 8) + p('M0 8L20-10', 'none', R, 6) + c(0, 8, 6, INK) + leaf(-26, 32, .5, 75, O) + leaf(-4, 34, .5, 100, Y),
  wide: b('#e9e4d6', -13, -34, 26, 40, 6) + b('#8fc4d8', -9, -29, 18, 11, 3) + b(G, -30, 4, 60, 5, 2) + b(Y, -26, 10, 52, 13, 4) + [-18, -6, 6, 18].map(x => b(INK, x - 1, 10, 2, 13, 0)).join('') + [-33, 33].map(x => c(x, 15, 13, Y) + c(x, 15, 5, INK)).join('') + p('M-12 39H-40M-33 32L-41 39L-33 46M12 39H40M33 32L41 39L33 46', 'none', G, 6),
  blow: p('M-44-14H-14Q-4-14-4-24T-14-33M-44 2H18M-44 18H-10Q0 18 0 28T-10 37', 'none', '#9bb7bf', 6) + leaf(24, -24, .8, 70, R) + leaf(34, 4, .75, 110, Y) + leaf(18, 28, .8, 60, O),
  east: b('#6d4a2c', -4, -40, 8, 82, 2) + p('M-34-34H24L38-22L24-10H-34Z', G) + p('M34 0H-22L-34 11L-22 22H34Z', '#e4d8b8') + p('M-18-22H14M6-29L14-22L6-15', 'none', PAPER, 5),
  all: p('M-30 36L-11-30H11L30 36Z', '#4d4a4c') + b(PAPER, -2, -22, 4, 10, 1) + b(PAPER, -2.5, -4, 5, 13, 1) + b(PAPER, -3.5, 17, 7, 15, 1) + star(-30, -18, 15) + star(32, -26, 12) + star(34, 8, 9),
  track: p('M-12 40Q12 20-6 4T6-26H16Q2-8 20 8T20 40Z', '#c9a876') + b('#6d4a2c', -33, 6, 7, 30, 2) + c(-30, -8, 19, '#d98a1f') + c(-20, 2, 11, Y) + b('#6d4a2c', 31, 14, 6, 22, 2) + c(34, 4, 14, R),
  tractor: b('#3f78ad', -6, -12, 42, 24, 5) + p('M-30-34H2V-12H-30Z', '#8fc4d8', '#efe6d0', 6) + b(INK, 20, -30, 5, 20, 2) + b('#3f78ad', -34, -10, 34, 20, 4) + c(-20, 14, 20, INK) + c(-20, 14, 10, R) + c(-20, 14, 3.5, PAPER) + c(26, 21, 13, INK) + c(26, 21, 6, R) + p('M-44 38H-34M-26 38H-14M-4 38H4', 'none', '#7b5330', 6),
  dip: p('M-38 18Q-40 4-18 6Q-4-4 12 5Q38 2 38 18Q38 34 6 33Q-36 36-38 18Z', '#7fc4e0') + p('M-20 18Q-12 13-4 16M10 24Q18 21 24 23', 'none', PAPER, 4) + c(16, -20, 13, Y) + g('translate(16 -20)', around(8, p('M0-19V-24', 'none', Y, 5))),
  drain: b('#8d989e', -36, 2, 72, 34, 5) + [-28, -15.5, -3.5, 8.5, 21].map(x => b('#1d2226', x, 9, 7, 20, 2)).join('') + p('M-12-34C-7-24-2-19-2-12A10 10 0 0 1-22-12C-22-19-17-24-12-34Z', '#4fb0dc') + p('M16-26C19-19 23-15 23-10A7.500 7.500 0 0 1 8-10C8-15 13-19 16-26Z', '#4fb0dc'),
  // the lessons at the depot
  pile: b('#6d4a2c', -40, -34, 7, 44, 2) + b('#6d4a2c', 33, -34, 7, 44, 2) + b(G, -44, -28, 88, 7, 2) + b(G, -44, -12, 88, 7, 2) + p('M-42 34Q-34 6-14 4Q0-10 16 4Q36 8 42 34Z', O) + leaf(-20, 20, .7, 70, Y) + leaf(4, 10, .75, 110, R) + leaf(24, 22, .7, 60, Y) + leaf(2, 27, .6, 95, '#a8551f'),
  horn: p('M-40-8H-6L18-26V22L-6 6H-40Z', Y, INK, 5) + b(INK, -30, 6, 10, 20, 3) + p('M28-18Q36-2 28 14M37-28Q50-2 37 24', 'none', R, 6),
  ramp: b(INK, -44, 8, 58, 7, 2) + c(-14, 20, 9, INK) + c(-14, 20, 3.5, PAPER) + p('M14 10L44 30', 'none', INK, 7) + b('#e9e4d6', -34, -24, 30, 30, 6) + b(G, -34, -8, 30, 6, 0) + b('#8fc4d8', -10, -20, 10, 13, 2) + p('M40-6H14M23-16L13-6L23 4', 'none', R, 6),
  // litter
  can: of('can', k => g('rotate(-14)', b(k.ends, -18, -36, 36, 72, 8), b(k.paint, -20, -28, 40, 56, 3), b(k.band, -20, -7, 40, 14, 0), p('M-6-38H6', 'none', '#8d9092', 5))),
  'coffee cup': of('coffee cup', k => g('rotate(10)', p('M-23-22H23L17 38H-17Z', k.cup, '#d3c6a6', 2), p('M-21-4H21L19 20H-19Z', k.sleeve), b(k.lid, -27, -32, 54, 11, 4), b(k.lid, -20, -39, 40, 9, 4))),
  bottle: of('bottle', k => g('rotate(24)', p('M-8-28H8V-20Q18-14 18-4V34Q18 40 12 40H-12Q-18 40-18 34V-4Q-18-14-8-20Z', k.plastic), b(k.label, -18, 4, 36, 18, 0), b(k.cap, -9, -40, 18, 12, 3))),
  'crisp packet': of('crisp packet', k => g('rotate(-10)', p('M-26-34H26L22-22L26 0L22 22L26 34H-26L-22 22L-26 0L-22-22Z', k.packet), p('M-26-38H26V-31H-26ZM-26 31H26V38H-26Z', k.ends), c(0, 0, 16, k.badge), p('M-8 2Q0-9 8 2', 'none', '#b27f07', 4))),
  'juice carton': of('juice carton', k => p('M8-24L16-44L26-42', 'none', k.straw, 5) + b(k.carton, -20, -26, 40, 64, 3) + p('M-20-26L-12-36H12L20-26Z', '#f7b36a') + b(k.band, -20, -4, 40, 18, 0) + c(0, 5, 7, O)),
  // lost things, by the name each has in places.js
  'A red woolly glove': of('A red woolly glove', k => g('rotate(8)', p('M-22 16V-16A6.500 6.500 0 0 1-9-16V-26A6.500 6.500 0 0 1 4-26V-22A6.500 6.500 0 0 1 17-20V0L25-8A7 7 0 0 1 35 2L18 22V26H-22Z', k.wool), b(k.cuff, -25, 21, 46, 15, 5), p('M-14 25V32M-5 25V32M4 25V32M13 25V32', 'none', '#cfc3a2', 3))),
  'A shiny conker': of('A shiny conker', k => p('M-36 14Q-40-30 0-34Q40-30 36 14Q20 40 0 38Q-20 40-36 14Z', k.shell) + p('M-22-20Q0-34 22-20Q12-8 0-8T-22-20Z', k.top) + p('M-26 6Q-26-6-20-12', 'none', '#c9805a', 6)),
  'A toy car': of('A toy car', k => p('M-24-4L-14-24H12L24-4Z', k.paint) + p('M-15-6L-9-18H-2V-6ZM3-6V-18H9L15-6Z', k.windows) + b(k.paint, -40, -6, 80, 24, 9) + c(-21, 20, 11, k.tyres) + c(-21, 20, 4.5, PAPER) + c(21, 20, 11, k.tyres) + c(21, 20, 4.5, PAPER) + c(36, 4, 4, k.lamps)),
  'A lucky penny': of('A lucky penny', k => c(0, 0, 36, k.heart) + c(0, 0, 30, k.copper) + p('M0 18C-26 2-14-18 0-6C14-18 26 2 0 18Z', k.heart) + p('M-22-12Q-16-22-6-25', 'none', '#f0b98c', 5)),
  'A blue marble': of('A blue marble', k => c(0, 0, 35, k.glass) + p('M-26 16Q-10-26 24-18Q6-2 10 28Q-12 34-26 16Z', k.swirl) + p('M-14 18Q-4-8 18-10Q4 4 4 24Z', k.streak) + c(-14, -17, 7, '#ffffffcc')),
  'Somebody’s door key': of('Somebody’s door key', k => g('rotate(-42)', c(-22, 0, 20, k.metal), c(-26, 0, 7, PAPER), b(k.metal, -6, -5, 50, 10, 2), b(k.metal, 24, 2, 7, 15, 1), b(k.metal, 36, 2, 7, 18, 1))),
  'A stripy scarf': of('A stripy scarf', k => p('M-30-24Q0-6 30-24L34-10Q0 12-34-10Z', k.wool) + p('M-20-17L-26-3M0-12V3M20-17L26-3', 'none', k.stripes, 6) + g('rotate(8 8 10)', b(k.wool, 2, -2, 20, 38, 2), b(k.stripes, 2, 8, 20, 6, 0), b(k.stripes, 2, 21, 20, 6, 0), p('M5 36V42M12 36V42M19 36V42', 'none', k.wool, 4))),
  'A golden acorn button': of('A golden acorn button', k => c(0, 0, 36, '#b27f07') + c(0, 0, 31, k.rim) + c(0, 0, 25, k.face) + p('M-13-2H13Q12 16 0 21Q-12 16-13-2Z', k.acorn) + p('M-16-3Q-15-15 0-15T16-3Z', k.cup) + p('M0-15V-20', 'none', k.cup, 4)),
  'A tiny wooden boat': of('A tiny wooden boat', k => p('M-38 10H38L26 30H-26Z', k.hull) + p('M-33 18H33', 'none', k.mast, 3) + b(k.mast, -3, -38, 5, 48, 1) + p('M5-36L32 4H5Z', k.sail, '#d3c6a6', 2) + p('M-6-26L-26 4H-6Z', k.jib)),
  'A marble with a star in it': of('A marble with a star in it', k => c(0, 0, 35, k.glass) + p('M-28 12A31 31 0 0 0 28 12Q0 30-28 12Z', k.swirl) + star(0, 2, 24, k.star) + c(-15, -18, 6, '#ffffffcc')),
  'Somebody’s bus pass': of('Somebody’s bus pass', k => g('rotate(-8)', b(k.card, -38, -26, 76, 52, 7), b(k.photo, -31, -11, 24, 30, 3), c(-19, -1, 6, k.face), p('M-29 19Q-28 8-19 8T-9 19Z', k.coat), p('M0-4H28M0 6H28M0 16H16', 'none', k.print, 5), p('M-30-18H6', 'none', k.stripe, 5))),
  'A red yo-yo': of('A red yo-yo', k => p('M6-30Q34-46 30-18T38 10', 'none', k.string, 4) + c(-4, 4, 32, '#8f231b') + c(-4, 4, 28, k.body) + c(-4, 4, 12, k.middle) + c(-4, 4, 5, k.body) + p('M-24-4Q-19-16-8-19', 'none', '#e98a80', 5)),
  'A tawny feather': of('A tawny feather', k => g('rotate(38)', p('M0-44Q22-22 16 6Q12 24 0 28Q-12 24-16 6Q-22-22 0-44Z', k.feather) + p('M-17-14L0-4L17-14M-17 2L0 12L16 2', 'none', k.bars, 6) + p('M0-38V44', 'none', k.quill, 4))),
  'A lost library card': of('A lost library card', k => g('rotate(7)', b(k.card, -36, -27, 72, 54, 6), b(k.top, -36, -27, 72, 15, 6), b(k.top, -36, -18, 72, 7, 0), p('M-27-1H8M-27 9H-2', 'none', '#8b7f69', 5), [16, 21, 27].map((x, i) => b(k.barcode, x, -4, 3 - i % 2, 24, 0)).join(''))),
  'A tiny football boot': of('A tiny football boot', k => p('M-36-20H-12L-6-8L24 2Q38 6 38 20H-36Z', k.boot) + b(k.stripe, -37, 17, 76, 6, 2) + [-30, -14, 14, 28].map(x => b(k.studs, x, 23, 8, 9, 2)).join('') + p('M-6-6L-12 2M4-3L-1 6M14 0L10 8', 'none', k.laces, 4) + b(k.laces, -36, -22, 23, 6, 2)),
  'A shiny whistle': of('A shiny whistle', k => p('M-6-16H40V2H18A23 23 0 1 1-6-16Z', k.metal) + c(-5, 8, 13, k.hole) + c(-3, 10, 7, k.pea) + b(k.hole, 10, -16, 9, 9, 1) + p('M-22 0Q-19-8-12-10', 'none', '#eef2f3', 5) + p('M-26 10Q-46 0-36-24', 'none', k.cord, 5)),
  'A model owl': of('A model owl', k => p('M-25-32L-10-26H10L25-32V8Q25 32 0 32T-25 8Z', k.feathers) + p('M-13 6Q0-4 13 6V20Q8 29 0 29T-13 20Z', k.front) + c(-11, -10, 11, k.eyes) + c(11, -10, 11, k.eyes) + c(-10, -10, 5, k.pupils) + c(10, -10, 5, k.pupils) + p('M-4-3H4L0 5Z', k.beak) + b(k.stand, -28, 31, 56, 8, 3)),
  'Somebody’s reading glasses': of('Somebody’s reading glasses', k => p('M-40 0L-33-18M40 0L33-18', 'none', k.frame, 6) + c(-21, 5, 17, k.lenses, `stroke="${k.frame}" stroke-width="6"`) + c(21, 5, 17, k.lenses, `stroke="${k.frame}" stroke-width="6"`) + p('M-5 2Q0-4 5 2M-28 1L-22-4M14 1L20-4', 'none', k.frame, 4)),
  'A curly ram’s horn': of('A curly ram’s horn', k => p('M34-30Q-6-48-26-20T-12 28Q14 34 20 12T2-12Q-14-10-10 6', 'none', k.edge, 17) + p('M34-30Q-6-48-26-20T-12 28Q14 34 20 12T2-12Q-14-10-10 6', 'none', k.horn, 10)),
  'A bowls player’s hat': of('A bowls player’s hat', k => p('M-40 14Q0 0 40 14Q44 26 0 28T-40 14Z', k.brim, '#d3c6a6', 2) + p('M-24 14Q-24-24 0-24T24 14Q0 22-24 14Z', k.crown, '#d3c6a6', 2) + p('M-24 8Q0 17 24 8V15Q0 23-24 15Z', k.band)),
  'A lost walking boot': of('A lost walking boot', k => p('M-24-34H8V-8Q12 0 26 3Q36 7 36 20H-24Z', k.boot) + p('M-27 20H37V30H28V26H16V30H6V26H-6V30H-27Z', k.sole) + b(k.cuff, -26, -38, 36, 9, 4) + p('M-4-22H8M-4-12H8M2-2L13-7', 'none', k.laces, 4)),
  'A tiny brass bell': of('A tiny brass bell', k => c(0, -33, 6, 'none', `stroke="${k.rim}" stroke-width="5"`) + p('M-28 20Q-20 12-20-6Q-20-27 0-27T20-6Q20 12 28 20Z', k.brass) + c(0, 27, 8, k.clapper) + b(k.rim, -31, 16, 62, 8, 4) + p('M-11 4Q-12-12-4-17', 'none', '#ffe9a6', 5)),
  'A stripy school scarf': of('A stripy school scarf', k => p('M-30-24Q0-6 30-24L34-10Q0 12-34-10Z', k.wool) + p('M-20-17L-26-3M0-12V3M20-17L26-3', 'none', k.stripes, 6) + g('rotate(8 8 10)', b(k.wool, 2, -2, 20, 38, 2), b(k.stripes, 2, 8, 20, 6, 0), b(k.stripes, 2, 21, 20, 6, 0), p('M5 36V42M12 36V42M19 36V42', 'none', k.wool, 4))),
  'Somebody’s raffle prize': of('Somebody’s raffle prize', k => b(k.box, -28, -8, 56, 42, 4) + b(k.lid, -33, -16, 66, 14, 4) + b(k.ribbon, -6, -16, 12, 50, 0) + p('M0-17Q-26-20-20-34Q-8-40 0-17Q8-40 20-34Q26-20 0-17Z', 'none', k.ribbon, 6)),
  'A Roman coin': of('A Roman coin', k => c(0, 0, 35, '#8a6a34') + c(0, 0, 31, k.metal) + c(0, 0, 25, '#b3873a') + p('M-2-19Q14-17 12-2L18 6L11 8Q12 16 4 16L6 22H-13Q-8 12-14 2Q-18-16-2-19Z', k.head) + p('M-16-8Q-4-22 13-11', 'none', k.wreath, 5)),
  'A lost compass': of('A lost compass', k => c(0, -37, 6, 'none', `stroke="${k.brass}" stroke-width="5"`) + c(0, 3, 33, k.brass) + c(0, 3, 27, k.face) + g('rotate(35 0 3)', p('M0-20L7 3H-7Z', k.north), p('M0 26L7 3H-7Z', k.south)) + c(0, 3, 4, Y)),
  'A muddy frisbee': of('A muddy frisbee', k => g('rotate(-14)', p('M-40 0Q-36-20 0-20T40 0Q36 18 0 18T-40 0Z', k.disc), p('M-26-3Q-22-13 0-13T26-3Q22 6 0 6T-26-3Z', k.middle), c(22, 8, 7, k.mud), c(-28, 4, 5, k.mud), c(8, -9, 4, k.mud))),
  'A knitted hedgehog': of('A knitted hedgehog', k => p('M-34 22Q-38-24 2-26Q34-24 32 22Z', k.body) + p('M-24-6L-16 2L-8-6L0 2L8-6M-24 8L-16 16L-8 8L0 16L8 8M-12-18L-6-12L0-18L6-12L12-18', 'none', k.spines, 4) + p('M12-4Q36 2 42 16Q36 24 14 22Z', k.spines) + c(42, 15, 5, k.eyes) + c(24, 7, 3.5, k.eyes) + b(k.mat, -36, 20, 70, 7, 3)),
  'A pair of tiny binoculars': of('A pair of tiny binoculars', k => b(k.tubes, -30, -24, 24, 44, 6) + b(k.tubes, 6, -24, 24, 44, 6) + b(k.hinge, -8, -14, 16, 18, 3) + c(-18, 22, 15, k.tubes) + c(18, 22, 15, k.tubes) + c(-18, 22, 10, k.lenses) + c(18, 22, 10, k.lenses) + b(k.bands, -30, -14, 24, 4, 0) + b(k.bands, 6, -14, 24, 4, 0)),
  'Somebody’s front door key': of('Somebody’s front door key', k => g('rotate(-35)', c(-22, 0, 17, k.metal), c(-22, 0, 8, PAPER), b(k.metal, -7, -5, 46, 10, 2), b(k.metal, 20, 3, 7, 13, 1), b(k.metal, 31, 3, 7, 10, 1)) + p('M-20 14Q-34 24-22 34', 'none', k.cord, 5)),
  // anything new that has no drawing yet: a lost property label
  lost: g('rotate(-20)', p('M-38 0L-22-20H38V20H-22Z', '#d9b983'), c(-22, 0, 5, PAPER), p('M-6-7H28M-6 6H18', 'none', '#8a6a45', 5)),
};
// these are drawn in the colour of your friend's sweeper
const FRIEND = {
  friend: f => b('#e9e4d6', -36, -20, 40, 34, 6) + b(f, -36, -4, 40, 7, 0) + p('M4 14V-22Q4-28 10-28H24Q30-28 32-22L38 0V14Z', '#ddd6c4') + p('M11-20H23Q25-20 26-17L30-2H11Z', '#8fc4d8') + b(f, 4, 3, 34, 7, 0) + b(INK, -38, 13, 77, 6) + [-22, 20].map(x => c(x, 21, 10, INK) + c(x, 21, 4, PAPER)).join('') + p('M34 20L46 32H28Z', Y) + b('#ff9a2a', 12, -35, 9, 7),
  mug: f => p('M18-8H28Q38-8 38 4T26 18H16', 'none', f, 8) + p('M-28-14H20V18Q20 34 4 34H-12Q-28 34-28 18Z', f) + b('#7a4a2a', -28, -16, 48, 8, 4) + p('M-16-26Q-22-33-16-40M-2-26Q-8-33-2-40M12-26Q6-33 12-40', 'none', '#a99f8c', 5),
  ask: f => p('M-30-34H30Q40-34 40-24V8Q40 18 30 18H-4L-20 34V18H-30Q-40 18-40 8V-24Q-40-34-30-34Z', f) + [-18, 0, 18].map(x => c(x, -8, 5.5, PAPER)).join(''),
  gone: f => b(f, -20, -38, 40, 76, 8) + b('#e4eef2', -14, -29, 28, 52, 2) + c(0, 30.5, 4, PAPER) + p('M-8-11L8 5M8-11L-8 5', 'none', R, 6),
};
const known = k => /^round\d$/.test(k) ? 'east' : k;   // a street with three rounds says what's next twice
export const drawn = k => Object.hasOwn(ALL, known(k)) || Object.hasOwn(FRIEND, k);
// the picture on its round badge. `slot` is the place of the friend it's about, for the colour of their sweeper
export function badge(k, slot) {
  const e = document.createElement('i'), f = machines.TEAM?.[slot] || '#2f7fc4'; e.className = 'pic'; e.dataset.pic = k; e.setAttribute('aria-hidden', 'true');
  e.innerHTML = `<svg viewBox="-50 -50 100 100">${Object.hasOwn(FRIEND, k) ? FRIEND[k](f) : ALL[drawn(k) ? known(k) : 'lost']}</svg>`; return e;
}
