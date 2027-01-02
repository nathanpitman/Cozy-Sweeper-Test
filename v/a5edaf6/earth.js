// Where a place in the game really is, for the Street View button in debug mode. The iPhone app has the same sums (Earth in ios/CozyCouncil/Core/Reach.swift), for the streets it has
import { SCALE, OX, OY } from './map.js';
import { place } from './places.js';
const bracknell = (x, y) => [51.3918 - y / 111250, x / 69400 - .7725];   // docs/quintilis-inputs.md, Coordinates
// Parwich is on the national grid, x = easting - 418750 and y = 354434 - northing, which is turned a fifth of a degree from north there. This is a flat fit to the exact sums, right to 3 cm over the whole village
const parwich = (x, y) => [53.0867965 - 3.49942e-8 * x - 8.988926e-6 * y, -1.7215080 + 1.4930167e-5 * x - 5.81236e-8 * y];
// latitude and longitude, or nothing at the depot, which is made up. A new street in another town needs its own sum here
export const onEarth = (x, z) => { const sum = place.depot ? null : place.id === 'parwich' ? parwich : place.town === 'Bracknell' ? bracknell : null; return sum && sum(x / SCALE + OX, z / SCALE + OY); };
// Google Street View at the picture taken nearest to there, looking the way the sweeper faces (north is -z)
export const streetView = (x, z, a) => { const p = onEarth(x, z); return p && `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${p[0].toFixed(6)}%2C${p[1].toFixed(6)}&heading=${(Math.round(Math.atan2(Math.sin(a), -Math.cos(a)) * 180 / Math.PI) + 360) % 360}`; };
