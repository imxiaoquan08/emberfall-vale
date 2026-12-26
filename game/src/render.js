// Painting the vale: layered terrain, roads, river, landmarks and living things.
// Everything is drawn with canvas paths — no images, so the game runs fully offline.
import { WORLD, ROADS, RIVER, HOUSES, TREES, FLOWERS, ROCKS, GRASS, LANDMARKS, NPCS } from './world.js';

const TAU = Math.PI * 2;
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export { roundRect };

function pathThrough(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
    ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
  }
  const last = pts[pts.length - 1];
  ctx.lineTo(last[0], last[1]);
}

export function drawTerrain(ctx, view, time) {
  const g = ctx.createLinearGradient(0, 0, 0, WORLD.height);
  g.addColorStop(0, '#7d9b6a'); g.addColorStop(0.35, '#8fae5f');
  g.addColorStop(0.7, '#a8b95e'); g.addColorStop(1, '#c2b06a');
  ctx.fillStyle = g;
  ctx.fillRect(view.x, view.y, view.w, view.h);
  // meadow patches
  for (let i = 0; i < 90; i++) {
    const x = (i * 613) % WORLD.width, y = (i * 389) % WORLD.height;
    if (x < view.x - 260 || x > view.x + view.w + 260 || y < view.y - 260 || y > view.y + view.h + 260) continue;
    ctx.fillStyle = i % 3 ? 'rgba(255,240,170,0.10)' : 'rgba(60,110,60,0.12)';
    ctx.beginPath(); ctx.ellipse(x, y, 130 + (i % 5) * 34, 70 + (i % 4) * 22, i, 0, TAU); ctx.fill();
  }
  // western sea
  const sea = ctx.createLinearGradient(0, 0, 330, 0);
  sea.addColorStop(0, '#2b6ea8'); sea.addColorStop(1, '#57b6c9');
  ctx.fillStyle = sea;
  ctx.beginPath();
  ctx.moveTo(view.x, view.y);
  for (let y = view.y; y <= view.y + view.h; y += 46) ctx.lineTo(215 + Math.sin(y * 0.008 + 1.4) * 55, y);
  ctx.lineTo(view.x, view.y + view.h); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 5;
  for (let i = 0; i < 26; i++) {
    const y = (i * 173 + time * 14) % WORLD.height, x = 60 + (i * 97) % 150;
    ctx.beginPath(); ctx.arc(x, y, 16 + (i % 4) * 7, 0.2, 2.4); ctx.stroke();
  }
  // sandy shore
  ctx.strokeStyle = '#e8d49a'; ctx.lineWidth = 34; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let y = Math.max(0, view.y - 60); y <= view.y + view.h + 60; y += 46) {
    const x = 232 + Math.sin(y * 0.008 + 1.4) * 55;
    if (y === Math.max(0, view.y - 60)) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // northern mountains
  for (let i = 0; i < 15; i++) {
    const x = 180 + i * 178, y = 96 + (i % 3) * 46, s = 150 + (i % 4) * 36;
    if (x < view.x - 320 || x > view.x + view.w + 320 || y > view.y + view.h + 320) continue;
    ctx.fillStyle = '#6d7590';
    ctx.beginPath(); ctx.moveTo(x - s, y + s * 0.72); ctx.lineTo(x, y - s * 0.62); ctx.lineTo(x + s, y + s * 0.72); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8b93ad';
    ctx.beginPath(); ctx.moveTo(x, y - s * 0.62); ctx.lineTo(x + s, y + s * 0.72); ctx.lineTo(x + s * 0.18, y + s * 0.72); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f4f8ff';
    ctx.beginPath(); ctx.moveTo(x - s * 0.24, y - s * 0.3); ctx.lineTo(x, y - s * 0.62); ctx.lineTo(x + s * 0.26, y - s * 0.28);
    ctx.lineTo(x + s * 0.08, y - s * 0.16); ctx.lineTo(x - s * 0.06, y - s * 0.22); ctx.closePath(); ctx.fill();
  }
  // river
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = '#4fa8c9'; ctx.lineWidth = 96; pathThrough(ctx, RIVER); ctx.stroke();
  ctx.strokeStyle = '#74c6dd'; ctx.lineWidth = 72; pathThrough(ctx, RIVER); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 4; ctx.setLineDash([26, 34]); ctx.lineDashOffset = -time * 40;
  pathThrough(ctx, RIVER.map(([x, y]) => [x - 16, y])); ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(220,245,255,0.4)'; ctx.lineWidth = 3; ctx.setLineDash([14, 46]); ctx.lineDashOffset = -time * 26;
  pathThrough(ctx, RIVER.map(([x, y]) => [x + 20, y])); ctx.stroke(); ctx.setLineDash([]);
  // sun sparkles drifting downstream
  for (let i = 0; i < 34; i++) {
    const seg = ((i * 0.618 + time * 0.016) % 1 + 1) % 1;
    const fi = seg * (RIVER.length - 1);
    const si = clamp(Math.floor(fi) || 0, 0, RIVER.length - 2), ft = clamp(fi - si, 0, 1);
    const x = lerp(RIVER[si][0], RIVER[si + 1][0], ft) + Math.sin(i * 7.3) * 26;
    const y = lerp(RIVER[si][1], RIVER[si + 1][1], ft);
    if (x < view.x - 40 || x > view.x + view.w + 40 || y < view.y - 40 || y > view.y + view.h + 40) continue;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 2.6 + i * 1.9));
    ctx.fillStyle = `rgba(255,255,255,${0.55 * tw})`;
    ctx.beginPath(); ctx.ellipse(x, y, 9 * tw + 3, 2.6, 0.2, 0, TAU); ctx.fill();
  }
  // lake by Moon Falls, with expanding ripple rings
  ctx.fillStyle = '#63b8d4';
  ctx.beginPath(); ctx.ellipse(1780, 1330, 190, 96, 0.2, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.ellipse(1720, 1300, 110, 42, 0.2, 0, TAU); ctx.fill();
  for (let i = 0; i < 6; i++) {
    const cx = 1660 + (i * 83) % 240, cy = 1286 + (i * 47) % 88;
    const phase = (time * 0.28 + i / 6) % 1;
    ctx.strokeStyle = `rgba(255,255,255,${0.5 * (1 - phase)})`; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(cx, cy, 8 + phase * 42, 3.5 + phase * 17, 0.2, 0, TAU); ctx.stroke();
  }
  // roads: pale dirt with darker edge and stepping stones
  for (const road of ROADS) {
    ctx.strokeStyle = '#b99a63'; ctx.lineWidth = 40; pathThrough(ctx, road); ctx.stroke();
    ctx.strokeStyle = '#dec08a'; ctx.lineWidth = 30; pathThrough(ctx, road); ctx.stroke();
    ctx.strokeStyle = 'rgba(150,118,70,0.55)'; ctx.lineWidth = 3; ctx.setLineDash([4, 30]);
    pathThrough(ctx, road); ctx.stroke(); ctx.setLineDash([]);
  }
  // bridge over the river on the east road
  ctx.save(); ctx.translate(1588, 918); ctx.rotate(0.12);
  ctx.fillStyle = '#8a6238'; roundRect(ctx, -86, -30, 172, 60, 10); ctx.fill();
  ctx.fillStyle = '#a87c48';
  for (let i = -4; i <= 4; i++) ctx.fillRect(i * 19 - 7, -28, 14, 56);
  ctx.fillStyle = '#6e4c28'; ctx.fillRect(-86, -36, 172, 9); ctx.fillRect(-86, 27, 172, 9);
  ctx.restore();
  // crop fields east of the village: striped furrows in gold and green
  for (const [fx, fy, fw, fh, c1, c2] of [[900, 1240, 260, 150, '#d9b95e', '#c4a34a'], [380, 820, 200, 130, '#7fae56', '#6d9c48'], [2050, 1080, 240, 140, '#d9b95e', '#bfa04e']]) {
    if (fx + fw < view.x || fx > view.x + view.w || fy + fh < view.y || fy > view.y + view.h) continue;
    ctx.save(); roundRect(ctx, fx, fy, fw, fh, 18); ctx.clip();
    for (let i = 0; i < fw / 22; i++) { ctx.fillStyle = i % 2 ? c1 : c2; ctx.fillRect(fx + i * 22, fy, 22, fh); }
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    for (let i = 0; i < 40; i++) ctx.fillRect(fx + (i * 67) % fw, fy + (i * 41) % fh, 3, 9);
    ctx.restore();
    ctx.strokeStyle = 'rgba(110,76,40,0.55)'; ctx.lineWidth = 3; roundRect(ctx, fx, fy, fw, fh, 18); ctx.stroke();
  }
  // stone circles and standing stones near the shrine and roost
  for (const [cx, cy] of [[2050, 620], [2240, 440]]) {
    if (cx < view.x - 160 || cx > view.x + view.w + 160 || cy < view.y - 160 || cy > view.y + view.h + 160) continue;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU, sx = cx + Math.cos(a) * 64, sy = cy + Math.sin(a) * 30;
      ctx.fillStyle = '#7c8499'; roundRect(ctx, sx - 8, sy - 34, 16, 36, 5); ctx.fill();
      ctx.fillStyle = '#9aa3b8'; ctx.fillRect(sx - 8, sy - 34, 6, 36);
    }
  }
  // flowers and grass tufts
  for (const f of FLOWERS) {
    if (f.x < view.x || f.x > view.x + view.w || f.y < view.y || f.y > view.y + view.h) continue;
    ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x, f.y, f.s, 0, TAU); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(70,130,60,0.7)'; ctx.lineWidth = 2;
  ctx.beginPath();
  for (const gr of GRASS) {
    if (gr.x < view.x || gr.x > view.x + view.w || gr.y < view.y || gr.y > view.y + view.h) continue;
    const sway = Math.sin(time * 1.6 + gr.phase) * 2.4;
    ctx.moveTo(gr.x, gr.y); ctx.lineTo(gr.x + sway, gr.y - gr.s);
    ctx.moveTo(gr.x + 4, gr.y); ctx.lineTo(gr.x + 6 + sway, gr.y - gr.s * 0.8);
  }
  ctx.stroke();
}

function shadow(ctx, x, y, rx, ry) {
  ctx.fillStyle = 'rgba(30,50,30,0.28)';
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill();
}

export function drawTree(ctx, t, time) {
  const sway = Math.sin(time * 1.1 + t.phase) * 2.2 * t.s;
  ctx.fillStyle='rgba(28,48,28,0.20)'; ctx.beginPath(); ctx.ellipse(t.x+30*t.s,t.y+10*t.s,42*t.s,11*t.s,0.32,0,TAU); ctx.fill(); shadow(ctx, t.x + 8 * t.s, t.y + 4, 26 * t.s, 9 * t.s);
  ctx.fillStyle = '#6e4c28';
  ctx.fillRect(t.x - 4 * t.s, t.y - 26 * t.s, 8 * t.s, 28 * t.s);
  if (t.pine) {
    for (let i = 0; i < 3; i++) {
      const w = (44 - i * 11) * t.s, y = t.y - (18 + i * 30) * t.s;
      ctx.fillStyle = `hsl(${148 + t.hue} 42% ${27 + i * 5}%)`;
      ctx.beginPath(); ctx.moveTo(t.x - w / 2 + sway * i * 0.4, y); ctx.lineTo(t.x + sway * (i + 1) * 0.5, y - 44 * t.s); ctx.lineTo(t.x + w / 2 + sway * i * 0.4, y); ctx.closePath(); ctx.fill();
    }
  } else {
    const blobs = [[0, -62, 34], [-26, -44, 25], [26, -46, 27], [0, -36, 28]];
    for (const [dx, dy, r] of blobs) {
      ctx.fillStyle = `hsl(${104 + t.hue} 48% ${34 + (dx === 0 ? 6 : 0)}%)`;
      ctx.beginPath(); ctx.arc(t.x + dx * t.s + sway, t.y + dy * t.s, r * t.s, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,230,150,0.5)';
    ctx.beginPath(); ctx.arc(t.x - 12 * t.s + sway, t.y - 72 * t.s, 13 * t.s, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ff8fab';
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(t.x + Math.sin(i * 2.4 + t.phase) * 24 * t.s + sway, t.y - (44 + i * 8) * t.s, 3.4 * t.s, 0, TAU); ctx.fill(); }
  }
}

export function drawHouse(ctx, h, time) {
  // long soft cast shadow, then the contact shadow
  ctx.fillStyle = 'rgba(30,50,30,0.16)';
  ctx.beginPath();
  ctx.moveTo(h.x - h.w / 2, h.y + h.h / 2);
  ctx.lineTo(h.x + h.w / 2, h.y + h.h / 2);
  ctx.lineTo(h.x + h.w / 2 + 58, h.y + h.h / 2 + 30);
  ctx.lineTo(h.x - h.w / 2 + 58, h.y + h.h / 2 + 30);
  ctx.closePath(); ctx.fill();
  shadow(ctx, h.x + 10, h.y + h.h / 2 + 8, h.w * 0.62, 15);
  ctx.fillStyle = '#f3e2c2'; roundRect(ctx, h.x - h.w / 2, h.y - h.h / 2, h.w, h.h, 6); ctx.fill();
  ctx.fillStyle = '#e2c491'; ctx.fillRect(h.x - h.w / 2, h.y + h.h / 2 - 10, h.w, 10);
  // roof
  ctx.fillStyle = h.roof;
  ctx.beginPath();
  ctx.moveTo(h.x - h.w / 2 - 12, h.y - h.h / 2 + 4);
  ctx.lineTo(h.x, h.y - h.h / 2 - 42);
  ctx.lineTo(h.x + h.w / 2 + 12, h.y - h.h / 2 + 4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath(); ctx.moveTo(h.x, h.y - h.h / 2 - 42); ctx.lineTo(h.x + h.w / 2 + 12, h.y - h.h / 2 + 4); ctx.lineTo(h.x + 8, h.y - h.h / 2 + 4); ctx.closePath(); ctx.fill();
  if (h.chimney) {
    ctx.fillStyle = '#9a8a7a'; ctx.fillRect(h.x + h.w * 0.24, h.y - h.h / 2 - 34, 13, 26);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    for (let i = 0; i < 3; i++) {
      const p = (time * 0.35 + i / 3) % 1;
      ctx.globalAlpha = 0.55 * (1 - p);
      ctx.beginPath(); ctx.arc(h.x + h.w * 0.24 + 7 + p * 14, h.y - h.h / 2 - 40 - p * 38, 6 + p * 9, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // door and glowing windows
  ctx.fillStyle = '#7a4a2a'; roundRect(ctx, h.x - 11, h.y + 2, 22, h.h / 2 - 2, 9); ctx.fill();
  for (const wx of [h.x - h.w / 2 + 19, h.x + h.w / 2 - 19]) {
    const glow = ctx.createRadialGradient(wx, h.y, 2, wx, h.y, 34);
    glow.addColorStop(0, 'rgba(255,205,90,0.55)'); glow.addColorStop(1, 'rgba(255,180,60,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(wx, h.y, 34, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(h.x - h.w / 2 + 12, h.y - 8, 15, 15); ctx.fillRect(h.x + h.w / 2 - 27, h.y - 8, 15, 15);
  ctx.strokeStyle = '#7a4a2a'; ctx.lineWidth = 2;
  ctx.strokeRect(h.x - h.w / 2 + 12, h.y - 8, 15, 15); ctx.strokeRect(h.x + h.w / 2 - 27, h.y - 8, 15, 15);
}

function drawBeacon(ctx, x, y, lit, time, scale = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  shadow(ctx, 4, 6, 30, 10);
  ctx.fillStyle = '#8b93ad'; roundRect(ctx, -16, -58, 32, 62, 6); ctx.fill();
  ctx.fillStyle = '#6d7590'; roundRect(ctx, -22, -66, 44, 14, 5); ctx.fill();
  if (lit) {
    const flick = 1 + Math.sin(time * 9 + x) * 0.12;
    const glow = ctx.createRadialGradient(0, -82, 2, 0, -82, 90);
    glow.addColorStop(0, 'rgba(255,205,90,0.85)'); glow.addColorStop(1, 'rgba(255,160,40,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, -82, 90, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ff9d2e';
    ctx.beginPath(); ctx.moveTo(-13, -66); ctx.quadraticCurveTo(-16, -96 * flick, 0, -112 * flick);
    ctx.quadraticCurveTo(16, -96 * flick, 13, -66); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe08a';
    ctx.beginPath(); ctx.moveTo(-7, -66); ctx.quadraticCurveTo(-8, -86 * flick, 0, -96 * flick);
    ctx.quadraticCurveTo(8, -86 * flick, 7, -66); ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = '#4a4a55'; ctx.beginPath(); ctx.ellipse(0, -68, 13, 6, 0, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

export function drawLandmark(ctx, lm, state, time) {
  const { x, y } = lm;
  if (lm.id === 'windmill') {
    shadow(ctx, x + 12, y + 60, 62, 16);
    ctx.fillStyle = 'rgba(28,48,28,0.20)'; ctx.beginPath(); ctx.ellipse(x+58,y+68,86,17,0.28,0,TAU); ctx.fill();
    ctx.fillStyle = '#efe3cc';
    ctx.beginPath(); ctx.moveTo(x - 34, y + 58); ctx.lineTo(x - 18, y - 92); ctx.lineTo(x + 18, y - 92); ctx.lineTo(x + 34, y + 58); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d9c39c'; ctx.beginPath(); ctx.moveTo(x + 2, y - 92); ctx.lineTo(x + 18, y - 92); ctx.lineTo(x + 34, y + 58); ctx.lineTo(x + 8, y + 58); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(140,105,65,0.45)'; ctx.lineWidth = 2;
    for (const yy of [-46, -4, 36]) { ctx.beginPath(); ctx.moveTo(x - 27 + (yy + 46) * 0.08, y + yy); ctx.lineTo(x + 27 - (yy + 46) * 0.08, y + yy); ctx.stroke(); }
    ctx.fillStyle = '#b8a888'; ctx.beginPath(); ctx.ellipse(x, y + 60, 52, 13, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#8f8268'; ctx.beginPath(); ctx.ellipse(x, y + 57, 52, 11, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#c65d3b';
    ctx.beginPath(); ctx.moveTo(x - 26, y - 90); ctx.lineTo(x, y - 128); ctx.lineTo(x + 26, y - 90); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#9c452c'; ctx.beginPath(); ctx.moveTo(x, y - 128); ctx.lineTo(x + 26, y - 90); ctx.lineTo(x + 3, y - 90); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,220,170,0.55)'; ctx.beginPath(); ctx.moveTo(x - 26, y - 90); ctx.lineTo(x, y - 128); ctx.lineTo(x - 4, y - 90); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7a4a2a'; roundRect(ctx, x - 11, y + 16, 22, 42, 9); ctx.fill();
    const wg=ctx.createRadialGradient(x,y-50,2,x,y-50,42); wg.addColorStop(0,'rgba(255,205,90,0.75)'); wg.addColorStop(1,'rgba(255,180,60,0)'); ctx.fillStyle=wg; ctx.beginPath(); ctx.arc(x,y-50,42,0,TAU); ctx.fill(); ctx.fillStyle = '#ffd166'; ctx.fillRect(x - 8, y - 58, 16, 16); ctx.strokeStyle='#7a4a2a'; ctx.lineWidth=2; ctx.strokeRect(x-8,y-58,16,16);
    ctx.save(); ctx.translate(x, y - 96); ctx.rotate(time * 0.55);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = '#f7efdc'; ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(13, -16); ctx.lineTo(17, -86); ctx.lineTo(3, -86); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#a87c48'; ctx.lineWidth = 3; ctx.stroke();
      ctx.strokeStyle = 'rgba(140,100,55,0.65)'; ctx.lineWidth = 2;
      for (const yy of [-34, -56, -76]) { ctx.beginPath(); ctx.moveTo(5, yy); ctx.lineTo(16, yy); ctx.stroke(); }
      ctx.fillStyle = 'rgba(190,150,95,0.35)'; ctx.beginPath(); ctx.moveTo(9, -14); ctx.lineTo(17, -86); ctx.lineTo(10, -86); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = '#6e4c28'; ctx.beginPath(); ctx.arc(x, y - 96, 9, 0, TAU); ctx.fill();
    drawBeacon(ctx, x + 92, y + 30, state.counts.beaconWindmill > 0, time, 0.85);
  } else if (lm.id === 'lighthouse') {
    shadow(ctx, x + 10, y + 78, 54, 14);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#f3ede2' : '#d9574a';
      const w = 44 - i * 4;
      ctx.fillRect(x - w / 2, y + 66 - (i + 1) * 34, w, 34);
    }
    ctx.fillStyle = '#33415e'; roundRect(ctx, x - 20, y - 128, 40, 26, 5); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.fillRect(x - 13, y - 123, 26, 16);
    ctx.fillStyle = '#22304a';
    ctx.beginPath(); ctx.moveTo(x - 24, y - 126); ctx.lineTo(x, y - 156); ctx.lineTo(x + 24, y - 126); ctx.closePath(); ctx.fill();
    const sweep = Math.sin(time * 0.7) * 0.7;
    ctx.save(); ctx.translate(x, y - 115); ctx.rotate(sweep);
    const beam = ctx.createLinearGradient(0, 0, -340, 0);
    beam.addColorStop(0, 'rgba(255,230,150,0.5)'); beam.addColorStop(1, 'rgba(255,230,150,0)');
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-340, -52); ctx.lineTo(-340, 52); ctx.closePath(); ctx.fill();
    ctx.restore();
  } else if (lm.id === 'castle') {
    shadow(ctx, x + 16, y + 92, 150, 24);
    ctx.fillStyle = '#aab3cc'; roundRect(ctx, x - 118, y - 30, 236, 118, 10); ctx.fill();
    ctx.fillStyle = '#98a2bf';
    for (let i = 0; i < 8; i++) ctx.fillRect(x - 118 + i * 31, y - 52, 20, 26);
    for (const dx of [-128, 128]) {
      ctx.fillStyle = '#b6bed6'; roundRect(ctx, x + dx - 34, y - 118, 68, 206, 10); ctx.fill();
      ctx.fillStyle = '#7a5ea8';
      ctx.beginPath(); ctx.moveTo(x + dx - 44, y - 112); ctx.lineTo(x + dx, y - 196); ctx.lineTo(x + dx + 44, y - 112); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#5e4a8c'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x + dx, y - 196); ctx.lineTo(x + dx, y - 224); ctx.stroke();
      ctx.fillStyle = '#ff8fab';
      ctx.beginPath(); ctx.moveTo(x + dx, y - 224); ctx.lineTo(x + dx + 30 + Math.sin(time * 4 + dx) * 4, y - 214); ctx.lineTo(x + dx, y - 204); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd166'; roundRect(ctx, x + dx - 9, y - 84, 18, 28, 8); ctx.fill();
    }
    ctx.fillStyle = '#c3cbdf'; roundRect(ctx, x - 44, y - 150, 88, 238, 12); ctx.fill();
    ctx.fillStyle = '#8c6fc0';
    ctx.beginPath(); ctx.moveTo(x - 56, y - 144); ctx.lineTo(x, y - 238); ctx.lineTo(x + 56, y - 144); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd166'; roundRect(ctx, x - 13, y - 112, 26, 40, 12); ctx.fill();
    ctx.fillStyle = '#4a3a6e'; roundRect(ctx, x - 30, y + 18, 60, 70, 26); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(x, y - 52, 15, 0, TAU); ctx.fill();
    ctx.fillStyle = '#7a5ea8'; ctx.font = 'bold 20px Georgia'; ctx.textAlign = 'center'; ctx.fillText('✦', x, y - 45);
    drawBeacon(ctx, x + 196, y + 52, state.counts.beaconCastle > 0, time, 1.05);
  } else if (lm.id === 'shrine') {
    const lit = state.counts.shrine > 0;
    shadow(ctx, x + 8, y + 66, 110, 20);
    ctx.fillStyle = '#cfd8ea'; ctx.beginPath(); ctx.ellipse(x, y + 52, 118, 34, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e8eefb'; ctx.beginPath(); ctx.ellipse(x, y + 42, 96, 27, 0, 0, TAU); ctx.fill();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.4, px = x + Math.cos(a) * 92, py = y + 34 + Math.sin(a) * 26;
      ctx.fillStyle = '#aebad2'; roundRect(ctx, px - 10, py - 74, 20, 78, 6); ctx.fill();
      ctx.fillStyle = '#7ae7ff'; ctx.beginPath(); ctx.arc(px, py - 82, 7 + Math.sin(time * 3 + i) * 1.6, 0, TAU); ctx.fill();
    }
    const bob = Math.sin(time * 1.6) * 7;
    if (lit) {
      const glow = ctx.createRadialGradient(x, y - 60 + bob, 4, x, y - 60 + bob, 170);
      glow.addColorStop(0, 'rgba(122,231,255,0.75)'); glow.addColorStop(1, 'rgba(122,231,255,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y - 60 + bob, 170, 0, TAU); ctx.fill();
    }
    ctx.save(); ctx.translate(x, y - 60 + bob);
    ctx.fillStyle = lit ? '#8ff0ff' : '#9fc6d8';
    ctx.beginPath(); ctx.moveTo(0, -92); ctx.lineTo(38, -18); ctx.lineTo(20, 58); ctx.lineTo(-20, 58); ctx.lineTo(-38, -18); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.moveTo(0, -92); ctx.lineTo(38, -18); ctx.lineTo(4, 10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(40,120,170,0.45)';
    ctx.beginPath(); ctx.moveTo(-38, -18); ctx.lineTo(4, 10); ctx.lineTo(-20, 58); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(122,231,255,0.8)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(x, y + 44, 70 + Math.sin(time * 2.4) * 7, 19, 0, 0, TAU); ctx.stroke();
  } else if (lm.id === 'harbor') {
    // dock, lanterns and boats
    ctx.fillStyle = '#8a6238'; roundRect(ctx, x - 170, y + 30, 300, 34, 8); ctx.fill();
    ctx.fillStyle = '#a87c48';
    for (let i = 0; i < 12; i++) ctx.fillRect(x - 162 + i * 25, y + 34, 17, 26);
    for (const [dx, hull, sail] of [[-120, '#c65d3b', '#f7efdc'], [30, '#3f7d8c', '#ffe8ec'], [150, '#7a5ea8', '#e8f4ff']]) {
      const bobY = Math.sin(time * 1.8 + dx) * 4;
      ctx.save(); ctx.translate(x + dx, y + 104 + bobY);
      ctx.fillStyle = hull;
      ctx.beginPath(); ctx.moveTo(-52, 0); ctx.lineTo(52, 0); ctx.lineTo(34, 26); ctx.lineTo(-34, 26); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#6e4c28'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -84); ctx.stroke();
      ctx.fillStyle = sail;
      ctx.beginPath(); ctx.moveTo(4, -82); ctx.lineTo(44, -14); ctx.lineTo(4, -14); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-4, -70); ctx.lineTo(-34, -14); ctx.lineTo(-4, -14); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    for (let i = 0; i < 5; i++) {
      const px = x - 150 + i * 72;
      ctx.strokeStyle = '#5e4630'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(px, y + 34); ctx.lineTo(px, y - 44); ctx.stroke();
      const glow = ctx.createRadialGradient(px, y - 52, 2, px, y - 52, 44);
      glow.addColorStop(0, 'rgba(255,200,90,0.9)'); glow.addColorStop(1, 'rgba(255,170,60,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(px, y - 52, 44, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffd166'; roundRect(ctx, px - 8, y - 64, 16, 22, 5); ctx.fill();
    }
  } else if (lm.id === 'roost') {
    // dragon silhouette circling the peak
    const a = time * 0.32, dx = x + Math.cos(a) * 190, dy = y - 210 + Math.sin(a * 2) * 26;
    ctx.save(); ctx.translate(dx, dy); ctx.scale(Math.cos(a) > 0 ? -1 : 1, 1);
    ctx.fillStyle = 'rgba(60,40,80,0.92)';
    const flap = Math.sin(time * 7) * 16;
    ctx.beginPath(); ctx.ellipse(0, 0, 42, 13, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-6, -4); ctx.quadraticCurveTo(-52, -44 - flap, -96, -30 - flap);
    ctx.quadraticCurveTo(-52, -12, -16, 6); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(8, -4); ctx.quadraticCurveTo(48, -48 - flap, 92, -34 - flap);
    ctx.quadraticCurveTo(50, -10, 18, 6); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(38, -4); ctx.lineTo(72, -14); ctx.lineTo(76, 2); ctx.lineTo(44, 8); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-40, 0); ctx.quadraticCurveTo(-84, 16, -112, 4); ctx.lineTo(-78, -6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffb454'; ctx.beginPath(); ctx.arc(66, -6, 3.4, 0, TAU); ctx.fill();
    ctx.restore();
    // nest with glowing eggs
    ctx.fillStyle = '#7a5a38'; ctx.beginPath(); ctx.ellipse(x, y + 8, 74, 26, 0, 0, TAU); ctx.fill();
    for (const dx2 of [-30, 0, 32]) {
      ctx.fillStyle = '#ffe3f1'; ctx.beginPath(); ctx.ellipse(x + dx2, y - 8, 17, 23, dx2 * 0.01, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ff9ad5'; ctx.beginPath(); ctx.arc(x + dx2 - 4, y - 16, 4, 0, TAU); ctx.fill();
    }
  } else if (lm.id === 'falls') {
    ctx.fillStyle = '#8b93ad';
    ctx.beginPath(); ctx.moveTo(x - 120, y + 60); ctx.lineTo(x - 70, y - 130); ctx.lineTo(x + 80, y - 130); ctx.lineTo(x + 124, y + 60); ctx.closePath(); ctx.fill();
    const fall = ctx.createLinearGradient(0, y - 130, 0, y + 90);
    fall.addColorStop(0, 'rgba(190,235,255,0.95)'); fall.addColorStop(1, 'rgba(110,190,230,0.75)');
    ctx.fillStyle = fall; roundRect(ctx, x - 34, y - 128, 68, 206, 24); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 4; ctx.setLineDash([18, 22]); ctx.lineDashOffset = -time * 90;
    for (const dx of [-18, 0, 18]) { ctx.beginPath(); ctx.moveTo(x + dx, y - 120); ctx.lineTo(x + dx, y + 70); ctx.stroke(); }
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 7; i++) {
      ctx.beginPath(); ctx.arc(x - 44 + i * 15, y + 82 + Math.sin(time * 5 + i * 2) * 4, 11 + (i % 3) * 4, 0, TAU); ctx.fill();
    }
    // rainbow
    const cols = ['rgba(255,110,110,0.5)', 'rgba(255,190,90,0.5)', 'rgba(255,240,130,0.5)', 'rgba(130,230,160,0.5)', 'rgba(120,180,255,0.5)'];
    cols.forEach((c, i) => {
      ctx.strokeStyle = c; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.arc(x, y + 84, 128 - i * 10, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    });
  } else if (lm.id === 'village') {
    // market stalls and bunting in the square
    for (const [dx, dy, c] of [[-120, 66, '#ff8fab'], [128, 58, '#7ae7ff'], [0, 128, '#ffd166']]) {
      shadow(ctx, x + dx + 6, y + dy + 26, 52, 12);
      ctx.fillStyle = '#a87c48'; roundRect(ctx, x + dx - 42, y + dy - 6, 84, 34, 5); ctx.fill();
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.moveTo(x + dx - 52, y + dy - 8); ctx.lineTo(x + dx, y + dy - 46); ctx.lineTo(x + dx + 52, y + dy - 8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(x + dx + i * 20 - 8, y + dy - 8); ctx.lineTo(x + dx + i * 20, y + dy - 40 + Math.abs(i) * 7); ctx.lineTo(x + dx + i * 20 + 8, y + dy - 8); ctx.closePath(); ctx.fill(); }
      for (let i = 0; i < 5; i++) { ctx.fillStyle = ['#ff6b6b', '#ffd166', '#8affc1', '#ff8fab', '#c9b8ff'][i]; ctx.beginPath(); ctx.arc(x + dx - 30 + i * 15, y + dy + 8, 7, 0, TAU); ctx.fill(); }
    }
    ctx.strokeStyle = 'rgba(90,60,40,0.8)'; ctx.lineWidth = 2.5;
    for (const [x1, y1, x2, y2] of [[-170, -60, 170, -80], [-150, 20, 160, -10]]) {
      ctx.beginPath(); ctx.moveTo(x + x1, y + y1);
      ctx.quadraticCurveTo(x, y + Math.max(y1, y2) + 44, x + x2, y + y2); ctx.stroke();
      for (let i = 1; i < 9; i++) {
        const t = i / 9, px = lerp(x + x1, x + x2, t), py = lerp(y + y1, y + y2, t) + Math.sin(t * Math.PI) * 30;
        ctx.fillStyle = ['#ff8fab', '#ffd166', '#7ae7ff', '#8affc1'][i % 4];
        ctx.beginPath(); ctx.moveTo(px - 8, py); ctx.lineTo(px + 8, py); ctx.lineTo(px, py + 17); ctx.closePath(); ctx.fill();
      }
    }
    // village well
    ctx.fillStyle = '#9aa3b8'; ctx.beginPath(); ctx.ellipse(x, y + 6, 34, 16, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#4fa8c9'; ctx.beginPath(); ctx.ellipse(x, y + 3, 25, 11, 0, 0, TAU); ctx.fill();
  }
}

export function drawRock(ctx, r) {
  shadow(ctx, r.x + 4, r.y + 4, r.s, r.s * 0.34);
  ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(r.a);
  ctx.fillStyle = '#8b93a4';
  ctx.beginPath(); ctx.moveTo(-r.s, r.s * 0.4); ctx.lineTo(-r.s * 0.4, -r.s * 0.7); ctx.lineTo(r.s * 0.5, -r.s * 0.55); ctx.lineTo(r.s, r.s * 0.4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a8b0c0';
  ctx.beginPath(); ctx.moveTo(-r.s * 0.4, -r.s * 0.7); ctx.lineTo(r.s * 0.5, -r.s * 0.55); ctx.lineTo(r.s * 0.2, r.s * 0.1); ctx.lineTo(-r.s * 0.3, r.s * 0.05); ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function drawPerson(ctx, x, y, opts) {
  const { color = '#3f7d8c', scarf = '#ff8fab', face = 1, walk = 0, scale = 1, hat = true } = opts;
  ctx.save(); ctx.translate(x, y); ctx.scale(face * scale, scale);
  shadow(ctx, 2, 4, 17, 6);
  const bob = Math.abs(Math.sin(walk)) * 3.4, legSwing = Math.sin(walk) * 9;
  ctx.strokeStyle = '#4a3a5e'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-3, -16 - bob); ctx.lineTo(-3 + legSwing, -1); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4, -16 - bob); ctx.lineTo(4 - legSwing, -1); ctx.stroke();
  // cloak
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-13, -14 - bob); ctx.quadraticCurveTo(-17, -44 - bob, 0, -50 - bob);
  ctx.quadraticCurveTo(17, -44 - bob, 13, -14 - bob);
  ctx.quadraticCurveTo(0, -8 - bob, -13, -14 - bob); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.moveTo(0, -50 - bob); ctx.quadraticCurveTo(17, -44 - bob, 13, -14 - bob); ctx.quadraticCurveTo(5, -10 - bob, 2, -30 - bob); ctx.closePath(); ctx.fill();
  // belt and satchel
  ctx.fillStyle = '#7a4a2a'; ctx.fillRect(-12, -26 - bob, 24, 5);
  ctx.fillStyle = '#c98a3b'; roundRect(ctx, -19, -24 - bob, 12, 14, 3); ctx.fill();
  // arms
  ctx.strokeStyle = color; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(10, -42 - bob); ctx.lineTo(16 - legSwing * 0.7, -24 - bob); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-10, -42 - bob); ctx.lineTo(-16 + legSwing * 0.7, -24 - bob); ctx.stroke();
  // head, hair, hat
  ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(1, -58 - bob, 11.5, 0, TAU); ctx.fill();
  ctx.fillStyle = '#5e3a28';
  ctx.beginPath(); ctx.arc(-1, -62 - bob, 11, Math.PI * 0.85, Math.PI * 1.95); ctx.fill();
  ctx.fillRect(-12, -62 - bob, 6, 17);
  if (hat) {
    ctx.fillStyle = '#2e6e5e';
    ctx.beginPath(); ctx.ellipse(1, -67 - bob, 19, 5.5, -0.08, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-11, -67 - bob); ctx.quadraticCurveTo(0, -92 - bob, 13, -67 - bob); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.fillRect(-11, -71 - bob, 24, 5);
    ctx.strokeStyle = '#ff8fab'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(11, -84 - bob); ctx.quadraticCurveTo(22, -92 - bob, 25, -80 - bob); ctx.stroke();
  }
  // scarf streaming behind
  ctx.strokeStyle = scarf; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-6, -50 - bob);
  ctx.quadraticCurveTo(-24, -46 - bob + Math.sin(walk * 0.7) * 4, -34, -36 - bob + Math.sin(walk * 0.7 + 1) * 5); ctx.stroke();
  ctx.fillStyle = '#33415e';
  ctx.beginPath(); ctx.arc(6, -58 - bob, 1.9, 0, TAU); ctx.fill();
  ctx.restore();
}

export function drawHorse(ctx, x, y, face, gallop, time) {
  ctx.save(); ctx.translate(x, y); ctx.scale(face, 1);
  ctx.fillStyle='rgba(28,48,28,0.24)'; ctx.beginPath(); ctx.ellipse(26,13,66,14,0.24,0,TAU); ctx.fill(); shadow(ctx, 4, 8, 54, 13);
  const bob = Math.abs(Math.sin(gallop)) * 5;
  ctx.translate(0, -bob);
  ctx.strokeStyle = '#8a5a34'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  const legs = [[-30, 0], [-18, Math.PI], [26, Math.PI * 0.9], [38, Math.PI * 1.9]];
  for (const [lx, ph] of legs) {
    const swing = Math.sin(gallop + ph) * 17;
    ctx.beginPath(); ctx.moveTo(lx, -34); ctx.lineTo(lx + swing, -4 - Math.max(0, Math.cos(gallop + ph)) * 9); ctx.stroke();
  }
  // tail and mane
  ctx.strokeStyle = '#4a2f1c'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(-52, -58); ctx.quadraticCurveTo(-78, -44 + Math.sin(time * 6) * 5, -72, -12); ctx.stroke();
  // body
  ctx.fillStyle = '#a8703e';
  ctx.beginPath(); ctx.ellipse(0, -52, 56, 27, -0.04, 0, TAU); ctx.fill(); ctx.strokeStyle='rgba(74,44,22,0.55)'; ctx.lineWidth=3; ctx.stroke();
  ctx.fillStyle = '#c0844c';
  ctx.beginPath(); ctx.ellipse(-4, -60, 46, 19, -0.04, 0, TAU); ctx.fill();
  // neck and head
  ctx.fillStyle = '#a8703e';
  ctx.beginPath(); ctx.moveTo(34, -66); ctx.lineTo(66, -102); ctx.lineTo(88, -92); ctx.lineTo(58, -44); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.ellipse(84, -94, 24, 12, 0.5, 0, TAU); ctx.fill();
  ctx.fillStyle = '#8a5a34'; ctx.beginPath(); ctx.ellipse(100, -84, 11, 8, 0.5, 0, TAU); ctx.fill();
  ctx.fillStyle = '#4a2f1c';
  ctx.beginPath(); ctx.moveTo(40, -74); ctx.quadraticCurveTo(58, -112, 72, -108); ctx.quadraticCurveTo(56, -84, 52, -58); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(62, -108); ctx.lineTo(68, -124); ctx.lineTo(76, -108); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2c1c10'; ctx.beginPath(); ctx.arc(80, -98, 3.2, 0, TAU); ctx.fill();
  // saddle blanket
  ctx.fillStyle = '#c94f6d'; roundRect(ctx, -26, -80, 52, 30, 7); ctx.fill();
  ctx.fillStyle = '#ffd166'; ctx.fillRect(-26, -58, 52, 6);
  ctx.fillStyle = '#7a4a2a'; roundRect(ctx, -17, -88, 36, 15, 6); ctx.fill();
  ctx.restore();
}

export function drawSlime(ctx, s, time) {
  const squash = 1 + Math.sin(time * 6 + s.phase) * 0.14;
  ctx.save(); ctx.translate(s.x, s.y); ctx.scale(2 - squash > 1.14 ? 1.14 : 2 - squash, squash);
  shadow(ctx, 2, 3, 24, 8);
  ctx.fillStyle = s.hurt > 0 ? '#ffb3c1' : '#69d98c';
  ctx.beginPath(); ctx.arc(0, -14, 24, Math.PI, 0); ctx.quadraticCurveTo(24, 2, 0, 2); ctx.quadraticCurveTo(-24, 2, -24, -14); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath(); ctx.ellipse(-9, -27, 8, 5, -0.6, 0, TAU); ctx.fill();
  ctx.fillStyle = '#1e4630';
  ctx.beginPath(); ctx.arc(-8, -16, 3.2, 0, TAU); ctx.arc(9, -16, 3.2, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#1e4630'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(0, -9, 6, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  ctx.restore();
  if (s.hp < 3) {
    ctx.fillStyle = 'rgba(20,30,40,0.65)'; roundRect(ctx, s.x - 20, s.y - 52, 40, 7, 3); ctx.fill();
    ctx.fillStyle = '#8affc1'; roundRect(ctx, s.x - 19, s.y - 51, 38 * (s.hp / 3), 5, 2); ctx.fill();
  }
}

export function drawCollectible(ctx, x, y, kind, time, phase = 0) {
  const bob = Math.sin(time * 2.6 + phase) * 5;
  const glow = ctx.createRadialGradient(x, y - 22 + bob, 2, x, y - 22 + bob, 46);
  glow.addColorStop(0, kind === 'shard' ? 'rgba(255,215,110,0.9)' : 'rgba(150,200,255,0.9)');
  glow.addColorStop(1, 'rgba(255,215,110,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y - 22 + bob, 46, 0, TAU); ctx.fill();
  shadow(ctx, x, y + 4, 15, 5);
  ctx.save(); ctx.translate(x, y - 22 + bob); ctx.rotate(Math.sin(time * 2 + phase) * 0.22);
  if (kind === 'shard') {
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU - Math.PI / 2, r = i % 2 ? 9 : 21;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(0, 0, 6, 0, TAU); ctx.fill();
  } else {
    ctx.strokeStyle = '#4a9e6e'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 16); ctx.quadraticCurveTo(3, 0, 0, -14); ctx.stroke();
    ctx.fillStyle = '#9ad1ff';
    for (const [dx, dy, a] of [[-11, -8, -0.8], [11, -12, 0.8], [0, -22, 0]]) {
      ctx.save(); ctx.translate(dx, dy); ctx.rotate(a);
      ctx.beginPath(); ctx.ellipse(0, 0, 8, 15, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, -20, 4.5, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

export function drawChest(ctx, chest, time) {
  const { x, y } = chest;
  shadow(ctx, x + 4, y + 8, 30, 10);
  if (!chest.opened) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 3 + chest.id * 2.1);
    const glow = ctx.createRadialGradient(x, y - 16, 2, x, y - 16, 54);
    glow.addColorStop(0, `rgba(255,215,110,${0.35 + pulse * 0.3})`); glow.addColorStop(1, 'rgba(255,200,80,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y - 16, 54, 0, TAU); ctx.fill();
    // sparkles rising off the lid
    ctx.fillStyle = '#ffe9a3';
    for (let i = 0; i < 4; i++) {
      const p = (time * 0.5 + i / 4 + chest.id * 0.37) % 1;
      ctx.globalAlpha = 1 - p;
      ctx.beginPath(); ctx.arc(x + Math.sin(i * 2.7 + chest.id) * 20, y - 34 - p * 34, 2.6, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#7a4a2a'; roundRect(ctx, -27, -18, 54, 30, 5); ctx.fill();
  ctx.fillStyle = '#96603a'; ctx.fillRect(-27, -18, 54, 9);
  if (chest.opened) {
    // lid thrown back, gold heaped inside
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.ellipse(0, -19, 22, 8, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffe9a3';
    for (const dx of [-12, 0, 12]) { ctx.beginPath(); ctx.arc(dx, -23, 5, 0, TAU); ctx.fill(); }
    ctx.save(); ctx.translate(-27, -18); ctx.rotate(-1.15);
    ctx.fillStyle = '#8a5a34'; roundRect(ctx, 0, -17, 54, 18, 8); ctx.fill();
    ctx.restore();
  } else {
    ctx.fillStyle = '#8a5a34';
    ctx.beginPath(); ctx.moveTo(-28, -16); ctx.quadraticCurveTo(0, -42, 28, -16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c98a3b'; ctx.fillRect(-28, -19, 56, 5);
    ctx.fillStyle = '#ffd166'; roundRect(ctx, -7, -24, 14, 17, 3); ctx.fill();
    ctx.fillStyle = '#7a4a00'; ctx.beginPath(); ctx.arc(0, -17, 3.4, 0, TAU); ctx.fill();
    ctx.fillRect(-1.6, -17, 3.2, 7);
  }
  ctx.fillStyle = '#5e3a1e'; ctx.fillRect(-27, -4, 54, 4);
  ctx.restore();
}

export function drawNpc(ctx, npc, time, showName = true) {
  drawPerson(ctx, npc.x, npc.y, { color: npc.color, scarf: '#ffffff', face: 1, walk: time * 0.001 + npc.x, hat: false, scale: 0.96 });
  if (!showName) return;
  ctx.font = '600 13px system-ui, sans-serif'; ctx.textAlign = 'center';
  const w = ctx.measureText(npc.name).width + 16;
  ctx.fillStyle = 'rgba(18,28,44,0.72)'; roundRect(ctx, npc.x - w / 2, npc.y - 104, w, 21, 10); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.fillText(npc.name, npc.x, npc.y - 89);
  ctx.fillStyle = '#ffd166'; ctx.font = 'bold 17px system-ui';
  ctx.fillText('!', npc.x, npc.y - 112 + Math.sin(time * 3 + npc.x) * 3);
}

export function landmarkLabel(ctx, lm) {
  ctx.font = '700 17px Georgia, serif'; ctx.textAlign = 'center';
  const label = `${lm.icon} ${lm.name}`;
  const w = ctx.measureText(label).width + 22;
  const y = lm.id === 'castle' ? lm.y - 268 : lm.id === 'lighthouse' ? lm.y - 186 : lm.y - 158;
  ctx.fillStyle = 'rgba(18,28,44,0.62)'; roundRect(ctx, lm.x - w / 2, y - 20, w, 28, 14); ctx.fill();
  ctx.fillStyle = lm.color; ctx.fillText(label, lm.x, y);
}

/** Berry bush: layered leaves, red berries when ripe. */
export function drawBush(ctx, b, time) {
  shadow(ctx, b.x + 5, b.y + 5, 30, 10);
  const sway = Math.sin(time * 1.4 + b.id * 2.1) * 1.6;
  for (const [dx, dy, r, l] of [[-18, -14, 20, 30], [18, -14, 20, 33], [0, -26, 24, 38], [0, -10, 22, 27]]) {
    ctx.fillStyle = `hsl(118 44% ${l}%)`;
    ctx.beginPath(); ctx.arc(b.x + dx + sway, b.y + dy, r, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,240,170,0.35)';
  ctx.beginPath(); ctx.arc(b.x - 8 + sway, b.y - 34, 10, 0, TAU); ctx.fill();
  for (let i = 0; i < b.berries * 3; i++) {
    const a = i * 2.4 + b.id, r = 12 + (i % 3) * 7;
    ctx.fillStyle = '#e6395c';
    ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * r + sway, b.y - 18 + Math.sin(a) * r * 0.6, 3.6, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * r - 1 + sway, b.y - 19 + Math.sin(a) * r * 0.6, 1.2, 0, TAU); ctx.fill();
  }
}

/** Fishing spot: expanding ripple rings and a leaping fish silhouette. */
export function drawFishSpot(ctx, s, time) {
  for (let i = 0; i < 3; i++) {
    const phase = (time * 0.4 + i / 3 + s.x * 0.001) % 1;
    ctx.strokeStyle = `rgba(255,255,255,${0.65 * (1 - phase)})`; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.ellipse(s.x, s.y, 10 + phase * 46, 4 + phase * 18, 0, 0, TAU); ctx.stroke();
  }
  const leap = Math.max(0, Math.sin(time * 1.1 + s.x));
  if (leap > 0.86) {
    ctx.save(); ctx.translate(s.x, s.y - (leap - 0.86) * 260); ctx.rotate(-0.6);
    ctx.fillStyle = 'rgba(220,245,255,0.95)';
    ctx.beginPath(); ctx.ellipse(0, 0, 15, 6, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(-22, -7); ctx.lineTo(-22, 7); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.font = '700 13px system-ui'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(16,26,42,0.66)';
  const w = ctx.measureText('🎣 ' + s.name).width + 16;
  roundRect(ctx, s.x - w / 2, s.y + 18, w, 22, 11); ctx.fill();
  ctx.fillStyle = '#dff4ff'; ctx.fillText('🎣 ' + s.name, s.x, s.y + 33);
}

/** Market stall: striped awning, crates and goods. */
export function drawStall(ctx, s, time) {
  shadow(ctx, s.x + 8, s.y + 26, 58, 14);
  ctx.fillStyle = '#8a6238'; ctx.fillRect(s.x - 46, s.y - 6, 92, 34);
  ctx.fillStyle = '#a87c48'; ctx.fillRect(s.x - 46, s.y - 6, 92, 8);
  for (const dx of [-40, 40]) { ctx.fillStyle = '#6e4c28'; ctx.fillRect(s.x + dx - 3, s.y - 58, 6, 56); }
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#fff6e6' : s.color;
    ctx.beginPath();
    ctx.moveTo(s.x - 56 + i * 19, s.y - 44); ctx.lineTo(s.x - 47 + i * 19, s.y - 66);
    ctx.lineTo(s.x - 28 + i * 19, s.y - 66); ctx.lineTo(s.x - 37 + i * 19, s.y - 44);
    ctx.closePath(); ctx.fill();
  }
  const goods = ['#ff8fab', '#ffd166', '#8affc1', '#ff6b6b', '#c9b8ff'];
  goods.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.arc(s.x - 34 + i * 17, s.y - 14 + Math.sin(time * 2 + i) * 1.2, 7, 0, TAU); ctx.fill();
  });
  ctx.font = '700 13px system-ui'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(16,26,42,0.7)';
  const w = ctx.measureText(s.name + ' · B shop').width + 16;
  roundRect(ctx, s.x - w / 2, s.y + 32, w, 22, 11); ctx.fill();
  ctx.fillStyle = '#ffe9bd'; ctx.fillText(s.name + ' · B shop', s.x, s.y + 47);
}

/** Lamp post with warm halo. */
export function drawLamp(ctx, l, time) {
  shadow(ctx, l.x + 4, l.y + 3, 14, 5);
  ctx.strokeStyle = '#4a3b2c'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(l.x, l.y - 52); ctx.stroke();
  const flick = 0.85 + Math.sin(time * 7 + l.x) * 0.15;
  const glow = ctx.createRadialGradient(l.x, l.y - 58, 2, l.x, l.y - 58, 52);
  glow.addColorStop(0, `rgba(255,214,110,${0.75 * flick})`); glow.addColorStop(1, 'rgba(255,180,60,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(l.x, l.y - 58, 52, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ffd166'; roundRect(ctx, l.x - 8, l.y - 68, 16, 20, 5); ctx.fill();
  ctx.strokeStyle = '#4a3b2c'; ctx.lineWidth = 2.4; ctx.stroke();
}

/** Wolf: grey pack hunter with ears, tail and glowing eyes. */
export function drawWolf(ctx, w, time) {
  const run = Math.sin(time * 11 + w.phase) * 5;
  shadow(ctx, w.x + 5, w.y + 6, 34, 10);
  ctx.save(); ctx.translate(w.x, w.y); ctx.scale(w.face, 1);
  if (w.hurt > 0) ctx.globalAlpha = 0.65;
  ctx.strokeStyle = '#5a6274'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (const [lx, ph] of [[-20, 0], [-10, 3.1], [16, 3.1], [26, 0]]) {
    ctx.beginPath(); ctx.moveTo(lx, -16); ctx.lineTo(lx + Math.sin(time * 11 + w.phase + ph) * 7, 2); ctx.stroke();
  }
  ctx.strokeStyle = '#78839a'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(-30, -30); ctx.quadraticCurveTo(-48, -38 + run * 0.4, -52, -22); ctx.stroke();
  const body = ctx.createLinearGradient(0, -48, 0, -12);
  body.addColorStop(0, '#8b96ad'); body.addColorStop(1, '#5f6a82');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(0, -30, 36, 17, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#aab4c8';
  ctx.beginPath(); ctx.ellipse(2, -22, 26, 9, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#78839a';
  ctx.beginPath(); ctx.arc(38, -42, 15, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(48, -38); ctx.lineTo(64, -32); ctx.lineTo(48, -28); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3c4356'; ctx.beginPath(); ctx.arc(63, -32, 3.4, 0, TAU); ctx.fill();
  for (const ex of [30, 42]) {
    ctx.fillStyle = '#5a6274';
    ctx.beginPath(); ctx.moveTo(ex - 5, -52); ctx.lineTo(ex, -66); ctx.lineTo(ex + 6, -52); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(43, -44, 3, 0, TAU); ctx.fill();
  ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(44, -44, 1.4, 0, TAU); ctx.fill();
  ctx.restore();
  if (w.hp < 5) {
    ctx.fillStyle = 'rgba(16,26,42,0.7)'; roundRect(ctx, w.x - 24, w.y - 84, 48, 8, 4); ctx.fill();
    ctx.fillStyle = '#ff6b8a'; roundRect(ctx, w.x - 22, w.y - 82, 44 * (w.hp / 5), 4, 2); ctx.fill();
  }
}

/** Drifting cloud shadows + god-ray shimmer over the whole view. */
export function drawCloudShadows(ctx, view, time) {
  for (let i = 0; i < 7; i++) {
    const x = view.x + ((i * 487 + time * 26) % (view.w + 520)) - 260;
    const y = view.y + ((i * 293) % Math.max(1, view.h));
    const g = ctx.createRadialGradient(x, y, 10, x, y, 190);
    g.addColorStop(0, 'rgba(40,60,80,0.13)'); g.addColorStop(1, 'rgba(40,60,80,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(x, y, 210, 86, 0.3, 0, TAU); ctx.fill();
  }
}
