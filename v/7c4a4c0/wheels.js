// Turns wheels by how far the machine they are on has really gone, so they roll forwards, backwards, slowly or not at all just as it does, whoever is moving it.
// Each axle is a pair of wheels about its own middle. A jump, such as a car starting again at the far end of its road, doesn't turn them
const JUMP = 2;
export const wheels = () => {
  const list = [], steps = new Map();
  return {
    // g: the machine, facing +z. axles: [{ o, r }], r being how big the wheels are. deck: the trailer it may be riding on, and riding() whether it is just now: being carried along doesn't turn them either
    add(g, axles, deck, riding) { list.push({ g, axles, deck, riding, x: g.position.x, z: g.position.z }); },
    tick() {
      for (const w of list) { const { x, z } = w.g.position, dx = x - w.x, dz = z - w.z; w.x = x; w.z = z; steps.set(w.g, Math.hypot(dx, dz) < JUMP ? [dx, dz] : [0, 0]); }
      for (const w of list) { const [dx, dz] = steps.get(w.g), [cx, cz] = w.deck && w.riding() ? steps.get(w.deck) : [0, 0], a = w.g.rotation.y, d = (dx - cx) * Math.sin(a) + (dz - cz) * Math.cos(a); if (d) for (const { o, r } of w.axles) o.rotation.x = (o.rotation.x + d / r) % (Math.PI * 2); }
    },
  };
};
