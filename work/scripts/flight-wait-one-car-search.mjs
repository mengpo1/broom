// One car alone against a car in flight: how long can it keep it in the air? A random search over the two recipes of
// the reviews that came nearest to the last resort (tests/gameplay/flight-wait.test.mjs): R, a car that is passed,
// speeds up to be let go, brakes, then presses reset under the car in flight; S, a car that is passed, speeds up, keeps
// the car in flight fast, then stops dead under it (reset) and backs up. Every trial draws the speeds, the places and
// the moments of the recipe at random, around the values of the tests. Simulation only, deterministic (seeded draws).
//   node work/scripts/flight-wait-one-car-search.mjs [trials per recipe] [out.json]
//   VIRAGE_ROOT=/path/to/other/checkout node work/scripts/flight-wait-one-car-search.mjs     (to compare with another version)
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(process.env.VIRAGE_ROOT || new URL('../..', import.meta.url).pathname);
const { buildTrack } = await import(`${root}/src/tracks/track-builder.js`);
const { getCircuit } = await import(`${root}/src/tracks/track-catalog.js`);
const { COLLISION_TUNING: T } = await import(`${root}/src/physics/collision-tuning.js`);
const H = await import(`${root}/tests/gameplay/flight-helpers.mjs`);
const { field, hold, parked, switching, watchFlights, CAR_STATE } = H;

const trials = Number(process.argv[2]) || 2000, out = process.argv[3] || 'work/benchmarks/flight-wait-one-car-search.json';
const track = buildTrack(getCircuit('kestrel-fields')), LENGTH = 4.2;
let seed = 20261213;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const between = (a, b) => a + (b - a) * rnd();

function recipeR(p) {
  const f = field(track, 3), [a, b, c] = f.cars, before = hold(p.kmhC, -0.975 - 2.2);
  let phase = 0, resetStep = 0;
  f.put(b, 60, 0.975, p.kmhB, hold(p.kmhB, 0.975)); f.put(a, 60 - LENGTH - 4, -0.975, p.kmhA, hold(p.kmhA, -0.975));
  f.put(c, f.along(a) + p.start, a.d - 2.2, p.kmhC, (car, ff) => {
    if (a.state !== CAR_STATE.AIRBORNE) { if (phase > 0) parked()(car); else before(car, ff); return; }
    const vt = ff.alongSpeed(a), v = ff.alongSpeed(car), x = ff.along(a) - ff.along(car);
    car.inSteer = Math.max(-0.3, Math.min(0.3, (ff.across(a) + p.side - ff.across(car)) * 0.12 - car.headingError * 1.5));
    let want = 0;
    if (phase === 0) phase = 1;
    if (phase === 1) {
      if (!a.airWaiting) { const gap = ff.along(a) + p.ahead - ff.along(car), rate = (vt - p.slower) - v; want = (rate + Math.sign(gap) * Math.sqrt(2 * p.reach * Math.abs(gap))) * 8; }
      else if (a.airMode < 0) phase = 2;
      else want = x > p.accelAt ? 40 : 0;
    }
    if (phase === 2) { want = -p.brake; if (x < p.resetAt) { car.inReset = true; phase = 3; resetStep = ff.step; } }
    else if (phase === 3) { want = x > p.accel2At ? 40 : 0; if (a.airMode < 0 && ff.step - resetStep > 70) phase = 4; }
    else if (phase === 4) want = p.after;
    if (want > 0) { car.inThrottle = Math.min(1, want / 6); car.inBrake = 0; } else { car.inThrottle = 0; car.inBrake = car.speed > 0.3 ? Math.min(1, -want / 17) : 0; }
  });
  return { f, a, c };
}

function recipeS(p) {
  const f = field(track, 3), [a, b, c] = f.cars, before = hold(p.kmhC, -0.975 - 2.2);
  let phase = 0;
  f.put(b, 60, 0.975, p.kmhB, hold(p.kmhB, 0.975));
  f.put(a, 60 - LENGTH - 4, -0.975, p.kmhA, switching(hold(p.kmhA, -0.975), () => phase > 0, parked()));
  f.put(c, f.along(a) + p.start, a.d - 2.2, p.kmhC, (car, ff) => {
    if (a.state !== CAR_STATE.AIRBORNE) { if (phase > 0) parked()(car); else before(car, ff); return; }
    const vt = ff.alongSpeed(a), v = ff.alongSpeed(car), x = ff.along(a) - ff.along(car);
    car.inSteer = Math.max(-0.3, Math.min(0.3, (ff.across(a) + p.side - ff.across(car)) * 0.12 - car.headingError * 1.5));
    let want = 0;
    if (phase === 0) phase = 1;
    if (phase === 1) {
      if (!a.airWaiting) { const gap = ff.along(a) + p.ahead - ff.along(car), rate = (vt - p.slower) - v; want = -13.9 * p.follow + (rate + Math.sign(gap) * Math.sqrt(2 * p.reach * Math.abs(gap))) * 8; }
      else if (a.airMode < 0 || a.airLetGo) phase = 2;
      else want = x > p.accelAt ? 40 : p.holdAccel;
    }
    if (phase === 2) { want = -13.9 + ((vt + p.rel2) - v) * p.k2; if (x < p.resetAt) { car.inReset = true; phase = 3; } }
    else if (phase === 3) { car.inThrottle = 0; car.inBrake = 1; return; }
    if (want > 0) { car.inThrottle = Math.min(1, want / 6); car.inBrake = 0; } else { car.inThrottle = 0; car.inBrake = car.speed > 0.3 ? Math.min(1, -want / 17) : 0; }
  });
  return { f, a, c };
}

const draw = {
  R: () => { const kmhB = between(140, 190); return { kmhB, kmhA: kmhB + between(60, 80), kmhC: kmhB + between(55, 90), start: between(2, 10), ahead: between(0, 8), slower: between(0, 14), reach: between(3, 25),
    side: between(-0.6, 0.6), accelAt: between(0, 4), brake: between(5, 60), resetAt: between(-6, 3), accel2At: between(0, 5), after: between(-17, 6) }; },
  S: () => { const kmhB = between(140, 190); return { kmhB, kmhA: kmhB + between(60, 80), kmhC: kmhB + between(55, 90), start: between(2, 10), ahead: between(0, 8), slower: between(0, 14), reach: between(3, 25), follow: between(0, 1),
    side: between(-0.6, 0.6), accelAt: between(0, 4), holdAccel: between(0, 3), rel2: between(-4, 14), k2: between(1, 12), resetAt: between(-4, 3) }; },
};

const result = { flightYieldSpeed: T.flightYieldSpeed, flightWaitMax: T.flightWaitMax, trials, recipes: {} };
for (const [name, recipe] of [['R', recipeR], ['S', recipeS]]) {
  const r = { trials, flights: 0, waited: 0, resetPressed: 0, putBack: 0, notEnded: 0, cutByTheEndOfTheRun: 0, setDownInACar: 0, worstBeyondPlan: 0, over3s: 0, worst: null, flewBackwards: 0, worstFlyingOn: 0, worstFlyingOnRecipe: null };
  for (let i = 0; i < trials; i++) {
    const p = draw[name](), { f, a, c } = recipe(p);
    const fl = watchFlights(f, 9).find((x) => x.car === a);
    if (f.events.some((e) => e.type === 'manualReset' && e.car === c.index)) r.resetPressed++;
    if (!fl) continue;
    r.flights++;
    if (fl.waited > 0) r.waited++;
    if (fl.down < 0) { if ((f.step - fl.up) * H.SIM_DT > fl.car.airPlanned + T.flightWaitMax + 0.2) r.notEnded++; else r.cutByTheEndOfTheRun++; continue; }
    if (fl.putBack) r.putBack++;
    if (fl.overlapAtLanding > 0) r.setDownInACar++;
    const beyond = fl.seconds - fl.car.airPlanned;
    if (beyond > 3) r.over3s++;
    if (fl.backwards >= 0.5) r.flewBackwards++;
    else if (fl.landedSpeed > 20 && fl.waited > 1 && beyond > r.worstFlyingOn) { r.worstFlyingOn = beyond; r.worstFlyingOnRecipe = p; }   // (it flew on past the car below, came down still fast)
    if (beyond > r.worstBeyondPlan) { r.worstBeyondPlan = beyond; r.worst = p; }
  }
  r.worstBeyondPlan = Number(r.worstBeyondPlan.toFixed(3)); r.worstFlyingOn = Number(r.worstFlyingOn.toFixed(3));
  result.recipes[name] = r;
  console.log(name, JSON.stringify({ ...r, worst: undefined, worstFlyingOnRecipe: undefined }));
}
writeFileSync(out, JSON.stringify(result, null, 1));
