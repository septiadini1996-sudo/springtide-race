// Deterministic staging for the four judging frames, mirroring the
// reference frames: a sunset race with a fresh BRAKED SMART headline, the
// Gale Widow's spray wall in the rain, the almanac, and a P1 result.
import { TRACKS } from './tracks.js';
import { CARS, DRIVERS, PARTS } from './cars.js';
import { createRace, stepRace, toUnits, isFlooded, floodCapKmh } from './physics.js';
import { SEG_LEN } from './config.js';

function botInput(race) {
  const p = race.player;
  const segs = race.road.segments;
  const n = segs.length;
  const idx = Math.floor(p.z / SEG_LEN) % n;
  // Drive to a corner target speed, exactly the discipline the rivals use.
  const maxSpeed = toUnits(p.def.topKmh);
  let target = maxSpeed;
  let ahead = 0;
  for (let i = 0; i < 12; i += 1) {
    const c = Math.abs(segs[(idx + i) % n].curve);
    ahead = Math.max(ahead, c);
    if (c >= 3) target = Math.min(target, Math.max(maxSpeed * 0.45, maxSpeed * (1 - c * 0.04)));
  }
  // Respect the flood: brake late for it, the way the rivals do — the cap
  // only bites three segments out.
  for (let i = 0; i < 3; i += 1) {
    if (isFlooded(race, (idx + i) % n, p.lap)) { target = Math.min(target, toUnits(floodCapKmh(race, p.lap) + 4)); break; }
  }
  const brake = p.speed > target * 1.03;
  // Aim for the inside of the coming corner; dodge traffic.
  const curveHere = segs[idx].curve;
  let desired = Math.max(-0.6, Math.min(0.6, -Math.sign(curveHere) * 0.35));
  const L = race.road.totalLength;
  let nearestDz = Infinity;
  for (const t of race.traffic) {
    const dz = ((t.z - p.z) % L + L) % L;
    if (dz > 0 && dz < 520 && dz < nearestDz && Math.abs(t.x - p.x) < 0.55) {
      nearestDz = dz;
      desired = t.x > 0 ? -0.75 : 0.75;
    }
  }
  return {
    throttle: !brake && p.speed < target * 1.01,
    brake,
    steer: Math.max(-1, Math.min(1, (desired - p.x) * 2.4 + curveHere * 0.12)),
    burn: race.heat > 40 && ahead <= 2 && !brake,
  };
}

function settle(race, steps, input) {
  for (let i = 0; i < steps; i += 1) stepRace(race, input ?? botInput(race));
}

/** Park the field around the player: `ahead` racers in front, rest behind.
 * Traffic is pushed well clear so the frame reads as a race, not a jam. */
function arrange(race, ahead) {
  const L = race.road.totalLength;
  race.racers.forEach((r, i) => {
    if (r.isPlayer) return;
    const k = i - 1;
    if (k < ahead) {
      r.z = (race.player.z + 2600 + k * 1300) % L;
      r.x = k === 0 ? 0.28 : -0.15;
    } else r.z = (race.player.z - 1800 - (k - ahead) * 700 + L) % L;
    r.lap = race.player.lap;
    r.speed = toUnits(r.def.topKmh) * 0.8;
  });
  race.traffic.forEach((t, i) => { t.z = (race.player.z + 5000 + i * 450) % L; });
}

export function stageShot(name) {
  if (name === 'action') {
    // A real driven moment: the bot brakes hard into a corner (laying the
    // black lines), banks the heat, then burns out of it trailing smoke.
    const race = createRace(TRACKS[0], 7, { raceIndex: 1 });
    race.phase = 'race';
    let guard = 0;
    let lastBrakeStep = -1e9;
    while (guard < 90000) {
      stepRace(race, botInput(race));
      guard += 1;
      if (race.brakeHeld) lastBrakeStep = guard;
      const heroPuffs = race.puffs.filter((p) => p.hero).length;
      // The photogenic instant: braking NOW, hard, with a rival braking
      // ahead laying the same black lines — clear road, no traffic wall,
      // past the intro card, smoke already trailing.
      const L = race.road.totalLength;
      const nSeg = race.road.segments.length;
      const baseSeg = Math.floor(race.player.z / SEG_LEN) % nSeg;
      // Black lines already on the road in the braking zone ahead (laid by
      // the field on this lap or the one before) — that is the shot.
      const marksAhead = race.marks.some((mk) => { const d = (mk.seg - baseSeg + nSeg) % nSeg; return d >= 4 && d <= 38; });
      const trafficNear = race.traffic.some((t2) => ((t2.z - race.player.z) % L + L) % L < 500);
      if (race.brakeHeld && race.phase === 'race' && !race.results && race.player.lap <= 2 && race.time > 8 && race.player.speed > toUnits(120) && marksAhead && !trafficNear && heroPuffs >= 2) break;
      if (Math.abs(race.playerYaw ?? 0) > 0.55 && race.phase === 'race' && race.player.lap <= 2 && race.time > 8 && !trafficNear && heroPuffs >= 2) break;
    }
    race.messageTime = 0;
    return { screen: 'race', race };
  }
  if (name === 'almanac') {
    const race = createRace(TRACKS[0], 7, { raceIndex: 0 });
    return { screen: 'almanac', race };
  }
  if (name === 'baron') {
    const race = createRace(TRACKS[2], 11, { raceIndex: 2 });
    race.phase = 'race';
    settle(race, 240, { throttle: true, brake: false, steer: 0, burn: false });
    race.player.lap = 2;
    race.player.z = race.road.totalLength * 0.42;
    race.player.speed = toUnits(173);
    race.heat = 47;
    race.gateTime = 158;
    arrange(race, 4); // P5 of 8
    race.position = 5;
    race.fieldGap = 5.2;
    race.squall = true;
    race.phaseName = 'WHITEOUT WALL';
    race.messageTime = 0;
    return { screen: 'race', race };
  }
  if (name === 'finish') {
    const race = createRace(TRACKS[0], 7, { raceIndex: 1 });
    race.phase = 'race';
    let guard = 0;
    while (!race.results && guard < 400000) {
      stepRace(race, botInput(race));
      guard += 1;
    }
    const standings = [
      { name: 'YOU', points: 13 },
      { name: 'NARA VOSS', points: 12 },
      { name: 'KASPAR WEIL', points: 8 },
      { name: 'MIRA SOLENNE', points: 6 },
      { name: 'SILAS BRANDT', points: 1 },
      { name: 'FREYA LUND', points: 0 },
      ...DRIVERS.filter((d) => !['NARA VOSS', 'KASPAR WEIL', 'MIRA SOLENNE', 'SILAS BRANDT', 'FREYA LUND'].includes(d.name)).map((d) => ({ name: d.name, points: 0 })),
    ];
    const champ = {
      standings, medals: 2, feats: 13, cupName: 'FIRST LIGHT CUP',
      parts: PARTS.slice(0, 4),
    };
    return { screen: 'results', race, champ };
  }
  // opener
  const race = createRace(TRACKS[0], 7, { raceIndex: 1 });
  race.phase = 'race';
  settle(race, 300, { throttle: true, brake: false, steer: 0, burn: false });
  race.player.lap = 2;
  race.player.z = race.road.totalLength * 0.3;
  race.player.speed = toUnits(148);
  race.heat = 68;
  race.gateTime = 109;
  arrange(race, 2); // P3 of 8
  race.position = 3;
  race.fieldGap = 1.8;
  race.message = 'BRAKED SMART +24 HEAT';
  race.messageTime = 999;
  race.brakeHeld = true; // the staged moment is a brake: lights lit
  // The next rival ahead is Vesna Orlo; make sure she appears exactly once.
  const nearest = race.racers[1];
  const present = new Set(race.racers.map((r) => r.driver));
  const spare = ['WREN HALVORSEN', 'OSKAR LINDQVIST', 'MAREN VOSS'].find((nm) => !present.has(nm)) ?? 'WREN HALVORSEN';
  race.racers.forEach((r) => { if (!r.isPlayer && r !== nearest && r.driver === 'SASKIA RENN') r.driver = spare; });
  nearest.driver = 'SASKIA RENN';
  nearest.tactic = 'BRAKES AT THE LAST MARKER';
  nearest.counter = 'LET HER RUN DEEP, CROSS BACK UNDER';
  race.nearest = { racer: nearest, gapSec: 0.8 };
  return { screen: 'race', race };
}
