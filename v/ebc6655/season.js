// Whether it is winter on the street being played: only on the snowy level in the street picker (`winter` in places.js). Everywhere else nothing of it is fetched or changed. What it does is in snow.js
import { place } from './places.js';
export const snowy = place.season === 'snow';
