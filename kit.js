// what the player has earned for their sweeper, kept across every street. It comes from one lifetime total, the leaves weighed in at the van, which only goes up
import { places, KIT } from './places.js';
export const PER_KG = 100;
// in the order they are earned, and how much more each gives: a compactor, so half as many leaves again fit in the hopper, after about a street and a half, then a road gear, over a third faster with the brushes up, after three or four, then brushes that slide out up to 1.4 m further each side, with a roller between them, after seven or eight
export const UPGRADES = [
  { id: 'press', at: 300 * PER_KG, more: 1.5, n: 'Compactor', a: 'a compactor', gives: 'Squashes the leaves, so half as many again fit in.', fitted: 'It squashes the leaves, so half as many again fit in.' },
  { id: 'gear', at: 700 * PER_KG, more: 1.35, n: 'Road gear', a: 'road gear', gives: 'A good third faster with the brushes up.', fitted: 'You’ll go a good third faster with the brushes up.' },
  { id: 'wide', at: 1500 * PER_KG, more: 1.4, n: 'Wide brushes', a: 'wide brushes', gives: 'Sweep from kerb to kerb, with a roller in the middle.', fitted: 'They slide out to the kerbs, with a roller in the middle.' },
];
export const upgrade = id => UPGRADES.find(u => u.id === id);
export const kilos = n => Math.round(n / PER_KG).toLocaleString('en-GB');
const read = () => { try { const o = JSON.parse(localStorage.getItem(KIT)); return o && o.leaves >= 0 ? { leaves: o.leaves, got: Array.isArray(o.got) ? o.got : [] } : null; } catch { return null; } };
// streets swept before there was a total still count: whatever is swept in each save, less what never reached the van. Nine in ten leaves lie where they count
const before = () => { let n = 0; for (const p of Object.values(places)) try { const o = JSON.parse(localStorage.getItem(p.key)); if (!o || !o.sw) continue; let k = 0; for (const c of atob(o.sw)) for (let b = c.charCodeAt(0); b; b &= b - 1) k++; n += Math.max(0, Math.round(k * .9) - (o.hop || 0)); } catch {} return n; };
let now = read(), extra = 0;
const write = () => { try { localStorage.setItem(KIT, JSON.stringify(now)); } catch {} };
if (!now) { now = { leaves: before(), got: [] }; write(); }
export const kit = {
  get leaves() { return now.leaves + extra; }, has: k => now.got.includes(k), get next() { return UPGRADES.find(u => !now.got.includes(u.id)); }, get due() { const u = kit.next; return u && kit.leaves >= u.at ? u : null; },
  add: n => { extra += n; },
  // written along with the street, so a page closed half way through a tip neither loses leaves nor counts them twice. Read again first, in case another tab has added some
  keep: () => { if (!extra) return; const o = read() || now; now = { leaves: o.leaves + extra, got: [...new Set([...o.got, ...now.got])] }; extra = 0; write(); },
  fit: k => { kit.keep(); if (!now.got.includes(k)) now.got.push(k); write(); },
};
