// main.js — Lantern Tide: light 9 beacons across 6 isles by sail, glide and foot.
// Wires world, player, boat, quests, route chart, weather and the day-night cycle.
import { BEACONS, TOWNS, SHARDS, GLIDE_TOWERS, makeCritters, clamp, dist, landAt } from './world.js';
import { makePlayer, updateFoot, updateGlide, toast, banner } from './player.js';
import { makeBoat, updateBoat, nearBoat } from './vehicle.js';
import { makeQuests, activeQuest, questTarget, questHint, nearestUnlitBeacon } from './quests.js';
import { makeInput } from './input.js';
import { ensureAudio, sfx } from './audio.js';
import { makeCamera, updateCamera, drawWorld, drawHud } from './render.js';
import { drawFullMap, suggestRoute } from './map.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let W = 1280, H = 800;
function resize() {
  const dpr = Math.min(1.5, devicePixelRatio || 1);
  W = innerWidth; H = innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener('resize', resize); resize();

const state = {
  player: makePlayer(), boat: makeBoat(), camera: makeCamera(),
  quests: makeQuests(), critters: makeCritters(), route: [],
  time: 0, dayT: 0.32, darkness: 0, sunset: 0, clockLabel: '09:40',
  weather: 'clear', weatherT: 55, windAngle: 0.7,
  mapOpen: false, mapRect: null, prompt: '', questMarker: null,
  questTitle: '', questLine: '', won: false, shot: 0,
};
const p = state.player;

function refreshQuestText() {
  const q = activeQuest(state.quests);
  const lit = BEACONS.filter(b => b.lit).length;
  state.questTitle = q ? `⚑ ${q.title}` : '⚑ Light the beacons';
  state.questLine = `${questHint(q)} · Beacons ${lit}/9`;
  state.questMarker = questTarget(q);
}
function routeToQuest() {
  const q = activeQuest(state.quests);
  const target = questTarget(q) || nearestUnlitBeacon(p.x, p.y);
  if (!target) return;
  state.route = suggestRoute(p, target);
  toast(p, `Route plotted to ${target.name || 'the next beacon'} — follow the red dash`);
}
function nearestInteract() {
  const q = activeQuest(state.quests);
  const target = questTarget(q);
  if (p.mode === 'sail') {
    // Moor beside any shore.
    for (let a = 0; a < Math.PI * 2; a += 0.5) {
      const x = p.x + Math.cos(a) * 95, y = p.y + Math.sin(a) * 95;
      if (landAt(x, y)) return { kind: 'moor', x, y, label: 'E — moor & step ashore' };
    }
    return null;
  }
  if (p.mode === 'glide') return { kind: 'land', label: 'E — land now' };
  for (const b of BEACONS) if (!b.lit && dist(p.x, p.y, b.x, b.y) < 130)
    return { kind: 'beacon', beacon: b, label: `E — light ${b.name} (${BEACONS.filter(x => x.lit).length + 1}/9)` };
  if (target && dist(p.x, p.y, target.x, target.y) < 150)
    return { kind: 'quest', quest: q, label: q.stage === 'pickup' ? `E — collect from ${target.keeper}` : `E — deliver to ${target.keeper}` };
  if (nearBoat(p, state.boat)) return { kind: 'board', label: 'E — board your sailboat' };
  for (const t of GLIDE_TOWERS) if (dist(p.x, p.y, t.x, t.y) < 130)
    return { kind: 'glide', label: 'F / E — leap & glide from the tower' };
  return null;
}
function startGlide() {
  p.mode = 'glide'; p.wind = 100; sfx.glide();
  toast(p, 'Gliding! A/D turn, W climb, S dive — ride beacon thermals to stay up');
}
function interact() {
  ensureAudio();
  const hit = nearestInteract();
  if (!hit) return;
  if (hit.kind === 'board') { p.mode = 'sail'; p.x = state.boat.x; p.y = state.boat.y; sfx.sail(); toast(p, 'Under sail — W/S trim the sail, A/D steer, mind the wind'); }
  else if (hit.kind === 'moor') { p.mode = 'foot'; p.x = hit.x; p.y = hit.y; p.vx = p.vy = 0; toast(p, 'Ashore. Your boat waits at the mooring.'); }
  else if (hit.kind === 'land') { p.mode = 'foot'; if (!landAt(p.x, p.y)) { p.mode = 'sail'; p.x = state.boat.x; p.y = state.boat.y; toast(p, 'Splashed down beside your boat!'); } }
  else if (hit.kind === 'glide') startGlide();
  else if (hit.kind === 'beacon') {
    hit.beacon.lit = true; sfx.beacon(); p.coins += 40;
    const lit = BEACONS.filter(b => b.lit).length;
    banner(p, `✦ ${hit.beacon.name} lit — ${lit}/9 beacons`);
    toast(p, `+40 coins. ${9 - lit} beacon${9 - lit === 1 ? '' : 's'} still dark.`);
    if (lit === 9) state.won = true;
  } else if (hit.kind === 'quest') {
    const q = hit.quest;
    if (q.stage === 'pickup') {
      q.stage = 'carry'; sfx.pickup();
      toast(p, `Collected ${q.cargo}. Now to ${q.to.name} — press Q for a route.`);
      routeToQuest();
    } else {
      q.stage = 'done'; p.coins += q.reward; sfx.deliver();
      banner(p, `Delivered! +${q.reward} coins`);
      const next = state.quests[q.id + 1];
      if (next) { next.stage = 'pickup'; toast(p, `Next: collect ${next.cargo} from ${next.from.keeper}.`); }
      else toast(p, 'Every courier quest complete. The isles sing your name.');
    }
  }
  refreshQuestText();
}
const keys = makeInput(canvas, {
  onInteract: interact,
  onToggleMap() { ensureAudio(); state.mapOpen = !state.mapOpen; },
  onGlide() {
    ensureAudio();
    if (p.mode !== 'foot') return;
    const tower = GLIDE_TOWERS.find(t => dist(p.x, p.y, t.x, t.y) < 170);
    if (tower) startGlide(); else toast(p, 'Find a blue GLIDE tower, then press F to leap.');
  },
  onQuestFocus: routeToQuest,
  onClearRoute() { state.route = []; toast(p, 'Route cleared.'); },
  onJump() { if (p.mode === 'foot') p.step += 2.2; },
  onClick(mx, my) {
    ensureAudio();
    if (state.mapOpen && state.mapRect) {
      const r = state.mapRect;
      if (mx >= r.ox && mx <= r.ox + r.mw && my >= r.oy && my <= r.oy + r.mh) {
        state.route.push({ x: (mx - r.ox) / r.sx, y: (my - r.oy) / r.sy });
        toast(p, `Waypoint ${state.route.length} added — click more, M to sail it`);
      }
      return;
    }
    const wx = state.camera.x + (mx - W / 2) / state.camera.zoom;
    const wy = state.camera.y + (my - H / 2) / state.camera.zoom;
    state.route = [{ x: clamp(wx, 40, 4560), y: clamp(wy, 40, 3160) }];
    toast(p, 'Waypoint set — follow the dash, M for the full chart');
  },
  onHover() {},
});

function updateCritters(dt) {
  for (const c of state.critters) {
    c.t -= dt;
    if (c.t <= 0) { c.t = 2 + Math.random() * 4; c.a += (Math.random() - 0.5) * 2.2; }
    const speed = c.kind === 'gull' ? 95 : c.kind === 'deer' ? 42 : 34;
    const homeD = dist(c.x, c.y, c.home.x, c.home.y);
    if (homeD > (c.kind === 'gull' ? 2400 : 430)) c.a = Math.atan2(c.home.y - c.y, c.home.x - c.x);
    const nx = c.x + Math.cos(c.a) * speed * dt, ny = c.y + Math.sin(c.a) * speed * dt;
    if (c.kind === 'gull' || landAt(nx, ny)) { c.x = nx; c.y = ny; } else c.a += 2.4;
  }
}
function updateSky(dt) {
  if (!state.shot) state.dayT = (state.dayT + dt / 240) % 1; // a full day in four minutes
  const sun = Math.sin(state.dayT * Math.PI * 2 - Math.PI / 2); // -1 midnight, 1 noon
  state.darkness = clamp(-sun * 1.25, 0, 1);
  state.sunset = clamp(1 - Math.abs(sun) * 2.6, 0, 1);
  const mins = Math.floor(state.dayT * 24 * 60);
  state.clockLabel = `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
  state.weatherT -= dt;
  if (state.weatherT <= 0 && !state.shot) {
    state.weather = state.weather === 'storm' ? 'clear' : (Math.random() < 0.4 ? 'storm' : 'clear');
    state.weatherT = state.weather === 'storm' ? 34 : 70;
    if (state.weather === 'storm') toast(p, '⛈ A storm rolls in — faster sailing, harder walking, free glide lift!');
  }
  state.windAngle += dt * 0.012;
}
function update(dt) {
  state.time += dt;
  updateSky(dt);
  if (!state.mapOpen) {
    if (p.mode === 'foot') updateFoot(p, keys, dt, state.weather);
    else if (p.mode === 'sail') updateBoat(state.boat, p, keys, dt, state.windAngle, state.weather);
    else if (updateGlide(p, keys, dt, state.weather)) {
      p.mode = landAt(p.x, p.y) ? 'foot' : 'sail';
      if (p.mode === 'sail') { p.x = state.boat.x; p.y = state.boat.y; }
      toast(p, 'The wind gives out — you come down gently.');
    }
    // Beacon thermals refill glide wind; shards reward detours off the route.
    if (p.mode === 'glide') for (const b of BEACONS)
      if (b.lit && dist(p.x, p.y, b.x, b.y) < 330) p.wind = clamp(p.wind + dt * 26, 0, 100);
    for (const s of SHARDS) if (!s.got && dist(p.x, p.y, s.x, s.y) < 62) {
      s.got = true; p.shards++; p.coins += 8; sfx.shard();
      toast(p, `◆ Tide shard ${p.shards}/36 (+8 coins)`);
    }
    // Reaching a waypoint ticks it off the route.
    if (state.route.length && dist(p.x, p.y, state.route[0].x, state.route[0].y) < 95) {
      state.route.shift();
      if (state.route.length) toast(p, `Waypoint reached — ${state.route.length} leg${state.route.length === 1 ? '' : 's'} to go`);
    }
    updateCritters(dt);
  }
  const hit = nearestInteract();
  state.prompt = hit ? hit.label : '';
  p.toastT = Math.max(0, p.toastT - dt);
  p.bannerT = Math.max(0, p.bannerT - dt);
  updateCamera(state.camera, p, dt, W, H);
  refreshQuestText();
}
function frame(now) {
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000);
  frame.last = now;
  update(dt);
  drawWorld(ctx, W, H, state);
  drawHud(ctx, W, H, state);
  if (state.mapOpen) state.mapRect = drawFullMap(ctx, W, H, state);
  requestAnimationFrame(frame);
}

// Screenshot presets (?shot=1..4): real states of the same game, posed for the dossier.
function poseShot(n) {
  state.shot = n;
  const q = state.quests[0];
  if (n === 1) { // Cover: sunset sail past Emberwick, beacons lit, route + quest live.
    BEACONS[0].lit = BEACONS[1].lit = true;
    q.stage = 'carry'; p.coins = 186; p.shards = 7;
    p.discovered = new Set(['ember', 'dune']);
    p.mode = 'sail'; state.boat.x = 1480; state.boat.y = 2740;
    state.boat.heading = -0.95; state.boat.sail = 0.92;
    state.boat.vx = 170; state.boat.vy = -240;
    p.x = state.boat.x; p.y = state.boat.y; p.face = state.boat.heading;
    state.route = suggestRoute(p, TOWNS.find(t => t.isle === 'pine'));
    state.dayT = 0.735; state.weather = 'clear';
    toast(p, 'Sunset crossing — Harbour Mouth lit, Pinefall ahead. Follow the route dash!');
  } else if (n === 2) { // Full route chart across all six isles.
    BEACONS[0].lit = BEACONS[1].lit = BEACONS[2].lit = BEACONS[3].lit = true;
    state.quests[0].stage = 'done'; state.quests[1].stage = 'done';
    state.quests[2].stage = 'carry';
    p.coins = 342; p.shards = 14;
    p.discovered = new Set(['ember', 'pine', 'dune', 'mist']);
    p.mode = 'sail'; state.boat.x = 1900; state.boat.y = 1650; state.boat.heading = -0.4;
    p.x = state.boat.x; p.y = state.boat.y; p.face = -0.4;
    state.route = suggestRoute(p, TOWNS.find(t => t.isle === 'frost'));
    state.dayT = 0.42; state.mapOpen = true;
  } else if (n === 3) { // Night festival at Bloomhaven, about to light the Grand beacon.
    BEACONS[0].lit = BEACONS[1].lit = BEACONS[3].lit = BEACONS[7].lit = false;
    BEACONS[2].lit = BEACONS[4].lit = BEACONS[5].lit = BEACONS[6].lit = true;
    state.quests[0].stage = 'done'; state.quests[1].stage = 'done';
    state.quests[2].stage = 'done'; state.quests[3].stage = 'carry';
    p.coins = 428; p.shards = 21;
    p.discovered = new Set(['ember', 'pine', 'dune', 'mist', 'frost', 'bloom']);
    p.mode = 'foot'; p.x = 3740; p.y = 2205; p.face = -1.2;
    state.boat.x = 3350; state.boat.y = 2620; state.boat.heading = 0.4;
    state.route = [{ x: 3800, y: 2120 }];
    state.dayT = 0.02; state.weather = 'clear';
    toast(p, 'Festival night — light the Bloomhaven Grand beacon!');
  } else if (n === 4) { // Gliding the Mistral cliffs in a storm, beacon thermal ahead.
    BEACONS[0].lit = BEACONS[2].lit = BEACONS[5].lit = true;
    state.quests[0].stage = 'done'; state.quests[1].stage = 'carry';
    p.coins = 264; p.shards = 11; p.wind = 68;
    p.discovered = new Set(['ember', 'pine', 'mist']);
    p.mode = 'glide'; p.x = 2050; p.y = 980; p.face = -0.35;
    state.boat.x = 1900; state.boat.y = 1250; state.boat.heading = 0.8;
    state.route = suggestRoute(p, BEACONS[5]);
    state.dayT = 0.4; state.weather = 'storm';
    toast(p, 'Storm lift! Ride the lit beacon thermal to stay aloft.');
  }
  state.camera.x = p.x; state.camera.y = p.y;
  state.camera.zoom = p.mode === 'glide' ? 0.46 : p.mode === 'sail' ? 0.55 : 0.68;
  refreshQuestText();
}
const shotParam = new URLSearchParams(location.search).get('shot');
if (shotParam) poseShot(Number(shotParam));
refreshQuestText();
if (!shotParam) toast(p, 'Collect the lamp oil from Mara, then press Q to plot your route. M opens the chart.');
requestAnimationFrame(frame);
