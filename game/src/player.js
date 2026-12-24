// player.js — the courier: weighted walking, sprint stamina, gliding, swimming guard.
import { clamp, walkable, landAt } from './world.js';

export function makePlayer() {
  return {
    x: 1010, y: 2520, vx: 0, vy: 0, face: -0.6, speed: 0,
    mode: 'foot', // foot | sail | glide
    stamina: 100, wind: 100, coins: 40, shards: 0, step: 0,
    discovered: new Set(['ember']), toast: '', toastT: 0, banner: '', bannerT: 0,
  };
}
export function toast(p, msg) { p.toast = msg; p.toastT = 4.2; }
export function banner(p, msg) { p.banner = msg; p.bannerT = 3.4; }

export function updateFoot(p, keys, dt, weather) {
  let ax = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  let ay = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
  const mag = Math.hypot(ax, ay) || 1;
  ax /= mag; ay /= mag;
  const sprint = keys.sprint && p.stamina > 1 && (ax || ay);
  const top = sprint ? 335 : 205;
  p.stamina = clamp(p.stamina + (sprint ? -26 : 15) * dt, 0, 100);
  // Weight: accelerate and brake instead of snapping to full speed.
  p.vx += (ax * top - p.vx) * Math.min(1, dt * 7);
  p.vy += (ay * top - p.vy) * Math.min(1, dt * 7);
  if (weather === 'storm') { p.vx += 26 * dt; }
  const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
  if (walkable(nx, p.y)) p.x = nx; else p.vx *= 0.2;
  if (walkable(p.x, ny)) p.y = ny; else p.vy *= 0.2;
  p.speed = Math.hypot(p.vx, p.vy);
  if (p.speed > 24) { p.face = Math.atan2(p.vy, p.vx); p.step += dt * p.speed * 0.055; }
  discover(p);
}
export function updateGlide(p, keys, dt, weather) {
  // Gliding trades height for distance; thermals over beacons refill the wind meter.
  const turn = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  p.face += turn * dt * 1.9;
  const dive = keys.down ? 1.35 : keys.up ? 0.72 : 1;
  const speed = 430 * dive;
  p.vx = Math.cos(p.face) * speed; p.vy = Math.sin(p.face) * speed;
  p.x += p.vx * dt; p.y += p.vy * dt;
  p.speed = speed;
  p.wind = clamp(p.wind - dt * (keys.up ? 4.5 : 8.5) + (weather === 'storm' ? dt * 5 : 0), 0, 100);
  discover(p);
  return p.wind <= 0;
}
export function discover(p) {
  const isle = landAt(p.x, p.y);
  if (isle && !p.discovered.has(isle.id)) {
    p.discovered.add(isle.id);
    banner(p, `${isle.name} — ${isle.sub}  (${p.discovered.size}/6 isles)`);
    p.coins += 15;
  }
}
