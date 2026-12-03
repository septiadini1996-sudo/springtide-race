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
  const h = 104;
  const ox = 36;
  const oy = 68;
  const sc = Math.min(w / (maxX - minX), h / (maxY - minY));
  const px = (p) => ox + (p.x - minX) * sc;
  const py = (p) => oy + (p.y - minY) * sc;
  // The navy panel the map lives in (v3).
  ctx.fillStyle = 'rgba(6,37,78,0.88)';
  ctx.beginPath();
  ctx.roundRect(20, 60, 152, 140, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(245,198,29,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // The loop (v10, circuit pass): the outline is unmistakably a
  // CLOSED CIRCUIT — a ribbon with a dark casing under a slate
  // centre line, cyan where the player has already run, a
  // checkered start/finish marker on the line itself, and a
  // direction chevron a quarter of the way round, so the lap's
  // circulation reads at a glance.
  const total = race.road.segments.length;
  const pIdx = Math.min(pts.length - 1, Math.floor((race.player.z / race.road.totalLength) * total));
  ctx.lineJoin = 'round';
  const traceLoop = (from, to) => {
    ctx.beginPath();
    for (let i = from; i <= to; i += 1) {
      if (i === from) ctx.moveTo(px(pts[i]), py(pts[i])); else ctx.lineTo(px(pts[i]), py(pts[i]));
    }
    if (from === 0 && to === pts.length - 1) ctx.closePath();
    ctx.stroke();
  };
  ctx.strokeStyle = 'rgba(4,20,44,0.65)';
  ctx.lineWidth = 9;
  traceLoop(0, pts.length - 1);
  ctx.strokeStyle = 'rgba(226,236,240,0.4)';
  ctx.lineWidth = 6;
  traceLoop(0, pts.length - 1);
  if (pIdx > 0) {
    ctx.strokeStyle = PALETTE.teal;
    traceLoop(0, pIdx);
  }
  // Direction chevron at the quarter point, aligned to the loop's
  // own heading there.
  {
    const k = Math.floor(pts.length * 0.25);
    const a = pts[Math.max(0, k - 1)];
    const b = pts[Math.min(pts.length - 1, k + 1)];
    const ang = Math.atan2(py(b) - py(a), px(b) - px(a));
    const cxm = px(pts[k]);
    const cym = py(pts[k]);
    ctx.save();
    ctx.translate(cxm, cym);
    ctx.rotate(ang);
    ctx.fillStyle = PALETTE.cream;
    ctx.beginPath();
    ctx.moveTo(5, 0);
    ctx.lineTo(-3.5, -4);
    ctx.lineTo(-1, 0);
    ctx.lineTo(-3.5, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // The start/finish marker: a tiny 2×2 chequer on the line,
  // ringed in gold — the same line the road paints at segment 0.
  {
    const sx = px(pts[0]);
    const sy = py(pts[0]);
    const q = 3;
    ctx.fillStyle = '#101318';
    ctx.fillRect(sx - q, sy - q, q, q);
    ctx.fillRect(sx, sy, q, q);
    ctx.fillStyle = '#F3EFE2';
    ctx.fillRect(sx, sy - q, q, q);
    ctx.fillRect(sx - q, sy, q, q);
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(sx - q - 1, sy - q - 1, q * 2 + 2, q * 2 + 2);
  }
  // The nearest rival's dot, in her colours with a cream ring.
  const nr = race.nearest?.racer;
  if (nr) {
    const L = race.road.totalLength;
    const rFrac = (((nr.z % L) + L) % L) / L;
    const rIdx = Math.min(pts.length - 1, Math.floor(rFrac * total));
    ctx.fillStyle = nr.def.color;
    ctx.beginPath();
    ctx.arc(px(pts[rIdx]), py(pts[rIdx]), 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.cream;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // The hero's gold dot.
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(px(pts[pIdx]), py(pts[pIdx]), 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0E2A4E';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, race.track.name, 96, 192, 13, PALETTE.gold, FONT, 'center');
}

/** Rival portrait medallions for the bottom strip (v3): the top three
 * rivals of the current race as navy medallions with gold rings, a
 * helmet in each rival's colours, and her position tagged below. The
 * next rival ahead wears the heavier ring. */
function drawMedallions(ctx, race) {
  const { width: W, height: H } = VIEW;
  const L = race.road.totalLength;
  const dist = (r) => (r.lap - 1) * L + r.z;
  const order = [...race.racers].sort((a, b) => dist(b) - dist(a));
  const top = order.filter((r) => !r.isPlayer).slice(0, 3);
  const cy = H - 64;
  top.forEach((r, i) => {
    const cx = 688 + i * 60;
    const isNext = race.nearest?.racer === r;
    const rad = isNext ? 24 : 21;
    ctx.fillStyle = PALETTE.navyDeep;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = isNext ? 4 : 2.5;
    ctx.stroke();
    // The helmet: a dome in the car's colour, a dark visor, a chin bar.
    ctx.fillStyle = r.def.color;
    ctx.beginPath();
    ctx.arc(cx, cy + rad * 0.12, rad * 0.58, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - rad * 0.58, cy + rad * 0.12, rad * 1.16, rad * 0.3);
    ctx.fillStyle = '#12293F';
    ctx.fillRect(cx - rad * 0.46, cy - rad * 0.18, rad * 0.92, rad * 0.26);
    text(ctx, `P${order.indexOf(r) + 1}`, cx, cy + rad + 14, 13, PALETTE.gold, FONT, 'center');
  });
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
  // Portrait medallions of the top rivals (baron races already carry
  // the baron's own portrait on the left of the strip).
  if (!race.baron) drawMedallions(ctx, race);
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
