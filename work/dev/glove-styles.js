// Development sheet: the three treatments of the driver's glove (src/art/cockpits/glove-art.js), large on a piece
// of rim, then on the wheel at the size of the game, straight and with the arms crossed.
import { paintGloveStyle, GLOVE_STYLES } from '../../src/art/cockpits/glove-art.js';
import { paintSleeve, paintSteeringWheel } from '../../src/art/cockpits/cockpit-art.js';
import { armPose, STEERING_CANVAS } from '../../src/rendering/compositing/driver-arms.js';

const S = STEERING_CANVAS, INK = '#16161f';
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const GLOVE = '#eef0ec', STRAP = '#c8302a', SUIT = '#f1efe6', SCALE = 1.55;
const R = S * 0.452, rimW = S * 0.074, rimMid = R - rimW / 2, grip = rimMid + S * 0.012;
const NAMES = { ligne: 'A · LIGNE CLAIRE', peint: 'B · VOLUMES PEINTS', epure: 'C · GRAPHIQUE ÉPURÉ' };

function wheelImage() {
  const wc = document.createElement('canvas'); wc.width = S; wc.height = S;
  paintSteeringWheel(wc.getContext('2d'), S, GLOVE, SUIT, STRAP, false);
  return wc;
}
function large(style, x, y, zoom) {
  const a = Math.PI * 1.16, cx = x - Math.cos(a) * grip * zoom, cy = y - Math.sin(a) * grip * zoom;
  ctx.save(); ctx.beginPath(); ctx.rect(x - 300, y - 330, 600, 640); ctx.clip();
  ctx.translate(cx, cy); ctx.scale(zoom, zoom);
  ctx.beginPath(); ctx.arc(0, 0, R, a - 0.9, a + 0.9); ctx.arc(0, 0, R - rimW, a + 0.9, a - 0.9, true); ctx.closePath();
  ctx.fillStyle = '#2d2e38'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
  paintGloveStyle(ctx, style, Math.cos(a) * grip, Math.sin(a) * grip, a, S, SCALE, GLOVE, STRAP);
  ctx.restore();
}
function onWheel(style, wc, x, y, zoom, angle) {
  ctx.save(); ctx.beginPath(); ctx.rect(x - 158, y - S * zoom * 0.66, 316, S * zoom * 1.36); ctx.clip();
  ctx.fillStyle = '#6d717c'; ctx.fillRect(x - 400, y - 400, 800, 800);
  ctx.translate(x, y); ctx.scale(zoom, zoom);
  ctx.save(); ctx.rotate(angle); ctx.drawImage(wc, -S / 2, -S / 2); ctx.restore();
  const pose = armPose(angle);
  for (const side of pose.order) {
    const arm = pose[side];
    paintSleeve(ctx, arm.wrist, arm.elbow, S, SUIT);
    ctx.save(); ctx.translate(arm.grip[0], arm.grip[1]); ctx.rotate(arm.turn); if (arm.mirror) ctx.scale(-1, 1);
    paintGloveStyle(ctx, style, 0, 0, Math.PI, S, SCALE, GLOVE, STRAP);
    ctx.restore();
  }
  ctx.restore();
}
window.gloveSheet = {
  draw() {
    canvas.width = 1980; canvas.height = 1480;
    ctx.fillStyle = '#8a8d96'; ctx.fillRect(0, 0, 2000, 1500);
    const wc = wheelImage();
    GLOVE_STYLES.forEach((style, i) => {
      const x = 340 + i * 660;
      ctx.font = '700 30px sans-serif'; ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.fillText(NAMES[style], x, 46);
      large(style, x + 30, 380, 1.05);
      onWheel(style, wc, x - 160, 1060, 0.3, 0);
      onWheel(style, wc, x + 160, 1060, 0.3, 2.05);
    });
    ctx.fillText('en grand · dans le jeu : volant droit, bras croisé', 1000, 1470);
    return true;
  },
};
