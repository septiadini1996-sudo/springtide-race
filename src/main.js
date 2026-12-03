// SPRINGTIDE — entry point. Screens: menu, almanac, race, results.
// The championship is three cups of four races; the sea is always coming.
import { VIEW, STEP, PALETTE, FONT, FONT_BODY } from './config.js';
import { TRACKS, CUPS } from './tracks.js';
import { DRIVERS, PARTS } from './cars.js';
import { createRace, stepRace } from './physics.js';
import { drawRace } from './render.js';
import { drawHud } from './hud.js';
import { drawMenu, drawAlmanac, drawResults } from './menu.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const keys = {};
addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  handleKey(e.code);
});
addEventListener('keyup', (e) => { keys[e.code] = false; });

// Touch and mouse: the whole game is tappable. Menus take taps; a race
// gets on-screen pedals (steer, brake, gas, burn) above the bottom strip.
const touch = { steerL: false, steerR: false, gas: false, brake: false, burn: false, used: false };
const PEDALS = [
  { key: 'steerL', label: '◀', x: 26, y: VIEW.height - 268, w: 98, h: 100 },
  { key: 'steerR', label: '▶', x: 136, y: VIEW.height - 268, w: 98, h: 100 },
  { key: 'brake', label: 'BRAKE', x: VIEW.width - 268, y: VIEW.height - 268, w: 112, h: 100 },
  { key: 'gas', label: 'GAS', x: VIEW.width - 144, y: VIEW.height - 268, w: 118, h: 100 },
  { key: 'burn', label: 'BURN', x: VIEW.width - 144, y: VIEW.height - 382, w: 118, h: 86 },
];
const activePointers = new Map();
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (VIEW.width / r.width), y: (e.clientY - r.top) * (VIEW.height / r.height) };
}
function pedalAt(p) { return PEDALS.find((pd) => p.x >= pd.x && p.x <= pd.x + pd.w && p.y >= pd.y && p.y <= pd.y + pd.h); }
function syncTouch() {
  for (const k of Object.keys(touch)) if (k !== 'used') touch[k] = false;
  for (const key of activePointers.values()) if (key) touch[key] = true;
}
canvas.addEventListener('pointerdown', (e) => {
  touch.used = true;
  const p = canvasPos(e);
  if (screen === 'race') {
    const pd = pedalAt(p);
    activePointers.set(e.pointerId, pd ? pd.key : null);
    syncTouch();
    return;
  }
  if (screen === 'menu') {
    if (p.x < 560 && p.y > 340 && p.y < 395) { race = createRace(TRACKS[0], 7, { raceIndex: 0 }); screen = 'almanac'; }
    else startRace();
  } else if (screen === 'almanac') {
    screen = 'menu';
  } else if (screen === 'results') {
    const by = VIEW.height - 58;
    if (p.y >= by && p.y <= by + 46) {
      if (p.x >= 606 && p.x <= 796) { champ.raceIndex = (champ.raceIndex + 1) % 12; startRace(); }
      else if (p.x >= 812 && p.x <= 962) { race = createRace(race.track, race.seed, { raceIndex: champ.raceIndex, standings: champ.standings }); champ.counted = false; screen = 'race'; }
      else if (p.x >= 978 && p.x <= 1128) screen = 'menu';
    }
  }
});
canvas.addEventListener('pointermove', (e) => {
  if (!activePointers.has(e.pointerId)) return;
  const pd = pedalAt(canvasPos(e));
  activePointers.set(e.pointerId, pd ? pd.key : null);
  syncTouch();
});
const endPointer = (e) => { activePointers.delete(e.pointerId); syncTouch(); };
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);

function drawTouchPedals() {
  if (!touch.used || shotName) return;
  for (const pd of PEDALS) {
    const on = touch[pd.key];
    ctx.fillStyle = on ? 'rgba(245,198,29,0.75)' : 'rgba(6,32,68,0.55)';
    ctx.beginPath();
    ctx.roundRect(pd.x, pd.y, pd.w, pd.h, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,243,214,0.8)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = `${pd.label.length > 1 ? 24 : 40}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = on ? PALETTE.navyDeep : PALETTE.cream;
    ctx.fillText(pd.label, pd.x + pd.w / 2, pd.y + pd.h / 2 + (pd.label.length > 1 ? 8 : 14));
  }
}

function freshChamp() {
  return {
    raceIndex: 0,
    standings: [{ name: 'YOU', points: 0 }, ...DRIVERS.map((d) => ({ name: d.name, points: 0 }))],
    medals: 0, feats: 0, parts: [],
    cupName: CUPS[0].name,
    counted: false,
  };
}

let champ = freshChamp();
let screen = 'menu';
let race = null;

function startRace() {
  const cup = CUPS[Math.floor(champ.raceIndex / 4)];
  champ.cupName = cup.name;
  const track = TRACKS[cup.races[champ.raceIndex % 4]];
  race = createRace(track, 100 + champ.raceIndex * 17, {
    raceIndex: champ.raceIndex,
    standings: champ.standings,
  });
  champ.counted = false;
  screen = 'race';
}

function countResults() {
  if (!race?.results || champ.counted) return;
  champ.counted = true;
  const res = race.results;
  const youRow = champ.standings[0];
  youRow.points += res.pointsEarned;
  res.order.forEach((r, i) => {
    if (r.isPlayer) return;
    const row = champ.standings.find((s) => s.name === r.driver || s.name === r.driver);
    if (row) row.points += [10, 8, 6, 5, 4, 3, 2, 1][i] ?? 0;
  });
  if (res.playerPlace <= 3) champ.medals += 1;
  const s = race.stats;
  let f = 0;
  if (s.earlyBrakes >= 8) f += 1;
  if (s.passes >= 6) f += 1;
  if (s.cleanCorners >= 8) f += 1;
  if (res.playerPlace === 1) f += 1;
  champ.feats = Math.min(36, champ.feats + f);
  const part = PARTS[champ.raceIndex % PARTS.length];
  if (!champ.parts.includes(part)) champ.parts.push(part);
}

function handleKey(code) {
  if (screen === 'menu') {
    if (code === 'Enter') startRace();
    if (code === 'KeyA') { race = createRace(TRACKS[0], 7, { raceIndex: 0 }); screen = 'almanac'; }
  } else if (screen === 'almanac') {
    if (code === 'Escape' || code === 'Enter' || code === 'KeyA') screen = 'menu';
  } else if (screen === 'results') {
    if (code === 'Enter') {
      champ.raceIndex = (champ.raceIndex + 1) % 12;
      startRace();
    }
    if (code === 'KeyR') { race = createRace(race.track, race.seed, { raceIndex: champ.raceIndex, standings: champ.standings }); champ.counted = false; screen = 'race'; }
    if (code === 'Escape') screen = 'menu';
  }
}

function input() {
  const steerKeys = (keys.ArrowLeft || keys.KeyA ? -1 : 0) + (keys.ArrowRight || keys.KeyD ? 1 : 0);
  const steerTouch = (touch.steerL ? -1 : 0) + (touch.steerR ? 1 : 0);
  return {
    throttle: !!keys.ArrowUp || !!keys.KeyW || touch.gas,
    brake: !!keys.ArrowDown || !!keys.KeyS || touch.brake,
    steer: Math.max(-1, Math.min(1, steerKeys + steerTouch)),
    burn: !!keys.Space || touch.burn,
  };
}

// Screenshot staging: ?shot=opener|baron|almanac|finish
const shotName = new URLSearchParams(location.search).get('shot');
if (shotName) {
  const staged = stageShot(shotName);
  screen = staged.screen;
  race = staged.race;
  if (staged.champ) champ = { ...freshChamp(), ...staged.champ };
}

// Start only once the bundled typefaces are in, so no frame ever falls
// back to a system font.
if (document.fonts?.load) {
  document.fonts.load('32px "Barlow Condensed"');
  document.fonts.load('800 32px "Barlow Condensed"');
  document.fonts.load('16px "Barlow Semi Condensed"');
  document.fonts.load('700 16px "Barlow Semi Condensed"');
  document.fonts.load('italic 800 20px "Playfair Display"');
}

let last = performance.now();
let acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (screen === 'race' && race && !shotName) {
    acc += dt;
    while (acc > STEP) {
      stepRace(race, input());
      acc -= STEP;
      if (race.phase === 'finished') { countResults(); screen = 'results'; break; }
    }
  }
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  if (screen === 'menu') drawMenu(ctx, champ.standings, champ.raceIndex > 0 || champ.medals > 0);
  else if (screen === 'almanac') drawAlmanac(ctx, race);
  else if (screen === 'race' || screen === 'results') {
    drawRace(ctx, race);
    drawHud(ctx, race);
    if (screen === 'race') drawTouchPedals();
    if (screen === 'results') drawResults(ctx, race, champ);
  }
}
Promise.race([
  document.fonts ? document.fonts.ready : Promise.resolve(),
  new Promise((res) => setTimeout(res, 2500)),
]).then(() => requestAnimationFrame(frame));
