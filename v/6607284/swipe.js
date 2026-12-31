// Cards that slide up can be swiped back down: swipe(sheet, shut, grip). The card is the sheet's first child.
// A finger can start anywhere on it, unless the part under the finger is scrolled and has further up to go. A mouse can pull it by `grip`, if there is one.
// `shut` can hide the sheet there and then, or slide the card the rest of the way first. If it returns false, because this isn't the moment to close, the card springs back up.
const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches, leaving = new WeakSet();
// slides the card down off the screen, then hides the sheet. `then` runs once it's gone
export function away(sheet, then) {
  if (sheet.hidden || leaving.has(sheet)) return; const card = sheet.firstElementChild; leaving.add(sheet); sheet.classList.add('going'); card.style.transition = ''; card.style.transform = 'translateY(105%)';
  setTimeout(() => { leaving.delete(sheet); sheet.classList.remove('going'); sheet.hidden = true; card.style.transform = ''; then && then(); }, still ? 0 : 260);
}
export function swipe(sheet, shut, grip) {
  const card = sheet.firstElementChild; let start = null, from = null, dy = 0, trail = [];
  const scrolled = e => { for (; e && e !== sheet; e = e.parentElement) if (e.scrollTop > 0) return true; return false; };
  const hold = y => { from = y; dy = 0; trail = []; card.style.transition = 'none'; };
  const drag = (y, t) => { dy = Math.max(0, y - from); trail.push([t, dy]); while (trail.length > 2 && t - trail[0][0] > 120) trail.shift(); card.style.transform = `translateY(${dy}px)`; };
  const back = () => { card.style.transition = 'transform .2s'; card.style.transform = ''; setTimeout(() => { if (from === null) card.style.transition = ''; }, 220); };
  // a long pull closes it, and so does a quick flick, judged on the last tenth of a second before letting go
  const drop = (t, off) => {
    if (from === null) return; from = null; const [t0, d0] = trail[0] || [t, 0], quick = (dy - d0) / Math.max(30, t - t0);
    if (off || dy <= 80 && !(dy > 30 && quick > .3)) return back(); card.style.transition = ''; if (shut() === false) back(); else if (sheet.hidden) card.style.transform = '';
  };
  card.addEventListener('touchstart', e => { if (e.touches.length > 1 || leaving.has(sheet)) { start = null; drop(e.timeStamp, true); return; } const p = e.touches[0]; start = e.target.closest('input') ? null : [p.clientX, p.clientY]; }, { passive: true });
  card.addEventListener('touchmove', e => {
    if (!start) return; const { clientX: x, clientY: y } = e.touches[0];
    if (from === null) { const mx = x - start[0], my = y - start[1]; if (!mx && !my) return; if (my <= 0 || Math.abs(mx) > my || scrolled(e.target)) { if (Math.hypot(mx, my) > 6) start = null; return; } hold(start[1]); }
    if (e.cancelable) e.preventDefault(); drag(y, e.timeStamp);   // stops the page scrolling, and stops the swipe counting as a tap on whatever it began on
  }, { passive: false });
  card.addEventListener('touchend', e => { start = null; drop(e.timeStamp); }); card.addEventListener('touchcancel', e => { start = null; drop(e.timeStamp, true); });
  if (!grip) return;
  grip.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' || e.target.closest('button') || leaving.has(sheet)) return; hold(e.clientY); grip.setPointerCapture(e.pointerId); });
  grip.addEventListener('pointermove', e => { if (from !== null && e.pointerType !== 'touch') drag(e.clientY, e.timeStamp); });
  for (const n of ['pointerup', 'pointercancel']) grip.addEventListener(n, e => { if (e.pointerType !== 'touch') drop(e.timeStamp, n === 'pointercancel'); });
}
