import assert from 'node:assert/strict';
import test from 'node:test';
import {
  INITIAL_CELL_VOLUME,
  MAX_CELL_VOLUME,
  MEMBRANE_PERMEABILITY_PRESETS,
  MIN_CELL_VOLUME,
  MOSM_PER_PCT,
  TOTAL_SYSTEM_VOLUME,
  computeCellMembraneSnapshot,
  createInitialCellMembraneState,
  sanitizeCellMembraneParams,
  stepCellMembraneState,
  syncParticlesToCompartmentState,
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

test('9. Concentration, free-water %, osmolarity scale & volume-recalculated C = n / V consistency', () => {
  const params: CellMembraneParams = {
    ...WATER_ONLY_BASE,
    initialInsideSolutePct: 3.0,
    initialOutsideSolutePct: 8.0,
  };
  let state = createInitialCellMembraneState(params);
  const initialInsideMass = state.insideSoluteAmount;
  const initialOutsideMass = state.outsideSoluteAmount;

  for (let i = 0; i < 12; i++) {
    const snap = computeCellMembraneSnapshot(params, state);
    // Exact aqueous solution conservation: solute% + freeWater% === 100%
    assert.ok(Math.abs(snap.insideSolutePct + snap.insideFreeWaterPct - 100) < 1e-9);
    assert.ok(Math.abs(snap.outsideSolutePct + snap.outsideFreeWaterPct - 100) < 1e-9);
    // Exact osmolarity conversion consistency (1% = MOSM_PER_PCT mOsm/L)
    assert.ok(Math.abs(snap.insideOsmolarityMOsm - snap.insideSolutePct * MOSM_PER_PCT) < 1e-9);
    assert.ok(Math.abs(snap.outsideOsmolarityMOsm - snap.outsideSolutePct * MOSM_PER_PCT) < 1e-9);
    // Exact compartment volume conservation & concentration recalculation C = n / V
    assert.ok(Math.abs(state.cellVolumeRatio + snap.outsideVolumeRatio - TOTAL_SYSTEM_VOLUME) < 1e-9);
    assert.ok(Math.abs(snap.insideSolutePct - state.insideSoluteAmount / state.cellVolumeRatio) < 1e-9);
    assert.ok(Math.abs(snap.outsideSolutePct - state.outsideSoluteAmount / snap.outsideVolumeRatio) < 1e-9);
    // Strict conservation of impermeable solute amounts as volume shrinks
    assert.ok(Math.abs(state.insideSoluteAmount - initialInsideMass) < 1e-9);
    assert.ok(Math.abs(state.outsideSoluteAmount - initialOutsideMass) < 1e-9);

    state = stepCellMembraneState(params, state, 1.0);
  }
});

test('10. Reflection coefficient sigma = 1 - P_s monotonically reduces effective osmotic pull to zero at P_s = 1', () => {
  const base: CellMembraneParams = {
    ...WATER_ONLY_BASE,
    initialInsideSolutePct: 2.0,
    initialOutsideSolutePct: 8.0,
  };
  const s0 = computeCellMembraneSnapshot(
    {...base, largeSolutePermeability: 0.0},
    createInitialCellMembraneState({...base, largeSolutePermeability: 0.0})
  );
  const sMid = computeCellMembraneSnapshot(
    {...base, largeSolutePermeability: 0.5},
    createInitialCellMembraneState({...base, largeSolutePermeability: 0.5})
  );
  const sFull = computeCellMembraneSnapshot(
    {...base, largeSolutePermeability: 1.0},
    createInitialCellMembraneState({...base, largeSolutePermeability: 1.0})
  );

  assert.equal(s0.reflectionSigma, 1.0);
  assert.equal(sMid.reflectionSigma, 0.5);
  assert.equal(sFull.reflectionSigma, 0.0);

  assert.ok(Math.abs(s0.effectiveOsmoticGradientPct) > Math.abs(sMid.effectiveOsmoticGradientPct));
  assert.equal(sFull.effectiveOsmoticGradientPct, 0);
  assert.equal(sFull.netWaterFluxPerSec, 0, 'At sigma = 0, effective osmotic water flux must be 0');
  assert.ok(
    sFull.netLargeSoluteFluxPerSec > 0,
    'Water and solute transport remain independent: solutes still diffuse inward down gradient at P_s = 1'
  );
});

test('11. Educational volume bounds (58% / 142%) never falsely claim isotonic or dynamic equilibrium', () => {
  // Extreme hypotonic -> hits MAX_CELL_VOLUME while still hypotonic
  const hypoParams: CellMembraneParams = {
    ...WATER_ONLY_BASE,
    initialInsideSolutePct: 6.0,
    initialOutsideSolutePct: 0.5,
  };
  let hypoState = createInitialCellMembraneState(hypoParams);
  for (let i = 0; i < 20; i++) hypoState = stepCellMembraneState(hypoParams, hypoState, 1.0);
  const hypoSnap = computeCellMembraneSnapshot(hypoParams, hypoState);

  assert.equal(hypoState.cellVolumeRatio, MAX_CELL_VOLUME);
  assert.equal(hypoSnap.volumeLimitReached, 'max');
  assert.equal(hypoSnap.tonicity, 'hypotonic');
  assert.equal(hypoSnap.isAtOsmoticEquilibrium, false);
  assert.equal(hypoSnap.isAtDynamicEquilibrium, false);
  for (const tier of ['explorer', 'discoverer', 'innovator'] as const) {
    const expl = generateCellMembraneExplanation(tier, hypoParams, hypoSnap, hypoState);
    assert.ok(expl.headline.includes('142%'), `Expected 142% model limit headline for ${tier}`);
  }

  // Extreme hypertonic -> hits MIN_CELL_VOLUME while still hypertonic
  const hyperParams: CellMembraneParams = {
    ...WATER_ONLY_BASE,
    initialInsideSolutePct: 2.0,
    initialOutsideSolutePct: 9.0,
  };
  let hyperState = createInitialCellMembraneState(hyperParams);
  for (let i = 0; i < 20; i++) hyperState = stepCellMembraneState(hyperParams, hyperState, 1.0);
  const hyperSnap = computeCellMembraneSnapshot(hyperParams, hyperState);

  assert.equal(hyperState.cellVolumeRatio, MIN_CELL_VOLUME);
  assert.equal(hyperSnap.volumeLimitReached, 'min');
  assert.equal(hyperSnap.tonicity, 'hypertonic');
  assert.equal(hyperSnap.isAtOsmoticEquilibrium, false);
  assert.equal(hyperSnap.isAtDynamicEquilibrium, false);
  for (const tier of ['explorer', 'discoverer', 'innovator'] as const) {
    const expl = generateCellMembraneExplanation(tier, hyperParams, hyperSnap, hyperState);
    assert.ok(expl.headline.includes('58%'), `Expected 58% model limit headline for ${tier}`);
  }
});

test('12. Particle visualization fidelity: selective barrier, equilibrium stability, osmotic drift & mid-run sync', () => {
  // A. Impermeable large solutes NEVER cross the membrane over 30s
  const selectiveParams: CellMembraneParams = {
    ...WATER_ONLY_BASE,
    initialInsideSolutePct: 4.0,
    initialOutsideSolutePct: 0.5,
  };
  let selState = createInitialCellMembraneState(selectiveParams);
  const initLargeSides = new Map(
    selState.particles
      .filter((p) => p.kind === 'large-solute')
      .map((p) => [p.id, p.side])
  );
  const initWaterInHypo = selState.particles.filter(
    (p) => p.kind === 'water' && p.side === 'inside'
  ).length;

  for (let i = 0; i < 30; i++) {
    selState = stepCellMembraneState(selectiveParams, selState, 1.0);
  }
  for (const p of selState.particles.filter((x) => x.kind === 'large-solute')) {
    assert.equal(
      p.side,
      initLargeSides.get(p.id),
      'Impermeable large solute particle must never cross membrane'
    );
  }
  const endWaterInHypo = selState.particles.filter(
    (p) => p.kind === 'water' && p.side === 'inside'
  ).length;
  assert.ok(
    endWaterInHypo >= initWaterInHypo + 2,
    `Hypotonic swelling should visibly draw water particles inside (started ${initWaterInHypo}, ended ${endWaterInHypo})`
  );

  // B. Isotonic equilibrium holds steady inside water population while particles cross in BOTH directions
  const isoParams: CellMembraneParams = {
    ...WATER_ONLY_BASE,
    initialInsideSolutePct: 3.0,
    initialOutsideSolutePct: 3.0,
  };
  let isoState = createInitialCellMembraneState(isoParams);
  const initIsoWaterIn = isoState.particles.filter(
    (p) => p.kind === 'water' && p.side === 'inside'
  ).length;
  let crossingsIn = 0;
  let crossingsOut = 0;
  for (let i = 0; i < 25; i++) {
    const prevSides = new Map(
      isoState.particles.filter((p) => p.kind === 'water').map((p) => [p.id, p.side])
    );
    isoState = stepCellMembraneState(isoParams, isoState, 1.0);
    for (const p of isoState.particles.filter((x) => x.kind === 'water')) {
      const prev = prevSides.get(p.id);
      if (prev === 'outside' && p.side === 'inside') crossingsIn += 1;
      if (prev === 'inside' && p.side === 'outside') crossingsOut += 1;
    }
  }
  const endIsoWaterIn = isoState.particles.filter(
    (p) => p.kind === 'water' && p.side === 'inside'
  ).length;
  assert.ok(crossingsIn > 0 && crossingsOut > 0, 'Water molecules must actively cross in BOTH directions at isotonic equilibrium');
  assert.ok(
    Math.abs(endIsoWaterIn - initIsoWaterIn) <= 4,
    `Isotonic cell must not visually drain out water particles (started ${initIsoWaterIn}, ended ${endIsoWaterIn})`
  );

  // C. Porous membrane allows permeable large solutes and small O2 to visibly cross inward down their gradients
  const porousParams: CellMembraneParams = {
    ...WATER_ONLY_BASE,
    initialInsideSolutePct: 2.0,
    initialOutsideSolutePct: 8.0,
    permeabilityId: 'freely-permeable',
    smallSolutePermeability: 0.85,
    largeSolutePermeability: 0.7,
  };
  let porState = createInitialCellMembraneState(porousParams);
  const initPorLargeIn = porState.particles.filter(
    (p) => p.kind === 'large-solute' && p.side === 'inside'
  ).length;
  const initPorSmallIn = porState.particles.filter(
    (p) => p.kind === 'small-diffusing' && p.side === 'inside'
  ).length;
  for (let i = 0; i < 30; i++) {
    porState = stepCellMembraneState(porousParams, porState, 1.0);
  }
  const endPorLargeIn = porState.particles.filter(
    (p) => p.kind === 'large-solute' && p.side === 'inside'
  ).length;
  const endPorSmallIn = porState.particles.filter(
    (p) => p.kind === 'small-diffusing' && p.side === 'inside'
  ).length;
  assert.ok(
    endPorLargeIn > initPorLargeIn,
    `Permeable large solutes should visibly enter cell down gradient (started ${initPorLargeIn}, ended ${endPorLargeIn})`
  );
  assert.ok(
    endPorSmallIn > initPorSmallIn,
    `Small diffusing O2 particles should visibly enter cell down gradient (started ${initPorSmallIn}, ended ${endPorSmallIn})`
  );

  // D. Mid-simulation solute update syncs visual large-solute particles immediately
  const outsideVol = TOTAL_SYSTEM_VOLUME - selState.cellVolumeRatio;
  const shocked = syncParticlesToCompartmentState(
    {...selectiveParams, initialOutsideSolutePct: 8.5},
    {...selState, outsideSoluteAmount: 8.5 * outsideVol}
  );
  const shockedOutLarge = shocked.particles.filter(
    (p) => p.kind === 'large-solute' && p.side === 'outside'
  ).length;
  assert.ok(
    shockedOutLarge >= 20,
    `Mid-run hypertonic slider update must immediately populate outside solute particles (got ${shockedOutLarge})`
  );
});
