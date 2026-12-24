// render.js — camera, terrain, landmarks, characters, weather light and the HUD.
// The camera leads the courier so the horizon (next beacon, next isle) stays in frame.
import { WORLD, ISLES, BEACONS, TOWNS, HOUSES, STALLS, TREES, ROCKS, FLOWERS, LAMPS, BRIDGES, SHARDS, GLIDE_TOWERS, clamp, dist } from './world.js';
import { drawMinimap, drawRouteLine, routeLength } from './map.js';
import { windLabel } from './vehicle.js';

export function makeCamera() { return { x: 1010, y: 2520, zoom: 0.62 }; }
export function updateCamera(cam, p, dt, W, H) {
  const look = p.mode === 'foot' ? 90 : 210;
  const tx = p.x + Math.cos(p.face) * look, ty = p.y + Math.sin(p.face) * look;
  cam.x += (tx - cam.x) * Math.min(1, dt * 3.2);
  cam.y += (ty - cam.y) * Math.min(1, dt * 3.2);
  const targetZoom = p.mode === 'glide' ? 0.46 : p.mode === 'sail' ? 0.55 : 0.68;
  cam.zoom += (targetZoom - cam.zoom) * Math.min(1, dt * 2);
  cam.x = clamp(cam.x, W / cam.zoom / 2 - 500, WORLD.w - W / cam.zoom / 2 + 500);
  cam.y = clamp(cam.y, H / cam.zoom / 2 - 400, WORLD.h - H / cam.zoom / 2 + 400);
}
const rr = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };

function drawWater(ctx, state, view) {
  const g = ctx.createLinearGradient(0, view.y0, 0, view.y1);
  const night = state.darkness;
  g.addColorStop(0, night > 0.5 ? '#123a5c' : '#2f9ec4');
  g.addColorStop(1, night > 0.5 ? '#0a2742' : '#1b7fae');
  ctx.fillStyle = g; ctx.fillRect(view.x0, view.y0, view.x1 - view.x0, view.y1 - view.y0);
  ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  const t = state.time;
  for (let i = 0; i < 90; i++) {
    const wx = view.x0 + ((i * 613 + Math.sin(t * 0.7 + i) * 40) % Math.max(1, view.x1 - view.x0));
    const wy = view.y0 + ((i * 389 + t * 22) % Math.max(1, view.y1 - view.y0));
    ctx.beginPath(); ctx.moveTo(wx, wy); ctx.quadraticCurveTo(wx + 26, wy - 7, wx + 54, wy); ctx.stroke();
  }
}
function drawIsles(ctx, state, view) {
  for (const isle of ISLES) {
    if (isle.cx + isle.r * 1.7 < view.x0 || isle.cx - isle.r * 1.7 > view.x1 || isle.cy + isle.r * 1.7 < view.y0 || isle.cy - isle.r * 1.7 > view.y1) continue;
    for (const d of isle.discs) {
      ctx.fillStyle = isle.sand;
      ctx.beginPath(); ctx.ellipse(d.x, d.y + 14, d.r, d.r * 0.92, 0, 0, 7); ctx.fill();
    }
    for (const d of isle.discs) {
      ctx.fillStyle = isle.grass;
      ctx.beginPath(); ctx.ellipse(d.x, d.y, d.r * 0.9, d.r * 0.82, 0, 0, 7); ctx.fill();
      ctx.fillStyle = isle.hill;
      ctx.beginPath(); ctx.ellipse(d.x - d.r * 0.18, d.y - d.r * 0.2, d.r * 0.42, d.r * 0.34, -0.4, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.13)';
      ctx.beginPath(); ctx.ellipse(d.x - d.r * 0.3, d.y - d.r * 0.34, d.r * 0.3, d.r * 0.2, -0.4, 0, 7); ctx.fill();
    }
    // Paths from town square to each beacon on the isle: readable route choices.
    const town = TOWNS.find(t => t.isle === isle.id);
    ctx.strokeStyle = 'rgba(240,220,170,.75)'; ctx.lineWidth = 20; ctx.lineCap = 'round';
    for (const b of BEACONS.filter(b => b.isle === isle.id)) {
      ctx.beginPath(); ctx.moveTo(town.x, town.y);
      ctx.quadraticCurveTo((town.x + b.x) / 2 + 90, (town.y + b.y) / 2 - 60, b.x, b.y); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(23,53,31,.85)'; ctx.textAlign = 'center';
    ctx.font = '700 44px Georgia, serif';
    if (dist(state.player.x, state.player.y, isle.cx, isle.cy) < 1500)
      ctx.fillText(isle.name.toUpperCase(), isle.cx, isle.cy - isle.r * 0.52);
  }
  ctx.strokeStyle = '#9a743f'; ctx.lineWidth = 38; ctx.lineCap = 'round';
  for (const b of BRIDGES) { ctx.beginPath(); ctx.moveTo(b.ax, b.ay); ctx.lineTo(b.bx, b.by); ctx.stroke(); }
  ctx.strokeStyle = '#c9a25e'; ctx.lineWidth = 26;
  for (const b of BRIDGES) { ctx.beginPath(); ctx.moveTo(b.ax, b.ay); ctx.lineTo(b.bx, b.by); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(90,61,34,.65)'; ctx.lineWidth = 4;
  for (const b of BRIDGES) for (let t = 0.06; t < 1; t += 0.09) {
    const x = b.ax + (b.bx - b.ax) * t, y = b.ay + (b.by - b.ay) * t;
    const a = Math.atan2(b.by - b.ay, b.bx - b.ax) + Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * 15, y + Math.sin(a) * 15);
    ctx.lineTo(x - Math.cos(a) * 15, y - Math.sin(a) * 15);
    ctx.stroke();
  }
}
function drawHouse(ctx, h, dark) {
  ctx.fillStyle = 'rgba(0,0,0,.22)';
  ctx.beginPath(); ctx.ellipse(h.x + 8, h.y + h.h * 0.62, h.w * 0.62, 13, 0, 0, 7); ctx.fill();
  ctx.fillStyle = h.wall; ctx.fillRect(h.x - h.w / 2, h.y - h.h / 2, h.w, h.h);
  ctx.fillStyle = h.roof;
  ctx.beginPath();
  ctx.moveTo(h.x - h.w / 2 - 9, h.y - h.h / 2 + 4); ctx.lineTo(h.x, h.y - h.h / 2 - 30); ctx.lineTo(h.x + h.w / 2 + 9, h.y - h.h / 2 + 4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = h.lit || dark > 0.3 ? '#ffd94d' : '#5a4632';
  ctx.fillRect(h.x - 13, h.y - 4, 10, 12); ctx.fillRect(h.x + 5, h.y - 4, 10, 12);
  ctx.fillStyle = '#6b4a2b'; ctx.fillRect(h.x - 5, h.y + h.h / 2 - 20, 11, 20);
}
function drawBeacon(ctx, b, state) {
  const t = state.time + b.pulse;
  if (b.lit) {
    const beam = ctx.createRadialGradient(b.x, b.y - 130, 10, b.x, b.y - 130, 430);
    beam.addColorStop(0, 'rgba(255,220,110,.55)'); beam.addColorStop(1, 'rgba(255,220,110,0)');
    ctx.fillStyle = beam; ctx.beginPath(); ctx.arc(b.x, b.y - 130, 430, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(b.x, b.y - 138); ctx.rotate(t * 0.55);
    ctx.fillStyle = 'rgba(255,236,160,.34)';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(560, -52); ctx.lineTo(560, 52); ctx.closePath(); ctx.fill();
    ctx.restore();
  } else {
    ctx.fillStyle = `rgba(255,120,90,${0.16 + 0.1 * Math.sin(t * 2.4)})`;
    ctx.beginPath(); ctx.arc(b.x, b.y - 120, 92 + Math.sin(t * 2.4) * 12, 0, 7); ctx.fill();
  }
  ctx.fillStyle = 'rgba(0,0,0,.25)';
  ctx.beginPath(); ctx.ellipse(b.x + 26, b.y + 16, 74, 18, 0.25, 0, 7); ctx.fill();
  // Striped tower, tall enough to pull the eye across the water.
  for (let i = 0; i < 5; i++) {
    const w = 58 - i * 6, y = b.y - i * 27;
    ctx.fillStyle = i % 2 ? '#d94f4f' : '#f7f0dc';
    ctx.beginPath();
    ctx.moveTo(b.x - w / 2, y); ctx.lineTo(b.x + w / 2, y);
    ctx.lineTo(b.x + (w - 6) / 2, y - 27); ctx.lineTo(b.x - (w - 6) / 2, y - 27);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#33414f'; ctx.fillRect(b.x - 21, b.y - 152, 42, 20);
  ctx.fillStyle = b.lit ? '#ffe98a' : '#8fa3b3';
  ctx.beginPath(); ctx.arc(b.x, b.y - 142, 13 + (b.lit ? Math.sin(t * 3) * 2 : 0), 0, 7); ctx.fill();
  ctx.fillStyle = '#22303d';
  ctx.beginPath(); ctx.moveTo(b.x - 27, b.y - 152); ctx.lineTo(b.x, b.y - 184); ctx.lineTo(b.x + 27, b.y - 152); ctx.closePath(); ctx.fill();
  ctx.font = '700 25px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(10,26,38,.72)';
  const label = `${b.lit ? '✦' : '○'} ${b.name}`;
  const w = ctx.measureText(label).width + 24;
  rr(ctx, b.x - w / 2, b.y + 24, w, 36, 10); ctx.fill();
  ctx.fillStyle = b.lit ? '#ffe98a' : '#ffffff'; ctx.fillText(label, b.x, b.y + 50);
}
function drawTree(ctx, tr, time) {
  const sway = Math.sin(time * 1.3 + tr.sway) * 3;
  ctx.fillStyle = 'rgba(0,0,0,.18)';
  ctx.beginPath(); ctx.ellipse(tr.x + 9, tr.y + 8, 24 * tr.s, 8 * tr.s, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#6b4a2b'; ctx.fillRect(tr.x - 4 * tr.s, tr.y - 16 * tr.s, 8 * tr.s, 20 * tr.s);
  ctx.fillStyle = tr.c;
  if (tr.pine) {
    for (let i = 0; i < 3; i++) {
      const w = (40 - i * 9) * tr.s, y = tr.y - (18 + i * 22) * tr.s;
      ctx.beginPath(); ctx.moveTo(tr.x + sway - w / 2, y); ctx.lineTo(tr.x + sway, y - 34 * tr.s); ctx.lineTo(tr.x + sway + w / 2, y); ctx.closePath(); ctx.fill();
    }
  } else {
    ctx.beginPath(); ctx.arc(tr.x + sway, tr.y - 36 * tr.s, 27 * tr.s, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    ctx.beginPath(); ctx.arc(tr.x + sway - 9 * tr.s, tr.y - 46 * tr.s, 14 * tr.s, 0, 7); ctx.fill();
  }
}
function drawPerson(ctx, x, y, face, cloak, step, scale = 1, lantern = false) {
  ctx.fillStyle = 'rgba(0,0,0,.28)';
  ctx.beginPath(); ctx.ellipse(x + 5, y + 20 * scale, 17 * scale, 6 * scale, 0, 0, 7); ctx.fill();
  const bob = Math.abs(Math.sin(step)) * 3 * scale;
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(x, y - 30 * scale - bob);
  ctx.quadraticCurveTo(x + 17 * scale, y - 6 * scale, x + 13 * scale, y + 20 * scale);
  ctx.lineTo(x - 13 * scale, y + 20 * scale);
  ctx.quadraticCurveTo(x - 17 * scale, y - 6 * scale, x, y - 30 * scale - bob);
  ctx.fill();
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(x, y - 34 * scale - bob, 10 * scale, 0, 7); ctx.fill();
  ctx.fillStyle = '#7a3b2e';
  ctx.beginPath(); ctx.arc(x, y - 38 * scale - bob, 11 * scale, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#ffd94d'; ctx.fillRect(x - 11 * scale, y - 40 * scale - bob, 22 * scale, 4 * scale);
  if (lantern) {
    const lx = x + Math.cos(face) * 24 * scale, ly = y - 8 * scale + Math.sin(step) * 2;
    const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 66 * scale);
    glow.addColorStop(0, 'rgba(255,220,110,.8)'); glow.addColorStop(1, 'rgba(255,220,110,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(lx, ly, 66 * scale, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffe98a'; ctx.fillRect(lx - 5, ly - 7, 10, 14);
    ctx.strokeStyle = '#7a4a12'; ctx.lineWidth = 2; ctx.strokeRect(lx - 5, ly - 7, 10, 14);
  }
}
function drawBoat(ctx, boat, state) {
  ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 4;
  for (const w of boat.wake) {
    ctx.globalAlpha = w.life * 0.4;
    ctx.beginPath(); ctx.ellipse(w.x, w.y, w.r, w.r * 0.42, boat.heading, 0, 7); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.save(); ctx.translate(boat.x, boat.y); ctx.rotate(boat.heading); ctx.scale(1.45, 1.45);
  ctx.fillStyle = 'rgba(0,0,0,.25)';
  ctx.beginPath(); ctx.ellipse(8, 14, 62, 20, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#8a5a33';
  ctx.beginPath();
  ctx.moveTo(66, 0); ctx.quadraticCurveTo(28, 30, -48, 24); ctx.lineTo(-58, 0);
  ctx.quadraticCurveTo(-48, -24, 28, -30); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c98d54';
  ctx.beginPath();
  ctx.moveTo(56, 0); ctx.quadraticCurveTo(24, 21, -42, 17); ctx.lineTo(-48, 0);
  ctx.quadraticCurveTo(-42, -17, 24, -21); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#5a3d22'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(2, -88); ctx.stroke();
  const billow = 12 + boat.sail * 22 + Math.sin(state.time * 2.2) * 4;
  ctx.fillStyle = '#fff6dd';
  ctx.beginPath();
  ctx.moveTo(4, -86); ctx.quadraticCurveTo(billow + 26, -46, -34, -6); ctx.lineTo(4, -6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e86a4a';
  ctx.beginPath();
  ctx.moveTo(0, -86); ctx.quadraticCurveTo(billow + 12, -52, 44, -8); ctx.lineTo(0, -8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.moveTo(2, -96); ctx.lineTo(34, -88); ctx.lineTo(2, -79); ctx.closePath(); ctx.fill();
  ctx.restore();
  if (state.player.mode === 'sail') drawPerson(ctx, boat.x - Math.cos(boat.heading) * 22, boat.y - Math.sin(boat.heading) * 22, boat.heading, '#c23b4e', state.time * 2, 1.05, true);
}
export function drawWorld(ctx, W, H, state) {
  const cam = state.camera, p = state.player;
  const view = {
    x0: cam.x - W / cam.zoom / 2 - 120, x1: cam.x + W / cam.zoom / 2 + 120,
    y0: cam.y - H / cam.zoom / 2 - 120, y1: cam.y + H / cam.zoom / 2 + 120,
  };
  ctx.save();
  ctx.translate(W / 2, H / 2); ctx.scale(cam.zoom, cam.zoom); ctx.translate(-cam.x, -cam.y);
  drawWater(ctx, state, view);
  drawIsles(ctx, state, view);
  // Planned route drawn on the ground/water so choices stay visible while travelling.
  drawRouteLine(ctx, [{ x: p.x, y: p.y }, ...state.route], 1, 1, 0, 0);
  for (const f of FLOWERS) if (f.x > view.x0 && f.x < view.x1 && f.y > view.y0 && f.y < view.y1) {
    ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x, f.y, 5, 0, 7); ctx.fill();
  }
  for (const s of SHARDS) if (!s.got && s.x > view.x0 && s.x < view.x1 && s.y > view.y0 && s.y < view.y1) {
    const bob = Math.sin(state.time * 2.4 + s.bob) * 6;
    ctx.fillStyle = 'rgba(140,230,255,.35)'; ctx.beginPath(); ctx.arc(s.x, s.y + bob, 26, 0, 7); ctx.fill();
    ctx.fillStyle = '#aee9ff';
    ctx.beginPath(); ctx.moveTo(s.x, s.y - 20 + bob); ctx.lineTo(s.x + 11, s.y + bob); ctx.lineTo(s.x, s.y + 20 + bob); ctx.lineTo(s.x - 11, s.y + bob); ctx.closePath(); ctx.fill();
  }
  const sorted = [];
  for (const h of HOUSES) if (h.x > view.x0 && h.x < view.x1 && h.y > view.y0 && h.y < view.y1) sorted.push([h.y, () => drawHouse(ctx, h, state.darkness)]);
  for (const tr of TREES) if (tr.x > view.x0 && tr.x < view.x1 && tr.y > view.y0 && tr.y < view.y1) sorted.push([tr.y, () => drawTree(ctx, tr, state.time)]);
  for (const r of ROCKS) if (r.x > view.x0 && r.x < view.x1 && r.y > view.y0 && r.y < view.y1) sorted.push([r.y, () => {
    ctx.fillStyle = '#8b97a1';
    ctx.beginPath(); ctx.ellipse(r.x, r.y, 24 * r.s, 16 * r.s, r.a, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.25)';
    ctx.beginPath(); ctx.ellipse(r.x - 7 * r.s, r.y - 6 * r.s, 12 * r.s, 7 * r.s, r.a, 0, 7); ctx.fill();
  }]);
  for (const st of STALLS) if (st.x > view.x0 && st.x < view.x1 && st.y > view.y0 && st.y < view.y1) sorted.push([st.y, () => {
    ctx.fillStyle = '#8a5a33'; ctx.fillRect(st.x - 24, st.y - 6, 48, 24);
    ctx.fillStyle = st.hue;
    for (let i = 0; i < 4; i++) if (i % 2 === 0) ctx.fillRect(st.x - 28 + i * 14, st.y - 30, 14, 26);
    ctx.fillStyle = '#fff6dd';
    for (let i = 0; i < 4; i++) if (i % 2 === 1) ctx.fillRect(st.x - 28 + i * 14, st.y - 30, 14, 26);
    ctx.fillStyle = '#ffd94d'; ctx.beginPath(); ctx.arc(st.x - 12, st.y + 4, 6, 0, 7); ctx.arc(st.x + 8, st.y + 4, 6, 0, 7); ctx.fill();
  }]);
  for (const c of state.critters) {
    if (c.x < view.x0 || c.x > view.x1 || c.y < view.y0 || c.y > view.y1) continue;
    if (c.kind === 'folk') sorted.push([c.y, () => drawPerson(ctx, c.x, c.y, c.a, c.c, state.time * 6 + c.t, 0.82)]);
    else if (c.kind === 'deer') sorted.push([c.y, () => {
      ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(c.x + 6, c.y + 14, 26, 8, 0, 0, 7); ctx.fill();
      ctx.fillStyle = c.c; ctx.beginPath(); ctx.ellipse(c.x, c.y, 27, 15, c.a, 0, 7); ctx.fill();
      const hx = c.x + Math.cos(c.a) * 30, hy = c.y + Math.sin(c.a) * 30 - 14;
      ctx.beginPath(); ctx.arc(hx, hy, 10, 0, 7); ctx.fill();
      ctx.strokeStyle = '#7a5636'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(hx, hy - 8); ctx.lineTo(hx - 8, hy - 24); ctx.moveTo(hx, hy - 8); ctx.lineTo(hx + 9, hy - 24); ctx.stroke();
    }]);
  }
  for (const tower of GLIDE_TOWERS) if (tower.x > view.x0 && tower.x < view.x1 && tower.y > view.y0 && tower.y < view.y1) sorted.push([tower.y, () => {
    ctx.strokeStyle = '#6b4a2b'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(tower.x - 24, tower.y + 30); ctx.lineTo(tower.x, tower.y - 92); ctx.lineTo(tower.x + 24, tower.y + 30); ctx.stroke();
    ctx.fillStyle = '#4f9ad9'; ctx.fillRect(tower.x - 36, tower.y - 104, 72, 16);
    ctx.font = '700 21px Georgia, serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#17351f';
    ctx.fillText('GLIDE  F', tower.x, tower.y + 58);
  }]);
  sorted.sort((a, b) => a[0] - b[0]).forEach(([, fn]) => fn());
  for (const lamp of LAMPS) if (lamp.x > view.x0 && lamp.x < view.x1 && lamp.y > view.y0 && lamp.y < view.y1) {
    const glow = ctx.createRadialGradient(lamp.x, lamp.y - 34, 2, lamp.x, lamp.y - 34, 58);
    glow.addColorStop(0, `rgba(255,214,110,${0.35 + state.darkness * 0.5})`); glow.addColorStop(1, 'rgba(255,214,110,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(lamp.x, lamp.y - 34, 58, 0, 7); ctx.fill();
    ctx.strokeStyle = '#4a3826'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(lamp.x, lamp.y + 12); ctx.lineTo(lamp.x, lamp.y - 34); ctx.stroke();
    ctx.fillStyle = '#ffe98a'; ctx.beginPath(); ctx.arc(lamp.x, lamp.y - 38, 8, 0, 7); ctx.fill();
  }
  for (const b of BEACONS) if (b.x > view.x0 - 500 && b.x < view.x1 + 500 && b.y > view.y0 - 500 && b.y < view.y1 + 500) drawBeacon(ctx, b, state);
  // Quest marker pillar, visible across the isle.
  if (state.questMarker) {
    const m = state.questMarker, pulse = 1 + Math.sin(state.time * 3.4) * 0.12;
    ctx.fillStyle = 'rgba(255,217,77,.28)';
    ctx.beginPath(); ctx.ellipse(m.x, m.y, 62 * pulse, 24 * pulse, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,217,77,.2)'; ctx.fillRect(m.x - 13, m.y - 330, 26, 330);
    ctx.fillStyle = '#ffd94d'; ctx.font = '900 54px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('!', m.x, m.y - 96 + Math.sin(state.time * 3.4) * 9);
  }
  drawBoat(ctx, state.boat, state);
  if (p.mode === 'foot') drawPerson(ctx, p.x, p.y, p.face, '#c23b4e', p.step, 1.22, true);
  if (p.mode === 'glide') {
    ctx.fillStyle = 'rgba(0,0,0,.24)';
    ctx.beginPath(); ctx.ellipse(p.x + 30, p.y + 76, 52, 15, p.face, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.face); ctx.scale(1.6, 1.6);
    ctx.fillStyle = '#e86a4a';
    ctx.beginPath(); ctx.moveTo(52, 0); ctx.quadraticCurveTo(0, -58, -58, -34); ctx.quadraticCurveTo(-24, 0, -58, 34); ctx.quadraticCurveTo(0, 58, 52, 0); ctx.fill();
    ctx.fillStyle = '#fff6dd';
    ctx.beginPath(); ctx.moveTo(44, 0); ctx.quadraticCurveTo(0, -34, -42, -18); ctx.quadraticCurveTo(-14, 0, -42, 18); ctx.quadraticCurveTo(0, 34, 44, 0); ctx.fill();
    ctx.restore();
    drawPerson(ctx, p.x, p.y + 8, p.face, '#c23b4e', state.time * 3, 1.05, true);
  }
  for (const c of state.critters) if (c.kind === 'gull' && c.x > view.x0 && c.x < view.x1 && c.y > view.y0 && c.y < view.y1) {
    const flap = Math.sin(state.time * 9 + c.t) * 9;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(c.x - 20, c.y - flap); ctx.quadraticCurveTo(c.x, c.y + 5, c.x, c.y);
    ctx.quadraticCurveTo(c.x, c.y + 5, c.x + 20, c.y - flap); ctx.stroke();
  }
  ctx.restore();
  // Day-night wash, sunset warmth and storm rain over the whole frame.
  if (state.darkness > 0.02) { ctx.fillStyle = `rgba(10,18,54,${state.darkness * 0.52})`; ctx.fillRect(0, 0, W, H); }
  if (state.sunset > 0.02) { ctx.fillStyle = `rgba(255,122,54,${state.sunset * 0.2})`; ctx.fillRect(0, 0, W, H); }
  if (state.weather === 'storm') {
    ctx.strokeStyle = 'rgba(210,235,255,.55)'; ctx.lineWidth = 2;
    for (let i = 0; i < 130; i++) {
      const rx = (i * 173 + state.time * 620) % W, ry = (i * 271 + state.time * 900) % H;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 9, ry + 26); ctx.stroke();
    }
  }
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(4,16,28,.34)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}
function bar(ctx, x, y, w, frac, color, label) {
  ctx.fillStyle = 'rgba(8,24,38,.78)'; rr(ctx, x - 6, y - 20, w + 12, 42, 10); ctx.fill();
  ctx.fillStyle = '#f5e9c8'; ctx.font = '700 14px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 5);
  ctx.fillStyle = 'rgba(255,255,255,.22)'; rr(ctx, x, y + 2, w, 12, 6); ctx.fill();
  ctx.fillStyle = color; rr(ctx, x, y + 2, w * clamp(frac, 0, 1), 12, 6); ctx.fill();
}
export function drawHud(ctx, W, H, state) {
  const p = state.player, lit = BEACONS.filter(b => b.lit).length;
  ctx.fillStyle = 'rgba(8,24,38,.82)'; rr(ctx, 16, 14, 520, 66, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,233,180,.75)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffe98a'; ctx.font = '900 27px Georgia, serif';
  ctx.fillText('LANTERN TIDE', 34, 48);
  ctx.fillStyle = '#eaf4f8'; ctx.font = '700 18px Georgia, serif';
  ctx.fillText(`✦ beacons ${lit}/9   ◎ isles ${p.discovered.size}/6   coins ${p.coins}   ◆ shards ${p.shards}/36`, 34, 72);
  // Compass strip.
  ctx.fillStyle = 'rgba(8,24,38,.78)'; rr(ctx, W / 2 - 190, 14, 380, 44, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,233,180,.6)'; ctx.stroke();
  const dirs = [['N', -Math.PI / 2], ['NE', -Math.PI / 4], ['E', 0], ['SE', Math.PI / 4], ['S', Math.PI / 2], ['SW', 3 * Math.PI / 4], ['W', Math.PI], ['NW', -3 * Math.PI / 4]];
  ctx.font = '700 17px Georgia, serif'; ctx.textAlign = 'center';
  for (const [name, ang] of dirs) {
    let rel = ang - p.face;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    if (Math.abs(rel) > 1.25) continue;
    ctx.fillStyle = name === 'N' ? '#ff8a7a' : '#eaf4f8';
    ctx.fillText(name, W / 2 + rel * 145, 43);
  }
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.moveTo(W / 2, 50); ctx.lineTo(W / 2 - 7, 62); ctx.lineTo(W / 2 + 7, 62); ctx.closePath(); ctx.fill();
  const clock = state.clockLabel;
  ctx.fillStyle = 'rgba(8,24,38,.82)'; rr(ctx, W - 356, 14, 340, 66, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,233,180,.75)'; ctx.stroke();
  ctx.textAlign = 'left'; ctx.fillStyle = '#eaf4f8'; ctx.font = '700 19px Georgia, serif';
  ctx.fillText(`${state.weather === 'storm' ? '⛈ STORM' : state.darkness > 0.5 ? '☾ NIGHT' : state.sunset > 0.4 ? '☀ SUNSET' : '☀ DAY'}  ${clock}`, W - 338, 44);
  ctx.fillStyle = '#ffd98a'; ctx.font = '16px Georgia, serif';
  ctx.fillText(`wind ${windLabel(state.windAngle)} · mode: ${p.mode.toUpperCase()} · route ${Math.round(routeLength([{ x: p.x, y: p.y }, ...state.route]) / 10)} paces`, W - 338, 68);
  // Quest tracker.
  ctx.fillStyle = 'rgba(8,24,38,.84)'; rr(ctx, 16, 94, 470, 96, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,77,.85)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffd94d'; ctx.font = '900 19px Georgia, serif';
  ctx.fillText(state.questTitle, 34, 124);
  ctx.fillStyle = '#f2f7f9'; ctx.font = '17px Georgia, serif';
  wrapText(ctx, state.questLine, 34, 150, 436, 22);
  drawMinimap(ctx, W - 252, 94, 236, state);
  // Bottom bars + controls.
  if (p.mode === 'foot') bar(ctx, 22, H - 58, 210, p.stamina / 100, '#7ac74f', 'STAMINA  (Shift sprint)');
  if (p.mode === 'sail') bar(ctx, 22, H - 58, 210, state.boat.sail, '#4fc3e8', 'SAIL  (W/S trim · A/D steer)');
  if (p.mode === 'glide') bar(ctx, 22, H - 58, 210, p.wind / 100, '#ffb84d', 'GLIDE WIND  (A/D turn · S dive)');
  ctx.fillStyle = 'rgba(8,24,38,.78)'; rr(ctx, W / 2 - 330, H - 52, 660, 38, 12); ctx.fill();
  ctx.fillStyle = '#eaf4f8'; ctx.font = '700 16px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('WASD move · E board / talk / light · F glide · M route chart · Q route to quest · click set waypoint', W / 2, H - 28);
  if (state.prompt) {
    ctx.font = '900 22px Georgia, serif';
    const w = ctx.measureText(state.prompt).width + 44;
    ctx.fillStyle = 'rgba(122,74,18,.92)'; rr(ctx, W / 2 - w / 2, H - 116, w, 46, 14); ctx.fill();
    ctx.strokeStyle = '#ffe98a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff6dd'; ctx.fillText(state.prompt, W / 2, H - 86);
  }
  if (p.bannerT > 0) {
    ctx.globalAlpha = clamp(p.bannerT, 0, 1);
    ctx.font = '900 34px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(8,24,38,.62)';
    const w = ctx.measureText(p.banner).width + 56;
    rr(ctx, W / 2 - w / 2, 206, w, 56, 16); ctx.fill();
    ctx.fillStyle = '#ffe98a'; ctx.fillText(p.banner, W / 2, 244);
    ctx.globalAlpha = 1;
  }
  if (p.toastT > 0) {
    ctx.globalAlpha = clamp(p.toastT, 0, 1);
    ctx.font = '700 20px Georgia, serif'; ctx.textAlign = 'center';
    const w = ctx.measureText(p.toast).width + 48;
    ctx.fillStyle = 'rgba(8,24,38,.86)'; rr(ctx, W / 2 - w / 2, H - 178, w, 44, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(255,233,180,.8)'; ctx.stroke();
    ctx.fillStyle = '#fff6dd'; ctx.fillText(p.toast, W / 2, H - 150);
    ctx.globalAlpha = 1;
  }
  if (state.won) {
    ctx.fillStyle = 'rgba(8,24,38,.72)'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffe98a'; ctx.font = '900 58px Georgia, serif';
    ctx.fillText('✦ ALL NINE BEACONS LIT ✦', W / 2, H / 2 - 30);
    ctx.fillStyle = '#f2f7f9'; ctx.font = '24px Georgia, serif';
    ctx.fillText(`The long night ends. Coins ${p.coins} · shards ${p.shards}/36 · isles ${p.discovered.size}/6`, W / 2, H / 2 + 24);
    ctx.fillText('Keep sailing, gliding and delivering — the tide is yours.', W / 2, H / 2 + 62);
  }
}
function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = text.split(' '); let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) { ctx.fillText(line, x, yy); line = ''; yy += lineH; }
    line += word + ' ';
  }
  if (line) ctx.fillText(line.trim(), x, yy);
}
