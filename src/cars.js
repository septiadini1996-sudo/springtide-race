// The eighteen cars of TIDEBREAK, by silhouette. The player drives
// MAKO. Every car has a real top speed; the seven rivals in each race
// are drawn from the twenty-four named drivers below.
export const CARS = [
  { name: 'MAKO', color: '#F97A1E', topKmh: 186, shape: 0, player: true },
  { name: 'MANTA', color: '#2E7CD6', topKmh: 184, shape: 1 },
  { name: 'ORCA', color: '#1FA88C', topKmh: 182, shape: 2 },
  { name: 'COBIA', color: '#8E44AD', topKmh: 181, shape: 3 },
  { name: 'TARPON', color: '#F5C61D', topKmh: 179, shape: 4 },
  { name: 'WAHOO', color: '#33506E', topKmh: 178, shape: 5 },
  { name: 'BONITO', color: '#D98A94', topKmh: 176, shape: 1 },
  { name: 'MARLIN', color: '#8A6A4A', topKmh: 175, shape: 6 },
  { name: 'SAILFISH', color: '#E8C93B', topKmh: 173, shape: 7 },
  { name: 'STINGRAY', color: '#17B5A6', topKmh: 172, shape: 0 },
  { name: 'BARRACUDA', color: '#E2483A', topKmh: 170, shape: 4 },
  { name: 'HAMMERHEAD', color: '#3E7CC4', topKmh: 169, shape: 1 },
  { name: 'PERMIT', color: '#EDEAE0', topKmh: 167, shape: 3 },
  { name: 'SNAPPER', color: '#2E3440', topKmh: 166, shape: 0 },
  { name: 'GROUPER', color: '#7FC4BC', topKmh: 164, shape: 1 },
  { name: 'TREVALLY', color: '#C9D6DE', topKmh: 163, shape: 3 },
  { name: 'DORADO', color: '#3E6B4F', topKmh: 161, shape: 5 },
  { name: 'CUTLASS', color: '#F96A1E', topKmh: 160, shape: 0 },
];

// The twenty-four rivals: named drivers with a temper each. The tactics
// line is what the HUD's rival card reads.
export const DRIVERS = [
  { name: 'NARA VOSS', car: 'COBIA', tactic: 'BRAKES AT THE LAST MARKER', counter: 'LET HER RUN DEEP, CROSS BACK UNDER' },
  { name: 'SASKIA RENN', car: 'MAKO', tactic: 'BRAKES AT THE LAST MARKER', counter: 'LET HER RUN DEEP, CROSS BACK UNDER' },
  { name: 'MIRA SOLENNE', car: 'BONITO', tactic: 'DEFENDS THE APEX', counter: 'SHOW A WHEEL, THEN DIVE' },
  { name: 'DORIAN KETT', car: 'TARPON', tactic: 'SLOW IN, FLIES OUT', counter: 'CARRY MORE SPEED THROUGH' },
  { name: 'INES CALDERA', car: 'MANTA', tactic: 'FEARLESS IN THE RAIN', counter: 'MAKE HER BRAKE FIRST' },
  { name: 'KASPAR WEIL', car: 'ORCA', tactic: 'OWNS THE MIDDLE OF THE ROAD', counter: 'FORCE A WIDE ENTRY' },
  { name: 'SILAS BRANDT', car: 'MARLIN', tactic: 'RUNS WIDE EVERYWHERE', counter: 'POUNCE WHEN THE GAP OPENS' },
  { name: 'FREYA LUND', car: 'SAILFISH', tactic: 'LAUNCHES OFF THE BUMPS', counter: 'STAY LOW, BRAKE LATE' },
  { name: 'OMAR HADDAD', car: 'STINGRAY', tactic: 'NEVER LIFTS', counter: 'LET THE TIDE DO THE WORK' },
  { name: 'LIV ANDERSEN', car: 'TREVALLY', tactic: 'CLEAN IN THE WET', counter: 'BRAKE A BREATH EARLIER' },
  { name: 'HUGO MARLOWE', car: 'WAHOO', tactic: 'A WALL ON WHEELS', counter: 'ONE BURN, STRAIGHT PAST' },
  { name: 'ANAIS FOURNIER', car: 'HAMMERHEAD', tactic: 'READS THE FLOOD FIRST', counter: 'SHADOW HER, THEN STRIKE' },
  { name: 'DARIO FONTANA', car: 'PERMIT', tactic: 'FAST HANDS, FASTER FEET', counter: 'DON’T GET DRAWN IN' },
  { name: 'RUTH OKONKWO', car: 'GROUPER', tactic: 'SLIPSTREAMS EVERYTHING', counter: 'SHAKE THE TOW BEFORE THE BEND' },
  { name: 'JONAH PREECE', car: 'SNAPPER', tactic: 'THE QUIET THREAT', counter: 'NEVER WRITE HIM OFF' },
  { name: 'NINA KOVAC', car: 'DORADO', tactic: 'PATIENT TO A FAULT', counter: 'FORCE THE MISTAKE' },
  { name: 'ELIO FERRARO', car: 'CUTLASS', tactic: 'ALL NOISE, REAL PACE', counter: 'TUNE OUT THE THEATRE' },
  { name: 'MAIA SORENSEN', car: 'MANTA', tactic: 'METRONOME LAPS', counter: 'RUIN THE RHYTHM' },
  { name: 'VICTOR ANAND', car: 'BONITO', tactic: 'BRAVE ON THE CREST', counter: 'OWN THE CREST FIRST' },
  { name: 'LENA FISCHER', car: 'MAKO', tactic: 'MIRRORS YOUR LINE', counter: 'SWITCH LINES MID-CORNER' },
  { name: 'RUBEN CASTELLANO', car: 'TARPON', tactic: 'LAUGHS AT THE RAIN', counter: 'KEEP HIM IN THE RAIN' },
  { name: 'ZOFIA NOWAK', car: 'TREVALLY', tactic: 'PRECISE, ALWAYS', counter: 'BE SHARPER FIRST' },
  { name: 'MATTEO RICCI', car: 'HAMMERHEAD', tactic: 'LATE BRAKER', counter: 'OUTBRAKE HIM AT THE MARKER' },
  { name: 'KATYA SORINA', car: 'ORCA', tactic: 'OWNS THE CAUSEWAY', counter: 'RECLAIM THE ROAD' },
];

// ---------------------------------------------------------------------------
// RIVAL AI (v11, Cio's driving-realism order): every driver runs the
// same racing ALGORITHM — read the road ahead, brake for curvature,
// take the racing line, follow, overtake, defend — but never the
// same NUMBERS. Each driver's dossier tactic is a parameter set:
//
//   pace    multiplier on the car's skill top speed
//   corner  multiplier on the corner speed limit (nerve through bends)
//   look    braking lookahead, segments (short = brakes late)
//   shed    speed units shed per segment of corner approach — the
//           braking zone's shape (high = carries speed deep, sheds
//           it fast and late; low = eases off far out)
//   decel   max braking rate, units/s^2 (reactions: check-ups, flood)
//   accel   max acceleration rate, units/s^2 (launches out of corners)
//   steer   lateral speed toward the chosen line, x-units/s
//   aggro   0..1 — how eagerly a gap is attacked / a pass is finished
//   follow  following gap behind a car ahead, world units, when no
//           pass is on (small = sits on the car's tail)
//   lineIn  apex target in a corner, x (inside = -sign(curve)*lineIn)
//   lineOut wide-entry target before a corner, x
//   home    preferred lateral home on a straight
//   defend  0..1 — shades toward a faster follower to close the door
//   wet     km/h added back to the flood cap (rain craft)
//   floodLook  segments of flood lookahead (reads the water early)
//   wander  residual lateral wander (the metronomes have none)
//   mirror  special: shadows the player's own line (Lena Fischer)
//
// The physics reads these in stepRace; the separation system then
// guarantees no two cars ever occupy the same road, whatever the
// parameters ask for.
const AI_BASE = {
  pace: 1, corner: 1, look: 11, shed: 16, decel: 130, accel: 125, steer: 0.85,
  aggro: 0.5, follow: 430, lineIn: 0.42, lineOut: 0.4, home: 0,
  defend: 0, wet: 0, floodLook: 3, wander: 0.02, mirror: false,
};
const AI_ARCHETYPES = {
  // Brakes at the last marker: short lookahead, huge decel, sits close.
  lateBrake: { look: 8, shed: 30, decel: 188, corner: 1.03, aggro: 0.75, follow: 380, accel: 140 },
  // Defends the apex: owns the inside line, closes the door.
  defender: { defend: 0.9, lineIn: 0.56, shed: 18, aggro: 0.55, follow: 460, steer: 0.95, decel: 140 },
  // Slow in, flies out: gives the corner away, wins it back on exit.
  slowInFastOut: { corner: 0.93, accel: 178, look: 13, shed: 12, decel: 118, follow: 470 },
  // Rain craft: the flood cap barely bites; corners stay brave when wet.
  rainmaster: { wet: 14, floodLook: 5, corner: 1.01, look: 12, shed: 17, decel: 138 },
  // Reads the flood first: brakes for water long before it arrives.
  floodReader: { wet: 10, floodLook: 7, look: 13, shed: 14, decel: 132, aggro: 0.55 },
  // Owns the middle: lives at x=0, wide shadow, hard to move.
  midfield: { home: 0, defend: 0.65, lineIn: 0.3, shed: 15, follow: 470, accel: 112, steer: 0.78 },
  // A wall on wheels: the heaviest defence, the slowest launch.
  wall: { home: 0, defend: 1, accel: 96, corner: 0.97, shed: 13, follow: 520, steer: 0.7, decel: 122 },
  // Runs wide everywhere: barely visits the apex, swings the long way.
  wide: { lineIn: 0.12, lineOut: 0.78, home: 0.3, corner: 0.96, shed: 14, follow: 480 },
  // Launches off the bumps: all exit speed.
  launcher: { accel: 186, corner: 0.98, shed: 18, aggro: 0.7, decel: 136, follow: 410 },
  // Never lifts: the latest, hardest braker in the field.
  neverLift: { corner: 1.07, look: 7, shed: 34, decel: 178, aggro: 0.95, follow: 335, accel: 150 },
  // Fast hands: steering speed is the weapon.
  quickHands: { steer: 1.28, accel: 162, shed: 22, aggro: 0.8, decel: 148, follow: 395 },
  // Slipstreams everything: lives in the tow, pops out late.
  slipstreamer: { follow: 262, shed: 20, aggro: 0.9, accel: 152, corner: 1.01, decel: 142 },
  // Patient: long gaps, no risks, pace that never fades.
  patient: { aggro: 0.3, follow: 640, corner: 1.02, look: 13, shed: 10, decel: 124, accel: 122 },
  // All noise, real pace: theatrical lines, genuine speed.
  flamboyant: { aggro: 0.85, wander: 0.06, accel: 156, shed: 21, corner: 1.01, follow: 390 },
  // Metronome: zero wander, identical braking every lap.
  metronome: { wander: 0, decel: 136, accel: 130, look: 12, shed: 15, corner: 1, follow: 445 },
  // Brave on the crest: carries speed where others hesitate.
  crestBrave: { corner: 1.04, shed: 20, aggro: 0.65, decel: 146, follow: 405 },
  // Mirrors your line: her target x is YOUR x, a breath behind.
  mirrorLine: { mirror: true, aggro: 0.6, follow: 400, shed: 19, steer: 1.1, decel: 140 },
  // Owns the causeway: middle home, measured defence, full pace.
  causeway: { home: 0, defend: 0.5, corner: 1.01, pace: 1.005, shed: 16, follow: 450 },
};

export const DRIVER_AI = {
  'NARA VOSS': { ...AI_BASE, ...AI_ARCHETYPES.lateBrake },
  'SASKIA RENN': { ...AI_BASE, ...AI_ARCHETYPES.lateBrake, aggro: 0.82, follow: 362 },
  'MIRA SOLENNE': { ...AI_BASE, ...AI_ARCHETYPES.defender },
  'DORIAN KETT': { ...AI_BASE, ...AI_ARCHETYPES.slowInFastOut },
  'INES CALDERA': { ...AI_BASE, ...AI_ARCHETYPES.rainmaster },
  'KASPAR WEIL': { ...AI_BASE, ...AI_ARCHETYPES.midfield },
  'SILAS BRANDT': { ...AI_BASE, ...AI_ARCHETYPES.wide },
  'FREYA LUND': { ...AI_BASE, ...AI_ARCHETYPES.launcher },
  'OMAR HADDAD': { ...AI_BASE, ...AI_ARCHETYPES.neverLift },
  'LIV ANDERSEN': { ...AI_BASE, ...AI_ARCHETYPES.rainmaster, aggro: 0.38, wander: 0.008 },
  'HUGO MARLOWE': { ...AI_BASE, ...AI_ARCHETYPES.wall },
  'ANAIS FOURNIER': { ...AI_BASE, ...AI_ARCHETYPES.floodReader },
  'DARIO FONTANA': { ...AI_BASE, ...AI_ARCHETYPES.quickHands },
  'RUTH OKONKWO': { ...AI_BASE, ...AI_ARCHETYPES.slipstreamer },
  'JONAH PREECE': { ...AI_BASE, ...AI_ARCHETYPES.patient },
  'NINA KOVAC': { ...AI_BASE, ...AI_ARCHETYPES.patient, aggro: 0.2, follow: 705, corner: 1 },
  'ELIO FERRARO': { ...AI_BASE, ...AI_ARCHETYPES.flamboyant },
  'MAIA SORENSEN': { ...AI_BASE, ...AI_ARCHETYPES.metronome },
  'VICTOR ANAND': { ...AI_BASE, ...AI_ARCHETYPES.crestBrave },
  'LENA FISCHER': { ...AI_BASE, ...AI_ARCHETYPES.mirrorLine },
  'RUBEN CASTELLANO': { ...AI_BASE, ...AI_ARCHETYPES.rainmaster, aggro: 0.72, wet: 12 },
  'ZOFIA NOWAK': { ...AI_BASE, ...AI_ARCHETYPES.metronome, lineIn: 0.52, steer: 1.06 },
  'MATTEO RICCI': { ...AI_BASE, ...AI_ARCHETYPES.lateBrake, decel: 180, aggro: 0.68 },
  'KATYA SORINA': { ...AI_BASE, ...AI_ARCHETYPES.causeway },
};

/** The parameters a named driver races with (balanced set as fallback). */
export function aiForDriver(name) {
  return DRIVER_AI[name] ?? AI_BASE;
}

/** The baron's own hand: late, hard, and it defends what it takes. */
export const BARON_AI = {
  ...AI_BASE, aggro: 0.8, corner: 1.03, look: 9, shed: 24, decel: 162, accel: 150,
  follow: 360, lineIn: 0.5, defend: 0.4, steer: 1, wet: 6, wander: 0,
};

// The four tide barons, one per cup final, three phases each. A phase is a
// rule the sea drives by for one lap of the baron race.
export const BARONS = [
  { name: 'THE STORM MOTHER', phases: ['WHITEOUT WALL', 'CROSSWIND LASH', 'THE FLAT CALM'], portrait: '#8E44AD' },
  { name: 'THE TIDE WARDEN', phases: ['DOUBLE CLOCK', 'AGAINST THE FLOW', 'THE LAST FERRY'], portrait: '#33506E' },
  { name: 'THE SUNKEN FERRYMAN', phases: ['SEA FOG', 'BREAKING FOAM', 'THE STILL MILE'], portrait: '#3E6B4F' },
  { name: 'THE FOG KEEPER', phases: ['DAWN PATROL', 'THE MIRROR SEA', 'LIGHTS OUT'], portrait: '#B44A52' },
];

// The 24 parts: four slots of six, earned by risk and results.
export const PART_SLOTS = ['TYRES', 'BRAKES', 'INTAKE', 'FINS'];
export const PARTS = [
  'GLUE TREADS', 'DRILLED ROTORS', 'FORCED AIRBOX', 'KEEL BLADES',
  'RIBBED SLICKS', 'BRAIDED HOSES', 'TWIN SNORKELS', 'SIDE BLADES',
  'SALT COMPOUND', 'RACE PADS', 'VELOCITY HORNS', 'FULL DIFFUSER',
  'AQUA TREADS', 'FERROUS PADS', 'PRESSURE STACK', 'WIDE SKIRTS',
  'STORM RUBBER', 'ENDURO BRAKES', 'THE TALL INTAKE', 'SPOILER LIPS',
  'VICTORY TREADS', 'ALLOY ROTORS', 'CYCLONE INTAKE', 'THE FINAL KEEL',
];
