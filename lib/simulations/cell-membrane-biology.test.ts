import assert from 'node:assert/strict';
import test from 'node:test';
import {
  INITIAL_CELL_VOLUME,
  MAX_CELL_VOLUME,
  MEMBRANE_PERMEABILITY_PRESETS,
  MIN_CELL_VOLUME,
  TOTAL_SYSTEM_VOLUME,
  computeCellMembraneSnapshot,
  createInitialCellMembraneState,
  sanitizeCellMembraneParams,
  stepCellMembraneState,
  type CellMembraneParams,
} from './cell-membrane-biology';
import {
  CELL_MEMBRANE_TIER_GUIDES,
  generateCellMembraneExplanation,
} from './cell-membrane-content';

const WATER_ONLY_BASE: CellMembraneParams = {
  initialInsideSolutePct: 3.0,
  initialOutsideSolutePct: 3.0,
  waterEnvironmentId: 'balanced-saline',
  permeabilityId: 'water-only',
  waterPermeability: 1.0,
  smallSolutePermeability: 0.0,
  largeSolutePermeability: 0.0,
  simulationSpeed: 1.0,
};

test('1. Hypotonic exterior (C_out < C_in): water enters by osmosis, cell swells, solute stays blocked', () => {
  const params: CellMembraneParams = {
    ...WATER_ONLY_BASE,
    initialInsideSolutePct: 4.0,
    initialOutsideSolutePct: 0.5,
  };
  let state = createInitialCellMembraneState(params);
  const initialInsideSoluteAmount = state.insideSoluteAmount;
  const s0 = computeCellMembraneSnapshot(params, state);

  assert.equal(s0.tonicity, 'hypotonic');
  assert.ok(s0.netWaterFluxPerSec > 0, 'Expected net water influx in hypotonic solution');
  assert.equal(s0.netLargeSoluteFluxPerSec, 0, 'Blocked large solutes must have zero flux');

  for (let i = 0; i < 15; i++) {
    state = stepCellMembraneState(params, state, 1.0);
  }
  const sEnd = computeCellMembraneSnapshot(params, state);

  assert.ok(state.cellVolumeRatio > INITIAL_CELL_VOLUME + 0.15, 'Cell should swell in hypotonic bath');
  assert.ok(state.cellVolumeRatio <= MAX_CELL_VOLUME);
  assert.ok(sEnd.insideSolutePct < 4.0, 'Intracellular solute concentration should dilute as water enters');
  assert.ok(
    Math.abs(state.insideSoluteAmount - initialInsideSoluteAmount) < 1e-9,
    'Impermeable solute amount inside cell must stay strictly conserved'
  );
});

test('2. Hypertonic exterior (C_out > C_in): water leaves by osmosis, cell shrinks, inside concentrates', () => {
  const params: CellMembraneParams = {
    ...WATER_ONLY_BASE,
    initialInsideSolutePct: 3.0,
    initialOutsideSolutePct: 8.5,
  };
  let state = createInitialCellMembraneState(params);
  const s0 = computeCellMembraneSnapshot(params, state);

  assert.equal(s0.tonicity, 'hypertonic');
  assert.ok(s0.netWaterFluxPerSec < 0, 'Expected net water efflux in hypertonic solution');

  for (let i = 0; i < 15; i++) {
    state = stepCellMembraneState(params, state, 1.0);
  }
  const sEnd = computeCellMembraneSnapshot(params, state);

  assert.ok(state.cellVolumeRatio < INITIAL_CELL_VOLUME - 0.15, 'Cell should shrink in hypertonic bath');
  assert.ok(state.cellVolumeRatio >= MIN_CELL_VOLUME);
  assert.ok(sEnd.insideSolutePct > 3.0, 'Intracellular solute concentration should rise as water leaves');
  assert.equal(sEnd.cellStructuralState, 'shrunken');
});

test('3. Isotonic dynamic equilibrium: zero net water movement, yet random thermal motion continues', () => {
  const params: CellMembraneParams = {
    ...WATER_ONLY_BASE,
    initialInsideSolutePct: 3.0,
    initialOutsideSolutePct: 3.0,
  };
  const sInitial = createInitialCellMembraneState(params);
  const snap0 = computeCellMembraneSnapshot(params, sInitial);

  assert.equal(snap0.tonicity, 'isotonic');
  assert.equal(snap0.isAtDynamicEquilibrium, true);
  assert.ok(Math.abs(snap0.netWaterFluxPerSec) < 1e-9);
  assert.ok(snap0.waterInwardThermalRate > 0 && snap0.waterOutwardThermalRate > 0);
  assert.ok(
    Math.abs(snap0.waterInwardThermalRate - snap0.waterOutwardThermalRate) < 1e-9,
    'Inward and outward thermal water crossing rates must match at isotonic equilibrium'
  );

  // Step forward: volume remains 1.00, while particles visibly continue moving!
  const sNext = stepCellMembraneState(params, sInitial, 1.0);
  assert.ok(Math.abs(sNext.cellVolumeRatio - INITIAL_CELL_VOLUME) < 1e-9);
  const movedParticles = sNext.particles.filter(
    (p, idx) =>
      Math.hypot(p.x - sInitial.particles[idx].x, p.y - sInitial.particles[idx].y) > 0.5
  );
  assert.ok(
    movedParticles.length > sInitial.particles.length * 0.8,
    'Particles must continue random thermal movement even at dynamic equilibrium'
  );
});

test('4. Selective permeability distinguishes small diffusing molecules from blocked large solutes', () => {
  const params: CellMembraneParams = {
    ...WATER_ONLY_BASE,
    initialInsideSolutePct: 3.0,
    initialOutsideSolutePct: 3.0,
    permeabilityId: 'selective-small',
    waterPermeability: 1.0,
    smallSolutePermeability: 0.65,
    largeSolutePermeability: 0.0,
  };
  let state = createInitialCellMembraneState(params);
  const initTotalSmall =
    state.insideSmallDiffusingAmount + state.outsideSmallDiffusingAmount;
  const initInsideLarge = state.insideSoluteAmount;

  const s0 = computeCellMembraneSnapshot(params, state);
  assert.ok(s0.netSmallDiffusingFluxPerSec > 0, 'Small O2 molecules must diffuse inward down gradient');
  assert.equal(s0.netLargeSoluteFluxPerSec, 0, 'Large solutes must remain blocked');

  for (let i = 0; i < 40; i++) {
    state = stepCellMembraneState(params, state, 1.0);
  }
  const sEnd = computeCellMembraneSnapshot(params, state);

  assert.ok(
    Math.abs(sEnd.insideSmallDiffusingPct - sEnd.outsideSmallDiffusingPct) < 0.15,
    'Small diffusing molecules should approach diffusion equilibrium'
  );
  assert.ok(
    Math.abs(
      state.insideSmallDiffusingAmount + state.outsideSmallDiffusingAmount - initTotalSmall
    ) < 1e-9,
    'Total small diffusing molecule mass must be conserved'
  );
  assert.ok(
    Math.abs(state.insideSoluteAmount - initInsideLarge) < 1e-9,
    'Large solute must remain blocked inside'
  );
});

test('5. Porous membrane (P_s > 0) allows passive solute diffusion down gradient & reduces osmotic shrinkage', () => {
  const selectiveParams: CellMembraneParams = {
    ...WATER_ONLY_BASE,
    initialInsideSolutePct: 2.0,
    initialOutsideSolutePct: 8.0,
    largeSolutePermeability: 0.0,
  };
  const porousParams: CellMembraneParams = {
    ...selectiveParams,
    permeabilityId: 'freely-permeable',
    largeSolutePermeability: 0.7,
  };

  let sSel = createInitialCellMembraneState(selectiveParams);
  let sPor = createInitialCellMembraneState(porousParams);
  const initTotalSolute = sPor.insideSoluteAmount + sPor.outsideSoluteAmount;

  for (let i = 0; i < 40; i++) {
    sSel = stepCellMembraneState(selectiveParams, sSel, 1.0);
    sPor = stepCellMembraneState(porousParams, sPor, 1.0);
  }
  const snapPor = computeCellMembraneSnapshot(porousParams, sPor);

  // Total solute conserved
  assert.ok(
    Math.abs(sPor.insideSoluteAmount + sPor.outsideSoluteAmount - initTotalSolute) < 1e-9
  );
  // Solute diffused inward so concentrations equalized
  assert.ok(Math.abs(snapPor.insideSolutePct - snapPor.outsideSolutePct) < 0.25);
  // Porous membrane causes less sustained osmotic volume shrinkage than selectively impermeable membrane
  assert.ok(
    sPor.cellVolumeRatio > sSel.cellVolumeRatio,
    `Expected porous volume (${sPor.cellVolumeRatio}) > selective volume (${sSel.cellVolumeRatio})`
  );
});

test('6. Low water permeability slows osmosis kinetics without reversing direction', () => {
  const fastParams: CellMembraneParams = {
    ...WATER_ONLY_BASE,
    initialInsideSolutePct: 5.0,
    initialOutsideSolutePct: 1.0,
    waterPermeability: 1.0,
  };
  const slowParams: CellMembraneParams = {
    ...fastParams,
    permeabilityId: 'low-permeability',
    waterPermeability: 0.25,
  };

  const sFast = stepCellMembraneState(fastParams, createInitialCellMembraneState(fastParams), 2.0);
  const sSlow = stepCellMembraneState(slowParams, createInitialCellMembraneState(slowParams), 2.0);

  assert.ok(sFast.cellVolumeRatio > INITIAL_CELL_VOLUME);
  assert.ok(sSlow.cellVolumeRatio > INITIAL_CELL_VOLUME);
  assert.ok(
    sFast.cellVolumeRatio > sSlow.cellVolumeRatio,
    'Higher water permeability must swell faster over the same time window'
  );
});

test('7. Mid-simulation parameter change reverses osmotic flow cleanly & conserves total water volume', () => {
  const hypo: CellMembraneParams = {
    ...WATER_ONLY_BASE,
    initialInsideSolutePct: 5.0,
    initialOutsideSolutePct: 0.5,
  };
  let state = createInitialCellMembraneState(hypo);
  for (let i = 0; i < 6; i++) state = stepCellMembraneState(hypo, state, 1.0);
  assert.ok(state.cellVolumeRatio > 1.15);

  // Mid-run switch: suddenly add concentrated external solute (hypertonic shock)
  const outsideVol = TOTAL_SYSTEM_VOLUME - state.cellVolumeRatio;
  state = {
    ...state,
    outsideSoluteAmount: 9.0 * outsideVol,
  };
  const hyperSnap = computeCellMembraneSnapshot(
    {...hypo, initialOutsideSolutePct: 9.0},
    state
  );
  assert.equal(hyperSnap.tonicity, 'hypertonic');
  assert.ok(hyperSnap.netWaterFluxPerSec < 0);

  const volBefore = state.cellVolumeRatio;
  state = stepCellMembraneState({...hypo, initialOutsideSolutePct: 9.0}, state, 2.0);
  assert.ok(state.cellVolumeRatio < volBefore, 'Cell volume must reverse and decrease after hypertonic shift');
  const finalSnap = computeCellMembraneSnapshot(hypo, state);
  assert.ok(Math.abs(state.cellVolumeRatio + finalSnap.outsideVolumeRatio - TOTAL_SYSTEM_VOLUME) < 1e-9);
});

test('8. Deterministic initial render, NaN sanitization, presets, and 3 age-tier guides', () => {
  // Determinism check (SSR vs Client identical initial particles)
  const a = createInitialCellMembraneState(WATER_ONLY_BASE);
  const b = createInitialCellMembraneState(WATER_ONLY_BASE);
  assert.deepEqual(a, b);

  // NaN / Infinity safety
  const bad = sanitizeCellMembraneParams({
    initialInsideSolutePct: Number.NaN,
    initialOutsideSolutePct: Number.POSITIVE_INFINITY,
    waterEnvironmentId: 'custom',
    permeabilityId: 'custom',
    waterPermeability: Number.NaN,
    smallSolutePermeability: -5,
    largeSolutePermeability: 99,
    simulationSpeed: Number.NaN,
  });
  assert.ok(Number.isFinite(bad.initialInsideSolutePct));
  assert.ok(Number.isFinite(bad.initialOutsideSolutePct));
  assert.ok(Number.isFinite(bad.waterPermeability));
  assert.ok(bad.smallSolutePermeability >= 0 && bad.smallSolutePermeability <= 1);
  assert.ok(bad.largeSolutePermeability >= 0 && bad.largeSolutePermeability <= 1);
  assert.ok(Number.isFinite(bad.simulationSpeed));

  for (const preset of MEMBRANE_PERMEABILITY_PRESETS) {
    assert.ok(preset.waterPermeability > 0 && preset.waterPermeability <= 1);
  }

  for (const tier of ['explorer', 'discoverer', 'innovator'] as const) {
    const guide = CELL_MEMBRANE_TIER_GUIDES[tier];
    assert.ok(guide.learningObjectives.length >= 3);
    assert.ok(guide.prediction.options.length === 3);
    assert.ok(guide.knowledgeChecks.length >= 2);
    const st = createInitialCellMembraneState(guide.defaultParams);
    const sn = computeCellMembraneSnapshot(guide.defaultParams, st);
    const expl = generateCellMembraneExplanation(tier, guide.defaultParams, sn, st);
    assert.ok(expl.headline.length > 5 && expl.body.length > 20);
  }
});
