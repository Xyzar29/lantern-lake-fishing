'use strict';
/* hud.js — everything that floats above the water: the top status bar,
   bait chips, the context prompt, cast-power arc and the fight meters.
   Kept out of the lake's way: dark glass pills, big readable type. */
window.LL = window.LL || {};

LL.FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

function pill(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill || 'rgba(10,22,40,0.78)';
  LL.roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,130,0.35)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
}

function coinIcon(ctx, x, y, r) {
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#8a5f10';
  ctx.font = 'bold ' + Math.round(r * 1.25) + 'px ' + LL.FONT;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('c', x, y + 1);
  ctx.restore();
}

function fishIcon(ctx, x, y, s, color) {
  ctx.fillStyle = color || '#9fd8e8';
  ctx.beginPath();
  ctx.ellipse(x, y, s, s * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - s * 0.85, y);
  ctx.lineTo(x - s * 1.5, y - s * 0.62);
  ctx.lineTo(x - s * 1.5, y + s * 0.62);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0a1626';
  ctx.beginPath();
  ctx.arc(x + s * 0.45, y - s * 0.12, s * 0.13, 0, Math.PI * 2);
  ctx.fill();
}
LL.coinIcon = coinIcon;
LL.fishIcon = fishIcon;

LL.drawHud = function drawHud(ctx, g, t) {
  const { W, H } = LL.VIEW;
  const time = LL.TIMES[g.timeIdx];

  // --- top status bar -------------------------------------------------
  pill(ctx, 14, 12, W - 28, 52, 'rgba(8,18,34,0.82)');
  ctx.textBaseline = 'middle';

  coinIcon(ctx, 46, 38, 14);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 26px ' + LL.FONT;
  ctx.textAlign = 'left';
  ctx.fillText(String(g.coins), 68, 39);
  ctx.font = '600 13px ' + LL.FONT;
  ctx.fillStyle = 'rgba(220,235,250,0.75)';
  ctx.fillText('coins', 70, 57);

  fishIcon(ctx, 196, 36, 15);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = 'bold 26px ' + LL.FONT;
  ctx.fillText(String(g.catches), 222, 39);
  ctx.font = '600 13px ' + LL.FONT;
  ctx.fillStyle = 'rgba(220,235,250,0.75)';
  ctx.fillText('caught', 224, 57);

  // Day goal progress: earn the quota before the lantern burns out.
  const goalT = LL.clamp(g.earned / LL.DAY_GOAL_COINS, 0, 1);
  ctx.font = 'bold 15px ' + LL.FONT;
  ctx.fillStyle = '#ffd9a0';
  ctx.fillText('Day goal  ' + g.earned + ' / ' + LL.DAY_GOAL_COINS, 330, 30);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  LL.roundRect(ctx, 330, 42, 240, 11, 6);
  ctx.fill();
  const goalGrad = ctx.createLinearGradient(330, 0, 570, 0);
  goalGrad.addColorStop(0, '#e07840');
  goalGrad.addColorStop(1, '#f2c14e');
  ctx.fillStyle = goalGrad;
  if (goalT > 0.01) {
    LL.roundRect(ctx, 330, 42, Math.max(12, 240 * goalT), 11, 6);
    ctx.fill();
  }
  if (g.goalMet) {
    ctx.fillStyle = '#a8e063';
    ctx.font = 'bold 15px ' + LL.FONT;
    ctx.fillText('GOAL MET', 582, 48);
  }

  // Clock: one pip per hour-step, current one lit.
  const clockX = 662;
  ctx.font = 'bold 19px ' + LL.FONT;
  ctx.fillStyle = '#eaf6ff';
  ctx.fillText(time.name, clockX, 30);
  for (let i = 0; i < LL.TIMES.length; i++) {
    const x = clockX + 4 + i * 26;
    ctx.fillStyle = i === g.timeIdx ? '#f2c14e' : 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.arc(x, 52, i === g.timeIdx ? 6.5 : 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.font = '600 13px ' + LL.FONT;
  ctx.fillStyle = 'rgba(220,235,250,0.75)';
  ctx.fillText('cast ' + (g.castsToday + 1) + '/' + g.castsPerDay, clockX + 162, 52);

  // Spot + menu hints, right side.
  ctx.textAlign = 'right';
  ctx.font = 'bold 19px ' + LL.FONT;
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(g.spot.name, W - 34, 30);
  ctx.font = '600 13.5px ' + LL.FONT;
  ctx.fillStyle = 'rgba(220,235,250,0.8)';
  ctx.fillText('A/D spot · L log · S shop · H help', W - 34, 53);
  ctx.textAlign = 'left';

  // --- bait chips, bottom left ---------------------------------------
  const chipY = H - 58;
  for (let i = 0; i < LL.BAITS.length; i++) {
    const bait = LL.BAITS[i];
    const x = 16 + i * 112;
    const active = i === g.baitIdx;
    pill(ctx, x, chipY, 104, 42, active ? 'rgba(146,84,22,0.92)' : 'rgba(10,22,40,0.72)');
    ctx.fillStyle = active ? '#fff3d8' : 'rgba(226,240,252,0.88)';
    ctx.font = 'bold 15.5px ' + LL.FONT;
    ctx.fillText(bait.key + '  ' + bait.name, x + 13, chipY + 22);
  }

  // --- context prompt, bottom center ----------------------------------
  if (g.prompt) {
    ctx.font = 'bold 23px ' + LL.FONT;
    const w = ctx.measureText(g.prompt).width + 52;
    const urgent = g.phase === 'bite';
    const pulse = urgent ? 1 + Math.sin(t * 14) * 0.035 : 1;
    ctx.save();
    ctx.translate(W / 2 + 118, H - 37);
    ctx.scale(pulse, pulse);
    pill(ctx, -w / 2, -24, w, 48, urgent ? 'rgba(178,44,32,0.94)' : 'rgba(8,18,34,0.85)');
    ctx.fillStyle = urgent ? '#fff6e8' : '#ffe9a8';
    ctx.textAlign = 'center';
    ctx.fillText(g.prompt, 0, 1);
    ctx.restore();
    ctx.textAlign = 'left';
  }

  // --- cast power arc ---------------------------------------------------
  if (g.phase === 'charging') {
    const geo = LL.anglerGeometry(g);
    const cx = geo.baseX + 66;
    const cy = geo.feetY - 128;
    ctx.strokeStyle = 'rgba(10,22,40,0.65)';
    ctx.lineWidth = 17;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, 62, Math.PI * 0.95, Math.PI * 1.95);
    ctx.stroke();
    const p = g.power;
    ctx.strokeStyle = p < 0.55 ? '#a8e063' : p < 0.85 ? '#f2c14e' : '#e2603f';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(cx, cy, 62, Math.PI * 0.95, Math.PI * (0.95 + p));
    ctx.stroke();
    ctx.fillStyle = '#fff6e8';
    ctx.font = 'bold 17px ' + LL.FONT;
    ctx.textAlign = 'center';
    const zone = LL.ZONES[g.aimZone];
    ctx.fillText(zone.name, cx, cy - 84);
    ctx.textAlign = 'left';
  }

  // --- fight meters -----------------------------------------------------
  if (g.phase === 'fight' && g.hooked) {
    const mw = 430;
    const mx = W / 2 - mw / 2;
    const my = H - 118;
    pill(ctx, mx - 18, my - 34, mw + 36, 66, 'rgba(8,18,34,0.85)');
    ctx.font = 'bold 15px ' + LL.FONT;
    ctx.fillStyle = '#ffd9a0';
    ctx.fillText('LINE TENSION', mx, my - 18);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#9fd8e8';
    ctx.fillText(g.hooked.species.name + '  ·  ' + g.hooked.kg.toFixed(2) + ' kg', mx + mw, my - 18);
    ctx.textAlign = 'left';
    // Track with green / amber / red bands; the cap moves with better line.
    const cap = LL.GEAR[1].tiers[g.gear.line].tensionCap;
    const frac = (v) => LL.clamp(v / (cap * 1.25), 0, 1);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    LL.roundRect(ctx, mx, my - 6, mw, 17, 8);
    ctx.fill();
    ctx.fillStyle = '#58b368';
    LL.roundRect(ctx, mx, my - 6, mw * frac(0.72), 17, 8);
    ctx.fill();
    ctx.fillStyle = '#f2c14e';
    ctx.fillRect(mx + mw * frac(0.72), my - 6, mw * (frac(0.92) - frac(0.72)), 17);
    ctx.fillStyle = '#d64541';
    ctx.fillRect(mx + mw * frac(0.92), my - 6, mw * (frac(cap) - frac(0.92)), 17);
    // Needle.
    const nx = mx + mw * frac(g.tension);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(nx - 7, my - 14);
    ctx.lineTo(nx + 7, my - 14);
    ctx.lineTo(nx, my - 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(nx - 2, my - 6, 4, 17);
    // Distance + stamina, one slim bar under tension.
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    LL.roundRect(ctx, mx, my + 16, mw, 9, 5);
    ctx.fill();
    ctx.fillStyle = '#6ec6e8';
    LL.roundRect(ctx, mx, my + 16, Math.max(9, mw * (1 - g.fishDist)), 9, 5);
    ctx.fill();
    ctx.font = '600 12.5px ' + LL.FONT;
    ctx.fillStyle = 'rgba(220,235,250,0.85)';
    ctx.fillText(g.fishStamina > 0.55 ? 'fish is fresh — ease off on surges'
      : g.fishStamina > 0.25 ? 'fish is tiring — keep steady pressure'
        : 'fish is spent — bring it home', mx, my + 40);
  }

  // --- quest toast -------------------------------------------------------
  if (g.toast && g.toast.age < 4.2) {
    const a = g.toast.age < 0.3 ? g.toast.age / 0.3 : g.toast.age > 3.6 ? (4.2 - g.toast.age) / 0.6 : 1;
    ctx.save();
    ctx.globalAlpha = LL.clamp(a, 0, 1);
    ctx.font = 'bold 20px ' + LL.FONT;
    const w = ctx.measureText(g.toast.text).width + 56;
    pill(ctx, W / 2 - w / 2, 78, w, 46, 'rgba(74,52,10,0.94)');
    ctx.fillStyle = '#ffe9a8';
    ctx.textAlign = 'center';
    ctx.fillText(g.toast.text, W / 2, 102);
    ctx.restore();
    ctx.textAlign = 'left';
  }

  // --- floating reward text ---------------------------------------------
  for (const f of g.floaters) {
    ctx.save();
    ctx.globalAlpha = LL.clamp(1.6 - f.age, 0, 1);
    ctx.font = 'bold ' + f.size + 'px ' + LL.FONT;
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(8,16,30,0.8)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
  ctx.textAlign = 'left';
};
