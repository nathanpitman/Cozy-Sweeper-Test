// leaves drifting back on to a finished street. Nothing falls for the first half day, so a street stays done while you put the kettle on. After that about a third
// of what was swept is back each day, and after a week it is all back and stops there: the same number of leaves as at first, never more. A street that's only part swept waits as it is.
// `due` is the moment from which leaves fall (0 while the street waits). How many come back depends only on how long it has been, not on how often you look.
const DAY = 864e5;
export const GRACE = DAY / 2;
// Less than an hour's worth is left to add up, so popping out and back in changes nothing
export const back = (due, now) => { const d = due ? (now - due) / DAY : 0; return d < 1 / 24 ? 0 : d > 7 ? 1 : 1 - Math.exp(-d / 2.3); };
// how a saved street stands now, for the street picker: swept is a guess until the street is opened, when the leaves really come back
export const stands = (s, now) => { if (!s || s.pct === undefined) return undefined; const b = back(s.due, now), pct = Math.round(s.pct * (1 - b)), done = !!s.fin || s.pct >= 90; return { pct, done, words: done && s.due && pct < 90 ? pct >= 60 ? 'A few leaves back' : pct >= 25 ? 'Getting leafy' : 'Leafy again' : `${pct}% swept` }; };
