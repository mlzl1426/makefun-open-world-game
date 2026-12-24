// quests.js — twelve courier quests chaining the six isles, plus beacon lighting.
// Each quest: pick up from a keeper, carry across the world, hand in for coins.
import { TOWNS, BEACONS } from './world.js';

const town = id => TOWNS.find(t => t.isle === id);
export function makeQuests() {
  const legs = [
    ['ember', 'pine', 'a crate of lamp oil', 30], ['pine', 'mist', 'pine resin for glider wings', 45],
    ['mist', 'frost', 'a sealed weather chart', 60], ['frost', 'bloom', 'ice lanterns for the festival', 70],
    ['bloom', 'dune', 'festival ribbons', 55], ['dune', 'ember', 'saffron for the harbour feast', 50],
    ['ember', 'dune', 'brass beacon lenses', 65], ['dune', 'bloom', 'spice cakes, still warm', 60],
    ['bloom', 'frost', 'a choir of paper cranes', 75], ['frost', 'mist', 'frostbite salve', 70],
    ['mist', 'pine', 'a repaired wind gauge', 55], ['pine', 'ember', 'the Long Night invitation', 100],
  ];
  return legs.map(([from, to, cargo, reward], i) => ({
    id: i, from: town(from), to: town(to), cargo, reward,
    stage: i === 0 ? 'pickup' : 'locked', // locked -> pickup -> carry -> done
    title: `Courier ${i + 1}/12: ${cargo}`,
  }));
}
export function questTarget(q) {
  if (!q || q.stage === 'done' || q.stage === 'locked') return null;
  return q.stage === 'pickup' ? q.from : q.to;
}
export function activeQuest(quests) { return quests.find(q => q.stage === 'pickup' || q.stage === 'carry') || null; }
export function nearestUnlitBeacon(x, y) {
  let best = null, bd = 1e9;
  for (const b of BEACONS) {
    if (b.lit) continue;
    const d = Math.hypot(b.x - x, b.y - y);
    if (d < bd) { bd = d; best = b; }
  }
  return best;
}
export function questHint(q) {
  if (!q) return 'All 12 courier quests done — light the remaining beacons!';
  return q.stage === 'pickup'
    ? `Collect ${q.cargo} from ${q.from.keeper} in ${q.from.name}`
    : `Carry ${q.cargo} to ${q.to.keeper} in ${q.to.name} (+${q.reward} coins)`;
}
