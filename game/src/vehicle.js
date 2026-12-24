// vehicle.js — the courier's sailboat: wind, tacking, wake and harbour mooring.
import { clamp, landAt, dist } from './world.js';

export function makeBoat() {
  return { x: 1420, y: 2820, vx: 0, vy: 0, heading: -0.9, sail: 0.75, wake: [] };
}
export function updateBoat(boat, p, keys, dt, windAngle, weather) {
  const steer = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  boat.heading += steer * dt * 1.55;
  if (keys.up) boat.sail = clamp(boat.sail + dt * 0.7, 0, 1);
  if (keys.down) boat.sail = clamp(boat.sail - dt * 0.9, 0, 1);
  // Point of sail: fastest across the wind, slow head-to-wind — route choice matters.
  const rel = Math.abs(Math.sin(boat.heading - windAngle));
  const drive = boat.sail * (120 + 330 * rel) * (weather === 'storm' ? 1.35 : 1);
  const tx = Math.cos(boat.heading) * drive, ty = Math.sin(boat.heading) * drive;
  boat.vx += (tx - boat.vx) * Math.min(1, dt * 1.4);
  boat.vy += (ty - boat.vy) * Math.min(1, dt * 1.4);
  const nx = boat.x + boat.vx * dt, ny = boat.y + boat.vy * dt;
  if (!landAt(nx, boat.y)) boat.x = nx; else boat.vx *= -0.25;
  if (!landAt(boat.x, ny)) boat.y = ny; else boat.vy *= -0.25;
  boat.x = clamp(boat.x, 60, 4540); boat.y = clamp(boat.y, 60, 3140);
  p.x = boat.x; p.y = boat.y; p.face = boat.heading; p.speed = Math.hypot(boat.vx, boat.vy);
  if (p.speed > 60 && Math.random() < 0.75)
    boat.wake.push({ x: boat.x - Math.cos(boat.heading) * 34, y: boat.y - Math.sin(boat.heading) * 34, life: 1.6, r: 8 });
  boat.wake = boat.wake.filter(w => (w.life -= dt) > 0);
  for (const w of boat.wake) w.r += dt * 26;
}
export function nearBoat(p, boat) { return dist(p.x, p.y, boat.x, boat.y) < 120; }
export function windLabel(windAngle) {
  const names = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
  return names[Math.round(((windAngle % (Math.PI * 2)) + Math.PI * 2) / (Math.PI / 4)) % 8];
}
