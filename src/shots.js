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
  // Aim for the inside of the coming corner. (No traffic to dodge
  // since v11 — the road belongs to the field; the separation
  // system in the physics keeps the bot out of the rivals' bodies.)
  const curveHere = segs[idx].curve;
  const desired = Math.max(-0.6, Math.min(0.6, -Math.sign(curveHere) * 0.35));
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

/** Park the field around the player: `ahead` racers in front, rest behind. */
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
}

export function stageShot(name, opts = {}) {
  const staged = buildShot(name);
  // Sequence-strip support (v4): advance the staged steam by `age`
  // seconds of puff life — ageing, wind drift, and rebirth at the
  // wheel, exactly the way live physics ages a continuous burn — so a
  // strip of captures can prove the burst grows, billows and trails.
  const dt = opts.age ?? 0;
  if (dt > 0 && staged.race) {
    for (const p of staged.race.puffs ?? []) {
      p.age += dt;
      p.x += 0.12 * dt;
      if (p.age >= p.life) { p.age -= p.life * 0.9; p.seed += 37; }
    }
  }
  return staged;
}

function buildShot(name) {
  if (name === 'action') {
    // A staged duel (v3): the hero burning past a steaming rival over
    // the black lines of the braking zone. The v2 build hunted this
    // moment live and the traffic kept photobombing it; the opener and
    // baron frames are staged, and this one now is too — same road,
    // same systems, arranged the way the reference arranges his.
    const race = createRace(TRACKS[0], 7, { raceIndex: 1 });
    race.phase = 'race';
    settle(race, 300, { throttle: true, brake: false, steer: 0, burn: false });
    const L = race.road.totalLength;
    race.player.lap = 2;
    race.player.z = L * 0.55;
    race.player.speed = toUnits(168);
    race.player.x = -0.18;
    race.heat = 64;
    race.burning = true;
    race.brakeHeld = true; // the sculpted-car pass judges this frame with lights flared
    race.gateTime = 96;
    arrange(race, 2); // P3 of 8
    race.position = 3;
    race.fieldGap = 1.6;
    const rival = race.racers[1];
    rival.z = (race.player.z + 1250) % L;
    // x trimmed 0.42 → 0.30 (v7): with cars now tracking the painted
    // road exactly, the old offset parked her half off the frame's
    // right edge on this bend; at 0.30 she tucks at the hero's right
    // rear quarter — mostly clear of his flank, fully in frame,
    // still yawed to the line.
    rival.x = 0.30;
    rival.yaw = 0.55;
    race.nearest = { racer: rival, gapSec: 0.7 };
    // The pack (v11): a second rival drawn up on the hero's
    // left-front quarter — near enough to read as wheel-to-wheel
    // racing, far enough ahead (2,900 units, twelve times the
    // separation system's footprint) that the two cars share no
    // road at all; her base sits above his roof line and only her
    // near corner tucks behind his flank, the way the opener's
    // Saskia tucks on the right. (First staging put her at 2,350:
    // on this bend the road's own offset parked her square behind
    // the hero, a blue sliver with an orphaned plate.) The frame
    // must prove the new physics' promise: a tight pack, no
    // overlap, and the hero's wind streaks live at 168 km/h.
    const packMate = race.racers[2];
    if (packMate) {
      packMate.z = (race.player.z + 2900) % L;
      packMate.x = -0.55;
      packMate.yaw = -0.3;
      packMate.speed = toUnits(packMate.def.topKmh) * 0.86;
    }
    // The settle drive leaves sparse brake marks near the start line
    // that read as debris at this distance; the duel carries the frame
    // without them.
    race.marks = [];
    // Steam: hers white at her wheels, the hero's orange on the burn.
    // The hero's pair sits at mid-billow (the peak of the burst's life,
    // per the staging script) with a young third puff just born at the
    // left wheel, so growth and peak read in the same frame.
    // Staging trim (v9): the hero's burn puffs sit YOUNGER than
    // v8's (0.38 / 0.46 / 0.12 of age instead of 0.50 / 0.62 /
    // 0.15) — a puff's density fades as it grows, and at v8's ages
    // the wider new body had thinned the burn into a faint smudge.
    // Young puffs keep the orange core dense at the shoulders.
    race.puffs = [
      { z: (rival.z - 40 + L) % L, x: rival.x - 0.14, age: 0.35, life: 0.9, hero: false, burn: false, seed: 71 },
      { z: (rival.z - 110 + L) % L, x: rival.x + 0.1, age: 0.7, life: 0.9, hero: false, burn: false, seed: 83 },
      { z: race.player.z - 30, x: race.player.x - 0.3, age: 0.38, life: 0.9, hero: true, burn: true, seed: 97 },
      { z: race.player.z - 70, x: race.player.x + 0.26, age: 0.46, life: 0.9, hero: true, burn: true, seed: 103 },
      { z: race.player.z - 18, x: race.player.x - 0.22, age: 0.12, life: 0.9, hero: true, burn: true, seed: 109 },
    ];
    race.message = 'THREADED THE GAP! +60';
    race.messageTime = 999;
    race.heroPalm = true; // v8: the staged foreground palm at the frame edge
    return { screen: 'race', race };
  }
  if (name === 'bend') {
    // The containment proof (v7): the player parked mid-way through
    // a hard right corner (curve ≥ +4, sustained) and pushed right
    // of the racing line, with the field strung through the bend
    // ahead at several depths and at the lateral extremes the
    // physics allows — rivals at ±0.85 (their clamp). If every car
    // in this frame renders inside the guardrails, the containment
    // holds where it is hardest to hold.
    const race = createRace(TRACKS[0], 7, { raceIndex: 1 });
    race.phase = 'race';
    settle(race, 300, { throttle: true, brake: false, steer: 0, burn: false });
    const segs = race.road.segments;
    const n = segs.length;
    // Pick a hard corner that bends RIGHT (curve ≥ +4, sustained):
    // a right bend swings the far road back toward the middle of
    // the frame against the camera drag of the player's offset, so
    // the whole field stays visible. Its whole window must also be
    // DRY on lap 2 (the lap-2 flood band covers segments 34%–64%
    // of the lap and would paint the asphalt blue, hiding the
    // rails the frame exists to prove).
    let ci = -1;
    for (let i = 0; i < n; i += 1) {
      if (segs[i].curve < 4) continue;
      let bend = 0;
      let wet = false;
      for (let k = 0; k < 34; k += 1) {
        bend += segs[(i + k) % n].curve;
        if (isFlooded(race, (i + k) % n, 2)) { wet = true; break; }
      }
      if (!wet && bend >= 60) { ci = i; break; }
    }
    if (ci < 0) {
      for (let i = 0; i < n; i += 1) { if (Math.abs(segs[i].curve) >= 4) { ci = i; break; } }
    }
    const L = race.road.totalLength;
    race.player.z = ci * SEG_LEN + SEG_LEN * 0.5;
    // Pushed right of the line (the numeric probe covers the
    // ±1.30 extremes; the frame keeps the field in view).
    race.player.x = 0.62;
    race.player.lap = 2;
    race.player.speed = toUnits(152);
    race.heat = 55;
    race.gateTime = 101;
    race.position = 4;
    race.fieldGap = 2.4;
    race.messageTime = 0;
    const spots = [
      { dz: 900, x: 0.85 }, { dz: 2600, x: -0.85 }, { dz: 3400, x: 0.6 },
      { dz: 5200, x: -0.5 }, { dz: 6800, x: 0.3 },
    ];
    race.racers.forEach((r, i) => {
      if (r.isPlayer) return;
      const k = i - 1;
      if (k < spots.length) {
        r.z = (race.player.z + spots[k].dz) % L;
        r.x = spots[k].x;
      } else {
        r.z = (race.player.z - 1600 - (k - spots.length) * 700 + L * 2) % L;
      }
      r.lap = race.player.lap;
      r.speed = toUnits(r.def.topKmh) * 0.8;
    });
    race.nearest = { racer: race.racers[1], gapSec: 0.9 };
    race.marks = [];
    race.puffs = [];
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
    // The baron posed big on the hero's left shoulder, yawed to the line.
    const baronCar = race.racers[1];
    baronCar.z = (race.player.z + 1750) % race.road.totalLength;
    baronCar.x = -0.52;
    baronCar.yaw = -0.5;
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
  if (name === 'brake') {
    // The EFFECTS frame (v10, Cio's hard requirement): the hero at
    // the peak of a hard brake into a real corner — lamps flared,
    // the car yawed into the turn, white tyre smoke boiling off
    // BOTH rear wheels, and two black skid streaks laid on the
    // segments under and behind him (the strips the camera sees
    // below the car are the ones he has just crossed). Same marks
    // and puffs the live physics lays; staged at the moment they
    // read loudest, the way the reference stages his.
    const race = createRace(TRACKS[0], 7, { raceIndex: 1 });
    race.phase = 'race';
    settle(race, 300, { throttle: true, brake: false, steer: 0, burn: false });
    const segs = race.road.segments;
    const n = segs.length;
    // A hard corner (curve ≥ 4, sustained), dry on lap 2 — the same
    // search the bend proof uses, so the road in frame truly bends.
    let ci = -1;
    for (let i = 0; i < n; i += 1) {
      if (segs[i].curve < 4) continue;
      let bend = 0;
      let wet = false;
      for (let k = 0; k < 34; k += 1) {
        bend += segs[(i + k) % n].curve;
        if (isFlooded(race, (i + k) % n, 2)) { wet = true; break; }
      }
      if (!wet && bend >= 60) { ci = i; break; }
    }
    if (ci < 0) {
      for (let i = 0; i < n; i += 1) { if (Math.abs(segs[i].curve) >= 4) { ci = i; break; } }
    }
    const L = race.road.totalLength;
    race.player.lap = 2;
    // Three segments before the corner bites: deep in the braking
    // zone, already turning in.
    race.player.z = ((ci - 3 + n) % n) * SEG_LEN + SEG_LEN * 0.5;
    race.player.x = 0.18;
    race.player.speed = toUnits(152);
    race.heat = 72;
    race.gateTime = 104;
    race.brakeHeld = true; // lamps flared, heat banking
    race.playerYaw = 0.52; // the drift pose: rear stepped out, smoke on
    race.position = 3;
    race.fieldGap = 1.9;
    race.message = 'BRAKED SMART +24 HEAT';
    race.messageTime = 999;
    arrange(race, 2); // P3 of 8
    const rival = race.racers[1];
    rival.z = (race.player.z + 2300) % L;
    rival.x = 0.30;
    rival.yaw = 0.55;
    race.nearest = { racer: rival, gapSec: 0.8 };
    // The skid streaks: two lines at the wheel offsets (±0.16, the
    // physics' own addMarks spacing). PLACEMENT MATTERS: in this
    // chase view the strips below the hero's base line are eaten
    // by the bottom HUD, so a trail laid on the player's own
    // segment is invisible — the readable "behind the car" is the
    // road at his flanks, from six segments out to seventeen,
    // where a yawed car's trail genuinely lives: it pours out from
    // under the rear corners and CURVES away as the rear steps
    // out. The swing must be BOLD (second staging lesson): a
    // gentle drift of the centre keeps both lines hidden behind
    // the 318px hero for their whole length, so the centre arcs a
    // full slide — from the wheels at k=6 out to −0.67 by k=17 —
    // emerging at his left flank on the open road. The car ahead
    // on open road (the blue car, not the shoulder rival) gets her
    // own braking trail beneath her.
    race.marks = [];
    const pSeg = Math.floor(race.player.z / SEG_LEN) % n;
    // (v12: the run lengthens a breath at both ends — k 5..19, the
    // swing deepened to 0.92 — so the darker two-pass ribbons have
    // a longer unbroken trail to read on; same arc, same flank.)
    for (let k = 5; k <= 19; k += 1) {
      const xc = race.player.x - 0.92 * Math.pow((k - 5) / 14, 2);
      race.marks.push({ seg: (pSeg + k) % n, x: xc - 0.16 }, { seg: (pSeg + k) % n, x: xc + 0.16 });
    }
    const aheadCar = race.racers[2];
    if (aheadCar) {
      const aSeg = Math.floor(aheadCar.z / SEG_LEN) % n;
      for (let k = -5; k <= 0; k += 1) {
        race.marks.push({ seg: (aSeg + k + n) % n, x: aheadCar.x - 0.16 }, { seg: (aSeg + k + n) % n, x: aheadCar.x + 0.16 });
      }
    }
    // Tyre smoke at BOTH rear wheels: a young dense puff just born
    // at each contact patch and an older billow climbing off each
    // shoulder — growth and peak in the same frame, white (no burn).
    race.puffs = [
      { z: race.player.z - 24, x: race.player.x - 0.30, age: 0.10, life: 0.9, hero: true, burn: false, seed: 131 },
      { z: race.player.z - 60, x: race.player.x - 0.34, age: 0.34, life: 0.9, hero: true, burn: false, seed: 137 },
      { z: race.player.z - 24, x: race.player.x + 0.28, age: 0.16, life: 0.9, hero: true, burn: false, seed: 139 },
      { z: race.player.z - 66, x: race.player.x + 0.32, age: 0.42, life: 0.9, hero: true, burn: false, seed: 149 },
      { z: (rival.z - 40 + L) % L, x: rival.x - 0.14, age: 0.30, life: 0.9, hero: false, burn: false, seed: 151 },
    ];
    race.heroPalm = true;
    return { screen: 'race', race };
  }
  if (name === 'startline') {
    // The CIRCUIT frame (v10): the final lap, nineteen segments
    // short of the line — the checkered band across the asphalt
    // and the TIDEBREAK gantry beyond it both in frame, the
    // minimap's closed loop in the corner. Proof the track is a
    // circuit: the lap ends where it began.
    const race = createRace(TRACKS[0], 7, { raceIndex: 1 });
    race.phase = 'race';
    settle(race, 300, { throttle: true, brake: false, steer: 0, burn: false });
    const L = race.road.totalLength;
    race.player.lap = 3;
    // Nineteen segments short of the line: the checkered band sits
    // clear above the hero's roof in frame, and the gantry at
    // segment 2 (twenty-one out) falls inside its own scale gate.
    // (First staging sat thirteen out — the line hid behind the
    // car and the gantry never drew.)
    race.player.z = L - 19 * SEG_LEN;
    race.player.x = -0.10;
    race.player.speed = toUnits(163);
    race.heat = 58;
    race.burning = true;
    race.gateTime = 41;
    arrange(race, 1); // P2, chasing the leader home
    race.position = 2;
    race.fieldGap = 1.2;
    const leader = race.racers[1];
    leader.z = (race.player.z + 2600) % L;
    leader.x = 0.30;
    race.nearest = { racer: leader, gapSec: 0.6 };
    race.message = 'FINAL LAP — THE SEA IS AT THE GATE';
    race.messageTime = 999;
    race.marks = [];
    race.puffs = [
      { z: race.player.z - 30, x: race.player.x - 0.32, age: 0.16, life: 0.9, hero: true, burn: true, seed: 157 },
      { z: race.player.z - 74, x: race.player.x + 0.30, age: 0.26, life: 0.9, hero: true, burn: true, seed: 163 },
    ];
    race.heroPalm = true;
    return { screen: 'race', race };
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
  // The dossier pose (v3): the next rival runs big and close on the
  // hero's right shoulder, yawed toward the racing line, with steam at
  // her wheels and at the hero's — the moment the frame is about.
  nearest.z = (race.player.z + 1600) % race.road.totalLength;
  nearest.x = 0.78;
  nearest.yaw = 0.6;
  const second = race.racers[2];
  if (second) second.yaw = 0.35;
  // Staging trim (v7): the hero's puffs are staged YOUNGER than in
  // v6 (0.13 / 0.20 of age instead of 0.28 / 0.42), and Saskia's own
  // burst younger too (0.32 instead of 0.40). A puff's drawn size
  // grows with its age, and at v6's ages the right-hand burst had
  // billowed into a fog bank that swallowed Saskia whole. Young
  // puffs keep the burst at the hero's shoulders — present, growing,
  // but compact — while hers stays readable beside him. The live
  // steam system and the placement rule are untouched; only this
  // frame's staging changed.
  // Restage (v12): the fog over Saskia was never her own burst,
  // nor the hero's — three stagings chased the wrong clouds. The
  // true culprit, found by bisecting the frame puff by puff: this
  // shot was the ONLY one that PUSHED its staged puffs onto the
  // settle drive's leftovers instead of assigning the cast. A
  // rival's dying burst from the settle — near end-of-life, so at
  // its widest and faintest — sat close to the camera at the
  // road's right edge, exactly where she is posed, and veiled her
  // in every version since the pose was set. The cast is now
  // ASSIGNED like every other shot's: the settle's puffs are gone,
  // the hero's two burns stay as staged (the right one a touch
  // younger, 0.20 → 0.16), her own burst stays out, and she steps
  // right (0.58 → 0.78) into clean air. She reads clean through
  // the frame, plate to tyres. The live steam system is
  // untouched; only this frame's cast changed.
  // The settle drive's brake marks go too (the action frame's own
  // precedent): at the v12 ribbon darkness they read as debris
  // scattered mid-road, and this frame stages no braking trail.
  race.marks = [];
  race.puffs = [
    { z: race.player.z - 30, x: race.player.x - 0.34, age: 0.13, life: 0.9, hero: true, burn: false, seed: 31 },
    { z: race.player.z - 80, x: race.player.x + 0.30, age: 0.16, life: 0.9, hero: true, burn: false, seed: 47 },
  ];
  race.heroPalm = true; // v8: the staged foreground palm at the frame edge
  return { screen: 'race', race };
}
