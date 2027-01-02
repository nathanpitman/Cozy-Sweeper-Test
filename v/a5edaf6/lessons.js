// Learning the ropes at the council depot: five short lessons, done rather than read. Each one says what to do until it is done, and the guide arrow leads the way.
// The practice is part of the shift: the last lesson puts the sweeper on its trailer, and the van drives off to the street the player picked (see `depot` in places.js)
import { place, places, winter, picked, KIT, TAUGHT, YARD, SETOFF } from './places.js';

const local = f => { try { return f(localStorage); } catch { return undefined; } }, tab = f => { try { return f(sessionStorage); } catch { return undefined; } };
// a first visit: nothing saved on any street, no kit, and the depot neither done nor skipped. Only where the page can keep a note, or it would come round again every time
export const newcomer = () => tab(s => { s.setItem(YARD + '-try', '1'); s.removeItem(YARD + '-try'); return true; }) === true && local(s => !s.getItem(TAUGHT) && !(JSON.parse(s.getItem(KIT))?.leaves > 0) && ![...Object.values(places), winter].some(p => s.getItem(p.key))) === true;
export const toDepot = () => { if (tab(s => { s.setItem(YARD, '1'); return true; })) location.reload(); };
// once the practice is done, the depot is just somewhere to drive about, with no lessons (Nathan's rule). Someone who skipped it still gets them
export const visiting = () => !!place.depot && taught();
// off to the street, done or skipped. It's only ever asked for again from the street picker
export const leaveDepot = done => { local(s => s.setItem(TAUGHT, done || taught() ? 'done' : 'skipped')); tab(s => { s.removeItem(YARD); s.setItem(SETOFF, '1'); }); location.reload(); };
export const taught = () => local(s => s.getItem(TAUGHT)) === 'done';
// true once, on the page that opens straight after the depot
export const settingOff = () => !place.depot && tab(s => { const v = s.getItem(SETOFF); s.removeItem(SETOFF); return !!v; }) === true;
// the street the van is off to
export const street = () => (places[picked()] || places.quintilis).name;

// near(x, z): how far off the sweeper is. S, P: the game's state and the sweeper. load: how many leaves are enough to go and tip. say(text, picture), done(): show a tip, and tick it off. secs: how long a tip stays, if not until it's done
// visit: back again with the practice done, so nothing is taught and no arrow leads anywhere. Nothing in the yard points out the car wash, in the lessons either: it is there to be found (Nathan)
export function lessons({ S, P, load, mate, ramp, say, praise, board, keys, visit }) {
  const far = ([x, z]) => Math.hypot(P.x - x, P.z - z), pile = [-29, -11], post = [mate.x + 1.6, mate.z - 1];
  const list = visit ? [
    { id: 'load', n: 'Having a drive round', at: () => null, done: () => far(ramp()) < 3, secs: 6, text: () => `Have a drive round. Go behind the trailer when you’re ready, and we’re off to ${street()}.`, pic: () => 'ramp' },
  ] : [
    { id: 'steer', n: 'Steering', at: () => place.past, done: () => P.x < place.past[0] + 2.5, text: () => keys() ? 'Use the arrow keys or WASD: up drives, left and right turn. Follow the arrow past the cones.' : 'Steer with the thumb pad. Follow the arrow past the cones.', pic: () => keys() ? 'keys' : 'steer', well: 'That’s it, nicely round the cones.' },
    { id: 'sweep', n: 'Sweeping', at: () => far(pile) > 7 ? pile : null, done: () => S.hop >= load || S.loads > 0, text: () => 'Drive through the leaves by the fence. The brushes come down by themselves.', pic: () => 'pile', well: 'Lovely. They all go in the hopper behind you.' },
    { id: 'beep', n: 'Beeping', at: () => far(post) > 3 ? post : null, done: () => S.waves > 0, text: () => keys() ? 'Pull up by the workmate with the tea, and press Space to beep hello.' : 'Pull up by the workmate with the tea, and tap the horn to beep hello.', pic: () => 'horn', well: 'Always worth a beep.' },
    { id: 'tip', n: 'Tipping', at: () => 'van', done: () => S.loads > 0, text: () => 'Now follow the arrow to the ring beside the van. The hopper tips itself.', pic: () => 'tip', well: 'All tipped. On a street, a full hopper points you back here.' },
    { id: 'load', n: 'Loading up', at: ramp, done: () => far(ramp()) < 3, text: () => `Last one. Drive round behind the trailer, and we’re off to ${street()}.`, pic: () => 'ramp' },
  ];
  let i = 0, wait = .6, told = '';
  return {
    list, get i() { return i; }, get now() { return list[i]; }, get tips() { return !visit && i === 3 && !S.loads; },   // the hopper tips at the ring for this lesson, and once only
    // where the arrow points, or 'van' for the ring beside it
    get to() { return i < list.length && wait <= 0 ? list[i].at() : null; },
    // something else was said over the tip: give it a moment, then say it again
    again() { if (!visit) told = ''; wait = 2.6; },
    tick(dt) {
      if (i >= list.length) return; const l = list[i];
      if (wait > 0) { if ((wait -= dt) > 0) return; }
      if (l.done()) { i++; told = ''; if (i === list.length) return board(); if (l.well && !list[i].done()) { wait = 2.4; praise(l.well, l.pic()); } return; }
      const t = l.text(); if (t !== told) { told = t; say(t, l.pic(), l.secs); }   // said again if the player swaps the pad for the keys
    },
  };
}
