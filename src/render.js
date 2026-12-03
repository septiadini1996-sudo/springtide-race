// TIDEBREAK rendering: flat shapes, bold colours, no gradients except the
// sky. A causeway between two seas, flat buildings, red-and-white posts,
// and low wide cars with slatted rears — drawn entirely in code.
import { VIEW, SEG_LEN } from './config.js';
import { isFlooded } from './physics.js';

const HORIZON = 272;

function hash01(n) {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
}

/** Lighten (f > 0) or darken (f < 0) a hex colour toward white/black. */
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255;
  let g = (n >> 8) & 255;
  let b = n & 255;
  if (f >= 0) { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
  else { r *= 1 + f; g *= 1 + f; b *= 1 + f; }
  return `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
}

/** Rich paint tone (v12): like shade(), but the lightening runs
 * through HSL — lightness rises while SATURATION is held (and
 * slightly boosted), so a lit panel stays the car's own vivid hue
 * instead of washing toward white. shade()'s white-ward mix was
 * the chalk in the v11 hero: #F97A1E lightened 0.35 landed at a
 * pale peach (251,169,109); through HSL it lands at a saturated
 * amber in the same family. Shadows multiply down as before, with
 * a touch of extra saturation pooled in them. */
function richTone(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  let l = (mx + mn) / 2;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    if (mx === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (mx === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  if (f >= 0) {
    l += (1 - l) * f * 0.82;
    s = Math.min(1, s * (1 + 0.30 * f));
  } else {
    l *= 1 + f;
    s = Math.min(1, s * (1 - 0.35 * f));
  }
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h * 6) % 2) - 1));
  const m = l - c / 2;
  let rr = 0; let gg = 0; let bb = 0;
  if (h < 1 / 6) { rr = c; gg = x; }
  else if (h < 2 / 6) { rr = x; gg = c; }
  else if (h < 3 / 6) { gg = c; bb = x; }
  else if (h < 4 / 6) { gg = x; bb = c; }
  else if (h < 5 / 6) { rr = x; bb = c; }
  else { rr = c; bb = x; }
  return `rgb(${Math.round((rr + m) * 255)},${Math.round((gg + m) * 255)},${Math.round((bb + m) * 255)})`;
}

/** The road's tone at one segment (v10, Cio's silk order): two
 * slow waves and a whisper of hash, interpolated between two close
 * blues of the locked road family (#6486AC). Adjacent strips never
 * differ by more than a percent or two, so the surface reads as ONE
 * continuous sheet with broad tonal drift — the v9 two-colour
 * alternation, though subtle, still stepped strip to strip, and at
 * judging size a step is a band. */
function roadTone(idx) {
  const t = 0.5
    + 0.30 * Math.sin(idx * 0.055)
    + 0.14 * Math.sin(idx * 0.013 + 1.7)
    + 0.10 * (hash01(idx * 3.71) - 0.5);
  const k = Math.max(0, Math.min(1, t));
  const r = Math.round(97 + (108 - 97) * k);
  const g = Math.round(131 + (142 - 131) * k);
  const b = Math.round(169 + (180 - 169) * k);
  return `rgb(${r},${g},${b})`;
}

/** The v8 car system — built by the MEASUREMENT-SHEET method (Luna's,
 * adopted 3 Dec 2026): proportions are numbers measured from the
 * reference frame and its tight hero crop, the view is REAR
 * THREE-QUARTER (rear face + the near flank, offset vanishing), and
 * the SILHOUETTE GATE comes before any detail: every model must read
 * as a sports car in pure black before it earns colour.
 *
 * The crop is the primary spec where it disagrees with the sheet:
 * glass ≈ 62% of body width (a trapezoid, top edge just under the
 * roof panel), the GT wing ≈ 103% of body width (slightly PROUD,
 * dark bronze, angled endplates, two pylons), each light cluster
 * ≈ 29% of body width under the wing, the diffuser ≈ 82%, a small
 * round badge centred between the clusters, and SIDE MIRRORS on
 * short stalks at the glass's lower corners. Silhouette ≈ 0.60 ×
 * width; wheel diameter ≈ 26% of body width, drawn as perspective
 * ELLIPSES (the near wheel larger and more open), outer faces flush
 * to ≈2% proud of the body's widest line.
 *
 * DIFFERENTIATED MODELS (Cio, 19:29): no two of the eighteen cars
 * share the same roofline + wing + light-signature combination —
 * any two models differ in at least two of the three. Rooflines:
 * FB fastback, NB notchback, WG wedge, RD round/retro, TG targa.
 * Wings: GT tall proud wing, DK ducktail lip, LW low spoiler, NN
 * none. Lights: TW twin clusters, BAR full-width bar, RND round
 * lamps, QUAD four dots. Stances (muscle / standard / exotic /
 * compact) tune the height ratio and wheel size on top. */
const CAR_MODELS = {
  MAKO: { roof: 'FB', wing: 'GT', lights: 'TW', stance: 'muscle' },
  MANTA: { roof: 'FB', wing: 'DK', lights: 'BAR', stance: 'standard' },
  ORCA: { roof: 'NB', wing: 'LW', lights: 'TW', stance: 'standard' },
  COBIA: { roof: 'WG', wing: 'GT', lights: 'BAR', stance: 'standard' },
  TARPON: { roof: 'RD', wing: 'NN', lights: 'RND', stance: 'compact' },
  WAHOO: { roof: 'NB', wing: 'GT', lights: 'RND', stance: 'muscle' },
  BONITO: { roof: 'FB', wing: 'LW', lights: 'RND', stance: 'standard' },
  MARLIN: { roof: 'WG', wing: 'NN', lights: 'TW', stance: 'exotic' },
  SAILFISH: { roof: 'WG', wing: 'DK', lights: 'RND', stance: 'exotic' },
  STINGRAY: { roof: 'FB', wing: 'NN', lights: 'QUAD', stance: 'standard' },
  BARRACUDA: { roof: 'RD', wing: 'DK', lights: 'TW', stance: 'muscle' },
  HAMMERHEAD: { roof: 'TG', wing: 'LW', lights: 'BAR', stance: 'standard' },
  PERMIT: { roof: 'WG', wing: 'LW', lights: 'QUAD', stance: 'standard' },
  SNAPPER: { roof: 'NB', wing: 'DK', lights: 'QUAD', stance: 'standard' },
  GROUPER: { roof: 'TG', wing: 'DK', lights: 'TW', stance: 'standard' },
  TREVALLY: { roof: 'NB', wing: 'NN', lights: 'BAR', stance: 'standard' },
  DORADO: { roof: 'RD', wing: 'GT', lights: 'QUAD', stance: 'standard' },
  CUTLASS: { roof: 'RD', wing: 'LW', lights: 'BAR', stance: 'compact' },
};
/* v9 CORRECTIONS (Cio, 19:57 — from her reading of the wide
 * reference crop at game scale): (1) the camera sits slightly
 * ABOVE — the roof and the rear deck are visible lit TOP SURFACES,
 * not thin bands; (2) the height lives in the GLASS — the glass +
 * roof zone takes a taller share and the orange rear panel below
 * it shrinks to a short band over the diffuser; (3) the wheels are
 * SMALL AND TUCKED — ≈19% of body width (was ≈27%), their top
 * ≈40% hidden behind the fenders, outer faces INSIDE the haunch
 * line; (4) the body is widest AT THE HAUNCHES (light height) and
 * tucks INWARD below them toward a narrower diffuser. The numbers
 * below carry corrections 2–4; the surfaces carry correction 1. */
const CAR_STANCES = {
  muscle: { hRatio: 0.56, dNear: 0.20, dFar: 0.185 },
  standard: { hRatio: 0.545, dNear: 0.195, dFar: 0.18 },
  exotic: { hRatio: 0.50, dNear: 0.20, dFar: 0.185 },
  compact: { hRatio: 0.575, dNear: 0.19, dFar: 0.175 },
};
function carModel(name) { return CAR_MODELS[name] ?? CAR_MODELS.MAKO; }
function carHRatio(name) { return CAR_STANCES[carModel(name).stance].hRatio; }

/** The measured geometry of one car: every landmark the silhouette,
 * the colour drawer and the verification pass share. Coordinates are
 * fractions — x of the total width w (outer tyre to outer tyre),
 * y of the silhouette height h, from the roof line down. The view is
 * rear three-quarter from the near (left) side: the roof and glass
 * sit offset toward the far side, the near wheel is the larger. */
function carGeom(cx, baseY, w, model) {
  const st = CAR_STANCES[model.stance];
  const h = w * st.hRatio;
  const y0 = baseY - h;
  const X = (fx) => cx + fx * w;
  const Y = (fy) => y0 + fy * h;
  const dN = st.dNear * w;
  const dF = st.dFar * w;
  // Arch cutouts (v9): the fender now SWALLOWS the tyre's top —
  // the arch crown sits at 60% of the wheel's height, so the top
  // ≈40% of each wheel hides behind the body and only air crescents
  // remain at the arch shoulders. (v8 left the crown above the tyre
  // top, and the full paddle ellipse showed.) The arch FEET reach
  // down to 0.955 — bumper material wraps beside the tyre almost
  // to the sill; the first v9 sheet left the feet at 0.84 and the
  // tyres dangled below the body like legs. Wheel centres sit at
  // −0.420 / +0.428 so both outer faces stay INSIDE the haunch
  // line (near −0.486, far +0.478) on every stance.
  const archFeet = 0.955;
  const apexN = 1 - (dN / h) * 0.6;
  const apexF = 1 - (dF / h) * 0.6;
  return {
    h, y0, X, Y, w,
    wheels: {
      near: { x: X(-0.420), y: baseY - dN / 2, rx: dN * 0.26, ry: dN / 2, d: dN },
      far: { x: X(0.428), y: baseY - dF / 2, rx: dF * 0.235, ry: dF / 2, d: dF },
    },
    arch: {
      feet: archFeet,
      nearCtrlY: Y(2 * apexN - archFeet),
      farCtrlY: Y(2 * apexF - archFeet),
    },
    haunch: model.roof === 'WG' ? { far: [0.490, 0.56], near: [-0.495, 0.545] }
      : model.roof === 'RD' ? { far: [0.472, 0.55], near: [-0.480, 0.535] }
        : { far: [0.478, 0.545], near: [-0.486, 0.53] },
    mirrorBase: {
      FB: [[-0.305, 0.390], [0.322, 0.386]],
      NB: [[-0.252, 0.378], [0.264, 0.375]],
      WG: [[-0.242, 0.382], [0.298, 0.378]],
      RD: [[-0.242, 0.386], [0.252, 0.383]],
      TG: [[-0.260, 0.300], [0.290, 0.305]],
    }[model.roof],
  };
}

/** The body outline: one continuous path — crown, far shoulder,
 * haunch, an arch cut over the far wheel, the diffuser's bottom
 * edge, an arch cut over the near wheel, the near flank home. The
 * arch cuts are real: blackened, the silhouette shows air between
 * tyre and fender. The top third is per-roofline. */
function carBodyPath(ctx, cx, baseY, w, model) {
  const g = carGeom(cx, baseY, w, model);
  const { X, Y } = g;
  const [fhx, fhy] = g.haunch.far;
  const [nhx, nhy] = g.haunch.near;
  ctx.beginPath();
  // -- The top, per roofline: a GREENHOUSE narrower than the body —
  // a flat crown, near-vertical glass sides — then a shoulder flare
  // out to the haunches. (Gate lesson, first sheet: a crown that
  // balloons straight into the haunches reads as an egg, not a car.)
  if (model.roof === 'FB') {
    ctx.moveTo(X(-0.20), Y(0.032));
    ctx.quadraticCurveTo(X(0.015), Y(-0.008), X(0.24), Y(0.038));
    ctx.bezierCurveTo(X(0.285), Y(0.14), X(0.305), Y(0.26), X(0.318), Y(0.395));
    ctx.bezierCurveTo(X(0.395), Y(0.44), X(0.455), Y(0.475), X(fhx), Y(fhy));
  } else if (model.roof === 'NB') {
    ctx.moveTo(X(-0.215), Y(0.03));
    ctx.quadraticCurveTo(X(0.005), Y(-0.002), X(0.232), Y(0.034));
    ctx.bezierCurveTo(X(0.252), Y(0.13), X(0.260), Y(0.26), X(0.268), Y(0.395));
    ctx.quadraticCurveTo(X(0.315), Y(0.362), X(0.368), Y(0.378));
    ctx.bezierCurveTo(X(0.425), Y(0.43), X(0.462), Y(0.475), X(fhx), Y(fhy));
  } else if (model.roof === 'WG') {
    ctx.moveTo(X(-0.155), Y(0.065));
    ctx.quadraticCurveTo(X(0.03), Y(0.01), X(0.225), Y(0.07));
    ctx.bezierCurveTo(X(0.268), Y(0.17), X(0.290), Y(0.28), X(0.303), Y(0.398));
    ctx.bezierCurveTo(X(0.375), Y(0.435), X(0.445), Y(0.50), X(fhx), Y(fhy));
  } else if (model.roof === 'RD') {
    ctx.moveTo(X(-0.215), Y(0.075));
    ctx.bezierCurveTo(X(-0.11), Y(-0.015), X(0.10), Y(-0.015), X(0.228), Y(0.075));
    ctx.bezierCurveTo(X(0.268), Y(0.17), X(0.274), Y(0.28), X(0.272), Y(0.398));
    ctx.bezierCurveTo(X(0.375), Y(0.43), X(0.44), Y(0.485), X(fhx), Y(fhy));
  } else { // TG — the body's top is the deck line; the hoop is separate.
    ctx.moveTo(X(-0.30), Y(0.295));
    ctx.quadraticCurveTo(X(0.02), Y(0.275), X(0.33), Y(0.305));
    ctx.bezierCurveTo(X(0.385), Y(0.375), X(0.435), Y(0.46), X(fhx), Y(fhy));
  }
  // -- Far flank (v9): from the haunch — the body's widest line,
  // at light height — the flank curves INWARD as it falls, so the
  // lower body tucks toward the narrower diffuser instead of
  // dropping as a slab. Then the arch cut over the far wheel, the
  // diffuser's bottom edge, the arch cut over the near wheel, and
  // up the near flank (tucked the same way) home.
  ctx.bezierCurveTo(X(0.468), Y(0.68), X(0.448), Y(0.84), X(0.440), Y(g.arch.feet));
  ctx.quadraticCurveTo(X(0.428), g.arch.farCtrlY, X(0.350), Y(0.95));
  ctx.quadraticCurveTo(X(0.342), Y(0.962), X(0.30), Y(0.968));
  ctx.quadraticCurveTo(X(0), Y(0.982), X(-0.30), Y(0.968));
  ctx.quadraticCurveTo(X(-0.335), Y(0.962), X(-0.342), Y(0.95));
  ctx.quadraticCurveTo(X(-0.412), g.arch.nearCtrlY, X(-0.440), Y(g.arch.feet));
  ctx.bezierCurveTo(X(-0.450), Y(0.82), X(-0.470), Y(0.66), X(nhx), Y(nhy));
  // -- The top's near side home, per roofline.
  if (model.roof === 'FB') {
    ctx.bezierCurveTo(X(-0.46), Y(0.465), X(-0.40), Y(0.43), X(-0.305), Y(0.398));
    ctx.bezierCurveTo(X(-0.295), Y(0.26), X(-0.262), Y(0.13), X(-0.20), Y(0.032));
  } else if (model.roof === 'NB') {
    ctx.bezierCurveTo(X(-0.462), Y(0.47), X(-0.42), Y(0.43), X(-0.355), Y(0.395));
    ctx.quadraticCurveTo(X(-0.305), Y(0.40), X(-0.270), Y(0.398));
    ctx.bezierCurveTo(X(-0.264), Y(0.25), X(-0.24), Y(0.12), X(-0.215), Y(0.03));
  } else if (model.roof === 'WG') {
    ctx.bezierCurveTo(X(-0.452), Y(0.49), X(-0.385), Y(0.44), X(-0.258), Y(0.398));
    ctx.bezierCurveTo(X(-0.228), Y(0.26), X(-0.185), Y(0.14), X(-0.155), Y(0.065));
  } else if (model.roof === 'RD') {
    ctx.bezierCurveTo(X(-0.435), Y(0.48), X(-0.372), Y(0.44), X(-0.266), Y(0.40));
    ctx.bezierCurveTo(X(-0.258), Y(0.27), X(-0.238), Y(0.15), X(-0.215), Y(0.075));
  } else { // TG
    ctx.bezierCurveTo(X(-0.44), Y(0.45), X(-0.385), Y(0.375), X(-0.30), Y(0.295));
  }
  ctx.closePath();
}

/** The glasshouse per roofline (TG: the open cockpit inside the
 * hoop). FB is the crop's wide trapezoid — ≈62% of body width,
 * wider at its base, its top edge just under the roof panel. */
function carGlassPath(ctx, cx, baseY, w, model) {
  const g = carGeom(cx, baseY, w, model);
  const { X, Y } = g;
  ctx.beginPath();
  if (model.roof === 'FB') {
    ctx.moveTo(X(-0.222), Y(0.155));
    ctx.quadraticCurveTo(X(0.02), Y(0.125), X(0.255), Y(0.155));
    ctx.bezierCurveTo(X(0.29), Y(0.24), X(0.305), Y(0.32), X(0.315), Y(0.40));
    ctx.quadraticCurveTo(X(0.01), Y(0.418), X(-0.298), Y(0.398));
    ctx.bezierCurveTo(X(-0.282), Y(0.32), X(-0.252), Y(0.225), X(-0.222), Y(0.155));
  } else if (model.roof === 'NB') {
    ctx.moveTo(X(-0.210), Y(0.15));
    ctx.quadraticCurveTo(X(0.008), Y(0.12), X(0.224), Y(0.15));
    ctx.bezierCurveTo(X(0.24), Y(0.24), X(0.25), Y(0.32), X(0.258), Y(0.395));
    ctx.quadraticCurveTo(X(0.0), Y(0.412), X(-0.244), Y(0.392));
    ctx.bezierCurveTo(X(-0.23), Y(0.32), X(-0.22), Y(0.225), X(-0.210), Y(0.15));
  } else if (model.roof === 'WG') {
    ctx.moveTo(X(-0.138), Y(0.178));
    ctx.quadraticCurveTo(X(0.04), Y(0.14), X(0.202), Y(0.18));
    ctx.bezierCurveTo(X(0.255), Y(0.26), X(0.282), Y(0.33), X(0.292), Y(0.395));
    ctx.quadraticCurveTo(X(0.01), Y(0.415), X(-0.234), Y(0.392));
    ctx.bezierCurveTo(X(-0.198), Y(0.31), X(-0.164), Y(0.235), X(-0.138), Y(0.178));
  } else if (model.roof === 'RD') {
    ctx.moveTo(X(-0.19), Y(0.188));
    ctx.bezierCurveTo(X(-0.10), Y(0.12), X(0.10), Y(0.12), X(0.204), Y(0.188));
    ctx.bezierCurveTo(X(0.228), Y(0.27), X(0.24), Y(0.34), X(0.246), Y(0.40));
    ctx.quadraticCurveTo(X(0.0), Y(0.418), X(-0.234), Y(0.395));
    ctx.bezierCurveTo(X(-0.22), Y(0.32), X(-0.206), Y(0.245), X(-0.19), Y(0.188));
  } else { // TG cockpit opening
    ctx.moveTo(X(-0.20), Y(0.315));
    ctx.bezierCurveTo(X(-0.10), Y(0.075), X(0.10), Y(0.075), X(0.215), Y(0.315));
    ctx.closePath();
  }
  ctx.closePath();
}

/** The targa roll hoop: a thick arc over the cockpit (TG only). */
function carHoopPath(ctx, cx, baseY, w, model) {
  const g = carGeom(cx, baseY, w, model);
  ctx.beginPath();
  ctx.moveTo(g.X(-0.235), g.Y(0.315));
  ctx.quadraticCurveTo(g.X(0.0), g.Y(-0.035), g.X(0.255), g.Y(0.315));
}

/** Wing pieces as paths, shared by silhouette and colour: the GT
 * blade (proud of the body, slightly nose-down toward the near
 * side), its angled endplates and two pylons; the low spoiler; the
 * ducktail lip that flicks off the deck's trailing edge. */
function wingBladePath(ctx, g, model) {
  const { X, Y } = g;
  ctx.beginPath();
  if (model.wing === 'GT') {
    // Just under the glass, per the crop: near end lower + proud.
    ctx.moveTo(X(-0.515), Y(0.372));
    ctx.lineTo(X(0.495), Y(0.322));
    ctx.lineTo(X(0.495), Y(0.374));
    ctx.lineTo(X(-0.515), Y(0.424));
  } else { // LW
    ctx.moveTo(X(-0.455), Y(0.448));
    ctx.lineTo(X(0.445), Y(0.428));
    ctx.lineTo(X(0.445), Y(0.470));
    ctx.lineTo(X(-0.455), Y(0.490));
  }
  ctx.closePath();
}
function wingEndplatePaths(ctx, g, model) {
  const { X, Y } = g;
  const plates = [];
  if (model.wing === 'GT') {
    plates.push([[-0.530, 0.318], [-0.498, 0.326], [-0.498, 0.440], [-0.530, 0.430]]);
    plates.push([[0.480, 0.268], [0.508, 0.274], [0.508, 0.388], [0.480, 0.380]]);
  } else if (model.wing === 'LW') {
    plates.push([[-0.466, 0.432], [-0.444, 0.436], [-0.444, 0.500], [-0.466, 0.494]]);
    plates.push([[0.434, 0.412], [0.454, 0.416], [0.454, 0.478], [0.434, 0.474]]);
  }
  for (const p of plates) {
    ctx.beginPath();
    ctx.moveTo(X(p[0][0]), Y(p[0][1]));
    for (let i = 1; i < 4; i += 1) ctx.lineTo(X(p[i][0]), Y(p[i][1]));
    ctx.closePath();
    ctx.fill();
  }
}
function wingPylonPaths(ctx, g, model) {
  const { X, Y } = g;
  const cfg = model.wing === 'GT'
    ? { tops: [[-0.16, 0.400], [0.19, 0.383]], base: 0.505 }
    : { tops: [[-0.15, 0.472], [0.16, 0.458]], base: 0.525 };
  for (const [fx, fy] of cfg.tops) {
    ctx.beginPath();
    ctx.moveTo(X(fx - 0.020), Y(cfg.base));
    ctx.lineTo(X(fx + 0.020), Y(cfg.base));
    ctx.lineTo(X(fx + 0.012), Y(fy));
    ctx.lineTo(X(fx - 0.012), Y(fy));
    ctx.closePath();
    ctx.fill();
  }
}
function ducktailPath(ctx, g) {
  const { X, Y } = g;
  ctx.beginPath();
  ctx.moveTo(X(-0.40), Y(0.533));
  ctx.bezierCurveTo(X(-0.20), Y(0.501), X(0.20), Y(0.487), X(0.41), Y(0.515));
  ctx.lineTo(X(0.41), Y(0.547));
  ctx.bezierCurveTo(X(0.20), Y(0.525), X(-0.20), Y(0.537), X(-0.40), Y(0.561));
  ctx.closePath();
}

/** The mirrors: a short stalk out of the glass's lower corner and a
 * small head beyond it — near side larger, as perspective demands. */
function mirrorPaths(ctx, g, model) {
  const { X, Y } = g;
  const [[nbx, nby], [fbx, fby]] = g.mirrorBase;
  const parts = [
    { bx: nbx, by: nby, hx: nbx - 0.062, hy: nby - 0.038, hw: 0.054, hh: 0.036 },
    { bx: fbx, by: fby, hx: fbx + 0.058, hy: fby - 0.034, hw: 0.048, hh: 0.032 },
  ];
  for (const p of parts) {
    ctx.beginPath();
    ctx.ellipse(X(p.hx), Y(p.hy), p.hw * g.w / 2, p.hh * g.h / 2, -0.08, 0, Math.PI * 2);
    ctx.fill();
  }
  return parts;
}

/** The ROOF TOP PLANE (v9, correction 1): the surface between the
 * body's crown curve and the glass's top edge — a real lit plane
 * the slightly-high camera can see, not a thin rim. Per roofline;
 * the targa has no roof panel (its hoop stands over the cockpit). */
function carRoofPlanePath(ctx, cx, baseY, w, model) {
  const g = carGeom(cx, baseY, w, model);
  const { X, Y } = g;
  ctx.beginPath();
  if (model.roof === 'FB') {
    ctx.moveTo(X(-0.20), Y(0.032));
    ctx.quadraticCurveTo(X(0.015), Y(-0.008), X(0.24), Y(0.038));
    ctx.lineTo(X(0.255), Y(0.155));
    ctx.quadraticCurveTo(X(0.02), Y(0.125), X(-0.222), Y(0.155));
  } else if (model.roof === 'NB') {
    ctx.moveTo(X(-0.215), Y(0.03));
    ctx.quadraticCurveTo(X(0.005), Y(-0.002), X(0.232), Y(0.034));
    ctx.lineTo(X(0.224), Y(0.15));
    ctx.quadraticCurveTo(X(0.008), Y(0.12), X(-0.210), Y(0.15));
  } else if (model.roof === 'WG') {
    ctx.moveTo(X(-0.155), Y(0.065));
    ctx.quadraticCurveTo(X(0.03), Y(0.01), X(0.225), Y(0.07));
    ctx.lineTo(X(0.202), Y(0.18));
    ctx.quadraticCurveTo(X(0.04), Y(0.14), X(-0.138), Y(0.178));
  } else if (model.roof === 'RD') {
    ctx.moveTo(X(-0.215), Y(0.075));
    ctx.bezierCurveTo(X(-0.11), Y(-0.015), X(0.10), Y(-0.015), X(0.228), Y(0.075));
    ctx.lineTo(X(0.204), Y(0.188));
    ctx.bezierCurveTo(X(0.10), Y(0.12), X(-0.10), Y(0.12), X(-0.19), Y(0.188));
  } else {
    return false;
  }
  ctx.closePath();
  return true;
}

/** The REAR DECK TOP PLANE (v9, correction 1): the surface between
 * the glass's base and the rear panel — sloping down toward the
 * rear, lit from above, carrying the wing and its shadow. For the
 * targa the run starts at its deck line behind the cockpit. */
function carDeckPath(ctx, cx, baseY, w, model) {
  const g = carGeom(cx, baseY, w, model);
  const { X, Y } = g;
  ctx.beginPath();
  if (model.roof === 'TG') {
    ctx.moveTo(X(-0.30), Y(0.295));
    ctx.quadraticCurveTo(X(0.02), Y(0.275), X(0.33), Y(0.305));
  } else {
    ctx.moveTo(X(-0.298), Y(0.398));
    ctx.quadraticCurveTo(X(0.01), Y(0.418), X(0.315), Y(0.40));
  }
  ctx.lineTo(X(0.345), Y(0.50));
  ctx.quadraticCurveTo(X(0.0), Y(0.515), X(-0.34), Y(0.50));
  ctx.closePath();
}

/** THE SILHOUETTE GATE (v8): the whole car as one black shape —
 * body, ellipse wheels, wing, mirrors, targa hoop. No colour, no
 * lights, no shading. If this does not read as a sports car, the
 * model does not earn colour. Exported for the silhouette sheet.
 * (v9: the wheels are drawn FIRST and the body over them, so the
 * black shape carries the same tuck as the colour car — the tyre
 * tops vanish behind the fenders here too.) */
/** One tyre as a PATH (v9, second sheet): near-vertical sides
 * rounding under at the contact patch — a tyre seen from behind
 * is a rounded rectangle, NOT an ellipse. The v9 ellipse tyres
 * pinched inward as they left the fender and read as lobes
 * dangling on stalks; straight sides keep the tyre planted. */
function tyrePath(ctx, wh) {
  ctx.beginPath();
  ctx.roundRect(wh.x - wh.rx, wh.y - wh.ry, wh.rx * 2, wh.ry * 2,
    [wh.rx * 0.45, wh.rx * 0.45, wh.rx * 0.92, wh.rx * 0.92]);
}

export function drawCarSilhouette(ctx, cx, baseY, w, modelName) {
  const model = carModel(modelName);
  const g = carGeom(cx, baseY, w, model);
  for (const s of ['near', 'far']) {
    tyrePath(ctx, g.wheels[s]);
    ctx.fill();
  }
  carBodyPath(ctx, cx, baseY, w, model);
  ctx.fill();
  if (model.roof === 'TG') {
    carHoopPath(ctx, cx, baseY, w, model);
    ctx.lineWidth = Math.max(1.5, w * 0.052);
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  if (model.wing === 'GT' || model.wing === 'LW') {
    wingPylonPaths(ctx, g, model);
    wingBladePath(ctx, g, model);
    ctx.fill();
    wingEndplatePaths(ctx, g, model);
  } else if (model.wing === 'DK') {
    ducktailPath(ctx, g);
    ctx.fill();
  }
  // Mirror stalks (stroked) + heads (filled ellipses).
  const parts = mirrorPaths(ctx, g, model);
  ctx.lineWidth = Math.max(1.2, w * 0.013);
  ctx.beginPath();
  for (const p of parts) {
    ctx.moveTo(g.X(p.bx), g.Y(p.by));
    ctx.lineTo(g.X(p.hx), g.Y(p.hy));
  }
  ctx.stroke();
}

/** A car from behind-three-quarter, built on the v8 measured
 * geometry: the sculpted body (four gradient tonal levels of the
 * car's own hue, the near flank wrapped in shade), ellipse wheels
 * in real arch cuts, the model's roofline glass, wing treatment
 * and light signature, mirrors, a finned diffuser ≈82% of body
 * width, and a pooled contact shadow. One routine serves hero and
 * rivals alike; distance thins only gloss and facet detail. */
export function drawCarRearFlat(ctx, cx, baseY, w, color, brake = false, modelName = 'MAKO') {
  const model = carModel(modelName);
  const g = carGeom(cx, baseY, w, model);
  const { X, Y } = g;
  const h = g.h;
  const detail = w >= 110 ? 2 : w >= 48 ? 1 : 0;
  // v12: the paint tones run through richTone — lit panels keep
  // their saturation instead of chalking toward white.
  const tone = (f) => richTone(color, f);

  // -- Contact (v11 grounding): first a compact contact patch
  // pressed under the tyre line — sized to the wheel track, its
  // lower edge kissing the road plane at baseY — so the car reads
  // as WEIGHT on the asphalt at every distance. (The pooled shadow
  // below softens with range until, on a small distant car, its
  // vertical extent rounds to nothing and the car floats; this
  // patch has a floor size and cannot vanish.)
  {
    ctx.fillStyle = 'rgba(9,11,17,0.42)';
    ctx.beginPath();
    ctx.ellipse(cx, baseY - Math.max(w * 0.026, 1.5), w * 0.465, Math.max(w * 0.030, 1.7), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // -- Contact: a pooled, soft-edged shadow, darkest at the centre,
  // spilling ≈8% past the silhouette so the car sits IN the road.
  {
    const cy = baseY - h * 0.015;
    const gr = ctx.createRadialGradient(cx, cy, w * 0.05, cx, cy, w * 0.545);
    gr.addColorStop(0, 'rgba(13,16,24,0.46)');
    gr.addColorStop(0.62, 'rgba(13,16,24,0.28)');
    gr.addColorStop(1, 'rgba(13,16,24,0)');
    ctx.fillStyle = gr;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, 0.16);
    ctx.translate(-cx, -cy);
    ctx.beginPath();
    ctx.arc(cx, cy, w * 0.545, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // -- Wheels FIRST (v9, correction 3): the well, the tyre and the
  // rim are painted before the body, so the body fill covers the
  // top ≈40% of each wheel — the tyres are TUCKED behind the
  // fenders, minor dark shapes at the bottom corners, and the
  // haunch (drawn with the body) defines the car's width.
  for (const s of ['near', 'far']) {
    const wh = g.wheels[s];
    // The well: darkness pooled in the arch.
    ctx.fillStyle = '#07080A';
    ctx.beginPath();
    ctx.ellipse(wh.x, wh.y - wh.ry * 0.06, wh.rx * 1.22, wh.ry * 1.10, 0, 0, Math.PI * 2);
    ctx.fill();
    // The tyre: near-black, a lighter shoulder toward the light —
    // drawn with tyrePath (straight sides, rounded contact patch),
    // not an ellipse.
    const tg = ctx.createLinearGradient(wh.x - wh.rx, 0, wh.x + wh.rx, 0);
    tg.addColorStop(0, '#1B1C1F');
    tg.addColorStop(0.45, '#0A0B0D');
    tg.addColorStop(1, '#131416');
    ctx.fillStyle = tg;
    tyrePath(ctx, wh);
    ctx.fill();
    // Sidewall ring + rim face (near wheel reads more open).
    if (detail >= 1) {
      ctx.strokeStyle = 'rgba(235,240,244,0.16)';
      ctx.lineWidth = Math.max(1, w * 0.005);
      ctx.beginPath();
      ctx.ellipse(wh.x, wh.y, wh.rx * 0.80, wh.ry * 0.80, 0, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
      const rimK = s === 'near' ? 0.52 : 0.44;
      const rg2 = ctx.createRadialGradient(wh.x - wh.rx * 0.2, wh.y - wh.ry * 0.25, 0, wh.x, wh.y, wh.rx * rimK * 1.4);
      rg2.addColorStop(0, '#3A3E45');
      rg2.addColorStop(0.7, '#22252A');
      rg2.addColorStop(1, '#14161A');
      ctx.fillStyle = rg2;
      ctx.beginPath();
      ctx.ellipse(wh.x, wh.y, wh.rx * rimK, wh.ry * rimK, 0, 0, Math.PI * 2);
      ctx.fill();
      if (detail === 2) {
        ctx.strokeStyle = 'rgba(200,208,216,0.35)';
        ctx.lineWidth = Math.max(1, w * 0.006);
        for (let i = 0; i < 5; i += 1) {
          const a = (i / 5) * Math.PI * 2 + 0.5;
          ctx.beginPath();
          ctx.moveTo(wh.x + Math.cos(a) * wh.rx * 0.10, wh.y + Math.sin(a) * wh.ry * 0.10);
          ctx.lineTo(wh.x + Math.cos(a) * wh.rx * rimK * 0.85, wh.y + Math.sin(a) * wh.ry * rimK * 0.85);
          ctx.stroke();
        }
      }
    }
  }

  // -- The body: four tonal levels of the car's own hue.
  const bodyPath = () => carBodyPath(ctx, cx, baseY, w, model);
  const bg = ctx.createLinearGradient(0, g.y0, 0, baseY);
  bg.addColorStop(0, tone(0.35));
  bg.addColorStop(0.30, tone(0.12));
  bg.addColorStop(0.56, color);
  bg.addColorStop(0.80, tone(-0.24));
  bg.addColorStop(1, tone(-0.48));
  bodyPath();
  ctx.fillStyle = bg;
  ctx.fill();

  // Soft modelling clipped inside the silhouette.
  ctx.save();
  bodyPath();
  ctx.clip();
  // Haunch light: a soft bloom over each rear fender bulge — the
  // near haunch, closer to the eye, takes the stronger bloom.
  for (const s of [-1, 1]) {
    const hx = cx + s * w * 0.40;
    const hy = g.y0 + h * 0.55;
    const hg = ctx.createRadialGradient(hx, hy, w * 0.02, hx, hy, w * 0.30);
    hg.addColorStop(0, `rgba(255,255,255,${s < 0 ? 0.24 : 0.17})`);
    hg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hg;
    ctx.fillRect(hx - w * 0.30, hy - w * 0.30, w * 0.60, w * 0.60);
  }
  // The near FLANK: the side of the car wrapping away from the rear
  // face toward the viewer — a shaded surface inside the outline,
  // bounded by a soft crease. This wrap is what makes the volume.
  {
    const fg = ctx.createLinearGradient(X(-0.50), 0, X(-0.345), 0);
    fg.addColorStop(0, 'rgba(10,14,22,0.30)');
    fg.addColorStop(0.75, 'rgba(10,14,22,0.13)');
    fg.addColorStop(1, 'rgba(10,14,22,0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(X(-0.375), Y(0.30));
    ctx.bezierCurveTo(X(-0.455), Y(0.42), X(-0.487), Y(0.52), X(-0.487), Y(0.62));
    ctx.bezierCurveTo(X(-0.487), Y(0.74), X(-0.460), Y(0.86), X(-0.447), Y(0.945));
    ctx.lineTo(X(-0.40), Y(0.94));
    ctx.bezierCurveTo(X(-0.415), Y(0.62), X(-0.41), Y(0.45), X(-0.35), Y(0.315));
    ctx.closePath();
    ctx.fill();
    // The crease itself: a soft seam where flank meets rear face.
    ctx.strokeStyle = 'rgba(8,10,16,0.18)';
    ctx.lineWidth = Math.max(1, w * 0.010);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(X(-0.35), Y(0.325));
    ctx.bezierCurveTo(X(-0.41), Y(0.45), X(-0.415), Y(0.65), X(-0.40), Y(0.935));
    ctx.stroke();
  }
  // A faint sky-colour reflection band across the upper surfaces.
  const skyBand = ctx.createLinearGradient(0, g.y0, 0, g.y0 + h * 0.34);
  skyBand.addColorStop(0, 'rgba(168,214,246,0.20)');
  skyBand.addColorStop(1, 'rgba(168,214,246,0)');
  ctx.fillStyle = skyBand;
  ctx.fillRect(cx - w / 2, g.y0, w, h * 0.34);
  // Gloss: one long specular streak sweeping the deck on the
  // three-quarter diagonal.
  if (detail >= 1) {
    ctx.save();
    ctx.translate(cx - w * 0.02, g.y0 + h * 0.465);
    ctx.rotate(-0.055);
    ctx.scale(1, 0.13);
    const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, w * 0.42);
    sg.addColorStop(0, `rgba(255,255,255,${detail === 2 ? 0.52 : 0.30})`);
    sg.addColorStop(0.55, 'rgba(255,255,255,0.10)');
    sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(0, 0, w * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Panel sweep (v12): a second, wider clearcoat reflection laid
  // across the rear panel and both haunches at light height — the
  // long lacquered sheen the reference's rear wears, distinct from
  // the deck streak above it. Soft-edged, warm-white, strongest at
  // the haunch crowns and dying at the panel's centre seam.
  if (detail >= 1) {
    ctx.save();
    ctx.translate(cx, g.y0 + h * 0.575);
    ctx.scale(1, 0.16);
    const pg2 = ctx.createRadialGradient(0, 0, 0, 0, 0, w * 0.52);
    pg2.addColorStop(0, `rgba(255,244,224,${detail === 2 ? 0.20 : 0.12})`);
    pg2.addColorStop(0.55, `rgba(255,244,224,${detail === 2 ? 0.10 : 0.06})`);
    pg2.addColorStop(1, 'rgba(255,244,224,0)');
    ctx.fillStyle = pg2;
    ctx.beginPath();
    ctx.arc(0, 0, w * 0.52, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Lower shadow deepening toward the road.
  const low = ctx.createLinearGradient(0, g.y0 + h * 0.68, 0, baseY);
  low.addColorStop(0, 'rgba(8,10,14,0)');
  low.addColorStop(1, 'rgba(8,10,14,0.33)');
  ctx.fillStyle = low;
  ctx.fillRect(cx - w / 2, g.y0 + h * 0.68, w, h * 0.32);
  ctx.restore();

  // Rim light where each haunch curves away from the light.
  if (detail >= 1) {
    ctx.strokeStyle = 'rgba(255,246,230,0.38)';
    ctx.lineWidth = Math.max(1, w * 0.005);
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      const hx = s < 0 ? g.haunch.near[0] : g.haunch.far[0];
      const hy = s < 0 ? g.haunch.near[1] : g.haunch.far[1];
      ctx.beginPath();
      ctx.moveTo(X(hx * 0.82), Y(hy - 0.10));
      ctx.bezierCurveTo(X(hx * 0.97), Y(hy - 0.03), X(hx), Y(hy + 0.02), X(hx), Y(hy + 0.10));
      ctx.stroke();
    }
  }

  // -- The ROOF TOP PLANE (v9, correction 1): a lit surface
  // between the crown and the glass, sloping away from the
  // slightly-high camera — the lightest plane on the car, with a
  // hard crease where it folds down into the glass.
  if (model.roof !== 'TG') {
    const rg = ctx.createLinearGradient(0, g.y0 - h * 0.02, 0, g.y0 + h * 0.19);
    rg.addColorStop(0, tone(0.48));
    rg.addColorStop(1, tone(0.16));
    carRoofPlanePath(ctx, cx, baseY, w, model);
    ctx.fillStyle = rg;
    ctx.fill();
    if (detail >= 1) {
      // The crease along the glass's top edge, per roofline:
      // [near x, near y, ctrl y, far x, far y] of the glass top.
      const gt = {
        FB: [-0.222, 0.155, 0.125, 0.255, 0.155],
        NB: [-0.210, 0.15, 0.12, 0.224, 0.15],
        WG: [-0.138, 0.178, 0.14, 0.202, 0.18],
        RD: [-0.19, 0.188, 0.12, 0.204, 0.188],
      }[model.roof];
      ctx.strokeStyle = 'rgba(10,14,20,0.45)';
      ctx.lineWidth = Math.max(1, w * 0.006);
      ctx.beginPath();
      ctx.moveTo(X(gt[0]), Y(gt[1]));
      ctx.quadraticCurveTo(X(0.02), Y(gt[2]), X(gt[3]), Y(gt[4]));
      ctx.stroke();
    }
  }

  // -- Glasshouse (or the targa's cockpit + hoop).
  const glassPath = () => carGlassPath(ctx, cx, baseY, w, model);
  const gg = ctx.createLinearGradient(0, g.y0 + h * 0.13, 0, g.y0 + h * 0.46);
  gg.addColorStop(0, '#5E748C');
  gg.addColorStop(0.28, '#26313F');
  gg.addColorStop(1, '#10151C');
  glassPath();
  ctx.fillStyle = gg;
  ctx.fill();
  // The window FRAME (v8 sharpness): a hard dark line tracing the
  // glasshouse — in the reference every pane sits in a visible frame.
  if (detail >= 1) {
    glassPath();
    ctx.strokeStyle = 'rgba(10,14,20,0.85)';
    ctx.lineWidth = Math.max(1.2, w * 0.009);
    ctx.stroke();
  }
  ctx.save();
  glassPath();
  ctx.clip();
  const gb = ctx.createLinearGradient(0, g.y0 + h * 0.13, 0, g.y0 + h * 0.33);
  gb.addColorStop(0, 'rgba(190,224,248,0.62)');
  gb.addColorStop(1, 'rgba(190,224,248,0)');
  ctx.fillStyle = gb;
  ctx.fillRect(cx - w * 0.32, g.y0 + h * 0.13, w * 0.68, h * 0.20);
  if (detail === 2) {
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.beginPath();
    ctx.moveTo(X(-0.14), Y(0.42));
    ctx.lineTo(X(0.0), Y(0.165));
    ctx.lineTo(X(0.07), Y(0.165));
    ctx.lineTo(X(-0.05), Y(0.42));
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  if (model.roof === 'TG') {
    carHoopPath(ctx, cx, baseY, w, model);
    ctx.strokeStyle = '#22262D';
    ctx.lineWidth = Math.max(1.5, w * 0.052);
    ctx.lineCap = 'round';
    ctx.stroke();
    carHoopPath(ctx, cx, baseY, w, model);
    ctx.strokeStyle = 'rgba(255,255,255,0.20)';
    ctx.lineWidth = Math.max(1, w * 0.012);
    ctx.stroke();
  }

  // -- The REAR DECK TOP PLANE (v9, correction 1): the surface the
  // glass hands down to — lit from above, sloping toward the rear,
  // ending in a crease at the light panel. This plane (with the
  // roof plane) is what the slightly-high camera actually sees of
  // the car's top; the wing and its shadow sit on it.
  {
    const dg2 = ctx.createLinearGradient(0, g.y0 + h * 0.38, 0, g.y0 + h * 0.52);
    dg2.addColorStop(0, tone(0.30));
    dg2.addColorStop(1, tone(0.02));
    carDeckPath(ctx, cx, baseY, w, model);
    ctx.fillStyle = dg2;
    ctx.fill();
    if (detail >= 1) {
      ctx.strokeStyle = 'rgba(8,10,16,0.28)';
      ctx.lineWidth = Math.max(1, w * 0.006);
      ctx.beginPath();
      ctx.moveTo(X(-0.34), Y(0.50));
      ctx.quadraticCurveTo(X(0.0), Y(0.515), X(0.345), Y(0.50));
      ctx.stroke();
    }
  }

  // -- Wing treatment.
  if (model.wing === 'GT' || model.wing === 'LW') {
    // The wing's soft shadow pooled on the deck beneath it.
    const sy = Y(model.wing === 'GT' ? 0.52 : 0.545);
    const ws = ctx.createRadialGradient(cx, sy, 0, cx, sy, w * 0.36);
    ws.addColorStop(0, 'rgba(10,12,16,0.20)');
    ws.addColorStop(1, 'rgba(10,12,16,0)');
    ctx.fillStyle = ws;
    ctx.save();
    ctx.translate(cx, sy);
    ctx.scale(1, 0.18);
    ctx.translate(-cx, -sy);
    ctx.beginPath();
    ctx.arc(cx, sy, w * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#1D2025';
    wingPylonPaths(ctx, g, model);
    // The blade: GT is the crop's dark BRONZE airfoil; LW a dark
    // spoiler. A lit top surface over a shadowed underside.
    const wg = ctx.createLinearGradient(0, Y(0.30), 0, Y(0.45));
    if (model.wing === 'GT') {
      wg.addColorStop(0, '#6E5136');
      wg.addColorStop(0.45, '#453322');
      wg.addColorStop(1, '#241A10');
    } else {
      wg.addColorStop(0, '#43464D');
      wg.addColorStop(0.45, '#26282E');
      wg.addColorStop(1, '#131418');
    }
    wingBladePath(ctx, g, model);
    ctx.fillStyle = wg;
    ctx.fill();
    // A hard lit edge along the blade's top (v8 sharpness).
    if (detail >= 1) {
      const [ax, ay, bx, by] = model.wing === 'GT' ? [-0.515, 0.372, 0.495, 0.322] : [-0.455, 0.448, 0.445, 0.428];
      ctx.strokeStyle = 'rgba(255,240,214,0.5)';
      ctx.lineWidth = Math.max(1, w * 0.006);
      ctx.beginPath();
      ctx.moveTo(X(ax), Y(ay));
      ctx.lineTo(X(bx), Y(by));
      ctx.stroke();
    }
    ctx.fillStyle = model.wing === 'GT' ? '#2E2115' : '#202228';
    wingEndplatePaths(ctx, g, model);
  } else if (model.wing === 'DK') {
    ducktailPath(ctx, g);
    ctx.fillStyle = tone(-0.16);
    ctx.fill();
    ducktailPath(ctx, g);
    ctx.strokeStyle = 'rgba(255,246,230,0.30)';
    ctx.lineWidth = Math.max(1, w * 0.006);
    ctx.stroke();
  }

  // -- Mirrors: dark heads on short stalks at the glass's corners.
  {
    const parts = mirrorPaths(ctx, g, model);
    ctx.strokeStyle = '#22262D';
    ctx.lineWidth = Math.max(1.1, w * 0.013);
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const p of parts) {
      ctx.moveTo(X(p.bx), Y(p.by));
      ctx.lineTo(X(p.hx), Y(p.hy));
    }
    ctx.stroke();
    for (const p of parts) {
      // The mirror SHELL (v8 sharpness): a body-colour housing with
      // a hard dark rim, and the glass face inset inside it — a
      // shaped part, not a dark blob.
      ctx.fillStyle = tone(-0.12);
      ctx.beginPath();
      ctx.ellipse(X(p.hx), Y(p.hy), p.hw * w / 2, p.hh * h / 2, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(10,13,18,0.9)';
      ctx.lineWidth = Math.max(1, w * 0.005);
      ctx.stroke();
      ctx.fillStyle = '#2A3542';
      ctx.beginPath();
      ctx.ellipse(X(p.hx) - p.hw * w * 0.06, Y(p.hy), p.hw * w * 0.34, p.hh * h * 0.32, -0.08, 0, Math.PI * 2);
      ctx.fill();
      if (detail === 2) {
        ctx.fillStyle = 'rgba(190,224,248,0.6)';
        ctx.beginPath();
        ctx.ellipse(X(p.hx) - p.hw * w * 0.14, Y(p.hy) - p.hh * h * 0.08, p.hw * w * 0.15, p.hh * h * 0.14, -0.08, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // -- The rear light signature, per model. (v9, correction 2:
  // the panel is now a SHORT band — 0.12 of height, was 0.15 —
  // sitting on the deck's crease, with the bumper shoulder and
  // the raised diffuser directly beneath it.)
  const panelY0 = model.roof === 'RD' ? 0.495 : 0.505;
  const panelY1 = model.roof === 'RD' ? 0.615 : 0.625;
  const drawPanel = (x0, x1) => {
    const pg = ctx.createLinearGradient(0, Y(panelY0), 0, Y(panelY1));
    pg.addColorStop(0, '#24262C');
    pg.addColorStop(0.18, '#17181C');
    pg.addColorStop(1, '#101114');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.moveTo(X(x0), Y(panelY0 + 0.008));
    ctx.lineTo(X(x1), Y(panelY0));
    ctx.lineTo(X(x1), Y(panelY1 - 0.004));
    ctx.lineTo(X(x0), Y(panelY1));
    ctx.closePath();
    ctx.fill();
    // Panel GAPS (v8 sharpness): hard crease lines where the panel
    // meets the paint — a dark seam above, a hairline of light
    // below — so the panel reads as a fitted part with gaps.
    if (detail >= 1) {
      ctx.fillStyle = 'rgba(5,6,8,0.55)';
      ctx.fillRect(X(x0), Y(panelY0 + 0.008) - Math.max(1, h * 0.008), (x1 - x0) * w, Math.max(1, h * 0.008));
      ctx.fillStyle = 'rgba(255,255,255,0.10)';
      ctx.fillRect(X(x0), Y(panelY1), (x1 - x0) * w, Math.max(1, h * 0.007));
      // The deck crease: a hard line under the wing, panel-top edge.
      ctx.fillStyle = 'rgba(5,6,8,0.28)';
      ctx.fillRect(X(x0) + w * 0.01, Y(panelY0 - 0.028), (x1 - x0) * w * 0.98, Math.max(1, h * 0.006));
    }
  };
  const lampGlow = (lx, ly, r, a) => {
    const gl = ctx.createRadialGradient(lx, ly, 0, lx, ly, r);
    gl.addColorStop(0, `rgba(255,64,40,${a})`);
    gl.addColorStop(1, 'rgba(255,64,40,0)');
    ctx.fillStyle = gl;
    ctx.fillRect(lx - r, ly - r, r * 2, r * 2);
  };
  if (model.lights === 'TW') {
    // TWO BOLD LAMP BLOCKS (v12): the reference's rear is read by
    // its two big glowing blocks — solid red masses ≈29% of body
    // width each, segmentation suggested by TONE inside the block,
    // never by separated dots. (The v8–v11 chamber split, three
    // small lenses per side behind black divider bars, read at
    // judging size as a row of little lamps — the exact read Cio
    // rejected.) One block per side: a thin dark housing rim, a
    // solid gradient fill, one wide hot core, two soft tonal seams,
    // and a lens streak across the top.
    drawPanel(-0.355, 0.365);
    const clY = Y(0.510);
    const clH = h * 0.118;
    ctx.fillStyle = brake ? '#C33A24' : '#7E2115';
    ctx.fillRect(X(-0.34), clY + clH * 0.5, w * 0.685, Math.max(1, h * 0.012));
    for (const s of [-1, 1]) {
      const ccx = X(s < 0 ? -0.19 : 0.18);
      const clW = w * 0.29;
      const clX = ccx - clW / 2;
      lampGlow(ccx, clY + clH / 2, clW * (brake ? 1.05 : 0.80), brake ? 0.55 : 0.30);
      // The housing: a slim dark rim the block sits in.
      ctx.fillStyle = '#08090B';
      ctx.beginPath();
      ctx.roundRect(clX, clY, clW, clH, w * 0.018);
      ctx.fill();
      const rim = Math.max(1.2, w * 0.006);
      const bx = clX + rim;
      const by = clY + rim;
      const bw = clW - rim * 2;
      const bh = clH - rim * 2;
      const blockPath = () => {
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, w * 0.014);
      };
      // The block itself: one solid glowing mass, lit from the top.
      const bg3 = ctx.createLinearGradient(0, by, 0, by + bh);
      bg3.addColorStop(0, brake ? '#FF6A44' : '#E8482C');
      bg3.addColorStop(0.5, brake ? '#F04427' : '#D92E15');
      bg3.addColorStop(1, brake ? '#B3240E' : '#9E1C0D');
      blockPath();
      ctx.fillStyle = bg3;
      ctx.fill();
      if (detail >= 1) {
        ctx.save();
        blockPath();
        ctx.clip();
        // The hot heart: one wide core per block, cream at the
        // centre, burning out into the red — the block glows as a
        // single lamp, not three.
        const core = ctx.createRadialGradient(ccx, by + bh * 0.44, 0, ccx, by + bh * 0.44, bw * 0.52);
        core.addColorStop(0, brake ? 'rgba(255,226,188,0.95)' : 'rgba(255,205,160,0.70)');
        core.addColorStop(0.45, brake ? 'rgba(255,150,92,0.45)' : 'rgba(255,130,80,0.30)');
        core.addColorStop(1, 'rgba(255,120,70,0)');
        ctx.fillStyle = core;
        ctx.fillRect(bx, by, bw, bh);
        // Segmentation by TONE: two soft vertical bands of deeper
        // red — the block's internal chambers are felt, not drawn.
        ctx.fillStyle = 'rgba(110,8,0,0.16)';
        ctx.fillRect(bx + bw * 0.315, by, bw * 0.055, bh);
        ctx.fillRect(bx + bw * 0.645, by, bw * 0.055, bh);
        // The lens streak: hard light lying across the block's top.
        ctx.fillStyle = brake ? 'rgba(255,240,218,0.65)' : 'rgba(255,238,214,0.48)';
        ctx.fillRect(bx + bw * 0.05, by + bh * 0.13, bw * 0.90, Math.max(1, bh * 0.15));
        ctx.restore();
      }
    }
  } else if (model.lights === 'BAR') {
    drawPanel(-0.355, 0.365);
    const bY = Y(0.54);
    const bH = h * 0.06;
    const bX = X(-0.335);
    const bW = w * 0.685;
    lampGlow(cx, bY + bH / 2, bW * 0.55, brake ? 0.42 : 0.18);
    ctx.fillStyle = '#08090B';
    ctx.beginPath();
    ctx.roundRect(bX, bY, bW, bH, w * 0.014);
    ctx.fill();
    const bg2 = ctx.createLinearGradient(0, bY, 0, bY + bH);
    bg2.addColorStop(0, brake ? '#E04830' : '#B03324');
    bg2.addColorStop(0.5, brake ? '#FF6A4A' : '#C8402A');
    bg2.addColorStop(1, brake ? '#8E1F10' : '#6E1A10');
    ctx.fillStyle = bg2;
    ctx.beginPath();
    ctx.roundRect(bX + bW * 0.02, bY + bH * 0.16, bW * 0.96, bH * 0.68, w * 0.010);
    ctx.fill();
    if (detail >= 1) {
      ctx.fillStyle = 'rgba(20,6,4,0.55)';
      for (let i = 1; i < 6; i += 1) ctx.fillRect(bX + (bW / 6) * i - w * 0.004, bY + bH * 0.16, Math.max(1, w * 0.008), bH * 0.68);
      ctx.fillStyle = 'rgba(255,240,220,0.75)';
      ctx.fillRect(bX + bW * 0.06, bY + bH * 0.30, bW * 0.88, Math.max(1, bH * 0.16));
    }
  } else if (model.lights === 'RND') {
    if (detail >= 1) drawPanel(-0.325, 0.335);
    const lamps = [[-0.262, 0.562, 0.051], [-0.145, 0.557, 0.056], [0.150, 0.554, 0.053], [0.265, 0.559, 0.048]];
    for (const [fx, fy, fr] of lamps) {
      const lx = X(fx);
      const ly = Y(fy);
      const r = fr * w;
      lampGlow(lx, ly, r * (brake ? 2.4 : 1.7), brake ? 0.5 : 0.22);
      ctx.fillStyle = '#08090B';
      ctx.beginPath();
      ctx.arc(lx, ly, r * 1.18, 0, Math.PI * 2);
      ctx.fill();
      const rg = ctx.createRadialGradient(lx - r * 0.25, ly - r * 0.25, 0, lx, ly, r);
      rg.addColorStop(0, brake ? '#FFD9C4' : '#FF9A76');
      rg.addColorStop(0.45, brake ? '#FF7A52' : '#E8503A');
      rg.addColorStop(1, '#8E1F10');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(lx, ly, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else { // QUAD — four dots across a slim panel.
    drawPanel(-0.36, 0.37);
    for (const fx of [-0.27, -0.105, 0.115, 0.28]) {
      const lx = X(fx);
      const ly = Y(0.565);
      const r = w * 0.044;
      lampGlow(lx, ly, r * (brake ? 2.6 : 1.8), brake ? 0.5 : 0.22);
      ctx.fillStyle = '#08090B';
      ctx.beginPath();
      ctx.arc(lx, ly, r * 1.22, 0, Math.PI * 2);
      ctx.fill();
      const rg = ctx.createRadialGradient(lx - r * 0.25, ly - r * 0.25, 0, lx, ly, r);
      rg.addColorStop(0, brake ? '#FFD9C4' : '#FF9A76');
      rg.addColorStop(0.45, brake ? '#FF7A52' : '#E8503A');
      rg.addColorStop(1, '#8E1F10');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(lx, ly, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // The badge: a small round medallion centred on the deck between
  // the clusters — the crop's quiet proof of a real car.
  if (detail >= 1 && model.lights !== 'BAR') {
    const bx = X(0.005);
    const by = Y(0.57);
    const br = w * 0.016;
    ctx.fillStyle = 'rgba(8,9,11,0.65)';
    ctx.beginPath();
    ctx.arc(bx, by, br * 1.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = tone(-0.30);
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,250,238,0.65)';
    ctx.beginPath();
    ctx.arc(bx - br * 0.3, by - br * 0.3, br * 0.32, 0, Math.PI * 2);
    ctx.fill();
  }

  // -- The diffuser valance (v9): raised to meet the short rear
  // panel (top at 0.685 of height, was 0.775) and NARROWER than
  // the haunches — ≈73% of body width — so the flanks' inward
  // tuck lands on it. Finned, with twin exhausts (trapezoids;
  // round pipes on the retro roofline).
  const difY = Y(0.685);
  const difBot = baseY - h * 0.015;
  // Bumper integration (v12): the valance GROWS out of the bumper
  // instead of being pasted over it — a body-tone shadow blend
  // above the seam, a hard seam line, and a hairline of light on
  // the seam's lower lip.
  if (detail >= 1) {
    const blend = ctx.createLinearGradient(0, difY - h * 0.035, 0, difY + h * 0.05);
    blend.addColorStop(0, 'rgba(10,10,12,0)');
    blend.addColorStop(0.42, 'rgba(10,10,12,0.38)');
    blend.addColorStop(1, 'rgba(10,10,12,0)');
    ctx.fillStyle = blend;
    ctx.fillRect(X(-0.365), difY - h * 0.035, w * 0.74, h * 0.085);
    ctx.fillStyle = 'rgba(4,5,6,0.55)';
    ctx.fillRect(X(-0.36), difY - Math.max(0.6, h * 0.004), w * 0.73, Math.max(1, h * 0.008));
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(X(-0.36), difY + Math.max(0.6, h * 0.006), w * 0.73, Math.max(1, h * 0.006));
  }
  // The valance as a SHAPED part (v12): sides tapering inward as
  // they fall, a shallow rise at the bottom centre — a moulded
  // diffuser, not a black rectangle. (The v9–v11 roundRect slab
  // with four hairline fins read at judging size as a slab with
  // glyphs scratched on it.)
  const dg = ctx.createLinearGradient(0, difY, 0, baseY);
  dg.addColorStop(0, '#23252B');
  dg.addColorStop(0.35, '#141519');
  dg.addColorStop(1, '#07080A');
  ctx.fillStyle = dg;
  ctx.beginPath();
  ctx.moveTo(X(-0.36), difY);
  ctx.lineTo(X(0.37), difY);
  ctx.bezierCurveTo(X(0.362), difY + (difBot - difY) * 0.55, X(0.352), difBot - (difBot - difY) * 0.22, X(0.345), difBot);
  ctx.quadraticCurveTo(X(0.17), difBot - h * 0.012, X(0), difBot - h * 0.016);
  ctx.quadraticCurveTo(X(-0.17), difBot - h * 0.012, X(-0.345), difBot);
  ctx.bezierCurveTo(X(-0.352), difBot - (difBot - difY) * 0.22, X(-0.362), difY + (difBot - difY) * 0.55, X(-0.36), difY);
  ctx.closePath();
  ctx.fill();
  if (detail >= 1) {
    // Aero VANES (v12): five angled strakes between the exhausts —
    // real blades with thickness, fanned a breath outward at the
    // bottom, each with a metallic lit edge on the side the light
    // strikes and a dark trailing face. Wide enough to read as
    // vanes at judging size, never as lettering.
    for (let i = -2; i <= 2; i += 1) {
      const vx = cx + i * w * 0.072;
      const vw = Math.max(1.6, w * 0.019);
      const vTop = difY + h * 0.075;
      const vBot = baseY - h * 0.048;
      const fan = i * w * 0.010;
      const vg = ctx.createLinearGradient(0, vTop, 0, vBot);
      vg.addColorStop(0, '#43464E');
      vg.addColorStop(1, '#16171B');
      ctx.fillStyle = vg;
      ctx.beginPath();
      ctx.moveTo(vx - vw / 2, vTop);
      ctx.lineTo(vx + vw / 2, vTop);
      ctx.lineTo(vx + vw / 2 + fan, vBot);
      ctx.lineTo(vx - vw / 2 + fan, vBot);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(208,220,232,0.50)';
      ctx.lineWidth = Math.max(0.8, w * 0.004);
      ctx.beginPath();
      ctx.moveTo(vx - vw / 2, vTop);
      ctx.lineTo(vx - vw / 2 + fan, vBot);
      ctx.stroke();
    }
  }
  for (const s of [-1, 1]) {
    const ex = cx + s * w * 0.245;
    if (model.roof === 'RD') {
      // Round pipes, but RIMMED (v12): a metallic ring the light
      // can catch, the bore sunk inside it.
      const ey = Y(0.862);
      const er = w * 0.037;
      const eg = ctx.createLinearGradient(0, ey - er, 0, ey + er);
      eg.addColorStop(0, '#B4BCC6');
      eg.addColorStop(0.5, '#565B64');
      eg.addColorStop(1, '#232529');
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.arc(ex, ey, er, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#050607';
      ctx.beginPath();
      ctx.arc(ex, ey, er * 0.60, 0, Math.PI * 2);
      ctx.fill();
      if (detail >= 1) {
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = Math.max(0.8, w * 0.004);
        ctx.beginPath();
        ctx.arc(ex, ey, er * 0.82, Math.PI * 1.15, Math.PI * 1.75);
        ctx.stroke();
      }
    } else {
      // Exhaust SURROUNDS (v12): a defined outlet — metallic rim,
      // sunk bore — set into the valance outboard of the vanes.
      const ew = w * 0.115;
      const ey = difY + h * 0.048;
      const eh = h * 0.092;
      const eg = ctx.createLinearGradient(0, ey, 0, ey + eh);
      eg.addColorStop(0, '#B4BCC6');
      eg.addColorStop(0.45, '#565B64');
      eg.addColorStop(1, '#232529');
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.roundRect(ex - ew / 2, ey, ew, eh, w * 0.012);
      ctx.fill();
      const inset = Math.max(1.2, w * 0.007);
      ctx.fillStyle = '#050607';
      ctx.beginPath();
      ctx.roundRect(ex - ew / 2 + inset, ey + inset, ew - inset * 2, eh - inset * 2, w * 0.008);
      ctx.fill();
      if (detail >= 1) {
        ctx.fillStyle = 'rgba(255,255,255,0.14)';
        ctx.fillRect(ex - ew / 2 + inset * 1.6, ey + inset * 1.4, ew - inset * 3.2, Math.max(0.8, eh * 0.16));
      }
    }
  }

  // -- Arch lips (v9): the fender edge rolling over the tucked
  // tyre — body colour darkened, traced along the body path's own
  // arch cuts (the wheels were painted before the body, above, so
  // only their lower ≈60% shows beneath this edge).
  if (detail >= 1) {
    ctx.strokeStyle = tone(-0.25);
    ctx.lineWidth = Math.max(1.2, w * 0.014);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(X(0.440), Y(g.arch.feet));
    ctx.quadraticCurveTo(X(0.428), g.arch.farCtrlY, X(0.350), Y(0.95));
    ctx.moveTo(X(-0.342), Y(0.95));
    ctx.quadraticCurveTo(X(-0.412), g.arch.nearCtrlY, X(-0.440), Y(g.arch.feet));
    ctx.stroke();
  }

  // -- Tonal edge: at most a hairline around the silhouette.
  bodyPath();
  ctx.strokeStyle = 'rgba(9,13,20,0.40)';
  ctx.lineWidth = Math.max(1, w * 0.0035);
  ctx.stroke();
}

/** The hero, painted (v6): new proportions — lower and wider than
 * v5's procedural car (height-to-width 0.54 → 0.45, on-screen width
 * 284 → 318) — and no longer drawn per frame. The hero is painted
 * ONCE onto an offscreen canvas at 4× display resolution: v5's
 * sculpted construction at the new ratio as the base, then painterly
 * layers worked over it — soft airbrush highlights, a sky-reflection
 * band, warm road bounce, pooled soft shadow shapes, extra glass
 * streaks, and a fine grain speckle across the paint. The game then
 * blits the cached sprite each frame; drift/roll is a transform on
 * the blit, and brake flare is a second painted variant (lights
 * baked "on"), so the flare never shimmers or re-renders. Steam,
 * heat shimmer and the road sheen stay live overlays, as before.
 * Rivals keep v5's procedural construction — the sprite is the
 * hero's alone. Lazy-built and cached per colour/light-state,
 * because this module is also imported under Node by the regression
 * harness, where no document exists and nothing paints. */
const HERO_W = 318;
const HERO_MODEL = carModel('MAKO');
const HERO_H_RATIO = CAR_STANCES[HERO_MODEL.stance].hRatio;
const heroSpriteCache = new Map();
let grainField = null;

function airbrush(g, x, y, r, rgb, a) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${rgb},${a})`);
  gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

function paintHeroSprite(color, brake) {
  const SS = 4;
  const w = HERO_W;
  const h = w * HERO_H_RATIO;
  const LW = w * 1.18; // contact shadow spills ≈9% past each flank
  const topPad = h * 0.12; // wing blade + endplates above the crown
  const carCx = LW / 2;
  const carBaseY = topPad + h;
  const LH = carBaseY + w * 0.115; // the pooled shadow below the tyres
  const c = document.createElement('canvas');
  c.width = Math.round(LW * SS);
  c.height = Math.round(LH * SS);
  const g = c.getContext('2d');
  g.scale(SS, SS);
  const y0 = carBaseY - h;
  // The base: the v8 measured construction (MAKO's model).
  drawCarRearFlat(g, carCx, carBaseY, w, color, brake, 'MAKO');
  // Painterly layers, clipped to the silhouette so nothing smudges
  // past the paintwork.
  g.save();
  carBodyPath(g, carCx, carBaseY, w, HERO_MODEL);
  g.clip();
  // Airbrush: a broad soft sweep of light across the deck and crown.
  airbrush(g, carCx - w * 0.05, y0 + h * 0.30, w * 0.62, '255,255,255', 0.16);
  // Haunch blooms, worked in deeper than the procedural pass.
  for (const s of [-1, 1]) airbrush(g, carCx + s * w * 0.40, y0 + h * 0.56, w * 0.34, '255,244,224', 0.26);
  // Clearcoat sweep (v12): one long lacquer reflection across the
  // rear panel at light height — an elongated sheen pooled over
  // both haunches, the layer that makes the paint read WET beside
  // the reference instead of chalky.
  {
    g.save();
    g.translate(carCx, y0 + h * 0.565);
    g.scale(1, 0.17);
    const cg = g.createRadialGradient(0, 0, 0, 0, 0, w * 0.54);
    cg.addColorStop(0, 'rgba(255,246,228,0.26)');
    cg.addColorStop(0.55, 'rgba(255,246,228,0.12)');
    cg.addColorStop(1, 'rgba(255,246,228,0)');
    g.fillStyle = cg;
    g.beginPath();
    g.arc(0, 0, w * 0.54, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  // Sky reflection: a cool band across the roof and deck shoulders.
  const skyRef = g.createLinearGradient(0, y0, 0, y0 + h * 0.30);
  skyRef.addColorStop(0, 'rgba(150,205,250,0.20)');
  skyRef.addColorStop(1, 'rgba(150,205,250,0)');
  g.fillStyle = skyRef;
  g.fillRect(carCx - w / 2, y0, w, h * 0.30);
  // Warm bounce off the sunlit road into the lower flanks.
  const bounce = g.createLinearGradient(0, y0 + h * 0.72, 0, carBaseY);
  bounce.addColorStop(0, 'rgba(255,166,88,0)');
  bounce.addColorStop(1, 'rgba(255,166,88,0.13)');
  g.fillStyle = bounce;
  g.fillRect(carCx - w / 2, y0 + h * 0.72, w, h * 0.28);
  // Soft shadow shapes: a gentle occlusion where the glass meets the
  // deck, depth pooled inside the arch wells, and the rear panel's
  // recess deepened.
  const glassShade = g.createLinearGradient(0, y0 + h * 0.42, 0, y0 + h * 0.56);
  glassShade.addColorStop(0, 'rgba(8,10,16,0.20)');
  glassShade.addColorStop(1, 'rgba(8,10,16,0)');
  g.fillStyle = glassShade;
  g.fillRect(carCx - w * 0.4, y0 + h * 0.42, w * 0.8, h * 0.14);
  airbrush(g, carCx - w * 0.420, carBaseY - h * 0.179, w * 0.13, '5,6,8', 0.35);
  airbrush(g, carCx + w * 0.428, carBaseY - h * 0.165, w * 0.11, '5,6,8', 0.35);
  const panelShade = g.createLinearGradient(0, y0 + h * 0.52, 0, y0 + h * 0.64);
  panelShade.addColorStop(0, 'rgba(0,0,0,0.16)');
  panelShade.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = panelShade;
  g.fillRect(carCx - w * 0.37, y0 + h * 0.52, w * 0.74, h * 0.12);
  // Light-cluster glow (v7 polish): the painted sprite bakes a
  // halo around each cluster and a hot heart in its middle, so the
  // lamps read as lit glass, not decals — stronger in the brake
  // variant, where the flare should bloom.
  for (const fx of [-0.19, 0.18]) {
    const lx = carCx + fx * w;
    const ly = carBaseY - h * 0.43;
    airbrush(g, lx, ly, w * 0.14, '255,84,50', brake ? 0.26 : 0.14);
    airbrush(g, lx, ly, w * 0.06, '255,176,120', brake ? 0.30 : 0.16);
  }
  // Grain: a fine speckle worked over the paint. One shared field,
  // identical in both light states, so the car never shimmers when
  // the brake state flips. (v12: thinned hard — at judging size the
  // v6 field's dark half read as DUST over the orange, the chalky
  // half of the matte problem. A whisper remains to break banding;
  // the gloss layers above do the talking now.)
  if (!grainField) {
    grainField = [];
    for (let i = 0; i < 2400; i += 1) {
      grainField.push({
        dx: hash01(i * 1.37 + 0.11) - 0.5,
        dy: hash01(i * 2.11 + 0.71),
        r: 0.5 + hash01(i * 3.71 + 0.31) * 0.9,
        dark: hash01(i * 5.13 + 0.53) > 0.46,
        a: 0.03 + hash01(i * 7.77 + 0.97) * 0.05,
      });
    }
  }
  for (let i = 0; i < grainField.length; i += 2) {
    const sp = grainField[i];
    const a = sp.a * (sp.dark ? 0.35 : 0.5);
    g.fillStyle = sp.dark ? `rgba(24,12,6,${a})` : `rgba(255,250,240,${a})`;
    g.beginPath();
    g.arc(carCx + sp.dx * w, y0 + sp.dy * h, sp.r, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
  // A second, softer reflection streak across the glass.
  g.save();
  carGlassPath(g, carCx, carBaseY, w, HERO_MODEL);
  g.clip();
  // A broad cool sheen pooled in the glass's upper half (v7), then
  // the sharper streak over it — the glass reads deeper.
  airbrush(g, carCx - w * 0.05, y0 + h * 0.15, w * 0.32, '210,235,255', 0.17);
  g.fillStyle = 'rgba(255,255,255,0.11)';
  g.beginPath();
  g.moveTo(carCx - w * 0.05, y0 + h * 0.42);
  g.lineTo(carCx + w * 0.09, y0 + h * 0.165);
  g.lineTo(carCx + w * 0.15, y0 + h * 0.165);
  g.lineTo(carCx + w * 0.02, y0 + h * 0.42);
  g.closePath();
  g.fill();
  g.restore();
  return { canvas: c, LW, LH, carCx, carBaseY, w };
}

function getHeroSprite(color, brake) {
  if (typeof document === 'undefined') return null;
  const key = `${color}|${brake ? 1 : 0}`;
  if (heroSpriteCache.has(key)) return heroSpriteCache.get(key);
  let sprite = null;
  try { sprite = paintHeroSprite(color, brake); } catch { sprite = null; }
  heroSpriteCache.set(key, sprite);
  return sprite;
}

/** Blit the painted hero at (cx, baseY) scaled to width w. Returns
 * false when no sprite can exist (headless) so the caller falls back
 * to the procedural car at the same new proportions. */
function drawHeroSprite(ctx, cx, baseY, w, color, brake) {
  const spr = getHeroSprite(color, brake);
  if (!spr) return false;
  const k = w / spr.w;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(spr.canvas, cx - spr.carCx * k, baseY - spr.carBaseY * k, spr.LW * k, spr.LH * k);
  return true;
}

/** Steam sprites (v4): pre-rendered soft billows, built once. Flat
 * low-alpha discs (v3) read as a uniform wash over whatever they
 * crossed; a radial-falloff cluster concentrates density where the
 * burst is born and lets the edges breathe, the way the reference's
 * steam reads — a near-opaque white heart inside a warm-grey cloud.
 * Lazy-built because this module is also imported under Node by the
 * regression harness, where no document exists and nothing draws. */
let steamSprites = null;
function getSteamSprites() {
  if (steamSprites || typeof document === 'undefined') return steamSprites;
  const S = 256;
  const blob = (g, cx, cy, r, rgb, a) => {
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r);
    gr.addColorStop(0, `rgba(${rgb},${a})`);
    gr.addColorStop(0.55, `rgba(${rgb},${a * 0.45})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(cx - r, cy - r, r * 2, r * 2);
  };
  const mk = (draw) => {
    const c = document.createElement('canvas');
    c.width = S; c.height = S;
    draw(c.getContext('2d'));
    return c;
  };
  // The warm-grey base billow: a cluster of falloff blobs, dense in
  // the middle, ragged at the edges — a silhouette, not a disc.
  const billow = mk((g) => {
    const blobs = [[128, 142, 88], [84, 122, 58], [174, 120, 62], [108, 96, 50], [152, 162, 58], [128, 170, 64], [66, 152, 40], [192, 150, 42], [100, 158, 46], [160, 92, 38]];
    for (const [x, y, r] of blobs) blob(g, x, y, r, '203,196,186', 0.5);
    // Bright heart-shadows: white worked into the cloud's middle so
    // the billow reads luminous against the road, not muddy.
    blob(g, 118, 132, 58, '242,246,246', 0.38);
    blob(g, 148, 152, 50, '242,246,246', 0.32);
  });
  // The dense heart: near-opaque white, slightly lopsided.
  const coreW = mk((g) => {
    blob(g, 128, 142, 86, '252,253,253', 0.88);
    blob(g, 102, 124, 54, '252,253,253', 0.82);
    blob(g, 156, 128, 50, '255,255,255', 0.78);
    blob(g, 130, 160, 56, '248,250,250', 0.8);
  });
  const coreB = mk((g) => {
    blob(g, 128, 142, 86, '255,148,58', 0.88);
    blob(g, 102, 124, 54, '255,176,84', 0.82);
    blob(g, 156, 128, 50, '255,198,112', 0.75);
    blob(g, 130, 160, 56, '255,168,76', 0.8);
  });
  // A wind-dragged tip: a soft streak, squashed flat.
  const tip = mk((g) => {
    g.save();
    g.translate(128, 128);
    g.scale(1, 0.36);
    blob(g, 0, 0, 122, '250,252,252', 0.6);
    g.restore();
  });
  steamSprites = { billow, coreW, coreB, tip };
  return steamSprites;
}

/** One steam burst in three layers (v4): a warm-grey base billow that
 * expands to three times its birth size while rising, a dense bright
 * core hugging the tyre contact patch (white, or orange on a burn),
 * and thin tips dragged backward toward the viewer, thinning out.
 * age01 is the puff's life fraction; r0 its birth radius. When `side`
 * is ±1 the burst is anchored at one rear wheel's OUTER shoulder (the
 * hero placement rule): the single core sits toward the wheel and the
 * billow pours outward beside the body instead of hiding behind it. */
function drawSteam(ctx, cx, baseY, r0, age01, burn, seed, side = 0) {
  const sp = getSteamSprites();
  const fade = Math.max(0, 1 - age01);
  const ramp = Math.min(1, 0.3 + age01 / 0.1 * 0.7);
  const a = ramp * Math.pow(fade, 0.65);
  const r = r0 * (1 + age01 * 2);
  const rise = r0 * age01 * 1.6;
  const jx = (hash01(seed * 1.7 + 3.1) - 0.5) * r * 0.3;
  const jy = (hash01(seed * 2.3 + 7.7) - 0.5) * r * 0.16;
  if (!sp) {
    // Headless fallback (never reached in a browser): one flat puff.
    ctx.fillStyle = `rgba(240,244,244,${0.4 * fade})`;
    ctx.beginPath();
    ctx.arc(cx, baseY - r * 0.3, r * 0.8, 0, 7);
    ctx.fill();
    return;
  }
  const img = (spr, x, y, w, h, alpha) => {
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.drawImage(spr, x - w / 2, y - h / 2, w, h);
  };
  // (c) The wind-dragged tips first, trailing down toward the viewer
  // and outward on the anchored side — they sit behind the billow.
  img(sp.tip, cx + jx + side * r * 0.55, baseY + r * (0.34 + age01 * 0.5), r * 2.7, r * 1.15, 0.5 * a);
  img(sp.tip, cx + jx * 1.3 - side * r * 0.3, baseY + r * (0.55 + age01 * 0.62), r * 2.1, r * 0.9, 0.34 * a);
  // (a) The warm-grey base billow: a main cloud and a smaller lobe
  // climbing behind it, so the burst has a silhouette that grows.
  const cy = baseY - r * 0.30 - rise + jy;
  img(sp.billow, cx + jx, cy, r * 3.6, r * 3.0, 0.95 * a);
  img(sp.billow, cx + jx * 1.5 - side * r * 0.25, cy - r * 0.42, r * 2.5, r * 2.1, 0.75 * a);
  // (b) The dense core at the tyre contact patch.
  const core = burn ? sp.coreB : sp.coreW;
  if (side !== 0) {
    img(core, cx - side * r * 0.18 + jx * 0.5, baseY - r * 0.20, r * 1.9, r * 1.9, 1.0 * a);
  } else {
    img(core, cx - r * 0.52, baseY - r * 0.18, r * 1.5, r * 1.5, 0.95 * a);
    img(core, cx + r * 0.52, baseY - r * 0.18, r * 1.5, r * 1.5, 0.95 * a);
  }
  ctx.globalAlpha = 1;
}

/** The wet-causeway sheen: an elongated specular streak trailing a car
 * on the road surface, plus red brake-glow reflections under the light
 * panel when the car is braking. strength scales with the weather. */
function drawSheen(ctx, cx, baseY, w, strength, brakeGlow) {
  if (w < 18) return;
  const len = w * 0.6;
  const g = ctx.createLinearGradient(0, baseY, 0, baseY + len);
  g.addColorStop(0, `rgba(215,238,250,${0.15 * strength})`);
  g.addColorStop(1, 'rgba(215,238,250,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.36, baseY);
  ctx.lineTo(cx + w * 0.36, baseY);
  ctx.lineTo(cx + w * 0.22, baseY + len);
  ctx.lineTo(cx - w * 0.22, baseY + len);
  ctx.closePath();
  ctx.fill();
  if (brakeGlow) {
    const g2 = ctx.createLinearGradient(0, baseY, 0, baseY + len * 0.8);
    g2.addColorStop(0, 'rgba(255,92,66,0.30)');
    g2.addColorStop(1, 'rgba(255,92,66,0)');
    ctx.fillStyle = g2;
    for (const s of [-1, 1]) {
      const lx = cx + s * w * 0.375;
      ctx.beginPath();
      ctx.moveTo(lx - w * 0.07, baseY);
      ctx.lineTo(lx + w * 0.07, baseY);
      ctx.lineTo(lx + w * 0.045, baseY + len * 0.8);
      ctx.lineTo(lx - w * 0.045, baseY + len * 0.8);
      ctx.closePath();
      ctx.fill();
    }
  }
}

/** A round canopy tree (v6): a short trunk under overlapping green
 * blobs, with a soft shadow pooled at its base. */
function drawCanopyTree(ctx, x, baseY, hgt, seed) {
  ctx.fillStyle = 'rgba(20,40,26,0.18)';
  ctx.beginPath();
  ctx.ellipse(x + hgt * 0.10, baseY - 1, hgt * 0.30, hgt * 0.05, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7A5C3E';
  ctx.fillRect(x - hgt * 0.03, baseY - hgt * 0.45, hgt * 0.06, hgt * 0.45);
  const blobs = [[0, 0.62, 0.30], [-0.20, 0.52, 0.22], [0.20, 0.52, 0.22], [0, 0.78, 0.24]];
  blobs.forEach(([fx, fy, fr], i) => {
    ctx.fillStyle = i % 2 ? '#2F9E5B' : '#27884C';
    ctx.beginPath();
    ctx.arc(x + fx * hgt + (hash01(seed + i * 3.3) - 0.5) * hgt * 0.05, baseY - fy * hgt, fr * hgt, 0, Math.PI * 2);
    ctx.fill();
  });
}

/** A palm tree (v6): a segmented trunk climbing a gentle lean, a
 * crown of layered fronds — curved tapered blades in two greens,
 * fanned and drooping, with two dead fronds hanging below — and a
 * soft shadow thrown across the shoulder toward the road. */
/** A palm's thrown shadow (v8 circuit pass): a long soft frond
 * shadow lying across the shoulder toward the road — shadows ON
 * the ground plane are what root the reference scene. `dir` points
 * from the palm toward the road. */
function drawPalmShadow(ctx, x, y1, d, dir) {
  ctx.fillStyle = 'rgba(18,40,28,0.20)';
  ctx.beginPath();
  ctx.ellipse(x + dir * d.halfW * 0.34, y1 + d.scale * 6, d.halfW * 0.52, Math.max(2, d.scale * 26), dir * -0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(18,40,28,0.13)';
  ctx.beginPath();
  ctx.ellipse(x + dir * d.halfW * 0.52, y1 + d.scale * 10, d.halfW * 0.34, Math.max(1.5, d.scale * 16), dir * -0.3, 0, Math.PI * 2);
  ctx.fill();
}

function drawPalm(ctx, x, baseY, hgt, seed) {
  ctx.fillStyle = 'rgba(24,44,30,0.18)';
  ctx.beginPath();
  ctx.ellipse(x - hgt * 0.16, baseY - hgt * 0.01, hgt * 0.40, hgt * 0.05, -0.06, 0, Math.PI * 2);
  ctx.fill();
  const lean = (hash01(seed * 1.3) - 0.5) * hgt * 0.14;
  const segN = 6;
  ctx.lineCap = 'round';
  for (let i = 0; i < segN; i += 1) {
    const t0 = i / segN;
    const t1 = (i + 0.92) / segN;
    ctx.strokeStyle = i % 2 ? '#8A6A4A' : '#77572F';
    ctx.lineWidth = Math.max(1.2, hgt * 0.055 * (1 - t0 * 0.35));
    ctx.beginPath();
    ctx.moveTo(x + lean * t0 * t0, baseY - hgt * t0 * 0.82);
    ctx.lineTo(x + lean * t1 * t1, baseY - hgt * t1 * 0.82);
    ctx.stroke();
  }
  const crownX = x + lean;
  const crownY = baseY - hgt * 0.82;
  ctx.fillStyle = '#6B4E2A';
  for (const f of [-0.03, 0.035]) {
    ctx.beginPath();
    ctx.arc(crownX + f * hgt, crownY + hgt * 0.03, Math.max(1, hgt * 0.028), 0, Math.PI * 2);
    ctx.fill();
  }
  // The crown in two rings (v7): a full outer fan of ten long,
  // wide, drooping blades, then a shorter inner ring in a lighter
  // green filling the middle — at mid-distance the crown now reads
  // as a dense palm head, not a few spare strokes.
  const frondBlade = (a, len, wdt, col) => {
    const ex = crownX + Math.sin(a) * len;
    const ey = crownY - Math.cos(a) * len * 0.34 + len * 0.36;
    const mx = crownX + Math.sin(a) * len * 0.55;
    const my = crownY - len * 0.32;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(crownX, crownY);
    ctx.quadraticCurveTo(mx - wdt * 0.4, my - wdt * 0.4, ex, ey);
    ctx.quadraticCurveTo(mx + wdt * 0.4, my + wdt * 0.4, crownX, crownY);
    ctx.closePath();
    ctx.fill();
    // The frond RIB (v8 sharpness): a hard dark centre line down
    // each blade on near palms, so blades read as separate leaves
    // with spines, never a green wash.
    if (wdt > 3.2) {
      ctx.strokeStyle = 'rgba(8,58,28,0.45)';
      ctx.lineWidth = Math.max(0.8, wdt * 0.2);
      ctx.beginPath();
      ctx.moveTo(crownX, crownY);
      ctx.quadraticCurveTo(mx, my, ex, ey);
      ctx.stroke();
    }
  };
  const fronds = 10;
  for (let i = 0; i < fronds; i += 1) {
    const a = (i / (fronds - 1) - 0.5) * 2.5;
    const len = hgt * (0.38 + hash01(seed * 3.1 + i * 7) * 0.12);
    frondBlade(a, len, Math.max(1, hgt * 0.042), i % 2 ? '#35B96B' : '#1E9E57');
  }
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 5 - 0.5) * 2.0 + 0.22;
    const len = hgt * (0.24 + hash01(seed * 5.7 + i * 11) * 0.07);
    frondBlade(a, len, Math.max(1, hgt * 0.034), i % 2 ? '#57C96F' : '#35B96B');
  }
  ctx.strokeStyle = '#A98A54';
  ctx.lineWidth = Math.max(1, hgt * 0.016);
  for (const f of [-0.5, 0.4]) {
    ctx.beginPath();
    ctx.moveTo(crownX, crownY + hgt * 0.01);
    ctx.quadraticCurveTo(crownX + f * hgt * 0.10, crownY + hgt * 0.10, crownX + f * hgt * 0.16, crownY + hgt * 0.17);
    ctx.stroke();
  }
}

/** A side building (v6): architecture, not a slab — a sunlit front
 * face and a shadow side face in the building's own hue toward the
 * road, a parapet cap with a lit top edge, a regular window grid
 * with a few panes lit warm (dimmer down the side face), roof
 * furniture (a water tank or an AC block), a soft ground shadow,
 * and greenery at the base. `d` is one projected road segment. */
function drawSideBuilding(ctx, d, side, seedV, town = false, far = false) {
  const hues = ['#B9CFE6', '#A5C2E0', '#CBDCEF'];
  // The FAR ROW (v10, building pass) is the same architecture read
  // through haze: paler, a touch smaller, its base lifted onto the
  // farther ground plane behind the street wall — three depths of
  // city (street wall / mid row / far row) under the skyline.
  const base = far ? shade(hues[d.idx % 3], 0.30) : hues[d.idx % 3];
  let bh = d.scale * 430 * (0.5 + hash01(d.idx * (side < 0 ? 1 : 77)));
  if (far) bh *= 0.78;
  else if (seedV > 0.82) bh *= 1.35; // now and then a taller slab among the low-rises
  const bw = d.scale * (side < 0 ? 470 : 430);
  // Town buildings (v8 circuit pass) stand HARD against the
  // roadside rail — face at 1.24 half-widths, no sand gap — where
  // the far-bank buildings keep their 1.5 offset, and the far row
  // (v10) stands behind them at 2.02.
  const off = far ? 2.02 : town ? 1.24 : 1.5;
  const x0 = side < 0 ? d.cxr - d.halfW * off - bw : d.cxr + d.halfW * off;
  const y1 = far ? d.projY - d.scale * 52 : d.projY;
  const top = y1 - bh;
  const tag = side < 0 ? 0 : 900;
  // Soft ground shadow pooled at the base.
  ctx.fillStyle = 'rgba(20,16,12,0.16)';
  ctx.beginPath();
  ctx.ellipse(x0 + bw / 2, y1 - bh * 0.01, bw * 0.58, Math.max(2, bh * 0.045), 0, 0, Math.PI * 2);
  ctx.fill();
  // The shadow side face, toward the road: a slanted quad in the
  // building's own hue darkened.
  const inset = bw * 0.16;
  const rise = bh * 0.055;
  const sx = side < 0 ? x0 + bw : x0;
  const sdx = side < 0 ? inset : -inset;
  ctx.fillStyle = shade(base, -0.24);
  ctx.beginPath();
  ctx.moveTo(sx, top);
  ctx.lineTo(sx + sdx, top - rise);
  ctx.lineTo(sx + sdx, y1 - rise);
  ctx.lineTo(sx, y1);
  ctx.closePath();
  ctx.fill();
  // Dim windows down the side face.
  const rowsS = bh > 130 ? 5 : 3;
  for (let wy = 0; wy < rowsS; wy += 1) {
    if (hash01(d.idx * 41 + wy * 13 + tag) < 0.4) continue;
    ctx.fillStyle = 'rgba(14,40,74,0.40)';
    ctx.fillRect(sx + sdx * 0.5 - bw * 0.028, top - rise * 0.4 + bh * (0.14 + wy * (0.72 / rowsS)), bw * 0.056, bh * (0.5 / rowsS));
  }
  // The sunlit front face.
  ctx.fillStyle = base;
  ctx.fillRect(x0, top, bw, bh);
  // Parapet: a cap strip with a lit top edge.
  ctx.fillStyle = shade(base, -0.14);
  ctx.fillRect(x0, top, bw, bh * 0.07);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(x0, top, bw, Math.max(1, bh * 0.014));
  // ROOFLINE VARIETY (v10, building pass): no two plots cap the
  // same way — a set-back penthouse on some, a stepped parapet on
  // others, a proud cornice band on the rest — so the street wall's
  // skyline jitters the way a real coast town's does. (The far row
  // keeps its plain cap: at its depth a cap is all that reads.)
  if (!far) {
    const roofKind = hash01(d.idx * 7.13 + tag);
    if (roofKind > 0.66 && bh > 90) {
      // Penthouse: a smaller block set back on the roof, capped,
      // with one lit slit of window.
      const pw2 = bw * 0.46;
      const ph2 = bh * 0.10;
      const px2 = x0 + bw * 0.16;
      ctx.fillStyle = shade(base, -0.05);
      ctx.fillRect(px2, top - ph2, pw2, ph2);
      ctx.fillStyle = shade(base, -0.18);
      ctx.fillRect(px2, top - ph2, pw2, ph2 * 0.22);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(px2, top - ph2, pw2, Math.max(1, ph2 * 0.07));
      ctx.fillStyle = hash01(d.idx * 3.9 + tag) > 0.5 ? 'rgba(245,198,29,0.85)' : 'rgba(18,48,92,0.5)';
      ctx.fillRect(px2 + pw2 * 0.18, top - ph2 * 0.62, pw2 * 0.26, ph2 * 0.34);
    } else if (roofKind > 0.33) {
      // Stepped parapet: a second, narrower cap climbing one side.
      ctx.fillStyle = shade(base, -0.10);
      const sw2 = bw * 0.55;
      const sx2 = hash01(d.idx * 5.3 + tag) > 0.5 ? x0 : x0 + bw - sw2;
      ctx.fillRect(sx2, top - bh * 0.045, sw2, bh * 0.045);
      ctx.fillStyle = 'rgba(255,255,255,0.30)';
      ctx.fillRect(sx2, top - bh * 0.045, sw2, Math.max(1, bh * 0.010));
    } else {
      // Cornice: a proud band under the cap, a hair wider than the
      // face, throwing a thin shadow line beneath it.
      ctx.fillStyle = shade(base, -0.07);
      ctx.fillRect(x0 - bw * 0.02, top + bh * 0.075, bw * 1.04, bh * 0.032);
      ctx.fillStyle = 'rgba(10,30,55,0.18)';
      ctx.fillRect(x0 - bw * 0.02, top + bh * 0.107, bw * 1.04, Math.max(1, bh * 0.010));
    }
  }
  // Roof furniture: a water tank on some plots, an AC block on others.
  if (!far && seedV > 0.62) {
    const tx = x0 + bw * 0.60;
    const tw2 = bw * 0.15;
    ctx.fillStyle = '#7E97B4';
    ctx.fillRect(tx, top - bh * 0.11, tw2, bh * 0.11);
    ctx.beginPath();
    ctx.ellipse(tx + tw2 / 2, top - bh * 0.11, tw2 / 2, bh * 0.022, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(10,46,92,0.35)';
    ctx.fillRect(tx, top - bh * 0.045, tw2, Math.max(1, bh * 0.012));
  } else if (!far && seedV > 0.3) {
    ctx.fillStyle = '#8FA9C4';
    ctx.fillRect(x0 + bw * 0.24, top - bh * 0.075, bw * 0.18, bh * 0.075);
    ctx.strokeStyle = 'rgba(10,46,92,0.4)';
    ctx.lineWidth = Math.max(1, d.scale * 3);
    ctx.strokeRect(x0 + bw * 0.24, top - bh * 0.075, bw * 0.18, bh * 0.075);
  }
  // The window grid: regular rows and columns, a few panes lit warm.
  const cols = bw > 140 ? 4 : 3;
  const rowsF = bh > 130 ? 5 : 3;
  for (let wy = 0; wy < rowsF; wy += 1) for (let wx = 0; wx < cols; wx += 1) {
    if (hash01(d.idx * 31 + wy * 7 + wx * 3 + tag) < (far ? 0.55 : 0.28)) continue;
    const px = x0 + bw * (0.10 + wx * (0.8 / cols));
    const py = top + bh * (0.15 + wy * (0.74 / rowsF));
    const pw = bw * (0.5 / cols);
    const ph = bh * (0.44 / rowsF);
    ctx.fillStyle = hash01(d.idx * 91 + wy * 3 + wx + tag / 3) > 0.85 ? 'rgba(245,198,29,0.9)' : 'rgba(18,48,92,0.48)';
    ctx.fillRect(px, py, pw, ph);
    // Window MULLIONS (v8 sharpness): on the big near facades each
    // pane gets its cross — a hard hairline cross, not a flat slab.
    if (town && bw > 130) {
      ctx.fillStyle = 'rgba(226,238,248,0.5)';
      ctx.fillRect(px + pw / 2 - 0.6, py, 1.2, ph);
      ctx.fillRect(px, py + ph / 2 - 0.6, pw, 1.2);
    }
  }
  // BALCONIES (v10, building pass): on the tall near facades, a
  // slab stepping out under one window in three, with a railing of
  // thin uprights and a shadow pooled beneath the slab — the small
  // horizontal accents that break a flat grid into a lived-in wall.
  if (!far && bh > 150 && bw > 120) {
    const rowsB = bh > 130 ? 5 : 3;
    for (let wy = 1; wy < rowsB; wy += 1) {
      for (let wx = 0; wx < cols; wx += 1) {
        if (hash01(d.idx * 53 + wy * 11 + wx * 7 + tag) < 0.62) continue;
        const px = x0 + bw * (0.10 + wx * (0.8 / cols));
        const pw = bw * (0.5 / cols);
        const py = top + bh * (0.15 + wy * (0.74 / rowsB)) + bh * (0.44 / rowsB);
        ctx.fillStyle = 'rgba(10,30,55,0.20)';
        ctx.fillRect(px - pw * 0.08, py + bh * 0.016, pw * 1.16, Math.max(1, bh * 0.010));
        ctx.fillStyle = shade(base, -0.22);
        ctx.fillRect(px - pw * 0.08, py, pw * 1.16, Math.max(1.4, bh * 0.016));
        ctx.strokeStyle = 'rgba(10,38,72,0.55)';
        ctx.lineWidth = Math.max(0.8, bw * 0.004);
        const railH = bh * 0.045;
        ctx.beginPath();
        for (let u = 0; u <= 4; u += 1) {
          const ux = px - pw * 0.08 + (pw * 1.16 * u) / 4;
          ctx.moveTo(ux, py);
          ctx.lineTo(ux, py - railH);
        }
        ctx.moveTo(px - pw * 0.08, py - railH);
        ctx.lineTo(px + pw * 1.08, py - railH);
        ctx.stroke();
      }
    }
  }
  // Town ground floor (v8 circuit pass): a garage/shutter door
  // with hard slat lines and a darker frame, the way the reference
  // street reads — workshops standing right on the causeway.
  if (town) {
    const dw = bw * 0.52;
    const dh = bh * 0.30;
    const dx = x0 + bw * 0.10;
    const dy = y1 - dh;
    ctx.fillStyle = '#7E97B4';
    ctx.fillRect(dx, dy, dw, dh);
    ctx.fillStyle = 'rgba(10,46,92,0.38)';
    const slats = Math.max(3, Math.floor(dh / Math.max(3, bh * 0.045)));
    for (let s2 = 1; s2 < slats; s2 += 1) ctx.fillRect(dx, dy + (dh / slats) * s2, dw, Math.max(1, bh * 0.012));
    ctx.strokeStyle = 'rgba(10,46,92,0.55)';
    ctx.lineWidth = Math.max(1.2, d.scale * 3);
    ctx.strokeRect(dx, dy, dw, dh);
    // A lit shop window beside the shutter on some plots.
    if (seedV > 0.45) {
      ctx.fillStyle = 'rgba(245,198,29,0.85)';
      ctx.fillRect(x0 + bw * 0.70, dy + dh * 0.12, bw * 0.20, dh * 0.62);
      ctx.strokeStyle = 'rgba(10,46,92,0.5)';
      ctx.lineWidth = Math.max(1, d.scale * 2.4);
      ctx.strokeRect(x0 + bw * 0.70, dy + dh * 0.12, bw * 0.20, dh * 0.62);
    }
    // SIGN + AWNING (v10, building pass): a navy fascia board over
    // the ground floor naming the shop, and a striped awning
    // slanting out beneath it — gold and cream canvas, the coast
    // town's street furniture. Big plots only, where type reads.
    if (bw > 150) {
      const names = ['CAFÉ', 'HOTEL', 'BAKERY', 'TIDE BAR', 'SAIL LOUNGE', 'PIER 9', 'CHANDLERY', 'OYSTER CO.'];
      const nm = names[Math.floor(hash01(d.idx * 19.7 + tag) * names.length) % names.length];
      const sw3 = bw * 0.78;
      const sh3 = bh * 0.072;
      const sx3 = x0 + bw * 0.08;
      const sy3 = dy - sh3 - bh * 0.055;
      ctx.fillStyle = '#0A2E5C';
      ctx.fillRect(sx3, sy3, sw3, sh3);
      ctx.fillStyle = 'rgba(245,198,29,0.9)';
      ctx.fillRect(sx3, sy3 + sh3 - Math.max(1, sh3 * 0.10), sw3, Math.max(1, sh3 * 0.10));
      ctx.fillStyle = '#FFF3D6';
      ctx.font = `700 ${Math.round(sh3 * 0.62)}px 'Barlow Condensed', sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(nm, sx3 + sw3 / 2, sy3 + sh3 * 0.72);
      // The awning: five stripes slanting down and out from the wall.
      const aw = bw * 0.86;
      const ax = x0 + bw * 0.05;
      const ay = dy - bh * 0.012;
      const drop = bh * 0.045;
      const out = bw * 0.05;
      for (let sIdx = 0; sIdx < 5; sIdx += 1) {
        ctx.fillStyle = sIdx % 2 === 0 ? '#F5C61D' : '#FFF3D6';
        const ax0 = ax + (aw * sIdx) / 5;
        const ax1 = ax + (aw * (sIdx + 1)) / 5;
        ctx.beginPath();
        ctx.moveTo(ax0, ay - drop);
        ctx.lineTo(ax1, ay - drop);
        ctx.lineTo(ax1 + out, ay);
        ctx.lineTo(ax0 + out, ay);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(10,30,55,0.25)';
      ctx.fillRect(ax + out, ay, aw, Math.max(1, bh * 0.008));
    }
    // The building's shadow thrown toward the road across the
    // pavement — soft shapes ON the ground plane (v8 circuit pass).
    ctx.fillStyle = 'rgba(20,30,44,0.15)';
    ctx.beginPath();
    ctx.ellipse(side < 0 ? x0 + bw + bw * 0.10 : x0 - bw * 0.10, y1 + bh * 0.012, bw * 0.24, Math.max(2, bh * 0.034), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Greenery at the base: a canopy tree on some plots, bushes on all.
  // (The far row skips it — saturated green would pop straight
  // through the haze the row exists to create.)
  if (!far && hash01(d.idx * 7.7 + tag / 22) > 0.45) {
    drawCanopyTree(ctx, side < 0 ? x0 - bw * 0.10 : x0 + bw * 1.02, y1, bh * 0.42, d.idx * 3 + tag / 45);
  }
  if (!far) {
    ctx.fillStyle = '#2E8B4F';
    ctx.globalAlpha = 0.85;
    for (let b = 0; b < 3; b += 1) {
      const br = bw * (0.07 + hash01(d.idx * 13 + b * 7 + tag) * 0.04);
      ctx.beginPath();
      ctx.ellipse(x0 + bw * (0.16 + b * 0.3), y1 - br * 0.4, br, br * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

/** The whole race view: sky, sea, buildings, the causeway, the field. */
export function drawRace(ctx, race) {
  const { width: W, height: H } = VIEW;
  const player = race.player;
  const segs = race.road.segments;
  const n = segs.length;
  const marksBySeg = new Map();
  for (const m of race.marks ?? []) {
    if (!marksBySeg.has(m.seg)) marksBySeg.set(m.seg, []);
    marksBySeg.get(m.seg).push(m.x);
  }
  const baseIdx = Math.floor(player.z / SEG_LEN);
  const baseOff = (player.z % SEG_LEN) / SEG_LEN;
  // Sky (v10, weather pass): a richer gradient — deep azure at the
  // zenith, a warm breath low over the sea — so the light in the
  // frame has somewhere to come from.
  const sky = ctx.createLinearGradient(0, 0, 0, HORIZON + 60);
  if (race.squall) {
    sky.addColorStop(0, '#47648C');
    sky.addColorStop(0.45, '#7490B2');
    sky.addColorStop(0.8, '#A9BCCB');
    sky.addColorStop(1, '#C3D2DE');
  } else {
    sky.addColorStop(0, '#1F7FE0');
    sky.addColorStop(0.38, '#2E8FE8');
    sky.addColorStop(0.68, '#6FC3F2');
    sky.addColorStop(0.9, '#BDE7F8');
    sky.addColorStop(1, '#D9F2FB');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, HORIZON + 40);
  // The SUN (v10): a soft glare source high over the right-hand
  // sea — a broad warm halo, a brighter heart, and a faint second
  // ring, all radial falloff so it reads as light in the air, not
  // a disc pasted on the sky. In a squall it collapses to a pale
  // smudge behind the murk. It sits in the sky only; nothing of it
  // crosses the road.
  {
    const sx = W * 0.795;
    const sy = 66;
    const halo = ctx.createRadialGradient(sx, sy, 0, sx, sy, W * 0.30);
    if (race.squall) {
      halo.addColorStop(0, 'rgba(226,232,236,0.34)');
      halo.addColorStop(0.4, 'rgba(210,220,228,0.14)');
      halo.addColorStop(1, 'rgba(210,220,228,0)');
    } else {
      halo.addColorStop(0, 'rgba(255,236,190,0.55)');
      halo.addColorStop(0.35, 'rgba(255,224,160,0.22)');
      halo.addColorStop(1, 'rgba(255,224,160,0)');
    }
    ctx.fillStyle = halo;
    ctx.fillRect(sx - W * 0.30, 0, W * 0.60, HORIZON + 40);
    if (!race.squall) {
      const core = ctx.createRadialGradient(sx, sy, 0, sx, sy, 64);
      core.addColorStop(0, 'rgba(255,252,238,0.95)');
      core.addColorStop(0.55, 'rgba(255,240,200,0.55)');
      core.addColorStop(1, 'rgba(255,240,200,0)');
      ctx.fillStyle = core;
      ctx.fillRect(sx - 64, sy - 64, 128, 128);
      ctx.strokeStyle = 'rgba(255,244,214,0.16)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(sx, sy, 96, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // Clouds: soft clusters drifting slowly with the sea wind.
  // (v9 sweep: these were painted UNDER the sky fill for eight
  // versions — the gradient rect came after them and erased every
  // one. The reference sky carries soft cloud shapes; now ours
  // does too.)
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let k = 0; k < 5; k += 1) {
    const cx = ((hash01(k * 17.3) * (W + 360) - race.time * (6 + k * 2)) % (W + 360) + W + 360) % (W + 360) - 180;
    const cy = 34 + hash01(k * 29.7) * 120;
    const cw = 90 + hash01(k * 7.9) * 130;
    for (let b = 0; b < 4; b += 1) {
      ctx.beginPath();
      ctx.ellipse(cx + (b - 1.5) * cw * 0.24, cy + (b % 2) * 7, cw * (0.30 - Math.abs(b - 1.5) * 0.06), cw * 0.13, 0, 0, 7);
      ctx.fill();
    }
  }
  // Sea on both sides.
  ctx.fillStyle = race.squall ? '#187BB0' : '#12B5E5';
  ctx.fillRect(0, HORIZON - 26, W, 66);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  for (let i = 0; i < 14; i += 1) {
    const wx = hash01(i * 7 + Math.floor(race.time * 0.4)) * W;
    ctx.fillRect(wx, HORIZON - 18 + (i % 4) * 13, 26 + (i % 3) * 14, 2.5);
  }
  // City skyline (v6): a layer of blue glass towers on the horizon,
  // behind the far bank — a vertical gradient, deep base to pale
  // top, a few lit window speckles on the taller towers, and an
  // atmospheric haze pooled at their feet.
  {
    const base = HORIZON - 24;
    const grad = ctx.createLinearGradient(0, base - 225, 0, base);
    if (race.squall) {
      grad.addColorStop(0, 'rgba(148,168,190,0.62)');
      grad.addColorStop(1, 'rgba(84,110,140,0.80)');
    } else {
      grad.addColorStop(0, 'rgba(150,196,238,0.72)');
      grad.addColorStop(1, 'rgba(64,116,184,0.92)');
    }
    ctx.fillStyle = grad;
    const towers = [];
    for (let i = 0; i < 15; i += 1) {
      const tw = 34 + hash01(i * 7.3) * 54;
      // Raised (v7): the far-bank row in front tops out ~130px over
      // the sea line, so the glass towers now stand 85–215px tall —
      // their crowns clear the bank and the layer reads as a city
      // on the horizon instead of hiding behind the slabs.
      const th = Math.min(215, 85 + hash01(i * 3.9) * 120 + (i % 5 === 2 ? 30 : 0));
      const tx = i * 92 - 40 + hash01(i * 11.7) * 30;
      towers.push({ tx, tw, th });
      ctx.fillRect(tx, base - th, tw, th);
      if (hash01(i * 5.1) > 0.55) ctx.fillRect(tx + tw * 0.18, base - th - 9, tw * 0.3, 9);
    }
    // A pale crown line on each tower so the silhouettes separate
    // from the sky even where the gradient runs light.
    ctx.fillStyle = 'rgba(230,244,255,0.45)';
    for (const t of towers) ctx.fillRect(t.tx, base - t.th, t.tw, 2.5);
    for (let i = 0; i < towers.length; i += 1) {
      const t = towers[i];
      if (t.th < 90) continue;
      for (let s = 0; s < 9; s += 1) {
        if (hash01(i * 131.7 + s * 17.3) < 0.45) continue;
        ctx.fillStyle = hash01(i * 57.9 + s * 7.1) > 0.6 ? 'rgba(245,214,130,0.55)' : 'rgba(230,244,255,0.40)';
        ctx.fillRect(t.tx + 4 + hash01(i * 31.3 + s * 3.7) * (t.tw - 9), base - t.th + 6 + hash01(i * 17.9 + s * 9.3) * (t.th - 14), 2.6, 3.6);
      }
    }
    const haze = ctx.createLinearGradient(0, base - 34, 0, base + 6);
    haze.addColorStop(0, 'rgba(217,242,251,0)');
    haze.addColorStop(1, 'rgba(217,242,251,0.22)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, base - 34, W, 40);
  }
  // Far bank: flat building silhouettes. (v9 sweep: kept LOW —
  // 30–85px — so the glass skyline behind it reads as the horizon
  // city and the two layers stop competing as one pale slab row.)
  const bankCols = ['#A9C6E4', '#8FB2D9', '#BCD2EA', '#7FA3CC'];
  for (let i = 0; i < 16; i += 1) {
    const bw = 52 + hash01(i * 3) * 70;
    const bh = 30 + hash01(i * 5) * 55;
    const bx = i * 84 - 30 + Math.sin(i * 12.9) * 8;
    ctx.fillStyle = bankCols[i % bankCols.length];
    ctx.globalAlpha = 0.75;
    ctx.fillRect(bx, HORIZON - 24 - bh, bw, bh);
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(10,46,92,0.35)';
    ctx.fillRect(bx, HORIZON - 24 - bh, bw, 3);
    for (let wy = 0; wy < 3; wy += 1) for (let wx = 0; wx < 3; wx += 1) {
      if (hash01(i * 131 + wy * 7 + wx) > 0.62) {
        ctx.fillStyle = hash01(i * 57 + wy * 3 + wx) > 0.8 ? 'rgba(245,198,29,0.85)' : 'rgba(10,46,92,0.4)';
        ctx.fillRect(bx + bw * (0.16 + wx * 0.3), HORIZON - 24 - bh + bh * (0.18 + wy * 0.28), bw * 0.13, bh * 0.13);
      }
    }
  }
  // Horizon HAZE (v10, weather pass): a band of lit air lying over
  // the waterline, swallowing the feet of the far bank and the
  // skyline alike, so the city's far layer sits IN the distance
  // instead of standing on a hard line. It fades out well above
  // the bank's roofs and never reaches the road.
  {
    const hz = ctx.createLinearGradient(0, HORIZON - 96, 0, HORIZON + 16);
    if (race.squall) {
      hz.addColorStop(0, 'rgba(195,211,222,0)');
      hz.addColorStop(0.75, 'rgba(195,211,222,0.30)');
      hz.addColorStop(1, 'rgba(195,211,222,0.42)');
    } else {
      hz.addColorStop(0, 'rgba(217,242,251,0)');
      hz.addColorStop(0.72, 'rgba(217,242,251,0.26)');
      hz.addColorStop(1, 'rgba(226,246,252,0.40)');
    }
    ctx.fillStyle = hz;
    ctx.fillRect(0, HORIZON - 96, W, 112);
  }
  // Road segments: bend offsets accumulate NEAR to FAR (from the player
  // outward), then the road is painted far to near.
  const DRAW = 56;
  const offsets = [];
  {
    let x = 0;
    let dx = -(segAt(race, baseIdx).curve * baseOff) * 0.6;
    for (let i = 0; i < DRAW; i += 1) {
      offsets.push(x);
      x += dx;
      dx += segAt(race, baseIdx + i).curve * 0.028;
    }
  }
  const drawn = [];
  for (let i = DRAW - 1; i >= 0; i -= 1) {
    const idx = (baseIdx + i) % n;
    const seg = segs[idx];
    const pr = project(i - baseOff);
    const cxr = W / 2 - offsets[i] * pr.scale * 14 - player.x * pr.halfW * 0.92;
    drawn.push({ idx, seg, scale: pr.scale, projY: pr.y, halfW: pr.halfW, cxr, zDist: i - baseOff });
  }
  // The painted road as a lookup (v7 containment): the strips above
  // are the single source of truth for where the road IS on screen.
  // Every car — hero and rivals — is positioned against this
  // line and clamped inside the guardrails painted at ±1.14 road
  // half-widths, so no car can ever render outside the rails, on
  // straights or bends, at any depth. (The old entity placement
  // used a separate curve approximation that drifted hundreds of
  // pixels away from the painted road mid-bend.)
  const roadAsc = drawn.slice().reverse(); // ascending zDist
  const roadAt = (q) => {
    if (q <= roadAsc[0].zDist) return roadAsc[0];
    const last = roadAsc[roadAsc.length - 1];
    if (q >= last.zDist) return last;
    for (let i = 0; i < roadAsc.length - 1; i += 1) {
      const a = roadAsc[i];
      const b = roadAsc[i + 1];
      if (q >= a.zDist && q <= b.zDist) {
        const t = (q - a.zDist) / ((b.zDist - a.zDist) || 1);
        return { cxr: a.cxr + (b.cxr - a.cxr) * t, halfW: a.halfW + (b.halfW - a.halfW) * t };
      }
    }
    return last;
  };
  const clampToRails = (cx, road, halfCar) => {
    const lim = Math.max(0, road.halfW * 1.14 - halfCar - 1);
    return Math.max(road.cxr - lim, Math.min(road.cxr + lim, cx));
  };
  // Power poles (v6) run down the left bank, one every five
  // segments. Their screen positions are projected up front so the
  // sagging wires can be strung between consecutive pole tops
  // during the far-to-near pass below.
  const poleTops = new Map();
  drawn.forEach((d, i) => {
    if (d.idx % 5 === 2 && d.scale > 0.045) {
      poleTops.set(i, {
        x: d.cxr - d.halfW * 1.42,
        baseY: d.projY,
        top: d.projY - d.scale * 300,
        armW: d.scale * 95,
        scale: d.scale,
      });
    }
  });
  // Shoulders (sand) under the road.
  ctx.fillStyle = race.squall ? '#C9B896' : '#F6E3B4';
  ctx.fillRect(0, HORIZON + 30, W, H - HORIZON);
  for (let i = 0; i < drawn.length; i += 1) {
    const d = drawn[i];
    const next = drawn[i + 1] ?? d;
    const y1 = d.projY;
    const y2 = i === drawn.length - 1 ? H + 40 : next.projY;
    if (y2 <= y1) continue;
    const alt = d.idx % 2 === 0;
    // Sand shoulder.
    ctx.fillStyle = race.squall ? '#C9B896' : '#F6E3B4';
    ctx.beginPath();
    ctx.moveTo(d.cxr - d.halfW * 1.5, y1);
    ctx.lineTo(d.cxr + d.halfW * 1.5, y1);
    ctx.lineTo(next.cxr + next.halfW * 1.5, y2);
    ctx.lineTo(next.cxr - next.halfW * 1.5, y2);
    ctx.closePath();
    ctx.fill();
    // Asphalt (v10, Cio's silk order — pushing v9's clean road
    // further): the base tone now DRIFTS smoothly from strip to
    // strip (roadTone: slow waves between two close blues), so no
    // banding step survives anywhere on the surface; the tyre
    // polish is one feathered gradient across the whole width —
    // dark only where tyres actually run in the three lanes, air
    // between — instead of three hard-edged bands; the shading
    // patches are radial-gradient blobs whose edges dissolve; and
    // the edge lines are tapered quads that follow the road's
    // perspective instead of stacked rectangles. Still NO speckle,
    // NO scatter — the variation is all large-scale and soft.
    ctx.fillStyle = roadTone(d.idx);
    ctx.beginPath();
    ctx.moveTo(d.cxr - d.halfW, y1);
    ctx.lineTo(d.cxr + d.halfW, y1);
    ctx.lineTo(next.cxr + next.halfW, y2);
    ctx.lineTo(next.cxr - next.halfW, y2);
    ctx.closePath();
    ctx.fill();
    // Tyre polish as a single feathered gradient (v10): peaks at
    // the three lane centres (−0.67 / 0 / +0.67 of the half-width),
    // fully transparent between them and at the edges.
    {
      const pg = ctx.createLinearGradient(d.cxr - d.halfW, 0, d.cxr + d.halfW, 0);
      const dark = 'rgba(20,30,45,0.055)';
      const clear = 'rgba(20,30,45,0)';
      pg.addColorStop(0, clear);
      pg.addColorStop(0.08, clear);
      pg.addColorStop(0.165, dark);
      pg.addColorStop(0.25, clear);
      pg.addColorStop(0.415, clear);
      pg.addColorStop(0.5, dark);
      pg.addColorStop(0.585, clear);
      pg.addColorStop(0.75, clear);
      pg.addColorStop(0.835, dark);
      pg.addColorStop(0.92, clear);
      pg.addColorStop(1, clear);
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.moveTo(d.cxr - d.halfW, y1);
      ctx.lineTo(d.cxr + d.halfW, y1);
      ctx.lineTo(next.cxr + next.halfW, y2);
      ctx.lineTo(next.cxr - next.halfW, y2);
      ctx.closePath();
      ctx.fill();
    }
    // Solid edge lines as tapered quads (v10), kept subtle.
    ctx.fillStyle = 'rgba(243,239,226,0.8)';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(d.cxr + s * d.halfW * 0.925, y1);
      ctx.lineTo(d.cxr + s * d.halfW * 0.96, y1);
      ctx.lineTo(next.cxr + s * next.halfW * 0.96, y2);
      ctx.lineTo(next.cxr + s * next.halfW * 0.925, y2);
      ctx.closePath();
      ctx.fill();
    }
    // A long soft shading patch across the lanes, now and then —
    // a radial blob (v10), feathered to nothing at its rim.
    if (d.scale > 0.05 && d.idx % 17 === 5) {
      const pcx = d.cxr + d.halfW * 0.18;
      const pcy = (y1 + y2) / 2;
      const pr2 = d.halfW * 0.95;
      const pgr = ctx.createRadialGradient(pcx, pcy, 0, pcx, pcy, pr2);
      pgr.addColorStop(0, 'rgba(16,28,44,0.11)');
      pgr.addColorStop(0.6, 'rgba(16,28,44,0.05)');
      pgr.addColorStop(1, 'rgba(16,28,44,0)');
      ctx.fillStyle = pgr;
      ctx.save();
      ctx.translate(pcx, pcy);
      ctx.scale(1, Math.max(0.08, ((y2 - y1) * 1.1) / pr2));
      ctx.translate(-pcx, -pcy);
      ctx.beginPath();
      ctx.arc(pcx, pcy, pr2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // The paved KERB strip (v8 circuit pass): on the sea side the
    // composition is rail → pale pavement → open water; in town
    // stretches the land side is paved too, up to the shopfronts.
    {
      const strip = (s) => {
        ctx.fillStyle = alt ? '#C9CFD6' : '#BFC7CF';
        ctx.beginPath();
        ctx.moveTo(d.cxr + s * d.halfW * 1.15, y1);
        ctx.lineTo(d.cxr + s * d.halfW * 1.52, y1);
        ctx.lineTo(next.cxr + s * next.halfW * 1.52, y2);
        ctx.lineTo(next.cxr + s * next.halfW * 1.15, y2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(70,84,100,0.5)';
        ctx.fillRect(Math.min(d.cxr + s * d.halfW * 1.15, next.cxr + s * next.halfW * 1.15), y1, Math.max(1, d.halfW * 0.02), Math.max(1, y2 - y1));
      };
      if (d.scale > 0.03) {
        strip(1);
        if ((d.idx % 26) < 15) strip(-1);
      }
    }
    // Flood water over the asphalt.
    if (isFlooded(race, d.idx, player.lap)) {
      ctx.fillStyle = 'rgba(18,140,195,0.55)';
      ctx.beginPath();
      ctx.moveTo(d.cxr - d.halfW, y1);
      ctx.lineTo(d.cxr + d.halfW, y1);
      ctx.lineTo(next.cxr + next.halfW, y2);
      ctx.lineTo(next.cxr - next.halfW, y2);
      ctx.closePath();
      ctx.fill();
    }
    // Tyre marks are NOT drawn here — they are ribbons, painted
    // in one pass after the strip loop (below), because a mark
    // laid across many segments must be ONE continuous shape: per-
    // strip quads break into separate rectangles wherever the
    // trail's centre swings faster than the mark's own width.
    // Red-white kerbs bite the edges wherever the road really
    // bends — near enough to read as kerbs (v9 sweep: at distance
    // they shrank into the same confetti Cio rejected). v10: quads,
    // so the kerb flows around the bend instead of staircasing.
    if (Math.abs(d.seg.curve) >= 3 && d.scale > 0.05) {
      ctx.fillStyle = d.idx % 2 === 0 ? '#D8402E' : '#F3EFE2';
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(d.cxr + s * d.halfW * 0.93, y1);
        ctx.lineTo(d.cxr + s * d.halfW, y1);
        ctx.lineTo(next.cxr + s * next.halfW, y2);
        ctx.lineTo(next.cxr + s * next.halfW * 0.93, y2);
        ctx.closePath();
        ctx.fill();
      }
    }
    // Lane dashes (v9, Cio's order): the reference's asphalt
    // carries exactly TWO divider lines of LONG white dashes —
    // nothing else sprinkled on the road. The dividers sit at
    // ±0.34 of the half-width (three lanes); a dash runs two
    // segments, the gap two segments, and each dash fills its
    // strips end to end, so the perspective does the spacing —
    // long near the camera, fine at the horizon. (The v8 scheme —
    // a centre dash on even segments plus offset stubs on odd
    // ones — scattered short marks all over the surface.)
    if (d.idx % 4 < 2) {
      ctx.fillStyle = 'rgba(243,239,226,0.94)';
      for (const s of [-1, 1]) {
        const c1 = d.cxr + s * d.halfW * 0.34;
        const c2 = next.cxr + s * next.halfW * 0.34;
        const w1 = Math.max(0.8, d.halfW * 0.014);
        const w2 = Math.max(0.8, next.halfW * 0.014);
        ctx.beginPath();
        ctx.moveTo(c1 - w1, y1);
        ctx.lineTo(c1 + w1, y1);
        ctx.lineTo(c2 + w2, y2 + 0.5);
        ctx.lineTo(c2 - w2, y2 + 0.5);
        ctx.closePath();
        ctx.fill();
      }
    }
    // The START/FINISH LINE (v10, looping-circuit pass): a
    // checkered band across the full asphalt at segment 0 — the
    // lap line itself, two rows of eight squares laid as quads so
    // the chequers taper with the road. The gantry at segment 2
    // stands over it; every lap crosses this band.
    if (d.idx === 0) {
      const rowsF = 2;
      const colsF = 8;
      for (let r = 0; r < rowsF; r += 1) {
        const f0 = r / rowsF;
        const f1 = (r + 1) / rowsF;
        const ya = y1 + (y2 - y1) * f0;
        const yb = y1 + (y2 - y1) * f1;
        const ca = d.cxr + (next.cxr - d.cxr) * f0;
        const cb = d.cxr + (next.cxr - d.cxr) * f1;
        const ha = d.halfW + (next.halfW - d.halfW) * f0;
        const hb = d.halfW + (next.halfW - d.halfW) * f1;
        for (let c = 0; c < colsF; c += 1) {
          ctx.fillStyle = (c + r) % 2 === 0 ? '#101318' : '#F3EFE2';
          const t0 = -1 + (c / colsF) * 2;
          const t1 = -1 + ((c + 1) / colsF) * 2;
          ctx.beginPath();
          ctx.moveTo(ca + t0 * ha, ya);
          ctx.lineTo(ca + t1 * ha, ya);
          ctx.lineTo(cb + t1 * hb, yb);
          ctx.lineTo(cb + t0 * hb, yb);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
    // Guardrails (v6): a continuous metal rail flowing with the
    // road along both edges of the causeway, replacing the old
    // kerb posts. Posts (white, orange-capped) are planted every
    // other segment; the rail band is strung from this segment's
    // edge to the next's, so it bends with the road instead of
    // floating as straight stickers — a lit top strip, a mid face,
    // and a shaded underside. The band paints over each post's
    // midriff, leaving the orange cap above the rail and white
    // below it, the way the reference's posts read.
    if (d.scale > 0.035) {
      for (const s of [-1, 1]) {
        const x1 = d.cxr + s * d.halfW * 1.14;
        const x2 = next.cxr + s * next.halfW * 1.14;
        const top1 = d.scale * 96;
        const bot1 = d.scale * 54;
        const top2 = next.scale * 96;
        const bot2 = next.scale * 54;
        if (d.idx % 2 === 0) {
          const pw = Math.max(1.6, d.scale * 10);
          const capH = d.scale * 15;
          ctx.fillStyle = '#F3EFE2';
          ctx.fillRect(x1 - pw / 2, y1 - top1 - capH, pw, top1 + capH);
          ctx.fillStyle = '#F97A1E';
          ctx.fillRect(x1 - pw / 2, y1 - top1 - capH, pw, capH);
        }
        const band = (f0, f1, col) => {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(x1, y1 - top1 + (top1 - bot1) * f0);
          ctx.lineTo(x2, y2 - top2 + (top2 - bot2) * f0);
          ctx.lineTo(x2, y2 - top2 + (top2 - bot2) * f1);
          ctx.lineTo(x1, y1 - top1 + (top1 - bot1) * f1);
          ctx.closePath();
          ctx.fill();
        };
        band(0, 0.30, '#EDF2F6');
        band(0.30, 0.72, '#C3D0DC');
        band(0.72, 1, '#8496A8');
      }
    }
    // Street lamps (Cio, 3 Dec): tall navy poles alternating sides,
    // an arm reaching over the road, a warm lamp head.
    if (d.idx % 6 === 0 && d.scale > 0.05) {
      const s = (d.idx / 6) % 2 === 0 ? -1 : 1;
      const lx = d.cxr + s * d.halfW * 1.32;
      const lh = d.scale * 215;
      const lw = Math.max(2, d.scale * 7);
      ctx.fillStyle = '#14335F';
      ctx.fillRect(lx - lw / 2, y1 - lh, lw, lh);
      ctx.fillRect(s < 0 ? lx : lx - d.halfW * 0.3, y1 - lh, d.halfW * 0.3, lw);
      ctx.fillStyle = '#F5C61D';
      ctx.beginPath();
      ctx.arc(lx - s * d.halfW * 0.28, y1 - lh + lw, Math.max(2, d.scale * 9), 0, Math.PI * 2);
      ctx.fill();
    }
    // Power poles with sagging wires (v6): poles pass at road speed
    // down the left bank. Each wire is strung when its FAR pole is
    // drawn, so the nearer pole — and any building in between —
    // paints over the wire's ends. Three catenaries per span: one
    // from the pole top, two from the crossarm tips.
    if (poleTops.has(i)) {
      const p = poleTops.get(i);
      const q = poleTops.get(i + 5);
      if (q) {
        ctx.strokeStyle = 'rgba(10,26,46,0.50)';
        ctx.lineWidth = Math.max(1, p.scale * 2);
        for (const f of [-0.5, 0, 0.5]) {
          const x1 = p.x + f * p.armW;
          const x2 = q.x + f * q.armW;
          const y1w = f === 0 ? p.top : p.top + p.scale * 16;
          const y2w = f === 0 ? q.top : q.top + q.scale * 16;
          const sag = Math.abs(x2 - x1) * 0.10 + Math.abs(y2w - y1w) * 0.22 + 3;
          ctx.beginPath();
          ctx.moveTo(x1, y1w);
          ctx.quadraticCurveTo((x1 + x2) / 2, Math.max(y1w, y2w) + sag, x2, y2w);
          ctx.stroke();
        }
      }
      const pw = Math.max(1.6, p.scale * 8);
      ctx.fillStyle = '#4A3A2C';
      ctx.fillRect(p.x - pw / 2, p.top, pw, p.baseY - p.top);
      ctx.fillStyle = '#38291D';
      ctx.fillRect(p.x - p.armW / 2, p.top + p.scale * 10, p.armW, Math.max(1.4, p.scale * 7));
      ctx.fillStyle = '#D9F2FB';
      for (const f of [-0.5, 0.5]) {
        ctx.beginPath();
        ctx.arc(p.x + f * p.armW, p.top + p.scale * 8, Math.max(1, p.scale * 3.4), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // A round speed sign on its own post, now and then.
    if (d.idx % 15 === 7 && d.scale > 0.07 && d.scale < 0.5) {
      const sx = d.cxr + d.halfW * 1.3;
      const sh = d.scale * 120;
      ctx.fillStyle = '#14335F';
      ctx.fillRect(sx - 1.5, y1 - sh, 3, sh);
      ctx.fillStyle = '#FFF3D6';
      ctx.beginPath();
      ctx.arc(sx, y1 - sh, d.scale * 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#D8402E';
      ctx.lineWidth = Math.max(1.5, d.scale * 5);
      ctx.stroke();
      ctx.fillStyle = '#14335F';
      ctx.font = `700 ${Math.max(6, d.scale * 26)}px 'Barlow Condensed'`;
      ctx.textAlign = 'center';
      ctx.fillText('50', sx, y1 - sh + d.scale * 9);
    }
    // Chevron boards on the outside of the hard corners, warning yellow.
    if (Math.abs(d.seg.curve) >= 3 && d.idx % 8 === 3 && d.scale > 0.06 && d.scale < 0.5) {
      const side = d.seg.curve > 0 ? -1 : 1; // outside of the bend
      const bx = d.cxr + side * d.halfW * 1.45;
      const bh = d.scale * 150;
      const bw = d.scale * 300;
      ctx.fillStyle = '#14335F';
      ctx.fillRect(bx - 2, y1 - bh * 0.55, 4, bh * 0.55);
      ctx.fillStyle = '#F5C61D';
      ctx.fillRect(bx - bw / 2, y1 - bh, bw, bh * 0.52);
      ctx.strokeStyle = '#14335F';
      ctx.lineWidth = Math.max(1.5, d.scale * 6);
      ctx.strokeRect(bx - bw / 2, y1 - bh, bw, bh * 0.52);
      ctx.fillStyle = '#14335F';
      const dir = d.seg.curve > 0 ? 1 : -1;
      for (let cix = 0; cix < 2; cix += 1) {
        const ccx = bx + (cix - 0.5) * bw * 0.42;
        const ccy = y1 - bh * 0.74;
        const cs = bw * 0.13;
        ctx.beginPath();
        ctx.moveTo(ccx - dir * cs * 0.4, ccy - cs * 0.55);
        ctx.lineTo(ccx + dir * cs * 0.55, ccy);
        ctx.lineTo(ccx - dir * cs * 0.4, ccy + cs * 0.55);
        ctx.lineTo(ccx - dir * cs * 0.05, ccy);
        ctx.closePath(); ctx.fill();
      }
    }
    // The start gantry (v8 circuit pass): dark steel posts and a
    // band of hard-edged gold chevrons with a green centre motif —
    // the reference gantry's language — over the home straight.
    if (d.idx === 2 && d.scale > 0.05 && d.scale < 0.5) {
      const gh = d.scale * 430;
      ctx.fillStyle = '#1E242C';
      ctx.fillRect(d.cxr - d.halfW * 1.3, y1 - gh, Math.max(2, d.scale * 9), gh);
      ctx.fillRect(d.cxr + d.halfW * 1.3, y1 - gh, Math.max(2, d.scale * 9), gh);
      ctx.fillStyle = '#141A21';
      ctx.fillRect(d.cxr - d.halfW * 1.3, y1 - gh, d.halfW * 2.6, d.scale * 92);
      const chH = d.scale * 92;
      const chW = d.halfW * 0.30;
      for (let i = 0; i < 7; i += 1) {
        const cxp = d.cxr - d.halfW * 1.05 + i * d.halfW * 0.34;
        ctx.fillStyle = i === 3 ? '#2FBF71' : '#F5C61D';
        ctx.beginPath();
        ctx.moveTo(cxp, y1 - gh + chH * 0.16);
        ctx.lineTo(cxp + chW * 0.72, y1 - gh + chH * 0.5);
        ctx.lineTo(cxp, y1 - gh + chH * 0.84);
        ctx.lineTo(cxp + chW * 0.34, y1 - gh + chH * 0.5);
        ctx.closePath();
        ctx.fill();
      }
      if (d.scale > 0.16) {
        ctx.fillStyle = '#F5C61D';
        ctx.font = `700 ${Math.round(d.scale * 40)}px 'Barlow Condensed', sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('T I D E B R E A K', d.cxr, y1 - gh + d.scale * 122);
      }
    }
    // A lighthouse on its rock, out in the right-hand sea.
    if (d.idx % 113 === 55 && d.scale > 0.05 && d.scale < 0.45) {
      const lx = d.cxr + d.halfW * 2.7;
      const lh = d.scale * 460;
      const lw = d.scale * 120;
      ctx.fillStyle = '#7A6A52';
      ctx.beginPath();
      ctx.moveTo(lx - lw * 1.3, y1); ctx.lineTo(lx - lw * 0.5, y1 - lh * 0.16);
      ctx.lineTo(lx + lw * 0.5, y1 - lh * 0.16); ctx.lineTo(lx + lw * 1.3, y1);
      ctx.closePath(); ctx.fill();
      for (let band = 0; band < 4; band += 1) {
        ctx.fillStyle = band % 2 === 0 ? '#F3EFE2' : '#D8402E';
        const bw2 = lw * (1 - band * 0.13);
        ctx.fillRect(lx - bw2 / 2, y1 - lh * (0.16 + band * 0.19), bw2, lh * 0.19);
      }
      ctx.fillStyle = '#14335F';
      ctx.fillRect(lx - lw * 0.3, y1 - lh * 0.98, lw * 0.6, lh * 0.1);
      ctx.fillStyle = '#F5C61D';
      ctx.beginPath(); ctx.arc(lx, y1 - lh * 0.93, Math.max(1.5, d.scale * 11), 0, 7); ctx.fill();
    }
    // Buoys bobbing in the right-hand water.
    if (d.idx % 23 === 11 && d.scale > 0.06) {
      const bx = d.cxr + d.halfW * 1.95;
      const bob = Math.sin(race.time * 2 + d.idx) * d.scale * 9;
      const bs = d.scale * 46;
      ctx.fillStyle = '#D8402E';
      ctx.beginPath();
      ctx.moveTo(bx - bs / 2, y1 + bob); ctx.lineTo(bx + bs / 2, y1 + bob);
      ctx.lineTo(bx + bs * 0.22, y1 - bs * 0.7 + bob); ctx.lineTo(bx - bs * 0.22, y1 - bs * 0.7 + bob);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#F3EFE2';
      ctx.fillRect(bx - bs * 0.36, y1 - bs * 0.38 + bob, bs * 0.72, bs * 0.2);
    }
    // A sailboat out on the bay (v8 circuit pass): one white-sailed
    // accent against the water, small against the skyline.
    if (d.idx % 41 === 17 && d.scale > 0.05 && d.scale < 0.5) {
      const bx = d.cxr + d.halfW * 2.35;
      const bs = d.scale * 95;
      const bob = Math.sin(race.time * 1.2 + d.idx * 2.0) * d.scale * 4;
      const by = y1 + bob;
      ctx.fillStyle = '#0A2E5C';
      ctx.beginPath();
      ctx.moveTo(bx - bs * 0.30, by);
      ctx.lineTo(bx + bs * 0.30, by);
      ctx.lineTo(bx + bs * 0.18, by + bs * 0.10);
      ctx.lineTo(bx - bs * 0.20, by + bs * 0.10);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#3A4A5C';
      ctx.lineWidth = Math.max(1, bs * 0.03);
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx, by - bs * 0.62);
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(bx + bs * 0.03, by - bs * 0.60);
      ctx.lineTo(bx + bs * 0.03, by - bs * 0.04);
      ctx.lineTo(bx + bs * 0.30, by - bs * 0.04);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#E8F2FA';
      ctx.beginPath();
      ctx.moveTo(bx - bs * 0.03, by - bs * 0.55);
      ctx.lineTo(bx - bs * 0.03, by - bs * 0.04);
      ctx.lineTo(bx - bs * 0.24, by - bs * 0.04);
      ctx.closePath();
      ctx.fill();
    }
    // Side buildings: architecture from the helper — two faces,
    // window grids, parapets, roof furniture, greenery. Town
    // stretches (v8 circuit pass): deterministic 15-segment runs
    // where the left bank becomes a street wall — shutter-fronted
    // town buildings HARD against the rail every 5 segments; the
    // right bank stays sparse over the water.
    const townStretch = (d.idx % 26) < 15;
    if (d.scale > 0.06 && d.scale < 0.42) {
      if (townStretch && d.idx % 5 === 0) drawSideBuilding(ctx, d, -1, hash01(d.idx * 3.3), true);
      else if (d.idx % 9 === 0) drawSideBuilding(ctx, d, -1, hash01(d.idx * 3.3), false);
      if (d.idx % 13 === 0) drawSideBuilding(ctx, d, 1, hash01(d.idx * 4.1), false);
      // The FAR ROW (v10): paler, raised, plainer buildings behind
      // both banks — the third depth of city between the street
      // wall and the glass skyline.
      if (d.idx % 8 === 4) drawSideBuilding(ctx, d, -1, hash01(d.idx * 6.7), false, true);
      if (d.idx % 17 === 9) drawSideBuilding(ctx, d, 1, hash01(d.idx * 8.3), false, true);
    }
    // Palm trees: clustered along both banks at varied sizes,
    // never mid-road — layered fronds, and (v8) a thrown frond
    // shadow across the shoulder toward the road, plus a second
    // smaller palm in the cluster half the time.
    if (d.idx % 7 === 3 && d.scale > 0.05 && d.scale < 0.55) {
      const px = d.cxr + d.halfW * 1.58 + (hash01(d.idx * 3.7) - 0.5) * d.halfW * 0.2;
      const ph = d.scale * 400 * (0.85 + hash01(d.idx * 9.1) * 0.4);
      drawPalmShadow(ctx, px, y1, d, -1);
      drawPalm(ctx, px, y1, ph, d.idx * 1.7);
      if (hash01(d.idx * 4.3) > 0.5) drawPalm(ctx, px + d.halfW * 0.3, y1, ph * 0.68, d.idx * 2.9);
    }
    if (d.idx % 11 === 6 && d.scale > 0.05 && d.scale < 0.55) {
      const px = d.cxr - d.halfW * 1.62 + (hash01(d.idx * 5.3) - 0.5) * d.halfW * 0.2;
      const ph = d.scale * 370 * (0.85 + hash01(d.idx * 8.7) * 0.4);
      drawPalmShadow(ctx, px, y1, d, 1);
      drawPalm(ctx, px, y1, ph, d.idx * 2.3);
      if (hash01(d.idx * 5.9) > 0.55) drawPalm(ctx, px - d.halfW * 0.3, y1, ph * 0.66, d.idx * 3.7);
    }
  }
  // Skid-mark RIBBONS (v10): every mark the physics laid, drawn
  // as continuous tapered ribbons over the finished road. Marks
  // are chained into runs by continuity — consecutive segments
  // whose mark centres sit close belong to the same tyre line —
  // and each run is filled as ONE polygon through the strips' own
  // geometry, so a braking trail reads as an unbroken black
  // streak curving with the road. (Two earlier attempts failed
  // the frame test: per-strip rectangles stepped at every seam,
  // and per-strip quads tore into separate patches wherever the
  // trail's centre swung faster than the mark's own width.)
  if (marksBySeg.size) {
    const DRAWN = drawn.length;
    const entryFor = (m) => drawn[DRAWN - 1 - m] ?? null; // the strip at offset m ahead
    const byOffset = new Map();
    for (const [seg, xs] of marksBySeg) {
      const m = ((seg - baseIdx) % n + n) % n;
      if (m >= DRAWN) continue;
      // Collapse the segment's raw marks to LINE REPRESENTATIVES:
      // the physics calls addMarks every step while a car brakes,
      // so one segment can hold a hundred near-identical entries
      // for a single tyre line. Cluster values within 0.09 and
      // keep each cluster's mean — a braking car's pair (±0.16
      // around its centre) stays two lines; the duplicates vanish.
      // (Without this, the chaining below fans the duplicates into
      // dozens of crossing ribbons — solid black wedges.)
      const sorted = [...xs].sort((a, b) => a - b);
      const reps = [];
      for (const x of sorted) {
        const cur = reps[reps.length - 1];
        if (cur && x - cur.max <= 0.09) { cur.sum += x; cur.count += 1; cur.max = x; }
        else reps.push({ sum: x, count: 1, max: x });
      }
      byOffset.set(m, reps.map((r) => r.sum / r.count));
    }
    const openRuns = [];
    const offsetsDesc = [...byOffset.keys()].sort((a, b) => b - a);
    for (const m of offsetsDesc) {
      for (const x of byOffset.get(m)) {
        let best = null;
        let bestD = 0.35;
        for (const r of openRuns) {
          if (r.lastM !== m + 1) continue;
          const dd = Math.abs(r.lastX - x);
          if (dd < bestD) { bestD = dd; best = r; }
        }
        if (best) { best.secs.push({ m, x }); best.lastM = m; best.lastX = x; }
        else openRuns.push({ lastM: m, lastX: x, secs: [{ m, x }] });
      }
    }
    // Two passes per ribbon (v12): a wide, faint SHOULDER that
    // feathers the streak into the asphalt, then a narrower, much
    // darker CORE with a defined read. The v10 single pass (0.40
    // alpha, 0.0425 half-width) washed out at judging size — the
    // brake frame's streaks were there but apologetic. The core
    // stays a ribbon (its width still tracks the strip's own
    // halfW), so a trail darkens without ever becoming a wedge.
    const ribbonPath = (pts, factor, floor) => {
      const left = [];
      const right = [];
      for (const [cx, y, halfW] of pts) {
        const wHalf = Math.max(floor, halfW * factor);
        left.push([cx - wHalf, y]);
        right.push([cx + wHalf, y]);
      }
      ctx.beginPath();
      ctx.moveTo(left[0][0], left[0][1]);
      for (let i = 1; i < left.length; i += 1) ctx.lineTo(left[i][0], left[i][1]);
      for (let i = right.length - 1; i >= 0; i -= 1) ctx.lineTo(right[i][0], right[i][1]);
      ctx.closePath();
    };
    for (const run of openRuns) {
      let pts = [];
      for (const s of run.secs) {
        const e = entryFor(s.m);
        if (!e) continue;
        pts.push([e.cxr + s.x * e.halfW * 0.92, e.projY - 0.5, e.halfW]);
      }
      const lastSec = run.secs[run.secs.length - 1];
      const eN = entryFor(lastSec.m - 1) ?? entryFor(lastSec.m);
      if (eN && pts.length) {
        pts.push([eN.cxr + lastSec.x * eN.halfW * 0.92, eN.projY + 0.5, eN.halfW]);
      }
      if (pts.length < 2) continue;
      // Centreline smoothing (v12): one point per segment made the
      // v10 ribbon a chain of straight quads — invisible at 0.40
      // alpha, but at the darker v12 core every seam stepped, and a
      // swinging trail read as a zigzag crack instead of rubber.
      // A light 3-point smooth on the centre, then each span
      // subdivided in thirds, and the polygon follows a curve.
      if (pts.length > 2) {
        const sm = pts.map((p, i) => {
          if (i === 0 || i === pts.length - 1) return p;
          const a = pts[i - 1];
          const b = pts[i + 1];
          return [(a[0] + p[0] * 2 + b[0]) / 4, p[1], (a[2] + p[2] * 2 + b[2]) / 4];
        });
        const sub = [];
        for (let i = 0; i < sm.length - 1; i += 1) {
          const p = sm[i];
          const q = sm[i + 1];
          sub.push(p);
          for (const t of [1 / 3, 2 / 3]) {
            sub.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]);
          }
        }
        sub.push(sm[sm.length - 1]);
        pts = sub;
      }
      ctx.fillStyle = 'rgba(24,22,20,0.20)';
      ribbonPath(pts, 0.068, 1.2);
      ctx.fill();
      ctx.fillStyle = 'rgba(16,15,14,0.62)';
      ribbonPath(pts, 0.046, 0.9);
      ctx.fill();
    }
  }
  // The staged foreground palm's frond shadow (v8 circuit pass):
  // long soft frond-shaped patches fanning across the road's right
  // shoulder — drawn on the road, under the cars, before the palm
  // itself is painted over the frame edge after the entities.
  if (race.heroPalm) {
    ctx.fillStyle = 'rgba(18,40,28,0.17)';
    for (const [sx, sy, rx, ry, rot] of [[W * 0.88, H - 96, 300, 30, -0.42], [W * 0.82, H - 48, 380, 36, -0.30], [W * 0.94, H - 170, 240, 24, -0.55]]) {
      ctx.beginPath();
      ctx.ellipse(sx, sy, rx, ry, rot, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Entities, far to near.
  const entities = [];
  for (const r of race.racers) {
    if (r.isPlayer) continue;
    entities.push({ kind: 'racer', obj: r, dz: relDist(race, r.z) });
  }
  // No traffic entities (v11): only the field renders — the hero
  // and the named rivals, every one a sports car from the eighteen.
  for (const p of race.puffs ?? []) if (!p.hero) entities.push({ kind: 'puff', obj: p, dz: relDist(race, p.z) });
  entities.sort((a, b) => b.dz - a.dz);
  for (const e of entities) {
    if (e.dz < 200 || e.dz > SEG_LEN * 40) continue;
    const pr = project(e.dz / SEG_LEN);
    const projY = pr.y;
    const halfW = pr.halfW;
    // Positioned against the PAINTED road at this depth (v7), not a
    // separate curve approximation — the car sits where the road is.
    const road = roadAt(e.dz / SEG_LEN);
    let cxr = road.cxr + e.obj.x * halfW * 0.92;
    const w = halfW * 0.52;
    if (e.kind === 'puff') {
      const o = e.obj;
      // The sprite billow is drawn ~3.6 puff-radii wide, so a rival's
      // birth radius is kept compact: the burst hugs her wheels like
      // the reference's trails instead of washing over her whole car.
      drawSteam(ctx, cxr, projY + 4, Math.min(40, halfW * 0.06), o.age / o.life, o.burn, o.seed);
      continue;
    }
    if (w < 8) continue;
    // Containment (v7): the car's whole body — allowing a margin
    // for the drift yaw's wider swept corner — stays inside the
    // guardrail lines at its depth. Wheels never cross the rail.
    {
      // The three-quarter body is asymmetric: under yaw its far
      // corner sweeps wider than the near one, so the allowance
      // grows a touch past v7's symmetric margin.
      const yawGrow = e.obj.yaw ? 1.09 : 1;
      cxr = clampToRails(cxr, road, (w / 2) * yawGrow);
    }
    {
      drawSheen(ctx, cxr, projY + 6, w, race.squall ? 1.5 : 0.75, false);
      ctx.save();
      if (e.obj.yaw) {
        // Yaw, plus body roll: a shear that leans the top of the car
        // out of the corner by ~2 degrees at full drift lock.
        ctx.translate(cxr, projY + 6);
        ctx.rotate(e.obj.yaw * 0.085);
        ctx.transform(1, 0, e.obj.yaw * 0.05, 1, 0, 0);
        ctx.translate(-cxr, -(projY + 6));
      }
      drawCarRearFlat(ctx, cxr, projY + 6, w, e.obj.def.color, false, e.obj.def.name);
      ctx.restore();
      if (w > 60) {
        ctx.font = `700 ${Math.round(w * 0.13)}px 'Barlow Condensed', sans-serif`;
        ctx.textAlign = 'center';
        const label = e.obj.isBaron ? `⚑ ${e.obj.driver}` : e.obj.driver.split(' ')[0];
        const tw = ctx.measureText(label).width + 12;
        const lx = Math.max(tw / 2 + 4, Math.min(W - tw / 2 - 4, cxr));
        // The plate floats above THIS model's roof line (v8: car
        // heights now vary per model, 0.55–0.63 of width).
        const topY = projY + 6 - w * carHRatio(e.obj.def.name);
        ctx.fillStyle = 'rgba(6,32,68,0.88)';
        ctx.fillRect(lx - tw / 2, topY - w * 0.20, tw, w * 0.17);
        ctx.fillStyle = '#FFF3D6';
        ctx.fillText(label, lx, topY - w * 0.07);
      }
    }
  }
  // The staged foreground palm (v8 circuit pass): ONE large palm
  // at the right frame edge in the staged frames — trunk rising
  // off-frame, crown overhanging the road — the reference frame's
  // foreground anchor. Drawn over the cars, under the HUD.
  if (race.heroPalm) drawPalm(ctx, W * 0.955, H + 18, 500, 7.7);
  // Spray behind the player when steaming through flood.
  if (race.spray > 0) {
    ctx.fillStyle = 'rgba(220,235,238,0.5)';
    for (let i = 0; i < 12; i += 1) {
      const px = W / 2 + (hash01(i * 13 + Math.floor(race.time * 9)) - 0.5) * 420;
      const py = H - 60 - hash01(i * 7 + Math.floor(race.time * 9)) * 130;
      ctx.beginPath();
      ctx.arc(px, py, 8 + hash01(i) * 20, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // The hero's own steam (v4 placement rule): each puff is anchored at
  // a rear wheel's OUTER shoulder — wheel centre plus 15% of the car's
  // width outward — so the burst billows BESIDE the wide hero body
  // instead of hiding behind it, then drifts further out and down
  // toward the viewer as it ages. Drawn before the car, so the cloud
  // tucks behind the flank and pours out past it.
  const heroW = HERO_W;
  // The hero follows the painted road's bend at his own depth and
  // is clamped inside the rails like every other car (v7). On a
  // straight this reduces to the old W/2 − player.x·130 exactly;
  // on a bend he now tracks the road instead of being left behind
  // by it, and at the steering extremes he rides the rail line
  // instead of crossing it onto the sand.
  const heroRoad = roadAt(56 * (1 - Math.sqrt(((H - 142) - HORIZON) / (H - HORIZON))));
  const heroCx = clampToRails(heroRoad.cxr + player.x * (heroRoad.halfW * 0.92 - 130), heroRoad, heroW / 2 + 8);
  race.heroCx = heroCx;
  for (const p of race.puffs ?? []) {
    if (!p.hero) continue;
    const side = (p.x - player.x) >= 0 ? 1 : -1;
    // Anchored at the outer shoulder of the v9 silhouette: the
    // (smaller, tucked) wheel centres sit at −0.420 / +0.428 of
    // width — wheel centre plus 15% of width outward, per the v4
    // placement rule, puts the burst just past each haunch (0.486)
    // so it pours out beside the body, not behind it.
    const anchor = side < 0 ? 0.57 : 0.578;
    const px = heroCx + side * heroW * anchor + (p.x - player.x) * 60 + side * p.age * 42 + p.age * 22;
    const py = (H - 142) + 2 + p.age * 40;
    drawSteam(ctx, px, py, Math.round(heroW * 0.155), p.age / p.life, p.burn, p.seed, side);
  }
  // The hero car, seen from a camera a little higher and farther back.
  // Brake lights follow the pedal: lit only while the brake is held.
  const heroY = H - 142 + (race.shake > 0 ? (hash01(Math.floor(race.time * 40)) - 0.5) * 8 : 0);
  drawSheen(ctx, heroCx, heroY, heroW, race.squall ? 1.5 : 0.75, race.brakeHeld);
  ctx.save();
  if (race.playerYaw) {
    ctx.translate(heroCx, heroY);
    ctx.rotate(race.playerYaw * 0.085);
    ctx.transform(1, 0, race.playerYaw * 0.05, 1, 0, 0);
    ctx.translate(-heroCx, -heroY);
  }
  // The painted sprite (v6); headless, the procedural car at the
  // same lowered proportions stands in.
  if (!drawHeroSprite(ctx, heroCx, heroY, heroW, player.def.color, race.brakeHeld)) {
    drawCarRearFlat(ctx, heroCx, heroY, heroW, player.def.color, race.brakeHeld, player.def.name);
  }
  ctx.restore();
  drawWind(ctx, race);
  drawHeroWind(ctx, race);
  // Rain.
  if (race.squall) {
    ctx.strokeStyle = 'rgba(230,238,240,0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 70; i += 1) {
      const rx = (hash01(i * 17 + Math.floor(race.time * 3)) * W + race.time * 130) % W;
      const ry = (hash01(i * 23) * H + race.time * 620) % H;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 7, ry + 22);
    }
    ctx.stroke();
  }
}

/** Wind, felt three ways: air streaks that stream past with speed, sand
 * wisps the sea wind drags across the causeway, and spray blowing off
 * the water. All of it strengthens with the car's speed. */
function drawWind(ctx, race) {
  const { width: W, height: H } = VIEW;
  const speedRatio = Math.min(1, race.player.speed / 300);
  const t = race.time;
  // Air streaks: thin lines rushing backward, denser and longer at speed.
  const streaks = Math.floor(6 + speedRatio * 22);
  ctx.strokeStyle = `rgba(255,250,238,${0.1 + speedRatio * 0.22})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < streaks; i += 1) {
    const seedN = i * 37.7;
    const sx = ((hash01(seedN) * W * 1.4 - t * (500 + speedRatio * 1500) * (0.6 + hash01(seedN + 1) * 0.7)) % (W * 1.4) + W * 1.4) % (W * 1.4) - W * 0.2;
    const sy = 120 + hash01(seedN + 2) * (H - 320);
    const len = 30 + speedRatio * 130 * (0.5 + hash01(seedN + 3));
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + len, sy - len * 0.04);
  }
  ctx.stroke();
  // Speed streaks at the frame edges (v3): at pace, the air tears past
  // the camera in long lines confined to the outer bands of the frame.
  if (speedRatio > 0.5) {
    ctx.strokeStyle = `rgba(255,250,238,${0.14 + speedRatio * 0.2})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i < 14; i += 1) {
      const seedN = i * 59.3 + 900;
      const sx = ((hash01(seedN) * W * 1.4 - t * (700 + speedRatio * 1700) * (0.6 + hash01(seedN + 1) * 0.7)) % (W * 1.4) + W * 1.4) % (W * 1.4) - W * 0.2;
      if (sx > 175 && sx < W - 175) continue;
      const sy = 140 + hash01(seedN + 2) * (H - 380);
      const len = 60 + speedRatio * 170 * (0.5 + hash01(seedN + 3));
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + len, sy - len * 0.04);
    }
    ctx.stroke();
  }
  // Sand wisps crossing the road, blown from the left bank.
  for (let i = 0; i < 5; i += 1) {
    const seedN = i * 51.3;
    const wx = ((hash01(seedN) * W * 1.3 + t * (140 + speedRatio * 200)) % (W * 1.3)) - W * 0.15;
    const wy = H - 190 - hash01(seedN + 1) * 190 + Math.sin(t * 1.7 + seedN) * 9;
    const ww = 60 + hash01(seedN + 2) * 90;
    ctx.fillStyle = `rgba(232,214,164,${0.1 + speedRatio * 0.08})`;
    ctx.beginPath();
    ctx.ellipse(wx, wy, ww, ww * 0.13, -0.05, 0, Math.PI * 2);
    ctx.fill();
  }
  // Sea spray lifting off the water on the right bank.
  for (let i = 0; i < 4; i += 1) {
    const seedN = i * 77.9;
    const px = W * 0.72 + hash01(seedN) * W * 0.26;
    const py = HORIZON + 16 - ((t * 26 + seedN * 40) % 60);
    ctx.fillStyle = 'rgba(235,246,248,0.20)';
    ctx.beginPath();
    ctx.ellipse(px, py, 22 + hash01(seedN + 1) * 26, 6 + hash01(seedN + 2) * 5, -0.15, 0, Math.PI * 2);
    ctx.fill();
  }
  // Burning heat shimmers off the hero's exhausts.
  if (race.burning) {
    ctx.fillStyle = 'rgba(255,170,90,0.20)';
    for (let i = 0; i < 6; i += 1) {
      const bx = (race.heroCx ?? W / 2 - race.player.x * 130) + (hash01(i * 13 + Math.floor(t * 24)) - 0.5) * 130;
      const by = H - 96 + hash01(i * 7 + Math.floor(t * 24)) * 22;
      ctx.beginPath();
      ctx.ellipse(bx, by, 16 + hash01(i) * 22, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Wind-rush (v11, Cio's order — the hero must read as cutting
 * through the wind): thin streaks stream past the hero's flanks
 * and over his roof at speed. Each streak is born close to the
 * car and races outward and down-screen — the airflow's own
 * direction in this chase view — fading in and out over its pass.
 * Count, length and alpha scale with speed; below ~55% of top
 * speed the air is still and nothing draws. Palette-locked: warm
 * cream air, every third streak a breath of the sea's pale cyan. */
function drawHeroWind(ctx, race) {
  const { height: H } = VIEW;
  const player = race.player;
  const sp = player.speed / (player.def.topKmh * 1.62);
  if (sp < 0.50) return;
  const k = Math.min(1, (sp - 0.50) / 0.50); // 0..1 across the fast band
  const cx = race.heroCx ?? VIEW.width / 2;
  const baseY = H - 142;
  const w = HERO_W;
  const h = w * HERO_H_RATIO;
  const t = race.time;
  // (v12: count, length, alpha and weight caps all raised — at
  // v11's caps the streaks were present but whispered; Cio asked
  // for the rush to be SEEN in the action frame. The lines stay
  // thin, palette-locked and confined to the car's own air.)
  const count = Math.floor(12 + k * 24);
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i += 1) {
    const seedN = i * 41.3 + 7.7;
    const side = i % 2 === 0 ? -1 : 1;
    const phase = (hash01(seedN) + t * (1.1 + k * 1.5) * (0.75 + hash01(seedN + 1) * 0.5)) % 1;
    const overRoof = hash01(seedN + 2) < 0.3;
    const x0 = overRoof
      ? cx + (hash01(seedN + 3) - 0.5) * w * 0.7
      : cx + side * w * (0.54 + phase * 0.55);
    const y0 = overRoof
      ? baseY - h - 14 + phase * 36
      : baseY - h * (0.12 + hash01(seedN + 3) * 0.72) + phase * 30;
    const len = (44 + k * 185) * (0.55 + hash01(seedN + 5) * 0.8) * (0.4 + phase * 0.6);
    const a = Math.sin(phase * Math.PI) * (0.22 + k * 0.40);
    if (a <= 0.01) continue;
    ctx.strokeStyle = i % 3 === 2 ? `rgba(217,242,251,${a})` : `rgba(255,250,238,${a})`;
    ctx.lineWidth = 1.7 + k * 1.5;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + side * len * (overRoof ? 0.35 : 1), y0 + len * (overRoof ? 0.35 : 0.30));
    ctx.stroke();
  }
}

function segAt(race, idx) {
  const segs = race.road.segments;
  return segs[((idx % segs.length) + segs.length) % segs.length];
}

function relDist(race, z) {
  // Signed distance ahead of the player, in (-L/2, L/2]: negative is
  // behind and must never be drawn as if it were down the road.
  const L = race.road.totalLength;
  return ((z - race.player.z + L * 1.5) % L) - L / 2;
}

/** One projection for road and entities alike: dzSeg in segments ahead. */
function project(dzSeg) {
  const p = Math.min(1, Math.max(0, dzSeg) / 56);
  const s = 1 - p;
  return {
    y: HORIZON + (VIEW.height - HORIZON) * Math.pow(s, 2.0),
    halfW: VIEW.width * 0.55 * Math.pow(s, 1.75) + 2,
    scale: Math.pow(s, 1.75),
  };
}


