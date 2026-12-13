'use strict';
/* game.js — Lantern Lake's heartbeat: the state machine that runs a cast
   from charge to catch card, the fight physics, particles, input, and the
   drawing of everything that moves (line, bobber, fish shadow, splashes).
   Scene, HUD and panels live in their own files; species odds in
   species.js. One seeded RNG stream drives it all, so ?seed=N replays a
   lake exactly, and ?demo=1 lets the angler fish by himself. */
window.LL = window.LL || {};

const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') || '20261214', 10);
const rng = LL.makeRng(seed);
const demoMode = params.get('demo') === '1';
const shotMode = params.get('shot') || '';

const SURFACE_Y = 470; // where bobbers float, in front of the far shore

function newGame() {
  return {
    phase: 'title', // title idle charging castFly waiting bite fight catchAnim dayEnd
    panel: null, // null | log | shop | help
    coins: 40,
    earned: 0,
    catches: 0,
    catchesToday: 0,
    nightCatches: 0,
    castsToday: 0,
    castsPerDay: 18,
    timeIdx: 0,
    spotIdx: 0,
    spot: LL.SPOTS[0],
    baitIdx: 0,
    gear: { rod: 0, line: 0, lantern: 0 },
    log: {},
    questsDone: {},
    bestToday: null,
    goalMet: false,
    // action state
    held: false,
    power: 0,
    powerDir: 1,
    aimZone: 0,
    bobber: null, // {x, y, vx...} while flying / floating
    waitTimer: 0,
    nibbleAt: [],
    biteTimer: 0,
    hooked: null,
    fishDist: 0,
    fishStamina: 1,
    tension: 0,
    snapTimer: 0,
    surge: { state: 'calm', timer: 1.2, pull: 0, telegraph: false },
    leap: 0,
    catchAnim: null,
    catchCard: null,
    rodAngle: -1.0,
    rodBend: 0,
    lean: 0,
    prompt: '',
    floaters: [],
    particles: [],
    rings: [],
    toast: null,
    demoTimer: 0,
    time: 0,
  };
}

const g = newGame();
window.__game = g;

function tensionCap() {
  return LL.GEAR[1].tiers[g.gear.line].tensionCap;
}
function rodCast() {
  return LL.GEAR[0].tiers[g.gear.rod].cast;
}
function lanternOn() {
  return g.gear.lantern > 0 || LL.TIMES[g.timeIdx].dark > 0.3;
}
function zoneForX(x) {
  if (x < 600) return 0;
  if (x < 878) return 1;
  return 2;
}
function castTargetX(power) {
  return LL.clamp(362 + power * 655 * rodCast(), 362, 1078);
}

/* ------------------------------------------------------------------ */
/* Flow                                                                */
/* ------------------------------------------------------------------ */

function startDay() {
  g.earned = 0;
  g.catchesToday = 0;
  g.castsToday = 0;
  g.timeIdx = 0;
  g.bestToday = null;
  g.goalMet = false;
  g.phase = 'idle';
}

function beginCharge() {
  g.phase = 'charging';
  g.power = 0.04;
  g.powerDir = 1;
  g.catchCard = null;
}

function releaseCast() {
  const targetX = castTargetX(g.power);
  const geo = LL.anglerGeometry(g);
  g.bobber = {
    x: geo.tipX, y: geo.tipY,
    x0: geo.tipX, y0: geo.tipY,
    x1: targetX, y1: SURFACE_Y + (zoneForX(targetX) * 14),
    t: 0, dur: 0.62 + g.power * 0.35,
  };
  g.phase = 'castFly';
  g.castsToday += 1;
  g.timeIdx = Math.min(LL.TIMES.length - 1, Math.floor(g.castsToday / 3));
  LL.audio.castWhoosh();
}

function bobberLands() {
  const b = g.bobber;
  b.x = b.x1;
  b.y = b.y1;
  splash(b.x, b.y, 14, 0.7);
  ring(b.x, b.y, 1);
  LL.audio.plip();
  g.phase = 'waiting';
  // Better bait-in-the-right-water bites sooner.
  const setup = currentSetup();
  const table = LL.biteTable(setup);
  const totalWeight = table.reduce((sum, row) => sum + row.weight, 0);
  g.waitTimer = LL.clamp(rng.range(3.4, 6.4) - totalWeight * 0.05, 1.8, 6.4);
  g.nibbleAt = [g.waitTimer * rng.range(0.35, 0.55), g.waitTimer * rng.range(0.68, 0.86)];
}

function currentSetup() {
  const zone = LL.ZONES[zoneForX(g.bobber ? g.bobber.x : 500)].id;
  return {
    zone,
    bait: LL.BAITS[g.baitIdx].id,
    time: LL.TIMES[g.timeIdx].id,
    spot: g.spot,
    lantern: lanternOn(),
  };
}

function startBite() {
  g.phase = 'bite';
  g.biteTimer = 0;
  g.hooked = LL.rollFish(rng, currentSetup());
  splash(g.bobber.x, g.bobber.y, 10, 0.6);
  ring(g.bobber.x, g.bobber.y, 1.4);
  LL.audio.bite();
}

function missBite(reason) {
  g.hooked = null;
  g.bobber = null;
  g.phase = 'idle';
  addFloater(g.spot.dockX + 330, 380, reason, '#f2a7a7', 26);
  checkDayEnd();
}

function hookFish() {
  const perfect = g.biteTimer < 0.3;
  g.phase = 'fight';
  g.fishDist = LL.clamp((g.bobber.x - 330) / 760, 0.3, 1);
  g.fishStamina = g.hooked.species.stamina;
  g.tension = 0.35;
  g.snapTimer = 0;
  g.leap = 0;
  g.surge = { state: 'calm', timer: rng.range(0.7, 1.4), pull: 0.25, telegraph: false };
  g.hooked.perfect = perfect;
  splash(g.bobber.x, g.bobber.y, 26, 1.1);
  LL.audio.hook();
  if (perfect) addFloater(g.bobber.x, g.bobber.y - 74, 'PERFECT!', '#ffd76a', 34);
}

function landFish() {
  const fish = g.hooked;
  const fx = fishX();
  g.catchAnim = { fish, t: 0, x0: fx, y0: SURFACE_Y + 6, x1: 296, y1: LL.VIEW.deckY - 34 };
  g.phase = 'catchAnim';
  g.hooked = null;
  g.bobber = null;
  splash(fx, SURFACE_Y + 8, 34, 1.3);
  ring(fx, SURFACE_Y + 8, 1.8);
  LL.audio.splash(true);
}

function recordCatch(fish) {
  g.coins += fish.coins;
  g.earned += fish.coins;
  g.catches += 1;
  g.catchesToday += 1;
  if (LL.TIMES[g.timeIdx].id === 'night') g.nightCatches += 1;
  if (!g.bestToday || fish.kg > g.bestToday.kg) g.bestToday = fish;
  if (g.earned >= LL.DAY_GOAL_COINS) g.goalMet = true;
  const entry = g.log[fish.species.id];
  const isNew = !entry;
  if (entry) {
    entry.count += 1;
    entry.bestKg = Math.max(entry.bestKg, fish.kg);
  } else {
    g.log[fish.species.id] = { count: 1, bestKg: fish.kg };
  }
  let quest = null;
  for (const q of LL.QUESTS) {
    if (!g.questsDone[q.id] && q.test(g, fish)) {
      g.questsDone[q.id] = true;
      g.coins += q.reward;
      quest = q;
      g.toast = { text: 'Quest complete: ' + q.name + '  +' + q.reward + ' coins', age: 0 };
      LL.audio.quest();
    }
  }
  return { isNew, quest };
}

function finishCatch() {
  const fish = g.catchAnim.fish;
  const { isNew, quest } = recordCatch(fish);
  g.catchCard = { fish, age: 0, isNew, quest, perfect: !!fish.perfect };
  g.catchAnim = null;
  g.phase = 'idle';
  addFloater(320, LL.VIEW.deckY - 120, '+' + fish.coins + ' coins', '#ffe9a8', 30);
  sparkle(296, LL.VIEW.deckY - 50, 22);
  LL.audio.coin();
  checkDayEnd();
}

function loseFish(reason) {
  const fx = fishX();
  splash(fx, SURFACE_Y + 6, 22, 1);
  addFloater(fx, SURFACE_Y - 66, reason, '#f2a7a7', 28);
  g.hooked = null;
  g.bobber = null;
  g.phase = 'idle';
  checkDayEnd();
}

function checkDayEnd() {
  if (g.castsToday >= g.castsPerDay && g.phase === 'idle') {
    g.phase = 'dayEnd';
    g.catchCard = null;
  }
}

/* ------------------------------------------------------------------ */
/* Fight model                                                         */
/* ------------------------------------------------------------------ */

/* Surge rhythm per fight style: calm window, telegraph, then the pull.
   Reading the telegraph (shadow turns, line lifts) is the whole skill. */
const FIGHT_STYLES = {
  dart: { calm: [0.7, 1.3], surge: [0.35, 0.6], pull: 0.75 },
  jump: { calm: [0.9, 1.6], surge: [0.4, 0.65], pull: 0.9 },
  dash: { calm: [0.6, 1.1], surge: [0.5, 0.8], pull: 0.85 },
  run: { calm: [1.1, 1.9], surge: [0.9, 1.5], pull: 1.0 },
  sulk: { calm: [0.8, 1.4], surge: [0.7, 1.1], pull: 0.62 },
  glow: { calm: [1.0, 1.7], surge: [0.55, 0.9], pull: 0.8 },
};

function updateSurge(dt) {
  const style = FIGHT_STYLES[g.hooked.species.fight];
  const s = g.surge;
  s.timer -= dt;
  const tired = LL.clamp(g.fishStamina / g.hooked.species.stamina, 0.25, 1);
  if (s.state === 'calm') {
    s.pull = LL.lerp(s.pull, 0.22 * tired, dt * 5);
    s.telegraph = s.timer < 0.45;
    if (s.timer <= 0) {
      s.state = 'surge';
      s.timer = rng.range(style.surge[0], style.surge[1]);
      s.telegraph = false;
      if (g.hooked.species.fight === 'jump' && rng.chance(0.75)) g.leap = 0.0001;
      splash(fishX(), SURFACE_Y + 4, 12, 0.8);
      LL.audio.splash(false);
    }
  } else {
    s.pull = LL.lerp(s.pull, style.pull * tired, dt * 7);
    if (s.timer <= 0) {
      s.state = 'calm';
      s.timer = rng.range(style.calm[0], style.calm[1]);
    }
  }
}

function updateFight(dt) {
  updateSurge(dt);
  const pull = g.surge.pull;
  const cap = tensionCap();
  const reeling = g.held;
  // Tension chases a target set by your hand and the fish's pull.
  const target = reeling ? 0.42 + pull * 0.78 : pull * 0.34;
  g.tension += (target - g.tension) * Math.min(1, dt * 4.2);
  if (reeling && Math.random() < dt * 9) LL.audio.reelTick();

  // Distance: you win ground in the lulls, lose it on runs.
  if (reeling) g.fishDist -= dt * (0.16 - pull * 0.1) * (g.tension > cap ? 0.2 : 1);
  else g.fishDist += dt * pull * 0.055;
  g.fishDist = LL.clamp(g.fishDist, 0, 1.2);

  // Stamina drains fastest under honest pressure.
  const pressure = LL.clamp(g.tension, 0, 1);
  g.fishStamina -= dt * (0.028 + pressure * 0.075);
  if (g.fishStamina < 0) g.fishStamina = 0;
  if (g.fishStamina === 0) g.fishDist -= dt * 0.1; // spent fish comes to hand

  // The line warns, then goes.
  if (g.tension > cap) {
    g.snapTimer += dt;
    if (g.snapTimer > 0.55) {
      LL.audio.snap();
      loseFish('LINE SNAPPED!');
      return;
    }
  } else {
    g.snapTimer = Math.max(0, g.snapTimer - dt * 2);
  }
  if (g.fishDist >= 1.18) { loseFish('It spooled you…'); return; }
  if (g.fishDist <= 0.045) { landFish(); return; }
  if (g.leap > 0) {
    g.leap += dt / 0.62;
    if (g.leap >= 1) {
      g.leap = 0;
      splash(fishX(), SURFACE_Y + 4, 20, 1);
      LL.audio.splash(false);
    }
  }
}

function fishX() {
  return 348 + g.fishDist * 690;
}
function fishY() {
  if (g.leap > 0) {
    const t = g.leap;
    return SURFACE_Y - Math.sin(t * Math.PI) * 96;
  }
  const depth = g.hooked && g.hooked.species.fight === 'sulk' ? 74 : 46;
  return SURFACE_Y + depth + Math.sin(g.time * 3.1) * 7;
}

/* ------------------------------------------------------------------ */
/* Particles, rings, floaters                                          */
/* ------------------------------------------------------------------ */

function splash(x, y, count, power) {
  for (let i = 0; i < count; i++) {
    g.particles.push({
      x: x + rng.range(-8, 8), y,
      vx: rng.range(-70, 70) * power, vy: rng.range(-190, -60) * power,
      r: rng.range(1.6, 3.8), age: 0, life: rng.range(0.4, 0.8),
      color: 'rgba(220,244,255,0.9)', grav: 520,
    });
  }
}
function sparkle(x, y, count) {
  for (let i = 0; i < count; i++) {
    g.particles.push({
      x: x + rng.range(-30, 30), y: y + rng.range(-16, 16),
      vx: rng.range(-26, 26), vy: rng.range(-64, -18),
      r: rng.range(1.6, 3.2), age: 0, life: rng.range(0.6, 1.2),
      color: 'rgba(255,215,106,0.95)', grav: -30,
    });
  }
}
function ring(x, y, scale) {
  g.rings.push({ x, y, r: 6, scale: scale || 1, age: 0 });
}
function addFloater(x, y, text, color, size) {
  g.floaters.push({ x, y, text, color, size: size || 26, age: 0 });
}

function updateFx(dt) {
  for (const p of g.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.grav * dt;
  }
  g.particles = g.particles.filter((p) => p.age < p.life);
  for (const r of g.rings) { r.age += dt; r.r += dt * 64 * r.scale; }
  g.rings = g.rings.filter((r) => r.age < 1.15);
  for (const f of g.floaters) { f.age += dt; f.y -= dt * 34; }
  g.floaters = g.floaters.filter((f) => f.age < 1.7);
  if (g.toast) g.toast.age += dt;
  if (g.catchCard) g.catchCard.age += dt;
}

/* ------------------------------------------------------------------ */
/* Update                                                              */
/* ------------------------------------------------------------------ */

function update(dt) {
  g.time += dt;
  updateFx(dt);
  if (demoMode && !shotMode) demoDrive(dt);
  if (g.panel) { g.prompt = ''; return; }

  switch (g.phase) {
    case 'title':
      g.prompt = '';
      g.rodAngle = LL.lerp(g.rodAngle, -1.0, dt * 4);
      break;
    case 'idle':
      g.prompt = 'Hold SPACE to cast  ·  ' + LL.BAITS[g.baitIdx].name + ' on the hook';
      g.rodAngle = LL.lerp(g.rodAngle, -1.0 + Math.sin(g.time * 1.4) * 0.03, dt * 5);
      g.rodBend = LL.lerp(g.rodBend, 0, dt * 5);
      g.lean = LL.lerp(g.lean, 0, dt * 5);
      break;
    case 'charging':
      g.power += g.powerDir * dt / 1.05;
      if (g.power >= 1) { g.power = 1; g.powerDir = -1; }
      if (g.power <= 0) { g.power = 0; g.powerDir = 1; }
      g.aimZone = zoneForX(castTargetX(g.power));
      g.prompt = 'Release to cast into the ' + LL.ZONES[g.aimZone].name;
      g.rodAngle = LL.lerp(g.rodAngle, -1.05 - g.power * 0.95, dt * 9);
      break;
    case 'castFly': {
      const b = g.bobber;
      b.t += dt / b.dur;
      const t = LL.clamp(b.t, 0, 1);
      b.x = LL.lerp(b.x0, b.x1, t);
      b.y = LL.lerp(b.y0, b.y1, t) - Math.sin(t * Math.PI) * (150 + g.power * 90);
      g.prompt = '';
      g.rodAngle = LL.lerp(g.rodAngle, -0.55, dt * 10);
      if (b.t >= 1) bobberLands();
      break;
    }
    case 'waiting': {
      g.prompt = 'Waiting… watch the bobber';
      g.rodAngle = LL.lerp(g.rodAngle, -0.82, dt * 5);
      g.waitTimer -= dt;
      for (let i = g.nibbleAt.length - 1; i >= 0; i--) {
        if (g.waitTimer <= g.nibbleAt[i]) {
          g.nibbleAt.splice(i, 1);
          ring(g.bobber.x, g.bobber.y, 0.7);
          LL.audio.nibble();
          g.bobber.dip = 0.28;
        }
      }
      if (g.bobber.dip > 0) g.bobber.dip -= dt;
      if (g.waitTimer <= 0) startBite();
      break;
    }
    case 'bite':
      g.biteTimer += dt;
      g.prompt = 'BITE! Press SPACE!';
      g.rodBend = LL.lerp(g.rodBend, 0.35, dt * 12);
      if (g.biteTimer > 0.85) missBite('Too slow — it spat the hook');
      break;
    case 'fight': {
      updateFight(dt);
      if (g.phase !== 'fight') break;
      g.prompt = g.surge.telegraph ? 'It is about to run — ease off!'
        : g.surge.state === 'surge' ? 'Surge! Let it run…'
          : 'Hold SPACE to reel';
      g.rodAngle = LL.lerp(g.rodAngle, -1.18, dt * 6);
      g.rodBend = LL.lerp(g.rodBend, LL.clamp(g.tension, 0, 1.2) * 0.85, dt * 8);
      g.lean = LL.lerp(g.lean, LL.clamp(g.tension, 0, 1), dt * 6);
      if (Math.random() < dt * 2.2) ring(fishX(), SURFACE_Y + 4, 0.9);
      break;
    }
    case 'catchAnim': {
      const a = g.catchAnim;
      a.t += dt / 0.95;
      g.prompt = '';
      g.rodAngle = LL.lerp(g.rodAngle, -1.25, dt * 6);
      g.lean = LL.lerp(g.lean, 0, dt * 4);
      if (a.t >= 1) finishCatch();
      break;
    }
    case 'dayEnd':
      g.prompt = '';
      break;
    default:
      break;
  }
}

/* The demo angler: charges, hooks on the bite, reels the lulls. */
function demoDrive(dt) {
  g.demoTimer -= dt;
  if (g.phase === 'title' && g.demoTimer <= 0) { pressStart(); g.demoTimer = 0.8; }
  else if (g.phase === 'idle' && g.demoTimer <= 0) {
    if (rng.chance(0.3)) setBait(rng.int(0, 3));
    if (rng.chance(0.25)) moveSpot(rng.chance(0.5) ? 1 : -1);
    pressStart();
    g.demoTimer = rng.range(0.45, 1.0);
  } else if (g.phase === 'charging' && g.demoTimer <= 0) pressEnd();
  else if (g.phase === 'bite' && g.biteTimer > 0.16) pressStart();
  else if (g.phase === 'fight') {
    const wantReel = g.surge.state === 'calm' && !g.surge.telegraph;
    if (wantReel && !g.held) g.held = true;
    if (!wantReel && g.held) g.held = false;
  } else if (g.phase === 'dayEnd' && g.demoTimer <= 0) { pressStart(); g.demoTimer = 1; }
}

/* ------------------------------------------------------------------ */
/* Input                                                               */
/* ------------------------------------------------------------------ */

function pressStart() {
  LL.audio.unlock();
  if (g.panel) return;
  g.held = true;
  if (g.phase === 'title') { startDay(); g.held = false; }
  else if (g.phase === 'dayEnd') { startDay(); g.held = false; }
  else if (g.phase === 'idle') beginCharge();
  else if (g.phase === 'bite') hookFish();
  else if (g.phase === 'waiting') {
    // Impatient: reel in and recast, the cast still counts.
    g.bobber = null;
    g.phase = 'idle';
    addFloater(g.spot.dockX + 320, 380, 'Reeled in early', '#cfe4f4', 24);
    checkDayEnd();
  }
}
function pressEnd() {
  g.held = false;
  if (g.phase === 'charging') releaseCast();
}
function setBait(i) {
  g.baitIdx = i;
  LL.audio.uiClick();
}
function moveSpot(dir) {
  if (g.phase !== 'idle' && g.phase !== 'title') return;
  g.spotIdx = LL.clamp(g.spotIdx + dir, 0, LL.SPOTS.length - 1);
  g.spot = LL.SPOTS[g.spotIdx];
  addFloater(g.spot.dockX + 60, 300, g.spot.name, '#ffe9a8', 24);
  LL.audio.uiClick();
}
function togglePanel(name) {
  g.panel = g.panel === name ? null : name;
  LL.audio.uiClick();
}
function buyGear(lineIdx) {
  const line = LL.GEAR[lineIdx];
  const next = g.gear[line.id] + 1;
  if (next >= line.tiers.length) return;
  const tier = line.tiers[next];
  if (g.coins < tier.price) {
    g.toast = { text: 'Not enough coins for the ' + tier.name, age: 0 };
    return;
  }
  g.coins -= tier.price;
  g.gear[line.id] = next;
  g.toast = { text: 'Bought: ' + tier.name, age: 0 };
  LL.audio.coin();
}

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const key = e.key.toLowerCase();
  if (key === ' ' || key === 'arrowup') { e.preventDefault(); pressStart(); }
  else if (key === 'a' || key === 'arrowleft') moveSpot(-1);
  else if (key === 'd' || key === 'arrowright') moveSpot(1);
  else if (key >= '1' && key <= '4') {
    const i = Number(key) - 1;
    if (g.panel === 'shop' && i < 3) buyGear(i);
    else if (!g.panel) setBait(i);
  } else if (key === 'l') togglePanel('log');
  else if (key === 's') togglePanel('shop');
  else if (key === 'h') togglePanel('help');
  else if (key === 'escape') g.panel = null;
});
window.addEventListener('keyup', (e) => {
  if (e.key === ' ' || e.key === 'ArrowUp') pressEnd();
});

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');
canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); pressStart(); });
window.addEventListener('pointerup', () => pressEnd());

/* ------------------------------------------------------------------ */
/* Action drawing: line, bobber, fish, splashes                        */
/* ------------------------------------------------------------------ */

function drawLineTo(ctx2, x, y, sag, taut) {
  const geo = LL.anglerGeometry(g);
  const midX = (geo.tipX + x) / 2;
  const midY = (geo.tipY + y) / 2 + sag;
  const danger = g.phase === 'fight' && g.tension > tensionCap() * 0.9;
  ctx2.strokeStyle = danger ? 'rgba(255,90,70,0.95)' : 'rgba(240,248,255,0.88)';
  ctx2.lineWidth = taut ? 2.2 : 1.6;
  ctx2.beginPath();
  ctx2.moveTo(geo.tipX, geo.tipY);
  if (taut && g.tension > 0.75) {
    // A singing line vibrates.
    const vib = Math.sin(g.time * 70) * 2.2;
    ctx2.quadraticCurveTo(midX, midY + vib, x, y);
  } else {
    ctx2.quadraticCurveTo(midX, midY, x, y);
  }
  ctx2.stroke();
}

function drawBobber(ctx2, x, y, dip) {
  const bob = Math.sin(g.time * 2.6 + x * 0.02) * 2.4 + (dip > 0 ? 7 : 0);
  ctx2.save();
  ctx2.translate(x, y + bob);
  ctx2.fillStyle = 'rgba(0,0,0,0.25)';
  ctx2.beginPath();
  ctx2.ellipse(0, 7, 13, 4, 0, 0, Math.PI * 2);
  ctx2.fill();
  ctx2.fillStyle = '#f4f1e6';
  ctx2.beginPath();
  ctx2.arc(0, 0, 9, 0, Math.PI * 2);
  ctx2.fill();
  ctx2.fillStyle = '#d64541';
  ctx2.beginPath();
  ctx2.arc(0, 0, 9, Math.PI, Math.PI * 2);
  ctx2.fill();
  ctx2.fillRect(-1.6, -19, 3.2, 11);
  ctx2.fillStyle = '#ffd76a';
  ctx2.beginPath();
  ctx2.arc(0, -20, 3.6, 0, Math.PI * 2);
  ctx2.fill();
  ctx2.restore();
  return y + bob;
}

function drawAction(ctx2) {
  // Ripple rings under everything.
  for (const r of g.rings) {
    ctx2.strokeStyle = 'rgba(230,246,255,' + Math.max(0, 0.55 - r.age * 0.48) + ')';
    ctx2.lineWidth = 2.2;
    ctx2.beginPath();
    ctx2.ellipse(r.x, r.y, r.r, r.r * 0.32, 0, 0, Math.PI * 2);
    ctx2.stroke();
  }

  if ((g.phase === 'castFly' || g.phase === 'waiting' || g.phase === 'bite') && g.bobber) {
    const b = g.bobber;
    const dip = g.phase === 'bite' ? 1 : (b.dip || 0);
    const by = g.phase === 'castFly' ? b.y : b.y + (g.phase === 'bite' ? 10 : 0);
    drawLineTo(ctx2, b.x, by - 8, g.phase === 'castFly' ? 26 : 54, false);
    drawBobber(ctx2, b.x, by, dip);
    if (g.phase === 'bite') {
      // The bite must read from across the room.
      const pop = 1 + Math.sin(g.time * 16) * 0.12;
      ctx2.save();
      ctx2.translate(b.x + 26, by - 58);
      ctx2.scale(pop, pop);
      ctx2.fillStyle = '#d64541';
      ctx2.beginPath();
      ctx2.arc(0, 0, 21, 0, Math.PI * 2);
      ctx2.fill();
      ctx2.strokeStyle = '#fff6e8';
      ctx2.lineWidth = 3;
      ctx2.stroke();
      ctx2.fillStyle = '#fff6e8';
      ctx2.font = 'bold 30px ' + LL.FONT;
      ctx2.textAlign = 'center';
      ctx2.textBaseline = 'middle';
      ctx2.fillText('!', 0, 2);
      ctx2.restore();
      ctx2.textAlign = 'left';
    }
  }

  if (g.phase === 'fight' && g.hooked) {
    const fx = fishX();
    const fy = fishY();
    const sp = g.hooked.species;
    const size = 92 + g.hooked.kg * 26;
    if (g.leap > 0) {
      // Airborne: full color, arcing, droplets flying.
      ctx2.save();
      ctx2.translate(fx, fy);
      ctx2.rotate(Math.cos(g.leap * Math.PI) * -0.7);
      ctx2.scale(-1, 1);
      LL.drawFish(ctx2, sp, size, { wiggle: Math.sin(g.time * 18) * 0.8 });
      ctx2.restore();
      drawLineTo(ctx2, fx - size * 0.32, fy, 8, true);
    } else {
      // Underwater shadow: species shape, thrashing, telegraphs the surge.
      const heading = g.surge.telegraph ? 1 : -1; // turns away before it runs
      ctx2.save();
      ctx2.translate(fx, fy);
      ctx2.scale(heading, 1);
      LL.drawFish(ctx2, sp, size, {
        silhouette: true,
        alpha: 0.62,
        wiggle: Math.sin(g.time * (g.surge.state === 'surge' ? 16 : 8)) * 0.85,
      });
      ctx2.restore();
      if (sp.glow) {
        const glow = ctx2.createRadialGradient(fx, fy, 4, fx, fy, 90);
        glow.addColorStop(0, 'rgba(160,225,255,0.4)');
        glow.addColorStop(1, 'rgba(160,225,255,0)');
        ctx2.fillStyle = glow;
        ctx2.fillRect(fx - 95, fy - 95, 190, 190);
      }
      drawLineTo(ctx2, fx + (heading < 0 ? -size * 0.34 : size * 0.34), fy - 6, 6, true);
      // Wake where the line cuts the surface.
      ctx2.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx2.lineWidth = 2.4;
      ctx2.beginPath();
      ctx2.ellipse(fx, SURFACE_Y + 3, 26 + Math.sin(g.time * 9) * 5, 7, 0, 0, Math.PI * 2);
      ctx2.stroke();
    }
  }

  if (g.phase === 'catchAnim' && g.catchAnim) {
    const a = g.catchAnim;
    const t = LL.clamp(a.t, 0, 1);
    const x = LL.lerp(a.x0, a.x1, LL.smooth(t));
    const y = LL.lerp(a.y0, a.y1, t) - Math.sin(t * Math.PI) * 210;
    if (Math.random() < 0.7) {
      g.particles.push({
        x, y: y + 12, vx: rng.range(-30, 30), vy: rng.range(10, 70),
        r: rng.range(1.6, 3.4), age: 0, life: 0.55,
        color: 'rgba(220,244,255,0.9)', grav: 420,
      });
    }
    ctx2.save();
    ctx2.translate(x, y);
    ctx2.rotate(LL.lerp(-0.5, 0.35, t) + Math.sin(g.time * 20) * 0.14);
    ctx2.scale(-1, 1);
    LL.drawFish(ctx2, a.fish.species, 118 + a.fish.kg * 30, { wiggle: Math.sin(g.time * 22) * 0.9 });
    ctx2.restore();
    drawLineTo(ctx2, x - 40, y, 16, true);
  }

  // Droplets and sparkles on top.
  for (const p of g.particles) {
    ctx2.save();
    ctx2.globalAlpha = LL.clamp(1 - p.age / p.life, 0, 1);
    ctx2.fillStyle = p.color;
    ctx2.beginPath();
    ctx2.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.restore();
  }
}

/* ------------------------------------------------------------------ */
/* Screenshot staging: real game state, arranged for the camera.       */
/* ?shot=cover|catch|log|shop builds a plausible mid-session lake      */
/* through the same recordCatch path a player would use.               */
/* ------------------------------------------------------------------ */

function stageShot(name) {
  const stageRng = LL.makeRng(777);
  const grant = (id, kg) => {
    const sp = LL.speciesById(id);
    const fish = {
      species: sp, kg,
      cm: Math.round(kg * sp.cmPerKg),
      coins: Math.max(4, Math.round(sp.coins * (0.55 + kg / sp.kg[1]))),
    };
    recordCatch(fish);
    return fish;
  };
  g.phase = 'idle';
  g.coins = 40;

  if (name === 'cover') {
    // Dusk at Pine Point, mid-fight with a rainbow trout on a spinner.
    grant('perch', 0.62); grant('bluegill', 0.31); grant('carp', 1.84);
    grant('bass', 1.22); grant('perch', 0.48); grant('trout', 0.94);
    g.timeIdx = 4; g.castsToday = 13; g.spotIdx = 1; g.spot = LL.SPOTS[1];
    g.baitIdx = 1; g.gear.lantern = 1;
    g.hooked = { species: LL.speciesById('trout'), kg: 2.14, cm: 77, coins: 118, perfect: true };
    g.phase = 'fight';
    g.fishDist = 0.52;
    g.fishStamina = 0.55;
    g.tension = 0.66;
    g.surge = { state: 'calm', timer: 0.4, pull: 0.3, telegraph: true };
    g.leap = 0.42; // trout mid-leap, line tight — the money frame
    g.prompt = 'It is about to run — ease off!';
  } else if (name === 'catch') {
    // The golden koi arcs out of the shallows at dawn, card already up.
    grant('bluegill', 0.28); grant('carp', 2.1); grant('perch', 0.55);
    grant('bass', 1.47); grant('trout', 1.18);
    g.timeIdx = 0; g.castsToday = 2; g.spotIdx = 0; g.spot = LL.SPOTS[0];
    g.baitIdx = 3;
    const koi = { species: LL.speciesById('koi'), kg: 1.36, cm: 46, coins: 512, perfect: true };
    g.catchAnim = { fish: koi, t: 0.46, x0: 560, y0: SURFACE_Y + 6, x1: 296, y1: LL.VIEW.deckY - 34 };
    g.phase = 'catchAnim';
    g.catchCard = { fish: koi, age: 1.2, isNew: true, quest: LL.QUESTS[5], perfect: true };
    g.prompt = '';
  } else if (name === 'log') {
    // A well-filled log at dusk.
    grant('bluegill', 0.38); grant('perch', 0.71); grant('carp', 2.64);
    grant('bass', 1.93); grant('trout', 2.21); grant('pike', 3.08);
    grant('catfish', 4.42); grant('eel', 0.96); grant('moonfish', 0.58);
    grant('perch', 0.44); grant('trout', 1.05);
    g.timeIdx = 4; g.castsToday = 14; g.spotIdx = 1; g.spot = LL.SPOTS[1];
    g.baitIdx = 0; g.gear.rod = 1; g.gear.lantern = 1;
    g.questsDone = { 'first-five': true, 'big-trout': true };
    g.panel = 'log';
  } else if (name === 'shop') {
    // Lantern night at The Drop, shopping for moonwire.
    grant('catfish', 3.86); grant('eel', 1.12); grant('moonfish', 0.74);
    grant('sturgeon', 6.2); grant('perch', 0.5); grant('bass', 1.31);
    g.timeIdx = 5; g.castsToday = 16; g.spotIdx = 2; g.spot = LL.SPOTS[2];
    g.baitIdx = 2; g.gear.rod = 1; g.gear.lantern = 2; g.coins = 684;
    g.panel = 'shop';
  }
  g.toast = null; // staged grants should not leave a toast hanging
  void stageRng;
}

/* ------------------------------------------------------------------ */
/* Main loop                                                           */
/* ------------------------------------------------------------------ */

if (shotMode) stageShot(shotMode);

let lastStamp = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastStamp) / 1000);
  lastStamp = now;
  // Staged shots hold their pose (particles still breathe).
  if (shotMode) {
    g.time += dt;
    updateFx(dt);
    if (g.phase === 'fight') {
      g.rodAngle = -1.18;
      g.rodBend = 0.58;
      g.lean = 0.66;
      if (Math.random() < dt * 3) ring(fishX(), SURFACE_Y + 4, 1);
      // Keep spray flying off the leaping trout so the pose stays alive.
      if (Math.random() < dt * 22) splash(fishX(), SURFACE_Y + 2, 4, 1.15);
    }
    if (shotMode === 'catch' && Math.random() < dt * 12) {
      splash(512, SURFACE_Y + 4, 3, 1.0);
      if (Math.random() < dt * 3) ring(512, SURFACE_Y + 6, 1.3);
    }
  } else {
    update(dt);
  }

  LL.drawScene(ctx, g, g.time);
  drawAction(ctx);
  if (g.phase !== 'title') LL.drawHud(ctx, g, g.time);
  if (g.catchCard && !g.panel) LL.drawCatchCard(ctx, g, g.time);
  if (g.phase === 'title') LL.drawTitle(ctx, g, g.time);
  if (g.phase === 'dayEnd') LL.drawDayEnd(ctx, g);
  if (g.panel === 'log') LL.drawLog(ctx, g);
  if (g.panel === 'shop') LL.drawShop(ctx, g);
  if (g.panel === 'help') LL.drawHelp(ctx, g);

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
