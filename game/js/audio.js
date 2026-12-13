'use strict';
/* audio.js — every sound is synthesized with WebAudio: plips, splashes,
   the reel's ratchet, a little coin chime. No audio files, works offline.
   The context only starts after the player's first press, per browser rules. */
window.LL = window.LL || {};

LL.audio = (function makeAudio() {
  let ctx = null;
  let master = null;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    return true;
  }

  function tone(freq, dur, type, gain, slideTo) {
    if (!ensure()) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain || 0.15, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(dur, gain, filterFreq) {
    if (!ensure()) return;
    const t = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq || 900;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(filter).connect(g).connect(master);
    src.start(t);
  }

  return {
    unlock: ensure,
    castWhoosh() { noise(0.35, 0.12, 1400); },
    plip() { tone(620, 0.16, 'sine', 0.18, 210); noise(0.08, 0.05, 2000); },
    nibble() { tone(880, 0.07, 'triangle', 0.08, 660); },
    bite() { tone(1175, 0.12, 'square', 0.07); setTimeout(() => tone(1568, 0.16, 'square', 0.07), 90); },
    hook() { noise(0.25, 0.2, 700); tone(330, 0.2, 'triangle', 0.14, 520); },
    reelTick() { tone(1900, 0.03, 'square', 0.03); },
    splash(big) { noise(big ? 0.55 : 0.3, big ? 0.3 : 0.16, 650); },
    snap() { tone(1400, 0.1, 'sawtooth', 0.12, 180); },
    coin() { tone(1319, 0.1, 'triangle', 0.12); setTimeout(() => tone(1760, 0.22, 'triangle', 0.12), 80); },
    quest() { [784, 988, 1175].forEach((f, i) => setTimeout(() => tone(f, 0.24, 'triangle', 0.12), i * 110)); },
    uiClick() { tone(740, 0.05, 'triangle', 0.06); },
  };
})();
