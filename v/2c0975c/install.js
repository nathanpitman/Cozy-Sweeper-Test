// The "Add to your Home Screen" tip on the title screen of the public website, and the clipboard with the steps. Only pages with <meta name="home-screen"> have it (tools/open-version.sh adds it for `pages`):
// inside Claude the icon would open the wrong thing.
// It shows on phones and tablets until a street has been started, because an iPhone keeps what the Home Screen copy saves apart from Safari's, so adding it later would look like lost progress.
// It isn't offered to someone already in the Home Screen copy, someone who has closed it before, or someone arriving with a friend's code. It takes the place of the next upgrade's bar (the CSS hides #chase beside it).
import { places, codeFor } from './places.js';
import { kit } from './kit.js';
import { away, swipe } from './swipe.js';
const $ = id => document.getElementById(id), CLOSED = 'cozy-home-tip', tip = $('install'), sheet = $('installBoard'), ua = navigator.userAgent;
// an iPad says it's a Mac. Browsers inside other apps can't add to the Home Screen: on iPhones they leave out "Safari/", on Android they say "wv"
const apple = /iPhone|iPad|iPod/.test(ua) || /Macintosh/.test(ua) && navigator.maxTouchPoints > 1, able = apple ? /Safari\//.test(ua) : /Android/.test(ua) && !/; wv\)/.test(ua);
const added = () => navigator.standalone === true || ['standalone', 'fullscreen'].some(m => matchMedia(`(display-mode: ${m})`).matches);
let closed = false; const kept = k => { try { return localStorage.getItem(k); } catch { return null; } };
const started = () => kit.leaves > 0 || Object.values(places).some(p => kept(p.key));
const draw = () => { tip.hidden = !able || closed || !!kept(CLOSED) || added() || started() || !!codeFor(location.hash.slice(1).toLowerCase()); };
const close = () => { closed = true; try { localStorage.setItem(CLOSED, '1'); } catch {} draw(); };
if (document.querySelector('meta[name=home-screen]')) {
  const tap = () => dispatchEvent(new Event('tapped')), shut = () => away(sheet, () => (tip.hidden ? $('go') : $('installOpen')).focus({ preventScroll: true }));
  sheet.classList.toggle('droid', !apple);
  $('installOpen').onclick = () => { tap(); sheet.hidden = false; $('installShut').focus({ preventScroll: true }); };
  $('installNo').onclick = () => { tap(); close(); $('go').focus({ preventScroll: true }); };
  $('installOk').onclick = () => { tap(); close(); shut(); };
  $('installShut').onclick = () => { tap(); shut(); }; sheet.onclick = e => { if (e.target === sheet) shut(); }; swipe(sheet, shut, $('installGrip'));
  new MutationObserver(draw).observe($('title'), { attributeFilter: ['hidden'] }); addEventListener('hashchange', draw); addEventListener('pageshow', draw); draw();
}
