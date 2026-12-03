// TIDEBREAK — entry point. Screens: menu, almanac, race, results.
// The championship is three cups of four races; the sea is always coming.
import { VIEW, STEP } from './config.js';
import { TRACKS, CUPS } from './tracks.js';
import { DRIVERS, PARTS } from './cars.js';
import { createRace, stepRace } from './physics.js';
import { drawRace } from './render.js';
import { drawHud } from './hud.js';
import { drawMenu, drawAlmanac, drawResults, drawGarage, drawHelp, drawPause, menuLabels } from './menu.js';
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

// Pointer / touch (playtest fix, 4 Dec): the drawn buttons were pictures
// only — nothing in the game ever listened for a click or a tap, and the
// results screen's GARAGE button had no key either. Every drawn button
// below now answers a tap at the exact rect it is drawn in.
function canvasPoint(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
}
canvas.addEventListener('pointerdown', (e) => {
  const { x, y } = canvasPoint(e);
  if (screen === 'menu') {
    const n = menuLabels(champ.raceIndex > 0 || champ.medals > 0).length;
    for (let i = 0; i < n; i++) {
      const top = 330 + i * 52 - 36;
      if (x >= 36 && x <= 506 && y >= top && y <= top + 48) { menuIndex = i; handleKey('Enter'); return; }
    }
  } else if (screen === 'results') {
    const by = 736, rx = 606;
    if (y >= by && y <= by + 46) {
      if (x >= rx && x <= rx + 190) { handleKey('Enter'); return; }        // NEXT RACE
      if (x >= rx + 206 && x <= rx + 356) { handleKey('KeyR'); return; }  // RETRY
      if (x >= rx + 372 && x <= rx + 522) { screen = 'garage'; return; }  // GARAGE — drawn all along, reachable at last
    }
  } else if (screen === 'garage' || screen === 'almanac' || screen === 'help') {
    screen = 'menu'; // a tap anywhere goes back, like ESC/ENTER do
  } else if (screen === 'race') {
    if (paused) {
      const W = canvas.width, H = canvas.height;
      if (x >= W / 2 - 260 && x <= W / 2 + 260) {
        if (y >= H / 2 + 17 && y < H / 2 + 51) handleKey('Escape');       // RESUME
        else if (y >= H / 2 + 51 && y < H / 2 + 85) handleKey('KeyR');    // RESTART
        else if (y >= H / 2 + 85 && y <= H / 2 + 119) handleKey('KeyQ');  // QUIT TO MENU
      }
    } else {
      handleKey('Escape'); // a tap on the road pauses — the touch player's way into the menus
    }
  }
});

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
let menuIndex = 0;
let quick = false;
let paused = false;

function startRace() {
  quick = false;
  paused = false;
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

function startQuickRace() {
  quick = true;
  paused = false;
  race = createRace(TRACKS[0], 7, { raceIndex: 0, standings: champ.standings });
  champ.counted = false;
  screen = 'race';
}

function countResults() {
  if (!race?.results || champ.counted) return;
  champ.counted = true;
  if (quick) return; // A quick race is for the road, not the record.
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
    const n = menuLabels(champ.raceIndex > 0 || champ.medals > 0).length;
    if (code === 'ArrowUp' || code === 'KeyW') menuIndex = (menuIndex + n - 1) % n;
    else if (code === 'ArrowDown' || code === 'KeyS') menuIndex = (menuIndex + 1) % n;
    else if (code === 'Enter') {
      if (menuIndex === 0) startRace();
      else if (menuIndex === 1) startQuickRace();
      else if (menuIndex === 2) { race = createRace(TRACKS[0], 7, { raceIndex: 0 }); screen = 'almanac'; }
      else if (menuIndex === 3) screen = 'garage';
      else if (menuIndex === 4) screen = 'help';
    } else if (code === 'KeyA') { race = createRace(TRACKS[0], 7, { raceIndex: 0 }); screen = 'almanac'; }
    else if (code === 'KeyG') screen = 'garage';
    else if (code === 'KeyH') screen = 'help';
  } else if (screen === 'almanac' || screen === 'garage' || screen === 'help') {
    if (code === 'Escape' || code === 'Enter') screen = 'menu';
    if (screen === 'almanac' && code === 'KeyA') screen = 'menu';
  } else if (screen === 'race') {
    if (code === 'Escape') {
      paused = !paused;
      if (paused) for (const k in keys) keys[k] = false; // no stuck throttle
    } else if (paused && code === 'KeyR') {
      race = createRace(race.track, race.seed, { raceIndex: quick ? 0 : champ.raceIndex, standings: champ.standings });
      champ.counted = false;
      paused = false;
    } else if (paused && code === 'KeyQ') {
      paused = false;
      quick = false;
      screen = 'menu';
    }
  } else if (screen === 'results') {
    if (code === 'Enter') {
      if (quick) { quick = false; screen = 'menu'; }
      else {
        champ.raceIndex = (champ.raceIndex + 1) % 12;
        startRace();
      }
    }
    if (code === 'KeyR') { race = createRace(race.track, race.seed, { raceIndex: quick ? 0 : champ.raceIndex, standings: champ.standings }); champ.counted = false; screen = 'race'; }
    if (code === 'Escape') { quick = false; screen = 'menu'; }
  }
}

function input() {
  return {
    throttle: !!keys.ArrowUp || !!keys.KeyW,
    brake: !!keys.ArrowDown || !!keys.KeyS,
    steer: (keys.ArrowLeft || keys.KeyA ? -1 : 0) + (keys.ArrowRight || keys.KeyD ? 1 : 0),
    burn: !!keys.Space,
  };
}

// Screenshot staging: ?shot=opener|baron|almanac|finish|action|bend|brake|startline
// (&age=<seconds> advances the staged steam, for sequence strips)
const shotParams = new URLSearchParams(location.search);
const shotName = shotParams.get('shot');
if (shotName) {
  const staged = stageShot(shotName, { age: parseFloat(shotParams.get('age') ?? '0') || 0 });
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
  if (screen === 'race' && race && !shotName && !paused) {
    acc += dt;
    while (acc > STEP) {
      stepRace(race, input());
      acc -= STEP;
      if (race.phase === 'finished') { countResults(); screen = 'results'; break; }
    }
  }
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  if (screen === 'menu') drawMenu(ctx, champ, menuIndex);
  else if (screen === 'almanac') drawAlmanac(ctx, race);
  else if (screen === 'garage') drawGarage(ctx, champ);
  else if (screen === 'help') drawHelp(ctx);
  else if (screen === 'race' || screen === 'results') {
    drawRace(ctx, race);
    drawHud(ctx, race);
    if (screen === 'race' && paused) drawPause(ctx);
    if (screen === 'results') drawResults(ctx, race, champ);
  }
}
Promise.race([
  document.fonts ? document.fonts.ready : Promise.resolve(),
  new Promise((res) => setTimeout(res, 2500)),
]).then(() => requestAnimationFrame(frame));
