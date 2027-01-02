// What makes this street messy: where people walk, where it is out of the wind, and where the rain gathers. Worked out from open data by tools/make-mess.mjs
import * as quintilis from './mess.js';
import * as holbeck from './holbeck/mess.js';
import * as tawnyowl from './tawnyowl/mess.js';
import * as northcott from './northcott/mess.js';
import * as parwich from './parwich/mess.js';
import { mess as depot } from './depot/data.js';
import { place, X0, Z0, SX, SZ } from './map.js';
const { every, walks, square: C, shelter, flows, dips: dips_ } = { quintilis, holbeck, tawnyowl, parwich, northcott, depot }[place.id], nx = SX / C, nz = SZ / C;
const dips = place.dips || dips_; export { flows, dips };   // the depot's are made up, so they are with the rest of it in places.js
const along = (s, t) => { const k = Math.min(s.length - 1, t / every), i = Math.floor(k), j = Math.min(s.length - 1, i + 1); return (+s[i] + (s[j] - s[i]) * (k - i)) / 9; };
// how busy a way is with people on foot (0 to 1) at distance t along it, and how many of them are off to a shop or pub. w counts the roads, then the paths
export const busy = (w, t) => along(walks[w][0], t), snacks = (w, t) => along(walks[w][1], t);
// how well tucked away from the wind a place is, 0 to 1
export function sheltered(x, z) {
  const a = Math.max(0, Math.min(nx - 1.001, (x - X0) / C - .5)), b = Math.max(0, Math.min(nz - 1.001, (z - Z0) / C - .5)), i = a | 0, j = b | 0, u = a - i, v = b - j, k = j * nx + i;
  return ((+shelter[k] * (1 - u) + +shelter[k + 1] * u) * (1 - v) + (+shelter[k + nx] * (1 - u) + +shelter[k + nx + 1] * u) * v) / 9;
}
