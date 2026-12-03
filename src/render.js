// SPRINGTIDE rendering: flat shapes, bold colours, no gradients except the
// sky. A causeway between two seas, flat buildings, red-and-white posts,
// and low wide cars with slatted rears — drawn entirely in code.
import { VIEW, SEG_LEN } from './config.js';
import { isFlooded } from './physics.js';

const HORIZON = 272;

function hash01(n) {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
}

/** A car in three-quarter rear view from a high camera (Cio, 3 Dec):
 * the rear face and one flank at once, the roof visible from above,
 * and ALL FOUR wheels on the ground — far pair first, then the body,
 * then the near pair. Flat, bold, outlined. */
export function drawCarRearFlat(ctx, cx, baseY, w, color, brake = false) {
  const h = w * 0.56;
  const x = cx - w / 2;
  const y = baseY - h;
  const P = (u, v) => [x + u * w, y + v * h];
  const poly = (pts, fill) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    pts.forEach(([u, v], i) => { const [px, py] = P(u, v); i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py); });
    ctx.closePath();
    ctx.fill();
  };
  const wheel = (u, v, r, dark) => {
    const [wx, wy] = P(u, v);
    ctx.fillStyle = dark ? '#101215' : '#17181C';
    ctx.beginPath();
    ctx.ellipse(wx, wy, r * w, r * w * 1.08, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#C9CDD4';
    ctx.beginPath();
    ctx.arc(wx, wy, r * w * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3A3E45';
    ctx.beginPath();
    ctx.arc(wx, wy, r * w * 0.18, 0, Math.PI * 2);
    ctx.fill();
  };
  // Ground shadow.
  ctx.fillStyle = 'rgba(16,24,40,0.32)';
  ctx.beginPath();
  ctx.ellipse(cx, baseY - 1, w * 0.56, h * 0.07, 0, 0, Math.PI * 2);
  ctx.fill();
  // The far pair of wheels, peeking out from under the body.
  wheel(0.30, 0.90, 0.052, true);
  wheel(0.965, 0.90, 0.058, true);
  // The flank: nose at the left, deck rising to the rear at the right.
  poly([[0.03, 0.86], [0.02, 0.60], [0.10, 0.50], [0.30, 0.44], [0.42, 0.22], [0.60, 0.16], [0.74, 0.20], [0.84, 0.38], [0.88, 0.44], [0.88, 0.88], [0.80, 0.94], [0.10, 0.94]], color);
  // The rear face, a darker shade, carrying slats and the lights.
  poly([[0.84, 0.38], [0.975, 0.30], [0.99, 0.36], [0.99, 0.86], [0.88, 0.88], [0.88, 0.44]], 'rgba(0,0,0,0.20)');
  poly([[0.84, 0.38], [0.975, 0.30], [0.99, 0.36], [0.99, 0.86], [0.88, 0.88], [0.88, 0.44]], color);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  const [rx0, ry0] = P(0.895, 0.47); const [rx1, ry1] = P(0.985, 0.42); const [rx2, ry2] = P(0.985, 0.72); const [rx3, ry3] = P(0.895, 0.74);
  ctx.moveTo(rx0, ry0); ctx.lineTo(rx1, ry1); ctx.lineTo(rx2, ry2); ctx.lineTo(rx3, ry3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  for (let i = 0; i < 3; i += 1) {
    const [sx0, sy0] = P(0.905, 0.51 + i * 0.075); const [sx1, sy1] = P(0.978, 0.465 + i * 0.075);
    ctx.fillRect(sx0, sy0, sx1 - sx0, h * 0.035);
  }
  // Taillight on the rear face: dim at gas, glowing under braking.
  ctx.fillStyle = brake ? '#FF6A55' : '#9E2A20';
  if (brake) { ctx.shadowColor = '#FF5A4A'; ctx.shadowBlur = w * 0.05; }
  const [tx0, ty0] = P(0.885, 0.40);
  ctx.fillRect(tx0, ty0, w * 0.095, h * 0.07);
  ctx.shadowBlur = 0;
  // The roof, seen from the high camera, and the glass under it.
  poly([[0.42, 0.22], [0.52, 0.10], [0.78, 0.12], [0.74, 0.20], [0.60, 0.16]], 'rgba(255,255,255,0.20)');
  poly([[0.42, 0.22], [0.52, 0.10], [0.78, 0.12], [0.74, 0.20], [0.60, 0.16]], color);
  poly([[0.46, 0.40], [0.50, 0.24], [0.62, 0.20], [0.72, 0.24], [0.76, 0.42], [0.64, 0.46], [0.52, 0.44]], 'rgba(178,214,224,0.95)');
  // Wing across the rear: two pylons, a blade, an endplate.
  ctx.fillStyle = '#20242C';
  const [wp0, wp1] = P(0.80, 0.30); const [wp2, wp3] = P(0.97, 0.22);
  ctx.fillRect(wp0, wp1, w * 0.03, h * 0.10);
  ctx.fillRect(wp2, wp3, w * 0.03, h * 0.10);
  ctx.beginPath();
  const [wb0, wb1] = P(0.76, 0.16); const [wb2, wb3] = P(1.0, 0.08);
  ctx.moveTo(wb0, wb1); ctx.lineTo(wb2, wb3); ctx.lineTo(wb2, wb3 + h * 0.075); ctx.lineTo(wb0, wb1 + h * 0.075);
  ctx.closePath();
  ctx.fill();
  // Shoulder light, door line, side skirt on the flank.
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  ctx.fillRect(x + w * 0.05, y + h * 0.47, w * 0.78, h * 0.045);
  ctx.fillStyle = 'rgba(0,0,0,0.20)';
  ctx.fillRect(x + w * 0.06, y + h * 0.80, w * 0.80, h * 0.09);
  ctx.fillRect(x + w * 0.47, y + h * 0.46, w * 0.012, h * 0.36);
  // Headlight hint at the nose.
  ctx.fillStyle = '#F5E9B8';
  const [hx, hy] = P(0.025, 0.58);
  ctx.fillRect(hx, hy, w * 0.03, h * 0.09);
  // The near pair of wheels, in their arches.
  wheel(0.17, 0.88, 0.082, false);
  wheel(0.80, 0.88, 0.088, false);
  // A firm outline around flank and rear face — the sharpness.
  ctx.strokeStyle = 'rgba(13,26,46,0.9)';
  ctx.lineWidth = Math.max(1.5, w * 0.011);
  ctx.beginPath();
  [[0.03, 0.86], [0.02, 0.60], [0.10, 0.50], [0.30, 0.44], [0.42, 0.22], [0.60, 0.16], [0.74, 0.20], [0.84, 0.38], [0.975, 0.30], [0.99, 0.36], [0.99, 0.86], [0.88, 0.88]].forEach(([u, v], i) => { const [px, py] = P(u, v); i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py); });
  ctx.stroke();
}

function drawTrafficRear(ctx, cx, baseY, w, kind, seedN) {
  const tones = ['#D7E2EA', '#9DB8D2', '#F2D98C', '#B9D2B0'];
  const color = tones[Math.floor(hash01(seedN) * tones.length)];
  const h = w * (kind === 'truck' ? 0.95 : kind === 'van' ? 0.8 : 0.55);
  const x = cx - w / 2;
  const y = baseY - h;
  ctx.fillStyle = 'rgba(20,16,12,0.25)';
  ctx.beginPath();
  ctx.ellipse(cx, baseY - 1, w * 0.52, h * 0.06, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h * 0.94, w * 0.04);
  ctx.fill();
  ctx.fillStyle = 'rgba(14,40,70,0.55)';
  ctx.fillRect(x + w * 0.12, y + h * 0.12, w * 0.76, h * 0.3);
  ctx.fillStyle = '#D8402E';
  ctx.fillRect(x + w * 0.05, y + h * 0.72, w * 0.12, h * 0.08);
  ctx.fillRect(x + w * 0.83, y + h * 0.72, w * 0.12, h * 0.08);
  ctx.fillStyle = '#17181A';
  ctx.fillRect(x + w * 0.04, baseY - h * 0.14, w * 0.12, h * 0.14);
  ctx.fillRect(x + w * 0.84, baseY - h * 0.14, w * 0.12, h * 0.14);
}

/** The whole race view: sky, sea, buildings, the causeway, the field. */
export function drawRace(ctx, race) {
  const { width: W, height: H } = VIEW;
  const player = race.player;
  const segs = race.road.segments;
  const n = segs.length;
  const baseIdx = Math.floor(player.z / SEG_LEN);
  const baseOff = (player.z % SEG_LEN) / SEG_LEN;
  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, HORIZON + 60);
  if (race.squall) {
    sky.addColorStop(0, '#54749C');
    sky.addColorStop(0.55, '#87A3C0');
    sky.addColorStop(1, '#C3D2DE');
  } else {
    sky.addColorStop(0, '#2E8FE8');
    sky.addColorStop(0.6, '#6FC3F2');
    sky.addColorStop(1, '#D9F2FB');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, HORIZON + 40);
  // Sea on both sides.
  ctx.fillStyle = race.squall ? '#187BB0' : '#12B5E5';
  ctx.fillRect(0, HORIZON - 26, W, 66);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  for (let i = 0; i < 14; i += 1) {
    const wx = hash01(i * 7 + Math.floor(race.time * 0.4)) * W;
    ctx.fillRect(wx, HORIZON - 18 + (i % 4) * 13, 26 + (i % 3) * 14, 2.5);
  }
  // Far bank: flat building silhouettes.
  const bankCols = ['#A9C6E4', '#8FB2D9', '#BCD2EA', '#7FA3CC'];
  for (let i = 0; i < 16; i += 1) {
    const bw = 52 + hash01(i * 3) * 70;
    const bh = 40 + hash01(i * 5) * 90;
    const bx = i * 84 - 30 + Math.sin(i * 12.9) * 8;
    ctx.fillStyle = bankCols[i % bankCols.length];
    ctx.globalAlpha = 0.75;
    ctx.fillRect(bx, HORIZON - 24 - bh, bw, bh);
    ctx.globalAlpha = 1;
  }
  // Road segments: bend offsets accumulate NEAR to FAR (from the player
  // outward), then the road is painted far to near.
  const DRAW = 56;
  const offsets = [];
  {
    let x = 0;
    let dx = -(segAt(race, baseIdx).curve * baseOff) * 0.6;
    for (let i = 0; i < DRAW; i += 1) {
      offsets.push(x);
      x += dx;
      dx += segAt(race, baseIdx + i).curve * 0.028;
    }
  }
  const drawn = [];
  for (let i = DRAW - 1; i >= 0; i -= 1) {
    const idx = (baseIdx + i) % n;
    const seg = segs[idx];
    const pr = project(i - baseOff);
    const cxr = W / 2 - offsets[i] * pr.scale * 14 - player.x * pr.halfW * 0.92;
    drawn.push({ idx, seg, scale: pr.scale, projY: pr.y, halfW: pr.halfW, cxr, zDist: i - baseOff });
  }
  // Shoulders (sand) under the road.
  ctx.fillStyle = race.squall ? '#C9B896' : '#F6E3B4';
  ctx.fillRect(0, HORIZON + 30, W, H - HORIZON);
  for (let i = 0; i < drawn.length; i += 1) {
    const d = drawn[i];
    const next = drawn[i + 1] ?? d;
    const y1 = d.projY;
    const y2 = i === drawn.length - 1 ? H + 40 : next.projY;
    if (y2 <= y1) continue;
    const alt = d.idx % 2 === 0;
    // Sand shoulder.
    ctx.fillStyle = race.squall ? '#C9B896' : '#F6E3B4';
    ctx.beginPath();
    ctx.moveTo(d.cxr - d.halfW * 1.5, y1);
    ctx.lineTo(d.cxr + d.halfW * 1.5, y1);
    ctx.lineTo(next.cxr + next.halfW * 1.5, y2);
    ctx.lineTo(next.cxr - next.halfW * 1.5, y2);
    ctx.closePath();
    ctx.fill();
    // Asphalt.
    ctx.fillStyle = alt ? '#6E8FB4' : '#6486AC';
    ctx.beginPath();
    ctx.moveTo(d.cxr - d.halfW, y1);
    ctx.lineTo(d.cxr + d.halfW, y1);
    ctx.lineTo(next.cxr + next.halfW, y2);
    ctx.lineTo(next.cxr - next.halfW, y2);
    ctx.closePath();
    ctx.fill();
    // Flood water over the asphalt.
    if (isFlooded(race, d.idx, player.lap)) {
      ctx.fillStyle = 'rgba(18,140,195,0.55)';
      ctx.beginPath();
      ctx.moveTo(d.cxr - d.halfW, y1);
      ctx.lineTo(d.cxr + d.halfW, y1);
      ctx.lineTo(next.cxr + next.halfW, y2);
      ctx.lineTo(next.cxr - next.halfW, y2);
      ctx.closePath();
      ctx.fill();
    }
    // Centre dashes.
    if (d.idx % 2 === 0) {
      ctx.fillStyle = '#F3EFE2';
      const dw = Math.max(1.5, d.halfW * 0.03);
      ctx.fillRect(d.cxr - dw / 2, y1, dw, Math.max(1.5, (y2 - y1) * 0.5));
    }
    // Kerb posts.
    if (d.idx % 4 === 0 && d.scale > 0.04) {
      for (const s of [-1, 1]) {
        const px = d.cxr + s * d.halfW * 1.16;
        const ph = d.scale * 130;
        ctx.fillStyle = '#F3EFE2';
        ctx.fillRect(px - 2, y1 - ph, 4, ph);
        ctx.fillStyle = '#D8402E';
        ctx.fillRect(px - 2, y1 - ph, 4, ph * 0.4);
      }
    }
    // Side buildings on mid-distance segments, kept clear of the road.
    if (d.idx % 9 === 0 && d.scale > 0.06 && d.scale < 0.42) {
      const bh = d.scale * 430 * (0.5 + hash01(d.idx));
      const bw = d.scale * 470;
      ctx.fillStyle = ['#B9CFE6', '#A5C2E0', '#CBDCEF'][d.idx % 3];
      ctx.fillRect(d.cxr - d.halfW * 1.5 - bw, y1 - bh, bw, bh);
      ctx.fillStyle = 'rgba(18,48,92,0.45)';
      for (let wy = 0; wy < 3; wy += 1) for (let wx = 0; wx < 3; wx += 1) {
        if (hash01(d.idx * 31 + wy * 7 + wx) > 0.45) ctx.fillRect(d.cxr - d.halfW * 1.5 - bw + bw * (0.14 + wx * 0.3), y1 - bh + bh * (0.14 + wy * 0.3), bw * 0.16, bh * 0.16);
      }
    }
  }
  // Entities, far to near.
  const entities = [];
  for (const r of race.racers) {
    if (r.isPlayer) continue;
    entities.push({ kind: 'racer', obj: r, dz: relDist(race, r.z) });
  }
  for (const t of race.traffic) entities.push({ kind: 'traffic', obj: t, dz: relDist(race, t.z) });
  entities.sort((a, b) => b.dz - a.dz);
  for (const e of entities) {
    if (e.dz < 200 || e.dz > SEG_LEN * 40) continue;
    const pr = project(e.dz / SEG_LEN);
    const projY = pr.y;
    const halfW = pr.halfW;
    const cxr = W / 2 + (e.obj.x - player.x) * halfW * 0.92 + curveShift(race, e.dz);
    const w = halfW * 0.52;
    if (w < 8) continue;
    if (e.kind === 'racer') {
      drawCarRearFlat(ctx, cxr, projY + 6, w, e.obj.def.color, false);
      if (w > 60) {
        ctx.font = `700 ${Math.round(w * 0.13)}px 'Barlow Condensed', sans-serif`;
        ctx.textAlign = 'center';
        const label = e.obj.isBaron ? `⚑ ${e.obj.driver}` : e.obj.driver.split(' ')[0];
        const tw = ctx.measureText(label).width + 12;
        const lx = Math.max(tw / 2 + 4, Math.min(W - tw / 2 - 4, cxr));
        ctx.fillStyle = 'rgba(6,32,68,0.88)';
        ctx.fillRect(lx - tw / 2, projY - w * 0.62, tw, w * 0.17);
        ctx.fillStyle = '#FFF3D6';
        ctx.fillText(label, lx, projY - w * 0.49);
      }
    } else {
      drawTrafficRear(ctx, cxr, projY + 6, w * 0.78, e.obj.kind, e.obj.z);
    }
  }
  // Spray behind the player when steaming through flood.
  if (race.spray > 0) {
    ctx.fillStyle = 'rgba(220,235,238,0.5)';
    for (let i = 0; i < 12; i += 1) {
      const px = W / 2 + (hash01(i * 13 + Math.floor(race.time * 9)) - 0.5) * 420;
      const py = H - 60 - hash01(i * 7 + Math.floor(race.time * 9)) * 130;
      ctx.beginPath();
      ctx.arc(px, py, 8 + hash01(i) * 20, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // The hero car, seen from a camera a little higher and farther back.
  // Brake lights follow the pedal: lit only while the brake is held.
  const heroW = 336;
  const heroY = H - 118 + (race.shake > 0 ? (hash01(Math.floor(race.time * 40)) - 0.5) * 8 : 0);
  drawCarRearFlat(ctx, W / 2 - player.x * 130, heroY, heroW, player.def.color, race.brakeHeld);
  drawWind(ctx, race);
  // Rain.
  if (race.squall) {
    ctx.strokeStyle = 'rgba(230,238,240,0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 70; i += 1) {
      const rx = (hash01(i * 17 + Math.floor(race.time * 3)) * W + race.time * 130) % W;
      const ry = (hash01(i * 23) * H + race.time * 620) % H;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 7, ry + 22);
    }
    ctx.stroke();
  }
}

/** Wind, felt three ways: air streaks that stream past with speed, sand
 * wisps the sea wind drags across the causeway, and spray blowing off
 * the water. All of it strengthens with the car's speed. */
function drawWind(ctx, race) {
  const { width: W, height: H } = VIEW;
  const speedRatio = Math.min(1, race.player.speed / 300);
  const t = race.time;
  // Air streaks: thin lines rushing backward, denser and longer at speed.
  const streaks = Math.floor(6 + speedRatio * 22);
  ctx.strokeStyle = `rgba(255,250,238,${0.1 + speedRatio * 0.22})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < streaks; i += 1) {
    const seedN = i * 37.7;
    const sx = ((hash01(seedN) * W * 1.4 - t * (500 + speedRatio * 1500) * (0.6 + hash01(seedN + 1) * 0.7)) % (W * 1.4) + W * 1.4) % (W * 1.4) - W * 0.2;
    const sy = 120 + hash01(seedN + 2) * (H - 320);
    const len = 30 + speedRatio * 130 * (0.5 + hash01(seedN + 3));
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + len, sy - len * 0.04);
  }
  ctx.stroke();
  // Sand wisps crossing the road, blown from the left bank.
  for (let i = 0; i < 5; i += 1) {
    const seedN = i * 51.3;
    const wx = ((hash01(seedN) * W * 1.3 + t * (140 + speedRatio * 200)) % (W * 1.3)) - W * 0.15;
    const wy = H - 190 - hash01(seedN + 1) * 190 + Math.sin(t * 1.7 + seedN) * 9;
    const ww = 60 + hash01(seedN + 2) * 90;
    ctx.fillStyle = `rgba(232,214,164,${0.1 + speedRatio * 0.08})`;
    ctx.beginPath();
    ctx.ellipse(wx, wy, ww, ww * 0.13, -0.05, 0, Math.PI * 2);
    ctx.fill();
  }
  // Sea spray lifting off the water on the right bank.
  for (let i = 0; i < 4; i += 1) {
    const seedN = i * 77.9;
    const px = W * 0.72 + hash01(seedN) * W * 0.26;
    const py = HORIZON + 16 - ((t * 26 + seedN * 40) % 60);
    ctx.fillStyle = 'rgba(235,246,248,0.20)';
    ctx.beginPath();
    ctx.ellipse(px, py, 22 + hash01(seedN + 1) * 26, 6 + hash01(seedN + 2) * 5, -0.15, 0, Math.PI * 2);
    ctx.fill();
  }
  // Burning heat shimmers off the hero's exhausts.
  if (race.burning) {
    ctx.fillStyle = 'rgba(255,170,90,0.20)';
    for (let i = 0; i < 6; i += 1) {
      const bx = W / 2 - race.player.x * 130 + (hash01(i * 13 + Math.floor(t * 24)) - 0.5) * 130;
      const by = H - 96 + hash01(i * 7 + Math.floor(t * 24)) * 22;
      ctx.beginPath();
      ctx.ellipse(bx, by, 16 + hash01(i) * 22, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function segAt(race, idx) {
  const segs = race.road.segments;
  return segs[((idx % segs.length) + segs.length) % segs.length];
}

function relDist(race, z) {
  // Signed distance ahead of the player, in (-L/2, L/2]: negative is
  // behind and must never be drawn as if it were down the road.
  const L = race.road.totalLength;
  return ((z - race.player.z + L * 1.5) % L) - L / 2;
}

/** One projection for road and entities alike: dzSeg in segments ahead. */
function project(dzSeg) {
  const p = Math.min(1, Math.max(0, dzSeg) / 56);
  const s = 1 - p;
  return {
    y: HORIZON + (VIEW.height - HORIZON) * Math.pow(s, 2.0),
    halfW: VIEW.width * 0.55 * Math.pow(s, 1.75) + 2,
    scale: Math.pow(s, 1.75),
  };
}

function curveShift(race, dz) {
  // Approximate lateral shift from the road's bending between player and z.
  const segs = race.road.segments;
  const baseIdx = Math.floor(race.player.z / SEG_LEN);
  const steps = Math.min(40, Math.floor(dz / SEG_LEN));
  let shift = 0;
  let dx = 0;
  for (let i = 0; i < steps; i += 1) {
    shift += dx;
    dx += segs[(baseIdx + i) % segs.length].curve * 0.028;
  }
  return -shift * project(dz / SEG_LEN).scale * 14;
}
