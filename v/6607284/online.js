// joins a street over the small service in service/, for the public demo. It answers like the `room` capability of a Claude artifact, so together.js needn't know which one it has
const WHY = { 4001: 'full', 4002: 'alone', 4003: 'today', 4004: 'pace', 4005: 'moved' };
export const online = (base, device) => ({ join: name => new Promise((done, fail) => {
  const ws = new WebSocket(`${base.replace(/^http/, 'ws')}/${name.replace('sweep-', '')}?d=${device}`), peers = new Map(), fns = new Set(); let id = '', mine = null, over = false, stuck = 0;
  const all = () => [{ peer: id, sameTab: true, isMe: true, presence: mine || {} }, ...peers.values()], tell = c => fns.forEach(f => f.on({ peers: all(), joined: [], updated: [], left: [], ...c })), fresh = i => ({ peer: i, sameTab: false, isMe: false, presence: null });
  const end = code => { if (over) return; over = true; clearTimeout(wait); try { ws.close(); } catch {} const e = Object.assign(new Error(code), { code }); if (!id) fail(e); else for (const f of [...fns]) f.err?.(e); }, wait = setTimeout(end, 10000, 'lost');
  const post = () => { if (mine && ws.readyState === 1) ws.send(JSON.stringify(mine)); };
  const room = { name, thrifty: true, peers: all, onPeers: (on, err) => { const f = { on, err }; fns.add(f); return () => fns.delete(f); },
    // when the signal goes, messages pile up unsent. Skip them, since the next one says it all again, and give up on the line if it stays that way
    presence: async m => { mine = Object.fromEntries(Object.entries(m).filter(e => e[1] !== null)); if (over) return; if (ws.bufferedAmount < 16000) { stuck = 0; post(); } else { stuck ||= Date.now(); if (Date.now() - stuck > 6000) end('lost'); } },
    leave: async () => { over = true; fns.clear(); ws.close(); } };
  ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; }
    if (m.you && !id) { id = m.you; clearTimeout(wait); for (const i of m.peers) peers.set(i, fresh(i)); done(room); }
    else if (m.hi) { const p = fresh(m.hi); peers.set(m.hi, p); post(); tell({ joined: [p] }); }
    else if (m.bye) { const p = peers.get(m.bye); if (p) { peers.delete(m.bye); tell({ left: [p] }); } }
    else if (m.from && m.p) { const p = peers.get(m.from) || fresh(m.from); p.presence = m.p; peers.set(m.from, p); tell({ updated: [p] }); } };
  ws.onclose = e => end(WHY[e.code] || 'lost'); ws.onerror = () => end('lost');
}) });
