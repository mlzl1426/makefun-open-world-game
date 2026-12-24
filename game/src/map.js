// map.js — route planning: full chart, minimap, waypoints and distance readouts.
// The chart is drawn from the same isle discs as the world, so map matches terrain.
import { WORLD, ISLES, BEACONS, TOWNS, BRIDGES, dist } from './world.js';

export function routeLength(points) {
  let total = 0;
  for (let i = 1; i < points.length; i++) total += dist(points[i - 1].x, points[i - 1].y, points[i].x, points[i].y);
  return total;
}
export function suggestRoute(from, to) {
  // A sensible starter route: leave via open water, round the nearest headland, arrive.
  const midX = (from.x + to.x) / 2, midY = (from.y + to.y) / 2;
  const bend = Math.min(520, dist(from.x, from.y, to.x, to.y) * 0.22);
  const a = Math.atan2(to.y - from.y, to.x - from.x) + Math.PI / 2;
  return [
    { x: from.x + (to.x - from.x) * 0.3 + Math.cos(a) * bend * 0.5, y: from.y + (to.y - from.y) * 0.3 + Math.sin(a) * bend * 0.5 },
    { x: midX + Math.cos(a) * bend, y: midY + Math.sin(a) * bend },
    { x: from.x + (to.x - from.x) * 0.72 + Math.cos(a) * bend * 0.4, y: from.y + (to.y - from.y) * 0.72 + Math.sin(a) * bend * 0.4 },
    { x: to.x, y: to.y },
  ];
}
function drawIsles(ctx, sx, sy, ox, oy, label) {
  for (const isle of ISLES) {
    for (const d of isle.discs) {
      ctx.fillStyle = isle.sand;
      ctx.beginPath(); ctx.ellipse(ox + d.x * sx, oy + d.y * sy, d.r * sx, d.r * sy, 0, 0, 7); ctx.fill();
    }
    for (const d of isle.discs) {
      ctx.fillStyle = isle.grass;
      ctx.beginPath(); ctx.ellipse(ox + d.x * sx, oy + d.y * sy, d.r * 0.88 * sx, d.r * 0.88 * sy, 0, 0, 7); ctx.fill();
    }
    if (label) {
      ctx.fillStyle = '#17351f'; ctx.textAlign = 'center';
      ctx.font = '700 21px Georgia, serif';
      ctx.fillText(isle.name.toUpperCase(), ox + isle.cx * sx, oy + isle.cy * sy - 6);
      ctx.font = 'italic 14px Georgia, serif'; ctx.fillStyle = '#33513a';
      ctx.fillText(isle.sub, ox + isle.cx * sx, oy + isle.cy * sy + 15);
    }
  }
}
export function drawRouteLine(ctx, points, sx, sy, ox, oy, color = '#ffdf5e') {
  if (points.length < 2) return;
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.setLineDash([12, 9]); ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 4;
  ctx.beginPath();
  points.forEach((pt, i) => i ? ctx.lineTo(ox + pt.x * sx, oy + pt.y * sy) : ctx.moveTo(ox + pt.x * sx, oy + pt.y * sy));
  ctx.stroke(); ctx.setLineDash([]);
  points.slice(1).forEach((pt, i) => {
    ctx.fillStyle = i === points.length - 2 ? '#ff5e5e' : '#fff3c4';
    ctx.beginPath(); ctx.arc(ox + pt.x * sx, oy + pt.y * sy, i === points.length - 2 ? 9 : 6, 0, 7); ctx.fill();
    ctx.strokeStyle = '#7a4a12'; ctx.lineWidth = 2; ctx.stroke();
  });
  ctx.restore();
}
export function drawFullMap(ctx, W, H, state) {
  const pad = 46, mw = W - pad * 2 - 300, mh = H - pad * 2;
  const sx = mw / WORLD.w, sy = mh / WORLD.h, ox = pad, oy = pad;
  ctx.fillStyle = '#0a2236'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#e9d9ae'; ctx.fillRect(ox - 12, oy - 12, mw + 24, mh + 24);
  ctx.fillStyle = '#7fc4d8'; ctx.fillRect(ox, oy, mw, mh);
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1;
  for (let i = 1; i < 8; i++) { ctx.beginPath(); ctx.moveTo(ox + mw * i / 8, oy); ctx.lineTo(ox + mw * i / 8, oy + mh); ctx.stroke(); }
  for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(ox, oy + mh * i / 6); ctx.lineTo(ox + mw, oy + mh * i / 6); ctx.stroke(); }
  drawIsles(ctx, sx, sy, ox, oy, true);
  ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 5;
  for (const b of BRIDGES) { ctx.beginPath(); ctx.moveTo(ox + b.ax * sx, oy + b.ay * sy); ctx.lineTo(ox + b.bx * sx, oy + b.by * sy); ctx.stroke(); }
  for (const t of TOWNS) {
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ox + t.x * sx, oy + t.y * sy, 5, 0, 7); ctx.fill();
    ctx.strokeStyle = '#333'; ctx.lineWidth = 1.5; ctx.stroke();
  }
  for (const b of BEACONS) {
    const x = ox + b.x * sx, y = oy + b.y * sy;
    ctx.fillStyle = b.lit ? '#ffd94d' : '#5a6b7a';
    ctx.beginPath(); ctx.moveTo(x, y - 13); ctx.lineTo(x + 8, y + 8); ctx.lineTo(x - 8, y + 8); ctx.closePath(); ctx.fill();
    if (b.lit) { ctx.fillStyle = 'rgba(255,217,77,.35)'; ctx.beginPath(); ctx.arc(x, y, 20, 0, 7); ctx.fill(); }
  }
  const pts = [{ x: state.player.x, y: state.player.y }, ...state.route];
  drawRouteLine(ctx, pts, sx, sy, ox, oy, '#e33f2e');
  // Player arrow.
  const px = ox + state.player.x * sx, py = oy + state.player.y * sy;
  ctx.save(); ctx.translate(px, py); ctx.rotate(state.player.face);
  ctx.fillStyle = '#e33f2e'; ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(-9, -8); ctx.lineTo(-9, 8); ctx.closePath(); ctx.fill(); ctx.restore();
  // Side panel: legend + route readout.
  const px0 = ox + mw + 34;
  ctx.textAlign = 'left'; ctx.fillStyle = '#f5e9c8';
  ctx.font = '700 30px Georgia, serif'; ctx.fillText('ROUTE CHART', px0, oy + 34);
  ctx.font = '16px Georgia, serif'; ctx.fillStyle = '#d8e6ee';
  const lit = BEACONS.filter(b => b.lit).length;
  const lines = [
    `Beacons lit: ${lit} / 9`, `Isles found: ${state.player.discovered.size} / 6`,
    `Route legs: ${Math.max(0, pts.length - 1)}`,
    `Route distance: ${Math.round(routeLength(pts) / 10)} paces`,
    '', 'Click chart: add waypoint', 'Q: route to quest target', 'R: clear route', 'M: close chart', '',
    '▲ beacon   ● town', 'red dash: your route',
  ];
  lines.forEach((line, i) => ctx.fillText(line, px0, oy + 78 + i * 27));
  ctx.font = 'italic 15px Georgia, serif'; ctx.fillStyle = '#ffd98a';
  const words = state.questLine.split(' '); let line = '', ly = oy + 78 + lines.length * 27 + 12;
  for (const word of words) {
    if (ctx.measureText(line + word).width > 252 && line) { ctx.fillText(line.trim(), px0, ly); line = ''; ly += 21; }
    line += word + ' ';
  }
  if (line) ctx.fillText(line.trim(), px0, ly);
  return { ox, oy, sx, sy, mw, mh };
}
export function drawMinimap(ctx, x, y, size, state) {
  const sx = size / WORLD.w, sy = size * 0.72 / WORLD.h;
  ctx.save();
  ctx.fillStyle = 'rgba(10,34,52,.78)';
  ctx.beginPath(); ctx.roundRect(x - 6, y - 6, size + 12, size * 0.72 + 12, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,233,180,.8)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.roundRect(x, y, size, size * 0.72, 10); ctx.clip();
  ctx.fillStyle = '#2e7fa8'; ctx.fillRect(x, y, size, size * 0.72);
  drawIsles(ctx, sx, sy, x, y, false);
  for (const b of BEACONS) {
    ctx.fillStyle = b.lit ? '#ffd94d' : '#dfe9ef';
    ctx.beginPath(); ctx.arc(x + b.x * sx, y + b.y * sy, b.lit ? 4 : 3, 0, 7); ctx.fill();
  }
  drawRouteLine(ctx, [{ x: state.player.x, y: state.player.y }, ...state.route], sx, sy, x, y);
  ctx.fillStyle = '#ffdf5e';
  ctx.beginPath(); ctx.arc(x + state.player.x * sx, y + state.player.y * sy, 5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#7a4a12'; ctx.stroke();
  ctx.restore();
}
