// SPRINGTIDE — a causeway racing game. Configuration and THE LOCKED
// PALETTE (Cio, 3 Dec 2026: from today onward we stay consistent with
// these colours): deep navy panels, azure sky, cyan sea, vivid gold.
export const VIEW = { width: 1280, height: 800 };
export const SEG_LEN = 200; // world units per road segment
export const STEP = 1 / 120; // physics step, seconds
export const LAPS = 3;
export const FIELD = 8; // cars on the road in one race: you + 7 rivals

export const PALETTE = {
  navy: '#0A2E5C',
  navyDeep: '#06254E',
  cream: '#FFF3D6',
  paper: '#F7F1DF',
  gold: '#F5C61D',
  teal: '#19B5E6',
  chip: '#015590',
  ink: '#0E2A4E',
  red: '#E2483A',
  maroon: '#0B2C5C',
  rose: '#2E7CD6',
};

// The typefaces of the reference frames, bundled locally in fonts/:
// Barlow Condensed for headlines, numbers and labels; Barlow Semi
// Condensed for small text; Playfair Display Bold Italic for driver
// names on the results screen.
export const FONT = "'Barlow Condensed', 'Arial Narrow', sans-serif";
export const FONT_BODY = "'Barlow Semi Condensed', 'Arial Narrow', sans-serif";
export const FONT_SERIF = "'Playfair Display', Georgia, serif";
