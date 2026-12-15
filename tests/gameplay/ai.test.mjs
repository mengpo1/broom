// Computer drivers: they follow the circuit, brake for corners, overtake, survive contacts and
// finish — with the same simulation as a human car.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTrack, relativeS } from '../../src/tracks/track-builder.js';
import { getCircuit, CIRCUITS } from '../../src/tracks/track-catalog.js';
import { Race, RACE_PHASE, SIM_DT } from '../../src/gameplay/race.js';
import { RULE_PRESETS } from '../../src/gameplay/rules.js';
import { DRIVERS } from '../../src/vehicles/liveries.js';
import { putBackOnTrack } from '../../src/physics/car-physics.js';

function run(circuit, count, laps, rules = 'racing', difficulty = 'pro', watch = null, seed = 3) {
  const track = buildTrack(getCircuit(circuit));
  const race = new Race({ track, laps, entries: DRIVERS.slice(0, count).map((driver) => ({ driver })), rules: RULE_PRESETS[rules], difficulty, seed });
  const counts = {};
  let steps = 0;
  while (race.phase !== RACE_PHASE.FINISHED && steps < 1800 / SIM_DT) {
    race.step(SIM_DT); steps++;
    for (let i = 0; i < race.eventCount; i++) counts[race.events[i].type] = (counts[race.events[i].type] || 0) + 1;
    race.eventCount = 0;
    if (watch && steps % 12 === 0) watch(race);
  }
  return { race, counts, track };
}

test('a lone computer driver laps cleanly: stays on the road, no reset, no wall', () => {
  for (const id of ['hazelbrook', 'montclair', 'meridian-docks']) {
    const { race } = run(id, 1, 2, 'training');
    const car = race.cars[0];
    assert.ok(car.finished, `${id}: finished`);
    assert.equal(car.resets, 0, `${id}: resets`);
    assert.equal(car.wallHits, 0, `${id}: wall hits`);
    assert.ok(car.offTrackTime < 1.5, `${id}: off-track ${car.offTrackTime}`);
  }
});

test('braking: corners are taken much slower than the straights, and the brakes are used', () => {
  let minSpeed = 1e9, maxSpeed = 0, braked = 0, samples = 0;
  run('porto-sereno', 1, 2, 'training', 'pro', (race) => {
    const car = race.cars[0];
    if (race.phase !== RACE_PHASE.RACING || car.lap < 1 || car.finished) return;
    samples++;
    minSpeed = Math.min(minSpeed, car.speed); maxSpeed = Math.max(maxSpeed, car.speed);
    if (car.brake > 0.5) braked++;
  });
  assert.ok(maxSpeed > 70, `fast on the straight (${maxSpeed})`);
  assert.ok(minSpeed < maxSpeed * 0.6, `slow in the tightest corner (${minSpeed})`);
  assert.ok(braked / samples > 0.04, 'brakes hard for a noticeable share of the lap');
});

test('traffic: overtakes happen, contacts are survived, the whole field finishes', () => {
  const { race, counts } = run('hazelbrook', 16, 3);
  assert.ok((counts.overtake || 0) >= 10, `overtakes: ${counts.overtake}`);
  const done = race.cars.filter((c) => c.finished || c.lap >= 2).length;
  assert.ok(done >= 14, `${done} cars classified`);
  for (const car of race.cars) {
    assert.ok(Number.isFinite(car.x) && Number.isFinite(car.z) && Number.isFinite(car.speed), 'state stays finite after contacts');
    assert.ok(car.resets <= 2, `resets ${car.resets}`);
  }
  // faster rated drivers should on average finish ahead of slower ones. One race is a single draw (the halves
  // differ by about one rank in a race, and either way on some seeds): the check pools three races.
  let front = 0, back = 0;
  for (const r of [race, run('hazelbrook', 16, 3, 'racing', 'pro', null, 4).race, run('hazelbrook', 16, 3, 'racing', 'pro', null, 5).race]) {
    const order = r.classification().map((row) => DRIVERS.indexOf(row.driver));
    front += order.slice(0, 8).reduce((a, b) => a + b, 0) / 24; back += order.slice(8).reduce((a, b) => a + b, 0) / 24;
  }
  assert.ok(front < back, `front half is better rated (${front.toFixed(2)} vs ${back.toFixed(2)})`);
});

test('difficulty levels change the pace', () => {
  const lap = (difficulty) => run('hazelbrook', 1, 2, 'training', difficulty).race.cars[0].bestLapTime;
  const novice = lap('novice'), expert = lap('expert');
  assert.ok(expert < novice - 1.5, `expert ${expert} vs novice ${novice}`);
});

test('pit stops: with fast attrition, computer drivers stop for tyres or fuel and rejoin', () => {
  const track = buildTrack(getCircuit('hazelbrook'));
  const race = new Race({ track, laps: 6, entries: DRIVERS.slice(0, 6).map((driver) => ({ driver })), rules: { ...RULE_PRESETS.racing, attrition: 'fast' }, difficulty: 'pro', seed: 5 });
  let steps = 0, stops = 0;
  while (race.phase !== RACE_PHASE.FINISHED && steps < 1500 / SIM_DT) {
    race.step(SIM_DT); steps++;
    for (let i = 0; i < race.eventCount; i++) if (race.events[i].type === 'pitDone') stops++;
    race.eventCount = 0;
  }
  assert.ok(stops >= 3, `pit stops: ${stops}`);
  assert.ok(race.cars.filter((c) => c.finished).length >= 4, 'cars rejoined and finished');
});

test('every circuit of the three seasons can be raced by the computer', () => {
  for (const def of CIRCUITS) {
    const { race } = run(def.id, 6, 1, 'arcade', 'amateur');
    assert.equal(race.phase, RACE_PHASE.FINISHED, `${def.id} finished`);
    assert.ok(race.cars.filter((c) => c.finished).length >= 5, `${def.id}: field finished`);
  }
});

test('a computer car in the pit lane follows it whatever the rules: in arcade too it does not scrape the pit wall', () => {
  // (fifth pass of the independent review. The routing of the pit lane was only used with pit stops (racing rules): in
  // arcade a computer car put back in the pit lane by the last resort of a flight drove along the wall for 15 s, against
  // it, 348 contacts. It now follows the lane like a car that has made its stop)
  for (const rules of ['arcade', 'racing']) {
    const track = buildTrack(getCircuit('kestrel-fields')), pit = track.pit;
    const race = new Race({ track, laps: 3, entries: DRIVERS.slice(0, 8).map((driver) => ({ driver })), rules: RULE_PRESETS[rules], difficulty: 'pro', seed: 11 });
    while (race.time < 20) { race.step(SIM_DT); race.eventCount = 0; }
    const car = race.cars[5];
    car.inPit = true; putBackOnTrack(car, track, track.length - 200, pit.side * pit.laneD, null); car.inPit = true;
    let walls = 0, out = null, t = 0;
    while (t < 25) {
      race.step(SIM_DT); t += SIM_DT;
      for (let e = 0; e < race.eventCount; e++) if (race.events[e].car === car.index && race.events[e].type === 'wall') walls++;
      race.eventCount = 0;
      if (out === null && !car.inPit) out = t;
    }
    assert.equal(walls, 0, `${rules}: ${walls} contacts with a wall in the pit lane`);
    assert.ok(out !== null && out < 20, `${rules}: it leaves the pit lane (after ${out?.toFixed(1)} s)`);
  }
  // (and without pit stops, a car only nudged into the pit entry, before the wall, still goes back to the track)
  const track = buildTrack(getCircuit('kestrel-fields')), pit = track.pit;
  const race = new Race({ track, laps: 3, entries: DRIVERS.slice(0, 8).map((driver) => ({ driver })), rules: RULE_PRESETS.arcade, difficulty: 'pro', seed: 11 });
  while (race.time < 20) { race.step(SIM_DT); race.eventCount = 0; }
  const car = race.cars[5];
  putBackOnTrack(car, track, track.length - 290, pit.side * (pit.wallD + 0.3), null); car.speed = 45;
  let inLane = false;
  for (let t = 0; t < 8; t += SIM_DT) { race.step(SIM_DT); race.eventCount = 0; if (car.inPit && relativeS(track, car.s) > pit.wallStartS) inLane = true; }
  assert.equal(inLane, false, 'arcade: a car nudged into the pit entry goes back to the track');
});

test('a computer car back from the grass lets a much faster car go by before it cuts back onto the road', () => {
  // (the grass and the gravel now slow a car hard: it came back at about 115 km/h, cutting across at 20 to 25 degrees,
  // in front of cars arriving at 250 km/h that could neither brake nor avoid it, and they were thrown in the air)
  const track = buildTrack(getCircuit('hazelbrook')), hw = track.halfWidth;
  const race = new Race({ track, laps: 3, entries: DRIVERS.slice(0, 2).map((driver) => ({ driver })), rules: RULE_PRESETS.arcade, difficulty: 'pro', seed: 5 });
  while (race.phase === RACE_PHASE.COUNTDOWN) { race.step(SIM_DT); race.eventCount = 0; }
  const [fast, slow] = race.cars;
  const side = -track.pit.side;
  putBackOnTrack(slow, track, 420, side * (hw + 1.6), null); slow.speed = 31; slow.gear = 3; slow.ghostTimer = 0;
  putBackOnTrack(fast, track, 330, sampleLine(track, 330), null); fast.speed = 70; fast.gear = 5; fast.ghostTimer = 0;
  let closest = 1e9, passed = null, back = null;
  for (let t = 0; t < 8; t += SIM_DT) {
    race.step(SIM_DT); race.eventCount = 0;
    if (passed === null && fast.s > slow.s + 6) passed = t;                // (s, not progress: the cars were moved)
    if (passed === null) closest = Math.min(closest, Math.abs(slow.d));
    else if (back === null && Math.abs(slow.d) < hw) back = t;
  }
  assert.ok(passed !== null, 'the fast car went by');
  assert.ok(closest > hw, `the slow car stayed off the road until then (closest ${closest.toFixed(2)} m from the centre, edge ${hw} m)`);
  assert.ok(back !== null && back - passed < 4, `then it came back onto the road (${back === null ? 'never' : (back - passed).toFixed(1) + ' s later'})`);
});

function sampleLine(track, s) { return track.line[Math.floor(s / track.ds) % track.n]; }
