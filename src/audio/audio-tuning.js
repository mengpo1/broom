// Tunable numbers of the procedural audio engine. Levels are linear gains, times are seconds,
// frequencies are hertz. Nothing here is measured from a real car: these are design choices.

// Voicing of the engines: how high and how bright they sound. The first voicing ("a") was found too shrill by the
// player: its firing frequency reaches 1125 Hz at full revs and three quarters of its spectrum lie above 2 kHz. Four
// variants await the player's ear (index.html#engine=a, b, c or d: a development option, not a setting); the game uses
// ENGINE_VOICING_DEFAULT. `pitch` transposes every engine: it is the sound of a given engine speed that changes, not
// the engine speed (0.8: a major third lower; 0.67: a fifth lower). The other values are the treble of the player's
// engine on the throttle (the saw at the firing frequency, the low-pass, the presence peak, the exhaust bark, the
// intake noise) and of the other cars. What each one measures: work/benchmarks/engine-voicings.json.
export const ENGINE_VOICINGS = {
  a: {
    engine: { pitch: 1, sawOn: 0.42, toneOpen: 5200, toneTrackOn: 6, formantBase: 1250, formantRange: 1300, formantGain: 10, barkLevel: 0.5, barkMax: 3400, intakeBase: 1700, intakeRange: 2600 },
    opponents: { toneThrottle: 7500 },
  },
  b: {
    engine: { pitch: 0.8, sawOn: 0.34, toneOpen: 3000, toneTrackOn: 3.5, formantBase: 1050, formantRange: 1000, formantGain: 7, barkLevel: 0.45, barkMax: 2700, intakeBase: 1400, intakeRange: 2100 },
    opponents: { toneThrottle: 6000 },
  },
  c: {
    engine: { pitch: 0.67, sawOn: 0.28, toneOpen: 2200, toneTrackOn: 3, formantBase: 900, formantRange: 800, formantGain: 5, barkLevel: 0.4, barkMax: 2200, intakeBase: 1200, intakeRange: 1700 },
    opponents: { toneThrottle: 5000 },
  },
  // "b" was still found too high by the player (15/12): "d" sits below "c", about a fifth (half an octave) under "b".
  d: {
    engine: { pitch: 0.56, sawOn: 0.22, toneOpen: 1600, toneTrackOn: 2.5, formantBase: 750, formantRange: 600, formantGain: 4, barkLevel: 0.35, barkMax: 1800, intakeBase: 1000, intakeRange: 1300 },
    opponents: { toneThrottle: 4000 },
  },
};
export const ENGINE_VOICING_DEFAULT = 'd';

export const AUDIO_TUNING = {
  mix: {
    volumeCurve: 2,            // exponent applied to the 0..1 volume settings (2 = perceptual)
    fadeTau: 0.045,            // time constant of bus fades (volume changes, pause, scene changes)
    suspendDelay: 0.25,        // the context is really suspended this long after suspend()
    detachDelay: 0.6,          // the race graph is unplugged this long after leaving the 'race' scene
    stallTime: 0.35,           // race sounds fade out when update() has not been called for this long
    compressorThreshold: -15,  // dB
    compressorKnee: 9,         // dB
    compressorRatio: 5,
    compressorAttack: 0.004,
    compressorRelease: 0.2,
    postCompressor: 0.85,      // compensates the make-up gain of the compressor
    limiterKnee: 0.6,          // the safety limiter is linear below this level...
    limiterCeiling: 0.97,      // ...and never exceeds this one
    limiterRange: 2.5,         // input level mapped to the end of the limiter curve
    splitPan: 0.32,            // 2 players: player 1 at -splitPan, player 2 at +splitPan
    wanderRate: 6, flutterRate: 16,   // random points per second of the two shared control signals
    resultsCrowd: 0.75,        // crowd level on the results screen
  },

  engine: {
    rpmIdle: 3500,
    rpmMax: 13500,
    rpmFloor: 700,             // below this the engine is considered stopped
    cylinders: [10, 12],       // player 1 / player 2: firing frequency = rpm / 60 * cylinders / 2 (times the pitch of the voicing)
    firingPartials: [1, 0.62, 0.42, 0.27, 0.17, 0.1],      // harmonics of the firing frequency
    halfPartials: [0.4, 0.24, 0.15, 0.1, 0.06, 0.04],      // odd multiples of half the firing frequency (bank to bank)
    roughness: 0.05,           // level of every other half engine order (cylinder to cylinder differences)
    pitchTau: 0.024,           // smoothing of the oscillator frequencies
    paramTau: 0.035,           // smoothing of gains and filters
    level: 0.5,                // overall level of a player engine
    levelOff: 0.55,            // closed throttle level relative to full throttle
    levelIdle: 0.55,           // idle rpm level relative to the limiter
    waveOff: 0.5, waveOn: 0.62,     // engine-order wavetable (fundamental = one 4-stroke cycle)
    sawOff: 0.1,                    // saw at the firing frequency (the scream); on the throttle: sawOn, in the voicing
    growlOff: 0.2, growlOn: 0.3,    // saw at half the firing frequency (fades as the revs rise)
    subLevel: 0.2,                  // square at engine order 1 (mechanical body)
    sawDetune: 1.004, growlDetune: 0.995,
    driveOff: 0.9, driveOn: 2.4,    // gain in front of the distortion, closed / open throttle
    driveAsymmetry: 0.22,           // even harmonics of the distortion curve
    toneClosed: 500, toneTrackOff: 1.6,   // low-pass closed throttle: toneClosed + firing * toneTrackOff
    toneMax: 13000,                       // low-pass open throttle: toneOpen + firing * toneTrackOn (in the voicing)
    bodyFrequency: 360, bodyGain: 5,      // fixed exhaust resonance (peaking, dB)
    formantQ: 1.3,             // presence peak: formantBase + formantRange * revs, formantGain dB at full throttle (in the voicing)
    barkQ: 1.4, barkMin: 800,  // band-pass at twice the firing frequency, opens with throttle (barkLevel, barkMax: in the voicing)
    raspLevel: 0.2,            // noise mixed in front of the distortion (rasp)
    intakeLevel: 0.2, intakeQ: 1.3,   // intake noise: band at intakeBase + intakeRange * revs (in the voicing)
    burbleLevel: 4, burbleRate: 26, burbleFrequency: 330, burbleMinRev: 0.22,   // rate: pops per second
    flutterCents: 7,           // slow random pitch flutter
    limiterRate: 23,           // stutter frequency when on the rev limiter
    limiterDepth: 0.42,        // gain swings between 1 - 2 * depth and 1
    limiterWobble: 35,         // cents of pitch wobble on the limiter
    shiftCutTime: 0.075, shiftCutDepth: 0.14, shiftCutAttack: 0.006, shiftCutRelease: 0.02,
    shiftDipCents: 170,        // pitch dip of an upshift
    shiftBlipCents: 230,       // throttle blip of a downshift
    turboLevel: 0.12, turboBase: 2900, turboRange: 3400, turboSpool: 0.16, turboNoise: 0.9,
    ...ENGINE_VOICINGS[ENGINE_VOICING_DEFAULT].engine,
  },

  opponents: {
    voices: 4,
    cylinders: [12, 10, 8],    // engine layouts, picked from the car index
    level: 0.55,
    levelOff: 0.4, levelIdle: 0.5,
    waveLevel: 0.6, sawLevel: 0.36,
    refDistance: 7,            // m, full level inside this radius
    rolloff: 0.55,             // inverse distance attenuation factor
    maxDistance: 240,          // m, inaudible beyond
    keepBias: 0.8,             // distance factor favouring cars that already own a voice
    gainTau: 0.04, pitchTau: 0.035,
    stealLevel: 0.004,         // a released voice can be reused once its level is below this
    soundSpeed: 340,
    dopplerScale: 2.2,         // exaggeration of the relative speed
    dopplerMin: 0.72, dopplerMax: 1.36,
    dopplerSoftness: 36,       // m^2, softens the pitch flip while passing
    toneBase: 1300, toneBehind: 0.55, toneDistance: 0.012, aheadSoftness: 8,   // (toneThrottle: in the voicing)
    panWidth: 3.5, panDepth: 0.12, panAmount: 0.95,
    shiftCut: 0.3, shiftCutTime: 0.07,
    ...ENGINE_VOICINGS[ENGINE_VOICING_DEFAULT].opponents,
  },

  wind: {
    topSpeed: 95,
    level: 0.7, exponent: 1.9, lowFrequency: 220, highFrequency: 1500, q: 0.45,
    hissLevel: 0.2, hissExponent: 3, hissFrequency: 3400,
    buffet: 0.3, draftBuffet: 0.55,
    roadLevel: 0.55, roadLow: 70, roadHigh: 420,
    tau: 0.09,
  },

  tyres: {
    skidLevel: 6, slipMin: 0.22, slipFull: 1.15, speedMin: 3, speedFull: 16,
    frequency: 1020, frequencyRange: 330, q: 16, secondRatio: 1.62, secondLevel: 0.45,
    wobbleRate: 6.3, wobbleCents: 55, driftCents: 130,
    spinLevel: 0.85, spinPitch: 0.72,
    tau: 0.045,
  },

  surface: {
    kerbLevel: 0.4, kerbPitch: 1.7, kerbRateMin: 7, kerbRateMax: 58, kerbTone: 150, kerbNoise: 0.55, kerbNoiseFrequency: 340,
    grassLevel: 0.5, grassFrequency: 380,
    gravelLevel: 0.5, gravelFrequency: 1700, gravelGrit: 150,   // grit: stones per second
    speedMin: 1.5, speedFull: 30,
    wheelCircumference: 2.07,  // m, rate of the puncture flapping
    flapLevel: 0.32,
    tau: 0.03,
  },

  brake: { level: 0.6, frequency: 5200, q: 1.1, brakeMin: 0.45, speedMin: 14, speedFull: 60, tau: 0.05 },

  crowd: {
    level: 0.16,               // bed level far from any grandstand
    nearLevel: 0.6,            // extra level at the start/finish grandstand
    falloff: 170,              // m, size of a grandstand's audible zone
    stands: [0, 1, 0.37, 0.45, 0.68, 0.55],   // pairs: lap fraction, relative level
    swell: 0.35, swellMin: 1.4, swellMax: 4.5, swellRate: 0.6,
    countdownBoost: 1.2,
    lowFrequency: 520, midFrequency: 1150, highFrequency: 2500,
    texture: 0.5,              // depth of the slow random modulation of each band
    cheerAttack: 0.22, cheerHold: 1.1, cheerRelease: 0.9,
    cheerGreen: 0.9, cheerOvertake: 0.5, cheerFinish: 1, cheerOther: 0.45,
    tau: 0.25,
  },

  sfx: {
    maxActive: 28,             // one-shot graphs alive at once
    level: 0.9,
    lightFrequency: 587, lightTime: 0.13, greenFrequency: 1175, greenTime: 0.6, signalLevel: 0.3,
    uiLevel: 0.22,
    impactMinInterval: 0.09,   // s between two impact sounds of the same listener
    impactSpeedFull: 16,       // m/s giving the loudest impact
    scrapeSpeed: 1.6,          // below this an impact is only a scrape
    hearingDistance: 130,      // m, events of other cars are audible inside this radius
    hearingRef: 10,
    panWidth: 5,
  },
};

/** Use one of the engine voicings (see ENGINE_VOICINGS). Returns false, and changes nothing, for an unknown name. */
export function selectEngineVoicing(name) {
  const voicing = ENGINE_VOICINGS[String(name).toLowerCase()];
  if (!voicing) return false;
  Object.assign(AUDIO_TUNING.engine, voicing.engine);
  Object.assign(AUDIO_TUNING.opponents, voicing.opponents);
  return true;
}
