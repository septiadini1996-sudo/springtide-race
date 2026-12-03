// The eighteen circuits of SPRINGTIDE, named for their shapes. Corner
// counts are the game's real counts and sum to 147. Sections are built
// deterministically from each circuit's seed: straights and corners whose
// total turning walks a closed loop, which is also how the almanac draws
// each circuit's shape.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildSections(seed, corners, totalSegs) {
  const rnd = mulberry32(seed);
  const sections = [];
  // Distribute the corners: corner sections of curve 2..5 (a few negative
  // for the kinked shapes), tuned so the walked outline nearly closes.
  let curveSum = 0;
  const cornerCurves = [];
  for (let i = 0; i < corners; i += 1) {
    let c = 2 + Math.floor(rnd() * 4); // 2..5
    if (rnd() < 0.18) c = -c;
    cornerCurves.push(c);
    curveSum += c;
  }
  // Spread the closing drift across corners so no single corner spikes
  // (sum ≈ 48 → the walked outline closes at 0.13 rad per unit).
  let drift = 48 - curveSum;
  let guard = 0;
  while (drift !== 0 && guard < 200) {
    const i = Math.floor(rnd() * cornerCurves.length);
    const step = Math.sign(drift);
    if (cornerCurves[i] + step >= -6 && cornerCurves[i] + step <= 7) {
      cornerCurves[i] += step;
      drift -= step;
    }
    guard += 1;
  }
  const per = Math.max(2, Math.floor(totalSegs / (corners + 1)));
  sections.push({ len: per, curve: 0, hill: 0 });
  cornerCurves.forEach((c, i) => {
    const clen = 2 + Math.floor(rnd() * 2);
    sections.push({ len: clen, curve: c, hill: Math.round((rnd() - 0.5) * 30) });
    const slen = Math.max(2, per - clen + Math.floor(rnd() * 2));
    if (i < cornerCurves.length - 1 || sections.length < corners + 1) {
      sections.push({ len: slen, curve: 0, hill: Math.round((rnd() - 0.5) * 20) });
    }
  });
  return sections;
}

const DEFS = [
  ['THE HOOK', 'LANTERN SPIRAL', 11, 50],
  ['THE SPIRAL', 'GALLEY REACH', 12, 53],
  ['THE EIGHT', 'FIGUREHEAD BAY', 10, 46],
  ['THE BAR', 'SANDBAR STRAIGHT', 8, 42],
  ['THE CLAW', 'CRAB POT TURN', 12, 51],
  ['THE RING', 'HARBOUR RING', 9, 45],
  ['THE STAIRS', 'PILOT STEPS', 5, 38],
  ['THE QUAY', 'NORTH QUAY', 5, 37],
  ['THE MAZE', 'OLD TOWN WARREN', 20, 67],
  ['THE SWEEP', 'GULL SWEEP', 9, 44],
  ['THE BANK', 'MUD BANK', 3, 34],
  ['THE NECK', 'BOTTLENECK', 7, 40],
  ['THE BEAN', 'KIDNEY COVE', 5, 38],
  ['THE SLIP', 'SLIPWAY', 6, 39],
  ['THE WINDLASS', 'ANCHOR TURN', 5, 38],
  ['THE PEANUT', 'SHELL FLAT', 4, 35],
  ['THE KEYHOLE', 'LOCK GATE', 7, 41],
  ['THE COMB', 'REEF TEETH', 9, 46],
];

export const TRACKS = DEFS.map(([name, place, corners, segs], i) => ({
  id: name.toLowerCase().replace(/[^a-z]+/g, '-'),
  name,
  place,
  corners,
  seed: 1000 + i * 137,
  sections: buildSections(1000 + i * 137, corners, segs),
}));

// The championship: three cups of four races over the first twelve
// circuits. A baron drives every third race; each cup final is race 4.
export const CUPS = [
  { name: 'SPRING TIDE CUP', races: [0, 1, 2, 3] },
  { name: 'GALE CUP', races: [4, 5, 6, 7] },
  { name: 'LANTERN CUP', races: [8, 9, 10, 11] },
];
export const BARON_RACES = { 2: 0, 5: 1, 8: 2, 11: 3 }; // raceIndex → BARONS index
