// Ground effects, car alone: top speed, 0-100, speed after 1 and 2 s from 240 km/h (flat out and lifted), braking 200-0,
// on asphalt, grass and gravel, for each driving profile. The ground is forced under the four wheels.
//   node work/scripts/surface-measure.mjs [ROOT]   (ROOT: a checkout, default this one)
import { resolve } from 'node:path';
const ROOT = resolve(process.argv[2] || new URL('../..', import.meta.url).pathname);
const { buildTrack, SURFACE } = await import(ROOT + '/src/tracks/track-builder.js');
const { getCircuit } = await import(ROOT + '/src/tracks/track-catalog.js');
const { BASE_CAR_SPEC, DRIVING_PROFILES, deriveCarParams } = await import(ROOT + '/src/vehicles/car-spec.js');
const { CAR_STATE, createCarState, placeCar, stepCar } = await import(ROOT + '/src/physics/car-physics.js');
const { resolveRules, RULE_PRESETS } = await import(ROOT + '/src/gameplay/rules.js');
const track = buildTrack(getCircuit('sablon'));
const DT = 1 / 120, R = resolveRules(RULE_PRESETS.training, track);
function mk(profile, v) { const c = createCarState(0); c.params = deriveCarParams(BASE_CAR_SPEC, null, DRIVING_PROFILES[profile], null); c.isHuman = true; placeCar(c, track, 700, 0); c.state = CAR_STATE.RACING; c.rpm = 8000; c.speed = v; c.gear = v > 70 ? 6 : v > 55 ? 5 : v > 45 ? 4 : v > 30 ? 3 : 1; return c; }
function step(c, surf) { const x = c.x, z = c.z, h = c.heading; c.surface = surf; c.wheelSurfaces?.fill(surf); stepCar(c, track, DT, R, null); c.surface = surf; c.wheelSurfaces?.fill(surf); c.x = x; c.z = z; c.heading = h; c.yawRate = 0; c.vLat = 0; c.state = CAR_STATE.RACING; c.stuckTimer = 0; }
function run(c, surf, T, inp) { for (let t = 0; t < T; t += DT) { inp(c); step(c, surf); } }
const kmh = (v) => (v * 3.6).toFixed(0);
for (const prof of ['arcade', 'racing', 'turbo']) {
  for (const [name, surf] of [['asphalte', SURFACE.ASPHALT], ['herbe', SURFACE.GRASS], ['gravier', SURFACE.GRAVEL]]) {
    let c = mk(prof, 25); run(c, surf, 40, (c) => { c.inThrottle = 1; });
    const vmax = c.speed;
    c = mk(prof, 0.1); let t100 = 0, tt = 0; for (; tt < 15 && !t100; tt += DT) { c.inThrottle = 1; step(c, surf); if (c.speed > 27.8) t100 = tt; }
    c = mk(prof, 66.7); run(c, surf, 1, (c) => { c.inThrottle = 1; }); const after1 = c.speed; run(c, surf, 1, (c) => { c.inThrottle = 1; }); const after2 = c.speed;
    c = mk(prof, 66.7); run(c, surf, 1, (c) => { c.inThrottle = 0; }); const lift1 = c.speed;
    c = mk(prof, 55.6); const o = c.odometer; let ts = 0; for (; ts < 10 && c.speed > 0.3; ts += DT) { c.inBrake = 1; step(c, surf); }
    console.log(`${prof.padEnd(6)} ${name.padEnd(8)} vmax ${kmh(vmax)} | 0-100 ${t100 ? t100.toFixed(1) + ' s' : '>15 s'} | 240 plein gaz +1s ${kmh(after1)} +2s ${kmh(after2)} | 240 lâché +1s ${kmh(lift1)} | frein 200→0 ${(c.odometer - o).toFixed(0)} m`);
  }
}
