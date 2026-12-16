// The voicing of the engines (how high and how bright they sound): four variants, one of them used by the game.
import test from 'node:test';
import assert from 'node:assert/strict';
import { AUDIO_TUNING, ENGINE_VOICINGS, ENGINE_VOICING_DEFAULT, selectEngineVoicing } from '../../src/audio/audio-tuning.js';

const applied = (name) => Object.entries(ENGINE_VOICINGS[name].engine).every(([key, value]) => AUDIO_TUNING.engine[key] === value)
  && Object.entries(ENGINE_VOICINGS[name].opponents).every(([key, value]) => AUDIO_TUNING.opponents[key] === value);

test('engine voicing: the game uses the default voicing, and every value of the engine sound is defined', () => {
  assert.ok(ENGINE_VOICINGS[ENGINE_VOICING_DEFAULT], 'the default voicing exists');
  assert.ok(applied(ENGINE_VOICING_DEFAULT), 'its values are those of the tuning');
  for (const key of ['pitch', 'sawOn', 'toneOpen', 'toneTrackOn', 'formantBase', 'formantRange', 'formantGain', 'barkLevel', 'barkMax', 'intakeBase', 'intakeRange']) {
    assert.ok(Number.isFinite(AUDIO_TUNING.engine[key]) && AUDIO_TUNING.engine[key] > 0, `engine.${key} = ${AUDIO_TUNING.engine[key]}`);
  }
  assert.ok(AUDIO_TUNING.opponents.toneThrottle > 0);
  // every voicing sets the same values, so that changing voicing leaves nothing of the previous one
  const keys = (name) => Object.keys(ENGINE_VOICINGS[name].engine).sort().join() + '|' + Object.keys(ENGINE_VOICINGS[name].opponents).sort().join();
  for (const name of Object.keys(ENGINE_VOICINGS)) assert.equal(keys(name), keys('a'), `voicing ${name} sets the same values as voicing a`);
});

test('engine voicing: "a" is the first voicing, the others are lower and cut more treble, in that order', () => {
  const { a, b, c, d } = ENGINE_VOICINGS;
  // the values the game had before the voicings existed
  assert.deepEqual(a.engine, { pitch: 1, sawOn: 0.42, toneOpen: 5200, toneTrackOn: 6, formantBase: 1250, formantRange: 1300, formantGain: 10, barkLevel: 0.5, barkMax: 3400, intakeBase: 1700, intakeRange: 2600 });
  assert.deepEqual(a.opponents, { toneThrottle: 7500 });
  for (const key of Object.keys(a.engine)) {
    assert.ok(b.engine[key] < a.engine[key], `b.${key} below a.${key}`);
    assert.ok(c.engine[key] < b.engine[key], `c.${key} below b.${key}`);
    assert.ok(d.engine[key] < c.engine[key], `d.${key} below c.${key}`);
  }
  assert.ok(d.opponents.toneThrottle < c.opponents.toneThrottle && c.opponents.toneThrottle < b.opponents.toneThrottle && b.opponents.toneThrottle < a.opponents.toneThrottle);
  // firing frequency of the player's engine at full revs (10 cylinders, 13500 rpm): 1125 Hz with the first voicing
  const firing = (v) => (AUDIO_TUNING.engine.rpmMax / 60) * AUDIO_TUNING.engine.cylinders[0] * 0.5 * v.engine.pitch;
  assert.equal(firing(a), 1125);
  assert.ok(firing(ENGINE_VOICINGS[ENGINE_VOICING_DEFAULT]) <= 650, `the game: ${firing(ENGINE_VOICINGS[ENGINE_VOICING_DEFAULT])} Hz`);
});

test('engine voicing: a voicing can be chosen by name, an unknown name changes nothing', () => {
  try {
    assert.equal(selectEngineVoicing('C'), true); assert.ok(applied('c'));
    assert.equal(selectEngineVoicing('z'), false); assert.ok(applied('c'), 'unchanged by an unknown name');
    assert.equal(selectEngineVoicing('a'), true); assert.ok(applied('a'));
    assert.equal(AUDIO_TUNING.engine.rpmMax, 13500); assert.deepEqual(AUDIO_TUNING.engine.cylinders, [10, 12]);   // (the engine itself is not changed)
  } finally {
    selectEngineVoicing(ENGINE_VOICING_DEFAULT);
  }
  assert.ok(applied(ENGINE_VOICING_DEFAULT));
});
