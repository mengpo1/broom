// Development sheet of the driver's gloves and arms (see work/scripts/glove-sheet.mjs): the glove alone,
// large, on a piece of rim, then the steering wheel with both arms at several turns, as the race composes them.
import { paintGlove, paintSleeve, paintSteeringWheel, SLEEVE, GLOVE_CANVAS } from '../../src/art/cockpits/cockpit-art.js';
import { armPose, STEERING_CANVAS } from '../../src/rendering/compositing/driver-arms.js';
import { brushStroke, brushCurve, closedCurve } from '../../src/art/styles/ink.js';
import { shadeHex, lightHex } from '../../src/art/palettes/palettes.js';

const INK = '#16161f', COCKPIT_INK = 4.2, S = STEERING_CANVAS;
function handTangent(a) { let tx = -Math.sin(a), ty = Math.cos(a); if (ty > 0) { tx = -tx; ty = -ty; } return [tx, ty]; }
// the glove painted before December 14, 2026, kept here only for the comparison
function paintGloveOld(ctx, hx, hy, a, S, glove) {
  const ux = Math.cos(a), uy = Math.sin(a);
  const [tx, ty] = handTangent(a);
  const P = (along, out) => [hx + tx * along + ux * out, hy + ty * along + uy * out];
  const gloveShade = shadeHex(glove, 0.4), gloveLight = lightHex(glove, 0.3);
  const shape = (pts, tension = 0.7) => { ctx.beginPath(); closedCurve(ctx, pts, tension); };
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';

  // ---- gauntlet: the long cuff of the glove over the end of the sleeve, closed by a strap
  const cuff = [P(-S * 0.135, -S * 0.052), P(-S * 0.14, S * 0.02), P(-S * 0.132, S * 0.094), P(-S * 0.07, S * 0.086), P(-S * 0.062, S * 0.02), P(-S * 0.068, -S * 0.044)];
  shape(cuff, 0.45); ctx.fillStyle = glove; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = gloveShade; shape([P(-S * 0.15, -S * 0.07), P(-S * 0.15, -S * 0.012), P(-S * 0.05, -S * 0.016), P(-S * 0.05, -S * 0.07)], 0.4); ctx.fill();
  ctx.restore();
  shape(cuff, 0.45); ctx.strokeStyle = INK; ctx.lineWidth = COCKPIT_INK * 0.8; ctx.stroke();
  const strap = [P(-S * 0.112, -S * 0.05), P(-S * 0.116, S * 0.092), P(-S * 0.094, S * 0.09), P(-S * 0.09, -S * 0.048)];
  ctx.beginPath(); ctx.moveTo(strap[0][0], strap[0][1]); for (let i = 1; i < 4; i++) ctx.lineTo(strap[i][0], strap[i][1]); ctx.closePath();
  ctx.fillStyle = '#f1efe6'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();

  // ---- back of the hand
  const back = [P(-S * 0.072, -S * 0.046), P(-S * 0.078, S * 0.02), P(-S * 0.066, S * 0.058), P(-S * 0.02, S * 0.066), P(S * 0.05, S * 0.064), P(S * 0.082, S * 0.04), P(S * 0.086, -S * 0.012), P(S * 0.06, -S * 0.046), P(-S * 0.005, -S * 0.056)];
  shape(back); ctx.fillStyle = glove; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = gloveShade;
  shape([P(-S * 0.09, -S * 0.004), P(-S * 0.02, -S * 0.022), P(S * 0.1, -S * 0.012), P(S * 0.1, -S * 0.09), P(-S * 0.09, -S * 0.09)], 0.6); ctx.fill();
  ctx.restore();
  shape(back); ctx.strokeStyle = INK; ctx.lineWidth = COCKPIT_INK; ctx.stroke();
  // stitched panel on the back of the glove
  brushCurve(ctx, [P(-S * 0.058, S * 0.036), P(-S * 0.03, S * 0.012), P(S * 0.02, S * 0.006), P(S * 0.064, S * 0.022)], 2, { color: INK, taper: 0.4 });

  // ---- four fingers closed over the rim, each drawn on its own, of unequal lengths
  const lengths = [0.1, 0.112, 0.108, 0.094];
  for (let f = 0; f < 4; f++) {
    const m = -S * 0.049 + f * S * 0.037, w = S * 0.0175, tip = S * lengths[f], root = S * 0.034;
    const finger = [P(m - w, root), P(m - w * 1.04, (root + tip) / 2), P(m - w * 0.8, tip - w * 0.5), P(m, tip), P(m + w * 0.8, tip - w * 0.5), P(m + w * 1.04, (root + tip) / 2), P(m + w, root)];
    shape(finger, 0.6); ctx.fillStyle = glove; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = gloveShade;                             // far side of each finger in shade
    shape([P(m - w * 1.3, root - S * 0.01), P(m - w * 0.25, root), P(m - w * 0.3, tip + S * 0.01), P(m - w * 1.3, tip + S * 0.01)], 0.4); ctx.fill();
    ctx.fillStyle = gloveLight;                             // light on the first joint
    ctx.beginPath(); ctx.ellipse(...P(m + w * 0.3, root + (tip - root) * 0.3), w * 0.42, w * 0.9, a, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    shape(finger, 0.6); ctx.strokeStyle = INK; ctx.lineWidth = COCKPIT_INK * 0.75; ctx.stroke();
    // joint creases
    brushCurve(ctx, [P(m - w * 0.8, root + (tip - root) * 0.5), P(m, root + (tip - root) * 0.56), P(m + w * 0.8, root + (tip - root) * 0.5)], 1.8, { color: INK, taper: 0.4 });
    brushCurve(ctx, [P(m - w * 0.7, root + (tip - root) * 0.8), P(m, root + (tip - root) * 0.85), P(m + w * 0.7, root + (tip - root) * 0.8)], 1.5, { color: INK, taper: 0.4 });
  }
  // knuckles: short arcs where the fingers leave the hand
  for (let f = 0; f < 4; f++) {
    const m = -S * 0.049 + f * S * 0.037;
    brushCurve(ctx, [P(m - S * 0.013, S * 0.03), P(m, S * 0.04), P(m + S * 0.013, S * 0.03)], 2.4, { color: INK, taper: 0.35 });
  }

  // ---- thumb lying along the inside of the rim
  const thumb = [P(-S * 0.02, -S * 0.03), P(S * 0.05, -S * 0.052), P(S * 0.105, -S * 0.05), P(S * 0.118, -S * 0.03), P(S * 0.1, -S * 0.012), P(S * 0.04, -S * 0.008)];
  shape(thumb); ctx.fillStyle = glove; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = gloveLight; ctx.beginPath(); ctx.ellipse(...P(S * 0.07, -S * 0.022), S * 0.026, S * 0.007, Math.atan2(ty, tx), 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  shape(thumb); ctx.strokeStyle = INK; ctx.lineWidth = 3.4; ctx.stroke();
  brushStroke(ctx, [P(S * 0.085, -S * 0.046), P(S * 0.1, -S * 0.024)], 2, { color: INK, taper: 0.3 });
  brushStroke(ctx, [P(S * 0.03, -S * 0.04), P(S * 0.04, -S * 0.018)], 1.8, { color: INK, taper: 0.3 });
}


const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const GLOVE = '#f3f4f0', SUIT = '#f1efe6', ACCENT = '#d7262b';
const R = S * 0.452, rimW = S * 0.074, rimMid = R - rimW / 2;

function rimPiece(cx, cy, scale, a) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(scale, scale);
  // a piece of the rim around angle a, the hub at (0, 0)
  ctx.beginPath(); ctx.arc(0, 0, R, a - 0.35, a + 0.35); ctx.arc(0, 0, R - rimW, a + 0.35, a - 0.35, true); ctx.closePath();
  ctx.fillStyle = '#2d2e38'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
  ctx.restore();
}
function glove(paint, x, y, scale, a) {
  // the grip point at (x, y): the hub is placed accordingly
  const g = rimMid + S * 0.012, cx = x - Math.cos(a) * g * scale, cy = y - Math.sin(a) * g * scale;
  ctx.save(); ctx.beginPath(); ctx.rect(x - 450, y - 420, 900, 840); ctx.clip();
  rimPiece(cx, cy, scale, a);
  ctx.save(); ctx.translate(cx, cy); ctx.scale(scale, scale);
  paint(ctx, Math.cos(a) * g, Math.sin(a) * g, a, S, paint === paintGloveOld ? '#d7262b' : GLOVE);
  ctx.restore(); ctx.restore();
}
/** Wheel and arms as the compositor assembles them (no flattening), the wheel centre at (cx, cy). */
function wheel(cx, cy, scale, angle, paint) {
  const wc = document.createElement('canvas'); wc.width = S; wc.height = S;
  paintSteeringWheel(wc.getContext('2d'), S, GLOVE, SUIT, ACCENT, false);
  ctx.save(); ctx.translate(cx, cy); ctx.scale(scale, scale);
  ctx.save(); ctx.rotate(angle); ctx.drawImage(wc, -S / 2, -S / 2); ctx.restore();
  const pose = armPose(angle);
  for (const side of pose.order) {
    const arm = pose[side];
    paintSleeve(ctx, arm.wrist, arm.elbow, S, SUIT);
    ctx.save(); ctx.translate(arm.grip[0], arm.grip[1]); ctx.rotate(arm.turn); if (arm.mirror) ctx.scale(-1, 1);
    paint(ctx, 0, 0, Math.PI, S, paint === paintGloveOld ? '#d7262b' : GLOVE);
    ctx.restore();
  }
  ctx.restore();
}
function label(text, x, y) { ctx.font = '600 26px sans-serif'; ctx.fillStyle = INK; ctx.fillText(text, x, y); }

window.gloveSheet = {
  draw() {
    canvas.width = 2000; canvas.height = 1500;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#8a8d96'; ctx.fillRect(0, 0, 2000, 1500);
    label('AVANT', 40, 50); label('APRÈS', 1040, 50);
    glove(paintGloveOld, 500, 470, 2.2, Math.PI * 1.16);
    glove(paintGlove, 1500, 470, 2.2, Math.PI * 1.16);
    const turns = [0, -0.95, -2.05];
    turns.forEach((t, i) => {
      wheel(180 + i * 320, 1100, 0.36, t, paintGloveOld);
      wheel(1180 + i * 320, 1100, 0.36, t, paintGlove);
    });
    label('volant droit · 54° · bras croisé (126°)', 40, 1450); label('volant droit · 54° · bras croisé (126°)', 1040, 1450);
    return true;
  },
};
