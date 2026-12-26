// Heads-up display: quest panel, minimap with the gold route, compass and status bars.
// The map is drawn from the same roads and landmarks as the world, so it always matches.
import { WORLD, ROADS, RIVER, LANDMARKS, CHESTS } from './world.js';
import { QUESTS } from './quests.js';
import { roundRect, clamp } from './render.js';

const TAU = Math.PI * 2;

function panel(ctx, x, y, w, h, alpha = 0.78) {
  ctx.fillStyle = `rgba(16,26,42,${alpha})`;
  roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.55)'; ctx.lineWidth = 2; ctx.stroke();
}

export function drawQuestPanel(ctx, state, progress, targetDist = null) {
  const x = 16, y = 16, w = 302, h = progress && progress.need > 1 ? 142 : progress ? 128 : 92;
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166'; ctx.font = '800 13px system-ui, sans-serif';
  ctx.fillText(progress ? `✦ QUEST ${state.quest + 1} / ${QUESTS.length}` : '✦ QUEST COMPLETE', x + 18, y + 28);
  ctx.fillStyle = '#ffffff'; ctx.font = '700 21px Georgia, serif';
  ctx.fillText(progress ? progress.quest.title : 'Emberfall Vale is saved!', x + 16, y + 54);
  ctx.fillStyle = '#d7e6f5'; ctx.font = '500 14.5px system-ui, sans-serif';
  const text = progress ? progress.quest.task : 'Free roam: visit every landmark, ride the coast road.';
  wrapText(ctx, text, x + 16, y + 76, w - 32, 18, 2);
  if (progress && targetDist !== null) { ctx.fillStyle = '#ffd166'; ctx.font = '800 12.5px system-ui'; ctx.fillText(`◆ ${Math.round(targetDist / 10)}m to objective`, x + 16, y + h - 12); }
  if (progress && progress.need > 1) {
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; roundRect(ctx, x + 16, y + h - 38, w - 92, 9, 5); ctx.fill();
    ctx.fillStyle = '#ffd166';
    roundRect(ctx, x + 16, y + h - 38, (w - 92) * (progress.have / progress.need), 9, 5); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 14px system-ui';
    ctx.fillText(`${progress.have} / ${progress.need}`, x + w - 54, y + h - 29);
  }
}

function wrapText(ctx, text, x, y, maxW, lineH, maxLines) {
  const words = text.split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > maxW && line) {
      ctx.fillText(line, x, y + lines * lineH); lines++;
      if (lines >= maxLines) return;
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineH);
}

function mapPoint(x, y, box) {
  return [box.x + (x / WORLD.width) * box.w, box.y + (y / WORLD.height) * box.h];
}

export function drawMap(ctx, state, box, opts = {}) {
  const { full = false, target = null, time = 0 } = opts;
  panel(ctx, box.x - 10, box.y - 34, box.w + 20, box.h + 46, full ? 0.92 : 0.82);
  ctx.fillStyle = '#ffd166'; ctx.font = '800 13px system-ui'; ctx.textAlign = 'left';
  ctx.fillText(full ? '🗺  MAP OF EMBERFALL VALE' : '🗺 MAP', box.x + 2, box.y - 14);
  if (!full) {
    ctx.fillStyle = '#d7e6f5'; ctx.font = '600 11px system-ui'; ctx.textAlign = 'right';
    ctx.fillText('M = full map', box.x + box.w, box.y - 14);
  }
  ctx.save();
  roundRect(ctx, box.x, box.y, box.w, box.h, 12); ctx.clip();
  const g = ctx.createLinearGradient(0, box.y, 0, box.y + box.h);
  g.addColorStop(0, '#7d9b6a'); g.addColorStop(1, '#b3ac68');
  ctx.fillStyle = g; ctx.fillRect(box.x, box.y, box.w, box.h);
  ctx.fillStyle = '#3d84b8';
  ctx.beginPath(); ctx.moveTo(box.x, box.y);
  for (let i = 0; i <= 10; i++) {
    const wy = (i / 10) * WORLD.height;
    const [px, py] = mapPoint(215 + Math.sin(wy * 0.008 + 1.4) * 55, wy, box);
    ctx.lineTo(px, py);
  }
  ctx.lineTo(box.x, box.y + box.h); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#5fb2d4'; ctx.lineWidth = Math.max(3, box.w * 0.02); ctx.lineCap = 'round';
  ctx.beginPath();
  RIVER.forEach(([x, y], i) => { const [px, py] = mapPoint(x, y, box); if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
  ctx.stroke();
  ctx.fillStyle = '#8b93ad';
  for (let i = 0; i < 13; i++) {
    const [px, py] = mapPoint(220 + i * 190, 110, box);
    const s = box.w * 0.028;
    ctx.beginPath(); ctx.moveTo(px - s, py + s * 0.7); ctx.lineTo(px, py - s * 0.8); ctx.lineTo(px + s, py + s * 0.7); ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = '#e8cf96'; ctx.lineWidth = Math.max(2.4, box.w * 0.011);
  for (const road of ROADS) {
    ctx.beginPath();
    road.forEach(([x, y], i) => { const [px, py] = mapPoint(x, y, box); if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
    ctx.stroke();
  }
  // gold quest route: dashed line from the player to the objective
  if (target) {
    const [px, py] = mapPoint(state.player.x, state.player.y, box);
    const [tx, ty] = mapPoint(target.x, target.y, box);
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = full ? 5 : Math.max(3, box.w * 0.013);
    ctx.setLineDash([9, 7]); ctx.lineDashOffset = -time * 26;
    ctx.beginPath(); ctx.moveTo(px, py);
    ctx.quadraticCurveTo((px + tx) / 2, Math.min(py, ty) - box.h * 0.08, tx, ty); ctx.stroke();
    ctx.setLineDash([]);
    const pulse = 1 + Math.sin(time * 4.4) * 0.22;
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(tx, ty, 10 * pulse * (full ? 1.5 : 1), 0, TAU); ctx.fill();
    ctx.fillStyle = '#7a4a00'; ctx.font = `900 ${full ? 19 : 13}px system-ui`; ctx.textAlign = 'center';
    ctx.fillText('!', tx, ty + (full ? 7 : 5));
  }
  for (const lm of LANDMARKS) {
    const [px, py] = mapPoint(lm.x, lm.y, box);
    ctx.fillStyle = 'rgba(16,26,42,0.85)';
    ctx.beginPath(); ctx.arc(px, py, full ? 13 : 9, 0, TAU); ctx.fill();
    ctx.strokeStyle = lm.color; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = lm.color; ctx.font = `${full ? 14 : 10}px system-ui`; ctx.textAlign = 'center';
    ctx.fillText(lm.icon, px, py + (full ? 5 : 3.5));
    if (full) {
      ctx.font = '700 14px Georgia, serif';
      ctx.fillStyle = 'rgba(16,26,42,0.75)';
      const w = ctx.measureText(lm.name).width + 14;
      roundRect(ctx, px - w / 2, py + 15, w, 21, 10); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillText(lm.name, px, py + 30);
    }
  }
  for (const chest of CHESTS) {
    const [cx, cy] = mapPoint(chest.x, chest.y, box);
    ctx.fillStyle = chest.opened ? 'rgba(160,160,160,0.8)' : '#ffd166';
    ctx.strokeStyle = 'rgba(90,55,0,0.9)'; ctx.lineWidth = 1.4;
    const cs = full ? 6 : 4;
    ctx.fillRect(cx - cs, cy - cs * 0.7, cs * 2, cs * 1.4);
    ctx.strokeRect(cx - cs, cy - cs * 0.7, cs * 2, cs * 1.4);
  }
  // player arrow
  const [px, py] = mapPoint(state.player.x, state.player.y, box);
  ctx.save(); ctx.translate(px, py); ctx.rotate(Math.atan2(state.player.vy, state.player.vx) || -Math.PI / 2);
  if (!state.player.vx && !state.player.vy) ctx.rotate(-Math.PI / 2 - Math.atan2(state.player.vy, state.player.vx));
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(-8, -7); ctx.lineTo(-4, 0); ctx.lineTo(-8, 7); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#c94f6d'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.restore();
  ctx.restore();
  if (full) {
    const lx = box.x + 14, ly = box.y + box.h - 142;
    panel(ctx, lx, ly, 196, 128, 0.88);
    ctx.fillStyle = '#ffd166'; ctx.font = '800 12px system-ui'; ctx.textAlign = 'left';
    ctx.fillText('LEGEND', lx + 14, ly + 22);
    ctx.font = '600 12.5px system-ui'; ctx.fillStyle = '#eaf3ff';
    const rows = [
      ['#ffd166', '◆  quest route & goal'],
      ['#e8cf96', '━  roads'],
      ['#5fb2d4', '━  river & sea'],
      ['#ffd166', '▬  treasure chest (E)'],
      ['#ffffff', '➤  you'],
    ];
    rows.forEach(([color, label], i) => {
      ctx.fillStyle = color;
      ctx.fillText(label.slice(0, 1), lx + 14, ly + 42 + i * 15);
      ctx.fillStyle = '#eaf3ff';
      ctx.fillText(label.slice(2), lx + 34, ly + 42 + i * 15);
    });
    ctx.fillStyle = '#9ad1ff'; ctx.font = 'italic 600 11.5px system-ui';
    ctx.fillText('M / Esc closes the map', box.x + box.w - 150, box.y - 14);
  }
  ctx.strokeStyle = 'rgba(255,209,102,0.5)'; ctx.lineWidth = 2;
  roundRect(ctx, box.x, box.y, box.w, box.h, 12); ctx.stroke();
}

export function drawCompass(ctx, w, heading, targetAngle) {
  const cx = w / 2, y = 27, width = 252;
  panel(ctx, cx - width / 2, 10, width, 34, 0.58);
  const dirs = [['N', -Math.PI / 2], ['NE', -Math.PI / 4], ['E', 0], ['SE', Math.PI / 4], ['S', Math.PI / 2], ['SW', 3 * Math.PI / 4], ['W', Math.PI], ['NW', -3 * Math.PI / 4]];
  ctx.textAlign = 'center';
  for (const [label, ang] of dirs) {
    let d = ang - heading;
    while (d > Math.PI) d -= TAU;
    while (d < -Math.PI) d += TAU;
    if (Math.abs(d) > 1.15) continue;
    const x = cx + d * 135;
    ctx.fillStyle = label === 'N' ? '#ff8a7a' : '#eaf3ff';
    ctx.font = label.length === 1 ? '800 16px system-ui' : '700 12px system-ui';
    ctx.fillText(label, x, y + 6);
  }
  if (targetAngle !== null) {
    let d = targetAngle - heading;
    while (d > Math.PI) d -= TAU;
    while (d < -Math.PI) d += TAU;
    const x = cx + clamp(d, -1.15, 1.15) * 135;
    ctx.fillStyle = '#ffd166'; ctx.font = '900 17px system-ui';
    ctx.fillText('◆', x, y + 7);
  }
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.moveTo(cx - 6, 12); ctx.lineTo(cx + 6, 12); ctx.lineTo(cx, 21); ctx.closePath(); ctx.fill();
}

export function drawStatus(ctx, w, h, state) {
  const x = 16, y = h - 84;
  panel(ctx, x, y, 304, 68, 0.72);
  ctx.textAlign = 'left';
  for (let i = 0; i < (state.maxHp || 5); i++) {
    ctx.fillStyle = i < state.hp ? '#ff6b8a' : 'rgba(255,255,255,0.22)';
    ctx.font = '21px system-ui';
    ctx.fillText('♥', x + 16 + i * 27, y + 32);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; roundRect(ctx, x + 16, y + 38, 170, 9, 5); ctx.fill();
  ctx.fillStyle = '#8affc1'; roundRect(ctx, x + 16, y + 38, 170 * clamp(state.stamina, 0, 1), 9, 5); ctx.fill();
  ctx.fillStyle = '#d7e6f5'; ctx.font = '600 11px system-ui';
  ctx.fillText(state.mounted ? '🐴 RIDING — E to dismount' : 'STAMINA · SHIFT to sprint', x + 16, y + 61);
  ctx.fillStyle = '#ffd166'; ctx.font = '800 17px system-ui';
  ctx.fillText(`✦ ${state.counts.shards}`, x + 196, y + 30);
  ctx.fillStyle = '#9ad1ff';
  ctx.fillText(`❀ ${state.counts.herbs}`, x + 240, y + 30);
  ctx.fillStyle = '#ffe08a'; ctx.font = '700 13px system-ui';
  ctx.fillText(`🪙 ${state.coins} · ▬ ${state.counts.chests || 0}/${CHESTS.length}`, x + 196, y + 54);
  // controls hint
  ctx.fillStyle = 'rgba(16,26,42,0.62)';
  const hint = 'WASD move · E interact · M map';
  ctx.font = '600 13px system-ui';
  const hw = ctx.measureText(hint).width + 28;
  roundRect(ctx, w - hw - 18, h - 48, hw, 32, 16); ctx.fill();
  ctx.fillStyle = '#eaf3ff'; ctx.textAlign = 'center';
  ctx.fillText(hint, w - hw / 2 - 18, h - 27);
}

export function drawInteractHint(ctx, w, h, hint) {
  if (!hint) return;
  ctx.font = '800 15px system-ui'; ctx.textAlign = 'center';
  const hw = ctx.measureText(hint).width + 44;
  ctx.fillStyle = 'rgba(16,26,42,0.85)';
  roundRect(ctx, w / 2 - hw / 2, h - 150, hw, 36, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.8)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffe9bd';
  ctx.fillText(hint, w / 2, h - 127);
}

export function drawBanner(ctx, w, banner) {
  if (!banner || banner.t <= 0) return;
  const alpha = clamp(Math.min(banner.t / 0.5, 1), 0, 1);
  ctx.save(); ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(16,26,42,0.42)';
  ctx.font = '700 23px Georgia, serif';
  const tw = Math.max(ctx.measureText(banner.title).width, 190);
  roundRect(ctx, w / 2 - tw / 2 - 26, 56, tw + 52, banner.sub ? 58 : 42, 14); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.fillText(banner.title, w / 2, 86);
  if (banner.sub) {
    ctx.fillStyle = '#eaf3ff'; ctx.font = '500 12.5px system-ui';
    ctx.fillText(banner.sub, w / 2, 105);
  }
  ctx.restore();
}

export function drawDialogue(ctx, w, h, dialogue) {
  if (!dialogue) return;
  const bw = Math.min(680, w - 60), x = (w - bw) / 2, y = h - 196;
  panel(ctx, x, y, bw, 88, 0.9);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166'; ctx.font = '800 15px system-ui';
  ctx.fillText(dialogue.name, x + 22, y + 30);
  ctx.fillStyle = '#ffffff'; ctx.font = '500 16.5px Georgia, serif';
  wrapText(ctx, dialogue.line, x + 22, y + 56, bw - 44, 21, 2);
}

export function drawTitle(ctx, w, h, time) {
  ctx.fillStyle = 'rgba(10,18,34,0.42)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166'; ctx.font = '800 15px system-ui';
  ctx.fillText('✦  A N   O P E N   W O R L D   A D V E N T U R E  ✦', w / 2, h * 0.24);
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 5;
  ctx.fillStyle = '#ffffff'; ctx.font = '700 84px Georgia, serif';
  ctx.fillText('Emberfall Vale', w / 2, h * 0.24 + 88);
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.fillStyle = '#ffe9bd'; ctx.font = 'italic 500 20px Georgia, serif';
  ctx.fillText('Cross the vale on foot or by horse. Follow the gold route. Relight every beacon.', w / 2, h * 0.24 + 128);
  const bw = 270, bh = 58, bx = w / 2 - bw / 2, by = h * 0.24 + 162;
  const pulse = 1 + Math.sin(time * 3) * 0.02;
  ctx.save(); ctx.translate(w / 2, by + bh / 2); ctx.scale(pulse, pulse); ctx.translate(-w / 2, -(by + bh / 2));
  ctx.fillStyle = '#c94f6d'; roundRect(ctx, bx, by, bw, bh, 29); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = '800 22px system-ui';
  ctx.fillText('▶  BEGIN THE JOURNEY', w / 2, by + 38);
  ctx.restore();
  ctx.fillStyle = 'rgba(234,243,255,0.92)'; ctx.font = '600 14.5px system-ui';
  ctx.fillText('WASD / arrows to walk · SHIFT sprint · E talk & mount your horse · SPACE sword · M full map', w / 2, by + 102);
  return { x: bx, y: by, w: bw, h: bh };
}

export function drawVictory(ctx, w, h, time) {
  ctx.fillStyle = 'rgba(10,18,34,0.38)'; ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166'; ctx.font = '700 58px Georgia, serif';
  ctx.fillText('✦ Every Beacon Burns ✦', w / 2, h * 0.34);
  ctx.fillStyle = '#fff'; ctx.font = '500 20px Georgia, serif';
  ctx.fillText('Emberfall Vale is saved. Keep exploring — the dragon still circles the Roost.', w / 2, h * 0.34 + 44);
  ctx.font = '700 16px system-ui'; ctx.fillStyle = '#ffe9bd';
  ctx.fillText('Press ENTER to keep roaming', w / 2, h * 0.34 + 92 + Math.sin(time * 3) * 3);
}

/** Fishing timing bar: press E when the marker crosses the green. */
export function drawFishing(ctx, w, h, fishing) {
  if (!fishing) return;
  const bw = 460, x = w / 2 - bw / 2, y = h - 210;
  panel(ctx, x - 18, y - 46, bw + 36, 96, 0.88);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9ad1ff'; ctx.font = '800 16px system-ui';
  ctx.fillText(`🎣 Fishing at ${fishing.name} — press E in the green!`, w / 2, y - 18);
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; roundRect(ctx, x, y, bw, 22, 11); ctx.fill();
  ctx.fillStyle = '#69d98c';
  roundRect(ctx, x + bw * fishing.zone[0], y, bw * (fishing.zone[1] - fishing.zone[0]), 22, 8); ctx.fill();
  ctx.fillStyle = '#ffd166';
  roundRect(ctx, x + bw * fishing.pos - 5, y - 6, 10, 34, 5); ctx.fill();
}

/** Shop panel (B near a stall): number keys buy. */
export function drawShop(ctx, w, h, state, shop) {
  if (!state.shopOpen) return;
  const bw = 480, bh = 300, x = w / 2 - bw / 2, y = h / 2 - bh / 2;
  ctx.fillStyle = 'rgba(8,14,26,0.55)'; ctx.fillRect(0, 0, w, h);
  panel(ctx, x, y, bw, bh, 0.95);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166'; ctx.font = '700 26px Georgia, serif';
  ctx.fillText('🛒  Vale Market', x + 26, y + 42);
  ctx.fillStyle = '#ffe08a'; ctx.font = '800 16px system-ui'; ctx.textAlign = 'right';
  ctx.fillText(`🪙 ${state.coins} gold`, x + bw - 26, y + 42);
  ctx.textAlign = 'left';
  shop.forEach((item, i) => {
    const iy = y + 66 + i * 52;
    const owned = item.id !== 'snack' && state.upgrades[item.id];
    ctx.fillStyle = owned ? 'rgba(105,217,140,0.16)' : 'rgba(255,255,255,0.07)';
    roundRect(ctx, x + 20, iy, bw - 40, 44, 12); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '800 16px system-ui';
    ctx.fillText(`${i + 1}. ${item.name}`, x + 36, iy + 20);
    ctx.fillStyle = '#b9cfe4'; ctx.font = '500 13px system-ui';
    ctx.fillText(item.desc, x + 36, iy + 38);
    ctx.textAlign = 'right';
    ctx.fillStyle = owned ? '#69d98c' : state.coins >= item.price ? '#ffd166' : '#ff8fab';
    ctx.font = '800 15px system-ui';
    ctx.fillText(owned ? 'OWNED' : `🪙 ${item.price}`, x + bw - 36, iy + 27);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#9ad1ff'; ctx.font = 'italic 600 13px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('Press 1–4 to buy · B or Esc to close', w / 2, y + bh - 16);
}

/** Achievement toast + collection counts strip. */
export function drawAchievements(ctx, w, state) {
  if (state.toast && state.toast.t > 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(16,26,42,0.9)';
    const tw = 380;
    roundRect(ctx, w / 2 - tw / 2, 64, tw, 54, 16); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.font = '800 15px system-ui';
    ctx.fillText('🏆 Achievement unlocked!', w / 2, 88);
    ctx.fillStyle = '#fff'; ctx.font = '700 16px Georgia, serif';
    ctx.fillText(state.toast.text, w / 2, 108);
  }
}
