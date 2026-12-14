import assert from 'node:assert/strict';
import test from 'node:test';
import {
  GRAVITY_PRESETS,
  RAMP_LENGTH_M,
  SURFACE_MATERIAL_PRESETS,
  computeForceRampSnapshot,
  createInitialMotionState,
  sanitizeForceRampParams,
  stepForceRampMotion,
  type ForceRampMotionState,
  type ForceRampParams,
} from './force-ramp-physics';
import {
  FORCE_RAMP_TIER_GUIDES,
  generateDynamicExplanation,
} from './force-ramp-content';

const BASE_PARAMS: ForceRampParams = {
  angleDeg: 30,
  massKg: 5.0,
  surfaceId: 'custom',
  muStatic: 0.4,
  muKinetic: 0.3,
  initialPositionM: 0.0,
  gravityMs2: 9.81,
};

test('1. Flat ramp (0°): weight=mg, normal=mg, zero parallel pull, zero friction, no motion', () => {
  const params: ForceRampParams = {...BASE_PARAMS, angleDeg: 0};
  const motion = createInitialMotionState(1.5);
  const snap = computeForceRampSnapshot(params, motion);

  assert.ok(Math.abs(snap.weightN - 5 * 9.81) < 1e-9);
  assert.equal(snap.gravityParallelN, 0);
  assert.ok(Math.abs(snap.normalForceN - snap.weightN) < 1e-9);
  assert.equal(snap.activeFrictionN, 0);
  assert.equal(snap.netForceN, 0);
  assert.equal(snap.accelerationMs2, 0);
  assert.equal(snap.willBreakAwayFromRest, false);
  assert.equal(snap.regime, 'flat-at-rest');

  const next = stepForceRampMotion(params, motion, 0.1);
  assert.equal(next.positionM, 1.5);
  assert.equal(next.velocityMs, 0);
  assert.ok(Math.abs(next.elapsedSec - 0.1) < 1e-9);
});

test('2. Steep ramp with insufficient friction: Newton 2nd Law & kinetic friction', () => {
  const params: ForceRampParams = {
    ...BASE_PARAMS,
    angleDeg: 45,
    muStatic: 0.3,
    muKinetic: 0.2,
  };
  const motion = createInitialMotionState(0);
  const snap = computeForceRampSnapshot(params, motion);
  const rad = (45 * Math.PI) / 180;

  assert.ok(Math.abs(snap.weightN - 5 * 9.81) < 1e-9);
  assert.ok(Math.abs(snap.gravityParallelN - 5 * 9.81 * Math.sin(rad)) < 1e-9);
  assert.ok(Math.abs(snap.normalForceN - 5 * 9.81 * Math.cos(rad)) < 1e-9);
  assert.ok(Math.abs(snap.activeFrictionN - snap.kineticFrictionN) < 1e-9);
  assert.equal(snap.willBreakAwayFromRest, true);
  assert.equal(snap.regime, 'sliding-accelerating');

  const expectedA = 9.81 * (Math.sin(rad) - 0.2 * Math.cos(rad));
  assert.ok(Math.abs(snap.accelerationMs2 - expectedA) < 1e-9);
  assert.ok(Math.abs(snap.netForceN - params.massKg * expectedA) < 1e-9);
});

test('3. Static friction exactly at limiting threshold holds rest & respects f_s <= mu_s * N', () => {
  for (const muS of [0.25, 0.5, 0.78, 1.0]) {
    const thetaC = (Math.atan(muS) * 180) / Math.PI;
    const params: ForceRampParams = {
      ...BASE_PARAMS,
      angleDeg: thetaC,
      muStatic: muS,
      muKinetic: muS * 0.75,
    };
    const snap = computeForceRampSnapshot(params, createInitialMotionState(0));

    assert.equal(snap.willBreakAwayFromRest, false);
    assert.equal(snap.regime, 'resting-static');
    assert.equal(snap.netForceN, 0);
    assert.equal(snap.accelerationMs2, 0);
    assert.ok(
      snap.activeFrictionN <= snap.maxStaticFrictionN,
      `activeFriction (${snap.activeFrictionN}) exceeded maxStatic (${snap.maxStaticFrictionN})`
    );
  }
});

test('4. Strong static friction prevents sliding and matches downhill gravity exactly', () => {
  const params: ForceRampParams = {
    ...BASE_PARAMS,
    angleDeg: 15,
    muStatic: 0.78,
    muKinetic: 0.62,
  };
  const motion = createInitialMotionState(2.0);
  const snap = computeForceRampSnapshot(params, motion);

  assert.equal(snap.regime, 'resting-static');
  assert.ok(snap.activeFrictionN < snap.maxStaticFrictionN);
  assert.ok(Math.abs(snap.activeFrictionN - snap.gravityParallelN) < 1e-9);
  assert.equal(snap.netForceN, 0);

  const afterStep = stepForceRampMotion(params, motion, 0.25);
  assert.equal(afterStep.positionM, 2.0);
  assert.equal(afterStep.velocityMs, 0);
});

test('5. Transition from rest to sliding switches abruptly from static to kinetic friction', () => {
  const thetaC = (Math.atan(0.5) * 180) / Math.PI;
  const params: ForceRampParams = {
    ...BASE_PARAMS,
    angleDeg: thetaC + 0.05,
    muStatic: 0.5,
    muKinetic: 0.3,
  };
  const m0 = createInitialMotionState(0);
  const s0 = computeForceRampSnapshot(params, m0);

  assert.equal(s0.willBreakAwayFromRest, true);
  assert.equal(s0.regime, 'sliding-accelerating');
  assert.ok(Math.abs(s0.activeFrictionN - s0.kineticFrictionN) < 1e-9);
  assert.ok(s0.activeFrictionN < s0.maxStaticFrictionN);
  assert.ok(s0.accelerationMs2 > 0);

  const m1 = stepForceRampMotion(params, m0, 0.1);
  assert.ok(m1.velocityMs > 0);
  assert.ok(m1.positionM > 0);
  assert.equal(m1.hasStartedMoving, true);
});

test('6. Moving object decelerates to zero after parameter change, holds if static holds, and restarts if tilt later exceeds theta_c', () => {
  // Accelerate downhill first on smooth ramp
  const fastParams: ForceRampParams = {
    ...BASE_PARAMS,
    angleDeg: 45,
    muStatic: 0.1,
    muKinetic: 0.05,
  };
  let motion = createInitialMotionState(0);
  for (let i = 0; i < 15; i++) {
    motion = stepForceRampMotion(fastParams, motion, 0.02);
  }
  assert.ok(motion.velocityMs > 1.5);
  assert.equal(motion.reachedBottom, false);

  // Mid-slide parameter change: shallow angle + high friction
  const roughShallow: ForceRampParams = {
    ...BASE_PARAMS,
    angleDeg: 15,
    muStatic: 0.8,
    muKinetic: 0.65,
  };
  const decelSnap = computeForceRampSnapshot(roughShallow, motion);
  assert.equal(decelSnap.regime, 'sliding-decelerating');
  assert.ok(decelSnap.netForceN < 0);
  assert.ok(decelSnap.accelerationMs2 < 0);

  let prevPos = motion.positionM;
  for (let i = 0; i < 400 && motion.velocityMs > 0; i++) {
    motion = stepForceRampMotion(roughShallow, motion, 0.02);
    assert.ok(motion.positionM >= prevPos - 1e-9, 'Block must never reverse uphill');
    prevPos = motion.positionM;
  }

  assert.equal(motion.velocityMs, 0);
  assert.equal(motion.reachedBottom, false);

  // Confirm static friction holds it at rest
  const posAtHalt = motion.positionM;
  const haltSnap = computeForceRampSnapshot(roughShallow, motion);
  assert.equal(haltSnap.regime, 'resting-static');
  assert.equal(haltSnap.accelerationMs2, 0);

  motion = stepForceRampMotion(roughShallow, motion, 0.1);
  assert.equal(motion.positionM, posAtHalt);
  assert.equal(motion.velocityMs, 0);

  // Later tilt steeper past theta_c (~38.66°) -> must break away and slide again!
  const steepRestart: ForceRampParams = {...roughShallow, angleDeg: 45};
  const restartSnap = computeForceRampSnapshot(steepRestart, motion);
  assert.equal(restartSnap.willBreakAwayFromRest, true);
  assert.equal(restartSnap.regime, 'sliding-accelerating');
  assert.ok(restartSnap.accelerationMs2 > 0);

  const restartedMotion = stepForceRampMotion(steepRestart, motion, 0.1);
  assert.ok(restartedMotion.positionM > posAtHalt);
  assert.ok(restartedMotion.velocityMs > 0);
});

test('7. Constant-velocity sliding (F_parallel = f_k or frictionless flat glide) & explanation accuracy', () => {
  const thetaConst = (Math.atan(0.3) * 180) / Math.PI;
  const params: ForceRampParams = {
    ...BASE_PARAMS,
    angleDeg: thetaConst,
    muStatic: 0.5,
    muKinetic: 0.3,
  };
  const moving: ForceRampMotionState = {
    positionM: 3.0,
    velocityMs: 2.0,
    elapsedSec: 1.0,
    hasStartedMoving: true,
    reachedBottom: false,
  };
  const snap = computeForceRampSnapshot(params, moving);
  assert.equal(snap.regime, 'sliding-constant');
  assert.ok(Math.abs(snap.accelerationMs2) < 1e-6);

  const next = stepForceRampMotion(params, moving, 0.5);
  assert.ok(Math.abs(next.positionM - 4.0) < 1e-6);
  assert.ok(Math.abs(next.velocityMs - 2.0) < 1e-6);

  for (const tier of ['explorer', 'discoverer', 'innovator'] as const) {
    const exp = generateDynamicExplanation(tier, params, snap, moving);
    assert.ok(!exp.headline.toLowerCase().includes('unbalanced'));
  }

  // Frictionless 0° flat glide while already moving (Newton's 1st Law)
  const flatFrictionless: ForceRampParams = {
    ...BASE_PARAMS,
    angleDeg: 0,
    muStatic: 0,
    muKinetic: 0,
  };
  const flatSnap = computeForceRampSnapshot(flatFrictionless, moving);
  assert.equal(flatSnap.regime, 'sliding-constant');
  assert.equal(flatSnap.accelerationMs2, 0);
});

test('8. Mass invariance & planetary gravity scaling across all presets', () => {
  for (const gPreset of GRAVITY_PRESETS) {
    const light: ForceRampParams = {
      ...BASE_PARAMS,
      angleDeg: 40,
      massKg: 0.5,
      gravityMs2: gPreset.gravityMs2,
    };
    const heavy: ForceRampParams = {
      ...BASE_PARAMS,
      angleDeg: 40,
      massKg: 20.0,
      gravityMs2: gPreset.gravityMs2,
    };
    const sL = computeForceRampSnapshot(light, createInitialMotionState(0));
    const sH = computeForceRampSnapshot(heavy, createInitialMotionState(0));
    const rad = (40 * Math.PI) / 180;
    const expectedA = gPreset.gravityMs2 * (Math.sin(rad) - 0.3 * Math.cos(rad));

    assert.ok(Math.abs(sL.accelerationMs2 - sH.accelerationMs2) < 1e-9);
    assert.ok(Math.abs(sL.accelerationMs2 - expectedA) < 1e-9);
    assert.ok(Math.abs(sL.criticalSlipAngleDeg - sH.criticalSlipAngleDeg) < 1e-9);
  }
});

test('9. Starting near bottom (7.0 m) & exact closed-form arrival time accuracy', () => {
  const params: ForceRampParams = {
    ...BASE_PARAMS,
    angleDeg: 38,
    muStatic: 0.25,
    muKinetic: 0.2,
    initialPositionM: 7.0,
  };
  let motion = createInitialMotionState(7.0);
  const s0 = computeForceRampSnapshot(params, motion);
  assert.ok(s0.theoreticalTimeToBottomSec !== null);

  for (let i = 0; i < 400 && !motion.reachedBottom; i++) {
    motion = stepForceRampMotion(params, motion, 0.01);
  }
  assert.equal(motion.reachedBottom, true);
  assert.equal(motion.positionM, RAMP_LENGTH_M);
  assert.ok(
    Math.abs(motion.elapsedSec - s0.theoreticalTimeToBottomSec!) < 0.001,
    `Expected ${s0.theoreticalTimeToBottomSec}, got ${motion.elapsedSec}`
  );
});

test('10. Repeated play, pause, +0.1s step, 0.25s simplified step, and reset determinism', () => {
  const params: ForceRampParams = {
    ...BASE_PARAMS,
    angleDeg: 35,
    muStatic: 0.3,
    muKinetic: 0.2,
    initialPositionM: 1.0,
  };

  // Manual Step +0.1s advances exact 0.10 s
  let m = createInitialMotionState(params.initialPositionM);
  m = stepForceRampMotion(params, m, 0.1);
  assert.ok(Math.abs(m.elapsedSec - 0.1) < 1e-9);

  // Simplified Mode 0.25 s step advances exact 0.25 s
  const mSimp = stepForceRampMotion(params, createInitialMotionState(1.0), 0.25);
  assert.ok(Math.abs(mSimp.elapsedSec - 0.25) < 1e-9);

  // Pause & resume preserves state; reset restores initialPositionM exactly
  const paused = m;
  const resumed = stepForceRampMotion(params, paused, 0.1);
  assert.ok(Math.abs(resumed.elapsedSec - 0.2) < 1e-9);
  assert.ok(resumed.positionM > paused.positionM);

  const reset = createInitialMotionState(params.initialPositionM);
  assert.equal(reset.positionM, 1.0);
  assert.equal(reset.velocityMs, 0);
  assert.equal(reset.elapsedSec, 0);
  assert.equal(reset.reachedBottom, false);

  // Stepping after reachedBottom does not advance time or position
  let atBottom = createInitialMotionState(7.0);
  for (let i = 0; i < 200 && !atBottom.reachedBottom; i++) {
    atBottom = stepForceRampMotion(params, atBottom, 0.05);
  }
  assert.equal(atBottom.reachedBottom, true);
  const afterExtraStep = stepForceRampMotion(params, atBottom, 0.1);
  assert.equal(afterExtraStep, atBottom);
});

test('11. Sanitization numerical stability & challenge feedback accuracy at bottom stop', () => {
  const sanitized = sanitizeForceRampParams({
    angleDeg: Number.NaN,
    massKg: Number.POSITIVE_INFINITY,
    surfaceId: 'custom',
    muStatic: -0.5,
    muKinetic: Number.NaN,
    initialPositionM: 99,
    gravityMs2: Number.NaN,
  });
  assert.ok(Number.isFinite(sanitized.angleDeg));
  assert.ok(Number.isFinite(sanitized.massKg));
  assert.ok(Number.isFinite(sanitized.muStatic));
  assert.ok(Number.isFinite(sanitized.muKinetic));
  assert.ok(sanitized.muKinetic <= sanitized.muStatic);
  assert.ok(Number.isFinite(sanitized.gravityMs2));

  // Verify all presets satisfy muKinetic <= muStatic
  for (const preset of SURFACE_MATERIAL_PRESETS) {
    assert.ok(preset.muKinetic <= preset.muStatic);
  }

  // Discoverer challenge completion at bottom must report actual sliding acceleration (not 0.00 m/s²)
  const discParams: ForceRampParams = {
    angleDeg: 28,
    massKg: 8.0,
    surfaceId: 'dry-wood',
    muStatic: 0.45,
    muKinetic: 0.35,
    initialPositionM: 0.5,
    gravityMs2: 9.81,
  };
  let m = createInitialMotionState(0.5);
  for (let i = 0; i < 500 && !m.reachedBottom; i++) {
    m = stepForceRampMotion(discParams, m, 0.02);
  }
  const sEnd = computeForceRampSnapshot(discParams, m);
  const discResult = FORCE_RAMP_TIER_GUIDES.discoverer.challenge.checkCompleted(
    discParams,
    sEnd,
    m
  );
  assert.equal(discResult.completed, true);
  assert.ok(!discResult.progressMessage.includes('0.00 m/s²'));

  // Innovator challenge completion at bottom must also report lunar sliding acceleration (not 0.00 m/s²)
  const innParams: ForceRampParams = {
    angleDeg: 30,
    massKg: 5.0,
    surfaceId: 'custom',
    muStatic: 0.5,
    muKinetic: 0.35,
    initialPositionM: 0.0,
    gravityMs2: 1.62,
  };
  let mMoon = createInitialMotionState(0.0);
  for (let i = 0; i < 1000 && !mMoon.reachedBottom; i++) {
    mMoon = stepForceRampMotion(innParams, mMoon, 0.05);
  }
  const sMoonEnd = computeForceRampSnapshot(innParams, mMoon);
  const innResult = FORCE_RAMP_TIER_GUIDES.innovator.challenge.checkCompleted(
    innParams,
    sMoonEnd,
    mMoon
  );
  assert.equal(innResult.completed, true);
  assert.ok(!innResult.progressMessage.includes('0.00 m/s²'));
});
