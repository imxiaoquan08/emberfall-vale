// Emberfall Vale — game loop, movement, combat, quests and camera.
// Explore on foot or by horse, follow the gold route, relight the five beacons.
import { WORLD, HOUSES, TREES, ROCKS, LANDMARKS, NPCS, SHARDS, HERBS, CHESTS, REGION_NAMES, makeSlimes, FISH_SPOTS, FISH, BUSHES, STALLS, SHOP, makeWolves, ACHIEVEMENTS, LAMPS } from './world.js';
import { QUESTS, questProgress } from './quests.js';
import {
  drawTerrain, drawTree, drawHouse, drawLandmark, drawRock, drawPerson, drawHorse,
  drawSlime, drawCollectible, drawNpc, drawChest, drawBush, drawFishSpot, drawStall, drawLamp, drawWolf, drawCloudShadows, landmarkLabel, clamp, lerp, roundRect,
} from './render.js';
import { drawQuestPanel, drawMap, drawCompass, drawStatus, drawBanner, drawDialogue, drawTitle, drawVictory, drawInteractHint, drawFishing, drawShop, drawAchievements } from './hud.js';
import { ensureAudio, sfx, updateMelody, toggleMute } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
let W = 1280, H = 720, DPR = 1;

function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
}
window.addEventListener('resize', resize);
resize();

export function freshState() {
  return {
    mode: 'title', // title | play | victory
    time: 0, dayT: 0.34, // 0 dawn .. 1 dusk cycle position
    player: { x: 620, y: 1120, vx: 0, vy: 0, face: 1, walk: 0, moving: false },
    horse: { x: 700, y: 1170, face: -1, gallop: 0 },
    mounted: false,
    hp: 5, maxHp: 5, stamina: 1, coins: 12, hurtCd: 0, swing: 0, swingCd: 0,
    quest: 0,
    counts: { shards: 0, herbs: 0, beaconWindmill: 0, shrine: 0, beaconCastle: 0, chests: 0, fish: 0, berries: 0, wolves: 0 },
    wolves: makeWolves(), upgrades: {}, achievements: {}, fishing: null, shopOpen: false, toast: null,
    slimes: makeSlimes(),
    particles: [], floaters: [], birds: [],
    banner: { title: '', sub: '', t: 0 },
    dialogue: null, region: '',
    cam: { x: 620, y: 1120, zoom: 0.92 },
    mapOpen: false, muted: false, moveTarget: null,
  };
}
let state = freshState();
const keys = new Set();
const mouse = { x: W / 2, y: H / 2, down: false };
let titleButton = null;

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
if (shotName) stageShot(shotName, state, SHARDS, HERBS);

function announce(text) { statusEl.textContent = text; }
function banner(title, sub = '', seconds = 3.4) { state.banner = { title, sub, t: seconds }; announce(`${title}. ${sub}`); }
function floater(x, y, text, color = '#ffd166') { state.floaters.push({ x, y, text, color, t: 1.6 }); }
function unlock(id) {
  if (state.achievements[id]) return;
  state.achievements[id] = true;
  const a = ACHIEVEMENTS.find((x) => x.id === id);
  state.toast = { text: `${a.name} — ${a.desc}`, t: 3.6 };
  sfx.quest();
  announce(`Achievement unlocked: ${a.name}. ${a.desc}.`);
}
function burst(x, y, color, n = 22, speed = 130) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = speed * (0.35 + Math.random());
    state.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, t: 0.9 + Math.random() * 0.7, color, r: 2.4 + Math.random() * 3.4 });
  }
}

function questTarget() {
  const q = QUESTS[state.quest];
  return q ? q.target() : null;
}

function completeQuestIfReady() {
  const p = questProgress(state);
  if (!p || !p.complete) return;
  sfx.quest();
  burst(state.player.x, state.player.y - 60, '#ffd166', 42, 190);
  if (state.quest >= QUESTS.length - 1) {
    state.quest = QUESTS.length;
    state.mode = 'victory';
    banner('✦ Every Beacon Burns ✦', p.quest.done, 5);
    for (let i = 0; i < 5; i++) setTimeout(() => burst(state.player.x + (i - 2) * 130, state.player.y - 240 - (i % 2) * 70, ['#ffd166', '#ff8fab', '#7ae7ff', '#8affc1', '#c9b8ff'][i], 46, 230), i * 240);
  } else {
    state.quest += 1;
    state.coins += 15;
    banner('Quest Complete!', `${p.quest.done}  (+15 gold)`, 4.2);
  }
}

function nearestChest() {
  const p = state.player;
  return CHESTS.find((c) => !c.opened && Math.hypot(c.x - p.x, c.y - p.y) < 92) || null;
}

function interact() {
  const p = state.player;
  if (state.fishing) { // strike!
    const f = state.fishing; state.fishing = null;
    if (f.pos >= f.zone[0] && f.pos <= f.zone[1]) {
      const fish = FISH[Math.floor(Math.random() * FISH.length)];
      const gold = 6 + Math.floor(Math.random() * 10);
      state.counts.fish += 1; state.coins += gold;
      sfx.pickup(); burst(p.x, p.y - 50, '#9ad1ff', 30, 170);
      floater(p.x, p.y - 104, `🎣 ${fish}! +${gold} gold`, '#9ad1ff');
      announce(`Caught a ${fish}. Plus ${gold} gold. ${state.counts.fish} fish caught.`);
      unlock('firstFish'); if (state.counts.fish >= 5) unlock('angler');
      if (state.coins >= 100) unlock('rich');
    } else { floater(p.x, p.y - 104, 'It slipped away…', '#eaf3ff'); announce('The fish slipped away.'); }
    return;
  }
  const spot = FISH_SPOTS.find((f) => Math.hypot(f.x - p.x, f.y - p.y) < 120);
  if (spot && !state.mounted) {
    const z = 0.25 + Math.random() * 0.5;
    state.fishing = { name: spot.name, pos: 0, dir: 1, speed: 0.85 + Math.random() * 0.4, zone: [z, z + 0.17] };
    announce(`Fishing at ${spot.name}. Press E when the marker is in the green.`);
    return;
  }
  const bush = BUSHES.find((b) => b.berries > 0 && Math.hypot(b.x - p.x, b.y - p.y) < 78);
  if (bush && !state.mounted) {
    bush.berries -= 1; bush.regrow = 50;
    state.counts.berries += 1; state.coins += 3;
    if (state.hp < state.maxHp && state.counts.berries % 3 === 0) state.hp += 1;
    sfx.pickup(); burst(bush.x, bush.y - 30, '#ff8fab', 16, 110);
    floater(bush.x, bush.y - 70, `🫐 Berry ${state.counts.berries} · +3 gold`, '#ffb7cd');
    announce(`Gathered a berry. ${state.counts.berries} berries gathered.`);
    if (state.counts.berries >= 10) unlock('forager');
    return;
  }
  // treasure chests first: they are the reason you walked off the road
  const chest = nearestChest();
  if (chest) {
    chest.opened = true;
    state.counts.chests += 1;
    state.coins += chest.gold;
    const healed = state.hp < state.maxHp;
    state.hp = Math.min(state.maxHp, state.hp + 1);
    sfx.quest();
    burst(chest.x, chest.y - 40, '#ffd166', 40, 200);
    floater(chest.x, chest.y - 92, `▬ +${chest.gold} gold${healed ? ' · +1 ♥' : ''}  (${state.counts.chests}/${CHESTS.length})`, '#ffe08a');
    if (state.counts.chests >= 3) unlock('chests');
    announce(`Treasure chest opened. Plus ${chest.gold} gold. ${state.counts.chests} of ${CHESTS.length} chests found.`);
    return;
  }
  // dismount before talking, so E near an NPC never traps you in dialogue on horseback
  if (state.mounted) {
    state.mounted = false;
    state.horse.x = p.x - 46 * p.face; state.horse.y = p.y + 8; state.horse.face = p.face;
    p.vx = 0; p.vy = 0;
    floater(p.x, p.y - 96, 'Dismounted', '#eaf3ff');
    return;
  }
  // talk to a nearby NPC
  for (const npc of NPCS) {
    if (Math.hypot(npc.x - p.x, npc.y - p.y) < 86) {
      state.dialogue = state.dialogue && state.dialogue.name === npc.name ? null : { name: npc.name, line: npc.line };
      if (state.dialogue) announce(`${npc.name}: ${npc.line}`);
      return;
    }
  }
  // mount: whistle brings the horse trotting over
  {
    state.mounted = true;
    sfx.neigh();
    floater(p.x, p.y - 110, '🐴 Riding! SHIFT to gallop', '#ffe08a');
    burst(p.x, p.y - 20, '#e8d49a', 14, 80);
  }
}

function swingSword() {
  if (state.swingCd > 0 || state.mode !== 'play') return;
  state.swing = 0.24; state.swingCd = 0.38;
  sfx.sword();
  const p = state.player;
  const aim = Math.atan2(mouseWorld().y - (p.y - 40), mouseWorld().x - p.x);
  const dmg = state.upgrades.sword ? 2 : 1;
  for (const s of [...state.slimes, ...state.wolves]) {
    if (!s.alive) continue;
    const d = Math.hypot(s.x - p.x, s.y - p.y);
    const ang = Math.atan2(s.y - (p.y - 30), s.x - p.x);
    let diff = Math.abs(ang - aim); if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (d < 118 && diff < 1.25) {
      s.hp -= dmg; s.hurt = 0.25; s.vx = Math.cos(ang) * 260; s.vy = Math.sin(ang) * 260;
      sfx.hit(); burst(s.x, s.y - 22, '#8affc1', 12, 110);
      if (s.hp <= 0) {
        const isWolf = state.wolves.includes(s);
        s.alive = false; state.coins += isWolf ? 18 : 6;
        floater(s.x, s.y - 60, `+${isWolf ? 18 : 6} gold`, '#ffe08a');
        burst(s.x, s.y - 20, isWolf ? '#aab4c8' : '#69d98c', 30, 170);
        if (isWolf) { state.counts.wolves += 1; unlock('wolfbane'); announce('Wolf defeated. Plus 18 gold.'); }
        if (state.coins >= 100) unlock('rich');
        setTimeout(() => { s.alive = true; s.hp = isWolf ? 5 : 3; s.x = s.homeX; s.y = s.homeY; }, 45000);
      }
    }
  }
}

function mouseWorld() {
  return {
    x: state.cam.x + (mouse.x - W / 2) / state.cam.zoom,
    y: state.cam.y + (mouse.y - H / 2) / state.cam.zoom,
  };
}

function update(dt) {
  state.time += dt;
  state.dayT = (state.dayT + dt / 260) % 1;
  if (state.banner.t > 0) state.banner.t -= dt;
  state.hurtCd = Math.max(0, state.hurtCd - dt);
  state.swing = Math.max(0, state.swing - dt);
  state.swingCd = Math.max(0, state.swingCd - dt);
  updateMelody(dt, state.mode === 'play');
  if (state.mode !== 'play') { updateAmbient(dt); return; }

  const p = state.player;
  let dx = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
  let dy = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
  if (!dx && !dy && state.moveTarget) {
    const tx = state.moveTarget.x - p.x, ty = state.moveTarget.y - p.y;
    if (Math.hypot(tx, ty) < 16) state.moveTarget = null;
    else { dx = tx; dy = ty; }
  } else if (dx || dy) state.moveTarget = null;
  const len = Math.hypot(dx, dy) || 1;
  const sprinting = (keys.has('shift')) && state.stamina > 0.02 && (dx || dy);
  const base = (state.mounted ? 335 : 218) * (state.upgrades.boots && !state.mounted ? 1.18 : 1);
  const speed = base * (sprinting ? 1.55 : 1);
  state.stamina = clamp(state.stamina + (sprinting ? -dt * 0.32 : dt * 0.22), 0, 1);
  p.moving = !!(dx || dy);
  const wantVx = (dx / len) * (p.moving ? speed : 0);
  const wantVy = (dy / len) * (p.moving ? speed : 0);
  if (state.mounted) {
    // Riding has weight: the horse accelerates and coasts instead of stopping dead.
    const grip = 1 - Math.pow(keys.has(' ') ? 0.000001 : 0.02, dt);
    p.vx = lerp(p.vx, keys.has(' ') ? 0 : wantVx, grip);
    p.vy = lerp(p.vy, keys.has(' ') ? 0 : wantVy, grip);
    p.moving = Math.hypot(p.vx, p.vy) > 24;
  } else { p.vx = wantVx; p.vy = wantVy; }
  p.x = clamp(p.x + p.vx * dt, 60, WORLD.width - 60);
  p.y = clamp(p.y + p.vy * dt, 90, WORLD.height - 50);
  // houses are solid: push the player out along the smallest penetration axis
  for (const h of HOUSES) {
    const hw = h.w / 2 + 14, hh = h.h / 2 + 10;
    const dxh = p.x - h.x, dyh = p.y - (h.y + 6);
    if (Math.abs(dxh) < hw && Math.abs(dyh) < hh) {
      if (hw - Math.abs(dxh) < hh - Math.abs(dyh)) p.x = h.x + Math.sign(dxh || 1) * hw;
      else p.y = h.y + 6 + Math.sign(dyh || 1) * hh;
    }
  }
  if (dx) p.face = dx > 0 ? 1 : -1;
  if (p.moving) {
    p.walk += dt * (state.mounted ? 11 : 9.5);
    if (state.mounted) {
      state.horse.gallop += dt * (sprinting ? 13 : 9.5);
      if (Math.random() < dt * 9) state.particles.push({ x: p.x - p.face * 34, y: p.y + 4, vx: -p.vx * 0.22, vy: -24 - Math.random() * 30, t: 0.7, color: 'rgba(232,212,154,0.85)', r: 3.6 });
    }
  }
  if (!state.mounted) {
    // the horse grazes nearby and trots after you at a distance
    const hx = p.x - 120 * p.face, hy = p.y + 46;
    const d = Math.hypot(hx - state.horse.x, hy - state.horse.y);
    if (d > 210) {
      state.horse.x += ((hx - state.horse.x) / d) * 265 * dt;
      state.horse.y += ((hy - state.horse.y) / d) * 265 * dt;
      state.horse.face = hx >= state.horse.x ? 1 : -1;
      state.horse.gallop += dt * 10;
    }
  } else { state.horse.x = p.x; state.horse.y = p.y; state.horse.face = p.face; }

  // collectibles
  for (const s of SHARDS) {
    if (!s.taken && Math.hypot(s.x - p.x, s.y - p.y) < 52) {
      s.taken = true; state.counts.shards += 1; sfx.pickup();
      floater(s.x, s.y - 56, `✦ Star shard ${state.counts.shards}/5`);
      burst(s.x, s.y - 24, '#ffd166', 24, 140);
      completeQuestIfReady();
    }
  }
  for (const s of HERBS) {
    if (!s.taken && Math.hypot(s.x - p.x, s.y - p.y) < 52) {
      s.taken = true; state.counts.herbs += 1; sfx.pickup();
      floater(s.x, s.y - 56, `❀ Moon herb ${state.counts.herbs}/4`, '#9ad1ff');
      burst(s.x, s.y - 24, '#9ad1ff', 24, 140);
      completeQuestIfReady();
    }
  }
  // reach objectives (beacons and shrine light themselves when you arrive on their quest)
  const q = QUESTS[state.quest];
  if (q && q.reach) {
    const t = q.target();
    if (Math.hypot(t.x - p.x, t.y - p.y) < q.reach && !state.counts[q.key]) {
      state.counts[q.key] = 1;
      sfx.beacon();
      burst(t.x, t.y - 90, '#ffd166', 60, 240);
      completeQuestIfReady();
    }
  }
  // slimes
  const dmg = state.upgrades.sword ? 2 : 1;
  for (const s of [...state.slimes, ...state.wolves]) {
    if (!s.alive) continue;
    s.hurt = Math.max(0, s.hurt - dt);
    const d = Math.hypot(p.x - s.x, p.y - s.y);
    let mx = 0, my = 0;
    if (d < 300 && d > 44) { mx = ((p.x - s.x) / d) * 92; my = ((p.y - s.y) / d) * 92; }
    else if (d >= 300) {
      const hd = Math.hypot(s.homeX - s.x, s.homeY - s.y);
      if (hd > 30) { mx = ((s.homeX - s.x) / hd) * 46; my = ((s.homeY - s.y) / hd) * 46; }
    }
    s.x += (mx + s.vx) * dt; s.y += (my + s.vy) * dt;
    s.vx *= Math.pow(0.0018, dt); s.vy *= Math.pow(0.0018, dt);
    if (d < 48 && state.hurtCd <= 0) {
      state.hp -= 1; state.hurtCd = 1.1; sfx.hurt();
      burst(p.x, p.y - 44, '#ff6b8a', 18, 150);
      floater(p.x, p.y - 104, 'Ouch! −1 ♥', '#ff8fab');
      if (state.hp <= 0) {
        state.hp = state.maxHp; p.x = 620; p.y = 1120; p.vx = 0; p.vy = 0;
        state.mounted = false; state.moveTarget = null; state.dialogue = null;
        state.horse.x = 700; state.horse.y = 1170; state.horse.face = -1;
        state.cam.x = p.x; state.cam.y = p.y;
        banner('You wake in Ember Village', 'Mira patched you up. The route still glows gold.', 3.6);
      }
    }
  }
  if (state.fishing) {
    const f = state.fishing;
    f.pos += f.dir * f.speed * dt;
    if (f.pos > 1) { f.pos = 1; f.dir = -1; }
    if (f.pos < 0) { f.pos = 0; f.dir = 1; }
    if (p.moving) state.fishing = null; // walking away reels in
  }
  if (state.toast && state.toast.t > 0) state.toast.t -= dt;
  for (const b of BUSHES) {
    if (b.berries < 3) { b.regrow -= dt; if (b.regrow <= 0) { b.berries += 1; b.regrow = 50; } }
  }
  // wolves hunt in the open: faster than slimes, circle before lunging
  for (const w of state.wolves) {
    if (!w.alive) continue;
    w.hurt = Math.max(0, w.hurt - dt);
    const d = Math.hypot(p.x - w.x, p.y - w.y);
    let mx = 0, my = 0;
    if (d < 380 && d > 46) {
      const sp = d < 170 ? 168 : 128;
      mx = ((p.x - w.x) / d) * sp; my = ((p.y - w.y) / d) * sp;
      if (d < 150) { mx += (-(p.y - w.y) / d) * 60; my += ((p.x - w.x) / d) * 60; } // strafe
      w.face = p.x >= w.x ? 1 : -1;
    } else if (d >= 380) {
      const hd = Math.hypot(w.homeX - w.x, w.homeY - w.y);
      if (hd > 40) { mx = ((w.homeX - w.x) / hd) * 60; my = ((w.homeY - w.y) / hd) * 60; w.face = mx >= 0 ? 1 : -1; }
    }
    w.x += (mx + w.vx) * dt; w.y += (my + w.vy) * dt;
    w.vx *= Math.pow(0.0018, dt); w.vy *= Math.pow(0.0018, dt);
    if (d < 50 && state.hurtCd <= 0 && !state.mounted) {
      state.hp -= 1; state.hurtCd = 1.2; sfx.hurt();
      burst(p.x, p.y - 44, '#ff6b8a', 18, 150);
      floater(p.x, p.y - 104, 'Wolf bite! −1 ♥', '#ff8fab');
      if (state.hp <= 0) {
        state.hp = state.maxHp; p.x = 620; p.y = 1120; p.vx = 0; p.vy = 0;
        state.mounted = false; state.moveTarget = null; state.dialogue = null; state.fishing = null;
        state.horse.x = 700; state.horse.y = 1170; state.horse.face = -1;
        state.cam.x = p.x; state.cam.y = p.y;
        banner('You wake in Ember Village', 'Mira patched you up. Wolves fear a lit beacon road.', 3.6);
      }
    }
  }
  // region banner
  for (const r of REGION_NAMES) {
    if (Math.hypot(r.x - p.x, r.y - p.y) < r.r) {
      if (state.region !== r.name) { state.region = r.name; banner(r.name, '', 2.6); }
      break;
    }
  }
  updateAmbient(dt);
  // camera follows with a look-ahead toward the objective
  const target = questTarget();
  const lookX = target ? clamp((target.x - p.x) * 0.07, -90, 90) : 0;
  const lookY = target ? clamp((target.y - p.y) * 0.07, -64, 64) : 0;
  state.cam.x = lerp(state.cam.x, p.x + lookX, 1 - Math.pow(0.0016, dt));
  state.cam.y = lerp(state.cam.y, p.y + lookY - 30, 1 - Math.pow(0.0016, dt));
}

function updateAmbient(dt) {
  for (const pt of state.particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 190 * dt; pt.t -= dt; }
  state.particles = state.particles.filter((pt) => pt.t > 0);
  for (const f of state.floaters) { f.y -= 34 * dt; f.t -= dt; }
  state.floaters = state.floaters.filter((f) => f.t > 0);
  if (Math.random() < dt * 0.24 && state.birds.length < 7) {
    state.birds.push({ x: state.cam.x - 900, y: state.cam.y - 320 + Math.random() * 260, v: 62 + Math.random() * 40, phase: Math.random() * 9 });
  }
  for (const b of state.birds) b.x += b.v * dt;
  state.birds = state.birds.filter((b) => b.x < state.cam.x + 1100);
}

function skyTint() {
  // dayT: 0.3 morning gold, 0.5 noon, 0.78 dusk rose, 0.95 night blue
  const t = state.dayT;
  const stops = [
    [0.0, 'rgba(255,170,110,0.20)'], [0.3, 'rgba(255,205,130,0.10)'], [0.5, 'rgba(255,255,255,0)'],
    [0.74, 'rgba(255,140,110,0.20)'], [0.88, 'rgba(70,70,150,0.30)'], [1.0, 'rgba(255,170,110,0.20)'],
  ];
  for (let i = 0; i < stops.length - 1; i++) {
    if (t >= stops[i][0] && t <= stops[i + 1][0]) return stops[i][1];
  }
  return 'rgba(0,0,0,0)';
}

function drawRouteGuide(target) {
  if (!target || state.mode !== 'play') return;
  const p = state.player;
  const d = Math.hypot(target.x - p.x, target.y - p.y);
  if (d < 130) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,190,70,0.28)'; ctx.lineWidth = 15; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(p.x, p.y - 8);
  ctx.quadraticCurveTo((p.x + target.x) / 2, Math.min(p.y, target.y) - 46, target.x, target.y - 8); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,214,110,0.98)'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.setLineDash([1, 19]); ctx.lineDashOffset = -state.time * 72;
  ctx.beginPath(); ctx.moveTo(p.x, p.y - 8);
  ctx.quadraticCurveTo((p.x + target.x) / 2, Math.min(p.y, target.y) - 46, target.x, target.y - 8);
  ctx.stroke(); ctx.setLineDash([]);
  // beacon of light at the objective
  const pulse = 1 + Math.sin(state.time * 3.6) * 0.16;
  const beam = ctx.createLinearGradient(0, target.y - 360, 0, target.y);
  beam.addColorStop(0, 'rgba(255,215,110,0)'); beam.addColorStop(1, 'rgba(255,215,110,0.78)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(target.x - 26 * pulse, target.y); ctx.lineTo(target.x - 10, target.y - 360);
  ctx.lineTo(target.x + 10, target.y - 360); ctx.lineTo(target.x + 26 * pulse, target.y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(target.x, target.y, 44 * pulse, 15 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffd166'; ctx.font = '900 30px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('!', target.x, target.y - 118 + Math.sin(state.time * 3.2) * 7);
  ctx.font = '700 15px system-ui';
  const label = `${target.label} · ${Math.round(d / 10)}m`;
  const w = ctx.measureText(label).width + 20;
  ctx.fillStyle = 'rgba(16,26,42,0.72)'; roundRect(ctx, target.x - w / 2, target.y - 106, w, 25, 12); ctx.fill();
  ctx.fillStyle = '#ffe9bd'; ctx.fillText(label, target.x, target.y - 88);
  ctx.restore();
}

function draw() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const zoom = state.cam.zoom;
  const view = {
    x: state.cam.x - W / 2 / zoom, y: state.cam.y - H / 2 / zoom,
    w: W / zoom, h: H / zoom,
  };
  ctx.fillStyle = '#5d7d4e'; ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2, H / 2); ctx.scale(zoom, zoom); ctx.translate(-state.cam.x, -state.cam.y);
  drawTerrain(ctx, view, state.time);
  drawCloudShadows(ctx, view, state.time);
  const target = questTarget();
  drawRouteGuide(target);

  // y-sorted world objects so the character walks behind roofs and canopies
  const drawables = [];
  const inView = (x, y, m = 340) => x > view.x - m && x < view.x + view.w + m && y > view.y - m && y < view.y + view.h + m;
  for (const t of TREES) if (inView(t.x, t.y)) drawables.push({ y: t.y, fn: () => drawTree(ctx, t, state.time) });
  for (const r of ROCKS) if (inView(r.x, r.y, 90)) drawables.push({ y: r.y, fn: () => drawRock(ctx, r) });
  for (const h of HOUSES) if (inView(h.x, h.y)) drawables.push({ y: h.y + h.h / 2, fn: () => drawHouse(ctx, h, state.time) });
  for (const lm of LANDMARKS) if (inView(lm.x, lm.y, 560)) drawables.push({ y: lm.y + 60, fn: () => { drawLandmark(ctx, lm, state, state.time); if (Math.hypot(lm.x - state.player.x, lm.y - state.player.y) < 620) landmarkLabel(ctx, lm); } });
  for (const npc of NPCS) if (inView(npc.x, npc.y)) drawables.push({ y: npc.y, fn: () => drawNpc(ctx, npc, state.time, Math.hypot(npc.x - state.player.x, npc.y - state.player.y) < 340) });
  for (const s of SHARDS) if (!s.taken && inView(s.x, s.y)) drawables.push({ y: s.y, fn: () => drawCollectible(ctx, s.x, s.y, 'shard', state.time, s.id * 1.3) });
  for (const s of HERBS) if (!s.taken && inView(s.x, s.y)) drawables.push({ y: s.y, fn: () => drawCollectible(ctx, s.x, s.y, 'herb', state.time, s.id * 1.7) });
  for (const s of state.slimes) if (s.alive && inView(s.x, s.y)) drawables.push({ y: s.y, fn: () => drawSlime(ctx, s, state.time) });
  for (const c of CHESTS) if (inView(c.x, c.y)) drawables.push({ y: c.y, fn: () => drawChest(ctx, c, state.time) });
  for (const b of BUSHES) if (inView(b.x, b.y)) drawables.push({ y: b.y, fn: () => drawBush(ctx, b, state.time) });
  for (const f of FISH_SPOTS) if (inView(f.x, f.y)) drawables.push({ y: f.y - 4, fn: () => drawFishSpot(ctx, f, state.time) });
  for (const st of STALLS) if (inView(st.x, st.y)) drawables.push({ y: st.y + 20, fn: () => drawStall(ctx, st, state.time) });
  for (const l of LAMPS) if (inView(l.x, l.y)) drawables.push({ y: l.y, fn: () => drawLamp(ctx, l, state.time) });
  for (const w of state.wolves) if (w.alive && inView(w.x, w.y)) drawables.push({ y: w.y, fn: () => drawWolf(ctx, w, state.time) });
  if (!state.mounted) drawables.push({ y: state.horse.y, fn: () => drawHorse(ctx, state.horse.x, state.horse.y, state.horse.face, state.horse.gallop, state.time) });
  drawables.push({
    y: state.player.y + 2,
    fn: () => {
      const p = state.player;
      if (state.mounted) {
        drawHorse(ctx, p.x, p.y, p.face, state.horse.gallop, state.time);
        drawPerson(ctx, p.x - 2 * p.face, p.y - 62, { color: '#2e7d8c', scarf: '#ff8fab', face: p.face, walk: state.horse.gallop * 0.55, scale: 0.98 });
      } else {
        drawPerson(ctx, p.x, p.y, { color: '#2e7d8c', scarf: '#ff8fab', face: p.face, walk: p.moving ? p.walk : state.time * 0.001, scale: 1.06 });
      }
      if (state.swing > 0) {
        const aim = Math.atan2(mouseWorld().y - (p.y - 40), mouseWorld().x - p.x);
        const sweep = 1 - state.swing / 0.24;
        ctx.save(); ctx.translate(p.x, p.y - 42); ctx.rotate(aim - 1.1 + sweep * 2.2);
        ctx.strokeStyle = 'rgba(230,245,255,0.9)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(74, 0); ctx.stroke();
        ctx.strokeStyle = 'rgba(160,220,255,0.4)'; ctx.lineWidth = 16;
        ctx.beginPath(); ctx.arc(0, 0, 62, -0.55, 0.1); ctx.stroke();
        ctx.restore();
      }
      if (state.hurtCd > 0.75) {
        ctx.strokeStyle = 'rgba(255,107,138,0.85)'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(p.x, p.y - 44, 40, 0, Math.PI * 2); ctx.stroke();
      }
    },
  });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.fn();

  // particles, floaters, birds, fireflies
  for (const pt of state.particles) {
    ctx.globalAlpha = clamp(pt.t, 0, 1); ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.font = '800 17px system-ui'; ctx.textAlign = 'center';
  for (const f of state.floaters) {
    ctx.globalAlpha = clamp(f.t, 0, 1);
    ctx.fillStyle = 'rgba(16,26,42,0.72)';
    const w = ctx.measureText(f.text).width + 20;
    roundRect(ctx, f.x - w / 2, f.y - 21, w, 28, 14); ctx.fill();
    ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(40,50,70,0.8)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  for (const b of state.birds) {
    const flap = Math.sin(state.time * 9 + b.phase) * 6;
    ctx.beginPath();
    ctx.moveTo(b.x - 13, b.y + flap); ctx.quadraticCurveTo(b.x - 4, b.y - 5, b.x, b.y);
    ctx.quadraticCurveTo(b.x + 4, b.y - 5, b.x + 13, b.y + flap); ctx.stroke();
  }
  if (state.dayT <= 0.72) {
    for (let i = 0; i < 22; i++) {
      const drift = (state.time * (14 + (i % 5) * 4) + i * 173) % (view.w + 160);
      const x = view.x - 80 + drift;
      const y = view.y + ((i * 211) % Math.max(1, view.h)) + Math.sin(state.time * 1.3 + i * 2.2) * 22;
      ctx.save(); ctx.translate(x, y); ctx.rotate(state.time * 1.6 + i);
      ctx.globalAlpha = 0.34;
      ctx.fillStyle = i % 3 ? '#ffb7cd' : '#fff3f8';
      ctx.beginPath(); ctx.ellipse(0, 0, 6, 3.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
  if (state.dayT > 0.72) {
    for (let i = 0; i < 46; i++) {
      const x = view.x + ((i * 271 + Math.sin(state.time * 0.7 + i) * 60 + WORLD.width) % Math.max(1, view.w));
      const y = view.y + ((i * 167 + Math.cos(state.time * 0.9 + i * 2) * 40 + WORLD.height) % Math.max(1, view.h));
      ctx.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(state.time * 2 + i * 1.7));
      ctx.fillStyle = '#ffe9a3'; ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // sky tint and vignette
  ctx.fillStyle = skyTint(); ctx.fillRect(0, 0, W, H);
  const vig = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.78);
  vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(10,16,30,0.44)');
  ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);

  if (state.mode === 'title') { titleButton = drawTitle(ctx, W, H, state.time); return; }
  const progress = questProgress(state);
  drawQuestPanel(ctx, state, progress, target ? Math.hypot(target.x - state.player.x, target.y - state.player.y) : null);
  const mapW = state.mapOpen ? Math.min(800, W - 220) : 202;
  const mapH = mapW * (WORLD.height / WORLD.width);
  const box = state.mapOpen
    ? { x: (W - mapW) / 2, y: (H - mapH) / 2 + 16, w: mapW, h: mapH }
    : { x: W - mapW - 28, y: 52, w: mapW, h: mapH };
  if (state.mapOpen) { ctx.fillStyle = 'rgba(8,14,26,0.62)'; ctx.fillRect(0, 0, W, H); }
  drawMap(ctx, state, box, { full: state.mapOpen, target, time: state.time });
  const heading = (state.player.vx || state.player.vy)
    ? Math.atan2(state.player.vy, state.player.vx) : -Math.PI / 2;
  const targetAngle = target ? Math.atan2(target.y - state.player.y, target.x - state.player.x) : null;
  if (!state.mapOpen) drawCompass(ctx, W, heading, targetAngle);
  drawStatus(ctx, W, H, state);
  if (state.mode === 'play' && !state.mapOpen && !state.dialogue) {
    const chest = nearestChest();
    const npc = NPCS.find((n) => Math.hypot(n.x - state.player.x, n.y - state.player.y) < 86);
    const spot = FISH_SPOTS.find((f) => Math.hypot(f.x - state.player.x, f.y - state.player.y) < 120);
    const bush = BUSHES.find((b) => b.berries > 0 && Math.hypot(b.x - state.player.x, b.y - state.player.y) < 78);
    const stall = STALLS.find((st) => Math.hypot(st.x - state.player.x, st.y - state.player.y) < 110);
    drawInteractHint(ctx, W, H,
      state.fishing ? 'E — strike when in the green!'
        : chest ? 'E — open treasure chest'
        : spot && !state.mounted ? `E — fish at ${spot.name}`
        : bush && !state.mounted ? 'E — gather berries'
        : stall ? 'B — open the market'
        : state.mounted ? 'E — dismount'
        : npc ? `E — talk to ${npc.name}`
        : null);
  }
  drawBanner(ctx, W, state.banner);
  drawAchievements(ctx, W, state);
  drawFishing(ctx, W, H, state.fishing);
  drawShop(ctx, W, H, state, SHOP);
  drawDialogue(ctx, W, H, state.dialogue);
  if (state.mode === 'victory') drawVictory(ctx, W, H, state.time);
  if (state.paused) {
    ctx.fillStyle = 'rgba(8,14,26,0.55)'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffd166';
    ctx.font = '700 44px Georgia, serif'; ctx.fillText('Paused', W / 2, H / 2 - 8);
    ctx.fillStyle = '#eaf3ff'; ctx.font = '600 16px system-ui';
    ctx.fillText('Esc to resume · WASD move · E talk / mount · M map', W / 2, H / 2 + 30);
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotName && !state.paused) update(dt);
  else state.time += dt;
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function startGame() {
  if (state.mode !== 'title') return;
  ensureAudio();
  state.mode = 'play';
  banner('Ember Village', 'Collect the 5 star shards — follow the gold route on your map.', 4.4);
}
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  keys.add(k);
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  ensureAudio();
  if (state.mode === 'title' && (k === 'enter' || k === ' ')) startGame();
  else if (state.mode === 'victory' && k === 'enter') { state.mode = 'play'; }
  else if (state.mode === 'play') {
    if (k === 'e' && !state.shopOpen) interact();
    if (k === 'b') {
      const stall = STALLS.find((st) => Math.hypot(st.x - state.player.x, st.y - state.player.y) < 130);
      if (stall || state.shopOpen) { state.shopOpen = !state.shopOpen; if (state.shopOpen) announce('Market open. Press 1 to 4 to buy, B to close.'); }
      else floater(state.player.x, state.player.y - 104, 'Find a market stall to shop (B)', '#eaf3ff');
    }
    if (state.shopOpen && ['1', '2', '3', '4'].includes(k)) {
      const item = SHOP[Number(k) - 1];
      if (item.id !== 'snack' && state.upgrades[item.id]) floater(state.player.x, state.player.y - 104, 'Already owned', '#eaf3ff');
      else if (state.coins < item.price) { floater(state.player.x, state.player.y - 104, 'Not enough gold', '#ff8fab'); announce('Not enough gold.'); }
      else {
        state.coins -= item.price;
        if (item.id === 'snack') state.hp = Math.min(state.maxHp, state.hp + 2);
        else {
          state.upgrades[item.id] = true;
          if (item.id === 'armor') { state.maxHp += 2; state.hp = state.maxHp; }
          unlock('shopper');
        }
        sfx.quest(); burst(state.player.x, state.player.y - 60, '#ffd166', 28, 160);
        floater(state.player.x, state.player.y - 110, `🛒 ${item.name}!`, '#ffe08a');
        announce(`Bought ${item.name}. ${state.coins} gold left.`);
      }
    }
    if (k === ' ' && !state.mounted) swingSword();
    if (k === 'm') state.mapOpen = !state.mapOpen;
    if (k === 'n') { state.muted = toggleMute(); floater(state.player.x, state.player.y - 110, state.muted ? 'Sound off' : 'Sound on', '#eaf3ff'); }
    if (k === 'escape') {
      if (state.shopOpen) state.shopOpen = false;
      else if (state.mapOpen || state.dialogue) { state.mapOpen = false; state.dialogue = null; }
      else state.paused = !state.paused;
    }
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
window.addEventListener('blur', () => { keys.clear(); mouse.down = false; });
canvas.addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
canvas.addEventListener('mousedown', (e) => {
  ensureAudio();
  mouse.x = e.clientX; mouse.y = e.clientY; mouse.down = true;
  if (state.mode === 'title') {
    if (titleButton && e.clientX >= titleButton.x && e.clientX <= titleButton.x + titleButton.w
      && e.clientY >= titleButton.y && e.clientY <= titleButton.y + titleButton.h) startGame();
    return;
  }
  if (state.mode === 'victory') { state.mode = 'play'; return; }
  if (e.button === 0) {
    const mw = mouseWorld();
    const nearSlime = state.slimes.some((s) => s.alive && Math.hypot(s.x - state.player.x, s.y - state.player.y) < 150);
    if (nearSlime || e.shiftKey) swingSword();
    else state.moveTarget = { x: clamp(mw.x, 60, WORLD.width - 60), y: clamp(mw.y, 90, WORLD.height - 50) };
  }
});
window.addEventListener('mouseup', () => { mouse.down = false; });
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  state.cam.zoom = clamp(state.cam.zoom * (e.deltaY < 0 ? 1.1 : 0.9), 0.52, 1.5);
}, { passive: false });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
