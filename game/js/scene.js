'use strict';
/* scene.js — paints the lake itself: sky by the hour, layered mountains,
   pine shores, reflective water, the wooden dock, the angler and the
   lantern. Pure drawing: it reads game state, never changes it. The action
   (line, bobber, fish) is drawn by game.js on top of this. */
window.LL = window.LL || {};

LL.VIEW = { W: 1152, H: 648, horizon: 322, deckY: 458 };

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
LL.mix = function mix(a, b, t) {
  const A = hexRgb(a);
  const B = hexRgb(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
  return 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')';
};

/* Where the angler stands and where the rod tip ends up, given the pose
   game.js asks for (rodAngle in radians, bend 0..1 toward the fish). */
LL.anglerGeometry = function anglerGeometry(g) {
  const baseX = g.spot.dockX;
  const feetY = LL.VIEW.deckY;
  const handX = baseX + 26;
  const handY = feetY - 74;
  const rodLen = 168;
  const tipX = handX + Math.cos(g.rodAngle) * rodLen;
  const tipY = handY + Math.sin(g.rodAngle) * rodLen + g.rodBend * 34;
  return { baseX, feetY, handX, handY, rodLen, tipX, tipY };
};

LL.drawScene = function drawScene(ctx, g, t) {
  const { W, H, horizon } = LL.VIEW;
  const time = LL.TIMES[g.timeIdx];
  drawSky(ctx, time, t);
  drawMountains(ctx, time);
  drawFarShore(ctx, time, t);
  drawWater(ctx, g, time, t);
  drawReedsAndPads(ctx, time, t);
  drawDock(ctx, g, time, t);
  drawAngler(ctx, g, time, t);
  if (time.dark > 0.4) drawFireflies(ctx, t);
  drawVignette(ctx);
};

function drawSky(ctx, time, t) {
  const { W, horizon } = LL.VIEW;
  const grad = ctx.createLinearGradient(0, 0, 0, horizon + 30);
  grad.addColorStop(0, time.sky[0]);
  grad.addColorStop(0.62, time.sky[1]);
  grad.addColorStop(1, time.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, horizon + 2);

  if (time.id === 'night') {
    // Deterministic star field + a fat moon with a halo.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    let seed = 41;
    for (let i = 0; i < 130; i++) {
      seed = (seed * 97 + 13) % 10007;
      const x = (seed / 10007) * W;
      seed = (seed * 97 + 13) % 10007;
      const y = (seed / 10007) * horizon * 0.82;
      const tw = 0.5 + 0.5 * Math.sin(t * 2 + i);
      ctx.globalAlpha = 0.35 + 0.6 * tw;
      ctx.fillRect(x, y, i % 9 === 0 ? 2.4 : 1.4, i % 9 === 0 ? 2.4 : 1.4);
    }
    ctx.globalAlpha = 1;
    const mx = 905;
    const my = 92;
    const halo = ctx.createRadialGradient(mx, my, 10, mx, my, 120);
    halo.addColorStop(0, 'rgba(210,230,255,0.5)');
    halo.addColorStop(1, 'rgba(210,230,255,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(mx - 130, my - 130, 260, 260);
    ctx.fillStyle = '#f4f0dc';
    ctx.beginPath();
    ctx.arc(mx, my, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(190,190,170,0.5)';
    for (const [dx, dy, r] of [[-12, -6, 7], [10, 12, 5], [14, -14, 4]]) {
      ctx.beginPath();
      ctx.arc(mx + dx, my + dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Sun disc riding the hour's height, warm at the edges of the day.
    const sx = 845;
    const sy = 34 + time.sunY * (horizon - 118);
    const warm = time.id === 'dawn' || time.id === 'dusk';
    const halo = ctx.createRadialGradient(sx, sy, 8, sx, sy, warm ? 210 : 140);
    halo.addColorStop(0, warm ? 'rgba(255,170,80,0.65)' : 'rgba(255,244,200,0.55)');
    halo.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(sx - 220, sy - 220, 440, 440);
    ctx.fillStyle = warm ? '#ffb35c' : '#fff3c4';
    ctx.beginPath();
    ctx.arc(sx, sy, warm ? 40 : 32, 0, Math.PI * 2);
    ctx.fill();
  }

  // Drifting clouds: soft stacked ellipses, tinted by the hour.
  ctx.fillStyle = time.id === 'night' ? 'rgba(30,48,80,0.55)' : 'rgba(255,240,225,0.75)';
  const clouds = [[180, 78, 1.1], [520, 52, 0.8], [760, 118, 1.25], [1020, 64, 0.9], [360, 140, 0.65]];
  for (let i = 0; i < clouds.length; i++) {
    const [cx, cy, s] = clouds[i];
    const x = ((cx + t * (4 + i)) % (W + 320)) - 160;
    cloudPuff(ctx, x, cy, s);
  }

  // Birds heading home at dawn and dusk.
  if (time.id === 'dawn' || time.id === 'dusk') {
    ctx.strokeStyle = 'rgba(30,34,58,0.8)';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const bx = ((i * 173 + t * 26) % (W + 120)) - 60;
      const by = 84 + (i % 3) * 26 + Math.sin(t * 2 + i * 2) * 5;
      const flap = Math.sin(t * 9 + i * 1.7) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 11, by - flap);
      ctx.quadraticCurveTo(bx - 4, by + 3, bx, by);
      ctx.quadraticCurveTo(bx + 4, by + 3, bx + 11, by - flap);
      ctx.stroke();
    }
  }
}

function cloudPuff(ctx, x, y, s) {
  ctx.beginPath();
  ctx.ellipse(x, y, 74 * s, 20 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 44 * s, y + 7 * s, 48 * s, 15 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 48 * s, y + 6 * s, 52 * s, 16 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 4 * s, y - 13 * s, 46 * s, 17 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

const RIDGE_FAR = [[0, 300], [130, 196], [265, 262], [410, 158], [560, 248], [700, 182], [845, 266], [985, 205], [1152, 282]];
const RIDGE_NEAR = [[0, 322], [180, 248], [340, 302], [520, 232], [690, 300], [880, 244], [1030, 300], [1152, 268]];

function ridgePath(ctx, pts) {
  const { W, horizon } = LL.VIEW;
  ctx.beginPath();
  ctx.moveTo(-10, horizon + 4);
  for (const [x, y] of pts) ctx.lineTo(x, y);
  ctx.lineTo(W + 10, horizon + 4);
  ctx.closePath();
}

function drawMountains(ctx, time) {
  // Far range, hazed toward the sky; near range, deep blue-green.
  ctx.fillStyle = LL.mix('#5d7fa6', time.sky[1], 0.45 + time.dark * 0.2);
  ridgePath(ctx, RIDGE_FAR);
  ctx.fill();
  // Snow caps on the two tallest far peaks.
  ctx.fillStyle = LL.mix('#ffffff', time.sky[2], 0.35);
  for (const [px, py] of [[410, 158], [700, 182], [130, 196]]) {
    ctx.beginPath();
    ctx.moveTo(px - 26, py + 30);
    ctx.lineTo(px, py);
    ctx.lineTo(px + 26, py + 30);
    ctx.lineTo(px + 9, py + 20);
    ctx.lineTo(px, py + 30);
    ctx.lineTo(px - 10, py + 19);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = LL.mix('#2c4f5e', time.sky[0], time.dark * 0.55);
  ridgePath(ctx, RIDGE_NEAR);
  ctx.fill();
}

function pine(ctx, x, baseY, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - h * 0.03, baseY - h * 0.16, h * 0.06, h * 0.16);
  for (let i = 0; i < 3; i++) {
    const w = h * (0.42 - i * 0.1);
    const y = baseY - h * (0.14 + i * 0.27);
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.lineTo(x, y - h * 0.42);
    ctx.lineTo(x + w / 2, y);
    ctx.closePath();
    ctx.fill();
  }
}

function drawFarShore(ctx, time, t) {
  const { W, horizon } = LL.VIEW;
  const shore = LL.mix('#1d3d3a', time.sky[0], time.dark * 0.5);
  // Tree line hugging the horizon.
  ctx.fillStyle = shore;
  ctx.beginPath();
  ctx.moveTo(0, horizon + 3);
  for (let x = 0; x <= W; x += 36) {
    ctx.lineTo(x + 18, horizon - 7 - ((x * 7) % 13));
    ctx.lineTo(x + 36, horizon + 3);
  }
  ctx.closePath();
  ctx.fill();
  let seed = 29;
  for (let i = 0; i < 46; i++) {
    seed = (seed * 61 + 17) % 5003;
    const x = (seed / 5003) * W;
    seed = (seed * 61 + 17) % 5003;
    const h = 22 + (seed / 5003) * 30;
    pine(ctx, x, horizon + 3, h, shore);
  }
  // A nearer pine point reaching in from the right edge.
  ctx.fillStyle = LL.mix('#16302e', time.sky[0], time.dark * 0.45);
  ctx.beginPath();
  ctx.moveTo(W, horizon + 66);
  ctx.quadraticCurveTo(W - 150, horizon + 26, W - 235, horizon + 8);
  ctx.lineTo(W, horizon + 2);
  ctx.closePath();
  ctx.fill();
  const sway = Math.sin(t * 0.8) * 1.5;
  pine(ctx, W - 52 + sway, horizon + 44, 118, LL.mix('#14302c', time.sky[0], time.dark * 0.45));
  pine(ctx, W - 118 - sway, horizon + 30, 88, LL.mix('#183832', time.sky[0], time.dark * 0.45));
  pine(ctx, W - 178 + sway, horizon + 18, 62, LL.mix('#1d4038', time.sky[0], time.dark * 0.45));
}

function drawWater(ctx, g, time, t) {
  const { W, H, horizon } = LL.VIEW;
  const deep = LL.mix('#145a74', time.sky[0], 0.15 + time.dark * 0.4);
  const shallow = LL.mix('#3aa7bd', time.sky[1], 0.13);
  const grad = ctx.createLinearGradient(0, horizon, 0, H);
  grad.addColorStop(0, shallow);
  grad.addColorStop(0.35, LL.mix(shallow, deep, 0.55));
  grad.addColorStop(1, deep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, horizon, W, H - horizon);
  // Sky reflection hugging the horizon line.
  const refl = ctx.createLinearGradient(0, horizon, 0, horizon + 64);
  refl.addColorStop(0, time.sky[2]);
  refl.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.save();
  ctx.globalAlpha = 0.34 - time.dark * 0.18;
  ctx.fillStyle = refl;
  ctx.fillRect(0, horizon, W, 64);
  ctx.restore();

  // The deep drop-off reads as darker water on the right.
  const drop = ctx.createLinearGradient(W * 0.72, 0, W, 0);
  drop.addColorStop(0, 'rgba(6,24,44,0)');
  drop.addColorStop(1, 'rgba(6,24,44,0.42)');
  ctx.fillStyle = drop;
  ctx.fillRect(W * 0.72, horizon, W * 0.28, H - horizon);

  // Sun/moon glitter path.
  const gx = time.id === 'night' ? 905 : 845;
  ctx.strokeStyle = time.id === 'night' ? 'rgba(200,226,255,0.5)' : 'rgba(255,205,130,0.55)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    const y = horizon + 8 + i * 9.4;
    const spread = 26 + i * 4.6;
    const wob = Math.sin(t * 2.2 + i * 1.9) * spread * 0.5;
    const len = 14 + ((i * 37) % 40) + i * 0.7;
    ctx.lineWidth = 2 + i * 0.05;
    ctx.globalAlpha = 0.16 + 0.5 * (0.5 + 0.5 * Math.sin(t * 3 + i * 2.7));
    ctx.beginPath();
    ctx.moveTo(gx + wob - len / 2, y);
    ctx.lineTo(gx + wob + len / 2, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Gentle shimmer rows across the whole lake.
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  for (let row = 0; row < 13; row++) {
    const y = horizon + 16 + row * 25;
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 9; i++) {
      const x = ((i * 151 + row * 67 + Math.sin(t * 0.9 + row + i) * 14) % (W + 80)) - 40;
      const len = 26 + ((row * 31 + i * 17) % 44);
      ctx.globalAlpha = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(t * 1.6 + i * 2.1 + row));
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len, y);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;

  // Lantern light pooling on the water by the dock after dark.
  if (time.dark > 0.2) {
    const lx = 118;
    const ly = horizon + 150;
    const pool = ctx.createRadialGradient(lx, ly, 8, lx, ly, 240);
    pool.addColorStop(0, 'rgba(255,190,90,' + (0.34 * time.dark) + ')');
    pool.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = pool;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.scale(1, 0.42);
    ctx.translate(-lx, -ly);
    ctx.fillRect(lx - 250, ly - 250, 500, 500);
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,205,120,0.65)';
    for (let i = 0; i < 12; i++) {
      const y = horizon + 96 + i * 13;
      const wob = Math.sin(t * 2.6 + i * 2.3) * 22;
      ctx.lineWidth = 2.4;
      ctx.globalAlpha = 0.2 + 0.55 * (0.5 + 0.5 * Math.sin(t * 3.4 + i * 1.8));
      ctx.beginPath();
      ctx.moveTo(lx + wob - 20 - i * 2, y);
      ctx.lineTo(lx + wob + 20 + i * 2, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}

function drawReedsAndPads(ctx, time, t) {
  const { horizon } = LL.VIEW;
  // Lily pads drifting in the shallows.
  const pads = [[392, 512, 26], [452, 556, 34], [540, 522, 22], [356, 584, 30], [618, 576, 26]];
  for (const [x, y, r] of pads) {
    const bob = Math.sin(t * 1.3 + x) * 2;
    ctx.fillStyle = LL.mix('#2f7a4a', time.sky[0], time.dark * 0.4);
    ctx.beginPath();
    ctx.ellipse(x, y + bob, r, r * 0.36, 0, 0.5, Math.PI * 2 - 0.5);
    ctx.lineTo(x, y + bob);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  // One pink lotus on the biggest pad.
  ctx.fillStyle = '#f2a7c3';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.ellipse(452 + i * 7, 548 + Math.abs(i) * 2, 6, 11 - Math.abs(i) * 2, i * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(452, 550, 4, 0, Math.PI * 2);
  ctx.fill();

  // Reed beds marking the shallows, cattails nodding.
  const reedColor = LL.mix('#2c6e46', time.sky[0], time.dark * 0.45);
  let seed = 53;
  for (let i = 0; i < 42; i++) {
    seed = (seed * 71 + 19) % 6007;
    const x = 322 + (seed / 6007) * 150;
    seed = (seed * 71 + 19) % 6007;
    const baseY = 468 + (seed / 6007) * 130;
    const h = 52 + (seed % 40);
    const sway = Math.sin(t * 1.4 + i * 1.3) * 4;
    ctx.strokeStyle = reedColor;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.quadraticCurveTo(x + sway * 0.4, baseY - h * 0.6, x + sway, baseY - h);
    ctx.stroke();
    if (i % 4 === 0) {
      ctx.fillStyle = '#7a4a26';
      ctx.beginPath();
      ctx.ellipse(x + sway, baseY - h - 7, 4.5, 13, sway * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  void horizon;
}

function drawDock(ctx, g, time, t) {
  const { deckY } = LL.VIEW;
  const dark = time.dark;
  // Posts going into the water, with ripple rings at their feet.
  ctx.fillStyle = '#4a3421';
  for (const px of [34, 150, 262]) {
    ctx.fillRect(px, deckY + 6, 17, 118);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 2; i++) {
      const r = 16 + ((t * 14 + i * 22 + px) % 44);
      ctx.globalAlpha = Math.max(0, 0.5 - r / 110);
      ctx.beginPath();
      ctx.ellipse(px + 8, deckY + 112, r, r * 0.3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  // Deck planks with a warm rim from the lantern side.
  const plank = ctx.createLinearGradient(0, deckY - 8, 0, deckY + 16);
  plank.addColorStop(0, LL.mix('#8a5f36', '#2c3a5e', dark * 0.45));
  plank.addColorStop(1, LL.mix('#5f3f22', '#1d2947', dark * 0.45));
  ctx.fillStyle = plank;
  ctx.beginPath();
  ctx.moveTo(-6, deckY + 14);
  ctx.lineTo(318, deckY + 14);
  ctx.lineTo(300, deckY - 9);
  ctx.lineTo(-6, deckY - 9);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,18,8,0.55)';
  ctx.lineWidth = 2;
  for (let x = 14; x < 312; x += 34) {
    ctx.beginPath();
    ctx.moveTo(x, deckY - 8);
    ctx.lineTo(x - 4, deckY + 13);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,196,110,' + (0.12 + dark * 0.3) + ')';
  ctx.fillRect(-6, deckY - 9, 312, 3);

  // Tackle box, bucket and a coiled rope: the angler lives here.
  ctx.fillStyle = '#b8452e';
  roundRect(ctx, 52, deckY - 30, 46, 24, 4);
  ctx.fill();
  ctx.fillStyle = '#8f3220';
  ctx.fillRect(52, deckY - 22, 46, 4);
  ctx.fillStyle = '#e8e2d4';
  ctx.fillRect(70, deckY - 24, 10, 7);
  ctx.fillStyle = '#7d8a94';
  ctx.beginPath();
  ctx.moveTo(282, deckY - 26);
  ctx.lineTo(310, deckY - 26);
  ctx.lineTo(306, deckY - 4);
  ctx.lineTo(286, deckY - 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(128, deckY - 6 - i * 4, 22 - i * 4, 7 - i, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Lantern post: the lake's namesake. Glow grows with gear tier and dark.
  const postX = 104;
  ctx.fillStyle = '#3d2b18';
  ctx.fillRect(postX - 4, deckY - 148, 8, 142);
  ctx.fillRect(postX - 4, deckY - 152, 40, 7);
  const lx = postX + 32;
  const ly = deckY - 118 + Math.sin(t * 1.7) * 2.5;
  ctx.strokeStyle = '#2c1f10';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(lx, deckY - 148);
  ctx.lineTo(lx, ly - 16);
  ctx.stroke();
  const tier = g.gear.lantern;
  const glowR = (86 + tier * 46) * (0.35 + dark * 0.85);
  const glow = ctx.createRadialGradient(lx, ly, 4, lx, ly, glowR);
  glow.addColorStop(0, 'rgba(255,206,110,' + (0.55 + dark * 0.4) + ')');
  glow.addColorStop(0.4, 'rgba(255,170,70,' + (0.22 + dark * 0.25) + ')');
  glow.addColorStop(1, 'rgba(255,150,50,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(lx - glowR, ly - glowR, glowR * 2, glowR * 2);
  // Lantern body: cap, glass, flame.
  ctx.fillStyle = '#2e2a33';
  ctx.beginPath();
  ctx.moveTo(lx - 13, ly - 12);
  ctx.lineTo(lx, ly - 24);
  ctx.lineTo(lx + 13, ly - 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(lx - 12, ly + 12, 24, 5);
  const glass = ctx.createLinearGradient(lx, ly - 12, lx, ly + 12);
  glass.addColorStop(0, '#ffe9b0');
  glass.addColorStop(1, '#ffb35c');
  ctx.fillStyle = glass;
  roundRect(ctx, lx - 10, ly - 12, 20, 25, 5);
  ctx.fill();
  const flick = 1 + Math.sin(t * 11) * 0.14 + Math.sin(t * 23) * 0.07;
  ctx.fillStyle = '#fff6d8';
  ctx.beginPath();
  ctx.ellipse(lx, ly + 3, 4.4 * flick, 8.5 * flick, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2e2a33';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(lx - 10, ly - 12);
  ctx.lineTo(lx - 10, ly + 13);
  ctx.moveTo(lx + 10, ly - 12);
  ctx.lineTo(lx + 10, ly + 13);
  ctx.stroke();
}

function drawAngler(ctx, g, time, t) {
  const geo = LL.anglerGeometry(g);
  const { baseX, feetY } = geo;
  const lean = g.lean || 0; // -1 leaning back against a fish, +1 lunging
  const bob = Math.sin(t * 1.8) * 1.6;
  const hipX = baseX + lean * -7;
  const hipY = feetY - 56 + bob;
  const shoulderX = hipX + 7 + lean * -13;
  const shoulderY = hipY - 44;
  const headX = shoulderX + 5;
  const headY = shoulderY - 17;

  // Soft shadow + lantern rim light on the deck.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(baseX + 8, feetY + 4, 42, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineCap = 'round';
  // Legs: waders, one foot braced forward.
  ctx.strokeStyle = '#33475e';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(baseX - 13, feetY - 24);
  ctx.lineTo(baseX - 15, feetY - 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(hipX + 4, hipY);
  ctx.lineTo(baseX + 22, feetY - 26);
  ctx.lineTo(baseX + 27, feetY - 2);
  ctx.stroke();
  // Boots.
  ctx.strokeStyle = '#22303f';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(baseX - 15, feetY - 3);
  ctx.lineTo(baseX - 4, feetY - 3);
  ctx.moveTo(baseX + 27, feetY - 3);
  ctx.lineTo(baseX + 40, feetY - 3);
  ctx.stroke();

  // Jacket torso, amber like the lantern light.
  ctx.strokeStyle = LL.mix('#c96a2e', '#5e3a5e', time.dark * 0.35);
  ctx.lineWidth = 24;
  ctx.beginPath();
  ctx.moveTo(hipX, hipY + 4);
  ctx.lineTo(shoulderX, shoulderY + 6);
  ctx.stroke();
  // Scarf tail fluttering.
  ctx.strokeStyle = '#d64541';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 2, shoulderY + 2);
  ctx.quadraticCurveTo(shoulderX - 22, shoulderY + 10 + Math.sin(t * 5) * 4,
    shoulderX - 34, shoulderY + 26 + Math.sin(t * 5 + 1) * 6);
  ctx.stroke();

  // Head + straw hat.
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(headX, headY, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8b34b';
  ctx.beginPath();
  ctx.ellipse(headX + 2, headY - 8, 24, 6.5, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(headX + 1, headY - 13, 13, 9, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b8452e';
  ctx.fillRect(headX - 12, headY - 11, 26, 4);

  // Arms reaching to the rod grip.
  ctx.strokeStyle = LL.mix('#b85c26', '#52334f', time.dark * 0.35);
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(shoulderX + 4, shoulderY + 8);
  ctx.quadraticCurveTo(shoulderX + 26, shoulderY + 30, geo.handX, geo.handY);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(shoulderX, shoulderY + 12);
  ctx.quadraticCurveTo(shoulderX + 18, shoulderY + 42, geo.handX - 13, geo.handY + 11);
  ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(geo.handX, geo.handY, 6.5, 0, Math.PI * 2);
  ctx.arc(geo.handX - 13, geo.handY + 11, 6, 0, Math.PI * 2);
  ctx.fill();

  // The rod: tapered, bending toward the fish when the line is tight.
  const buttX = geo.handX - Math.cos(g.rodAngle) * 30;
  const buttY = geo.handY - Math.sin(g.rodAngle) * 30;
  const midX = geo.handX + Math.cos(g.rodAngle) * geo.rodLen * 0.55;
  const midY = geo.handY + Math.sin(g.rodAngle) * geo.rodLen * 0.55 + g.rodBend * 10;
  ctx.strokeStyle = '#5a3d22';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(buttX, buttY);
  ctx.lineTo(geo.handX, geo.handY);
  ctx.stroke();
  ctx.strokeStyle = '#7a5230';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(geo.handX, geo.handY);
  ctx.quadraticCurveTo(midX, midY, geo.tipX, geo.tipY);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#2e2a33';
  ctx.beginPath();
  ctx.arc(geo.handX - 4, geo.handY + 13, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c9a86a';
  ctx.beginPath();
  ctx.arc(geo.handX - 4, geo.handY + 13, 3.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawFireflies(ctx, t) {
  for (let i = 0; i < 26; i++) {
    const x = 60 + ((i * 197) % 760) + Math.sin(t * 0.7 + i * 2.4) * 26;
    const y = 360 + ((i * 89) % 210) + Math.cos(t * 0.9 + i * 1.7) * 16;
    const glow = 0.5 + 0.5 * Math.sin(t * 2.4 + i * 3.1);
    ctx.fillStyle = 'rgba(255,232,150,' + (0.15 + glow * 0.75) + ')';
    ctx.beginPath();
    ctx.arc(x, y, 2.2 + glow * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawVignette(ctx) {
  const { W, H } = LL.VIEW;
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  v.addColorStop(0, 'rgba(6,10,24,0)');
  v.addColorStop(1, 'rgba(6,10,24,0.34)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
LL.roundRect = roundRect;
