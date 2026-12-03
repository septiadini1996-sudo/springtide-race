// TIDEBREAK screens: the paper almanac and the split results — drawn to
// the same flat grammar as the race: cream paper, navy ink, gold numbers,
// teal cards.
import { VIEW, PALETTE, FONT, FONT_BODY, FONT_SERIF, LAPS } from './config.js';
import { TRACKS, CUPS, BARON_RACES } from './tracks.js';
import { CARS, PARTS, PART_SLOTS, BARONS } from './cars.js';
import { circuitPoints } from './hud.js';

function text(ctx, str, x, y, size, color, font = FONT, align = 'left') {
  ctx.font = `${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

/** Driver names are set in Playfair Display Bold Italic, as in the
 * reference results frame. */
function serifName(ctx, str, x, y, size, color, align = 'left') {
  ctx.font = `italic 800 ${size}px ${FONT_SERIF}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function paperBg(ctx) {
  const { width: W, height: H } = VIEW;
  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(90,110,130,0.16)';
  ctx.lineWidth = 1;
  for (let y = 46; y < H; y += 34) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
}

/** A car in side profile, flat, in eight body shapes. */
export function drawCarSideFlat(ctx, x, baseY, w, color, shape = 0) {
  const h = w * 0.36;
  const y = baseY - h;
  ctx.fillStyle = 'rgba(20,16,12,0.18)';
  ctx.beginPath();
  ctx.ellipse(x + w / 2, baseY - 1, w * 0.52, h * 0.08, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  const body = (pts) => {
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(x + px * w, y + py * h) : ctx.lineTo(x + px * w, y + py * h)));
    ctx.closePath();
    ctx.fill();
    // The reference's sharpness: a firm dark outline around every car.
    ctx.strokeStyle = 'rgba(13,26,46,0.85)';
    ctx.lineWidth = Math.max(1.2, w * 0.014);
    ctx.stroke();
  };
  switch (shape % 8) {
    case 0: body([[0.02, 0.88], [0.02, 0.55], [0.3, 0.48], [0.42, 0.14], [0.62, 0.1], [0.74, 0.44], [0.97, 0.52], [0.98, 0.88]]); break; // fastback
    case 1: body([[0.02, 0.88], [0.03, 0.5], [0.34, 0.44], [0.44, 0.16], [0.66, 0.16], [0.8, 0.46], [0.97, 0.5], [0.98, 0.88]]); break; // hatch
    case 2: body([[0.04, 0.88], [0.04, 0.2], [0.3, 0.16], [0.34, 0.5], [0.97, 0.5], [0.98, 0.88]]); break; // cab-over van
    case 3: body([[0.01, 0.88], [0.02, 0.62], [0.36, 0.52], [0.5, 0.3], [0.66, 0.3], [0.78, 0.5], [0.99, 0.58], [0.99, 0.88]]); break; // wedge racer
    case 4: body([[0.02, 0.88], [0.02, 0.52], [0.3, 0.46], [0.4, 0.14], [0.6, 0.14], [0.66, 0.46], [0.98, 0.46], [0.98, 0.88]]); break; // pickup
    case 5: body([[0.03, 0.88], [0.03, 0.14], [0.95, 0.14], [0.98, 0.3], [0.98, 0.88]]); break; // box van
    case 6: body([[0.02, 0.88], [0.02, 0.5], [0.2, 0.44], [0.28, 0.16], [0.44, 0.16], [0.48, 0.44], [0.98, 0.44], [0.98, 0.62], [0.98, 0.88]]); break; // flatbed
    default: body([[0.06, 0.88], [0.08, 0.6], [0.3, 0.55], [0.38, 0.2], [0.6, 0.2], [0.68, 0.52], [0.94, 0.6], [0.95, 0.88]]); break; // buggy
  }
  // Glasshouse glass, following each shape's roofline.
  ctx.fillStyle = 'rgba(178,214,224,0.95)';
  const glass = (gx, gy, gw, gh) => ctx.fillRect(x + w * gx, y + h * gy, w * gw, h * gh);
  switch (shape % 8) {
    case 0: glass(0.45, 0.2, 0.2, 0.22); break;
    case 1: glass(0.46, 0.22, 0.2, 0.2); break;
    case 2: glass(0.07, 0.24, 0.2, 0.22); break;
    case 3: glass(0.52, 0.34, 0.13, 0.15); break;
    case 4: glass(0.43, 0.2, 0.16, 0.22); break;
    case 5: glass(0.07, 0.2, 0.18, 0.24); break;
    case 6: glass(0.3, 0.22, 0.13, 0.2); break;
    default: glass(0.42, 0.26, 0.16, 0.2); break;
  }
  // A shoulder highlight and a dark side skirt give the profile its stance.
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  ctx.fillRect(x + w * 0.03, y + h * 0.5, w * 0.94, h * 0.06);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(x + w * 0.03, baseY - h * 0.3, w * 0.94, h * 0.1);
  // Door shut line and a handle.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(x + w * 0.42, y + h * 0.46, w * 0.012, h * 0.36);
  ctx.fillRect(x + w * 0.35, y + h * 0.52, w * 0.05, h * 0.05);
  // Lights: a pale nose lamp, a red tail lamp.
  ctx.fillStyle = '#F5E9B8';
  ctx.fillRect(x + w * 0.955, y + h * 0.56, w * 0.03, h * 0.1);
  ctx.fillStyle = '#D8402E';
  ctx.fillRect(x + w * 0.015, y + h * 0.56, w * 0.03, h * 0.1);
  // Wheels in dark arches, with a spoked hub.
  const wr = h * 0.26;
  for (const fx of [0.2, 0.8]) {
    ctx.fillStyle = 'rgba(10,10,12,0.55)';
    ctx.beginPath();
    ctx.arc(x + w * fx, baseY - wr * 0.55, wr * 1.18, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1B1C1E';
    ctx.beginPath();
    ctx.arc(x + w * fx, baseY - wr * 0.7, wr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#C9CDD4';
    ctx.lineWidth = Math.max(1, wr * 0.09);
    for (let sIdx = 0; sIdx < 3; sIdx += 1) {
      const a = (sIdx / 3) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(x + w * fx - Math.cos(a) * wr * 0.62, baseY - wr * 0.7 - Math.sin(a) * wr * 0.62);
      ctx.lineTo(x + w * fx + Math.cos(a) * wr * 0.62, baseY - wr * 0.7 + Math.sin(a) * wr * 0.62);
      ctx.stroke();
    }
    ctx.fillStyle = '#C9CDD4';
    ctx.beginPath();
    ctx.arc(x + w * fx, baseY - wr * 0.7, wr * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The main menu (Cio, 3 Dec): a real menu before the racing —
 * five choices, arrow-key navigable, the next race carded beside the
 * hero car. The track tiles moved to the Field Guide, where they
 * belong. */
export function menuLabels(champStarted) {
  return [
    champStarted ? 'NEXT RACE' : 'START THE CHAMPIONSHIP',
    'QUICK RACE — THE LIGHTHOUSE',
    'THE FIELD GUIDE',
    'GARAGE — PARTS',
    'HOW TO PLAY',
  ];
}

export function drawMenu(ctx, champ, sel) {
  const started = champ.raceIndex > 0 || champ.medals > 0;
  paperBg(ctx);
  text(ctx, 'TIDEBREAK', 40, 112, 96, PALETTE.navy);
  text(ctx, 'OUTRUN THE RISING SEA', 44, 146, 21, PALETTE.maroon, FONT_BODY);
  drawCarSideFlat(ctx, 700, 210, 480, '#F97A1E', 0);
  text(ctx, '18 CARS • 18 TRACKS • 147 CORNERS • 24 RIVALS • 24 PARTS • 3 CUPS', 44, 226, 22, PALETTE.ink);
  text(ctx, 'Brake early to bank heat. Burn it to pass. Each lap the sea takes more of the track.', 44, 262, 19, PALETTE.ink, FONT_BODY);
  // The five choices, the selected one on a navy bar.
  menuLabels(started).forEach((label, i) => {
    const y = 330 + i * 52;
    if (i === sel) {
      ctx.fillStyle = PALETTE.navy;
      ctx.fillRect(36, y - 36, 470, 48);
      ctx.fillStyle = PALETTE.gold;
      ctx.fillRect(36, y - 36, 6, 48);
      text(ctx, label, 58, y, 28, PALETTE.cream);
    } else {
      text(ctx, label, 58, y, 28, PALETTE.ink);
    }
  });
  // The next race, carded under the hero car.
  const cup = CUPS[Math.floor(champ.raceIndex / 4)];
  const track = TRACKS[cup.races[champ.raceIndex % 4]];
  ctx.fillStyle = PALETTE.navy;
  ctx.fillRect(700, 268, 480, 168);
  text(ctx, 'NEXT RACE', 724, 302, 19, PALETTE.gold);
  text(ctx, track.name, 724, 344, 40, PALETTE.cream);
  text(ctx, `${cup.name} • RACE ${champ.raceIndex + 1} OF 12 • ${track.corners} CORNERS`, 724, 378, 19, PALETTE.cream, FONT_BODY);
  const baronIdx = BARON_RACES[champ.raceIndex];
  text(ctx, baronIdx !== undefined ? `BARON RACE — ${BARONS[baronIdx].name}` : `AT ${track.place}`, 724, 408, 19, PALETTE.gold, FONT_BODY);
  text(ctx, 'MENU: ↑ ↓ CHOOSE • ENTER SELECT — IN RACE: ↑ THROTTLE • ↓ BRAKE (BANK HEAT) • SPACE BURN HEAT • ← → STEER', 44, 716, 17, PALETTE.ink, FONT_BODY);
  if (started && champ.standings) {
    const top = champ.standings.slice(0, 3).map((s2, i) => `${i + 1}. ${s2.name} ${s2.points}`).join('   ');
    text(ctx, `STANDINGS: ${top}`, 44, 762, 17, PALETTE.maroon, FONT_BODY);
  }
}

/** THE GARAGE: the twenty-four parts by slot, the earned ones lit. */
/** A small drawn picture per part slot: tyre, brake disc, intake, fin. */
function drawPartIcon(ctx, slot, cx, cy, s, lit) {
  const ink = lit ? '#0A2E5C' : '#5E7A99';
  const metal = lit ? '#C8D6E4' : '#9FB2C4';
  const accent = lit ? '#F5C61D' : '#7E97AE';
  ctx.lineWidth = Math.max(1.5, s * 0.14);
  if (slot === 0) {
    ctx.fillStyle = '#22303E';
    ctx.beginPath(); ctx.arc(cx, cy, s, 0, 7); ctx.fill();
    ctx.fillStyle = metal;
    ctx.beginPath(); ctx.arc(cx, cy, s * 0.48, 0, 7); ctx.fill();
    ctx.strokeStyle = ink;
    for (let k = 0; k < 5; k += 1) {
      const a = (k / 5) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * s * 0.44, cy + Math.sin(a) * s * 0.44); ctx.stroke();
    }
  } else if (slot === 1) {
    ctx.fillStyle = metal;
    ctx.beginPath(); ctx.arc(cx, cy, s * 0.92, 0, 7); ctx.fill();
    ctx.fillStyle = ink;
    for (let k = 0; k < 6; k += 1) {
      const a = (k / 6) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * s * 0.58, cy + Math.sin(a) * s * 0.58, s * 0.13, 0, 7); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(cx, cy, s * 0.3, 0, 7); ctx.fill();
    ctx.fillStyle = accent;
    ctx.fillRect(cx + s * 0.42, cy - s * 0.62, s * 0.52, s * 0.72);
  } else if (slot === 2) {
    ctx.fillStyle = metal;
    ctx.beginPath();
    ctx.moveTo(cx - s, cy + s * 0.55); ctx.lineTo(cx - s * 0.55, cy - s * 0.55);
    ctx.lineTo(cx + s * 0.75, cy - s * 0.55); ctx.lineTo(cx + s, cy + s * 0.55);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#12293F';
    ctx.fillRect(cx - s * 0.42, cy - s * 0.34, s * 1.02, s * 0.5);
    ctx.fillStyle = accent;
    ctx.fillRect(cx - s * 0.42, cy - s * 0.34, s * 1.02, s * 0.14);
  } else {
    ctx.fillStyle = metal;
    ctx.beginPath();
    ctx.moveTo(cx - s, cy + s * 0.5); ctx.lineTo(cx + s, cy - s * 0.25);
    ctx.lineTo(cx + s, cy + s * 0.05); ctx.lineTo(cx - s, cy + s * 0.72);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(cx + s * 0.55, cy - s * 0.62); ctx.lineTo(cx + s, cy - s * 0.25);
    ctx.lineTo(cx + s, cy + s * 0.05); ctx.lineTo(cx + s * 0.55, cy - s * 0.3);
    ctx.closePath(); ctx.fill();
  }
}

export function drawGarage(ctx, champ) {
  paperBg(ctx);
  text(ctx, 'THE GARAGE', 40, 88, 64, PALETTE.navy);
  text(ctx, 'FOUR SLOTS • SIX PARTS EACH • EARNED BY RISK AND RESULTS', 44, 124, 20, PALETTE.maroon, FONT_BODY);
  PART_SLOTS.forEach((slot, si) => {
    const x = 40 + si * 305;
    ctx.fillStyle = PALETTE.navy;
    ctx.fillRect(x, 160, 285, 44);
    text(ctx, slot, x + 142, 190, 24, PALETTE.gold, FONT, 'center');
    for (let k = 0; k < 6; k += 1) {
      const part = PARTS[si + k * 4];
      const owned = champ.parts.includes(part);
      const y = 248 + k * 62;
      ctx.fillStyle = owned ? '#015590' : 'rgba(1,85,144,0.25)';
      ctx.fillRect(x, y - 30, 285, 44);
      drawPartIcon(ctx, si, x + 26, y - 8, 15, owned);
      text(ctx, part, x + 50, y, 19, owned ? PALETTE.cream : PALETTE.ink);
      if (owned) text(ctx, '●', x + 262, y, 16, PALETTE.gold, FONT, 'center');
    }
  });
  drawCarSideFlat(ctx, 930, 118, 290, '#F97A1E', 0);
  text(ctx, 'Win parts by racing: one new part joins the garage after every championship race.', 44, 660, 19, PALETTE.ink, FONT_BODY);
  text(ctx, 'ESC — BACK TO MENU', 44, 716, 20, PALETTE.teal, FONT_BODY);
}

/** HOW TO PLAY: the loop, the sea, the barons, the keys. */
export function drawHelp(ctx) {
  paperBg(ctx);
  text(ctx, 'HOW TO PLAY', 40, 88, 64, PALETTE.navy);
  const lines = [
    ['THE LOOP', PALETTE.maroon],
    ['Brake BEFORE the bend, not in it — early braking banks HEAT.', PALETTE.ink],
    ['SPACE burns heat for boost: speed you earned by braking well.', PALETTE.ink],
    ['Overtakes, clean arcs and gap threads pay RISK POINTS after the race.', PALETTE.ink],
    ['THE SEA', PALETTE.maroon],
    ['Every lap the flood takes more of the track — drowned corners run slower.', PALETTE.ink],
    ['When the TIDE GATE clock reaches zero, the whole lap is flood.', PALETTE.ink],
    ['THE BARONS', PALETTE.maroon],
    ['Four barons rule one race in three. Each sets a rule for the lap —', PALETTE.ink],
    ['read it at the bottom of the screen, and drive the rule, not the road.', PALETTE.ink],
    ['THE KEYS', PALETTE.maroon],
    ['↑ / W throttle • ↓ / S brake • ← → or A D steer • SPACE burn heat', PALETTE.ink],
    ['ENTER select / next race • R retry race • ESC pause (in a race) / menu', PALETTE.ink],
  ];
  lines.forEach(([str, color], i) => {
    const isHead = color === PALETTE.maroon;
    text(ctx, str, 44, 150 + i * 40, isHead ? 24 : 20, color, isHead ? FONT : FONT_BODY);
  });
  text(ctx, 'ESC — BACK TO MENU', 44, 716, 20, PALETTE.teal, FONT_BODY);
}

/** The pause card, laid over the frozen race: resume, restart, or quit. */
export function drawPause(ctx) {
  const { width: W, height: H } = VIEW;
  ctx.fillStyle = 'rgba(6,37,78,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = PALETTE.navy;
  ctx.fillRect(W / 2 - 260, H / 2 - 130, 520, 260);
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  ctx.strokeRect(W / 2 - 260, H / 2 - 130, 520, 260);
  text(ctx, 'PAUSED', W / 2, H / 2 - 62, 64, PALETTE.cream, FONT, 'center');
  text(ctx, 'THE SEA WAITS FOR NO ONE — EXCEPT NOW', W / 2, H / 2 - 22, 19, PALETTE.gold, FONT_BODY, 'center');
  text(ctx, 'ESC — RESUME', W / 2, H / 2 + 34, 24, PALETTE.cream, FONT, 'center');
  text(ctx, 'R — RESTART THE RACE', W / 2, H / 2 + 68, 24, PALETTE.cream, FONT, 'center');
  text(ctx, 'Q — QUIT TO MENU', W / 2, H / 2 + 102, 24, PALETTE.cream, FONT, 'center');
}

/** THE FIELD GUIDE: every car by silhouette, every circuit by shape. */
export function drawAlmanac(ctx, race) {
  paperBg(ctx);
  const { width: W } = VIEW;
  ctx.font = `800 60px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.navy;
  ctx.fillText('THE FIELD GUIDE', 26, 72);
  text(ctx, '18 MACHINES BY PROFILE • 18 CIRCUITS BY OUTLINE', W - 26, 64, 22, PALETTE.maroon, FONT, 'right');
  // Cars: nine across, two down.
  CARS.forEach((car, i) => {
    const col = i % 9;
    const row = Math.floor(i / 9);
    const x = 26 + col * 137;
    const y = 92 + row * 128;
    ctx.fillStyle = '#FBF7EA';
    ctx.fillRect(x, y, 129, 118);
    ctx.strokeStyle = 'rgba(34,48,63,0.25)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, 129, 118);
    drawCarSideFlat(ctx, x + 12, y + 76, 105, car.color, car.shape);
    text(ctx, car.name, x + 64, y + 105, 16, PALETTE.navy, FONT, 'center');
  });
  // Circuits: nine across, two down, teal cards.
  TRACKS.forEach((t, i) => {
    const col = i % 9;
    const row = Math.floor(i / 9);
    const x = 26 + col * 137;
    const y = 356 + row * 158;
    ctx.fillStyle = '#015590';
    ctx.fillRect(x, y, 129, 146);
    // Outline walked from the track's own road.
    const pts = outlineFor(t);
    ctx.strokeStyle = PALETTE.cream;
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach(([px, py], k) => {
      const sx = x + 14 + px * 66;
      const sy = y + 14 + py * 66;
      if (k === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    });
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = PALETTE.red;
    ctx.beginPath();
    ctx.arc(x + 14 + pts[0][0] * 66, y + 14 + pts[0][1] * 66, 4, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, `${t.corners}`, x + 116, y + 44, 28, PALETTE.gold, FONT, 'right');
    text(ctx, 'CORNERS', x + 64, y + 112, 14, PALETTE.gold, FONT, 'center');
    text(ctx, t.name, x + 64, y + 135, 16, PALETTE.cream, FONT, 'center');
  });
  // Tiles.
  const tiles = [
    ['147', 'CORNERS', 'COUNTED CURVE BY CURVE'],
    ['24', 'PARTS', '4 SLOTS × 6'],
    ['36', 'MEDALS', '3 CUPS × 4 RACES × 3'],
    ['24', 'RIVALS', 'TWELVE TEMPERS'],
    ['48', 'TIDE RACES', '3 CUPS × 4 RACES × 4 TIDES'],
    ['12', 'BARON PHASES', '4 TIDE BARONS × 3'],
  ];
  tiles.forEach(([big, label, sub], i) => {
    const x = 26 + i * 205;
    const y = 668;
    ctx.fillStyle = PALETTE.navy;
    ctx.fillRect(x, y, 193, 84);
    text(ctx, big, x + 14, y + 52, 45, PALETTE.gold);
    ctx.font = `45px ${FONT}`;
    const bw = ctx.measureText(big).width;
    text(ctx, label, x + 14 + bw + 12, y + 52, label.length > 9 ? 14 : 17, PALETTE.cream);
    text(ctx, sub, x + 16, y + 74, 13, PALETTE.teal, FONT_BODY);
  });
  text(ctx, '18 CARS • 18 TRACKS • 147 CORNERS • 24 RIVALS • 24 PARTS • 3 CUPS', W / 2, 794, 30, PALETTE.navy, FONT, 'center');
}

const outlineCache = new Map();
function outlineFor(track) {
  if (outlineCache.has(track.id)) return outlineCache.get(track.id);
  // Walk the track section by section (v3): one vertex per section
  // boundary, each edge flown along the section's mid-heading with a
  // length proportional to the section's real length. Every circuit's
  // own corner sequence — its signs, sizes and spacing — shapes the
  // polygon, so no two outlines share a silhouette.
  let heading = -Math.PI / 2;
  let px = 0;
  let py = 0;
  const raw = [[0, 0]];
  // Corner emphasis: a section's turn is weighted by its own severity,
  // so a track with one savage corner grows a spike while an even track
  // stays round — still the track's own data, read through a projection.
  // (v4: the weighting steepened — v3's gentle curve left the sharp
  // tracks reading near-circular beside the reference almanac.)
  const weight = (s) => s.curve * (1 + 0.22 * Math.abs(s.curve));
  const totalTurn = track.sections.reduce((a, s) => a + weight(s) * 0.13, 0);
  const factor = totalTurn > 0.3 ? (Math.PI * 2) / totalTurn : 1;
  for (const s of track.sections) {
    const turn = weight(s) * 0.13 * factor;
    heading += turn / 2;
    px += Math.cos(heading) * s.len * 7;
    py += Math.sin(heading) * s.len * 7;
    heading += turn / 2;
    raw.push([px, py]);
  }
  // Close the loop honestly: spread the end gap back along the walk so
  // the polygon ends where it began without bending any single corner.
  const n = raw.length - 1;
  const gx = raw[n][0] - raw[0][0];
  const gy = raw[n][1] - raw[0][1];
  const closed = raw.map(([qx, qy], i) => [qx - gx * (i / n), qy - gy * (i / n)]);
  const xs = closed.map((p) => p[0]);
  const ys = closed.map((p) => p[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const sc = Math.min(1 / Math.max(1, maxX - minX), 1 / Math.max(1, maxY - minY));
  const pts = closed.map(([qx, qy]) => [(qx - minX) * sc, (qy - minY) * sc]);
  outlineCache.set(track.id, pts);
  return pts;
}

function fmtTime(secs) {
  if (!secs || !isFinite(secs)) return '—';
  const m = Math.floor(secs / 60);
  const s = secs - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
}
function fmtLapMs(ms) {
  const secs = ms / 1000;
  const m = Math.floor(secs / 60);
  const s = secs - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
}

function gradeOf(race) {
  const place = race.results.playerPlace;
  const risk = race.results.risk.total;
  const score = Math.max(5, Math.min(99, Math.round(104 - place * 7 - (2200 - Math.min(2200, risk)) / 60)));
  const letter = score >= 85 ? 'A' : score >= 70 ? 'B' : score >= 55 ? 'C' : 'D';
  return { score, letter };
}

/** The results: red on the left, maroon on the right, everything counted. */
export function drawResults(ctx, race, champ) {
  const { width: W, height: H } = VIEW;
  const res = race.results;
  const grade = gradeOf(race);
  const place = res.playerPlace;
  // Split background.
  const left = ctx.createLinearGradient(0, 0, 0, H);
  left.addColorStop(0, '#0E4C9C');
  left.addColorStop(1, '#083471');
  ctx.fillStyle = left;
  ctx.fillRect(0, 0, W * 0.455, H);
  ctx.fillStyle = PALETTE.maroon;
  ctx.fillRect(W * 0.455, 0, W * 0.545, H);
  // Left column. The big title carries the reference's plum outline.
  const won = place === 1;
  const title = won ? `P1 • WON BY ${res.margin.toFixed(2)} S` : `P${place} • ${res.margin.toFixed(2)} S BEHIND`;
  ctx.font = `800 68px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.lineWidth = 9;
  ctx.strokeStyle = '#12264A';
  ctx.strokeText(title, 26, 88);
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText(title, 26, 88);
  // Grade circle.
  ctx.fillStyle = PALETTE.navy;
  ctx.beginPath();
  ctx.arc(96, 196, 68, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 5;
  ctx.stroke();
  text(ctx, grade.letter, 96, 240, 118, PALETTE.gold, FONT, 'center');
  text(ctx, `GRADE • SCORE ${grade.score}`, 186, 166, 28, PALETTE.cream);
  text(ctx, `OUTRAN THE SEA BY ${Math.max(0, Math.round(race.gateTime))} S`, 186, 208, 35, PALETTE.gold);
  const medals = champ?.medals ?? (place <= 3 ? 1 : 0);
  const feats = champ?.feats ?? 0;
  text(ctx, `MEDALS ${medals} OF 36 • FEATS ${feats} OF 36`, 186, 242, 20, PALETTE.cream, FONT_BODY);
  for (let i = 0; i < 12; i += 1) {
    ctx.beginPath();
    ctx.arc(192 + i * 30, 272, 10, 0, Math.PI * 2);
    if (i < medals) {
      ctx.fillStyle = PALETTE.gold;
      ctx.fill();
      text(ctx, '★', 192 + i * 30, 279, 15, PALETTE.maroon, FONT, 'center');
    } else {
      ctx.strokeStyle = 'rgba(246,239,221,0.6)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  // At the line.
  text(ctx, `PHOTO FINISH • ${res.margin.toFixed(2)} S CLEAR`, 26, 330, 21, PALETTE.cream);
  const sy = 344;
  ctx.fillStyle = '#0B4A7A';
  ctx.fillRect(26, sy, 530, 190);
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  ctx.strokeRect(26, sy, 530, 190);
  ctx.fillStyle = '#083A5E';
  ctx.fillRect(26, sy + 118, 530, 72);
  // The dashed finish line and the car crossing it, in profile.
  ctx.fillStyle = PALETTE.cream;
  for (let i = 0; i < 6; i += 1) ctx.fillRect(360, sy + 30 + i * 26, 5, 15);
  drawCarSideFlat(ctx, 190, sy + 152, 240, race.player.def.color, race.player.def.shape);
  ctx.fillStyle = '#D8402E';
  ctx.fillRect(452, sy + 128, 8, 34);
  ctx.fillStyle = PALETTE.cream;
  ctx.fillRect(452, sy + 118, 8, 10);
  // Points by risk taken.
  const rk = res.risk;
  ctx.fillStyle = 'rgba(4,24,54,0.5)';
  ctx.fillRect(26, 560, 530, 128);
  text(ctx, `THE RISK LEDGER • ${rk.total}`, 44, 598, 21, PALETTE.gold);
  const s = race.stats;
  text(ctx, `EARLY BRAKES ${s.earlyBrakes}`, 44, 634, 17, PALETTE.cream, FONT_BODY);
  text(ctx, `+${rk.earlyBrakes}`, 250, 634, 17, PALETTE.cream, FONT_BODY, 'right');
  text(ctx, `OVERTAKES ${s.passes}`, 44, 664, 17, PALETTE.cream, FONT_BODY);
  text(ctx, `+${rk.passes}`, 250, 664, 17, PALETTE.cream, FONT_BODY, 'right');
  text(ctx, `GAP THREADS ${s.steamThroughs}`, 286, 634, 17, PALETTE.cream, FONT_BODY);
  text(ctx, `+${rk.steamThroughs}`, 538, 634, 17, PALETTE.cream, FONT_BODY, 'right');
  text(ctx, `CLEAN ARCS ${s.cleanCorners}`, 286, 664, 17, PALETTE.cream, FONT_BODY);
  text(ctx, `+${rk.cleanCorners}`, 538, 664, 17, PALETTE.cream, FONT_BODY, 'right');
  // Right column: top-10 laps.
  const rx = 606;
  text(ctx, `TOP 10 LAPS • ${race.track.place}`, rx, 54, 28, PALETTE.gold);
  res.lapsTable.forEach((lap, i) => {
    const y = 94 + i * 33;
    if (lap.you) {
      ctx.fillStyle = 'rgba(246,239,221,0.16)';
      ctx.fillRect(rx - 8, y - 25, 640, 31);
    }
    text(ctx, `${i + 1}`, rx, y, 16, PALETTE.cream, FONT);
    serifName(ctx, lap.you ? 'YOU' : lap.driver, rx + 44, y, 22, lap.you ? PALETTE.gold : PALETTE.cream);
    text(ctx, lap.car, rx + 300, y, 16, PALETTE.cream, FONT);
    text(ctx, fmtLapMs(lap.ms), rx + 520, y, 16, PALETTE.cream, FONT, 'right');
    if (i === 0) text(ctx, 'NEW BEST', rx + 536, y, 15, PALETTE.gold, FONT);
  });
  // Standings.
  const cupName = champ?.cupName ?? 'FIRST LIGHT CUP';
  const raceInCup = (race.raceIndex % 4) + 1;
  text(ctx, `${cupName} AFTER RACE ${raceInCup} OF 4`, rx, 452, 27, PALETTE.gold);
  const standings = champ?.standings ?? race.standings;
  const sorted = [...standings].sort((a, b) => b.points - a.points).slice(0, 6);
  const barCols = ['#F97A1E', '#8E44AD', '#3FA08C', '#D98A94', '#8A6A4A', '#4A6FA5'];
  sorted.forEach((row, i) => {
    const y = 490 + i * 37;
    ctx.fillStyle = barCols[i % barCols.length];
    ctx.fillRect(rx, y - 22, 7, 26);
    text(ctx, `${i + 1}.`, rx + 20, y, 22, PALETTE.cream, FONT);
    serifName(ctx, row.name === 'YOU' ? 'YOU' : row.name, rx + 54, y, 27, PALETTE.cream);
    text(ctx, `${row.points} PTS`, rx + 632, y, 20, PALETTE.cream, FONT, 'right');
  });
  const partsLine = (champ?.parts ?? PARTS.slice(0, 4)).join(' • ');
  text(ctx, `PARTS: ${partsLine}`, rx, 718, 15, PALETTE.cream, FONT_BODY);
  // Buttons.
  const by = 736;
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(rx, by, 190, 46);
  text(ctx, 'NEXT RACE', rx + 16, by + 32, 22, PALETTE.navy);
  text(ctx, 'ENTER', rx + 168, by + 32, 13, PALETTE.navy, FONT_BODY, 'right');
  ctx.fillStyle = PALETTE.navy;
  ctx.fillRect(rx + 206, by, 150, 46);
  ctx.strokeStyle = PALETTE.cream;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(rx + 206, by, 150, 46);
  text(ctx, 'RETRY', rx + 281, by + 32, 22, PALETTE.cream, FONT, 'center');
  ctx.fillStyle = PALETTE.navy;
  ctx.fillRect(rx + 372, by, 150, 46);
  ctx.strokeStyle = PALETTE.cream;
  ctx.strokeRect(rx + 372, by, 150, 46);
  text(ctx, 'GARAGE', rx + 447, by + 32, 22, PALETTE.cream, FONT, 'center');
  text(ctx, `YOUR TIME ${fmtTime(res.playerTime)} • BEST LAP ${fmtLapMs(Math.min(...race.player.lapTimes))}`, 26, 726, 16, PALETTE.cream, FONT_BODY);
}
