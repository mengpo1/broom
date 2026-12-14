// The driver's glove on the steering wheel, seen from the driver's seat: one shape (the union of the gauntlet,
// the back of the hand, the fingers wrapped round the rim and the thumb) drawn in one of three treatments, to be
// compared side by side (work/dev/glove-sheet.js) before one is chosen:
//   'ligne'   ligne claire: flat tones, a heavy outline round the whole hand (heavier on the shadow side), thin
//             inner lines for the fingers, the joints and the seams -- the treatment of the rest of the cockpit
//   'peint'   painted volumes: four tones in clean bands, a light outline, few inner lines
//   'epure'   graphic: two tones, a thick outline, only the separations of the fingers
// Geometry: local frame in units of S, `along` up the rim (toward the top of the wheel), `out` away from the hub;
// the rim covers out = -0.049 .. +0.025. The back of the hand rests on the outer side of the rim, the fingers
// wrap round it (their tips tucked against its inner edge), the thumb lies over its inner side, pointing up it.
import { closedCurve, brushCurve } from '../styles/ink.js';
import { shadeHex, lightHex, mixHex } from '../palettes/palettes.js';

const INK = '#16161f';
export const GLOVE_STYLES = ['ligne', 'peint', 'epure'];

// the parts of the hand, each a closed outline: drawn with the technique of the line under the flat tone (all
// outlines heavy, then all tones over them), so that the ink runs round the union of the parts only
const capsule = (x0, y0, x1, y1, r0, r1) => {          // a rounded finger from (x0, y0) to (x1, y1), radii r0 -> r1
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l, ex = dx / l, ey = dy / l;
  const pts = [[x0 + nx * r0, y0 + ny * r0], [x1 + nx * r1, y1 + ny * r1], [x1 + nx * r1 * 0.7 + ex * r1 * 0.7, y1 + ny * r1 * 0.7 + ey * r1 * 0.7], [x1 + ex * r1, y1 + ey * r1],
    [x1 - nx * r1 * 0.7 + ex * r1 * 0.7, y1 - ny * r1 * 0.7 + ey * r1 * 0.7], [x1 - nx * r1, y1 - ny * r1], [x0 - nx * r0, y0 - ny * r0], [x0 - ex * r0 * 0.6, y0 - ey * r0 * 0.6]];
  return pts;
};
// rim in these units (the hand is drawn at `scale`): out = -0.032 .. +0.016. The knuckles sit just past the outer
// edge, the fingers wrap round the rim and their tips show at its inner edge; the back of the hand and the cuff
// run down and out toward the forearm.
const GAUNTLET = [[-0.07, -0.016], [-0.135, -0.03], [-0.2, -0.04], [-0.214, 0.036], [-0.2, 0.112], [-0.135, 0.098], [-0.07, 0.084]];
const BACK = [[-0.078, -0.01], [-0.086, 0.05], [-0.055, 0.09], [0.005, 0.098], [0.052, 0.084], [0.07, 0.048], [0.064, 0.014], [0.02, 0.006], [-0.04, 0.0]];
// fingers, little finger first (lowest on the rim): knuckle (along, out) -> tip (along, out), radius at the root and the tip
const FINGERS = [[-0.058, 0.02, -0.057, -0.024, 0.0145, 0.013], [-0.026, 0.027, -0.025, -0.031, 0.0165, 0.015], [0.008, 0.028, 0.009, -0.034, 0.017, 0.0155], [0.042, 0.024, 0.044, -0.03, 0.016, 0.0145]]
  .map(([a0, o0, a1, o1, r0, r1]) => ({ root: [a0, o0], tip: [a1, o1], r: [r0, r1], pts: capsule(a0, o0, a1, o1, r0, r1) }));
const THUMB = capsule(0.05, 0.004, 0.098, -0.02, 0.019, 0.0155);

/**
 * Paint the glove at canvas angle `a` on the rim, (hx, hy) the grip point, `scale` its size against the frame
 * above. `colour` the glove, `strap` the colour of its wrist strap.
 */
export function paintGloveStyle(ctx, style, hx, hy, a, S, scale, colour, strap) {
  const ux = Math.cos(a), uy = Math.sin(a);
  let tx = -uy, ty = ux;
  if (ty > 0) { tx = -tx; ty = -ty; }
  const P = ([along, out]) => [hx + (tx * along + ux * out) * scale * S, hy + (ty * along + uy * out) * scale * S];
  const path = (pts, tension = 0.5) => { ctx.beginPath(); closedCurve(ctx, pts.map(P), tension); };
  const line = (pts, width, color = INK, taper = 0.45) => brushCurve(ctx, pts.map(P), width, { color, taper });
  const light = lightHex(colour, 0.5), base = colour, shade = mixHex(shadeHex(colour, 0.22), '#7f8db0', 0.35), deep = mixHex(shadeHex(colour, 0.45), '#56628a', 0.4);
  const w = (k) => k * S / 800;                  // pen widths given for the reference wheel of 800 units
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  const parts = [GAUNTLET, BACK, ...FINGERS.map((f) => f.pts), THUMB];
  const silhouette = style === 'ligne' ? w(9) : style === 'peint' ? w(5.6) : w(12);
  // 1. ink under everything: each part stroked heavy; the tones laid over it leave only the outer half of the stroke
  for (const part of parts) { path(part); ctx.strokeStyle = INK; ctx.lineWidth = silhouette; ctx.stroke(); }
  // 2. tones, part by part, in the order they overlap
  const tone = (part, toneOf) => {
    path(part); ctx.fillStyle = base; ctx.fill();
    ctx.save(); path(part); ctx.clip(); toneOf(); ctx.restore();
  };
  const band = (pts, color, tension = 0.5) => { path(pts, tension); ctx.fillStyle = color; ctx.fill(); };
  const flat = style === 'epure', painted = style === 'peint';
  tone(GAUNTLET, () => {
    // a cylinder lying down the forearm: shade on the side toward the hub, a light strip on the outer side
    band([[-0.06, -0.06], [-0.24, -0.07], [-0.24, 0.0], [-0.135, 0.008], [-0.06, 0.012]], shade);
    if (painted) band([[-0.06, -0.06], [-0.24, -0.07], [-0.24, -0.024], [-0.06, -0.006]], deep);
    if (!flat) band([[-0.09, 0.07], [-0.19, 0.088], [-0.19, 0.072], [-0.09, 0.058]], light, 0.6);
    // the strap round the wrist, following the curve of the cylinder
    band([[-0.088, -0.05], [-0.094, 0.03], [-0.088, 0.12], [-0.112, 0.124], [-0.118, 0.03], [-0.112, -0.054]], strap, 0.5);
    if (!flat) band([[-0.088, -0.05], [-0.092, 0.008], [-0.116, 0.008], [-0.112, -0.054]], shadeHex(strap, 0.3), 0.5);
    // the open end of the cuff: its rim turned toward the elbow
    band([[-0.2, -0.05], [-0.188, 0.036], [-0.2, 0.12], [-0.25, 0.12], [-0.25, -0.05]], flat ? shade : deep, 0.5);
  });
  tone(BACK, () => {
    // the back of the hand slopes down to the knuckles: a shade along them, light on the top of the hand
    band([[-0.12, -0.04], [0.1, -0.04], [0.1, 0.022], [0.04, 0.03], [-0.03, 0.032], [-0.12, 0.024]], shade);
    band([[-0.12, 0.07], [-0.06, 0.084], [-0.02, 0.12], [-0.12, 0.12]], shade);
    if (!flat) band([[-0.05, 0.072], [-0.01, 0.084], [0.035, 0.076], [0.045, 0.058], [0.0, 0.054], [-0.045, 0.054]], light, 0.6);
  });
  for (const f of FINGERS) {
    const [a0, o0] = f.root, [a1, o1] = f.tip, r = f.r[0];
    tone(f.pts, () => {
      // lit on the knuckle, turning into shade as the finger wraps under the rim, shaded on its lower side
      band([[a0 - 0.05, o0 - 0.026], [a0 + 0.05, o0 - 0.02], [a1 + 0.05, o1 - 0.03], [a1 - 0.05, o1 - 0.03]], shade, 0.3);
      band([[a0 - r * 1.2, o0 + 0.03], [a0 - r * 0.45, o0 + 0.03], [a1 - r * 0.4, o1 - 0.03], [a1 - r * 1.2, o1 - 0.03]], shade, 0);
      if (painted) band([[a0 - 0.05, o0 - 0.042], [a0 + 0.05, o0 - 0.038], [a1 + 0.05, o1 - 0.03], [a1 - 0.05, o1 - 0.03]], deep, 0.3);
      if (!flat) band([[a0 + r * 0.15, o0 + 0.006], [a0 + r * 0.55, o0 - 0.002], [a0 + r * 0.3, o0 - 0.012], [a0 - r * 0.05, o0 - 0.004]], light, 1);   // the knuckle catches the light
    });
  }
  tone(THUMB, () => {
    band([[0.03, -0.004], [0.13, -0.006], [0.13, -0.06], [0.03, -0.06]], shade);
    band([[0.03, 0.03], [0.07, 0.03], [0.13, -0.0], [0.13, -0.06], [0.03, -0.06]], shade, 0);
    if (!flat) band([[0.07, 0.006], [0.088, -0.004], [0.092, 0.0], [0.074, 0.012]], light, 0.6);
  });
  // 3. inner lines: thin, of even weight, the folds and seams of the leather
  const inner = style === 'ligne' ? w(2) : painted ? w(1.4) : w(2.6);
  const innerColor = painted ? deep : INK;
  if (!flat) {
    for (const f of FINGERS) {
      const [a0, o0] = f.root, [a1, o1] = f.tip, mid = [(a0 + a1) / 2, (o0 + o1) / 2];
      line([[mid[0] - f.r[0] * 0.55, mid[1] + 0.002], [mid[0], mid[1] - 0.002], [mid[0] + f.r[0] * 0.55, mid[1] + 0.002]], inner * 0.8, innerColor, 0.6); // middle joint
    }
    line([[-0.07, 0.068], [-0.03, 0.06], [0.015, 0.062], [0.05, 0.05]], inner * 0.8, innerColor, 0.6);            // seam of the back panel
    line([[-0.06, 0.03], [-0.035, 0.034], [-0.005, 0.034]], inner * 0.7, innerColor, 0.6);                         // tendon fold over the knuckles
    line([[-0.165, 0.0], [-0.16, 0.04], [-0.168, 0.08]], inner * 0.7, innerColor, 0.6);                            // fold of the cuff
  }
  // separations of the fingers (always): a thin line along the lower side of each finger, fading into the back of the hand
  const sep = painted ? w(1.8) : style === 'ligne' ? w(2.2) : w(3);
  for (let i = 1; i < FINGERS.length; i++) {
    const f = FINGERS[i], [a0, o0] = f.root, [a1, o1] = f.tip, [r0, r1] = f.r;
    line([[a0 - r0 * 0.92, o0 - 0.006], [(a0 + a1) / 2 - (r0 + r1) / 2 * 0.98, (o0 + o1) / 2], [a1 - r1 * 0.9, o1 + 0.004]], sep, INK, 0.5);
  }
  // the thumb over the index finger
  line([[0.044, 0.012], [0.062, -0.006], [0.078, -0.028]], sep, INK, 0.5);
}
