// The voicings of the engine sound (src/audio/audio-tuning.js, ENGINE_VOICINGS), measured and made audible.
// For each voicing the player's engine is rendered offline, alone, in Chromium (the page of the audio check):
//  - steady states at several engine speeds: strongest partial, spectral centroid, share of the spectrum above 2 and
//    4 kHz, level -> work/benchmarks/engine-voicings.json;
//  - with --samples, the same 14 seconds for every voicing (idle, five gears at full throttle, top speed held, lift,
//    idle) -> work/renders/audio/engine-voicing-<name>.mp3 and engine-voicings.mp4 (the three one after the other,
//    each over its spectrogram). ffmpeg is needed for the samples.
// A measurement says how high and how bright a voicing is, not whether it is pleasant: that is for the player's ear.
//   node work/scripts/engine-voicings.mjs [--samples]
import { writeFileSync, rmSync, mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { openStandalone, root } from './lib-browser.mjs';

const samples = process.argv.includes('--samples');
const { page, logs, close, file } = await openStandalone({ entry: 'work/dev/audio-check.js', width: 640, height: 360 });
await page.waitForFunction(() => !!window.audioLab, null, { timeout: 15000 });
const report = await page.evaluate(async (withSamples) => {
  const L = window.audioLab, T = L.AUDIO_TUNING;
  const round = (v, d = 0) => +v.toFixed(d);
  const used = { engine: { ...T.engine }, opponents: { ...T.opponents } };
  const voicings = {};
  for (const name of Object.keys(L.ENGINE_VOICINGS)) {
    L.selectEngineVoicing(name);
    const firingTop = (T.engine.rpmMax / 60) * T.engine.cylinders[0] * 0.5 * T.engine.pitch;
    const v = { values: L.ENGINE_VOICINGS[name], firingFrequencyAtFullRevsHz: round(firingTop), steady: [] };
    for (const [rpm, throttle] of [[3500, 0], [4500, 1], [7000, 1], [9000, 1], [11000, 1], [12500, 1], [13500, 1], [9000, 0]]) {
      const r = await L.steady(L.ENGINE_ONLY, 1.6, (car) => { L.racing(car, rpm, throttle); if (rpm === 3500) car.state = 0; });
      v.steady.push({ rpm, throttle, strongestPartialHz: round(L.peakFrequency(r, 0.6, 1.6, 60, 4000)), centroidHz: round(L.centroid(r, 0.6, 1.6)),
        shareAbove2kHz: round(L.bandShare(r, 0.6, 1.6, 2000, 20000), 3), shareAbove4kHz: round(L.bandShare(r, 0.6, 1.6, 4000, 20000), 3),
        rms: round(L.level(r, 0.6, 1.6), 4), peak: round(L.summary(r).peak, 3), errors: r.errors.length });
    }
    if (withSamples) {
      // idle, five gears at full throttle (each from the engine speed the previous gear leaves it at), top speed, lift, idle
      const gears = [[1.5, 2.4, 6000], [2.4, 3.6, 9300], [3.6, 5.1, 9900], [5.1, 6.9, 10300], [6.9, 9.0, 10600]];
      let gear = 0;
      const r = await L.steady(L.ENGINE_ONLY, 14, (car) => { L.racing(car, 3500, 0); car.state = 0; }, (t, dt, app, emit) => {
        const car = app.race.cars[0];
        if (t < 1.5) { car.state = 0; car.rpm = 3500; car.throttle = 0; return; }
        car.state = 1;
        if (t < 9) {
          let g = gears.findIndex(([a, b]) => t >= a && t < b); if (g < 0) g = gears.length - 1;
          if (g !== gear) { gear = g; emit('shift', 0, 1); }
          const [a, b, from] = gears[g], u = (t - a) / (b - a);
          car.rpm = from + (13200 - from) * (1 - Math.pow(1 - u, 1.6)); car.throttle = 1; car.gear = g + 1; car.speed = 20 + t * 8;
        } else if (t < 11) { car.rpm = 13200 + Math.min(1, (t - 9) / 0.6) * 250; car.throttle = 1; }
        else if (t < 13) { car.throttle = 0; car.rpm = 13400 - (t - 11) * 3300; }
        else { car.throttle = 0; car.rpm = Math.max(3500, 6800 - (t - 13) * 6000); }
      });
      v.sample = { seconds: 14, peak: round(L.summary(r).peak, 3), rms: round(L.level(r), 4), centroidAtFullThrottleHz: round(L.centroid(r, 1.5, 11)), errors: r.errors.length };
      v.wav = L.toWav(r);
    }
    voicings[name] = v;
  }
  Object.assign(T.engine, used.engine); Object.assign(T.opponents, used.opponents);
  return { usedByTheGame: L.ENGINE_VOICING_DEFAULT, voicings };
}, samples);
await close();
try { rmSync(file); } catch { /* already gone */ }
const bad = logs.filter((line) => line.startsWith('[error]') || line.startsWith('[pageerror]'));
if (bad.length) { console.error(bad.slice(0, 5).join('\n')); process.exit(1); }

const LABELS = {
  a: 'A — premier réglage (jugé trop aigu)',
  b: 'B — plus grave d\'une tierce, aigus adoucis',
  c: 'C — plus grave d\'une quinte, aigus nettement adoucis',
};
if (samples) {
  const out = `${root}/work/renders/audio`, tmp = mkdtempSync(join(tmpdir(), 'voicings-'));
  mkdirSync(out, { recursive: true });
  const ff = (args) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args]);
  const parts = [];
  for (const [name, v] of Object.entries(report.voicings)) {
    const wav = join(tmp, `${name}.wav`), picture = join(tmp, `${name}.png`), title = join(tmp, `${name}.txt`), part = join(tmp, `${name}.mp4`);
    writeFileSync(wav, Buffer.from(v.wav, 'base64'));
    ff(['-i', wav, '-codec:a', 'libmp3lame', '-b:a', '160k', `${out}/engine-voicing-${name}.mp3`]);
    // the spectrogram of the sample (0 to 10 kHz, time from left to right) under two lines of text
    const used = name === report.usedByTheGame ? '   (celui du jeu)' : '';
    writeFileSync(title, `${LABELS[name] || name}${used}\nallumage à plein régime : ${v.firingFrequencyAtFullRevsHz} Hz   ·   spectre de 0 à 10 kHz, le temps de gauche à droite`);
    ff(['-i', wav, '-lavfi', `showspectrumpic=s=1280x600:legend=0:scale=log:stop=10000:color=magma,pad=1280:720:0:120:color=0x101010,drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf:textfile=${title}:fontcolor=white:fontsize=28:line_spacing=14:x=32:y=24`, '-frames:v', '1', picture]);
    ff(['-loop', '1', '-framerate', '30', '-i', picture, '-i', wav, '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-t', '14', part]);
    parts.push(part);
    delete v.wav;
  }
  const list = join(tmp, 'list.txt');
  writeFileSync(list, parts.map((p) => `file '${p}'`).join('\n'));
  ff(['-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', `${out}/engine-voicings.mp4`]);
  rmSync(tmp, { recursive: true, force: true });
  console.log(`-> work/renders/audio/engine-voicing-{${Object.keys(report.voicings).join(',')}}.mp3, engine-voicings.mp4`);
}
for (const v of Object.values(report.voicings)) delete v.wav;
writeFileSync(`${root}/work/benchmarks/engine-voicings.json`, JSON.stringify({
  note: 'player engine alone (10 cylinders), rendered offline; what a voicing measures, not how it sounds to a person. Offline renders are not bit-reproducible: figures can move in the last digit',
  ...report,
}, null, 1));
for (const [name, v] of Object.entries(report.voicings)) {
  const top = v.steady.find((s) => s.rpm === 13500), mid = v.steady.find((s) => s.rpm === 9000 && s.throttle === 1);
  console.log(`${name}${name === report.usedByTheGame ? ' (game)' : '       '}: firing at full revs ${v.firingFrequencyAtFullRevsHz} Hz; 9000 rpm: centroid ${mid.centroidHz} Hz; 13500 rpm: centroid ${top.centroidHz} Hz, above 2 kHz ${top.shareAbove2kHz}, above 4 kHz ${top.shareAbove4kHz}, rms ${top.rms}`);
}
