// TIDEBREAK physics: a causeway, eight cars, the tide coming in.
// Systems, all real: brake heat (bank it by braking early, burn it to
// pass), the flood (each lap the sea takes more of the track and caps its
// speed), the sea gate (a countdown to total flood), baron phases, and
// risk points paid for early brakes, passes, steam-throughs and clean
// corners.
import { SEG_LEN, STEP, LAPS, FIELD } from './config.js';
import { CARS, DRIVERS, BARONS, aiForDriver, BARON_AI } from './cars.js';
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
      ai: aiForDriver(driver.name),
    });
  });
  if (baron) {
    // The baron drives the second car on the grid, fast and marked.
    const b = racers[1];
    b.isBaron = true;
    b.driver = baron.name;
    b.skill = 1.0;
    b.def = CARS[3];
    b.ai = BARON_AI;
  }
  // No traffic (v11, Cio's order): the road belongs to the field —
  // the hero and the seven named rivals, every one a sports car
  // from the eighteen. Nothing generic shares the asphalt.
  const cut2 = 41 + Math.floor(rnd() * 32); // 41..72 km/h, the lap-2 flood cut
  return {
    track, road, racers, seed,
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

// ---------------------------------------------------------------------------
// Separation (v11, Cio's order: cars must never pass through each
// other). A car owns a footprint of road: CAR_LEN long, CAR_WID
// wide (x units — two rendered half-widths at racing depth). Two
// cars OVERLAP when their gap is under CAR_LEN and their lateral
// offset is under CAR_WID. resolveCollisions runs every step and
// guarantees that state never survives: a smooth check-up first
// (a follower closing in the same lane sheds speed in proportion
// to the spare gap, so the gap can shrink but never slam shut),
// then a separation relaxation — cars slide apart laterally, and
// where the road gives no lateral room the follower gives way
// longitudinally. The player is in the same system: rivals check
// up behind the player instead of ghosting through, and a player
// who runs into a rival's rear is checked up and feels the shake.
export const CAR_FOOTPRINT = { len: 235, wid: 0.6 };

/** Race distance: laps completed plus position — the ordering axis. */
export function raceDist(race, r) {
  return (r.lap - 1) * race.road.totalLength + r.z;
}

/** Move a racer along the distance axis by delta (separation pushes
 * only), keeping lap bookkeeping consistent across the line. */
function shiftDist(race, r, delta) {
  const L = race.road.totalLength;
  const d = raceDist(race, r) + delta;
  let lap = Math.floor(d / L) + 1;
  if (lap < 1) lap = 1; // still on the grid side of the line: z stays negative
  if (lap < r.lap) { // pushed back over the line: un-count the lap
    r.lapTimes.length = Math.max(0, lap - 1);
    r.lapStart = race.time;
  }
  r.lap = lap;
  r.z = d - (lap - 1) * L;
}

/** The nearest car ahead of r on the road, and the gap to it. */
function carAhead(race, r) {
  const d = raceDist(race, r);
  let car = null;
  let gap = Infinity;
  for (const o of race.racers) {
    if (o === r) continue;
    const g = raceDist(race, o) - d;
    if (g > 0 && g < gap) { gap = g; car = o; }
  }
  return car ? { car, gap } : null;
}

/** The nearest car behind r on the road, and the gap to it. */
function carBehind(race, r) {
  const d = raceDist(race, r);
  let car = null;
  let gap = Infinity;
  for (const o of race.racers) {
    if (o === r) continue;
    const g = d - raceDist(race, o);
    if (g > 0 && g < gap) { gap = g; car = o; }
  }
  return car ? { car, gap } : null;
}

function resolveCollisions(race) {
  // The system resolves against a WORKING footprint a breath larger
  // than the overlap definition (RL/RW vs CAR_FOOTPRINT): pairs come
  // to rest ON the boundary otherwise, and the next step's steering
  // nudges them a hair back inside it. The margin is the difference
  // between "touching" and "interpenetrating".
  const RL = CAR_FOOTPRINT.len + 3;
  const RW = CAR_FOOTPRINT.wid + 0.02;
  const sorted = [...race.racers].sort((a, b) => raceDist(race, a) - raceDist(race, b));
  // Check-up: adjacent pairs only (the nearest car ahead is the one
  // that matters). The allowed excess speed is proportional to the
  // spare gap, so closing is asymptotic — contact is designed out
  // before it can happen, for rivals and the player alike.
  for (let i = 0; i + 1 < sorted.length; i += 1) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (a.finished) continue;
    const gap = raceDist(race, b) - raceDist(race, a);
    if (gap >= RL + 520) continue;
    if (Math.abs(b.x - a.x) >= RW + 0.14) continue;
    const allowed = b.speed + Math.max(0, gap - RL) * 1.15;
    if (a.speed > allowed) {
      a.speed = allowed;
      if (a.isPlayer && gap < RL + 26) race.shake = Math.max(race.shake, 0.3);
    }
  }
  // Separation: relax every overlapped pair — laterally first (the
  // follower yields most; the player is nudged least; a finished
  // car never moves), longitudinally where the road runs out of
  // width (the follower drops back; a rival rear-ended by the
  // player is shoved forward instead — the player is never moved).
  // Roles are re-read per visit: a push can swap a pair's order
  // mid-pass, and yesterday's leader must not be shoved backward.
  for (let iter = 0; iter < 6; iter += 1) {
    let any = false;
    for (let i = 0; i < sorted.length; i += 1) {
      for (let j = i + 1; j < sorted.length; j += 1) {
        let a = sorted[i];
        let b = sorted[j];
        if (raceDist(race, b) < raceDist(race, a)) { const t = a; a = b; b = t; }
        if (a.finished) continue;
        const gap = raceDist(race, b) - raceDist(race, a);
        if (gap >= RL) continue;
        if (Math.abs(b.x - a.x) >= RW) continue;
        any = true;
        const latNeed = RW - Math.abs(b.x - a.x);
        const longNeed = RL - gap;
        const dir = (b.x - a.x) !== 0 ? Math.sign(b.x - a.x) : (a.x <= b.x ? -1 : 1);
        let shareA = a.isPlayer ? 0.35 : 0.7;
        let shareB = b.finished ? 0 : b.isPlayer ? 0.25 : 0.3;
        const tot = shareA + shareB;
        shareA /= tot; shareB /= tot;
        const aLim = a.isPlayer ? 1.28 : 0.85;
        const bLim = b.isPlayer ? 1.28 : 0.85;
        a.x = Math.max(-aLim, Math.min(aLim, a.x - dir * latNeed * shareA));
        if (shareB > 0) b.x = Math.max(-bLim, Math.min(bLim, b.x + dir * latNeed * shareB));
        a.speed = Math.min(a.speed, b.speed);
        if (a.isPlayer) race.shake = Math.max(race.shake, 0.4);
        if (Math.abs(b.x - a.x) < RW) {
          // Pinned side by side with no width left: longitudinal.
          if (a.isPlayer) { if (!b.finished) shiftDist(race, b, longNeed); }
          else shiftDist(race, a, -longNeed);
        }
      }
    }
    if (!any) break;
  }
  // The guarantee: whatever the relaxation left behind — a three-
  // car squeeze can leave the middle car with NO valid position,
  // two pairs' pushes cancelling — a room-aware settle ends it
  // against the strict footprint. Each round takes the DEEPEST
  // remaining violation in the whole field (adjacent or not) and
  // moves the car that has room: the follower drops back only
  // when the road behind it is clear (dropping back can then
  // create no new violation anywhere); otherwise the leader is
  // shoved forward, and the shove propagates toward the front of
  // the field in later rounds until it runs out of cars. The
  // player is never dropped back while a shove is possible —
  // a rear-end shove travels forward, like the real thing.
  for (let round = 0; round < 24; round += 1) {
    let worst = null;
    for (let i = 0; i < race.racers.length; i += 1) {
      for (let j = i + 1; j < race.racers.length; j += 1) {
        let a = race.racers[i];
        let b = race.racers[j];
        if (raceDist(race, b) < raceDist(race, a)) { const t = a; a = b; b = t; }
        if (a.finished) continue;
        const gap = raceDist(race, b) - raceDist(race, a);
        if (gap >= CAR_FOOTPRINT.len) continue;
        if (Math.abs(b.x - a.x) >= CAR_FOOTPRINT.wid) continue;
        if (!worst || gap < worst.gap) worst = { a, b, gap };
      }
    }
    if (!worst) break;
    const { a, b } = worst;
    const need = CAR_FOOTPRINT.len - worst.gap + 0.5;
    // Room behind the follower: EVERY laterally-aligned car behind
    // it must still be clear after the drop — the nearest behind
    // is not the binding constraint when it is laterally clear but
    // a car just behind it is aligned (two cars can share nearly
    // the same distance in different lanes).
    let canBack = true;
    for (const o of race.racers) {
      if (o === a) continue;
      const g = raceDist(race, a) - raceDist(race, o);
      if (g <= 0) continue;
      if (Math.abs(o.x - a.x) < CAR_FOOTPRINT.wid && g - need < CAR_FOOTPRINT.len) { canBack = false; break; }
    }
    if (!a.isPlayer && canBack) shiftDist(race, a, -need);
    else if (!b.finished) { shiftDist(race, b, need); if (a.isPlayer) race.shake = Math.max(race.shake, 0.4); }
    else shiftDist(race, a, -need); // a finished leader leaves no other room
    a.speed = Math.min(a.speed, b.speed);
  }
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
  // --- Rivals (v11): one racing algorithm, twenty-four parameter
  // sets (cars.js DRIVER_AI). Each rival reads the road ahead and
  // brakes for curvature at its own braking point, takes the racing
  // line (wide entry, apex, home), follows the car ahead at its own
  // gap, overtakes when its aggression and a clear lane allow, and
  // defends against a faster follower. The separation pass after
  // the loop then guarantees the field never interpenetrates.
  for (const r of race.racers) {
    if (r.isPlayer || r.finished) continue;
    const P = r.ai ?? aiForDriver(r.driver);
    const rseg = segAt(race, r.z);
    let rMax = toUnits(r.def.topKmh) * r.skill * P.pace * (r.isBaron ? 1.04 : 1);
    // Mild rubber-banding keeps the field honest company.
    const pGap = raceDist(race, player) - raceDist(race, r);
    if (pGap > 2600) rMax *= 1.03;
    if (pGap < -2600) rMax *= 0.97;
    // Corner targets over the driver's own braking lookahead: the
    // limit for curvature c, plus the speed the driver still allows
    // itself i segments out (its `shed` shapes the braking zone —
    // a late braker's allowance stays high until the corner is on
    // top of it; a patient driver's bleeds away far out).
    let target = rMax;
    let cornerSign = 0;
    let cornerDist = Infinity;
    for (let i = 0; i < P.look; i += 1) {
      const c = segAt(race, r.z + i * SEG_LEN).curve;
      const ac = Math.abs(c);
      if (ac >= 2) {
        const limit = rMax * Math.max(0.45, 1 - ac * 0.045) * P.corner;
        target = Math.min(target, limit + i * P.shed);
        if (cornerDist === Infinity && ac >= 3) { cornerDist = i; cornerSign = Math.sign(c); }
      }
    }
    // The flood, read at the driver's own distance, paid at its own
    // rate of rain craft.
    for (let i = 0; i < P.floodLook; i += 1) {
      if (isFlooded(race, segAt(race, r.z + i * SEG_LEN).index, r.lap)) {
        target = Math.min(target, toUnits(floodCapKmh(race, r.lap) + 6 + P.wet) + i * P.shed * 0.7);
        break;
      }
    }
    // The car ahead: follow at the driver's gap, or pass it.
    const ahead = carAhead(race, r);
    let passing = false;
    let passSide = 0;
    if (ahead && ahead.gap < 1500) {
      const lead = ahead.car;
      const wantPass = target > lead.speed * 1.015 && ahead.gap < P.follow * (1.1 + P.aggro);
      if (wantPass) {
        // A pass is on only if a lane exists: room on a side,
        // inside the road, and no third car already standing in it.
        const pref = (r.x - lead.x) >= 0 ? 1 : -1;
        for (const side of [pref, -pref]) {
          const laneX = lead.x + side * (CAR_FOOTPRINT.wid + 0.17);
          if (Math.abs(laneX) > 0.82) continue;
          let blocked = false;
          for (const o of race.racers) {
            if (o === r || o === lead) continue;
            const og = raceDist(race, o) - raceDist(race, r);
            if (og > -170 && og < ahead.gap + 280 && Math.abs(o.x - laneX) < CAR_FOOTPRINT.wid) { blocked = true; break; }
          }
          if (!blocked) { passing = true; passSide = side; break; }
        }
      }
      if (!passing) {
        // Follow: match the leader's speed, easing off a breath as
        // the gap closes under the driver's chosen following gap.
        const under = ahead.gap < P.follow;
        target = Math.min(target, lead.speed * (under ? 0.965 : 1.0) + Math.max(0, ahead.gap - P.follow) * 0.06);
      }
    }
    // Speed, approached at the driver's own rates.
    const prevSpeed = r.speed;
    const rate = target < r.speed ? P.decel : P.accel;
    r.speed += Math.max(-rate * dt, Math.min(rate * dt, target - r.speed));
    if ((prevSpeed - r.speed) / dt > 90 && r.speed > toUnits(70)) addMarks(race, r);
    const rCurve = rseg.curve;
    const rYawTarget = Math.abs(rCurve) >= 3 ? Math.sign(rCurve) * Math.min(0.85, Math.abs(rCurve) / 6) * Math.min(1, r.speed / toUnits(120)) : 0;
    r.yaw = (r.yaw ?? 0) + (rYawTarget - (r.yaw ?? 0)) * Math.min(1, dt * 5);
    if (Math.abs(r.yaw) > 0.5 && r.speed > toUnits(85)) addMarks(race, r);
    // --- The line ---
    let desiredX;
    if (passing && ahead) {
      desiredX = ahead.car.x + passSide * (CAR_FOOTPRINT.wid + 0.17);
    } else if (P.mirror && Math.abs(raceDist(race, player) - raceDist(race, r)) < 1600) {
      desiredX = player.x * 0.92; // Lena Fischer shadows the player's line
    } else if (cornerDist !== Infinity) {
      // Wide on entry, cut to the apex as the corner arrives.
      const t = Math.min(1, cornerDist / 7);
      desiredX = cornerSign * P.lineOut * t - cornerSign * P.lineIn * (1 - t);
    } else if (Math.abs(rCurve) >= 2) {
      desiredX = -Math.sign(rCurve) * P.lineIn;
    } else {
      desiredX = P.home;
    }
    // In the tow and not yet passing: tuck in behind the leader.
    if (ahead && !passing && ahead.gap < P.follow * 1.25) {
      desiredX = desiredX * 0.35 + ahead.car.x * 0.65;
    }
    // Defence: a faster car right behind shades the line toward it.
    if (P.defend > 0) {
      const behind = carBehind(race, r);
      if (behind && behind.gap < 520 && behind.car.speed > r.speed * 1.01) {
        desiredX += Math.sign(behind.car.x - r.x) * P.defend * 0.22;
      }
    }
    if (P.wander > 0) desiredX += Math.sin(race.time * 0.7 + r.z * 0.001) * P.wander;
    desiredX = Math.max(-0.85, Math.min(0.85, desiredX));
    const steerStep = Math.max(-P.steer * dt, Math.min(P.steer * dt, desiredX - r.x));
    r.x += steerStep - rseg.curve * dt * 0.2; // the corner's push, as before
    r.x = Math.max(-0.85, Math.min(0.85, r.x));
    advance(race, r, dt);
  }
  // No interpenetration (v11): check-ups first, then separation.
  resolveCollisions(race);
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
