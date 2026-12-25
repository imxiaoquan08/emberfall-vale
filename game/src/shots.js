// Screenshot scenes (?shot=cover|village|route|shrine): each stages a real moment of play —
// a quest in progress, the route on the map, a landmark ahead — so the frame is the game itself.

export function stageShot(name, state, shards, herbs) {
  state.mode = 'play';
  state.time = 42;
  if (name === 'cover') {
    // Riding the gold road above Ember Village at golden hour, castle and windmill ahead.
    state.quest = 1;
    state.counts.shards = 5; state.counts.chests = 1;
    shards.forEach((s) => { s.taken = true; });
    state.mounted = true;
    state.player.x = 780; state.player.y = 1060; state.player.face = 1;
    state.player.vx = 200; state.player.vy = -120;
    state.horse.x = 780; state.horse.y = 1060; state.horse.face = 1; state.horse.gallop = 2.2;
    state.cam.x = 960; state.cam.y = 850; state.cam.zoom = 0.6;
    state.dayT = 0.7;
    state.banner = { title: 'Windmill Hill', sub: 'Follow the gold route north', t: 3 };
  } else if (name === 'village') {
    // On foot in the market square, first quest under way, shards glittering nearby.
    state.quest = 0;
    state.counts.shards = 2;
    shards[0].taken = true; shards[1].taken = true;
    state.player.x = 610; state.player.y = 1150; state.player.face = 1;
    state.horse.x = 470; state.horse.y = 1270; state.horse.face = 1;
    state.cam.x = 640; state.cam.y = 1100; state.cam.zoom = 0.95;
    state.dayT = 0.36;
    state.dialogue = { name: 'Mira the Baker', line: 'The beacons went dark at dusk. Follow the gold route on your map, traveler!' };
  } else if (name === 'route') {
    // Crossing the river bridge toward Moon Falls, slimes ahead, herbs glowing.
    state.quest = 2;
    state.counts.shards = 5; state.counts.beaconWindmill = 1; state.counts.herbs = 1; state.counts.chests = 2;
    shards.forEach((s) => { s.taken = true; });
    herbs[0].taken = true;
    state.mounted = true;
    state.player.x = 1470; state.player.y = 950; state.player.face = 1;
    state.player.vx = 240; state.player.vy = 60;
    state.horse.x = 1470; state.horse.y = 950; state.horse.face = 1; state.horse.gallop = 4.1;
    state.cam.x = 1620; state.cam.y = 980; state.cam.zoom = 0.78;
    state.dayT = 0.46;
    state.banner = { title: 'The Riverlands', sub: 'Moon herbs glow beyond the bridge', t: 3 };
  } else if (name === 'shrine') {
    // Dusk at the Crystal Shrine, crystal awake, full map open showing the whole vale.
    state.quest = 4;
    state.counts.shards = 5; state.counts.beaconWindmill = 1; state.counts.herbs = 4; state.counts.shrine = 1; state.counts.chests = 3;
    shards.forEach((s) => { s.taken = true; });
    herbs.forEach((s) => { s.taken = true; });
    state.player.x = 2040; state.player.y = 840; state.player.face = 1;
    state.horse.x = 1960; state.horse.y = 900; state.horse.face = 1;
    state.cam.x = 2100; state.cam.y = 760; state.cam.zoom = 0.82;
    state.dayT = 0.8;
    state.mapOpen = true;
  } else if (name === 'chest') {
    // Riverbank treasure chest, unopened, interact hint showing (smoke-test scene).
    state.quest = 2;
    state.counts.shards = 5; state.counts.beaconWindmill = 1; state.counts.herbs = 1;
    shards.forEach((s) => { s.taken = true; });
    herbs[0].taken = true;
    state.player.x = 1718; state.player.y = 1196; state.player.face = 1;
    state.horse.x = 1620; state.horse.y = 1260; state.horse.face = 1;
    state.cam.x = 1740; state.cam.y = 1130; state.cam.zoom = 0.95;
    state.dayT = 0.46;
  } else {
    state.mode = 'title';
    state.cam.x = 900; state.cam.y = 950; state.cam.zoom = 0.62;
    state.dayT = 0.68;
  }
}
