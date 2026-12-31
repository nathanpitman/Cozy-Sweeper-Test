// Asks whether a newer version has been published, and offers it on the title screen. Fetching the page past the browser's own store also replaces the copy kept there, so a plain reload then gets the new one.
// A copy that isn't stamped (tools/stamp.sh) never asks.
const line = document.getElementById('version'), button = document.getElementById('fresh'), mine = Number(line.dataset.at), page = () => location.href.split('#')[0];
let last = -Infinity, busy = false;
const look = async () => {
  if (!mine || busy || document.hidden || !button.hidden || performance.now() - last < 60000) return; busy = true; last = performance.now();
  try { const r = await fetch(page(), { cache: 'reload' }), at = r.ok && /<p id="version" data-at="(\d+)"/.exec(await r.text()); if (at && Number(at[1]) > mine) button.hidden = false; } catch {} busy = false; };
button.addEventListener('click', async () => { button.disabled = true; button.textContent = 'Updating…'; try { await fetch(page(), { cache: 'reload' }); } catch {} location.reload(); });
document.addEventListener('visibilitychange', look); addEventListener('pageshow', look); addEventListener('online', look); setInterval(look, 300000); look();
