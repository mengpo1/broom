// Computer drivers off the road: every circuit, 18 computer cars, time on grass and in gravel, entries, longest stay
// off the road, stays over 5 s, resets, winner time. Simulation only; runs against any checkout.
//   node work/scripts/offroad-ai.mjs [ROOT] [laps=2] [rules=racing] [difficulty=expert] [seeds=11 or 3,7]
import { resolve } from 'node:path';
const ROOT = resolve(process.argv[2] || new URL('../..', import.meta.url).pathname); const laps = +(process.argv[3] || 2), rulesName = process.argv[4] || 'racing', diff = process.argv[5] || 'expert', seeds = (process.argv[6] || '11').split(',').map(Number);
const { buildTrack, SURFACE } = await import(ROOT + '/src/tracks/track-builder.js');
const { CIRCUITS } = await import(ROOT + '/src/tracks/track-catalog.js');
const { Race, RACE_PHASE, SIM_DT } = await import(ROOT + '/src/gameplay/race.js');
const { RULE_PRESETS } = await import(ROOT + '/src/gameplay/rules.js');
const { DRIVERS } = await import(ROOT + '/src/vehicles/liveries.js');
const T = { races: 0, winner: 0, finishers: 0, resets: 0, grass: 0, gravel: 0, longest: 0, stints5: 0, offEntries: 0 };
for (const seed of seeds) for (const def of CIRCUITS) {
  const track = buildTrack(def);
  const entries = DRIVERS.map((driver) => ({ driver }));
  const race = new Race({ track, laps, entries, rules: RULE_PRESETS[rulesName], difficulty: diff, seed });
  const stint = new Float64Array(race.cars.length); const wasOff = new Uint8Array(race.cars.length);
  let steps = 0, grass = 0, gravel = 0, longest = 0, stints5 = 0, entriesOff = 0;
  while (race.phase !== RACE_PHASE.FINISHED && steps < 120 * 60 * 25) {
    race.step(SIM_DT); steps++; race.eventCount = 0;
    if (race.phase !== RACE_PHASE.RACING) continue;
    race.cars.forEach((c, k) => {
      const off = c.surface === SURFACE.GRASS || c.surface === SURFACE.GRAVEL;
      if (c.surface === SURFACE.GRASS) grass += SIM_DT; if (c.surface === SURFACE.GRAVEL) gravel += SIM_DT;
      if (off) { if (!wasOff[k]) entriesOff++; stint[k] += SIM_DT; longest = Math.max(longest, stint[k]); }
      else { if (stint[k] > 5) stints5++; stint[k] = 0; }
      wasOff[k] = off;
    });
  }
  const cars = race.cars;
  const winner = Math.min(...cars.filter((c) => c.finished).map((c) => c.finishTime));
  const fin = cars.filter((c) => c.finished).length, resets = cars.reduce((a, c) => a + c.resets, 0);
  console.log(`${def.id.padEnd(15)} s${seed} winner ${winner.toFixed(1)} fin ${fin}/${cars.length} resets ${resets} | off: entries ${entriesOff} grass ${grass.toFixed(1)}s gravel ${gravel.toFixed(1)}s longest ${longest.toFixed(1)}s stints>5s ${stints5}`);
  T.races++; T.winner += winner; T.finishers += fin; T.resets += resets; T.grass += grass; T.gravel += gravel; T.longest = Math.max(T.longest, longest); T.stints5 += stints5; T.offEntries += entriesOff;
}
console.log('TOTAL', JSON.stringify(Object.fromEntries(Object.entries(T).map(([k, v]) => [k, +v.toFixed(1)]))));
