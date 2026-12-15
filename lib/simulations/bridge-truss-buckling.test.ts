import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BUCKLING_MATERIAL_SPECS,
  DEFAULT_PINNED_EFFECTIVE_LENGTH_K,
  analyzeEulerBuckling,
  compareEqualAreaCrossSections,
  computeCrossSectionProperties,
  createSectionDimensionsForArea,
} from './bridge-truss-buckling';
import {analyzePresetTruss} from './bridge-truss-engineering';

function assertClose(
  actual: number,
  expected: number,
  tolerance = 1e-6,
  label = 'value'
) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `Expected ${label} to be ${expected} ± ${tolerance}, got ${actual}`
  );
}

test('Cross-section properties compute exact A, I_min, I_max, and r_min from physical dimensions', () => {
  // 1. Solid Square: 40 mm x 40 mm
  // A = 1600 mm² = 16 cm² = 0.0016 m²
  // I = 0.04⁴ / 12 = 2.1333333333e-7 m⁴ = 21.333333 cm⁴
  // r = 40 / sqrt(12) = 11.54700538 mm
  const sq = computeCrossSectionProperties({
    shape: 'solid-square',
    sideMm: 40,
  });
  assert.equal(sq.valid, true);
  assertClose(sq.areaM2, 0.0016, 1e-12, 'Square A m²');
  assertClose(sq.areaCm2, 16.0, 1e-9, 'Square A cm²');
  assertClose(sq.areaMm2, 1600, 1e-9, 'Square A mm²');
  assertClose(sq.iMinM4, Math.pow(0.04, 4) / 12, 1e-15, 'Square I m⁴');
  assertClose(sq.iMaxM4, sq.iMinM4, 1e-15, 'Square symmetric I');
  assertClose(sq.iMinCm4, (Math.pow(4, 4)) / 12, 1e-9, 'Square I cm⁴');
  assertClose(sq.rMinMm, 40 / Math.sqrt(12), 1e-9, 'Square r mm');
  assert.equal(sq.governingAxis, 'symmetric');

  // 2. Solid Rectangle: 30 mm x 60 mm
  // A = 1800 mm² = 18 cm²
  // I_weak  = 60 * 30³ / 12 = 135,000 mm⁴ = 13.5 cm⁴ = 1.35e-7 m⁴
  // I_strong = 30 * 60³ / 12 = 540,000 mm⁴ = 54.0 cm⁴ = 5.40e-7 m⁴
  // r_weak  = 30 / sqrt(12) = 8.660254 mm, r_strong = 60 / sqrt(12) = 17.320508 mm
  const rect = computeCrossSectionProperties({
    shape: 'solid-rectangle',
    widthMm: 30,
    depthMm: 60,
  });
  assert.equal(rect.valid, true);
  assertClose(rect.areaCm2, 18.0, 1e-9, 'Rect A cm²');
  assertClose(rect.iMinCm4, 13.5, 1e-9, 'Rect weak I cm⁴');
  assertClose(rect.iMaxCm4, 54.0, 1e-9, 'Rect strong I cm⁴');
  assertClose(rect.iMinM4, 1.35e-7, 1e-15, 'Rect weak I m⁴');
  assertClose(rect.rMinMm, 30 / Math.sqrt(12), 1e-9, 'Rect r_min mm');
  assertClose(rect.rMaxMm, 60 / Math.sqrt(12), 1e-9, 'Rect r_max mm');
  assert.equal(rect.governingAxis, 'weak-axis');

  // Orientation invariance: swapping 30 x 60 -> 60 x 30 yields identical weak/strong axis properties
  const rectRotated = computeCrossSectionProperties({
    shape: 'solid-rectangle',
    widthMm: 60,
    depthMm: 30,
  });
  assertClose(rectRotated.iMinM4, rect.iMinM4, 1e-15, 'Rotated rect I_min');
  assertClose(rectRotated.iMaxM4, rect.iMaxM4, 1e-15, 'Rotated rect I_max');
  assertClose(rectRotated.rMinM, rect.rMinM, 1e-15, 'Rotated rect r_min');

  // 3. Solid Circle: d = 50 mm
  // A = π * 0.05² / 4 = 1.963495408e-3 m² = 19.634954 cm²
  // I = π * 0.05⁴ / 64 = 3.067961576e-7 m⁴ = 30.679616 cm⁴
  // r = d / 4 = 12.5 mm
  const circ = computeCrossSectionProperties({
    shape: 'solid-circle',
    diameterMm: 50,
  });
  assert.equal(circ.valid, true);
  assertClose(circ.areaM2, (Math.PI * 0.05 * 0.05) / 4, 1e-12, 'Circle A m²');
  assertClose(circ.iMinM4, (Math.PI * Math.pow(0.05, 4)) / 64, 1e-15, 'Circle I m⁴');
  assertClose(circ.rMinMm, 12.5, 1e-9, 'Circle r mm');
  assert.equal(circ.governingAxis, 'symmetric');
});

test('Euler critical load, slenderness ratio, utilization, and safety factor match exact analytical hand solutions', () => {
  // Analytical Example 1: Pinned–pinned (K = 1.0) A36 Steel column (E = 200 GPa),
  // Solid Square 40 x 40 mm, L = 3.0 m, axial compression F = -30 kN
  // I = (0.04⁴)/12 = 2.1333333333333335e-7 m⁴
  // P_cr = π² * (200e9) * (0.04⁴/12) / (1.0 * 3.0)² = 46,789.2666996857 N = 46.7892667 kN
  // r = 0.04 / sqrt(12) = 0.01154700538 m -> λ = 3.0 / r = 259.8076211 >= C_c (125.6637)
  // σ_cr = P_cr / A = 29.2432917 MPa = π² * 200000 / λ²
  // Applied stress σ = 30,000 / 0.0016 = 18.75 MPa (Axial SF = 140 / 18.75 = 7.4667)
  // Buckling SF = 46.7892667 / 30 = 1.5596422 (low margin < 2.0)
  const expectedI = Math.pow(0.04, 4) / 12;
  const expectedPcrKN = (Math.PI * Math.PI * 200e9 * expectedI) / (9.0 * 1000);
  const expectedLambda = 3.0 / (0.04 / Math.sqrt(12));
  const expectedSigmaCrMPa = (Math.PI * Math.PI * 200000) / (expectedLambda * expectedLambda);

  const res = analyzeEulerBuckling({
    axialForceKN: -30,
    lengthM: 3.0,
    materialId: 'steel',
    section: {shape: 'solid-square', sideMm: 40},
  });

  assert.equal(res.valid, true);
  assert.equal(res.effectiveLengthFactorK, DEFAULT_PINNED_EFFECTIVE_LENGTH_K);
  assertClose(res.effectiveLengthM, 3.0, 1e-12, 'Pinned-pinned Le');
  assertClose(res.slendernessRatio, expectedLambda, 1e-9, 'Slenderness λ');
  assertClose(res.theoreticalEulerLoadKN, expectedPcrKN, 1e-9, 'Euler P_cr kN');
  assertClose(res.reliableBucklingCapacityKN!, expectedPcrKN, 1e-9, 'Reliable P_cr kN');
  assertClose(res.theoreticalEulerStressMPa, expectedSigmaCrMPa, 1e-9, 'σ_cr identity π²E/λ²');
  assertClose(res.appliedCompressionKN, 30, 1e-12, 'Applied P');
  assertClose(res.appliedCompressiveStressMPa, 18.75, 1e-9, 'Applied σ MPa');
  assertClose(res.bucklingUtilizationRatio!, 30 / expectedPcrKN, 1e-9, 'Buckling utilization');
  assertClose(res.bucklingSafetyFactor!, expectedPcrKN / 30, 1e-9, 'Buckling SF');
  assertClose(res.axialStressSafetyFactor!, 140 / 18.75, 1e-9, 'Axial SF');
  assert.equal(res.applicability, 'elastic-euler-valid');
  assert.equal(res.isEulerReliableCapacity, true);
  assert.equal(res.failureAssessment.elasticBucklingStatus, 'low-buckling-margin');
  assert.equal(res.failureAssessment.overallVerdict, 'low-margin');

  // Analytical Example 2: Member passes axial stress (SF >= 2.0) YET FAILS elastic Euler buckling!
  // Steel 30 x 60 mm rectangle (A = 18 cm²), L = 3.0 m, P = -60 kN
  // Axial σ = 33.33 MPa <= 140 MPa (Axial SF = 4.20)
  // Weak-axis P_cr = π² * 200e9 * 1.35e-7 / 9 / 1000 = 29.6088132 kN < 60 kN -> Buckling SF = 0.4935!
  const failsBuckling = analyzeEulerBuckling({
    axialForceKN: -60,
    lengthM: 3.0,
    materialId: 'steel',
    section: {shape: 'solid-rectangle', widthMm: 30, depthMm: 60},
  });
  const expectedRectWeakPcrKN =
    (Math.PI * Math.PI * 200e9 * 1.35e-7) / (9.0 * 1000);
  const expectedRectStrongPcrKN =
    (Math.PI * Math.PI * 200e9 * 5.4e-7) / (9.0 * 1000);

  assertClose(failsBuckling.theoreticalEulerLoadKN, expectedRectWeakPcrKN, 1e-9, 'Rect weak P_cr');
  assertClose(
    failsBuckling.theoreticalStrongAxisEulerLoadKN,
    expectedRectStrongPcrKN,
    1e-9,
    'Rect strong P_cr (4x weak)'
  );
  assertClose(
    failsBuckling.theoreticalStrongAxisEulerLoadKN / failsBuckling.theoreticalEulerLoadKN,
    4.0,
    1e-9,
    '2:1 rectangle strong/weak ratio'
  );
  assert.equal(failsBuckling.failureAssessment.axialStressStatus, 'within-allowable');
  assert.equal(failsBuckling.failureAssessment.elasticBucklingStatus, 'buckling-predicted');
  assert.equal(failsBuckling.failureAssessment.passesAxialStressButFailsBuckling, true);
  assert.equal(failsBuckling.failureAssessment.overallVerdict, 'fails-elastic-buckling');
});

test('Inverse length-squared (1/L²), effective length K², and linear elastic modulus (E) scaling hold exactly', () => {
  const base = analyzeEulerBuckling({
    axialForceKN: -20,
    lengthM: 3.0,
    materialId: 'steel',
    section: {shape: 'solid-circle', diameterMm: 45},
  });
  const doubleLen = analyzeEulerBuckling({
    axialForceKN: -20,
    lengthM: 6.0,
    materialId: 'steel',
    section: {shape: 'solid-circle', diameterMm: 45},
  });
  const halfLen = analyzeEulerBuckling({
    axialForceKN: -20,
    lengthM: 1.5,
    materialId: 'steel',
    section: {shape: 'solid-circle', diameterMm: 45},
  });
  const fixedFixedK = analyzeEulerBuckling({
    axialForceKN: -20,
    lengthM: 3.0,
    effectiveLengthFactorK: 0.5,
    materialId: 'steel',
    section: {shape: 'solid-circle', diameterMm: 45},
  });

  // Doubling L quarters P_cr; halving L quadruples P_cr
  assertClose(
    base.theoreticalEulerLoadKN / doubleLen.theoreticalEulerLoadKN,
    4.0,
    1e-9,
    '2L -> P_cr / 4'
  );
  assertClose(
    halfLen.theoreticalEulerLoadKN / base.theoreticalEulerLoadKN,
    4.0,
    1e-9,
    '0.5L -> 4 * P_cr'
  );
  // K = 0.5 halves effective length and quadruples P_cr
  assertClose(fixedFixedK.effectiveLengthM, 1.5, 1e-12, 'K=0.5 effective length');
  assertClose(
    fixedFixedK.theoreticalEulerLoadKN / base.theoreticalEulerLoadKN,
    4.0,
    1e-9,
    'K=0.5 -> 4 * P_cr'
  );

  // Linear proportionality to Young's modulus E across Steel (200), Aluminum (69), Timber (11)
  const alum = analyzeEulerBuckling({
    axialForceKN: -20,
    lengthM: 3.0,
    materialId: 'aluminum',
    section: {shape: 'solid-circle', diameterMm: 45},
  });
  const timber = analyzeEulerBuckling({
    axialForceKN: -20,
    lengthM: 3.0,
    materialId: 'timber',
    section: {shape: 'solid-circle', diameterMm: 45},
  });
  assertClose(
    base.theoreticalEulerLoadKN / alum.theoreticalEulerLoadKN,
    200 / 69,
    1e-9,
    'Steel/Aluminum E ratio'
  );
  assertClose(
    base.theoreticalEulerLoadKN / timber.theoreticalEulerLoadKN,
    200 / 11,
    1e-9,
    'Steel/Timber E ratio'
  );
});

test('Equal-area cross-section comparison demonstrates exact shape sensitivity (Square vs Circle vs 2:1 & 3:1 Rectangles)', () => {
  const rows = compareEqualAreaCrossSections({
    areaCm2: 18,
    lengthM: 3.0,
    materialId: 'steel',
    axialForceKN: -40,
  });

  assert.equal(rows.length, 4);
  for (const row of rows) {
    assertClose(row.areaCm2, 18.0, 1e-6, `${row.id} equal area`);
  }

  // Exact analytical ratios relative to solid square (I_sq = A²/12):
  // Circle: (A²/(4π)) / (A²/12) = 3/π ≈ 95.492966%
  // 2:1 Rect weak axis: (A²/24) / (A²/12) = 50.0%
  // 3:1 Rect weak axis: (A²/36) / (A²/12) = 33.333333%
  assertClose(rows[0].relativeCapacityPercent, 100.0, 1e-6, 'Square 100%');
  assertClose(rows[1].relativeCapacityPercent, (3 / Math.PI) * 100, 1e-6, 'Circle 3/π');
  assertClose(rows[2].relativeCapacityPercent, 50.0, 1e-6, '2:1 Rect 50%');
  assertClose(rows[3].relativeCapacityPercent, 100 / 3, 1e-6, '3:1 Rect 33.33%');

  // Verify createSectionDimensionsForArea produces dimensions whose geometric area matches target
  const rectDim = createSectionDimensionsForArea('solid-rectangle', 18, 2.0);
  const rectProps = computeCrossSectionProperties(rectDim);
  assertClose(rectProps.areaCm2, 18.0, 1e-9, 'Matched rectangle area');
});

test('Euler applicability classifies short/stocky, intermediate inelastic, and slender elastic regimes and refuses unreliable capacity', () => {
  // For Steel A36: λ_y = π*sqrt(200000/250) = 88.8577, C_c = sqrt(2)*λ_y = 125.6637
  const steelSpec = BUCKLING_MATERIAL_SPECS.steel;
  assertClose(steelSpec.yieldSlendernessLambdaY, Math.PI * Math.sqrt(800), 1e-9, 'Steel λ_y');
  assertClose(steelSpec.elasticTransitionSlendernessCc, Math.sqrt(1600) * Math.PI, 1e-9, 'Steel C_c');

  // 1. Short / Stocky column: 100 x 100 mm square (r = 28.8675 mm), L = 1.5 m -> λ = 51.96 < 88.86
  const shortCol = analyzeEulerBuckling({
    axialForceKN: -500,
    lengthM: 1.5,
    materialId: 'steel',
    section: {shape: 'solid-square', sideMm: 100},
  });
  assert.equal(shortCol.valid, true);
  assert.equal(shortCol.applicability, 'short-column-euler-invalid');
  assert.equal(shortCol.isEulerReliableCapacity, false);
  assert.equal(shortCol.reliableBucklingCapacityKN, null);
  assert.equal(shortCol.bucklingSafetyFactor, null);
  assert.equal(shortCol.bucklingUtilizationRatio, null);
  assert.equal(shortCol.failureAssessment.elasticBucklingStatus, 'euler-not-applicable-short');
  assert.ok(shortCol.theoreticalEulerStressMPa > steelSpec.yieldStrengthMPa);

  // 2. Intermediate inelastic column: 100 x 100 mm square, L = 3.0 m -> λ = 103.92 (between 88.86 and 125.66)
  const midCol = analyzeEulerBuckling({
    axialForceKN: -500,
    lengthM: 3.0,
    materialId: 'steel',
    section: {shape: 'solid-square', sideMm: 100},
  });
  assert.equal(midCol.valid, true);
  assert.equal(midCol.applicability, 'inelastic-transition-warning');
  assert.equal(midCol.isEulerReliableCapacity, false);
  assert.equal(midCol.reliableBucklingCapacityKN, null);
  assert.equal(midCol.bucklingSafetyFactor, null);
  assert.equal(midCol.failureAssessment.elasticBucklingStatus, 'euler-unreliable-inelastic');
  assert.equal(midCol.failureAssessment.overallVerdict, 'unverified-inelastic-buckling');

  // 3. Slender elastic column: 100 x 100 mm square, L = 4.5 m -> λ = 155.88 >= 125.66
  const slenderCol = analyzeEulerBuckling({
    axialForceKN: -200,
    lengthM: 4.5,
    materialId: 'steel',
    section: {shape: 'solid-square', sideMm: 100},
  });
  assert.equal(slenderCol.valid, true);
  assert.equal(slenderCol.applicability, 'elastic-euler-valid');
  assert.equal(slenderCol.isEulerReliableCapacity, true);
  assert.ok(slenderCol.reliableBucklingCapacityKN !== null);
  assert.ok(slenderCol.bucklingSafetyFactor !== null && slenderCol.bucklingSafetyFactor > 2.0);
  assert.equal(slenderCol.failureAssessment.overallVerdict, 'within-idealized-limits');

  // 4. Material yielding check distinguished from allowable axial stress
  const yieldedCol = analyzeEulerBuckling({
    axialForceKN: -3000, // 300 MPa on 100 cm² > σ_y (250 MPa)
    lengthM: 1.5,
    materialId: 'steel',
    section: {shape: 'solid-square', sideMm: 100},
  });
  assert.equal(yieldedCol.failureAssessment.materialYieldStatus, 'exceeds-yield');
  assert.equal(yieldedCol.failureAssessment.overallVerdict, 'fails-material-yield');
});

test('Tension and zero-force members do not trigger compressive buckling failures', () => {
  const tension = analyzeEulerBuckling({
    axialForceKN: 85,
    lengthM: 4.0,
    materialId: 'steel',
    section: {shape: 'solid-square', sideMm: 40},
  });
  assert.equal(tension.valid, true);
  assert.equal(tension.compressionState, 'tension');
  assert.equal(tension.appliedCompressionKN, 0);
  assert.equal(tension.bucklingSafetyFactor, null);
  assert.equal(tension.bucklingUtilizationRatio, null);
  assert.equal(tension.failureAssessment.elasticBucklingStatus, 'not-in-compression');
  assert.equal(tension.failureAssessment.overallVerdict, 'not-applicable-tension');

  const zeroForce = analyzeEulerBuckling({
    axialForceKN: 0,
    lengthM: 4.0,
    materialId: 'steel',
    section: {shape: 'solid-square', sideMm: 40},
  });
  assert.equal(zeroForce.valid, true);
  assert.equal(zeroForce.compressionState, 'zero');
  assert.equal(zeroForce.appliedCompressionKN, 0);
  assert.equal(zeroForce.bucklingSafetyFactor, null);
  assert.equal(zeroForce.failureAssessment.overallVerdict, 'not-applicable-unloaded');
});

test('Invalid dimensions, lengths, K factors, loads, and material overrides are rejected safely', () => {
  const invalidCases = [
    analyzeEulerBuckling({
      axialForceKN: -40,
      lengthM: 3.0,
      materialId: 'steel',
      section: {shape: 'solid-square', sideMm: 0},
    }),
    analyzeEulerBuckling({
      axialForceKN: -40,
      lengthM: 3.0,
      materialId: 'steel',
      section: {shape: 'solid-rectangle', widthMm: -10, depthMm: 50},
    }),
    analyzeEulerBuckling({
      axialForceKN: -40,
      lengthM: 3.0,
      materialId: 'steel',
      section: {shape: 'solid-circle', diameterMm: Number.NaN},
    }),
    analyzeEulerBuckling({
      axialForceKN: -40,
      lengthM: 0,
      materialId: 'steel',
      section: {shape: 'solid-square', sideMm: 40},
    }),
    analyzeEulerBuckling({
      axialForceKN: -40,
      lengthM: -2,
      materialId: 'steel',
      section: {shape: 'solid-square', sideMm: 40},
    }),
    analyzeEulerBuckling({
      axialForceKN: Number.POSITIVE_INFINITY,
      lengthM: 3.0,
      materialId: 'steel',
      section: {shape: 'solid-square', sideMm: 40},
    }),
    analyzeEulerBuckling({
      axialForceKN: -40,
      lengthM: 3.0,
      effectiveLengthFactorK: 0,
      materialId: 'steel',
      section: {shape: 'solid-square', sideMm: 40},
    }),
    analyzeEulerBuckling({
      axialForceKN: -40,
      lengthM: 3.0,
      materialId: 'steel',
      section: {shape: 'solid-square', sideMm: 40},
      customMaterialOverride: {
        youngsModulusGPa: -200,
        yieldStrengthMPa: 250,
        allowableStressMPa: 140,
      },
    }),
  ];

  for (const res of invalidCases) {
    assert.equal(res.valid, false);
    assert.equal(res.status, 'invalid');
    assert.equal(res.reliableBucklingCapacityKN, null);
    assert.equal(res.failureAssessment.overallVerdict, 'invalid');
  }
});

test('Deterministic output and seamless integration with existing Pratt truss compression members', () => {
  const {result} = analyzePresetTruss({
    presetId: 'pratt-truss',
    materialId: 'steel',
    crossSectionAreaCm2: 18,
    loadNodeId: 'N3',
    verticalLoadDownKN: 90,
    horizontalLoadRightKN: 15,
  });
  assert.equal(result.valid, true);

  const m5 = result.members.find((m) => m.id === 'M5')!;
  assert.equal(m5.state, 'compression');
  assertClose(m5.axialForceKN, -90, 1e-4, 'Pratt M5 force unchanged');

  const section = createSectionDimensionsForArea('solid-square', 18);
  const run1 = analyzeEulerBuckling({
    axialForceKN: m5.axialForceKN,
    lengthM: m5.lengthM,
    materialId: 'steel',
    section,
  });
  const run2 = analyzeEulerBuckling({
    axialForceKN: m5.axialForceKN,
    lengthM: m5.lengthM,
    materialId: 'steel',
    section,
  });

  assert.deepEqual(run1, run2);
  // Pratt M5 (L = 3 m, A = 18 cm² solid square Steel): axial σ = 50 MPa <= 140 MPa,
  // yet Euler P_cr = π² * 200e9 * (0.0018²/12) / 9 / 1000 = 59.2176 kN < 90 kN -> buckles!
  assert.equal(run1.applicability, 'elastic-euler-valid');
  assert.equal(run1.failureAssessment.passesAxialStressButFailsBuckling, true);
  assert.equal(run1.failureAssessment.overallVerdict, 'fails-elastic-buckling');
});
