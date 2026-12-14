// Arms of the driver in the cockpit view: where the hands, wrists and elbows are drawn for a given turn
// of the steering wheel. Pure geometry, no drawing (cockpit-layer.js draws; tests/unit/driver-arms.test.mjs
// checks it).
//
// The wheel used to be one drawing with the hands and forearms painted on it, turned as a whole: the
// elbows went round with the rim, and beyond about 54 degrees the forearms came out of the side of the
// cockpit. Now the wheel turns alone and each arm is drawn on its own: the gloved hand stays clamped
// on the rim and turns with it, the elbow stays near the body (it follows the turn only a little, as
// the shoulders do), and the forearm is stretched between the two. Past a quarter turn the hand that
// rises goes over the top of the wheel and its forearm crosses in front of the rim and the hub, the
// arm-over-arm of a driver who has wound on all the lock he can (genre reference: the third hand
// position of the footage studied in docs/specifications/derapage.md).
//
// Every length is in units of the wheel drawing (the canvas is STEERING_CANVAS wide, the wheel centre
// at its middle), so the compositor only has to scale, rotate and flatten.

/** Width of the wheel drawing in its own units (STEERING.size of cockpit-art.js). */
export const STEERING_CANVAS = 800;
const S = STEERING_CANVAS;
/** Radius at which the hands grip the rim (middle of the rim, plus the thickness of the glove). */
export const GRIP_RADIUS = S * 0.452 - (S * 0.074) / 2 + S * 0.012;
/** Where each hand grips the rim when the wheel is straight (canvas angle, y down): ten to two. */
export const HAND_BASE = { left: Math.PI * 1.16, right: -Math.PI * 0.16 };
/** Elbows, from the wheel centre, wheel straight (they were at the same place in the single drawing). */
export const ELBOW = { left: [-S * 0.35, S * 1.3], right: [S * 0.35, S * 1.3] };
/** Share of the turn of the wheel that the elbows follow (shoulders and body leaning into the turn). */
export const ELBOW_FOLLOW = 0.22;
/** ... and no further than this (radians): the body does not go on leaning once the arms cross. */
export const ELBOW_TURN_MAX = 0.3;
/** How far the hand on the inside of the turn follows the rim (radians): the validated full lock, 54 degrees. */
export const TRAILING_TRAVEL = 0.95;
/** The wrist, from the grip point of the LEFT hand painted at angle PI: along the rim (up = -y) and outward. */
export const WRIST_OFFSET = [-S * 0.036 * 1.55, S * 0.18 * 1.55];   // (glove-art.js: (along -0.18, out 0.036), inside the cuff, the tangent up and the outward normal to the left, at GLOVE_SCALE)

function rot(x, y, a) { const c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; }

/**
 * Pose of both arms for a wheel turned by `angle` radians (canvas sense: positive turns the top of the wheel
 * to the right, as car.steer > 0 does). Returns, in wheel units from the wheel centre, before the flattening
 * of the wheel: for each arm the grip point, the turn to give the glove drawing (painted for the left hand at
 * angle PI, mirrored for the right hand), the wrist and the elbow; and `order`, the arm drawn first and last:
 * the hand that rises over the top of the wheel is drawn last, so that its forearm crosses in front.
 */
export function armPose(angle, out = { left: {}, right: {}, order: ['right', 'left'] }) {
  const lead = angle >= 0 ? 'left' : 'right';
  for (const side of ['left', 'right']) {
    // the hand on the inside of the turn goes down with the rim up to the validated full lock, then lets the rim
    // slide in its grip (it would otherwise end under the wheel, the forearm folded); the leading hand goes all the way
    const travel = side === lead ? angle : Math.max(-TRAILING_TRAVEL, Math.min(TRAILING_TRAVEL, angle));
    const base = HAND_BASE[side], a = base + travel, arm = out[side];
    arm.grip = [Math.cos(a) * GRIP_RADIUS, Math.sin(a) * GRIP_RADIUS];
    arm.mirror = side === 'right';
    // the glove is painted for a hand at angle PI (left) or 0 (right, mirrored): it is turned by what separates
    arm.turn = a - (side === 'left' ? Math.PI : 0);
    const wo = side === 'left' ? WRIST_OFFSET : [-WRIST_OFFSET[0], WRIST_OFFSET[1]];
    const w = rot(wo[0], wo[1], arm.turn);
    arm.wrist = [arm.grip[0] + w[0], arm.grip[1] + w[1]];
    const e = rot(ELBOW[side][0], ELBOW[side][1], Math.max(-ELBOW_TURN_MAX, Math.min(ELBOW_TURN_MAX, angle * ELBOW_FOLLOW)));
    arm.elbow = e;
    arm.crossed = false;
  }
  // the hand on the outside of the turn goes up and over: drawn last, its forearm over the other arm
  out.order[0] = lead === 'left' ? 'right' : 'left'; out.order[1] = lead;
  // crossed: the leading hand has gone past the top of the wheel (its forearm then lies across the hub)
  const leadArm = out[lead];
  leadArm.crossed = lead === 'left' ? leadArm.grip[0] > 0 : leadArm.grip[0] < 0;
  return out;
}

/**
 * Turn of the drawn steering wheel, in radians, for a car. The validated steering: 0.95 rad (54 degrees) at full
 * lock, as before. A held-steering variant (car.steering set): `shown` is the steering really applied as a
 * multiple of the reference full lock (car.steerShown, 1 at the stop of phase 1); beyond 1 the wheel keeps
 * turning, `WHEEL_EXTRA` radians per unit of extra lock, up to WHEEL_MAX. The drawing never turns the wheel
 * further without the simulation applying more lock.
 */
export const WHEEL_FULL = 0.95;
export const WHEEL_EXTRA = 1.05;
export const WHEEL_MAX = 2.2;            // 126 degrees: the arms crossed, the leading hand past the top of the wheel
export function wheelTurn(shown) {
  const a = Math.abs(shown);
  const turn = a <= 1 ? a * WHEEL_FULL : WHEEL_FULL + (a - 1) * WHEEL_EXTRA;
  return Math.sign(shown) * Math.min(turn, WHEEL_MAX);
}

/**
 * The turn of the drawn wheel for a car held by its driver (not spinning): wheelTurn of the steering really applied
 * while a held-steering variant drives the car normally, the validated 0.95 x steer otherwise -- and always in the
 * states where the car is not driven (flight, wreck, reset...), where only car.steer is up to date.
 */
export function drawnWheelTurn(car, driving) {
  return car.steering && driving ? wheelTurn(car.steerShown) : car.steer * WHEEL_FULL;
}
