'use strict';
/* fishart.js — draws every species as a little vector portrait on canvas.
   One body plan (tapered ellipse, forked tail, dorsal + pectoral fins, eye)
   with per-species pattern painters on top: perch stripes, trout spots,
   catfish whiskers, carp scales, pike beans, koi patches, a lantern lure.
   Used for the catch card, the collection log, and the fish you see
   thrashing under the surface mid-fight. */
window.LL = window.LL || {};

/* Draw fish `sp` centered at (0,0), facing +x, `len` pixels nose to tail.
   Caller translates/rotates/scales. opts: {silhouette, alpha, wiggle} */
LL.drawFish = function drawFish(ctx, sp, len, opts) {
  const o = opts || {};
  const wig = o.wiggle || 0; // -1..1 tail bend while swimming/fighting
  const bodyLen = len * 0.78;
  const depth = len * (sp.long ? 0.16 : 0.265);
  const noseX = bodyLen / 2;
  const tailX = -bodyLen / 2;
  const body = o.silhouette ? 'rgba(10,26,40,0.85)' : sp.body;
  const belly = o.silhouette ? 'rgba(10,26,40,0.85)' : sp.belly;
  const fin = o.silhouette ? 'rgba(10,26,40,0.85)' : sp.fin;

  ctx.save();
  if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
  if (!o.silhouette && sp.glow) {
    ctx.shadowColor = sp.glow;
    ctx.shadowBlur = len * 0.16;
  }

  // Tail fin, bent by the wiggle.
  const bend = wig * depth * 0.9;
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(tailX + len * 0.04, 0);
  ctx.quadraticCurveTo(tailX - len * 0.13, -depth * 0.8 + bend, tailX - len * 0.18, -depth * 0.92 + bend);
  ctx.quadraticCurveTo(tailX - len * 0.10, bend * 0.6, tailX - len * 0.18, depth * 0.92 + bend);
  ctx.quadraticCurveTo(tailX - len * 0.13, depth * 0.8 + bend, tailX + len * 0.04, 0);
  ctx.closePath();
  ctx.fill();

  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-bodyLen * 0.28, -depth * 0.78);
  ctx.quadraticCurveTo(0, -depth * 1.28, bodyLen * 0.22, -depth * 0.82);
  ctx.quadraticCurveTo(0, -depth * 0.95, -bodyLen * 0.28, -depth * 0.78);
  ctx.closePath();
  ctx.fill();

  // Body: pointed nose, deep middle, narrow wrist at the tail.
  const grad = ctx.createLinearGradient(0, -depth, 0, depth);
  grad.addColorStop(0, body);
  grad.addColorStop(0.62, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = o.silhouette ? body : grad;
  ctx.beginPath();
  ctx.moveTo(noseX, 0);
  ctx.bezierCurveTo(noseX * 0.55, -depth * 1.05, tailX * 0.4, -depth * 0.95, tailX, -depth * 0.28);
  ctx.lineTo(tailX, depth * 0.28);
  ctx.bezierCurveTo(tailX * 0.4, depth * 0.95, noseX * 0.55, depth * 1.0, noseX, 0);
  ctx.closePath();
  ctx.fill();

  if (!o.silhouette) {
    ctx.save();
    ctx.clip(); // patterns stay inside the body
    paintPattern(ctx, sp, bodyLen, depth);
    ctx.restore();
  }

  // Pectoral fin, swept back.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(noseX * 0.42, depth * 0.25);
  ctx.quadraticCurveTo(noseX * 0.05, depth * 1.05, -bodyLen * 0.12, depth * 0.95);
  ctx.quadraticCurveTo(noseX * 0.1, depth * 0.45, noseX * 0.42, depth * 0.25);
  ctx.closePath();
  ctx.fill();

  // Gill curve + eye + mouth.
  if (!o.silhouette) {
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.lineWidth = Math.max(1, len * 0.012);
    ctx.beginPath();
    ctx.arc(noseX * 0.52, 0, depth * 0.72, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = '#10151c';
    ctx.beginPath();
    ctx.arc(noseX * 0.72, -depth * 0.28, Math.max(1.6, len * 0.028), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(noseX * 0.72 + len * 0.01, -depth * 0.34, Math.max(0.8, len * 0.01), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.moveTo(noseX * 0.98, depth * 0.08);
    ctx.quadraticCurveTo(noseX * 0.86, depth * 0.2, noseX * 0.74, depth * 0.16);
    ctx.stroke();
    if (sp.pattern === 'whiskers') drawWhiskers(ctx, noseX, depth, len);
    if (sp.pattern === 'lantern') drawLure(ctx, noseX, depth, len, sp);
  }
  ctx.restore();
};

function paintPattern(ctx, sp, bodyLen, depth) {
  const x0 = -bodyLen / 2;
  switch (sp.pattern) {
    case 'stripes': { // perch: bold vertical bars
      ctx.fillStyle = 'rgba(38,66,32,0.55)';
      for (let i = 0; i < 6; i++) {
        const x = x0 + bodyLen * (0.18 + i * 0.14);
        ctx.beginPath();
        ctx.ellipse(x, 0, bodyLen * 0.035, depth * 1.05, 0.12, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'gill': { // bluegill: dark ear flap + faint bars
      ctx.fillStyle = 'rgba(20,40,70,0.75)';
      ctx.beginPath();
      ctx.ellipse(bodyLen * 0.30, -depth * 0.1, bodyLen * 0.055, depth * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(30,70,90,0.35)';
      for (let i = 0; i < 5; i++) {
        ctx.fillRect(x0 + bodyLen * (0.15 + i * 0.13), -depth, bodyLen * 0.03, depth * 2);
      }
      break;
    }
    case 'scales': { // carp: overlapping scale arcs
      ctx.strokeStyle = 'rgba(120,72,20,0.5)';
      ctx.lineWidth = Math.max(1, depth * 0.05);
      const r = depth * 0.34;
      for (let row = -2; row <= 2; row++) {
        for (let i = 0; i < 9; i++) {
          const x = x0 + bodyLen * 0.1 + i * r * 1.15 + (row % 2) * r * 0.5;
          const y = row * r * 0.85;
          ctx.beginPath();
          ctx.arc(x, y, r, -0.4, Math.PI + 0.4);
          ctx.stroke();
        }
      }
      break;
    }
    case 'spots': { // trout: pink band + pepper spots
      if (sp.stripe) {
        ctx.fillStyle = sp.stripe;
        ctx.globalAlpha = 0.55;
        ctx.fillRect(x0, -depth * 0.22, bodyLen, depth * 0.44);
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = 'rgba(30,40,50,0.65)';
      let seed = 7;
      for (let i = 0; i < 42; i++) {
        seed = (seed * 37 + 11) % 997;
        const x = x0 + (seed / 997) * bodyLen;
        seed = (seed * 37 + 11) % 997;
        const y = ((seed / 997) * 2 - 1) * depth * 0.8;
        ctx.beginPath();
        ctx.arc(x, y, depth * 0.055, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'beans': { // pike: pale bean spots on green
      ctx.fillStyle = 'rgba(232,228,180,0.8)';
      let seed = 13;
      for (let i = 0; i < 30; i++) {
        seed = (seed * 53 + 7) % 991;
        const x = x0 + (seed / 991) * bodyLen;
        seed = (seed * 53 + 7) % 991;
        const y = ((seed / 991) * 2 - 1) * depth * 0.75;
        ctx.beginPath();
        ctx.ellipse(x, y, depth * 0.16, depth * 0.07, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'lateral': { // bass: dark side stripe
      ctx.fillStyle = 'rgba(30,50,26,0.6)';
      ctx.beginPath();
      ctx.ellipse(0, depth * 0.05, bodyLen * 0.46, depth * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'plates': { // sturgeon: bony scute rows
      ctx.fillStyle = 'rgba(240,244,238,0.75)';
      for (let i = 0; i < 8; i++) {
        const x = x0 + bodyLen * (0.12 + i * 0.11);
        ctx.beginPath();
        ctx.moveTo(x, -depth * 0.28);
        ctx.lineTo(x + bodyLen * 0.04, 0);
        ctx.lineTo(x, depth * 0.28);
        ctx.lineTo(x - bodyLen * 0.04, 0);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'koi': { // golden koi: white patches over gold
      ctx.fillStyle = 'rgba(255,250,235,0.85)';
      const patches = [[-0.28, -0.3, 0.16], [0.02, 0.35, 0.13], [0.3, -0.2, 0.11]];
      for (const [fx, fy, fr] of patches) {
        ctx.beginPath();
        ctx.ellipse(fx * bodyLen, fy * depth, fr * bodyLen, fr * bodyLen * 0.62, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'moon': { // moonfish: pale crescent + sparkle dots
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.arc(bodyLen * 0.05, -depth * 0.15, depth * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = sp.body;
      ctx.beginPath();
      ctx.arc(bodyLen * 0.05 + depth * 0.2, -depth * 0.28, depth * 0.36, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'lantern': { // rows of glowing portholes
      ctx.fillStyle = '#ffe28a';
      for (let i = 0; i < 7; i++) {
        const x = x0 + bodyLen * (0.16 + i * 0.12);
        ctx.beginPath();
        ctx.arc(x, depth * 0.3, depth * 0.09, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'eel': {
      ctx.strokeStyle = 'rgba(70,90,100,0.5)';
      ctx.lineWidth = Math.max(1, depth * 0.06);
      ctx.beginPath();
      ctx.moveTo(x0, 0);
      ctx.lineTo(bodyLen / 2, 0);
      ctx.stroke();
      break;
    }
    default:
      break; // whiskers: plain slate body, the barbels do the talking
  }
}

function drawWhiskers(ctx, noseX, depth, len) {
  ctx.strokeStyle = 'rgba(230,236,238,0.9)';
  ctx.lineWidth = Math.max(1.2, len * 0.012);
  ctx.lineCap = 'round';
  const roots = [[0.95, 0.05, 1.5, 0.75], [0.92, 0.18, 1.35, 1.15], [0.9, -0.05, 1.45, -0.55]];
  for (const [rx, ry, tx, ty] of roots) {
    ctx.beginPath();
    ctx.moveTo(noseX * rx, depth * ry);
    ctx.quadraticCurveTo(noseX * (rx + 0.3), depth * (ry + ty) * 0.5, noseX * tx, depth * ty);
    ctx.stroke();
  }
}

function drawLure(ctx, noseX, depth, len, sp) {
  // The angler-fish lure: a stalk arcing over the head, tipped with light.
  ctx.strokeStyle = sp.fin;
  ctx.lineWidth = Math.max(1.5, len * 0.016);
  ctx.beginPath();
  ctx.moveTo(noseX * 0.55, -depth * 0.85);
  ctx.quadraticCurveTo(noseX * 1.05, -depth * 1.9, noseX * 1.35, -depth * 1.15);
  ctx.stroke();
  ctx.fillStyle = '#ffe28a';
  ctx.shadowColor = '#ffe28a';
  ctx.shadowBlur = len * 0.22;
  ctx.beginPath();
  ctx.arc(noseX * 1.35, -depth * 1.1, Math.max(3, len * 0.05), 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
}
