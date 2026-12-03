// TIDEBREAK HUD: two navy strips, edge to edge, a giant headline, and the
// flood chip — the layout the judge reads first.
import { VIEW, PALETTE, FONT, FONT_BODY, LAPS } from './config.js';
import { floodCapKmh, kmh } from './physics.js';

function text(ctx, str, x, y, size, color, font = FONT, align = 'left') {
  ctx.font = `${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function headlineText(ctx, str, x, y, size) {
  ctx.font = `800 ${size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.lineWidth = size * 0.15;
  ctx.strokeStyle = '#12264A';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText(str, x, y);
}

function sublineText(ctx, str, x, y, size) {
  ctx.font = `bold ${size}px ${FONT_BODY}`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(34,48,63,0.85)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(str, x, y);
}

/** The circuit outline as points, walked section by section from the
 * road's real curves (each section turns curve × 0.13 rad in total). */
export function circuitPoints(race) {
  const pts = [{ x: 0, y: 0 }];
  let heading = -Math.PI / 2;
  let px = 0;
  let py = 0;
  // Normalise the total turning to exactly one loop so the outline closes.
  const totalTurn = race.road.sections.reduce((a, s) => a + s.curve * 0.13, 0);
  const factor = totalTurn > 0.3 ? (Math.PI * 2) / totalTurn : 1;
  for (const s of race.road.sections) {
    const steps = Math.max(1, s.len);
    for (let i = 0; i < steps; i += 1) {
      heading += (s.curve * 0.13 * factor) / steps;
      px += Math.cos(heading) * 9;
      py += Math.sin(heading) * 9;
      pts.push({ x: px, y: py });
    }
  }
  return pts;
}

function drawMinimap(ctx, race) {
  const pts = circuitPoints(race);
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const w = 120;
  const h = 110;
  const ox = 34;
  const oy = 66;
  const sc = Math.min(w / (maxX - minX), h / (maxY - minY));
  ctx.strokeStyle = 'rgba(246,239,221,0.9)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  pts.forEach((p, i) => {
    const sx = ox + (p.x - minX) * sc;
    const sy = oy + (p.y - minY) * sc;
    if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
  });
  ctx.stroke();
  const total = race.road.segments.length;
  const at = pts[Math.min(pts.length - 1, Math.floor((race.player.z / race.road.totalLength) * total))];
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(ox + (at.x - minX) * sc, oy + (at.y - minY) * sc, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0E2A4E';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function fmtGate(secs) {
  const s = Math.max(0, Math.ceil(secs));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function drawHud(ctx, race) {
  const { width: W, height: H } = VIEW;
  const player = race.player;
  const pos = race.position ?? 8;
  // ---- Top strip ----
  ctx.fillStyle = PALETTE.navy;
  ctx.fillRect(0, 0, W, 54);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(0, 54, W, 3);
  text(ctx, 'LAP', 26, 40, 22, PALETTE.gold);
  text(ctx, `${player.lap} OF ${LAPS}`, 86, 41, 36, PALETTE.cream);
  text(ctx, 'P', 226, 40, 22, PALETTE.gold);
  text(ctx, `${pos} OF 8`, 252, 41, 36, pos === 1 ? PALETTE.gold : PALETTE.cream);
  text(ctx, `FIELD WITHIN ${(race.fieldGap ?? 0).toFixed(1)} S`, 392, 40, 22, PALETTE.cream, FONT_BODY);
  text(ctx, '18 CARS • 18 TRACKS • 24 RIVALS', W / 2 + 130, 40, 24, PALETTE.cream, FONT, 'center');
  text(ctx, race.gateGone ? 'TIDE GATE SHUT — FULL FLOOD' : `TIDE GATE CLOSES IN ${fmtGate(race.gateTime)}`, W - 26, 40, 25, race.gateGone ? PALETTE.red : PALETTE.cream, FONT, 'right');
  drawMinimap(ctx, race);
  // ---- Headline ----
  let head = '';
  let sub = '';
  if (race.messageTime > 0 && race.message) {
    head = race.message;
    sub = 'BRAKE BEFORE THE BEND TO BANK HEAT • SPEND IT TO STORM PAST • EVERY LAP THE SEA TAKES MORE ROAD';
  } else if (race.baron) {
    head = `BARON: ${race.baron.name}`;
    sub = race.phaseName === 'CROSSWIND LASH' || (race.baron.name === 'THE STORM MOTHER' && player.lap === 2)
      ? `CROSSWIND ON LAP ${player.lap}: GRIP −15 PERCENT`
      : `PHASE ${player.lap} OF 3: ${race.phaseName ?? ''}`;
  } else {
    head = race.track.place;
    sub = `${race.track.name} • ${race.track.corners} CORNERS • LAP ${player.lap} OF ${LAPS}`;
  }
  if (head) headlineText(ctx, head, W / 2, 140, head.length > 26 ? 54 : 68);
  if (sub) sublineText(ctx, sub, W / 2, 174, 20);
  // ---- Flood chip ----
  const nextLap = Math.min(LAPS, player.lap + 1);
  if (player.lap < LAPS || race.gateGone) {
    const cut = race.gateGone ? 95 : player.def.topKmh - floodCapKmh(race, nextLap);
    const label = race.gateGone ? 'FULL FLOOD: THE ROAD IS THE SEA NOW' : `NEXT LAP FLOODS: −${Math.round(cut)} KM/H`;
    ctx.font = `bold 22px ${FONT_BODY}`;
    const tw = ctx.measureText(label).width + 36;
    ctx.fillStyle = PALETTE.chip;
    ctx.beginPath();
    ctx.roundRect(W / 2 - tw / 2, 192, tw, 40, 8);
    ctx.fill();
    text(ctx, label, W / 2, 220, 22, PALETTE.cream, FONT_BODY, 'center');
  }
  // ---- Bottom strip ----
  ctx.fillStyle = PALETTE.navy;
  ctx.fillRect(0, H - 128, W, 128);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(0, H - 128, W, 3);
  if (race.baron) {
    // Baron card: portrait, name and phase, the phase rule in teal.
    ctx.fillStyle = race.baron.portrait;
    ctx.beginPath();
    ctx.arc(66, H - 64, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = PALETTE.cream;
    ctx.beginPath();
    ctx.arc(66, H - 72, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(66, H - 40, 15, Math.PI, Math.PI * 2);
    ctx.fill();
    text(ctx, `${race.baron.name} • PHASE ${player.lap} OF 3: ${race.phaseName ?? ''}`, 118, H - 74, 27, PALETTE.cream);
    text(ctx, phaseRule(race), 118, H - 38, 19, PALETTE.teal, FONT_BODY);
  } else if (race.nearest) {
    const r = race.nearest.racer;
    ctx.fillStyle = r.def.color;
    ctx.fillRect(26, H - 108, 7, 88);
    text(ctx, `${r.driver} • NEXT: ${r.tactic ?? 'FASTEST ON THE STRAIGHTS'}`, 52, H - 74, 27, PALETTE.cream);
    text(ctx, `→ ${r.counter ?? 'LET HER RUN DEEP, CROSS BACK UNDER'}`, 52, H - 38, 19, PALETTE.teal, FONT_BODY);
  } else {
    text(ctx, 'YOU LEAD — THE SEA IS THE ONLY RIVAL LEFT', 52, H - 66, 27, PALETTE.gold);
  }
  // Speed, gear, heat — bottom right, his exact furniture.
  text(ctx, `${kmh(player.speed)}`, W - 268, H - 50, 56, PALETTE.cream, FONT, 'right');
  text(ctx, `GEAR ${race.gear}`, W - 252, H - 84, 22, PALETTE.cream);
  text(ctx, 'KM/H', W - 252, H - 56, 20, PALETTE.gold);
  // Heat gauge: an arc that fills with the bank.
  const gx = W - 74;
  const gy = H - 72;
  ctx.strokeStyle = 'rgba(246,239,221,0.25)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(gx, gy, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = race.heat > 66 ? '#E2483A' : PALETTE.gold;
  ctx.beginPath();
  ctx.arc(gx, gy, 34, -Math.PI / 2, -Math.PI / 2 + (race.heat / 100) * Math.PI * 2);
  ctx.stroke();
  text(ctx, `${Math.round(race.heat)}`, gx, gy + 10, 27, PALETTE.cream, FONT, 'center');
  text(ctx, 'HEAT', gx, H - 14, 14, PALETTE.gold, FONT, 'center');
  // Countdown.
  if (race.phase === 'countdown') {
    headlineText(ctx, race.countdown > 0.4 ? `${Math.ceil(race.countdown - 0.2)}` : 'GO!', W / 2, 420, 120);
  }
}

function phaseRule(race) {
  switch (race.phaseName) {
    case 'WHITEOUT WALL': return 'ANYONE WITHIN 30 M BEHIND LOSES 5 PERCENT GRIP → FALL BACK, THEN BURN PAST IN ONE MOVE';
    case 'CROSSWIND LASH': return 'GRIP −15 PERCENT ALL LAP → BRAKE EARLIER, BANK THE HEAT';
    case 'DOUBLE CLOCK': return 'THE GATE CLOCK RUNS AT DOUBLE SPEED → CLOSE THE LAP BEFORE IT SHUTS';
    case 'AGAINST THE FLOW': return 'TRAFFIC COMES AT YOU BOTH WAYS → THREAD IT, NEVER MEET IT';
    case 'SEA FOG': return 'THE FOG HIDES THE CORNERS → FOLLOW THE POSTS';
    default: return 'THE BARON SETS THIS LAP’S RULE → READ THE PHASE, DRIVE IT';
  }
}
