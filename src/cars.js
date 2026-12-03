// The eighteen cars of SPRINGTIDE, by silhouette. The player drives
// KESTREL. Every car has a real top speed; the seven rivals in each race
// are drawn from the twenty-four named drivers below.
export const CARS = [
  { name: 'KESTREL', color: '#F97A1E', topKmh: 186, shape: 0, player: true },
  { name: 'GULL', color: '#2E7CD6', topKmh: 184, shape: 1 },
  { name: 'SANDPIPER', color: '#1FA88C', topKmh: 182, shape: 2 },
  { name: 'CORMORANT', color: '#8E44AD', topKmh: 181, shape: 3 },
  { name: 'LUGGER', color: '#F5C61D', topKmh: 179, shape: 4 },
  { name: 'OYSTERBOX', color: '#33506E', topKmh: 178, shape: 5 },
  { name: 'PETREL', color: '#D98A94', topKmh: 176, shape: 1 },
  { name: 'BARGEMASTER', color: '#8A6A4A', topKmh: 175, shape: 6 },
  { name: 'DUNEFOX', color: '#E8C93B', topKmh: 173, shape: 7 },
  { name: 'LAMPREY', color: '#17B5A6', topKmh: 172, shape: 0 },
  { name: 'TINKER', color: '#E2483A', topKmh: 170, shape: 4 },
  { name: 'WHALEBACK', color: '#3E7CC4', topKmh: 169, shape: 1 },
  { name: 'GANNET', color: '#EDEAE0', topKmh: 167, shape: 3 },
  { name: 'CINDERCAT', color: '#2E3440', topKmh: 166, shape: 0 },
  { name: 'SKIMMER', color: '#7FC4BC', topKmh: 164, shape: 1 },
  { name: 'TERN', color: '#C9D6DE', topKmh: 163, shape: 3 },
  { name: 'MOORHEN', color: '#3E6B4F', topKmh: 161, shape: 5 },
  { name: 'PUFFIN', color: '#F96A1E', topKmh: 160, shape: 0 },
];

// The twenty-four rivals: named drivers with a temper each. The tactics
// line is what the HUD's rival card reads.
export const DRIVERS = [
  { name: 'IDA MARROW', car: 'CORMORANT', tactic: 'BRAKES LATE INTO T1', counter: 'LET IT RUN WIDE, CUT BACK' },
  { name: 'VESNA ORLO', car: 'KESTREL', tactic: 'BRAKES LATE INTO T1', counter: 'LET IT RUN WIDE, CUT BACK' },
  { name: 'TAMSIN QUAYLE', car: 'PETREL', tactic: 'GUARDS THE INSIDE', counter: 'FEINT OUT, DIVE IN' },
  { name: 'ANSEL ROOK', car: 'LUGGER', tactic: 'SLOW IN, FAST OUT', counter: 'CARRY SPEED PAST HIM' },
  { name: 'LUNE PETRAKIS', car: 'GULL', tactic: 'FEARLESS IN THE SPRAY', counter: 'MAKE HIM BRAKE FIRST' },
  { name: 'JORY PENHALLOW', car: 'SANDPIPER', tactic: 'HOLDS THE CAUSEWAY LINE', counter: 'PRESSURE THE OUTSIDE' },
  { name: 'BRAM HESKETH', car: 'BARGEMASTER', tactic: 'WIDE EVERYWHERE', counter: 'WAIT FOR THE GAP' },
  { name: 'CASS MERRIDEW', car: 'DUNEFOX', tactic: 'LAUNCHES OFF THE BUMPS', counter: 'STAY LOW, STAY LATE' },
  { name: 'RUFUS TERNWAY', car: 'LAMPREY', tactic: 'NEVER LIFTS', counter: 'LET THE TIDE TAKE HIM' },
  { name: 'MIRA SOLBERG', car: 'TERN', tactic: 'CLEAN IN THE WET', counter: 'BRAKE EARLIER THAN HER' },
  { name: 'OTTO LINDQVIST', car: 'OYSTERBOX', tactic: 'A WALL ON WHEELS', counter: 'BURN PAST IN ONE GO' },
  { name: 'PETRA VOSS', car: 'WHALEBACK', tactic: 'READS THE FLOOD FIRST', counter: 'FOLLOW, THEN SURPRISE' },
  { name: 'HUGO FENNER', car: 'GANNET', tactic: 'QUICK HANDS', counter: 'HOLD YOUR LINE' },
  { name: 'SANA IQBAL', car: 'SKIMMER', tactic: 'SLIPSTREAMS EVERYTHING', counter: 'BREAK THE TOW EARLY' },
  { name: 'TOMAS RHEE', car: 'CINDERCAT', tactic: 'DARK HORSE', counter: 'NEVER UNDERESTIMATE' },
  { name: 'ELIN AASKOV', car: 'MOORHEN', tactic: 'PATIENT TO A FAULT', counter: 'FORCE THE ERROR' },
  { name: 'MARCO DELUCA', car: 'PUFFIN', tactic: 'ALL NOISE, REAL PACE', counter: 'IGNORE THE SHOW' },
  { name: 'INGRID HALVORSEN', car: 'GULL', tactic: 'METRONOME LAPS', counter: 'BREAK HER RHYTHM' },
  { name: 'YUSUF ADEYEMI', car: 'PETREL', tactic: 'BRAVE ON THE CREST', counter: 'MAKE THE CREST YOURS' },
  { name: 'CLARA BEAUMONT', car: 'KESTREL', tactic: 'MIRRORS YOUR LINE', counter: 'CHANGE THE LINE' },
  { name: 'FINN O’CALLAGHAN', car: 'LUGGER', tactic: 'LAUGHS AT SQUALLS', counter: 'KEEP HIM IN THE SPRAY' },
  { name: 'ANNA KOWALSKA', car: 'TERN', tactic: 'PRECISE, ALWAYS', counter: 'BE PRECISE FIRST' },
  { name: 'LEO MARCHETTI', car: 'WHALEBACK', tactic: 'LATE BRAKER', counter: 'BRAKE LATER' },
  { name: 'NINA PETROVA', car: 'SANDPIPER', tactic: 'OWNS THE CAUSEWAY', counter: 'TAKE IT BACK' },
];

// The four tide barons, one per cup final, three phases each. A phase is a
// rule the sea drives by for one lap of the baron race.
export const BARONS = [
  { name: 'THE GALE WIDOW', phases: ['SPRAY WALL', 'SQUALL LINE', 'THE LONG CALM'], portrait: '#8E44AD' },
  { name: 'THE HARBOURMASTER', phases: ['GATE PROTOCOL', 'TWO-WAY TRAFFIC', 'LAST CROSSING'], portrait: '#33506E' },
  { name: 'THE DROWNED COACHMAN', phases: ['FOG BANK', 'HORSES OF SPRAY', 'THE QUIET MILE'], portrait: '#3E6B4F' },
  { name: 'THE LANTERN KEEPER', phases: ['FIRST LIGHT', 'THE GLASS SEA', 'LANTERNS OUT'], portrait: '#B44A52' },
];

// The 24 parts: four slots of six, earned by risk and results.
export const PART_SLOTS = ['TYRES', 'BRAKES', 'INTAKE', 'FINS'];
export const PARTS = [
  'STICKY CROWNS', 'CERAMIC DISCS', 'SNORKEL INTAKE', 'COPPER FINS',
  'GROOVED SLICKS', 'VENTED ROTORS', 'RAM SCOOP', 'TWIN KEELS',
  'TIDE COMPOUND', 'BRAIDED LINES', 'COLD AIR BOX', 'SIDE SKIRTS',
  'SPRAY TREADS', 'CARBON PADS', 'VELOCITY STACKS', 'REAR DIFFUSER',
  'BARON RUBBER', 'ENDURANCE CALIPERS', 'THE LONG INTAKE', 'GULL WINGS',
  'CHAMPION CROWNS', 'GOLD DISCS', 'STORM INTAKE', 'THE LAST FINS',
];
