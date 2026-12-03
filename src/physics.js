// TIDEBREAK physics: a causeway, eight cars, the tide coming in.
// Systems, all real: brake heat (bank it by braking early, burn it to
// pass), the flood (each lap the sea takes more of the track and caps its
// speed), the sea gate (a countdown to total flood), baron phases, and
// risk points paid for early brakes, passes, steam-throughs and clean
// corners.
import { SEG_LEN, STEP, LAPS, FIELD } from './config.js';
import { CARS, DRIVERS, BARONS } from './cars.js';
import { BARON_RACES } from './tracks.js';

function hash01(n) {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildRoad(track) {
  const segments = [];
  let y = 0;
  for (const s of track.sections) {
    for (let i = 0; i < s.len; i += 1) {
      y += (s.hill / s.len) * 0.6;
      segments.push({ curve: s.curve, y, corner: s.curve !== 0, index: segments.length });
    }
  }
  return { segments, sections: track.sections, totalLength: segments.length * SEG_LEN, track };
}

export const kmh = (speed) => Math.round(speed / 1.62);
export const toUnits = (kmhVal) => kmhVal * 1.62;

function pickField(rnd, raceIndex) {
  // Seven rivals: drivers drawn in rotation so the whole 24 appear across
  // the championship; cars assigned from the 18 (never the player's).
  const field = [];
  const used = new Set();
  for (let k = 0; k < FIELD - 1; k += 1) {
    let di = (raceIndex * 7 + k * 3 + Math.floor(rnd() * 2)) % DRIVERS.length;
    while (used.has(di)) di = (di + 1) % DRIVERS.length;
    used.add(di);
    const driver = DRIVERS[di];
    const car = CARS.find((c) => c.name === driver.car) ?? CARS[1 + (di % (CARS.length - 1))];
    field.push({ driver, car });
  }
  return field;
}

export function createRace(track, seed = 7, options = {}) {
  const rnd = mulberry32(seed * 31 + track.seed);
  const road = buildRoad(track);
  const raceIndex = options.raceIndex ?? 0;
  const baronIdx = BARON_RACES[raceIndex];
  const baron = baronIdx !== undefined ? BARONS[baronIdx] : null;
  const playerCar = CARS[0];
  const racers = [{
    def: playerCar, driver: 'YOU', isPlayer: true,
    z: 0, x: 0, speed: 0, lap: 1, finished: false, finishTime: 0,
    lapStart: 0, lapTimes: [], skill: 1,
  }];
  pickField(rnd, raceIndex).forEach(({ driver, car }, i) => {
    racers.push({
      def: car, driver: driver.name, tactic: driver.tactic, counter: driver.counter,
      isPlayer: false, isBaron: false,
      z: -(i + 1) * 260, x: (i % 2 === 0 ? -0.4 : 0.4), speed: 0, lap: 1,
      finished: false, finishTime: 0, lapStart: 0, lapTimes: [],
      skill: 0.9 + rnd() * 0.09,
    });
  });
  if (baron) {
    // The baron drives the second car on the grid, fast and marked.
    const b = racers[1];
    b.isBaron = true;
    b.driver = baron.name;
    b.skill = 1.0;
    b.def = CARS[3];
  }
  // Traffic: slow causeway vehicles sharing the road.
  const traffic = [];
  const kinds = ['van', 'truck', 'car', 'cart'];
  for (let i = 0; i < 12; i += 1) {
    traffic.push({
      z: rnd() * road.totalLength, x: (rnd() - 0.5) * 1.1, speed: 55 + rnd() * 30,
      kind: kinds[Math.floor(rnd() * kinds.length)], w: 0.34,
    });
  }
  const cut2 = 41 + Math.floor(rnd() * 32); // 41..72 km/h, the lap-2 flood cut
  return {
    track, road, racers, traffic, seed,
    player: racers[0],
    raceIndex, baron,
    phase: 'countdown', countdown: 3.2, time: 0,
    heat: 0, gear: 1, burning: false,
    gateTime: 188 - raceIndex * 3, gateGone: false,
    floodCut: { 2: cut2, 3: cut2 + 12 + Math.floor(rnd() * 15) },
    stats: { earlyBrakes: 0, passes: 0, steamThroughs: 0, cleanCorners: 0, topKmh: 0, heatBanked: 0 },
    message: '', messageTime: 0, headlineAt: -9,
    lastPos: FIELD, cornerId: -1, cornerClean: true, inFlood: false,
    brakeHeld: false, brakeCounted: false,
    spray: 0, shake: 0, offroad: false,
    marks: [], puffs: [], puffAcc: 0, playerYaw: 0,
    standings: options.standings ?? DRIVERS.map((d) => ({ name: d.name, points: 0 })),
    results: null, finished: false,
  };
}

export function floodCapKmh(race, lap) {
  if (lap < 2 && !race.gateGone) return Infinity;
  const cut = race.gateGone ? 95 : race.floodCut[Math.min(3, lap)];
  return Math.max(55, race.player.def.topKmh - cut);
}

export function isFlooded(race, segIndex, lap) {
  if (race.gateGone) return true;
  if (lap < 2) return false;
  const n = race.road.segments.length;
  const from = lap === 2 ? Math.floor(n * 0.34) : Math.floor(n * 0.18);
  const span = lap === 2 ? Math.floor(n * 0.3) : Math.floor(n * 0.5);
  const rel = (segIndex - from + n) % n;
  return rel < span;
}

function segAt(race, z) {
  const n = race.road.segments.length;
  const idx = Math.floor(z / SEG_LEN) % n;
  return race.road.segments[(idx + n) % n];
}

function showMessage(race, text, secs = 1.4) {
  race.message = text;
  race.messageTime = secs;
  race.headlineAt = race.time;
}

export function riskPoints(race) {
  const s = race.stats;
  return {
    total: s.earlyBrakes * 40 + s.passes * 80 + s.steamThroughs * 60 + s.cleanCorners * 25,
    earlyBrakes: s.earlyBrakes * 40,
    passes: s.passes * 80,
    steamThroughs: s.steamThroughs * 60,
    cleanCorners: s.cleanCorners * 25,
  };
}

export function stepRace(race, input) {
  const dt = STEP;
  race.time += dt;
  if (race.messageTime > 0) race.messageTime -= dt;
  const player = race.player;
  const road = race.road;
  if (race.phase === 'countdown') {
    race.countdown -= dt;
    if (race.countdown <= 0) { race.phase = 'race'; showMessage(race, 'GO! THE SEA IS COMING', 1.2); }
    return;
  }
  if (race.phase !== 'race') return;
  race.gateTime -= dt;
  if (race.gateTime <= 0 && !race.gateGone) {
    race.gateGone = true;
    showMessage(race, 'THE TIDE GATE HAS SHUT — FULL FLOOD', 2);
  }
  const lap = player.lap;
  const seg = segAt(race, player.z);
  const flooded = isFlooded(race, seg.index, lap);
  // Baron phase rules.
  let grip = 1;
  let phaseName = null;
  if (race.baron) {
    phaseName = race.baron.phases[Math.min(2, lap - 1)];
    if (phaseName === 'CROSSWIND LASH' || (race.baron.name === 'THE STORM MOTHER' && lap === 2)) grip *= 0.85;
    if (phaseName === 'WHITEOUT WALL') {
      const near = race.racers.some((r) => !r.isPlayer && r.z > player.z && r.z - player.z < 700);
      if (near) grip *= 0.95;
    }
  }
  race.phaseName = phaseName;
  race.squall = grip <= 0.86;
  if (flooded) grip *= 0.85;

  // --- Player driving ---
  const maxSpeed = toUnits(player.def.topKmh) * (race.burning ? 1.08 : 1);
  const wasSpeed = player.speed;
  if (input.throttle) player.speed += 250 * dt * (1 - player.speed / (maxSpeed * 1.25));
  if (input.brake) {
    player.speed -= 300 * dt;
    // Hard braking at speed lays two black lines on the road.
    if (wasSpeed > maxSpeed * 0.45) addMarks(race, player);
    // Banking heat: braking at speed fills the bank.
    if (wasSpeed > maxSpeed * 0.45) {
      const gain = 60 * dt * (wasSpeed / maxSpeed);
      race.heat = Math.min(100, race.heat + gain);
      race.stats.heatBanked += gain;
    }
    // An EARLY BRAKE is counted once per brake press: the press must
    // start with a corner 4–14 segments ahead and shed real speed.
    if (!race.brakeHeld) {
      race.brakeHeld = true;
      race.brakeStartSpeed = wasSpeed;
      let aheadCurve = 0;
      for (let i = 4; i < 14; i += 1) aheadCurve = Math.max(aheadCurve, Math.abs(segAt(race, player.z + i * SEG_LEN).curve));
      race.brakeForCorner = aheadCurve >= 2;
    }
  } else if (race.brakeHeld) {
    race.brakeHeld = false;
    if (race.brakeForCorner && player.speed <= race.brakeStartSpeed * 0.88) {
      race.stats.earlyBrakes += 1;
      showMessage(race, `BRAKED SMART +${Math.max(8, Math.round(race.stats.heatBanked))} HEAT`, 1.1);
    }
    race.brakeForCorner = false;
  }
  // Drifting: steer hard at speed on a bending road and the rear steps
  // out — the car yaws, smokes, lays curved black lines, and turns
  // tighter for it, at a small cost in speed. On the road, in the lane.
  const curveHere = seg.curve;
  const speedFrac = player.speed / toUnits(player.def.topKmh);
  const driftTarget = Math.abs(curveHere) >= 2
    ? input.steer * Math.min(1, speedFrac * 1.4) * Math.sign(curveHere || input.steer)
    : input.steer * Math.min(0.4, speedFrac * 0.5);
  race.playerYaw += (driftTarget - race.playerYaw) * Math.min(1, dt * 7);
  race.drifting = Math.abs(race.playerYaw) > 0.45 && player.speed > toUnits(85);
  if (race.drifting) {
    addMarks(race, player);
    player.speed -= player.speed * 0.10 * dt;
    if (hash01(race.time * 91.7) < 0.9) spawnPuff(race, player, true);
  }
  // Burning heat to pass.
  race.burning = !!input.burn && race.heat > 1;
  if (race.burning) {
    race.heat = Math.max(0, race.heat - 30 * dt);
    player.speed += 120 * dt * (1 - player.speed / (maxSpeed * 1.3));
  }
  player.speed -= player.speed * 0.15 * dt; // drag
  // Flood cap: the sea sets this stretch's speed.
  if (flooded) {
    const cap = toUnits(floodCapKmh(race, lap));
    if (player.speed > cap) {
      if (!race.inFlood && player.speed > cap * 1.12) {
        race.stats.steamThroughs += 1;
        race.spray = 1;
        showMessage(race, 'THREADED THE GAP! +60', 1.1);
      }
      player.speed = Math.max(cap, player.speed - 190 * dt);
    }
  }
  race.inFlood = flooded;
  player.speed = Math.max(0, Math.min(player.speed, maxSpeed * 1.12));
  race.gear = 1 + Math.min(5, Math.floor((player.speed / toUnits(player.def.topKmh)) * 6));
  race.stats.topKmh = Math.max(race.stats.topKmh, kmh(player.speed));
  // Steering and the corner's push. Tuned for keyboard hands (Cio's
  // playtest, 3 Dec: the car kept leaving the road): steering is
  // stronger with a higher low-speed floor, the corner's push on the
  // player matches what the rivals feel (0.2, not 0.3), and the paved
  // apron counts as road before the sand takes the speed.
  const steerAuthority = (0.9 + 0.6 * grip) * (player.speed / toUnits(120)) * (race.drifting ? 1.3 : 1);
  player.x += input.steer * dt * 3.4 * Math.min(1.4, steerAuthority + 0.55);
  player.x -= seg.curve * (player.speed / maxSpeed) * dt * 0.2 * (2 - grip);
  race.offroad = Math.abs(player.x) > 1.12;
  if (race.offroad) player.speed -= player.speed * 0.5 * dt;
  player.x = Math.max(-1.3, Math.min(1.3, player.x));
  // Corner bookkeeping for clean corners.
  if (seg.corner) {
    if (race.cornerId !== seg.index) { race.cornerId = seg.index; race.cornerClean = true; }
    if (race.offroad) race.cornerClean = false;
  } else if (race.cornerId !== -1) {
    if (race.cornerClean) race.stats.cleanCorners += 1;
    race.cornerId = -1;
  }
  advance(race, player, dt);
  // Traffic: causeway vehicles edge over when a racer fills their mirror,
  // and a bump is a tap and a push aside — never a permanent pin.
  for (const t of race.traffic) {
    t.z = (t.z + t.speed * dt) % road.totalLength;
    const dzFwd = ((t.z - player.z) % road.totalLength + road.totalLength) % road.totalLength;
    if (dzFwd < 460 && Math.abs(t.x - player.x) < 0.6) {
      const edge = t.x >= player.x ? 0.95 : -0.95;
      t.x += Math.sign(edge - t.x) * dt * 0.55;
    }
    const dz = (t.z - player.z + road.totalLength * 1.5) % road.totalLength - road.totalLength / 2;
    if (Math.abs(dz) < 120 && Math.abs(t.x - player.x) < 0.42 && player.speed > t.speed) {
      player.speed = Math.max(t.speed * 0.92, player.speed - 500 * dt);
      player.x += (player.x >= t.x ? 1 : -1) * 0.06;
      race.shake = 0.7;
      race.cornerClean = false;
    }
  }
  // --- Rivals ---
  for (const r of race.racers) {
    if (r.isPlayer || r.finished) continue;
    const rseg = segAt(race, r.z);
    const rMax = toUnits(r.def.topKmh) * r.skill * (r.isBaron ? 1.04 : 1);
    let target = rMax;
    for (let i = 0; i < 10; i += 1) {
      const c = Math.abs(segAt(race, r.z + i * SEG_LEN).curve);
      if (c >= 3) target = Math.min(target, Math.max(rMax * 0.45, rMax * (1 - c * 0.04)));
    }
    if (isFlooded(race, rseg.index, r.lap)) target = Math.min(target, toUnits(floodCapKmh(race, r.lap) + 6));
    // Mild rubber-banding keeps the field honest company.
    const gap = (player.z + (player.lap - 1) * road.totalLength) - (r.z + (r.lap - 1) * road.totalLength);
    if (gap > 2600) target *= 1.03;
    if (gap < -2600) target *= 0.97;
    const prevSpeed = r.speed;
    r.speed += Math.sign(target - r.speed) * Math.min(Math.abs(target - r.speed), 120 * dt);
    if ((prevSpeed - r.speed) / dt > 90 && r.speed > toUnits(70)) addMarks(race, r);
    const rCurve = rseg.curve;
    const rYawTarget = Math.abs(rCurve) >= 3 ? Math.sign(rCurve) * Math.min(0.85, Math.abs(rCurve) / 6) * Math.min(1, r.speed / toUnits(120)) : 0;
    r.yaw = (r.yaw ?? 0) + (rYawTarget - (r.yaw ?? 0)) * Math.min(1, dt * 5);
    if (Math.abs(r.yaw) > 0.5 && r.speed > toUnits(85)) addMarks(race, r);
    r.x += Math.sin(race.time * 0.7 + r.z * 0.001) * dt * 0.12 - rseg.curve * dt * 0.2;
    r.x = Math.max(-0.85, Math.min(0.85, r.x));
    advance(race, r, dt);
  }
  // Position and passes.
  const dist = (r) => (r.lap - 1) * road.totalLength + r.z;
  const order = [...race.racers].sort((a, b) => dist(b) - dist(a));
  const pos = order.indexOf(player) + 1;
  if (pos < race.lastPos) race.stats.passes += race.lastPos - pos;
  race.lastPos = pos;
  race.position = pos;
  race.fieldGap = computeFieldGap(race, order);
  race.nearest = nearestRival(race, order);
  if (race.shake > 0) race.shake -= dt * 1.4;
  if (race.spray > 0) race.spray -= dt * 0.8;
  // Exhaust smoke: fast cars trail puffs; a burning player trails more,
  // tinged orange. Puffs live in world space and drift with the wind.
  race.puffAcc += dt;
  while (race.puffAcc > 0.05) {
    race.puffAcc -= 0.05;
    spawnPuff(race, player, true);
    let n = 0;
    for (const r of race.racers) {
      if (r.isPlayer || n >= 3) continue;
      const ahead = ((r.z - player.z) % race.road.totalLength + race.road.totalLength) % race.road.totalLength;
      if (ahead > 0 && ahead < 1200) { spawnPuff(race, r, false); n += 1; }
    }
  }
  for (const p of race.puffs) { p.age += dt; p.x += 0.12 * dt; }
  race.puffs = race.puffs.filter((p) => p.age < p.life);
  if (race.puffs.length > 110) race.puffs.splice(0, race.puffs.length - 110);
  if (player.finished && !race.results) finishRace(race);
}

/** Two black lines under a braking car's wheels, kept on the road. */
function addMarks(race, r) {
  const seg = Math.floor(r.z / SEG_LEN) % race.road.segments.length;
  race.marks.push({ seg, x: r.x - 0.16 }, { seg, x: r.x + 0.16 });
  if (race.marks.length > 3000) race.marks.splice(0, race.marks.length - 3000);
}

function spawnPuff(race, r, hero) {
  const fast = r.speed > toUnits(r.def.topKmh) * 0.55;
  if (!fast && !(hero && race.burning)) return;
  race.puffs.push({
    z: r.z - 30,
    x: r.x + (hash01(race.time * 13.7 + race.puffs.length * 3.1) - 0.5) * 0.12,
    age: 0, life: 0.9, hero, burn: hero && race.burning,
    seed: race.puffs.length * 7 + Math.floor(race.time * 10),
  });
}

function computeFieldGap(race, order) {
  const dist = (r) => (r.lap - 1) * race.road.totalLength + r.z;
  const ds = order.map(dist);
  const spread = (ds[0] - ds[ds.length - 1]) / Math.max(race.player.speed, 60);
  return spread;
}

function nearestRival(race, order) {
  const pos = order.indexOf(race.player);
  const ahead = order[pos - 1];
  if (!ahead) return null;
  const dist = (r) => (r.lap - 1) * race.road.totalLength + r.z;
  const gapSec = (dist(ahead) - dist(race.player)) / Math.max(race.player.speed, 60);
  return { racer: ahead, gapSec };
}

function advance(race, r, dt) {
  const road = race.road;
  r.z += r.speed * dt;
  if (r.z >= road.totalLength) {
    r.z -= road.totalLength;
    r.lapTimes.push(Math.round((race.time - r.lapStart) * 1000));
    r.lapStart = race.time;
    r.lap += 1;
    if (r.lap > LAPS) {
      r.finished = true;
      r.finishTime = race.time;
      if (r.isPlayer) showMessage(race, 'FINISH!', 2);
    }
  }
}

function finishRace(race) {
  race.phase = 'finished';
  race.finished = true;
  const dist = (r) => (r.lap - 1) * race.road.totalLength + r.z;
  const order = [...race.racers].sort((a, b) => (a.finishTime || 1e9) - (b.finishTime || 1e9) || dist(b) - dist(a));
  const playerPlace = order.indexOf(race.player) + 1;
  const winner = order[0];
  let margin;
  if (playerPlace === 1) {
    const second = order[1];
    margin = second.finished
      ? second.finishTime - winner.finishTime
      : Math.max(0.4, (dist(winner) - dist(second)) / Math.max(second.speed, 60));
  } else {
    margin = race.player.finishTime - winner.finishTime;
  }
  // Top-10 laps across the whole field.
  const laps = [];
  for (const r of race.racers) r.lapTimes.forEach((ms, i) => laps.push({ driver: r.driver, car: r.def.name, ms, you: r.isPlayer, lap: i + 1 }));
  laps.sort((a, b) => a.ms - b.ms);
  const posPoints = [10, 8, 6, 5, 4, 3, 2, 1];
  race.results = {
    order, playerPlace, playerTime: race.player.finishTime, margin,
    lapsTable: laps.slice(0, 10), risk: riskPoints(race),
    pointsEarned: posPoints[playerPlace - 1] ?? 0,
  };
}
