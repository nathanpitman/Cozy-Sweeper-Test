// sweeping with a friend: two phones, one street. Each phone drives its own sweeper and tells the other what it has done.
// Everything travels as presence, the only thing everyone invited may send (see the `room` capability of Claude artifacts). Messages can be lost, so each one says how things stand, never what changed:
//   swept leaves only ever grow, so the phones simply combine them. The newest go in every message, and the whole list goes round a page at a time, which heals anything missed
//   loads, waves and leaves in the van are counted per player and added up. Lost property, litter and cats are combined like the leaves
//   the first player's phone decides what the neighbours and the passing car do
import { place, codeFor, remember } from './places.js';
import { online } from './online.js';
import { away, swipe } from './swipe.js';
const AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', AT = Object.fromEntries([...AB].map((c, i) => [c, i]));
const WORDS = place.words.split(' ');
const FLAG_ = n => n > 32768 ? 131072 : 32768;   // marks a leaf as blown about, above any leaf's own number
const PAGE = 1584, SEND = .1, GONE = 5, num = (v, a, b) => typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, v)) : a, int = (v, a, b) => Math.round(num(v, a, b)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), KEY = place.id + '-demo-together', JOIN = 'cozy-join';
const packBits = (l, from, to) => { let s = ''; for (let i = from; i < to; i += 6) { let b = 0; for (let k = 0; k < 6 && i + k < to; k++) if (l[i + k]) b |= 1 << k; s += AB[b]; } return s; };
export const tidyCode = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20);

export function together(g) {
  const { S, P, N, first, swept, spread } = g, FLAG = FLAG_(N), $ = id => document.getElementById(id), blank = () => ({ A: [0, 0, 0], B: [0, 0, 0] });
  const Q = { x: 0, z: 0, y: 0, a: 0, v: 0, brush: 0, hop: 0, steer: 0, tip: 0, w: 0, vx: 0, vz: 0, here: false, size: 0, kit: 0 };   // the friend's sweeper
  const team = { on: false, slot: 'A', code: '', ep: 1, Q, mode: '', show: false };   // show: the friend is being unloaded by this phone, not drawn from what is heard
  const mine = new Map();   // leaves this phone swept in the last few seconds. Side by side, both sweepers can get the same leaf before either hears of it, so the second player's lets it go
  let room = null, count = blank(), last = [0, 0, 0], recent = [], page = 0, sendT = 0, beeps = 0, go = 0, no = 0, met = false, pages = new Set(), track = [], play = null, peer = null, heard = -99, F = null, off = [], begun = false, known = false;
  const nS = Math.ceil(N / PAGE), nAll = nS + Math.ceil((N - first) / PAGE), me = () => count[team.slot], other = () => team.slot === 'A' ? 'B' : 'A';
  let device = ''; try { device = localStorage.getItem(KEY + '-id') || ''; if (!device) localStorage.setItem(KEY + '-id', device = Math.random().toString(36).slice(2, 10)); } catch { device = Math.random().toString(36).slice(2, 10); }
  team.stored = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && s.team && s.team.code ? s : null; } catch { return null; } };
  team.keep = s => { try { localStorage.setItem(KEY, JSON.stringify({ ...s, team: { code: team.code, slot: team.slot, ep: team.ep, count } })); } catch {} };
  team.leads = () => !team.on || team.slot === 'A' || !Q.here;
  team.swept = i => { if (team.on) { recent.push([g.now(), i]); mine.set(i, g.now()); } };
  team.blown = i => { if (team.on) recent.push([g.now(), i | FLAG]); };
  team.beep = () => { beeps++; };
  // your turn to tip, unless the friend is at it already
  team.waitTurn = () => team.on && Q.here && Q.tip > 0;

  // ------------------------------------------------ joining
  // the public demo names a service of its own to join through (see service/). Everywhere else it's the artifact
  const meta = n => document.querySelector(`meta[name="${n}"]`)?.content || '', base = meta('sweep-service'), web = base ? online(base, device) : null;
  let lobby = null; const connect = () => web ? Promise.resolve(web) : lobby ||= (async () => { const r = await Promise.race([window.claude.use('room'), new Promise(f => setTimeout(f, 20000, null))]); if (!r) lobby = null; return r; })().catch(() => { lobby = null; return null; });
  const NOPE = web ? 'Couldn’t connect. Check you’re online, then try again in a minute.' : 'Couldn’t connect. You both need to be signed in to Claude, and invited to this game by its owner. Then try again.';
  const FULL = 'Two people are already on that shift.', TODAY = 'Shared streets have been so busy that they’re resting until midnight UTC. You can still sweep on your own.', STOP = ['revoked', 'not_granted', 'not_permitted', 'full', 'today', 'alone', 'pace', 'moved'];
  const note = (t, seeking = false) => { if ($('palNote').textContent !== t) $('palNote').textContent = t; $('palSeek').classList.toggle('off', !seeking); };   // the signal beside it moves while there's still somebody to wait for
  const say = t => { $('palSay').textContent = t; }, view = v => { $('palStart').hidden = v !== 'start'; $('palWait').hidden = v !== 'wait'; };
  const sleep = ms => new Promise(f => setTimeout(f, ms));
  const others = () => room ? room.peers().filter(p => !p.sameTab && p.kind !== 'agent' && p.presence && (p.presence.s === 'A' || p.presence.s === 'B') && !(p.isMe && p.presence.dv === device)) : [];
  let busy = false; const busyWith = async f => { if (busy) return; busy = true; for (const id of ['palNew', 'palJoin', 'palBack']) $(id).disabled = true; try { await f(); } finally { busy = false; for (const id of ['palNew', 'palJoin', 'palBack']) $(id).disabled = false; } };
  async function enterRoom(code) { const r = await connect(); if (!r) { say(NOPE); return null; } for (let k = 0; k < 3; k++) try { return await r.join('sweep-' + code); } catch (e) { const c = e && e.code; if (c === 'full' || c === 'today') { say(c === 'full' ? FULL : TODAY); return c === 'full' ? c : null; } if (STOP.includes(c)) break; await sleep(700); } say(NOPE); return null; }
  async function open(code, slot, stored) {
    say('Connecting…'); const r = await enterRoom(code); if (!r) return false; if (r === 'full') return slot ? false : 'taken'; room = r; await sleep(1500);   // the others take a moment to show up
    const l = others(), taken = s => l.some(p => p.presence.s === s);
    if (!slot && l.length) { await r.leave().catch(() => {}); room = null; return 'taken'; }
    slot ||= 'A'; if (taken(slot)) slot = slot === 'A' ? 'B' : 'A'; if (taken(slot)) { await r.leave().catch(() => {}); room = null; say(FULL); return false; }
    team.on = true; team.code = code; team.slot = slot; const t = stored && stored.team || {}; team.ep = int(t.ep, 1, 1e6); count = blank(); for (const s of 'AB') if (Array.isArray(t.count?.[s])) count[s] = [0, 1, 2].map(k => int(t.count[s][k], 0, 1e6));
    recent = []; mine.clear(); pages = new Set(); track = []; play = null; peer = null; F = null; heard = -99; go = no = beeps = 0; met = begun = known = false; Q.here = false; Q.size = 0; g.enter(slot, stored); last = total(); [S.bed, S.loads, S.waves] = last;
    listen(r); remember(place.id);
    say(''); invite(); $('palTag').textContent = code; $('palTag').style.fontSize = code.length > 9 ? 'min(38px,9.6vw)' : ''; note('Waiting for your friend to join…', true); view('wait'); sendT = 0; return true;
  }
  const listen = r => { off.forEach(f => f && f()); off = [r.onPeers(c => { for (const p of [...c.joined, ...c.updated]) hear(p); for (const p of c.left) if (p.peer === peer) heard = -99; }, lost)]; };
  // a dropped room is joined again a few times before giving up; what this phone sweeps meanwhile goes across once it's back
  const lost = async e => {
    if (!team.on || !room) return; const code = team.code; room = null; heard = -99;
    if (!e || !STOP.includes(e.code)) for (let k = 0; k < 6; k++) { await sleep(3000 + k * 3000); if (!team.on || team.code !== code) return; try { const l = await connect(), r = l && await l.join('sweep-' + code); if (!r) continue; if (!team.on || team.code !== code) { r.leave().catch(() => {}); return; } room = r; listen(r); sendT = 0; return; } catch (x) { if (STOP.includes(x && x.code)) { e = x; break; } } }
    if (!team.on || team.code !== code) return; const t = e && e.code === 'today' ? TODAY : e && e.code === 'alone' ? 'Nobody’s joined for a while, so your code has gone to sleep. What you sweep is still saved.' : 'The connection to your friend has gone. What you sweep is still saved on this phone.'; note(t); if (begun) g.toast(t, 7, 'gone');
  };
  $('palNew').onclick = () => busyWith(async () => { g.tap(); for (let k = 0; k < 4; k++) { const c = WORDS[Math.random() * WORDS.length | 0] + (web ? 1000 + (Math.random() * 9000 | 0) : 10 + (Math.random() * 90 | 0)); if (await open(c, '', null) !== 'taken') return; } });
  // a code for another street: the page loads again there, with the code kept for when it opens. `now` joins straight away
  const elsewhere = (p, c, now) => { try { sessionStorage.setItem(JOIN, c + (now ? '!' : '')); } catch { say(`That code is for ${p.name}. Pick ${p.name} on the title screen, then type it again.`); return; } say(`That one’s on ${p.name}. On the way…`); g.move(p.id); };
  const joinCode = () => busyWith(async () => { g.tap(); const c = tidyCode($('palCode').value); if (web ? !/^[a-z]{4,9}\d{4}$/.test(c) : c.length < 3) { say('Type the code your friend has on their screen.'); return; } const p = codeFor(c); if (p && p !== place) { elsewhere(p, c, true); return; } const s = team.stored(), mine = s && s.team.code === c ? s : null; await open(c, mine ? mine.team.slot : 'B', mine); if (team.on) note('Looking for your friend…', true); });
  $('palForm').onsubmit = e => { e.preventDefault(); $('palCode').blur(); joinCode(); };
  $('palBack').onclick = () => busyWith(async () => { g.tap(); const s = team.stored(); if (s) await open(s.team.code, s.team.slot, s); });
  $('palAlone').onclick = () => { g.tap(); start(); }; $('palStop').onclick = () => team.leave(); $('palLeave').onclick = $('endLeave').onclick = () => team.leave();
  $('palNew').textContent = `Start a shift on ${place.name}`; $('pal').hidden = !meta('game-link') || !(web || window.claude && window.claude.use); if (web) { $('palHint').hidden = true; $('palCode').placeholder = 'maple2749'; } $('pal').onclick = () => { g.tap(); openSheet(); };
  const shut = () => { if (busy) return false; g.tap(); away($('pals'), () => { if (team.on) team.leave(); }); }; $('palShut').onclick = shut; swipe($('pals'), shut, $('pals').querySelector('.grip'));
  team.leave = () => { if (!team.on) return; g.save(); team.on = false; Q.here = false; off.forEach(f => f && f()); off = []; const r = room; room = null; if (r) r.leave().catch(() => {}); for (const id of ['pals', 'palGo']) $(id).hidden = true; g.leave(); };
  // ------------------------------------------------ inviting: a text with a link that fills the code in. The page can't send anything itself, so it opens the phone's own messages, or copies the words
  const link = () => meta('game-link') + '#' + team.code, words = () => `Fancy sweeping some leaves on ${place.name} with me? Open ${link()} and tap Join. If it asks for a code, it’s ${team.code}.${web ? '' : ' You’ll need to be signed in to Claude.'}`;
  const invite = () => { const t = words(), sms = (/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) ? 'sms:&body=' : 'sms:?body=') + encodeURIComponent(t); document.querySelectorAll('.invite').forEach(e => { e.querySelector('.msg').textContent = t; e.querySelector('.text').href = sms; e.querySelector('.copy').textContent = 'Copy the message'; }); };
  // phones may close the page while you're off in Messages, so the code is remembered first
  const hold = () => { if (!begun) team.keep(g.pack()); };
  document.querySelectorAll('.invite').forEach(e => { e.querySelector('.text').addEventListener('click', hold); const b = e.querySelector('.copy'); b.onclick = async () => { g.tap(); hold(); try { await navigator.clipboard.writeText(words()); b.textContent = 'Copied. Paste it into a message'; } catch { const r = document.createRange(), s = getSelection(); r.selectNodeContents(e.querySelector('.msg')); s.removeAllRanges(); s.addRange(r); b.textContent = 'Press and hold the words above to copy them'; } }; });
  const openSheet = () => { connect(); const s = team.stored(); $('palBack').hidden = !s; if (s) $('palBack').textContent = 'Carry on with ' + s.team.code; say(''); view('start'); $('pals').hidden = false; $('pals').querySelector('.paper').scrollTop = 0; };
  // arriving by an invite link: the code is filled in, and Join is one tap away
  const invited = () => { let kept = ''; try { kept = sessionStorage.getItem(JOIN) || ''; sessionStorage.removeItem(JOIN); } catch {} const c = tidyCode(kept || location.hash), p = codeFor(c), w = !!p; $('palStart').classList.toggle('asked', w); if (!w || team.on || S.mode !== 'title' || $('pal').hidden) return; openSheet(); $('palCode').value = c; if (p !== place) { if (!kept) elsewhere(p, c); return; } if (kept.endsWith('!')) joinCode(); };
  addEventListener('hashchange', invited); setTimeout(invited);
  const start = () => { if (begun) return; begun = true; $('pals').hidden = true; g.begin(g.fresh() && (!F || F.fr)); };

  // ------------------------------------------------ what this phone says
  const total = () => [0, 1, 2].map(k => count.A[k] + count.B[k]), settle = () => { const t = [S.bed, S.loads, S.waves]; for (let k = 0; k < 3; k++) me()[k] = Math.max(0, me()[k] + t[k] - last[k]); last = total(); [S.bed, S.loads, S.waves] = last; };
  const mask = l => [...new Set(l)].reduce((m, i) => m + 2 ** i, 0), r2 = v => Math.round(v * 100) / 100;
  function send() {
    const t = g.now(); recent = recent.filter(e => t - e[0] < .75); for (const [i, at] of mine) { if (t - at < 5) break; mine.delete(i); } let q = ''; for (const [, v] of recent.slice(-320)) q += AB[v >> 12] + AB[v >> 6 & 63] + AB[v & 63];
    const k = page++, turn = k % 4 === 3, n = (k - (k >> 2)) % nAll, a = n < nS ? n * PAGE : first + (n - nS) * PAGE;
    const m = { v: 1, n: N, s: team.slot, dv: device, e: team.ep, m: S.mode === 'title' || !g.out() ? 'wait' : S.mode, fr: g.fresh() ? 1 : 0, t: r2(t), p: [P.x, P.z, P.y, P.a, P.v, P.brush, P.steer, S.hop, g.tip()].map(r2), q, g: turn ? null : [n, n < nS ? packBits(swept, a, Math.min(N, a + PAGE)) : packBits(spread, a, Math.min(N, a + PAGE))], w: turn && team.leads() ? g.world() : null, c: count, f: mask(S.finds), l: mask(S.lit), k: mask(S.cats), b: beeps, go, no, left: S.left ? 1 : 0, st: S.st, kit: g.kit() };
    room.presence(m).catch(e => { if (e && ['revoked', 'not_granted'].includes(e.code)) lost(e); });
  }

  // ------------------------------------------------ what it hears. Nothing here is trusted: every number is checked and nothing is shown as written
  function hear(p) {
    const d = p.presence; if (!team.on || p.sameTab || p.kind === 'agent' || !d || d.v !== 1 || (d.s !== 'A' && d.s !== 'B')) return; if (p.isMe && d.dv === device) return;   // this phone's own last visit, not gone yet
    if (d.n !== N) { note('One of you has an older copy of the game. Close it on both phones and open it again.'); return; }
    if (d.s === team.slot) { if (p.peer < room?.peers().find(q => q.sameTab)?.peer) { if (others().some(q => q.presence.s === other())) { if (!begun) { team.leave(); g.toast('Two people are already on that shift.', 6, 'friend'); } } else if (!begun) team.slot = other(), g.dress(team.slot); } return; }
    if (peer && peer !== p.peer && g.now() - heard < GONE) return; if (peer !== p.peer) { peer = p.peer; track = []; play = null; pages.clear(); F = null; }
    Q.kit = int(d.kit, 0, 1);
    const e = int(d.e, 1, 1e6), was = F; heard = g.now(); F = { m: ['wait', 'arrive', 'play', 'outro', 'end'].includes(d.m) ? d.m : 'wait', fr: d.fr === 1, go: d.go === 1, no: int(d.no, 0, 1e6), b: int(d.b, 0, 1e6), st: Array.isArray(d.st) ? d.st.slice(0, 20).filter(s => typeof s === 'string') : [] };
    if (Array.isArray(d.p) && d.p.length === 9 && !(track.length && d.t === track.at(-1).t)) { const [x, z, y, a, v, b, s, h, t] = d.p; if (track.length && num(d.t, 0, 1e9) < track.at(-1).t) { track = []; play = null; } track.push({ t: num(d.t, 0, 1e9), x: num(x, -400, 400), z: num(z, -400, 400), y: num(y, 0, 2), a: num(a, -7, 7), v: num(v, 0, 9), brush: num(b, 0, 1), steer: num(s, -6, 6), hop: num(h, 0, N), tip: num(t, 0, 4) }); if (track.length > 12) track.shift(); }
    if (was && F.b > was.b && F.b - was.b < 4 && Q.here) g.friendBeep();
    if (was && F.no > was.no && go) { go = 0; g.toast('Your friend would like a bit longer.', 5, 'ask'); }
    if (e < team.ep) return; if (e > team.ep) { settle(); team.ep = e; count = blank(); last = [0, 0, 0]; recent = []; pages.clear(); go = 0; $('palGo').hidden = true; g.restart(begun); }
    const o = other(), had = count[o][0]; settle(); for (const s of 'AB') if (Array.isArray(d.c?.[s])) for (let k = 0; k < 3; k++) count[s][k] = Math.max(count[s][k], int(d.c[s][k], 0, 1e6)); last = total(); [S.bed, S.loads, S.waves] = last;
    // your friend's loads are weighed for you too, but not what they tipped before you joined
    if (known) { const n = Math.min(count[o][0], N) - Math.min(had, N); if (n > 0) g.weighed(n); } known = true;
    const inMask = (m, i) => Math.floor(num(m, 0, 2 ** 40) / 2 ** i) % 2 === 1; g.found(i => inMask(d.f, i), i => inMask(d.l, i), i => inMask(d.k, i)); if (d.left === 1 && !S.left) g.carLeaves();
    if (typeof d.q === 'string' && d.q.length <= 960) for (let i = 0; i + 2 < d.q.length; i += 3) { const v = AT[d.q[i]] << 12 | AT[d.q[i + 1]] << 6 | AT[d.q[i + 2]], id = v & FLAG - 1; if (id >= N) continue; if (v & FLAG) { if (id >= first) g.blow(id); } else if (!swept[id]) g.take(id, true); else if (mine.has(id)) { if (team.slot === 'B') g.shared(id); mine.delete(id); } }
    if (Array.isArray(d.g) && typeof d.g[1] === 'string' && d.g[1].length <= 264) { const n = int(d.g[0], 0, nAll - 1), a = n < nS ? n * PAGE : first + (n - nS) * PAGE, end = Math.min(N, a + PAGE), s = d.g[1]; if (s.length === Math.ceil((end - a) / 6)) { pages.add(n); for (let j = 0; j < s.length; j++) { const b = AT[s[j]]; if (b) for (let k = 0; k < 6; k++) { const i = a + j * 6 + k; if (b >> k & 1 && i < end) { if (n >= nS) spread[i] || g.blow(i); else swept[i] || g.take(i, false); } } } } }
    if (d.w && !team.leads()) g.setWorld(d.w);
  }

  // ------------------------------------------------ every frame
  team.tick = dt => {
    if (!team.on) return; settle(); const now = g.now(), here = !!room && now - heard < GONE;
    if (here && !Q.here) { Q.here = true; if (met && begun) g.toast('Your friend’s back.', 4, 'friend'); else if (begun) g.toast('Your friend’s here. Two sweepers, one street!', 5, 'friend'); met = true; }
    if (!here && Q.here) { Q.here = false; Q.tip = 0; if (begun && S.mode === 'play') g.toast('Your friend has popped off. Carry on, nothing’s lost.', 6, 'mug'); }
    if (!begun && here && F) { const both = g.fresh() && F.fr && ['wait', 'arrive'].includes(F.m); if (both || pages.size === nAll) start(); else note('Found them. Catching up with the street…', true); }
    // the friend's sweeper follows a moment behind what was last heard, so it moves smoothly
    if (track.length && !(team.show || S.mode === 'outro' || S.mode === 'end')) {
      const n = track.at(-1), want = n.t - .16; if (play === null || Math.abs(play - want) > 1.2) play = want; else play += dt + (want - play) * Math.min(1, dt * 1.5); while (track.length > 2 && track[1].t < play) track.shift();
      const a = track[0], b = track[1] || a, k = b.t > a.t ? Math.max(0, Math.min(1.8, (play - a.t) / (b.t - a.t))) : 1, ox = Q.x, oz = Q.z, mix = f => a[f] + (b[f] - a[f]) * k; const far = Math.hypot(b.x - a.x, b.z - a.z) > 6;
      Q.x = far ? b.x : mix('x'); Q.z = far ? b.z : mix('z'); Q.y = Math.max(0, mix('y')); Q.a = wrap(a.a + wrap(b.a - a.a) * k); for (const f of ['v', 'steer']) Q[f] = mix(f); Q.brush = Math.max(0, Math.min(1, mix('brush'))); Q.hop = b.hop; Q.tip = here ? b.tip : 0; Q.vx = (Q.x - ox) / dt; Q.vz = (Q.z - oz) / dt;
    }
    const seen = here && F && (team.show || F.m !== 'wait') && S.mode !== 'title'; Q.size += ((seen ? 1 : 0) - Q.size) * (1 - Math.exp(-5 * dt)); if (Q.size < .02) Q.size = 0; if (F) g.friendStickers(F.st);
    // heading home is agreed between the two of you
    if (S.mode === 'play' && begun) { $('palGo').hidden = !(here && F && F.go && !go); if (go && (!here || F.go)) { $('palGo').hidden = true; g.outro(); } } else $('palGo').hidden = true;
    if (room && (sendT -= dt) <= 0) { sendT = room.thrifty && !others().length ? 1 : SEND; send(); }
  };
  team.ask = () => { go = 1; $('menu').hidden = $('ready').hidden = true; if (Q.here && !F.go) g.toast('Your friend’s been asked. Carry on until they’re ready.', 6, 'ask'); };
  $('palYes').onclick = () => { g.tap(); go = 1; }; $('palNo').onclick = () => { g.tap(); no++; if (F) F.go = false; $('palGo').hidden = true; };
  team.stay = () => { go = 0; };
  // a new round for both, unless the friend has gone back out on this one
  team.again = () => { if (Q.here && F && F.m === 'play') { g.toast('Your friend’s still out sweeping, so you’re back on the street with them.', 6, 'friend'); return false; } settle(); team.ep++; count = blank(); last = [0, 0, 0]; recent = []; go = 0; return true; };
  team.zero = () => { last = total(); };
  return team;
}
