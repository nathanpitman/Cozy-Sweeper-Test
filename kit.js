// what the player has earned for their sweeper, kept across every street. It comes from one lifetime total, the leaves weighed in at the van, which only goes up
import { places, KIT } from './places.js';
export const PER_KG = 100, PRESS = { at: 300 * PER_KG, more: 1.5 };   // a compactor for the hopper: about a street and a half to earn, and half as many leaves again fit in
export const kilos = n => Math.round(n / PER_KG).toLocaleString('en-GB');
const read = () => { try { const o = JSON.parse(localStorage.getItem(KIT)); return o && o.leaves >= 0 ? { leaves: o.leaves, got: Array.isArray(o.got) ? o.got : [] } : null; } catch { return null; } };
// streets swept before there was a total still count: whatever is swept in each save, less what never reached the van. Nine in ten leaves lie where they count
const before = () => { let n = 0; for (const p of Object.values(places)) try { const o = JSON.parse(localStorage.getItem(p.key)); if (!o || !o.sw) continue; let k = 0; for (const c of atob(o.sw)) for (let b = c.charCodeAt(0); b; b &= b - 1) k++; n += Math.max(0, Math.round(k * .9) - (o.hop || 0)); } catch {} return n; };
let now = read(), extra = 0;
const write = () => { try { localStorage.setItem(KIT, JSON.stringify(now)); } catch {} };
if (!now) { now = { leaves: before(), got: [] }; write(); }
export const kit = {
  get leaves() { return now.leaves + extra; }, has: k => now.got.includes(k), get due() { return !now.got.includes('press') && kit.leaves >= PRESS.at; },
  add: n => { extra += n; },
  // written along with the street, so a page closed half way through a tip neither loses leaves nor counts them twice. Read again first, in case another tab has added some
  keep: () => { if (!extra) return; const o = read() || now; now = { leaves: o.leaves + extra, got: [...new Set([...o.got, ...now.got])] }; extra = 0; write(); },
  fit: k => { kit.keep(); if (!now.got.includes(k)) now.got.push(k); write(); },
};
