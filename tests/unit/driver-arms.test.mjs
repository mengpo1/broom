// Arms of the driver in the cockpit (src/rendering/compositing/driver-arms.js): the wheel straight shows the arms as
// the single drawing painted them; turning, the hands stay on the rim, the elbows near the body, and past a quarter
// turn the leading arm crosses in front of the wheel.
import test from 'node:test';
import assert from 'node:assert/strict';
import { armPose, wheelTurn, GRIP_RADIUS, HAND_BASE, ELBOW, ELBOW_FOLLOW, ELBOW_TURN_MAX, TRAILING_TRAVEL, WHEEL_FULL, WHEEL_MAX, STEERING_CANVAS } from '../../src/rendering/compositing/driver-arms.js';
import { STEERING, SLEEVE, GLOVE_CANVAS, GLOVE_SCALE } from '../../src/art/cockpits/cockpit-art.js';

const S = STEERING_CANVAS;
const near = (a, b, eps = 1e-9) => Math.abs(a - b) < eps;

test('driver arms: the straight wheel: hands at ten to two, wrists at the cuff of the glove, elbows where the single drawing had them', () => {
  assert.equal(S, STEERING.size, 'same units as the wheel drawing');
  const pose = armPose(0);
  // (paintGlove: grip at the middle of the rim plus the glove, ten to two; wrist (along -0.18, out 0.036) at GLOVE_SCALE; elbow (+-0.35 S, 1.3 S))
  for (const side of ['left', 'right']) {
    const a = HAND_BASE[side], arm = pose[side];
    assert.ok(near(arm.grip[0], Math.cos(a) * GRIP_RADIUS) && near(arm.grip[1], Math.sin(a) * GRIP_RADIUS));
    let tx = -Math.sin(a), ty = Math.cos(a); if (ty > 0) { tx = -tx; ty = -ty; }
    const g = GLOVE_SCALE, wrist = [arm.grip[0] - tx * S * 0.18 * g + Math.cos(a) * S * 0.036 * g, arm.grip[1] - ty * S * 0.18 * g + Math.sin(a) * S * 0.036 * g];
    assert.ok(near(arm.wrist[0], wrist[0], 1e-6) && near(arm.wrist[1], wrist[1], 1e-6), `${side} wrist`);
    assert.deepEqual(arm.elbow.map((v) => Math.round(v * 1e6) / 1e6), ELBOW[side].map((v) => Math.round(v * 1e6) / 1e6), `${side} elbow`);
    assert.equal(arm.crossed, false);
  }
  // the sleeve drawing is as long as the straight forearm: no stretch with the wheel straight, for both arms
  for (const side of ['left', 'right']) {
    const arm = pose[side];
    assert.ok(near(Math.hypot(arm.elbow[0] - arm.wrist[0], arm.elbow[1] - arm.wrist[1]), SLEEVE.length, 1e-6));
  }
  assert.ok(GLOVE_CANVAS >= 2 * (0.205 * GLOVE_SCALE + 0.01) * S, 'the glove drawing holds the whole glove (fingers to gauntlet)');
});

test('driver arms: hands on the rim, elbows near the body, the leading arm crossing in front past a quarter turn', () => {
  for (let angle = -WHEEL_MAX; angle <= WHEEL_MAX; angle += 0.05) {
    const pose = armPose(angle);
    const lead = angle >= 0 ? 'left' : 'right';
    assert.equal(pose.order[1], lead, 'the hand rising over the top is drawn last');
    for (const side of ['left', 'right']) {
      const arm = pose[side];
      assert.ok(near(Math.hypot(...arm.grip), GRIP_RADIUS, 1e-6), 'the hand stays on the rim');
      // it turns with the rim; the hand on the inside of the turn no further than the validated full lock (it lets the rim slide)
      const travel = side === lead ? angle : Math.max(-TRAILING_TRAVEL, Math.min(TRAILING_TRAVEL, angle));
      assert.ok(near(Math.atan2(arm.grip[1], arm.grip[0]), Math.atan2(Math.sin(HAND_BASE[side] + travel), Math.cos(HAND_BASE[side] + travel)), 1e-9), 'and turns with it');
      if (Math.abs(angle) <= WHEEL_FULL) assert.equal(travel, angle, 'both hands follow the rim over the validated range');
      // elbows: below the wheel, inside the width of the cockpit drawing, moving with a fifth of the turn at most
      assert.ok(arm.elbow[1] > S * 1.1, 'elbow below the wheel');
      assert.ok(Math.abs(arm.elbow[0]) < S * 0.75, `elbow kept inside (${arm.elbow[0].toFixed(0)})`);
      assert.ok(Math.abs(Math.atan2(arm.elbow[0], arm.elbow[1]) - Math.atan2(ELBOW[side][0], ELBOW[side][1]) + Math.max(-ELBOW_TURN_MAX, Math.min(ELBOW_TURN_MAX, angle * ELBOW_FOLLOW))) < 1e-9);
      // forearm: never compressed below 60 % nor stretched beyond 160 % of its drawing (the arm reaching across)
      const len = Math.hypot(arm.elbow[0] - arm.wrist[0], arm.elbow[1] - arm.wrist[1]);
      assert.ok(len > SLEEVE.length * 0.6 && len < SLEEVE.length * 1.6, `${side} forearm ${(len / SLEEVE.length).toFixed(2)} at ${angle.toFixed(2)} rad`);
    }
    // crossed: past the top of the wheel only, which needs more than the validated full lock
    if (Math.abs(angle) <= WHEEL_FULL) assert.equal(pose[lead].crossed, false, `not crossed at ${angle.toFixed(2)} rad`);
  }
  assert.equal(armPose(WHEEL_MAX).left.crossed, true); assert.equal(armPose(-WHEEL_MAX).right.crossed, true);
  assert.ok(wheelTurn(2.04) > 2, 'B3 at full phase 2 (2.04 times the reference lock at 200 km/h): the arms are crossed');
  assert.equal(armPose(wheelTurn(2.04)).left.crossed, true);
});
