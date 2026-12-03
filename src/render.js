// TIDEBREAK rendering: flat shapes, bold colours, no gradients except the
// sky. A causeway between two seas, flat buildings, red-and-white posts,
// and low wide cars with slatted rears — drawn entirely in code.
import { VIEW, SEG_LEN } from './config.js';
import { isFlooded } from './physics.js';

const HORIZON = 272;

function hash01(n) {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
}

/** A car from behind, flat but sculpted: haunches, a glasshouse with
 * pillars, a wing with endplates, a slatted rear panel over a diffuser,
 * twin exhausts, and wide wheels tucked under arches. */
export function drawCarRearFlat(ctx, cx, baseY, w, color, brake = false) {
  const h = w * 0.54;
  const x = cx - w / 2;
  const y = baseY - h;
  // Ground shadow.
  ctx.fillStyle = 'rgba(20,16,12,0.32)';
  ctx.beginPath();
  ctx.ellipse(cx, baseY - 1, w * 0.54, h * 0.075, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing: two pylons, a blade, and endplates.
  ctx.fillStyle = '#23262B';
  ctx.fillRect(cx - w * 0.27, y + h * 0.1, w * 0.045, h * 0.13);
  ctx.fillRect(cx + w * 0.225, y + h * 0.1, w * 0.045, h * 0.13);
  ctx.beginPath();
  ctx.roundRect(cx - w * 0.47, y + h * 0.015, w * 0.94, h * 0.085, w * 0.02);
  ctx.fill();
  ctx.fillRect(cx - w * 0.47, y - h * 0.01, w * 0.035, h * 0.14);
  ctx.fillRect(cx + w * 0.435, y - h * 0.01, w * 0.035, h * 0.14);
  // Glasshouse: roof and raked pillars, narrower than the body.
  ctx.fillStyle = '#222E39';
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.315, y + h * 0.46);
  ctx.lineTo(cx - w * 0.235, y + h * 0.15);
  ctx.quadraticCurveTo(cx, y + h * 0.1, cx + w * 0.235, y + h * 0.15);
  ctx.lineTo(cx + w * 0.315, y + h * 0.46);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(170,205,218,0.5)';
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.2, y + h * 0.42);
  ctx.lineTo(cx - w * 0.155, y + h * 0.2);
  ctx.lineTo(cx + w * 0.05, y + h * 0.2);
  ctx.lineTo(cx + w * 0.02, y + h * 0.42);
  ctx.closePath();
  ctx.fill();
  // The roof plane, seen from the high camera (Cio's reference, 3 Dec):
  // a flat lit surface on top of the glasshouse, firmly outlined.
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.185, y + h * 0.185);
  ctx.lineTo(cx - w * 0.115, y + h * 0.115);
  ctx.lineTo(cx + w * 0.115, y + h * 0.115);
  ctx.lineTo(cx + w * 0.185, y + h * 0.185);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(13,26,46,0.65)';
  ctx.lineWidth = Math.max(1, w * 0.008);
  ctx.stroke();
  // Body with haunches: shoulders curve out over the rear wheels.
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.02, baseY - h * 0.05);
  ctx.lineTo(x + w * 0.005, y + h * 0.52);
  ctx.quadraticCurveTo(x + w * 0.01, y + h * 0.38, x + w * 0.09, y + h * 0.35);
  ctx.lineTo(cx - w * 0.315, y + h * 0.33);
  ctx.quadraticCurveTo(cx, y + h * 0.29, cx + w * 0.315, y + h * 0.33);
  ctx.lineTo(x + w * 0.91, y + h * 0.35);
  ctx.quadraticCurveTo(x + w * 0.99, y + h * 0.38, x + w * 0.995, y + h * 0.52);
  ctx.lineTo(x + w * 0.98, baseY - h * 0.05);
  ctx.closePath();
  ctx.fill();
  // The reference's sharpness: a firm dark outline around the body.
  ctx.strokeStyle = 'rgba(13,26,46,0.9)';
  ctx.lineWidth = Math.max(1.5, w * 0.012);
  ctx.stroke();
  // Light on the shoulder line, shade low on the body.
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  ctx.fillRect(x + w * 0.03, y + h * 0.37, w * 0.94, h * 0.045);
  ctx.fillStyle = 'rgba(0,0,0,0.13)';
  ctx.fillRect(x + w * 0.02, baseY - h * 0.3, w * 0.96, h * 0.1);
  // The rear deck plane, lit from the high camera: a broad surface
  // sloping away between the glasshouse and the rear panel.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.315, y + h * 0.335);
  ctx.lineTo(cx + w * 0.315, y + h * 0.335);
  ctx.lineTo(cx + w * 0.365, y + h * 0.465);
  ctx.lineTo(cx - w * 0.365, y + h * 0.465);
  ctx.closePath();
  ctx.fill();
  // The slatted rear panel — this car's signature — on a dark inset.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.roundRect(cx - w * 0.33, y + h * 0.47, w * 0.66, h * 0.31, w * 0.02);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  for (let i = 0; i < 3; i += 1) ctx.fillRect(cx - w * 0.29, y + h * (0.51 + i * 0.1), w * 0.58, h * 0.05);
  // Taillights: dim red at gas, bright and glowing under braking.
  ctx.fillStyle = brake ? '#FF6A55' : '#9E2A20';
  if (brake) {
    ctx.shadowColor = '#FF5A4A';
    ctx.shadowBlur = w * 0.05;
  }
  ctx.fillRect(x + w * 0.045, y + h * 0.47, w * 0.15, h * 0.085);
  ctx.fillRect(x + w * 0.805, y + h * 0.47, w * 0.15, h * 0.085);
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(x + w * 0.045, y + h * 0.47, w * 0.15, h * 0.03);
  ctx.fillRect(x + w * 0.805, y + h * 0.47, w * 0.15, h * 0.03);
  // Diffuser with fins and twin exhausts.
  ctx.fillStyle = '#1D1F23';
  ctx.fillRect(x + w * 0.14, baseY - h * 0.13, w * 0.72, h * 0.09);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  for (let i = 0; i < 5; i += 1) ctx.fillRect(x + w * (0.24 + i * 0.13), baseY - h * 0.13, w * 0.016, h * 0.09);
  ctx.fillStyle = '#3A3E45';
  ctx.beginPath();
  ctx.roundRect(cx - w * 0.2, baseY - h * 0.115, w * 0.11, h * 0.055, w * 0.02);
  ctx.roundRect(cx + w * 0.09, baseY - h * 0.115, w * 0.11, h * 0.055, w * 0.02);
  ctx.fill();
  ctx.fillStyle = '#101215';
  ctx.fillRect(cx - w * 0.17, baseY - h * 0.1, w * 0.05, h * 0.028);
  ctx.fillRect(cx + w * 0.12, baseY - h * 0.1, w * 0.05, h * 0.028);
  // The wide rear pair of black wheels protrudes past the body's
  // bottom corners (the front side bands were tried and removed —
  // Cio's call, 3 Dec: they read ugly).
  ctx.fillStyle = '#101215';
  ctx.beginPath();
  ctx.roundRect(x - w * 0.012, baseY - h * 0.23, w * 0.145, h * 0.23, w * 0.032);
  ctx.roundRect(x + w * 0.867, baseY - h * 0.23, w * 0.145, h * 0.23, w * 0.032);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.fillRect(x - w * 0.012, baseY - h * 0.245, w * 0.145, h * 0.028);
  ctx.fillRect(x + w * 0.867, baseY - h * 0.245, w * 0.145, h * 0.028);
}

function drawTrafficRear(ctx, cx, baseY, w, kind, seedN) {
  const tones = ['#D7E2EA', '#9DB8D2', '#F2D98C', '#B9D2B0'];
  const color = tones[Math.floor(hash01(seedN) * tones.length)];
  const h = w * (kind === 'truck' ? 0.74 : kind === 'van' ? 0.62 : 0.46);
  const x = cx - w / 2;
  const y = baseY - h;
  ctx.fillStyle = 'rgba(20,16,12,0.25)';
  ctx.beginPath();
  ctx.ellipse(cx, baseY - 1, w * 0.52, h * 0.06, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body with a firm outline, a lit roof edge and a shaded lower band.
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h * 0.94, w * 0.04);
  ctx.fill();
  ctx.strokeStyle = 'rgba(13,26,46,0.75)';
  ctx.lineWidth = Math.max(1.2, w * 0.014);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.30)';
  ctx.fillRect(x + w * 0.03, y + h * 0.03, w * 0.94, h * 0.05);
  ctx.fillStyle = 'rgba(0,0,0,0.10)';
  ctx.fillRect(x + w * 0.02, y + h * 0.68, w * 0.96, h * 0.26);
  // Two rear windows with a centre pillar and dark frames.
  ctx.fillStyle = 'rgba(14,40,70,0.62)';
  ctx.fillRect(x + w * 0.10, y + h * 0.13, w * 0.36, h * 0.30);
  ctx.fillRect(x + w * 0.54, y + h * 0.13, w * 0.36, h * 0.30);
  ctx.strokeStyle = 'rgba(13,26,46,0.5)';
  ctx.lineWidth = Math.max(1, w * 0.008);
  ctx.strokeRect(x + w * 0.10, y + h * 0.13, w * 0.36, h * 0.30);
  ctx.strokeRect(x + w * 0.54, y + h * 0.13, w * 0.36, h * 0.30);
  // Panel seam, number plate, bumper, lights, wheels.
  ctx.fillStyle = 'rgba(13,26,46,0.35)';
  ctx.fillRect(x + w * 0.06, y + h * 0.52, w * 0.88, Math.max(1, h * 0.02));
  ctx.fillStyle = '#FFF3D6';
  ctx.fillRect(x + w * 0.40, y + h * 0.58, w * 0.20, h * 0.10);
  ctx.strokeRect(x + w * 0.40, y + h * 0.58, w * 0.20, h * 0.10);
  ctx.fillStyle = '#2A2E33';
  ctx.fillRect(x + w * 0.02, y + h * 0.86, w * 0.96, h * 0.08);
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
  const marksBySeg = new Map();
  for (const m of race.marks ?? []) {
    if (!marksBySeg.has(m.seg)) marksBySeg.set(m.seg, []);
    marksBySeg.get(m.seg).push(m.x);
  }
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
  // Clouds: soft clusters drifting slowly with the sea wind.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let k = 0; k < 5; k += 1) {
    const cx = ((hash01(k * 17.3) * (W + 360) - race.time * (6 + k * 2)) % (W + 360) + W + 360) % (W + 360) - 180;
    const cy = 34 + hash01(k * 29.7) * 120;
    const cw = 90 + hash01(k * 7.9) * 130;
    for (let b = 0; b < 4; b += 1) {
      ctx.beginPath();
      ctx.ellipse(cx + (b - 1.5) * cw * 0.24, cy + (b % 2) * 7, cw * (0.30 - Math.abs(b - 1.5) * 0.06), cw * 0.13, 0, 0, 7);
      ctx.fill();
    }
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
    ctx.fillStyle = 'rgba(10,46,92,0.35)';
    ctx.fillRect(bx, HORIZON - 24 - bh, bw, 3);
    for (let wy = 0; wy < 3; wy += 1) for (let wx = 0; wx < 3; wx += 1) {
      if (hash01(i * 131 + wy * 7 + wx) > 0.62) {
        ctx.fillStyle = hash01(i * 57 + wy * 3 + wx) > 0.8 ? 'rgba(245,198,29,0.85)' : 'rgba(10,46,92,0.4)';
        ctx.fillRect(bx + bw * (0.16 + wx * 0.3), HORIZON - 24 - bh + bh * (0.18 + wy * 0.28), bw * 0.13, bh * 0.13);
      }
    }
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
    ctx.fillStyle = alt ? '#6889AD' : '#6486AC';
    ctx.beginPath();
    ctx.moveTo(d.cxr - d.halfW, y1);
    ctx.lineTo(d.cxr + d.halfW, y1);
    ctx.lineTo(next.cxr + next.halfW, y2);
    ctx.lineTo(next.cxr - next.halfW, y2);
    ctx.closePath();
    ctx.fill();
    // Real-road dressing: solid edge lines, the dark polish where tyres
    // run, and the odd patched crack.
    ctx.fillStyle = 'rgba(243,239,226,0.8)';
    const ew = Math.max(1, d.halfW * 0.035);
    ctx.fillRect(d.cxr - d.halfW * 0.96, y1, ew, Math.max(1, y2 - y1));
    ctx.fillRect(d.cxr + d.halfW * 0.96 - ew, y1, ew, Math.max(1, y2 - y1));
    ctx.fillStyle = 'rgba(20,30,45,0.055)';
    ctx.fillRect(d.cxr - d.halfW * 0.49, y1, d.halfW * 0.30, Math.max(1, y2 - y1));
    ctx.fillRect(d.cxr + d.halfW * 0.19, y1, d.halfW * 0.30, Math.max(1, y2 - y1));
    if (hash01(d.idx * 13.7) > 0.87 && d.scale > 0.1) {
      ctx.strokeStyle = 'rgba(20,26,34,0.35)';
      ctx.lineWidth = Math.max(1, d.scale * 2.4);
      ctx.beginPath();
      const kx = d.cxr - d.halfW * 0.4;
      ctx.moveTo(kx, y1);
      ctx.lineTo(kx + d.halfW * 0.22, y1 + (y2 - y1) * 0.4);
      ctx.lineTo(kx + d.halfW * 0.1, y1 + (y2 - y1) * 0.75);
      ctx.lineTo(kx + d.halfW * 0.34, y2);
      ctx.stroke();
    }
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
    // Tyre marks laid by hard braking (the player's and the field's).
    const segMarks = marksBySeg.get(d.idx);
    if (segMarks) {
      ctx.fillStyle = 'rgba(22,20,18,0.34)';
      const mw = Math.max(1.5, d.halfW * 0.085);
      for (const mx of segMarks) {
        ctx.fillRect(d.cxr + mx * d.halfW * 0.92 - mw / 2, y1 - 0.5, mw, Math.max(1, y2 - y1) + 1);
      }
    }
    // Red-white kerbs bite the edges wherever the road really bends.
    if (Math.abs(d.seg.curve) >= 3) {
      ctx.fillStyle = d.idx % 2 === 0 ? '#D8402E' : '#F3EFE2';
      const kw = Math.max(1.5, d.halfW * 0.07);
      ctx.fillRect(d.cxr - d.halfW, y1, kw, Math.max(1, y2 - y1));
      ctx.fillRect(d.cxr + d.halfW - kw, y1, kw, Math.max(1, y2 - y1));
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
    // Street lamps (Cio, 3 Dec): tall navy poles alternating sides,
    // an arm reaching over the road, a warm lamp head.
    if (d.idx % 6 === 0 && d.scale > 0.05) {
      const s = (d.idx / 6) % 2 === 0 ? -1 : 1;
      const lx = d.cxr + s * d.halfW * 1.32;
      const lh = d.scale * 215;
      const lw = Math.max(2, d.scale * 7);
      ctx.fillStyle = '#14335F';
      ctx.fillRect(lx - lw / 2, y1 - lh, lw, lh);
      ctx.fillRect(s < 0 ? lx : lx - d.halfW * 0.3, y1 - lh, d.halfW * 0.3, lw);
      ctx.fillStyle = '#F5C61D';
      ctx.beginPath();
      ctx.arc(lx - s * d.halfW * 0.28, y1 - lh + lw, Math.max(2, d.scale * 9), 0, Math.PI * 2);
      ctx.fill();
    }
    // A round speed sign on its own post, now and then.
    if (d.idx % 15 === 7 && d.scale > 0.07 && d.scale < 0.5) {
      const sx = d.cxr + d.halfW * 1.3;
      const sh = d.scale * 120;
      ctx.fillStyle = '#14335F';
      ctx.fillRect(sx - 1.5, y1 - sh, 3, sh);
      ctx.fillStyle = '#FFF3D6';
      ctx.beginPath();
      ctx.arc(sx, y1 - sh, d.scale * 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#D8402E';
      ctx.lineWidth = Math.max(1.5, d.scale * 5);
      ctx.stroke();
      ctx.fillStyle = '#14335F';
      ctx.font = `700 ${Math.max(6, d.scale * 26)}px 'Barlow Condensed'`;
      ctx.textAlign = 'center';
      ctx.fillText('50', sx, y1 - sh + d.scale * 9);
    }
    // Chevron boards on the outside of the hard corners, warning yellow.
    if (Math.abs(d.seg.curve) >= 3 && d.idx % 8 === 3 && d.scale > 0.06 && d.scale < 0.5) {
      const side = d.seg.curve > 0 ? -1 : 1; // outside of the bend
      const bx = d.cxr + side * d.halfW * 1.45;
      const bh = d.scale * 150;
      const bw = d.scale * 300;
      ctx.fillStyle = '#14335F';
      ctx.fillRect(bx - 2, y1 - bh * 0.55, 4, bh * 0.55);
      ctx.fillStyle = '#F5C61D';
      ctx.fillRect(bx - bw / 2, y1 - bh, bw, bh * 0.52);
      ctx.strokeStyle = '#14335F';
      ctx.lineWidth = Math.max(1.5, d.scale * 6);
      ctx.strokeRect(bx - bw / 2, y1 - bh, bw, bh * 0.52);
      ctx.fillStyle = '#14335F';
      const dir = d.seg.curve > 0 ? 1 : -1;
      for (let cix = 0; cix < 2; cix += 1) {
        const ccx = bx + (cix - 0.5) * bw * 0.42;
        const ccy = y1 - bh * 0.74;
        const cs = bw * 0.13;
        ctx.beginPath();
        ctx.moveTo(ccx - dir * cs * 0.4, ccy - cs * 0.55);
        ctx.lineTo(ccx + dir * cs * 0.55, ccy);
        ctx.lineTo(ccx - dir * cs * 0.4, ccy + cs * 0.55);
        ctx.lineTo(ccx - dir * cs * 0.05, ccy);
        ctx.closePath(); ctx.fill();
      }
    }
    // The start gantry: two posts and the banner over the line.
    if (d.idx === 2 && d.scale > 0.05 && d.scale < 0.5) {
      const gh = d.scale * 430;
      ctx.fillStyle = '#14335F';
      ctx.fillRect(d.cxr - d.halfW * 1.3, y1 - gh, Math.max(2, d.scale * 9), gh);
      ctx.fillRect(d.cxr + d.halfW * 1.3, y1 - gh, Math.max(2, d.scale * 9), gh);
      ctx.fillStyle = '#0A2E5C';
      ctx.fillRect(d.cxr - d.halfW * 1.3, y1 - gh, d.halfW * 2.6, d.scale * 92);
      if (d.scale > 0.16) {
        ctx.fillStyle = '#F5C61D';
        ctx.font = `700 ${Math.round(d.scale * 58)}px 'Barlow Condensed', sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('T I D E B R E A K', d.cxr, y1 - gh + d.scale * 62);
      }
    }
    // A lighthouse on its rock, out in the right-hand sea.
    if (d.idx % 113 === 55 && d.scale > 0.05 && d.scale < 0.45) {
      const lx = d.cxr + d.halfW * 2.7;
      const lh = d.scale * 460;
      const lw = d.scale * 120;
      ctx.fillStyle = '#7A6A52';
      ctx.beginPath();
      ctx.moveTo(lx - lw * 1.3, y1); ctx.lineTo(lx - lw * 0.5, y1 - lh * 0.16);
      ctx.lineTo(lx + lw * 0.5, y1 - lh * 0.16); ctx.lineTo(lx + lw * 1.3, y1);
      ctx.closePath(); ctx.fill();
      for (let band = 0; band < 4; band += 1) {
        ctx.fillStyle = band % 2 === 0 ? '#F3EFE2' : '#D8402E';
        const bw2 = lw * (1 - band * 0.13);
        ctx.fillRect(lx - bw2 / 2, y1 - lh * (0.16 + band * 0.19), bw2, lh * 0.19);
      }
      ctx.fillStyle = '#14335F';
      ctx.fillRect(lx - lw * 0.3, y1 - lh * 0.98, lw * 0.6, lh * 0.1);
      ctx.fillStyle = '#F5C61D';
      ctx.beginPath(); ctx.arc(lx, y1 - lh * 0.93, Math.max(1.5, d.scale * 11), 0, 7); ctx.fill();
    }
    // Buoys bobbing in the right-hand water.
    if (d.idx % 23 === 11 && d.scale > 0.06) {
      const bx = d.cxr + d.halfW * 1.95;
      const bob = Math.sin(race.time * 2 + d.idx) * d.scale * 9;
      const bs = d.scale * 46;
      ctx.fillStyle = '#D8402E';
      ctx.beginPath();
      ctx.moveTo(bx - bs / 2, y1 + bob); ctx.lineTo(bx + bs / 2, y1 + bob);
      ctx.lineTo(bx + bs * 0.22, y1 - bs * 0.7 + bob); ctx.lineTo(bx - bs * 0.22, y1 - bs * 0.7 + bob);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#F3EFE2';
      ctx.fillRect(bx - bs * 0.36, y1 - bs * 0.38 + bob, bs * 0.72, bs * 0.2);
    }
    // Side buildings on mid-distance segments, kept clear of the road.
    if (d.idx % 9 === 0 && d.scale > 0.06 && d.scale < 0.42) {
      const bh = d.scale * 430 * (0.5 + hash01(d.idx));
      const bw = d.scale * 470;
      ctx.fillStyle = ['#B9CFE6', '#A5C2E0', '#CBDCEF'][d.idx % 3];
      ctx.fillRect(d.cxr - d.halfW * 1.5 - bw, y1 - bh, bw, bh);
      ctx.strokeStyle = 'rgba(10,46,92,0.45)';
      ctx.lineWidth = Math.max(1, d.scale * 4);
      ctx.strokeRect(d.cxr - d.halfW * 1.5 - bw, y1 - bh, bw, bh);
      ctx.fillStyle = 'rgba(10,46,92,0.30)';
      ctx.fillRect(d.cxr - d.halfW * 1.5 - bw, y1 - bh, bw, bh * 0.07);
      ctx.fillStyle = 'rgba(10,46,92,0.16)';
      ctx.fillRect(d.cxr - d.halfW * 1.5 - bw * 0.2, y1 - bh, bw * 0.2, bh);
      ctx.fillStyle = 'rgba(20,16,12,0.16)';
      ctx.fillRect(d.cxr - d.halfW * 1.5 - bw + bw * 0.05, y1 - bh * 0.045, bw, bh * 0.045);
      if (hash01(d.idx * 3.3) > 0.45) {
        ctx.fillStyle = '#8FA9C4';
        ctx.fillRect(d.cxr - d.halfW * 1.5 - bw + bw * 0.58, y1 - bh * 1.1, bw * 0.17, bh * 0.1);
        ctx.strokeStyle = 'rgba(10,46,92,0.4)';
        ctx.lineWidth = Math.max(1, d.scale * 3);
        ctx.strokeRect(d.cxr - d.halfW * 1.5 - bw + bw * 0.58, y1 - bh * 1.1, bw * 0.17, bh * 0.1);
      }
      for (let wy = 0; wy < 3; wy += 1) for (let wx = 0; wx < 3; wx += 1) {
        if (hash01(d.idx * 31 + wy * 7 + wx) > 0.45) {
          ctx.fillStyle = hash01(d.idx * 91 + wy * 3 + wx) > 0.85 ? 'rgba(245,198,29,0.9)' : 'rgba(18,48,92,0.45)';
          ctx.fillRect(d.cxr - d.halfW * 1.5 - bw + bw * (0.14 + wx * 0.3), y1 - bh + bh * (0.14 + wy * 0.3), bw * 0.16, bh * 0.16);
        }
      }
      // A twin block on the right bank too, its own height and windows.
      const bh2 = d.scale * 430 * (0.5 + hash01(d.idx * 77));
      const bw2 = d.scale * 430;
      ctx.fillStyle = ['#A5C2E0', '#CBDCEF', '#B9CFE6'][d.idx % 3];
      ctx.fillRect(d.cxr + d.halfW * 1.5, y1 - bh2, bw2, bh2);
      ctx.strokeStyle = 'rgba(10,46,92,0.45)';
      ctx.lineWidth = Math.max(1, d.scale * 4);
      ctx.strokeRect(d.cxr + d.halfW * 1.5, y1 - bh2, bw2, bh2);
      ctx.fillStyle = 'rgba(10,46,92,0.30)';
      ctx.fillRect(d.cxr + d.halfW * 1.5, y1 - bh2, bw2, bh2 * 0.07);
      ctx.fillStyle = 'rgba(10,46,92,0.16)';
      ctx.fillRect(d.cxr + d.halfW * 1.5 + bw2 * 0.8, y1 - bh2, bw2 * 0.2, bh2);
      ctx.fillStyle = 'rgba(20,16,12,0.16)';
      ctx.fillRect(d.cxr + d.halfW * 1.5 + bw2 * 0.05, y1 - bh2 * 0.045, bw2, bh2 * 0.045);
      if (hash01(d.idx * 4.1) > 0.5) {
        ctx.fillStyle = '#8FA9C4';
        ctx.fillRect(d.cxr + d.halfW * 1.5 + bw2 * 0.22, y1 - bh2 * 1.09, bw2 * 0.15, bh2 * 0.09);
        ctx.strokeStyle = 'rgba(10,46,92,0.4)';
        ctx.lineWidth = Math.max(1, d.scale * 3);
        ctx.strokeRect(d.cxr + d.halfW * 1.5 + bw2 * 0.22, y1 - bh2 * 1.09, bw2 * 0.15, bh2 * 0.09);
      }
      for (let wy = 0; wy < 3; wy += 1) for (let wx = 0; wx < 3; wx += 1) {
        if (hash01(d.idx * 51 + wy * 11 + wx) > 0.5) {
          ctx.fillStyle = hash01(d.idx * 77 + wy * 5 + wx) > 0.85 ? 'rgba(245,198,29,0.9)' : 'rgba(18,48,92,0.45)';
          ctx.fillRect(d.cxr + d.halfW * 1.5 + bw2 * (0.14 + wx * 0.3), y1 - bh2 + bh2 * (0.14 + wy * 0.3), bw2 * 0.16, bh2 * 0.16);
        }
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
  for (const p of race.puffs ?? []) if (!p.hero) entities.push({ kind: 'puff', obj: p, dz: relDist(race, p.z) });
  entities.sort((a, b) => b.dz - a.dz);
  for (const e of entities) {
    if (e.dz < 200 || e.dz > SEG_LEN * 40) continue;
    const pr = project(e.dz / SEG_LEN);
    const projY = pr.y;
    const halfW = pr.halfW;
    const cxr = W / 2 + (e.obj.x - player.x) * halfW * 0.92 + curveShift(race, e.dz);
    const w = halfW * 0.52;
    if (e.kind === 'puff') {
      const o = e.obj;
      const fade = 1 - o.age / o.life;
      const rad = halfW * (0.10 + o.age * 0.38);
      ctx.fillStyle = o.burn ? `rgba(249,140,40,${0.30 * fade})` : `rgba(238,240,238,${0.30 * fade})`;
      for (let k = 0; k < 3; k += 1) {
        ctx.beginPath();
        ctx.arc(cxr + (hash01(o.seed + k * 3.3) - 0.5) * rad * 1.1, projY - rad * (0.4 + k * 0.35), rad * (0.75 - k * 0.16), 0, 7);
        ctx.fill();
      }
      continue;
    }
    if (w < 8) continue;
    if (e.kind === 'racer') {
      ctx.save();
      if (e.obj.yaw) {
        ctx.translate(cxr, projY + 6);
        ctx.rotate(e.obj.yaw * 0.085);
        ctx.translate(-cxr, -(projY + 6));
      }
      drawCarRearFlat(ctx, cxr, projY + 6, w, e.obj.def.color, false);
      ctx.restore();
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
  // The hero's own exhaust smoke, trailing behind and below the car.
  for (const p of race.puffs ?? []) {
    if (!p.hero) continue;
    const fade = 1 - p.age / p.life;
    const rad = 12 + p.age * 62; // heroW is 284 by the time the car draws
    const px = W / 2 - player.x * 130 + (p.x - player.x) * 130 + p.age * 30;
    const py = (H - 142) - 4 + p.age * 44; // heroY, declared just below
    ctx.fillStyle = p.burn ? `rgba(249,140,40,${0.40 * fade})` : `rgba(238,240,238,${0.38 * fade})`;
    for (let k = 0; k < 3; k += 1) {
      ctx.beginPath();
      ctx.arc(px + (hash01(p.seed + k * 5.1) - 0.5) * rad, py - k * rad * 0.4, rad * (0.8 - k * 0.18), 0, 7);
      ctx.fill();
    }
  }
  // The hero car, seen from a camera a little higher and farther back.
  // Brake lights follow the pedal: lit only while the brake is held.
  const heroW = 284;
  const heroY = H - 142 + (race.shake > 0 ? (hash01(Math.floor(race.time * 40)) - 0.5) * 8 : 0);
  ctx.save();
  if (race.playerYaw) {
    ctx.translate(W / 2 - player.x * 130, heroY);
    ctx.rotate(race.playerYaw * 0.085);
    ctx.translate(-(W / 2 - player.x * 130), -heroY);
  }
  drawCarRearFlat(ctx, W / 2 - player.x * 130, heroY, heroW, player.def.color, race.brakeHeld);
  ctx.restore();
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
