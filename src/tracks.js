// The eighteen circuits of TIDEBREAK, named for their shapes. Corner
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
  ['THE LIGHTHOUSE', 'BEACON POINT', 11, 50],
  ['THE WHIRLPOOL', 'MAELSTROM REACH', 12, 53],
  ['THE INFINITY', 'PROW BAY', 10, 46],
  ['THE BREAKWATER', 'SHOAL STRAIGHT', 8, 42],
  ['THE PINCER', 'TRAP TURN', 12, 51],
  ['THE CIRCUIT', 'PORT RING', 9, 45],
  ['THE TERRACES', 'SIGNAL STEPS', 5, 38],
  ['THE PIER', 'NORTH PIER', 5, 37],
  ['THE LABYRINTH', 'FISHMARKET WARREN', 20, 67],
  ['THE SWOOP', 'SHINGLE SWEEP', 9, 44],
  ['THE SHOAL', 'MUD FLATS', 3, 34],
  ['THE THROAT', 'THE NARROWS', 7, 40],
  ['THE CRESCENT', 'CRESCENT COVE', 5, 38],
  ['THE SLIDE', 'BOAT SLIP', 6, 39],
  ['THE CAPSTAN', 'ANCHOR BEND', 5, 38],
  ['THE COCKLE', 'COCKLE FLAT', 4, 35],
  ['THE LOCK', 'CANAL GATE', 7, 41],
  ['THE RAKE', 'CORAL TEETH', 9, 46],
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
  { name: 'FIRST LIGHT CUP', races: [0, 1, 2, 3] },
  { name: 'HIGH WATER CUP', races: [4, 5, 6, 7] },
  { name: 'LAST CROSSING CUP', races: [8, 9, 10, 11] },
];
export const BARON_RACES = { 2: 0, 5: 1, 8: 2, 11: 3 }; // raceIndex → BARONS index
