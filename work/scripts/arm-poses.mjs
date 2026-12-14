// Stills of the driver's arms in the cockpit view for a series of steering positions (the held-steering default,
// B3, and its phase 2), in the real game: the race is frozen and only the steering shown is set, so the pictures
// show the drawing and nothing else. Output: work/renders/drift-arms/arm-poses.jpg (one still per position, with
// the turn of the wheel written under it) and the stills themselves in work/renders/drift-arms/poses/.
// node work/scripts/arm-poses.mjs [--width 1280] [--height 720]
import { mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { openGame, root } from './lib-browser.mjs';

const arg = (name, fallback) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : fallback; };
const width = +arg('width', 1280), height = +arg('height', 720);
const out = `${root}/work/renders/drift-arms`;
mkdirSync(`${out}/poses`, { recursive: true });
// [label, steer request, steering shown (multiple of the reference full lock)]
const POSES = [
  ['droit', 0, 0], ['gauche, mi-course', -0.5, -0.5], ['gauche, butée validée (54°)', -1, -1],
  ['gauche, phase 2 à moitié', -1, -1.5], ['gauche, phase 2 complète (bras croisé)', -1, -2.05],
  ['droite, butée validée (54°)', 1, 1], ['droite, phase 2 à moitié', 1, 1.5], ['droite, phase 2 complète (bras croisé)', 1, 2.05],
];
const { page, logs, close } = await openGame({ width, height, hash: 'manual=1&quality=high&steering=b3' });
await page.evaluate(([w, h]) => {
  const { app, quickRace, CAMERA } = window.virage;
  app.setCanvasSize(w, h);
  window.virage.input.enabled = false;
  quickRace({ circuit: 'hazelbrook', opponents: 0, autoDrive: false, hud: false });
  app.views[0].camera = CAMERA.COCKPIT;
  // (past the countdown: the held steering is drawn only while the car is racing)
  for (let i = 0; i < 120 * 30 && app.race.playerCars[0].state !== window.virage.debug.CAR_STATE.RACING; i++) app.simulate();
  for (let i = 0; i < 60; i++) app.simulate();
}, [width, height]);
const files = [];
for (const [i, [label, steer, shown]] of POSES.entries()) {
  const jpeg = await page.evaluate(async ([steer, shown]) => {
    const { app } = window.virage;
    const car = app.race.playerCars[0];
    car.steer = steer; car.inSteer = steer; car.steerShown = shown; car.speed = 0;
    if (car.state !== window.virage.debug.CAR_STATE.RACING) throw new Error(`car not racing: ${car.state}`);
    app.present(0, 0);
    await app.gpu.device.queue.onSubmittedWorkDone();
    return app.canvas.toDataURL('image/jpeg', 0.92).split(',')[1];
  }, [steer, shown]);
  const file = `${out}/poses/pose-${i}.jpg`;
  writeFileSync(file, Buffer.from(jpeg, 'base64'));
  files.push([file, label]);
  console.log(`${file}: ${label}`);
}
const errors = logs.filter((l) => l.startsWith('[error]') || l.startsWith('[pageerror]'));
if (errors.length) console.log('ERRORS\n' + errors.slice(0, 10).join('\n'));
await close();
// sheet: the lower half of each still (the cockpit), four per row, with its label
const inputs = files.flatMap(([f]) => ['-i', f]);
const parts = files.map(([, label], i) => `[${i}:v]crop=iw:ih*0.5:0:ih*0.5,scale=640:-1,drawtext=text='${label.replace(/'/g, '’').replace(/:/g, '\\:')}':x=10:y=10:fontsize=20:fontcolor=black:box=1:boxcolor=white@0.85[p${i}]`);
const layout = files.map((_, i) => `${(i % 4) ? Array.from({ length: i % 4 }, () => 'w0').join('+') : '0'}_${Math.floor(i / 4) ? 'h0' : '0'}`).join('|');
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', `${parts.join(';')};${files.map((_, i) => `[p${i}]`).join('')}xstack=inputs=${files.length}:layout=${layout}`, '-q:v', '3', `${out}/arm-poses.jpg`]);
console.log(`-> work/renders/drift-arms/arm-poses.jpg`);
