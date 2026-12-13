'use strict';
/* rng.js — tiny seeded random source so a lake can be replayed exactly.
   Everything random in the game draws from one stream: pass ?seed=N in the
   page address and the same casts, bites and fish come back in order. */
window.LL = window.LL || {};

LL.makeRng = function makeRng(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  function next() {
    // mulberry32: small, fast, good enough for fish.
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    range(lo, hi) { return lo + next() * (hi - lo); },
    int(lo, hi) { return lo + Math.floor(next() * (hi - lo + 1)); },
    pick(list) { return list[Math.floor(next() * list.length)]; },
    chance(p) { return next() < p; },
    // Weighted choice over [{weight, ...}] rows; returns the row.
    weighted(rows) {
      let total = 0;
      for (const row of rows) total += row.weight;
      let roll = next() * total;
      for (const row of rows) {
        roll -= row.weight;
        if (roll <= 0) return row;
      }
      return rows[rows.length - 1];
    },
  };
};

LL.clamp = function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; };
LL.lerp = function lerp(a, b, t) { return a + (b - a) * t; };
LL.smooth = function smooth(t) { return t * t * (3 - 2 * t); };
