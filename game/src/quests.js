// The beacon quest chain: five tasks that walk the player across the whole vale.
import { landmark } from './world.js';

export const QUESTS = [
  {
    title: 'Shards of First Light',
    task: 'Collect 5 star shards around Ember Village',
    tip: 'Tip: WASD to walk, SHIFT to sprint. Shards glitter gold.',
    target: () => ({ x: 650, y: 980, label: 'Star shards' }),
    need: 5, key: 'shards',
    done: 'The shards hum with dawn. Mira points you up the gold road.',
  },
  {
    title: 'The Windmill Beacon',
    task: 'Follow the route north and light the Windmill Hill beacon',
    tip: 'Tip: press E by your horse to ride. SPACE brakes.',
    target: () => ({ ...landmark('windmill'), label: 'Windmill beacon' }),
    need: 1, key: 'beaconWindmill', reach: 90,
    done: 'Windmill Hill blazes gold. The river road east is open.',
  },
  {
    title: 'Moon Herbs of the Riverlands',
    task: 'Cross the bridge and gather 4 moon herbs (slimes guard them!)',
    tip: 'Tip: SPACE or click swings your sword at slimes.',
    target: () => ({ x: 1620, y: 1080, label: 'Moon herbs' }),
    need: 4, key: 'herbs',
    done: 'The herbs glow silver-blue. The Crystal Shrine is calling.',
  },
  {
    title: 'The Crystal Shrine',
    task: 'Ride east and wake the Crystal Shrine',
    tip: 'Tip: press M for the full map. Chests hide off-road.',
    target: () => ({ ...landmark('shrine'), label: 'Crystal Shrine' }),
    need: 1, key: 'shrine', reach: 110,
    done: 'Crystal light floods the vale. One beacon remains: Sky Castle.',
  },
  {
    title: 'Last Light of Sky Castle',
    task: 'Climb to Sky Castle and light the final beacon',
    tip: 'Tip: the compass diamond points to your objective.',
    target: () => ({ ...landmark('castle'), label: 'Sky Castle beacon' }),
    need: 1, key: 'beaconCastle', reach: 110,
    done: 'Every beacon burns. Emberfall Vale is saved!',
  },
];

export function questProgress(state) {
  const q = QUESTS[state.quest];
  if (!q) return null;
  const have = Math.min(state.counts[q.key] || 0, q.need);
  return { quest: q, have, need: q.need, complete: have >= q.need };
}
