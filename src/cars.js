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
