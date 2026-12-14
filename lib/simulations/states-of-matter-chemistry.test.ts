import assert from 'node:assert/strict';
import test from 'node:test';
import {
  LIQUID_SURFACE_Y,
  LOW_PRESSURE_CURVE_SPEC,
  MOLECULE_COUNT,
  MOLECULE_RADIUS_PX,
  STANDARD_CURVE_SPEC,
  computeStatesOfMatterSnapshot,
  computeVaporPressureAtm,
  createInitialStatesOfMatterState,
  getReferenceHeatingCurve,
  sanitizeStatesOfMatterParams,
  setStatesOfMatterTemperature,
  stepStatesOfMatterState,
  temperatureToThermalEnergyKJ,
  type StatesOfMatterParams,
} from './states-of-matter-chemistry';
import {
  STATES_OF_MATTER_TIER_GUIDES,
  generateStatesOfMatterExplanation,
} from './states-of-matter-content';

const BASE_SOLID: StatesOfMatterParams = {
  initialState: 'solid',
  pressureRegime: 'standard',
  thermalMode: 'hold',
  heatRateKJPerSec: 2.5,
  simulationSpeed: 1.0,
};

test('1. Solid state: molecules stay close to lattice anchors and continuously vibrate (non-zero E_k)', () => {
  const s0 = createInitialStatesOfMatterState(BASE_SOLID);
  const snap0 = computeStatesOfMatterSnapshot(BASE_SOLID, s0);

  assert.equal(snap0.dominantPhase, 'solid');
  assert.equal(snap0.solidFraction, 1);
  assert.ok(snap0.temperatureC < 0, 'Initial solid should start below 0 °C');
  assert.ok(snap0.avgKineticEnergyKJPerMol > 2.5, 'Solid kinetic energy must be strictly > 0');
  assert.ok(snap0.intermolecularAttractionIndex > 0.9);
  assert.equal(s0.molecules.length, MOLECULE_COUNT);

  const s1 = stepStatesOfMatterState(BASE_SOLID, s0, 1.0);
  const vibratedCount = s1.molecules.filter(
    (m, i) => Math.hypot(m.x - s0.molecules[i].x, m.y - s0.molecules[i].y) > 0.1
  ).length;
  assert.ok(
    vibratedCount > MOLECULE_COUNT * 0.85,
    'Solid molecules must vibrate continuously rather than freezing motionless'
  );
  // Every solid molecule stays closely bound near its lattice anchor
  for (const m of s1.molecules) {
    assert.ok(
      Math.hypot(m.x - m.anchorX, m.y - m.anchorY) < 12,
      'Solid molecule drifted too far from crystalline anchor'
    );
  }
});

test('2. Liquid state: close sliding arrangement, evaporation below 100 °C vs. boiling at 100 °C', () => {
  const liquidParams: StatesOfMatterParams = {
    ...BASE_SOLID,
    initialState: 'liquid',
  };
  const s0 = createInitialStatesOfMatterState(liquidParams);
  const snap0 = computeStatesOfMatterSnapshot(liquidParams, s0);

  assert.equal(snap0.dominantPhase, 'liquid');
  assert.equal(snap0.liquidFraction, 1);
  assert.ok(
    Math.abs(snap0.temperatureC - 25) < 1e-9,
    `Expected initial liquid temperature ≈ 25 °C, got ${snap0.temperatureC}`
  );
  assert.ok(snap0.vaporPressureAtm < 0.1, 'At 25 °C vapor pressure is well below 1.0 atm');
  assert.ok(
    snap0.evaporatingMoleculeCount >= 1,
    'Surface evaporation must occur below boiling point'
  );
  assert.equal(snap0.transitionProcess, 'evaporating');

  // At 80 °C (still below 100 °C), more surface evaporation occurs, yet vapor pressure < 1 atm (not bulk boiling)
  const sWarm = setStatesOfMatterTemperature(liquidParams, s0, 80);
  const snapWarm = computeStatesOfMatterSnapshot(liquidParams, sWarm);
  assert.equal(snapWarm.dominantPhase, 'liquid');
  assert.ok(snapWarm.evaporatingMoleculeCount > snap0.evaporatingMoleculeCount);
  assert.ok(snapWarm.vaporPressureAtm < 1.0);
  assert.equal(snapWarm.transitionProcess, 'evaporating');

  // Exactly at 100 °C vapor pressure equals external pressure (1.00 atm)
  assert.ok(Math.abs(computeVaporPressureAtm(100) - 1.0) < 1e-6);
});

test('3. Gas state: widely dispersed molecules fill full chamber, speed scales with temperature, constant size', () => {
  const gasParams: StatesOfMatterParams = {
    ...BASE_SOLID,
    initialState: 'gas',
  };
  const sCoolGas = createInitialStatesOfMatterState(gasParams, 105);
  const sHotGas = createInitialStatesOfMatterState(gasParams, 138);
  const snapCool = computeStatesOfMatterSnapshot(gasParams, sCoolGas);
  const snapHot = computeStatesOfMatterSnapshot(gasParams, sHotGas);

  assert.equal(snapCool.dominantPhase, 'gas');
  assert.equal(snapHot.dominantPhase, 'gas');
  assert.ok(snapHot.avgKineticEnergyKJPerMol > snapCool.avgKineticEnergyKJPerMol);
  assert.ok(snapHot.relativeRmsSpeed > snapCool.relativeRmsSpeed);
  assert.ok(snapHot.averageSpacingNm > 2.5, 'Gas spacing must be much larger than solid/liquid');
  assert.ok(snapHot.intermolecularAttractionIndex < 0.15);
  assert.equal(MOLECULE_RADIUS_PX, 8.5, 'Individual molecule diameter stays constant regardless of heating');

  // After stepping, gas particles spread widely across vertical height of chamber
  let st = sHotGas;
  for (let i = 0; i < 6; i++) st = stepStatesOfMatterState(gasParams, st, 0.5);
  const ys = st.molecules.map((m) => m.y);
  const verticalSpan = Math.max(...ys) - Math.min(...ys);
  assert.ok(verticalSpan > 150, `Gas should fill chamber volume (vertical span ${verticalSpan.toFixed(1)} px)`);
});

test('4. Heating through melting & boiling plateaus: constant T & E_k while latent potential rises', () => {
  const heatParams: StatesOfMatterParams = {
    ...BASE_SOLID,
    initialState: 'solid',
    thermalMode: 'heat',
    heatRateKJPerSec: 3.0,
  };
  let st = createInitialStatesOfMatterState(heatParams);
  let sawMeltingPlateau = false;
  let sawBoilingPlateau = false;
  let meltingSamples: {energy: number; temp: number; latent: number; ek: number}[] = [];
  let boilingSamples: {energy: number; temp: number; latent: number; ek: number}[] = [];

  for (let i = 0; i < 32; i++) {
    st = stepStatesOfMatterState(heatParams, st, 0.5);
    const snap = computeStatesOfMatterSnapshot(heatParams, st);
    // Strict energy conservation partition: E_sensible + E_latent === E_total
    assert.ok(
      Math.abs(snap.sensibleEnergyKJ + snap.latentPotentialKJ - snap.thermalEnergyKJ) < 1e-9,
      'Sensible + latent potential energy must equal total thermal energy'
    );
    if (snap.transitionProcess === 'melting') {
      sawMeltingPlateau = true;
      meltingSamples.push({
        energy: snap.thermalEnergyKJ,
        temp: snap.temperatureC,
        latent: snap.latentPotentialKJ,
        ek: snap.avgKineticEnergyKJPerMol,
      });
    }
    if (snap.transitionProcess === 'boiling') {
      sawBoilingPlateau = true;
      boilingSamples.push({
        energy: snap.thermalEnergyKJ,
        temp: snap.temperatureC,
        latent: snap.latentPotentialKJ,
        ek: snap.avgKineticEnergyKJPerMol,
      });
    }
  }

  assert.ok(sawMeltingPlateau && meltingSamples.length >= 2, 'Must traverse melting plateau at 0 °C');
  assert.ok(sawBoilingPlateau && boilingSamples.length >= 4, 'Must traverse boiling plateau at 100 °C');

  // Verify isothermal plateau: T and E_k stay constant while total & latent energy rise!
  assert.ok(Math.abs(meltingSamples[0].temp - 0) < 1e-9);
  assert.ok(Math.abs(meltingSamples[meltingSamples.length - 1].temp - 0) < 1e-9);
  assert.ok(Math.abs(meltingSamples[0].ek - meltingSamples[meltingSamples.length - 1].ek) < 1e-9);
  assert.ok(meltingSamples[meltingSamples.length - 1].latent > meltingSamples[0].latent);

  assert.ok(Math.abs(boilingSamples[0].temp - 100) < 1e-9);
  assert.ok(Math.abs(boilingSamples[boilingSamples.length - 1].temp - 100) < 1e-9);
  assert.ok(Math.abs(boilingSamples[0].ek - boilingSamples[boilingSamples.length - 1].ek) < 1e-9);
  assert.ok(boilingSamples[boilingSamples.length - 1].latent > boilingSamples[0].latent);

  const finalSnap = computeStatesOfMatterSnapshot(heatParams, st);
  assert.equal(finalSnap.dominantPhase, 'gas');
  assert.ok(finalSnap.temperatureC > 100);
});

test('5. Cooling from gas -> condensation -> liquid -> freezing -> solid', () => {
  const coolParams: StatesOfMatterParams = {
    ...BASE_SOLID,
    initialState: 'gas',
    thermalMode: 'cool',
    heatRateKJPerSec: 3.5,
  };
  let st = createInitialStatesOfMatterState(coolParams);
  let sawCondensing = false;
  let sawFreezing = false;

  for (let i = 0; i < 30; i++) {
    st = stepStatesOfMatterState(coolParams, st, 0.5);
    const snap = computeStatesOfMatterSnapshot(coolParams, st);
    if (snap.transitionProcess === 'condensing') sawCondensing = true;
    if (snap.transitionProcess === 'freezing') sawFreezing = true;
  }

  const finalSnap = computeStatesOfMatterSnapshot(coolParams, st);
  assert.ok(sawCondensing, 'Cooling gas must pass through condensation plateau');
  assert.ok(sawFreezing, 'Cooling liquid must pass through freezing plateau');
  assert.equal(finalSnap.dominantPhase, 'solid');
  assert.ok(finalSnap.temperatureC < 0);
});

test('6. Low-pressure regime: Kirchhoff enthalpy consistency, calibrated P_vap(-10 °C) = P_ext, sublimation & deposition', () => {
  // Kirchhoff's Law: L_sub(T_sub) = L_f(T_m) + L_v(T_b) + (T_m - T_sub)(C_s - C_g) + (T_b - T_m)(C_l - C_g)
  const expectedKirchhoffLsub =
    STANDARD_CURVE_SPEC.latentFusionKJ +
    STANDARD_CURVE_SPEC.latentVaporizationKJ +
    (STANDARD_CURVE_SPEC.meltTempC - LOW_PRESSURE_CURVE_SPEC.sublimationTempC) *
      (STANDARD_CURVE_SPEC.cSolid - STANDARD_CURVE_SPEC.cGas) +
    (STANDARD_CURVE_SPEC.boilTempC - STANDARD_CURVE_SPEC.meltTempC) *
      (STANDARD_CURVE_SPEC.cLiquid - STANDARD_CURVE_SPEC.cGas);

  assert.ok(
    Math.abs(LOW_PRESSURE_CURVE_SPEC.latentSublimationKJ - expectedKirchhoffLsub) < 1e-6,
    `Expected Kirchhoff-consistent L_sub=${expectedKirchhoffLsub}, got ${LOW_PRESSURE_CURVE_SPEC.latentSublimationKJ}`
  );
  // Path-independent total enthalpy from -40 °C solid to +140 °C gas across both regimes
  assert.ok(
    Math.abs(LOW_PRESSURE_CURVE_SPEC.eMax - STANDARD_CURVE_SPEC.eMax) < 1e-6,
    `Expected equal total enthalpy eMax across regimes (${STANDARD_CURVE_SPEC.eMax} vs ${LOW_PRESSURE_CURVE_SPEC.eMax})`
  );
  // Vapor-pressure consistency: modeled P_vap at -10 °C matches low-pressure P_ext (0.0026 atm < 0.0060 atm triple point)
  assert.ok(
    Math.abs(computeVaporPressureAtm(-10) - LOW_PRESSURE_CURVE_SPEC.externalPressureAtm) < 1e-6,
    'Modeled vapor pressure at -10 °C must match low-pressure external pressure'
  );
  assert.ok(
    Math.abs(computeVaporPressureAtm(0) - 0.006) < 1e-6,
    'Modeled triple-point vapor pressure at 0 °C must be 0.0060 atm'
  );

  const subParams: StatesOfMatterParams = {
    initialState: 'solid',
    pressureRegime: 'low-pressure',
    thermalMode: 'heat',
    heatRateKJPerSec: 3.5,
    simulationSpeed: 1.0,
  };
  let st = createInitialStatesOfMatterState(subParams);
  let sawSublimating = false;
  for (let i = 0; i < 24; i++) {
    st = stepStatesOfMatterState(subParams, st, 0.5);
    const snap = computeStatesOfMatterSnapshot(subParams, st);
    assert.equal(snap.liquidFraction, 0, 'Liquid phase must remain absent below triple-point pressure');
    assert.ok(
      Math.abs(snap.sensibleEnergyKJ + snap.latentPotentialKJ - snap.thermalEnergyKJ) < 1e-9
    );
    if (snap.transitionProcess === 'sublimating') {
      sawSublimating = true;
      assert.ok(Math.abs(snap.temperatureC - (-10)) < 1e-9);
    }
  }
  assert.ok(sawSublimating, 'Heating solid at low pressure must undergo sublimation');
  assert.equal(computeStatesOfMatterSnapshot(subParams, st).dominantPhase, 'gas');

  // Reverse via cooling -> deposition
  const depParams: StatesOfMatterParams = {...subParams, thermalMode: 'cool'};
  let sawDepositing = false;
  for (let i = 0; i < 28; i++) {
    st = stepStatesOfMatterState(depParams, st, 0.5);
    const snap = computeStatesOfMatterSnapshot(depParams, st);
    if (snap.transitionProcess === 'depositing') sawDepositing = true;
  }
  assert.ok(sawDepositing, 'Cooling gas at low pressure must undergo deposition');
  assert.equal(computeStatesOfMatterSnapshot(depParams, st).dominantPhase, 'solid');
});

test('7. Strict energy conservation: insulated hold preserves energy; heating/cooling integrates P * dt exactly', () => {
  // Insulated hold: energy does not drift
  const holdParams: StatesOfMatterParams = {...BASE_SOLID, initialState: 'liquid', thermalMode: 'hold'};
  const s0 = createInitialStatesOfMatterState(holdParams);
  let st = s0;
  for (let i = 0; i < 10; i++) st = stepStatesOfMatterState(holdParams, st, 0.5);
  assert.equal(st.thermalEnergyKJ, s0.thermalEnergyKJ);
  assert.equal(st.cumulativeEnergyAddedKJ, 0);

  // Constant heating rate inside bounds: deltaE === P * dt
  const heatParams: StatesOfMatterParams = {
    ...BASE_SOLID,
    initialState: 'liquid',
    thermalMode: 'heat',
    heatRateKJPerSec: 2.0,
    simulationSpeed: 1.0,
  };
  const h0 = createInitialStatesOfMatterState(heatParams);
  const h1 = stepStatesOfMatterState(heatParams, h0, 1.5);
  assert.ok(Math.abs(h1.thermalEnergyKJ - (h0.thermalEnergyKJ + 3.0)) < 1e-9);
  assert.ok(Math.abs(h1.cumulativeEnergyAddedKJ - 3.0) < 1e-9);
});

test('8. Deterministic initial conditions, NaN sanitization, step/reset reproducibility & 3 age-tier guides', () => {
  // Determinism for zero hydration mismatch
  const a = createInitialStatesOfMatterState(BASE_SOLID);
  const b = createInitialStatesOfMatterState(BASE_SOLID);
  assert.deepEqual(a, b);

  // Step reproducibility
  const aStep = stepStatesOfMatterState(BASE_SOLID, a, 0.5);
  const bStep = stepStatesOfMatterState(BASE_SOLID, b, 0.5);
  assert.deepEqual(aStep, bStep);

  // Sanitization of invalid / NaN / Infinity inputs
  const clean = sanitizeStatesOfMatterParams({
    initialState: 'plasma' as unknown as 'solid',
    pressureRegime: 'vacuum' as unknown as 'standard',
    thermalMode: 'explode' as unknown as 'hold',
    heatRateKJPerSec: Number.NaN,
    simulationSpeed: Number.POSITIVE_INFINITY,
  });
  assert.equal(clean.initialState, 'solid');
  assert.equal(clean.pressureRegime, 'standard');
  assert.equal(clean.thermalMode, 'hold');
  assert.ok(Number.isFinite(clean.heatRateKJPerSec) && clean.heatRateKJPerSec >= 0.5);
  assert.ok(Number.isFinite(clean.simulationSpeed) && clean.simulationSpeed <= 2.0);

  // Reference curves & temperatureToThermalEnergyKJ round-trip
  assert.equal(getReferenceHeatingCurve('standard').length, 6);
  assert.equal(getReferenceHeatingCurve('low-pressure').length, 4);
  const e50 = temperatureToThermalEnergyKJ(50, 'standard', 'liquid');
  const s50 = computeStatesOfMatterSnapshot(BASE_SOLID, {...a, thermalEnergyKJ: e50});
  assert.ok(Math.abs(s50.temperatureC - 50) < 1e-9);

  // All 3 age-tier guides validate cleanly
  for (const tier of ['explorer', 'discoverer', 'innovator'] as const) {
    const guide = STATES_OF_MATTER_TIER_GUIDES[tier];
    assert.ok(guide.learningObjectives.length >= 3);
    assert.ok(guide.prediction.options.length === 3);
    assert.ok(guide.knowledgeChecks.length >= 2);
    const st = createInitialStatesOfMatterState(guide.defaultParams);
    const sn = computeStatesOfMatterSnapshot(guide.defaultParams, st);
    const expl = generateStatesOfMatterExplanation(tier, guide.defaultParams, sn);
    assert.ok(expl.headline.length > 5 && expl.body.length > 20);
  }
});

test('9. Kinetic-molecular speed distribution: molecules retain varied speeds rather than collapsing to identical kinetic energy', () => {
  const gasParams: StatesOfMatterParams = {
    ...BASE_SOLID,
    initialState: 'gas',
    thermalMode: 'hold',
  };
  let gasState = createInitialStatesOfMatterState(gasParams, 120);
  for (let i = 0; i < 10; i++) {
    gasState = stepStatesOfMatterState(gasParams, gasState, 0.25);
  }
  const gasSpeeds = gasState.molecules.map((m) => Math.hypot(m.vx, m.vy));
  const gasMean = gasSpeeds.reduce((acc, s) => acc + s, 0) / gasSpeeds.length;
  const gasStd = Math.sqrt(
    gasSpeeds.reduce((acc, s) => acc + (s - gasMean) * (s - gasMean), 0) / gasSpeeds.length
  );
  const gasCV = gasStd / gasMean;
  assert.ok(
    gasCV >= 0.18,
    `Gas speeds should maintain realistic thermal spread (CV=${gasCV.toFixed(3)}, expected >= 0.18)`
  );

  // Higher temperature gas must have strictly higher ensemble RMS speed than cooler gas
  let coolGas = createInitialStatesOfMatterState(gasParams, 102);
  let hotGas = createInitialStatesOfMatterState(gasParams, 138);
  for (let i = 0; i < 8; i++) {
    coolGas = stepStatesOfMatterState(gasParams, coolGas, 0.25);
    hotGas = stepStatesOfMatterState(gasParams, hotGas, 0.25);
  }
  const rmsOf = (mols: typeof coolGas.molecules) =>
    Math.sqrt(mols.reduce((acc, m) => acc + m.vx * m.vx + m.vy * m.vy, 0) / mols.length);
  assert.ok(
    rmsOf(hotGas.molecules) > rmsOf(coolGas.molecules) * 1.03,
    'Hotter gas ensemble RMS speed must exceed cooler gas RMS speed'
  );

  // Liquid phase also retains varied speeds rather than identical kinetic energy
  const liqParams: StatesOfMatterParams = {
    ...BASE_SOLID,
    initialState: 'liquid',
    thermalMode: 'hold',
  };
  let liqState = createInitialStatesOfMatterState(liqParams, 40);
  for (let i = 0; i < 10; i++) {
    liqState = stepStatesOfMatterState(liqParams, liqState, 0.25);
  }
  const liqSpeeds = liqState.molecules
    .filter((m) => m.phaseRole === 'liquid')
    .map((m) => Math.hypot(m.vx, m.vy));
  const liqMean = liqSpeeds.reduce((acc, s) => acc + s, 0) / liqSpeeds.length;
  const liqStd = Math.sqrt(
    liqSpeeds.reduce((acc, s) => acc + (s - liqMean) * (s - liqMean), 0) / liqSpeeds.length
  );
  assert.ok(
    liqStd / liqMean >= 0.18,
    `Liquid speeds should maintain varied kinetic energy (CV=${(liqStd / liqMean).toFixed(3)})`
  );
});

test('10. Interaction & state-transition QA: mid-run temp jumps, rate changes, curve corner continuity, and post-transition reset', () => {
  // A. Liquid -> gas via heating & gas -> liquid via cooling
  const heatLiq: StatesOfMatterParams = {
    ...BASE_SOLID,
    initialState: 'liquid',
    thermalMode: 'heat',
    heatRateKJPerSec: 4.0,
    simulationSpeed: 2.0,
  };
  let st = createInitialStatesOfMatterState(heatLiq);
  for (let i = 0; i < 8; i++) st = stepStatesOfMatterState(heatLiq, st, 0.5);
  assert.equal(computeStatesOfMatterSnapshot(heatLiq, st).dominantPhase, 'gas');

  // Verify curve preserves sharp 100 °C plateau points even with large +0.5s steps at max speed/power
  const plateauPoints = st.heatingCurve.filter((pt) => Math.abs(pt.temperatureC - 100) < 0.5);
  assert.ok(
    plateauPoints.length >= 4,
    `Expected sharp boiling plateau points in heatingCurve, found ${plateauPoints.length}`
  );

  // Cool gas -> liquid
  const coolGas: StatesOfMatterParams = {...heatLiq, thermalMode: 'cool', heatRateKJPerSec: 2.5, simulationSpeed: 1.0};
  for (let i = 0; i < 18; i++) st = stepStatesOfMatterState(coolGas, st, 0.5);
  assert.equal(computeStatesOfMatterSnapshot(coolGas, st).dominantPhase, 'liquid');

  // B. Mid-run temperature slider jump from mid-melting plateau to 80 °C must NOT draw a shortcut across plateau
  const solidHeat: StatesOfMatterParams = {...BASE_SOLID, initialState: 'solid', thermalMode: 'heat', heatRateKJPerSec: 2.0};
  let meltingSt = createInitialStatesOfMatterState(solidHeat);
  for (let i = 0; i < 6; i++) meltingSt = stepStatesOfMatterState(solidHeat, meltingSt, 0.5);
  const midMeltSnap = computeStatesOfMatterSnapshot(solidHeat, meltingSt);
  assert.ok(midMeltSnap.isOnPhasePlateau, 'Expected state to be on 0 °C melting plateau');
  const jumpedFromPlateau = setStatesOfMatterTemperature(solidHeat, meltingSt, 80);
  assert.equal(
    jumpedFromPlateau.heatingCurve.length,
    1,
    'Jumping off a phase plateau via slider must restart the curve rather than drawing a false diagonal shortcut'
  );

  // C. Same-phase temperature jump repositions newly evaporated vapor to headspace & condensed liquid to pool
  const liqHold: StatesOfMatterParams = {...BASE_SOLID, initialState: 'liquid', thermalMode: 'hold'};
  let warmRun = createInitialStatesOfMatterState(liqHold, 20);
  warmRun = stepStatesOfMatterState(liqHold, warmRun, 0.5);
  const jumpedHot = setStatesOfMatterTemperature(liqHold, warmRun, 95);
  const hotVapor = jumpedHot.molecules.filter((m) => m.phaseRole === 'gas');
  assert.ok(hotVapor.length >= 5);
  for (const v of hotVapor) {
    assert.ok(
      v.y < LIQUID_SURFACE_Y,
      `Newly evaporated vapor molecule must be positioned in headspace (y=${v.y.toFixed(1)})`
    );
  }
  const jumpedCool = setStatesOfMatterTemperature(liqHold, jumpedHot, 5);
  const coolLiq = jumpedCool.molecules.filter((m) => m.phaseRole === 'liquid');
  for (const l of coolLiq) {
    assert.ok(
      l.y >= LIQUID_SURFACE_Y,
      `Newly condensed liquid molecule must be positioned in liquid pool (y=${l.y.toFixed(1)})`
    );
  }

  // D. Changing heat rate mid-run changes energy transfer rate proportionally
  const lowRate: StatesOfMatterParams = {...BASE_SOLID, initialState: 'liquid', thermalMode: 'heat', heatRateKJPerSec: 1.0};
  const highRate: StatesOfMatterParams = {...lowRate, heatRateKJPerSec: 3.5};
  const base = createInitialStatesOfMatterState(lowRate, 20);
  const afterLow = stepStatesOfMatterState(lowRate, base, 1.0);
  const afterHigh = stepStatesOfMatterState(highRate, base, 1.0);
  assert.ok(Math.abs((afterLow.thermalEnergyKJ - base.thermalEnergyKJ) - 1.0) < 1e-9);
  assert.ok(Math.abs((afterHigh.thermalEnergyKJ - base.thermalEnergyKJ) - 3.5) < 1e-9);

  // E. Resetting after completed transition restores deterministic initial state
  const freshReset = createInitialStatesOfMatterState(BASE_SOLID);
  assert.equal(freshReset.elapsedSec, 0);
  assert.equal(freshReset.cumulativeEnergyAddedKJ, 0);
  assert.equal(freshReset.heatingCurve.length, 1);
  assert.equal(computeStatesOfMatterSnapshot(BASE_SOLID, freshReset).dominantPhase, 'solid');
});

