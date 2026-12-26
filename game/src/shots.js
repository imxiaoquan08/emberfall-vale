// Screenshot scenes (?shot=cover|village|route|shrine): each stages a real moment of play —
// a quest in progress, the route on the map, a landmark ahead — so the frame is the game itself.

export function stageShot(name, state, shards, herbs) {
  state.mode = 'play';
  state.time = 42;
  if (name === 'cover') {
    // Riding the gold road above Ember Village at golden hour, castle and windmill ahead.
    state.quest = 1;
    state.counts.shards = 5; state.counts.chests = 1; state.counts.fish = 3; state.counts.berries = 6; state.coins = 64; state.achievements = { firstFish: true, chests: true };
    shards.forEach((s) => { s.taken = true; });
    state.mounted = true;
    state.player.x = 765; state.player.y = 1028; state.player.face = 1;
    state.player.vx = 120; state.player.vy = -78;
    state.horse.x = 765; state.horse.y = 1028; state.horse.face = 1; state.horse.gallop = 2.2;
    state.cam.x = 951; state.cam.y = 871; state.cam.zoom = 0.69;
    state.dayT = 0.71;
    state.banner = { title: 'Windmill Hill', sub: 'Beacon ahead — follow the gold route', t: 2.2 };
    state.floaters = [{ x: 725, y: 900, text: '✦ 5/5 shards — ride north!', color: '#ffe9bd', t: 2.4 }];
  } else if (name === 'village') {
    // On foot in the market square, first quest under way, shards glittering nearby.
    state.quest = 0;
    state.counts.shards = 2; state.counts.berries = 4; state.coins = 28;
    shards[0].taken = true; shards[1].taken = true;
    state.player.x = 610; state.player.y = 1150; state.player.face = 1;
    state.horse.x = 470; state.horse.y = 1270; state.horse.face = 1;
    state.cam.x = 660; state.cam.y = 1085; state.cam.zoom = 1.02;
    state.dayT = 0.36;
    state.dialogue = { name: 'Mira the Baker', line: 'The beacons went dark at dusk. Follow the gold route on your map, traveler!' };
  } else if (name === 'route') {
    // Crossing the river bridge toward Moon Falls, slimes ahead, herbs glowing.
    state.quest = 2;
    state.counts.shards = 5; state.counts.beaconWindmill = 1; state.counts.herbs = 1; state.counts.chests = 2; state.counts.fish = 5; state.counts.berries = 9; state.coins = 87; state.achievements = { firstFish: true, angler: true, shopper: true }; state.upgrades = { sword: true };
    shards.forEach((s) => { s.taken = true; });
    herbs[0].taken = true;
    state.mounted = true;
    state.player.x = 1395; state.player.y = 965; state.player.face = 1;
    state.player.vx = 150; state.player.vy = 34;
    state.horse.x = 1395; state.horse.y = 965; state.horse.face = 1; state.horse.gallop = 4.1;
    state.cam.x = 1605; state.cam.y = 965; state.cam.zoom = 0.9;
    state.dayT = 0.46;
    state.banner = { title: 'The Riverlands', sub: 'Moon herbs beyond the bridge', t: 2.2 };
  } else if (name === 'shrine') {
    // Dusk at the Crystal Shrine, crystal awake, full map open showing the whole vale.
    state.quest = 4;
    state.counts.shards = 5; state.counts.beaconWindmill = 1; state.counts.herbs = 4; state.counts.shrine = 1; state.counts.chests = 3; state.counts.fish = 5; state.counts.berries = 12; state.coins = 112; state.achievements = { firstFish: true, angler: true, forager: true, chests: true, rich: true };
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
