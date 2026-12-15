import assert from 'node:assert/strict';
import test from 'node:test';
import {
  STRUCTURAL_MATERIALS,
  TRUSS_PRESETS,
  analyzePresetTruss,
  analyzeTrussStructure,
  compareDeterminatePresets,
  getTrussPresetById,
  type TrussNodeDefinition,
  type TrussMemberDefinition,
} from './bridge-truss-engineering';

function assertClose(
  actual: number,
  expected: number,
  tolerance = 1e-4,
  label = 'value'
) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `Expected ${label} to be ${expected} ± ${tolerance}, got ${actual}`
  );
}

test('King-Post reference truss matches exact analytical hand solution', () => {
  // Span = 12 m, height = 3 m, vertical load P = 40 kN down at mid-span N2 (6, 0)
  // Analytical solution:
  // R_1x = 0, R_1y = 20 kN, R_3y = 20 kN
  // Rafter angle: dx = 6, dy = 3, L = sqrt(45) = 3*sqrt(5), sin θ = 1/sqrt(5), cos θ = 2/sqrt(5)
  // King post M5 (N2-N4): +40 kN (tension)
  // Rafters M3, M4: -20 / sin(θ) = -20*sqrt(5) ≈ -44.72136 kN (compression)
  // Bottom chords M1, M2: +20 * cot(θ) = +40 kN (tension)
  const {result} = analyzePresetTruss({
    presetId: 'king-post',
    materialId: 'steel',
    crossSectionAreaCm2: 20,
    loadNodeId: 'N2',
    verticalLoadDownKN: 40,
  });

  assert.equal(result.status, 'solved');
  assert.equal(result.valid, true);
  assert.ok(result.equilibrium?.isEquilibriumVerified);
  assertClose(result.equilibrium!.netFxKN, 0, 1e-6, 'netFx');
  assertClose(result.equilibrium!.netFyKN, 0, 1e-6, 'netFy');
  assertClose(result.equilibrium!.netMomentAboutOriginKNm, 0, 1e-5, 'netM');
  assertClose(result.equilibrium!.maxJointResidualKN, 0, 1e-6, 'jointResidual');

  const pinReaction = result.reactions.find((r) => r.nodeId === 'N1')!;
  const rollerReaction = result.reactions.find((r) => r.nodeId === 'N3')!;
  assertClose(pinReaction.rxKN, 0, 1e-6, 'R1x');
  assertClose(pinReaction.ryKN, 20, 1e-6, 'R1y');
  assertClose(rollerReaction.ryKN, 20, 1e-6, 'R3y');

  const byId = new Map(result.members.map((m) => [m.id, m]));
  assertClose(byId.get('M1')!.axialForceKN, 40, 1e-4, 'M1 bottom left');
  assertClose(byId.get('M2')!.axialForceKN, 40, 1e-4, 'M2 bottom right');
  assertClose(
    byId.get('M3')!.axialForceKN,
    -20 * Math.sqrt(5),
    1e-4,
    'M3 left rafter'
  );
  assertClose(
    byId.get('M4')!.axialForceKN,
    -20 * Math.sqrt(5),
    1e-4,
    'M4 right rafter'
  );
  assertClose(byId.get('M5')!.axialForceKN, 40, 1e-4, 'M5 king post');

  assert.equal(byId.get('M1')!.state, 'tension');
  assert.equal(byId.get('M3')!.state, 'compression');
  assert.equal(byId.get('M5')!.state, 'tension');

  // Verify exact stress and safety factor on M3: σ = (10 * F_kN) / A_cm2
  const expectedStressM3 = (10 * 20 * Math.sqrt(5)) / 20; // 10*sqrt(5) ≈ 22.36068 MPa
  assertClose(byId.get('M3')!.absStressMPa, expectedStressM3, 1e-4, 'M3 stress');
  assertClose(
    byId.get('M3')!.safetyFactor!,
    STRUCTURAL_MATERIALS.steel.allowableStressMPa / expectedStressM3,
    1e-4,
    'M3 safety factor'
  );
  assert.equal(result.metrics!.criticalMemberId, 'M3');
});

test('Pratt truss produces exact tension interior diagonals, zero-force verticals, and symmetry under center load', () => {
  const {result} = analyzePresetTruss({
    presetId: 'pratt-truss',
    materialId: 'aluminum',
    crossSectionAreaCm2: 20,
    loadNodeId: 'N3',
    verticalLoadDownKN: 60,
  });

  assert.equal(result.status, 'solved');
  assert.ok(result.equilibrium?.isEquilibriumVerified);

  const byId = new Map(result.members.map((m) => [m.id, m]));

  // Support reactions symmetric: 30 kN each
  assertClose(result.reactions[0].ryKN, 30, 1e-6, 'R_A');
  assertClose(result.reactions[1].ryKN, 30, 1e-6, 'R_E');

  // Top chords under -60 kN compression
  assertClose(byId.get('M5')!.axialForceKN, -60, 1e-4, 'M5 top left');
  assertClose(byId.get('M6')!.axialForceKN, -60, 1e-4, 'M6 top right');

  // Bottom chords under +30 kN tension
  assertClose(byId.get('M1')!.axialForceKN, 30, 1e-4, 'M1 bot 1');
  assertClose(byId.get('M2')!.axialForceKN, 30, 1e-4, 'M2 bot 2');
  assertClose(byId.get('M3')!.axialForceKN, 30, 1e-4, 'M3 bot 3');
  assertClose(byId.get('M4')!.axialForceKN, 30, 1e-4, 'M4 bot 4');

  // End posts in compression: -30*sqrt(2)
  assertClose(byId.get('M7')!.axialForceKN, -30 * Math.sqrt(2), 1e-4, 'M7 end post L');
  assertClose(byId.get('M8')!.axialForceKN, -30 * Math.sqrt(2), 1e-4, 'M8 end post R');

  // Interior Pratt diagonals in TENSION: +30*sqrt(2)
  assertClose(byId.get('M12')!.axialForceKN, 30 * Math.sqrt(2), 1e-4, 'M12 Pratt diag L');
  assertClose(byId.get('M13')!.axialForceKN, 30 * Math.sqrt(2), 1e-4, 'M13 Pratt diag R');
  assert.equal(byId.get('M12')!.state, 'tension');
  assert.equal(byId.get('M13')!.state, 'tension');

  // All 3 verticals are zero-force members under pure mid-span load at N3
  assert.equal(byId.get('M9')!.state, 'zero');
  assert.equal(byId.get('M10')!.state, 'zero');
  assert.equal(byId.get('M11')!.state, 'zero');
  assert.equal(byId.get('M9')!.safetyFactor, null);
});

test('Howe truss reverses interior diagonal sign into compression and puts center vertical in tension', () => {
  const {result} = analyzePresetTruss({
    presetId: 'howe-truss',
    materialId: 'aluminum',
    crossSectionAreaCm2: 20,
    loadNodeId: 'N3',
    verticalLoadDownKN: 60,
  });

  assert.equal(result.status, 'solved');
  assert.ok(result.equilibrium?.isEquilibriumVerified);

  const byId = new Map(result.members.map((m) => [m.id, m]));

  // Interior Howe diagonals are in COMPRESSION (-30*sqrt(2))
  assertClose(byId.get('M12')!.axialForceKN, -30 * Math.sqrt(2), 1e-4, 'Howe diag L');
  assertClose(byId.get('M13')!.axialForceKN, -30 * Math.sqrt(2), 1e-4, 'Howe diag R');
  assert.equal(byId.get('M12')!.state, 'compression');
  assert.equal(byId.get('M13')!.state, 'compression');

  // Center vertical M10 carries full +60 kN tension!
  assertClose(byId.get('M10')!.axialForceKN, 60, 1e-4, 'Howe center vertical');
  assert.equal(byId.get('M10')!.state, 'tension');
});

test('Asymmetric load + horizontal load satisfies moment equilibrium and routes all horizontal reaction to pin', () => {
  // Load at quarter-span N2 (x = 3 m, y = 0 m): Fy = -60 kN, Fx = +20 kN
  // Moments about A (0,0): R_Ey * 12 - 60 * 3 = 0 -> R_Ey = 15 kN, R_Ay = 45 kN
  // Horizontal equilibrium: R_Ax + 20 = 0 -> R_Ax = -20 kN, R_Ex = 0
  const {result} = analyzePresetTruss({
    presetId: 'pratt-truss',
    materialId: 'steel',
    crossSectionAreaCm2: 16,
    loadNodeId: 'N2',
    verticalLoadDownKN: 60,
    horizontalLoadRightKN: 20,
  });

  assert.equal(result.status, 'solved');
  assert.ok(result.equilibrium?.isEquilibriumVerified);

  const pin = result.reactions.find((r) => r.nodeId === 'N1')!;
  const roller = result.reactions.find((r) => r.nodeId === 'N5')!;
  assertClose(pin.rxKN, -20, 1e-6, 'Pin Rx');
  assertClose(pin.ryKN, 45, 1e-6, 'Pin Ry');
  assertClose(roller.rxKN, 0, 1e-6, 'Roller Rx');
  assertClose(roller.ryKN, 15, 1e-6, 'Roller Ry');

  // Vertical B-F (M9) is NO LONGER zero-force when load sits at B (N2) -> carries +60 kN tension
  const m9 = result.members.find((m) => m.id === 'M9')!;
  assertClose(m9.axialForceKN, 60, 1e-4, 'Vert L under N2 load');
});

test('Deeper Warren truss lowers chord forces and increases safety factor compared to shallow Warren truss', () => {
  const shallow = analyzePresetTruss({
    presetId: 'warren-shallow',
    materialId: 'timber',
    crossSectionAreaCm2: 20,
    loadNodeId: 'N2',
    verticalLoadDownKN: 25,
    distribution: 'uniform-deck',
  }).result;

  const deep = analyzePresetTruss({
    presetId: 'warren-deep',
    materialId: 'timber',
    crossSectionAreaCm2: 20,
    loadNodeId: 'N2',
    verticalLoadDownKN: 25,
    distribution: 'uniform-deck',
  }).result;

  assert.equal(shallow.status, 'solved');
  assert.equal(deep.status, 'solved');
  assert.ok(shallow.metrics && deep.metrics);

  // Deep truss must have lower peak stress, higher safety factor, and smaller elastic deflection
  assert.ok(deep.metrics.maxAbsStressMPa < shallow.metrics.maxAbsStressMPa);
  assert.ok(deep.metrics.minSafetyFactor! > shallow.metrics.minSafetyFactor!);
  assert.ok(deep.metrics.maxDeflectionMm < shallow.metrics.maxDeflectionMm);

  // Under uniform symmetric deck loads, symmetric Warren trusses must produce symmetric reactions and symmetric member pairs
  assertClose(deep.reactions[0].ryKN, deep.reactions[1].ryKN, 1e-6, 'Symmetric Warren reactions');
  const deepById = new Map(deep.members.map((m) => [m.id, m]));
  assertClose(
    deepById.get('M1')!.axialForceKN,
    deepById.get('M3')!.axialForceKN,
    1e-5,
    'Symmetric bottom chords'
  );
  assertClose(
    deepById.get('M4')!.axialForceKN,
    deepById.get('M5')!.axialForceKN,
    1e-5,
    'Symmetric top chords'
  );
  assertClose(
    deepById.get('M6')!.axialForceKN,
    deepById.get('M11')!.axialForceKN,
    1e-5,
    'Symmetric end diagonals'
  );
});

test('Determinate member forces are independent of material stiffness E and area A, while stress & deflection scale inversely', () => {
  const steelSmall = analyzePresetTruss({
    presetId: 'king-post',
    materialId: 'steel',
    crossSectionAreaCm2: 10,
    loadNodeId: 'N2',
    verticalLoadDownKN: 50,
  }).result;

  const timberLarge = analyzePresetTruss({
    presetId: 'king-post',
    materialId: 'timber',
    crossSectionAreaCm2: 20,
    loadNodeId: 'N2',
    verticalLoadDownKN: 50,
  }).result;

  assert.equal(steelSmall.status, 'solved');
  assert.equal(timberLarge.status, 'solved');

  for (let i = 0; i < steelSmall.members.length; i++) {
    assertClose(
      steelSmall.members[i].axialForceKN,
      timberLarge.members[i].axialForceKN,
      1e-6,
      `Member ${steelSmall.members[i].id} force`
    );
    // Doubling area halves axial stress
    assertClose(
      steelSmall.members[i].absStressMPa,
      2 * timberLarge.members[i].absStressMPa,
      1e-6,
      `Member ${steelSmall.members[i].id} stress scaling`
    );
  }

  // Steel has higher E*A (200*10 = 2000) than Timber (11*20 = 220), so steel deflects less
  assert.ok(steelSmall.metrics!.maxDeflectionMm < timberLarge.metrics!.maxDeflectionMm);
});

test('Unstable unbraced frame and statically indeterminate X-truss are honestly rejected with clear statuses', () => {
  const unstable = analyzePresetTruss({
    presetId: 'unbraced-frame',
    materialId: 'steel',
    crossSectionAreaCm2: 20,
    loadNodeId: 'N2',
    verticalLoadDownKN: 40,
  }).result;

  assert.equal(unstable.status, 'unstable');
  assert.equal(unstable.valid, false);
  assert.equal(unstable.determinacyDelta, -2);
  assert.equal(unstable.members.length, 0);

  const indeterminate = analyzePresetTruss({
    presetId: 'indeterminate-x-truss',
    materialId: 'steel',
    crossSectionAreaCm2: 20,
    loadNodeId: 'N3',
    verticalLoadDownKN: 60,
  }).result;

  assert.equal(indeterminate.status, 'indeterminate');
  assert.equal(indeterminate.valid, false);
  assert.equal(indeterminate.determinacyDelta, 2);
  assert.equal(indeterminate.members.length, 0);
});

test('Singular geometrically unstable trusses (e.g. parallel rollers or collinear bar mechanism) are rejected', () => {
  // 3-node triangle with 3 vertical rollers (r = 3, m = 3, j = 3 -> m + r = 6 = 2j,
  // but ZERO horizontal restraint -> singular matrix!)
  const parallelRollerNodes: TrussNodeDefinition[] = [
    {id: 'N1', label: 'A', x: 0, y: 0, support: 'roller-y'},
    {id: 'N2', label: 'B', x: 6, y: 0, support: 'roller-y'},
    {id: 'N3', label: 'C', x: 3, y: 3, support: 'roller-y'},
  ];
  const triangleMembers: TrussMemberDefinition[] = [
    {id: 'M1', label: 'A-B', startNodeId: 'N1', endNodeId: 'N2', role: 'bottom-chord'},
    {id: 'M2', label: 'A-C', startNodeId: 'N1', endNodeId: 'N3', role: 'end-post'},
    {id: 'M3', label: 'B-C', startNodeId: 'N2', endNodeId: 'N3', role: 'end-post'},
  ];

  const parallelRollerResult = analyzeTrussStructure({
    nodes: parallelRollerNodes,
    members: triangleMembers,
    loads: [{nodeId: 'N3', fxKN: 10, fyKN: -20}],
    materialId: 'steel',
    crossSectionAreaCm2: 20,
  });

  assert.equal(parallelRollerResult.status, 'singular');
  assert.equal(parallelRollerResult.valid, false);

  // Collinear 3-node truss with pin + roller (m + r = 6 = 2j, but all 3 nodes lie on y = 0!)
  const collinearNodes: TrussNodeDefinition[] = [
    {id: 'N1', label: 'A', x: 0, y: 0, support: 'pin'},
    {id: 'N2', label: 'B', x: 3, y: 0, support: 'none'},
    {id: 'N3', label: 'C', x: 6, y: 0, support: 'roller-y'},
  ];
  const collinearResult = analyzeTrussStructure({
    nodes: collinearNodes,
    members: triangleMembers,
    loads: [{nodeId: 'N2', fxKN: 0, fyKN: -10}],
    materialId: 'steel',
    crossSectionAreaCm2: 20,
  });

  assert.equal(collinearResult.status, 'singular');
  assert.equal(collinearResult.valid, false);
});

test('Invalid inputs, missing supports, zero-length members, and non-finite loads are rejected safely', () => {
  const kingPost = getTrussPresetById('king-post');

  // NaN load
  const nanLoad = analyzeTrussStructure({
    nodes: kingPost.nodes,
    members: kingPost.members,
    loads: [{nodeId: 'N2', fxKN: 0, fyKN: Number.NaN}],
    materialId: 'steel',
    crossSectionAreaCm2: 20,
  });
  assert.equal(nanLoad.status, 'invalid');
  assert.equal(nanLoad.valid, false);

  // Non-positive area
  const zeroArea = analyzeTrussStructure({
    nodes: kingPost.nodes,
    members: kingPost.members,
    loads: [{nodeId: 'N2', fxKN: 0, fyKN: -20}],
    materialId: 'steel',
    crossSectionAreaCm2: 0,
  });
  assert.equal(zeroArea.status, 'invalid');

  // Unsupported bridge (r = 0)
  const unsupported = analyzeTrussStructure({
    nodes: kingPost.nodes.map((n) => ({...n, support: 'none' as const})),
    members: kingPost.members,
    loads: [{nodeId: 'N2', fxKN: 0, fyKN: -20}],
    materialId: 'steel',
    crossSectionAreaCm2: 20,
  });
  assert.equal(unsupported.status, 'unstable');
  assert.equal(unsupported.valid, false);

  // Zero-length member
  const zeroLength = analyzeTrussStructure({
    nodes: [
      {id: 'N1', label: 'A', x: 0, y: 0, support: 'pin'},
      {id: 'N2', label: 'B', x: 0, y: 0, support: 'none'},
      {id: 'N3', label: 'C', x: 6, y: 0, support: 'roller-y'},
    ],
    members: [
      {id: 'M1', label: 'A-B', startNodeId: 'N1', endNodeId: 'N2', role: 'bottom-chord'},
      {id: 'M2', label: 'B-C', startNodeId: 'N2', endNodeId: 'N3', role: 'bottom-chord'},
      {id: 'M3', label: 'A-C', startNodeId: 'N1', endNodeId: 'N3', role: 'top-chord'},
    ],
    loads: [],
    materialId: 'steel',
    crossSectionAreaCm2: 20,
  });
  assert.equal(zeroLength.status, 'invalid');
});

test('Zero load returns unloaded status cleanly without division-by-zero or NaN', () => {
  const {result} = analyzePresetTruss({
    presetId: 'pratt-truss',
    materialId: 'steel',
    crossSectionAreaCm2: 20,
    loadNodeId: 'N3',
    verticalLoadDownKN: 0,
  });

  assert.equal(result.status, 'solved');
  assert.equal(result.metrics!.safetyRating, 'unloaded');
  assert.equal(result.metrics!.minSafetyFactor, null);
  assert.equal(result.metrics!.maxDeflectionMm, 0);
  for (const m of result.members) {
    assert.equal(m.state, 'zero');
    assert.equal(m.axialForceKN, 0);
    assert.equal(m.safetyFactor, null);
  }
});

test('All determinate presets satisfy equilibrium and produce deterministic repeatable results', () => {
  const determinatePresets = TRUSS_PRESETS.filter(
    (p) => p.structuralClass === 'determinate'
  );
  assert.equal(determinatePresets.length, 5);

  for (const preset of determinatePresets) {
    const run1 = analyzePresetTruss({
      presetId: preset.id,
      materialId: 'aluminum',
      crossSectionAreaCm2: 20,
      loadNodeId: preset.defaultLoadNodeId,
      verticalLoadDownKN: 50,
      horizontalLoadRightKN: 10,
    }).result;
    const run2 = analyzePresetTruss({
      presetId: preset.id,
      materialId: 'aluminum',
      crossSectionAreaCm2: 20,
      loadNodeId: preset.defaultLoadNodeId,
      verticalLoadDownKN: 50,
      horizontalLoadRightKN: 10,
    }).result;

    assert.equal(run1.status, 'solved', `${preset.id} should solve cleanly`);
    assert.ok(run1.equilibrium?.isEquilibriumVerified, `${preset.id} equilibrium`);
    assert.deepEqual(run1, run2, `${preset.id} must be deterministic`);
  }

  const comparison = compareDeterminatePresets({
    tier: 'innovator',
    materialId: 'steel',
    crossSectionAreaCm2: 16,
    verticalLoadDownKN: 80,
  });
  assert.equal(comparison.length, 5);
  for (const row of comparison) {
    assert.ok(Number.isFinite(row.totalMassKg) && row.totalMassKg > 0);
    assert.ok(Number.isFinite(row.estimatedCostUsd) && row.estimatedCostUsd > 0);
    assert.ok(row.minSafetyFactor !== null && row.minSafetyFactor > 0);
  }
});

test('Overstressed detection triggers accurately when axial stress exceeds material allowable stress', () => {
  // King-post with 60 kN at center -> rafter force = 30*sqrt(5) = 67.082 kN
  // With A = 20 cm² -> stress = 33.541 MPa > Timber allowable 20 MPa -> SF ≈ 0.596 < 1.0
  const {result} = analyzePresetTruss({
    presetId: 'king-post',
    materialId: 'timber',
    crossSectionAreaCm2: 20,
    loadNodeId: 'N2',
    verticalLoadDownKN: 60,
  });

  assert.equal(result.status, 'solved');
  assert.equal(result.metrics!.safetyRating, 'overstressed');
  assert.ok(result.metrics!.minSafetyFactor! < 1.0);
  assert.ok(result.metrics!.overstressedMemberCount >= 2);
});

test('Age-tiered engineering challenges verify sound design reasoning and reject invalid/overbuilt attempts', async () => {
  const {BRIDGE_TRUSS_TIER_GUIDES} = await import('./bridge-truss-content');

  // Explorer challenge: Timber + >= 25 kN + safe -> passes on warren-deep, fails on warren-shallow
  const expPass = analyzePresetTruss({
    presetId: 'warren-deep',
    materialId: 'timber',
    crossSectionAreaCm2: 20,
    verticalLoadDownKN: 25,
  });
  const expFailShallow = analyzePresetTruss({
    presetId: 'warren-shallow',
    materialId: 'timber',
    crossSectionAreaCm2: 20,
    verticalLoadDownKN: 25,
  });
  assert.equal(
    BRIDGE_TRUSS_TIER_GUIDES.explorer.challenge.checkComplete({
      preset: expPass.preset,
      result: expPass.result,
      verticalLoadDownKN: 25,
      horizontalLoadRightKN: 0,
    }),
    true
  );
  assert.equal(
    BRIDGE_TRUSS_TIER_GUIDES.explorer.challenge.checkComplete({
      preset: expFailShallow.preset,
      result: expFailShallow.result,
      verticalLoadDownKN: 25,
      horizontalLoadRightKN: 0,
    }),
    false
  );

  // Discoverer challenge: >= 80 kN + safe + mass < 300 kg -> Aluminum Pratt passes, Steel Pratt fails mass limit
  const discPass = analyzePresetTruss({
    presetId: 'pratt-truss',
    materialId: 'aluminum',
    crossSectionAreaCm2: 20,
    verticalLoadDownKN: 80,
  });
  const discFailHeavy = analyzePresetTruss({
    presetId: 'pratt-truss',
    materialId: 'steel',
    crossSectionAreaCm2: 20,
    verticalLoadDownKN: 80,
  });
  assert.equal(
    BRIDGE_TRUSS_TIER_GUIDES.discoverer.challenge.checkComplete({
      preset: discPass.preset,
      result: discPass.result,
      verticalLoadDownKN: 80,
      horizontalLoadRightKN: 0,
    }),
    true
  );
  assert.equal(
    BRIDGE_TRUSS_TIER_GUIDES.discoverer.challenge.checkComplete({
      preset: discFailHeavy.preset,
      result: discFailHeavy.result,
      verticalLoadDownKN: 80,
      horizontalLoadRightKN: 0,
    }),
    false
  );

  // Innovator challenge: determinate + >= 100 kN vert + >= 20 kN horiz + safe + cost <= $950
  const innPass = analyzePresetTruss({
    presetId: 'pratt-truss',
    materialId: 'steel',
    crossSectionAreaCm2: 16,
    verticalLoadDownKN: 100,
    horizontalLoadRightKN: 20,
  });
  const innFailOverbuilt = analyzePresetTruss({
    presetId: 'pratt-truss',
    materialId: 'steel',
    crossSectionAreaCm2: 24,
    verticalLoadDownKN: 100,
    horizontalLoadRightKN: 20,
  });
  const innFailIndeterminate = analyzePresetTruss({
    presetId: 'indeterminate-x-truss',
    materialId: 'steel',
    crossSectionAreaCm2: 16,
    verticalLoadDownKN: 100,
    horizontalLoadRightKN: 20,
  });
  assert.equal(
    BRIDGE_TRUSS_TIER_GUIDES.innovator.challenge.checkComplete({
      preset: innPass.preset,
      result: innPass.result,
      verticalLoadDownKN: 100,
      horizontalLoadRightKN: 20,
    }),
    true
  );
  assert.equal(
    BRIDGE_TRUSS_TIER_GUIDES.innovator.challenge.checkComplete({
      preset: innFailOverbuilt.preset,
      result: innFailOverbuilt.result,
      verticalLoadDownKN: 100,
      horizontalLoadRightKN: 20,
    }),
    false
  );
  assert.equal(
    BRIDGE_TRUSS_TIER_GUIDES.innovator.challenge.checkComplete({
      preset: innFailIndeterminate.preset,
      result: innFailIndeterminate.result,
      verticalLoadDownKN: 100,
      horizontalLoadRightKN: 20,
    }),
    false
  );
});

test('Stage 11.1 QA: Warren Deep analytical Method-of-Joints & Castigliano King-Post elastic deflection match closed-form theory', () => {
  // Independent Warren Deep analytical verification under combined asymmetric load at N2(4,0): Fy=-60, Fx=+15
  const {result: wd} = analyzePresetTruss({
    presetId: 'warren-deep',
    materialId: 'steel',
    crossSectionAreaCm2: 20,
    loadNodeId: 'N2',
    verticalLoadDownKN: 60,
    horizontalLoadRightKN: 15,
  });
  assert.equal(wd.status, 'solved');
  assert.ok(wd.equilibrium?.isEquilibriumVerified);

  const lDiag = Math.hypot(2, 3.5);
  const sinD = 3.5 / lDiag;
  const cotD = 2 / 3.5;
  const expectedForces: Record<string, number> = {
    M1: 15 + 40 * cotD,
    M2: 60 * cotD,
    M3: 20 * cotD,
    M4: -80 * cotD,
    M5: -40 * cotD,
    M6: -40 / sinD,
    M7: 40 / sinD,
    M8: 20 / sinD,
    M9: -20 / sinD,
    M10: 20 / sinD,
    M11: -20 / sinD,
  };
  for (const m of wd.members) {
    assertClose(m.axialForceKN, expectedForces[m.id], 1e-6, `Warren Deep ${m.id}`);
  }

  // Independent Castigliano / Virtual Work vertical deflection on King-Post (P=40 kN at N2, Steel E=200 GPa, A=20 cm²)
  // δ = -P * (15 + 7.5*sqrt(5)) / (100 * 200 * 20) * 1000 mm ≈ -3.177051 mm
  const {result: kp} = analyzePresetTruss({
    presetId: 'king-post',
    materialId: 'steel',
    crossSectionAreaCm2: 20,
    loadNodeId: 'N2',
    verticalLoadDownKN: 40,
  });
  const exactUyMm = -((40 * (15 + 7.5 * Math.sqrt(5))) / (100 * 200 * 20)) * 1000;
  const n2Disp = kp.displacements.find((d) => d.nodeId === 'N2')!;
  assertClose(n2Disp.uyMm, exactUyMm, 1e-6, 'Castigliano King-Post N2 deflection');
});

test('Stage 11.1 QA: Near-singular flat geometry and m+r=2j sub-bay folding mechanism are rejected as singular', () => {
  // Nearly flat 12 m triangle with height 1e-6 m and 1e-4 m (snap-through near-singularity)
  for (const h of [1e-6, 1e-4]) {
    const flatRes = analyzeTrussStructure({
      nodes: [
        {id: 'N1', label: 'A', x: 0, y: 0, support: 'pin'},
        {id: 'N2', label: 'B', x: 6, y: h, support: 'none'},
        {id: 'N3', label: 'C', x: 12, y: 0, support: 'roller-y'},
      ],
      members: [
        {id: 'M1', label: 'A-B', startNodeId: 'N1', endNodeId: 'N2', role: 'top-chord'},
        {id: 'M2', label: 'B-C', startNodeId: 'N2', endNodeId: 'N3', role: 'top-chord'},
        {id: 'M3', label: 'A-C', startNodeId: 'N1', endNodeId: 'N3', role: 'bottom-chord'},
      ],
      loads: [{nodeId: 'N2', fxKN: 0, fyKN: -10}],
      materialId: 'steel',
      crossSectionAreaCm2: 20,
    });
    assert.equal(flatRes.status, 'singular', `Flat height ${h} m must be rejected`);
    assert.equal(flatRes.valid, false);
  }

  // Left bay X-braced + right bay unbraced: m + r = 9 + 3 = 12 = 2j, yet globally unstable mechanism
  const subBayMech = analyzeTrussStructure({
    nodes: [
      {id: 'N1', label: 'A', x: 0, y: 0, support: 'pin'},
      {id: 'N2', label: 'B', x: 4, y: 0, support: 'none'},
      {id: 'N3', label: 'C', x: 8, y: 0, support: 'roller-y'},
      {id: 'N4', label: 'D', x: 0, y: 3, support: 'none'},
      {id: 'N5', label: 'E', x: 4, y: 3, support: 'none'},
      {id: 'N6', label: 'F', x: 8, y: 3, support: 'none'},
    ],
    members: [
      {id: 'M1', label: 'A-B', startNodeId: 'N1', endNodeId: 'N2', role: 'bottom-chord'},
      {id: 'M2', label: 'B-C', startNodeId: 'N2', endNodeId: 'N3', role: 'bottom-chord'},
      {id: 'M3', label: 'D-E', startNodeId: 'N4', endNodeId: 'N5', role: 'top-chord'},
      {id: 'M4', label: 'E-F', startNodeId: 'N5', endNodeId: 'N6', role: 'top-chord'},
      {id: 'M5', label: 'A-D', startNodeId: 'N1', endNodeId: 'N4', role: 'vertical'},
      {id: 'M6', label: 'B-E', startNodeId: 'N2', endNodeId: 'N5', role: 'vertical'},
      {id: 'M7', label: 'C-F', startNodeId: 'N3', endNodeId: 'N6', role: 'vertical'},
      {id: 'M8', label: 'A-E', startNodeId: 'N1', endNodeId: 'N5', role: 'diagonal'},
      {id: 'M9', label: 'D-B', startNodeId: 'N4', endNodeId: 'N2', role: 'diagonal'},
    ],
    loads: [{nodeId: 'N2', fxKN: 0, fyKN: -20}],
    materialId: 'steel',
    crossSectionAreaCm2: 20,
  });
  assert.equal(subBayMech.status, 'singular');
  assert.equal(subBayMech.valid, false);
});

test('Stage 11.1 QA: Tiny loads, large finite loads, top-node moment uplift, and negative vertical preset loads behave accurately', () => {
  // Very small finite load (0.00005 kN = 0.05 N) is preserved rather than erased as unloaded
  const tiny = analyzePresetTruss({
    presetId: 'king-post',
    materialId: 'steel',
    crossSectionAreaCm2: 20,
    verticalLoadDownKN: 0.00005,
  }).result;
  assert.equal(tiny.status, 'solved');
  assert.equal(tiny.metrics!.safetyRating, 'safe');
  assertClose(tiny.members.find((m) => m.id === 'M5')!.axialForceKN, 0.00005, 1e-9, 'Tiny load M5');

  // Very large finite load (500,000 kN) satisfies equilibrium cleanly
  const huge = analyzePresetTruss({
    presetId: 'king-post',
    materialId: 'steel',
    crossSectionAreaCm2: 20,
    verticalLoadDownKN: 500000,
  }).result;
  assert.equal(huge.status, 'solved');
  assert.ok(huge.equilibrium?.isEquilibriumVerified);
  assert.equal(huge.metrics!.safetyRating, 'overstressed');

  // Horizontal load applied at elevated apex N4(6, 3): Fx = +24 kN -> overturning moment 24*3 = 72 kN·m -> R_1y = -6 kN, R_3y = +6 kN, R_1x = -24 kN
  const kingPost = getTrussPresetById('king-post');
  const uplift = analyzeTrussStructure({
    nodes: kingPost.nodes,
    members: kingPost.members,
    loads: [{nodeId: 'N4', fxKN: 24, fyKN: 0}],
    materialId: 'steel',
    crossSectionAreaCm2: 20,
  });
  assert.equal(uplift.status, 'solved');
  assert.ok(uplift.equilibrium?.isEquilibriumVerified);
  assertClose(uplift.reactions[0].rxKN, -24, 1e-6, 'Uplift Pin Rx');
  assertClose(uplift.reactions[0].ryKN, -6, 1e-6, 'Uplift Pin Ry (downward hold-down)');
  assertClose(uplift.reactions[1].ryKN, 6, 1e-6, 'Uplift Roller Ry');

  // Negative verticalLoadDownKN in analyzePresetTruss is rejected as invalid (never silently clamped)
  const negVertical = analyzePresetTruss({
    presetId: 'king-post',
    materialId: 'steel',
    crossSectionAreaCm2: 20,
    verticalLoadDownKN: -50,
  }).result;
  assert.equal(negVertical.status, 'invalid');
  assert.equal(negVertical.valid, false);
});
