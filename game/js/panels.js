'use strict';
/* panels.js — full-screen overlays drawn over the living lake: title,
   help, the collection log, the tackle shop, the catch card and the
   end-of-day summary. The water keeps moving behind all of them. */
window.LL = window.LL || {};

function panelBox(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(7,16,32,0.88)';
  LL.roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,196,110,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function stars(ctx, x, y, n, size) {
  ctx.font = size + 'px ' + LL.FONT;
  ctx.textAlign = 'left';
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i < n ? '#f2c14e' : 'rgba(255,255,255,0.22)';
    ctx.fillText('★', x + i * (size * 0.95), y);
  }
}
LL.stars = stars;

LL.drawTitle = function drawTitle(ctx, g, t) {
  const { W, H } = LL.VIEW;
  ctx.fillStyle = 'rgba(6,12,26,0.34)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Lantern-glow title.
  ctx.save();
  ctx.shadowColor = 'rgba(255,170,70,0.85)';
  ctx.shadowBlur = 34;
  ctx.fillStyle = '#fff3d8';
  ctx.font = 'bold 92px ' + LL.FONT;
  ctx.fillText('LANTERN LAKE', W / 2, 168);
  ctx.restore();
  ctx.font = '600 25px ' + LL.FONT;
  ctx.fillStyle = '#ffd9a0';
  ctx.fillText('one dock, one lantern, twelve kinds of fish', W / 2, 228);

  panelBox(ctx, W / 2 - 360, 268, 720, 208);
  ctx.font = '600 21px ' + LL.FONT;
  ctx.fillStyle = '#eaf6ff';
  const lines = [
    'Hold SPACE to charge your cast, release to throw.',
    'Watch the bobber — press SPACE the instant it dives.',
    'Reel with SPACE held, but ease off when the fish surges:',
    'keep the needle out of the red or the line snaps.',
    'Earn ' + LL.DAY_GOAL_COINS + ' coins before the lantern burns out.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, W / 2, 306 + i * 34));

  const pulse = 0.75 + 0.25 * Math.sin(t * 3.2);
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.font = 'bold 30px ' + LL.FONT;
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('Press SPACE to start fishing', W / 2, 540);
  ctx.restore();
  ctx.font = '600 17px ' + LL.FONT;
  ctx.fillStyle = 'rgba(220,235,250,0.85)';
  ctx.fillText('A/D move spot   ·   1–4 bait   ·   L log   ·   S shop   ·   H help', W / 2, 582);
  ctx.textAlign = 'left';
};

LL.drawHelp = function drawHelp(ctx, g) {
  const { W, H } = LL.VIEW;
  ctx.fillStyle = 'rgba(6,12,26,0.45)';
  ctx.fillRect(0, 0, W, H);
  panelBox(ctx, W / 2 - 400, 84, 800, 480);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 34px ' + LL.FONT;
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('How to fish Lantern Lake', W / 2 - 356, 128);

  const rows = [
    ['SPACE / click', 'Hold to charge the cast, release to throw. Press again to hook, hold to reel.'],
    ['A / D or ← →', 'Move along the dock: Lantern Cove, Pine Point, The Drop. Each tilts the odds.'],
    ['1 – 4', 'Bait: worm, spinner, glow jig, bread. Predators chase flash; gentle fish take bread.'],
    ['Depth zones', 'Short cast = reed shallows, long cast = deep drop-off. Different fish live in each.'],
    ['The clock', 'Every cast moves the hour. Trout at dawn, catfish at dusk, moonfish only at night.'],
    ['The fight', 'Surges are telegraphed by the line and the shadow. Reel in the lulls, ease on runs.'],
    ['L / S', 'Collection log and tackle shop. Better rod, line and lantern change the game.'],
    ['The day', 'You get ' + g.castsPerDay + ' casts. Earn ' + LL.DAY_GOAL_COINS + ' coins to beat the day, then a new dawn breaks.'],
  ];
  let y = 176;
  for (const [key, desc] of rows) {
    ctx.font = 'bold 19px ' + LL.FONT;
    ctx.fillStyle = '#f2c14e';
    ctx.fillText(key, W / 2 - 356, y);
    ctx.font = '600 18px ' + LL.FONT;
    ctx.fillStyle = '#eaf6ff';
    wrapText(ctx, desc, W / 2 - 168, y, 520, 24);
    y += desc.length > 78 ? 58 : 42;
  }
  ctx.font = '600 17px ' + LL.FONT;
  ctx.fillStyle = 'rgba(220,235,250,0.8)';
  ctx.textAlign = 'center';
  ctx.fillText('Press H or ESC to return to the dock', W / 2, 532);
  ctx.textAlign = 'left';
};

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, cy);
      line = word;
      cy += lineHeight;
    } else line = trial;
  }
  if (line) ctx.fillText(line, x, cy);
}

LL.drawLog = function drawLog(ctx, g) {
  const { W, H } = LL.VIEW;
  ctx.fillStyle = 'rgba(6,12,26,0.45)';
  ctx.fillRect(0, 0, W, H);
  panelBox(ctx, 96, 74, W - 192, H - 132);
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 34px ' + LL.FONT;
  ctx.fillStyle = '#ffe9a8';
  ctx.textAlign = 'left';
  ctx.fillText('Collection Log', 136, 118);
  const found = Object.keys(g.log).length;
  ctx.font = 'bold 21px ' + LL.FONT;
  ctx.fillStyle = '#9fd8e8';
  ctx.textAlign = 'right';
  ctx.fillText(found + ' of ' + LL.SPECIES.length + ' species  ·  ' + g.catches + ' fish  ·  ' + g.earned + ' coins earned', W - 136, 118);
  ctx.textAlign = 'left';

  const cols = 4;
  const cw = (W - 192 - 64) / cols;
  const ch = 128;
  LL.SPECIES.forEach((sp, i) => {
    const cx = 128 + (i % cols) * cw;
    const cy = 148 + Math.floor(i / cols) * (ch + 12);
    const entry = g.log[sp.id];
    ctx.fillStyle = entry ? 'rgba(28,52,84,0.85)' : 'rgba(16,28,48,0.7)';
    LL.roundRect(ctx, cx, cy, cw - 12, ch, 12);
    ctx.fill();
    ctx.strokeStyle = entry ? 'rgba(255,205,130,0.4)' : 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.save();
    ctx.translate(cx + (cw - 12) / 2, cy + 44);
    LL.drawFish(ctx, sp, sp.long ? 138 : 108, { silhouette: !entry });
    ctx.restore();
    ctx.textAlign = 'center';
    if (entry) {
      ctx.font = 'bold 19px ' + LL.FONT;
      ctx.fillStyle = '#fff3d8';
      ctx.fillText(sp.name, cx + (cw - 12) / 2, cy + 88);
      ctx.font = '600 15px ' + LL.FONT;
      ctx.fillStyle = 'rgba(220,235,250,0.85)';
      ctx.fillText('best ' + entry.bestKg.toFixed(2) + ' kg  ·  ×' + entry.count, cx + (cw - 12) / 2, cy + 110);
    } else {
      ctx.font = 'bold 19px ' + LL.FONT;
      ctx.fillStyle = 'rgba(200,220,240,0.55)';
      ctx.fillText('? ? ?', cx + (cw - 12) / 2, cy + 88);
      ctx.font = '600 13px ' + LL.FONT;
      ctx.fillText(hintFor(sp), cx + (cw - 12) / 2, cy + 110);
    }
    ctx.textAlign = 'left';
    stars(ctx, cx + 12, cy + 18, sp.stars, 15);
  });

  ctx.font = '600 17px ' + LL.FONT;
  ctx.fillStyle = 'rgba(220,235,250,0.85)';
  ctx.textAlign = 'center';
  ctx.fillText('Quests:  ' + LL.QUESTS.map((q) => (g.questsDone[q.id] ? '✓ ' : '') + q.name).join('   ·   '), W / 2, H - 86);
  ctx.fillText('Press L or ESC to return', W / 2, H - 60);
  ctx.textAlign = 'left';
};

function hintFor(sp) {
  const zone = { shallows: 'Shallows', mid: 'Open water', deep: 'Deep' }[sp.zones[0]];
  const time = LL.TIMES.find((tm) => tm.id === sp.times[0]).name;
  const bait = LL.BAITS.find((b) => b.id === sp.baits[0]).name;
  return zone + ' · ' + time + ' · ' + bait;
}

LL.drawShop = function drawShop(ctx, g) {
  const { W, H } = LL.VIEW;
  ctx.fillStyle = 'rgba(6,12,26,0.45)';
  ctx.fillRect(0, 0, W, H);
  panelBox(ctx, 146, 74, W - 292, H - 132);
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 34px ' + LL.FONT;
  ctx.fillStyle = '#ffe9a8';
  ctx.textAlign = 'left';
  ctx.fillText('Tackle Shop', 190, 118);
  LL.coinIcon(ctx, W - 300, 118, 15);
  ctx.font = 'bold 27px ' + LL.FONT;
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(String(g.coins), W - 276, 119);

  let y = 168;
  LL.GEAR.forEach((line, li) => {
    const owned = g.gear[line.id];
    ctx.font = 'bold 22px ' + LL.FONT;
    ctx.fillStyle = '#9fd8e8';
    ctx.fillText(line.name, 190, y + 16);
    line.tiers.forEach((tier, ti) => {
      const x = 306 + ti * 230;
      const isOwned = ti <= owned;
      const isNext = ti === owned + 1;
      const afford = g.coins >= tier.price;
      ctx.fillStyle = isNext && afford ? 'rgba(94,64,16,0.92)' : 'rgba(24,44,72,0.85)';
      LL.roundRect(ctx, x, y - 8, 220, 104, 12);
      ctx.fill();
      ctx.strokeStyle = isNext ? 'rgba(255,205,130,0.85)' : 'rgba(255,255,255,0.14)';
      ctx.lineWidth = isNext ? 2.4 : 1.3;
      ctx.stroke();
      ctx.font = 'bold 17.5px ' + LL.FONT;
      ctx.fillStyle = isOwned ? '#a8e063' : '#fff3d8';
      ctx.fillText(tier.name, x + 14, y + 16);
      ctx.font = '600 14.5px ' + LL.FONT;
      ctx.fillStyle = 'rgba(226,240,252,0.88)';
      wrapText(ctx, tier.blurb, x + 14, y + 42, 192, 19);
      ctx.font = 'bold 17px ' + LL.FONT;
      if (ti === owned) {
        ctx.fillStyle = '#a8e063';
        ctx.fillText('EQUIPPED', x + 14, y + 82);
      } else if (isOwned) {
        ctx.fillStyle = 'rgba(200,220,240,0.6)';
        ctx.fillText('owned', x + 14, y + 82);
      } else if (isNext) {
        ctx.fillStyle = afford ? '#f2c14e' : '#e2708a';
        ctx.fillText((li + 1) + '  Buy · ' + tier.price + ' coins', x + 14, y + 82);
      } else {
        ctx.fillStyle = 'rgba(200,220,240,0.55)';
        ctx.fillText(tier.price + ' coins', x + 14, y + 82);
      }
    });
    y += 126;
  });

  ctx.font = '600 17px ' + LL.FONT;
  ctx.fillStyle = 'rgba(220,235,250,0.85)';
  ctx.textAlign = 'center';
  ctx.fillText('Press 1 / 2 / 3 to buy the next rod, line or lantern  ·  S or ESC to return', W / 2, H - 88);
  ctx.textAlign = 'left';
};

/* The catch card: the fish, its vital statistics, and what it paid. */
LL.drawCatchCard = function drawCatchCard(ctx, g, t) {
  const card = g.catchCard;
  if (!card) return;
  const fish = card.fish;
  const sp = fish.species;
  const slide = LL.smooth(LL.clamp(card.age / 0.45, 0, 1));
  const w = 408;
  const h = 252;
  const x = LL.VIEW.W - w - 34 + (1 - slide) * 460;
  const y = 150;
  panelBox(ctx, x, y, w, h);
  ctx.textBaseline = 'middle';
  if (card.isNew) {
    ctx.fillStyle = '#d64541';
    LL.roundRect(ctx, x + w - 148, y + 14, 132, 30, 15);
    ctx.fill();
    ctx.font = 'bold 16px ' + LL.FONT;
    ctx.fillStyle = '#fff6e8';
    ctx.textAlign = 'center';
    ctx.fillText('NEW SPECIES!', x + w - 82, y + 30);
    ctx.textAlign = 'left';
  }
  ctx.font = 'bold 15px ' + LL.FONT;
  ctx.fillStyle = '#9fd8e8';
  ctx.fillText(card.perfect ? 'PERFECT HOOK · CAUGHT' : 'CAUGHT', x + 24, y + 30);
  ctx.save();
  ctx.translate(x + w / 2, y + 102);
  ctx.rotate(Math.sin(t * 6) * 0.05 * Math.max(0, 1 - card.age));
  LL.drawFish(ctx, sp, sp.long ? 272 : 208, { wiggle: Math.sin(t * 9) * 0.5 * Math.max(0, 1 - card.age * 0.7) });
  ctx.restore();
  ctx.font = 'bold 31px ' + LL.FONT;
  ctx.fillStyle = '#fff3d8';
  ctx.fillText(sp.name, x + 24, y + 172);
  stars(ctx, x + 26, y + 202, sp.stars, 19);
  ctx.font = 'bold 21px ' + LL.FONT;
  ctx.fillStyle = '#eaf6ff';
  ctx.textAlign = 'right';
  ctx.fillText(fish.kg.toFixed(2) + ' kg · ' + fish.cm + ' cm', x + w - 24, y + 172);
  LL.coinIcon(ctx, x + w - 118, y + 204, 12);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('+' + fish.coins, x + w - 24, y + 205);
  ctx.textAlign = 'left';
  if (card.quest) {
    ctx.font = 'bold 16.5px ' + LL.FONT;
    ctx.fillStyle = '#a8e063';
    ctx.fillText('Quest complete: ' + card.quest.name + '  +' + card.quest.reward, x + 24, y + 232);
  }
};

LL.drawDayEnd = function drawDayEnd(ctx, g) {
  const { W, H } = LL.VIEW;
  ctx.fillStyle = 'rgba(6,12,26,0.5)';
  ctx.fillRect(0, 0, W, H);
  panelBox(ctx, W / 2 - 330, 118, 660, 412);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 42px ' + LL.FONT;
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(g.goalMet ? 'The lantern applauds you' : 'The lantern burns low', W / 2, 178);
  ctx.font = '600 22px ' + LL.FONT;
  ctx.fillStyle = '#eaf6ff';
  ctx.fillText(g.goalMet
    ? 'Day goal met: ' + g.earned + ' coins of fish.'
    : 'You earned ' + g.earned + ' of ' + LL.DAY_GOAL_COINS + ' coins today.', W / 2, 224);
  const rows = [
    ['Fish caught today', String(g.catchesToday)],
    ['Best fish', g.bestToday ? g.bestToday.species.name + ' · ' + g.bestToday.kg.toFixed(2) + ' kg' : '—'],
    ['Species in the log', Object.keys(g.log).length + ' of ' + LL.SPECIES.length],
    ['Coins in pocket', String(g.coins)],
  ];
  let y = 282;
  for (const [label, value] of rows) {
    ctx.textAlign = 'left';
    ctx.font = '600 21px ' + LL.FONT;
    ctx.fillStyle = 'rgba(220,235,250,0.85)';
    ctx.fillText(label, W / 2 - 250, y);
    ctx.textAlign = 'right';
    ctx.font = 'bold 22px ' + LL.FONT;
    ctx.fillStyle = '#fff3d8';
    ctx.fillText(value, W / 2 + 250, y);
    y += 44;
  }
  ctx.textAlign = 'center';
  ctx.font = 'bold 24px ' + LL.FONT;
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('Press SPACE for a new dawn', W / 2, 486);
  ctx.textAlign = 'left';
};
