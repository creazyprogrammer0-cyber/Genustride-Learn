import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ALL_LOGIC_GATES,
  CURATED_LOGIC_CIRCUITS,
  GATE_METADATA,
  evaluateCircuit,
  evaluateFullAdder,
  evaluateGate,
  evaluateHalfAdder,
  evaluateLogicPrediction,
  generateTruthTable,
  getCircuitById,
  sanitizeBit,
  toggleBit,
  validateBitValue,
  validateCircuit,
  verifyDeMorganIdentities,
  verifyUniversalNandConstructions,
  verifyUniversalNorConstructions,
  type Bit,
  type LogicCircuitDefinition,
  type LogicGateType,
} from './digital-logic-computing.ts';
import {
  DIGITAL_LOGIC_TIER_DESCRIPTIONS,
  DIGITAL_LOGIC_TIER_GUIDES,
  generateDigitalLogicExplanation,
} from './digital-logic-content.ts';

test('All 7 logic gates produce exact canonical truth-table outputs', () => {
  assert.deepEqual(ALL_LOGIC_GATES, [
    'AND',
    'OR',
    'NOT',
    'NAND',
    'NOR',
    'XOR',
    'XNOR',
  ]);

  // NOT gate (unary)
  assert.equal(evaluateGate('NOT', [0]), 1);
  assert.equal(evaluateGate('NOT', [1]), 0);

  const pairs: readonly (readonly [Bit, Bit])[] = [
    [0, 0],
    [0, 1],
    [1, 0],
    [1, 1],
  ];

  const expectedByGate: Record<Exclude<LogicGateType, 'NOT'>, readonly Bit[]> = {
    AND: [0, 0, 0, 1],
    OR: [0, 1, 1, 1],
    NAND: [1, 1, 1, 0],
    NOR: [1, 0, 0, 0],
    XOR: [0, 1, 1, 0],
    XNOR: [1, 0, 0, 1],
  };

  for (const [gate, expected] of Object.entries(expectedByGate) as [
    Exclude<LogicGateType, 'NOT'>,
    readonly Bit[],
  ][]) {
    const actual = pairs.map(([a, b]) => evaluateGate(gate, [a, b]));
    assert.deepEqual(actual, expected, `${gate} truth table mismatch`);
  }

  // Gate metadata arity & universal flags
  assert.equal(GATE_METADATA.NOT.arity, 1);
  assert.equal(GATE_METADATA.NAND.isUniversal, true);
  assert.equal(GATE_METADATA.NOR.isUniversal, true);
  assert.equal(GATE_METADATA.XOR.isUniversal, false);
});

test('Boolean identities, De Morgan laws, and universal NAND / NOR constructions hold exhaustively', () => {
  const deMorgan = verifyDeMorganIdentities();
  assert.equal(deMorgan.nandLawHolds, true);
  assert.equal(deMorgan.norLawHolds, true);

  const nandUniversal = verifyUniversalNandConstructions();
  assert.equal(nandUniversal.notMatches, true);
  assert.equal(nandUniversal.andMatches, true);
  assert.equal(nandUniversal.orMatches, true);

  const norUniversal = verifyUniversalNorConstructions();
  assert.equal(norUniversal.notMatches, true);
  assert.equal(norUniversal.orMatches, true);
  assert.equal(norUniversal.andMatches, true);

  // Verify NAND = NOT(AND), NOR = NOT(OR), XNOR = NOT(XOR)
  for (const a of [0, 1] as const) {
    for (const b of [0, 1] as const) {
      assert.equal(
        evaluateGate('NAND', [a, b]),
        evaluateGate('NOT', [evaluateGate('AND', [a, b])])
      );
      assert.equal(
        evaluateGate('NOR', [a, b]),
        evaluateGate('NOT', [evaluateGate('OR', [a, b])])
      );
      assert.equal(
        evaluateGate('XNOR', [a, b]),
        evaluateGate('NOT', [evaluateGate('XOR', [a, b])])
      );
    }
  }
});

test('Half Adder and Full Adder produce exact binary addition across all input combinations', () => {
  // Half Adder (all 4 combinations)
  const halfExpected: readonly [Bit, Bit, Bit, Bit, string, number][] = [
    [0, 0, 0, 0, '00', 0],
    [0, 1, 1, 0, '01', 1],
    [1, 0, 1, 0, '01', 1],
    [1, 1, 0, 1, '10', 2],
  ];

  const halfCircuit = getCircuitById('inn-half-adder');
  const halfTable = generateTruthTable(halfCircuit);
  assert.equal(halfTable.length, 4);

  halfExpected.forEach(([a, b, sum, carry, bin, dec], idx) => {
    const direct = evaluateHalfAdder(a, b);
    assert.equal(direct.sum, sum);
    assert.equal(direct.carry, carry);
    assert.equal(direct.binaryResult, bin);
    assert.equal(direct.decimalSum, dec);

    const row = halfTable[idx];
    assert.equal(row.inputs.A, a);
    assert.equal(row.inputs.B, b);
    assert.equal(row.outputs.SUM, sum);
    assert.equal(row.outputs.CARRY, carry);
    assert.equal(row.binaryOutput, bin);
    assert.equal(row.decimalValue, dec);
  });

  // Full Adder (all 8 combinations)
  const fullExpected: readonly [Bit, Bit, Bit, Bit, Bit, string, number][] = [
    [0, 0, 0, 0, 0, '00', 0],
    [0, 0, 1, 1, 0, '01', 1],
    [0, 1, 0, 1, 0, '01', 1],
    [0, 1, 1, 0, 1, '10', 2],
    [1, 0, 0, 1, 0, '01', 1],
    [1, 0, 1, 0, 1, '10', 2],
    [1, 1, 0, 0, 1, '10', 2],
    [1, 1, 1, 1, 1, '11', 3],
  ];

  const fullCircuit = getCircuitById('inn-full-adder');
  const fullTable = generateTruthTable(fullCircuit);
  assert.equal(fullTable.length, 8);

  fullExpected.forEach(([a, b, cin, sum, carry, bin, dec], idx) => {
    const direct = evaluateFullAdder(a, b, cin);
    assert.equal(direct.sum, sum);
    assert.equal(direct.carry, carry);
    assert.equal(direct.binaryResult, bin);
    assert.equal(direct.decimalSum, dec);

    const row = fullTable[idx];
    assert.equal(row.inputs.A, a);
    assert.equal(row.inputs.B, b);
    assert.equal(row.inputs.Cin, cin);
    assert.equal(row.outputs.SUM, sum);
    assert.equal(row.outputs.COUT, carry);
    assert.equal(row.binaryOutput, bin);
    assert.equal(row.decimalValue, dec);
  });
});

test('Multi-gate curated circuits evaluate accurately and verify Boolean equivalences', () => {
  // Every curated circuit must pass graph validation cleanly
  for (const circuit of CURATED_LOGIC_CIRCUITS) {
    const validation = validateCircuit(circuit);
    assert.equal(
      validation.valid,
      true,
      `Circuit ${circuit.id} failed validation: ${validation.errors.join('; ')}`
    );
    assert.equal(validation.hasCycle, false);
    assert.equal(validation.missingReferences.length, 0);
  }

  // 1) AND -> NOT chain matches NAND truth table
  const andNotTable = generateTruthTable(getCircuitById('disc-and-not-chain'));
  const nandTable = generateTruthTable(getCircuitById('disc-nand'));
  assert.deepEqual(
    andNotTable.map((r) => r.outputs.Y),
    nandTable.map((r) => r.outputs.Y)
  );

  // 2) Smart Room Alarm: (A OR B) AND (NOT C)
  const alarmCircuit = getCircuitById('disc-two-stage-alarm');
  const alarmTable = generateTruthTable(alarmCircuit);
  assert.equal(alarmTable.length, 8);
  for (const row of alarmTable) {
    const expected: Bit =
      (row.inputs.A === 1 || row.inputs.B === 1) && row.inputs.C === 0 ? 1 : 0;
    assert.equal(row.outputs.Y, expected);
  }

  // Verify step-by-step gate trace order on Smart Room Alarm
  const alarmEval = evaluateCircuit(alarmCircuit, {A: 0, B: 1, C: 0});
  assert.equal(alarmEval.valid, true);
  assert.equal(alarmEval.gateTraces.length, 3);
  assert.equal(alarmEval.gateTraces[0].gateId, 'G1');
  assert.equal(alarmEval.gateTraces[0].outputValue, 1);
  assert.equal(alarmEval.gateTraces[1].gateId, 'G2');
  assert.equal(alarmEval.gateTraces[1].outputValue, 1);
  assert.equal(alarmEval.gateTraces[2].gateId, 'G3');
  assert.equal(alarmEval.gateTraces[2].outputValue, 1);

  // 3) Universal NAND -> OR circuit matches standard OR gate across all 4 rows
  const nandOrTable = generateTruthTable(getCircuitById('inn-nand-universal-or'));
  const orTable = generateTruthTable(getCircuitById('disc-or'));
  assert.deepEqual(
    nandOrTable.map((r) => r.outputs.Y),
    orTable.map((r) => r.outputs.Y)
  );

  // 4) Circuit simplification demo: (A·B) + (A·¬B) === A for every row
  const simpTable = generateTruthTable(getCircuitById('inn-simplification-demo'));
  assert.equal(simpTable.length, 4);
  for (const row of simpTable) {
    assert.equal(row.outputs.Y, row.inputs.A);
  }
});

test('Validation catches invalid inputs, wrong gate arity, missing connections, and cycles', () => {
  // Bit helpers
  assert.equal(validateBitValue(0), 0);
  assert.equal(validateBitValue(1), 1);
  assert.equal(validateBitValue(2), null);
  assert.equal(validateBitValue(-1), null);
  assert.equal(validateBitValue(0.5), null);
  assert.equal(validateBitValue(Number.NaN), null);
  assert.equal(validateBitValue('1'), null);
  assert.equal(validateBitValue(undefined), null);
  assert.equal(sanitizeBit(1), 1);
  assert.equal(sanitizeBit(0), 0);
  assert.equal(sanitizeBit(99), 0);
  assert.equal(toggleBit(0), 1);
  assert.equal(toggleBit(1), 0);

  // Direct gate arity and invalid bit throws
  assert.throws(() => evaluateGate('NOT', [0, 1]));
  assert.throws(() => evaluateGate('AND', [1]));
  assert.throws(() => evaluateGate('OR', [2 as Bit, 0]));

  // Invalid / missing runtime input to evaluateCircuit
  const andCircuit = getCircuitById('disc-and');
  const missingRes = evaluateCircuit(andCircuit, {A: 1});
  assert.equal(missingRes.valid, false);
  assert.ok(missingRes.errors.some((e) => e.includes('Missing input')));

  const badBitRes = evaluateCircuit(andCircuit, {A: 1, B: 2});
  assert.equal(badBitRes.valid, false);
  assert.ok(badBitRes.errors.some((e) => e.includes('Invalid binary value')));

  // Missing wire reference + wrong arity
  const brokenCircuit: LogicCircuitDefinition = {
    id: 'broken-missing-ref',
    name: 'Broken',
    shortName: 'Broken',
    tier: 'discoverer',
    category: 'multi-gate',
    shortSummary: 'Test broken circuit',
    everydayAnalogy: 'Test',
    booleanExpression: 'Y = ?',
    inputs: [{id: 'A', label: 'A', shortLabel: 'A', x: 70, y: 120}],
    gates: [
      {id: 'G1', type: 'AND', label: 'Bad AND', inputs: ['A', 'GHOST'], x: 300, y: 120},
      {id: 'G2', type: 'NOT', label: 'Bad NOT', inputs: ['A', 'G1'], x: 450, y: 120},
    ],
    outputs: [{id: 'Y', label: 'Y', shortLabel: 'Y', sourceId: 'NO_SUCH_GATE', x: 600, y: 120}],
  };
  const brokenVal = validateCircuit(brokenCircuit);
  assert.equal(brokenVal.valid, false);
  assert.ok(brokenVal.missingReferences.includes('G1<-GHOST'));
  assert.ok(brokenVal.missingReferences.includes('Y<-NO_SUCH_GATE'));
  assert.ok(brokenVal.errors.some((e) => e.includes('expects 1 input')));
  assert.deepEqual(generateTruthTable(brokenCircuit), []);

  // Cycle detection: 2-node feedback loop G1 <-> G2
  const cyclicCircuit: LogicCircuitDefinition = {
    id: 'cyclic-loop',
    name: 'Cyclic Loop',
    shortName: 'Cycle',
    tier: 'innovator',
    category: 'multi-gate',
    shortSummary: 'Test cycle',
    everydayAnalogy: 'Test',
    booleanExpression: 'Cycle',
    inputs: [{id: 'A', label: 'A', shortLabel: 'A', x: 70, y: 120}],
    gates: [
      {id: 'G1', type: 'OR', label: 'G1', inputs: ['A', 'G2'], x: 260, y: 120},
      {id: 'G2', type: 'NOT', label: 'G2', inputs: ['G1'], x: 440, y: 120},
    ],
    outputs: [{id: 'Y', label: 'Y', shortLabel: 'Y', sourceId: 'G2', x: 620, y: 120}],
  };
  const cycleVal = validateCircuit(cyclicCircuit);
  assert.equal(cycleVal.valid, false);
  assert.equal(cycleVal.hasCycle, true);
  assert.deepEqual(cycleVal.cycleNodes, ['G1', 'G2']);

  // Self-loop detection: G1 -> G1
  const selfLoopCircuit: LogicCircuitDefinition = {
    ...cyclicCircuit,
    id: 'self-loop',
    gates: [{id: 'G1', type: 'NOT', label: 'Self', inputs: ['G1'], x: 300, y: 120}],
    outputs: [{id: 'Y', label: 'Y', shortLabel: 'Y', sourceId: 'G1', x: 600, y: 120}],
  };
  const selfLoopVal = validateCircuit(selfLoopCircuit);
  assert.equal(selfLoopVal.valid, false);
  assert.equal(selfLoopVal.hasCycle, true);
  assert.deepEqual(selfLoopVal.cycleNodes, ['G1']);
});

test('Evaluation is deterministic and prediction checks verify outputs accurately', () => {
  const fullAdder = getCircuitById('inn-full-adder');
  const first = evaluateCircuit(fullAdder, {A: 1, B: 0, Cin: 1});
  const second = evaluateCircuit(fullAdder, {A: 1, B: 0, Cin: 1});
  assert.deepEqual(first, second);
  assert.equal(first.binaryOutputString, '10');
  assert.equal(first.decimalOutputValue, 2);

  // Correct multi-bit prediction
  const correctPred = evaluateLogicPrediction(
    fullAdder,
    {A: 1, B: 0, Cin: 1},
    {SUM: 0, COUT: 1}
  );
  assert.equal(correctPred.valid, true);
  assert.equal(correctPred.isCorrect, true);

  // Incorrect prediction
  const wrongPred = evaluateLogicPrediction(
    fullAdder,
    {A: 1, B: 0, Cin: 1},
    {SUM: 1, COUT: 1}
  );
  assert.equal(wrongPred.valid, true);
  assert.equal(wrongPred.isCorrect, false);

  // Missing / invalid prediction bit
  const invalidPred = evaluateLogicPrediction(
    fullAdder,
    {A: 1, B: 0, Cin: 1},
    {SUM: 0}
  );
  assert.equal(invalidPred.valid, false);
  assert.equal(invalidPred.isCorrect, false);
});

test('Age-tiered guides, challenges, and Explorer plain-language constraints are consistent', () => {
  const tiers = ['explorer', 'discoverer', 'innovator'] as const;
  const booleanAlgebraSymbols = /[⊕¬∧∨·]/;

  for (const tier of tiers) {
    assert.ok(DIGITAL_LOGIC_TIER_DESCRIPTIONS[tier].length > 10);
    const guide = DIGITAL_LOGIC_TIER_GUIDES[tier];
    const defaultCircuit = getCircuitById(guide.defaultCircuitId);
    assert.equal(defaultCircuit.tier, tier);

    const evalRes = evaluateCircuit(defaultCircuit, guide.defaultInputs);
    assert.equal(evalRes.valid, true);

    const explanation = generateDigitalLogicExplanation(
      tier,
      defaultCircuit,
      evalRes
    );
    assert.ok(explanation.length > 20);

    // Pre-prediction has exactly one accurate option
    assert.equal(
      guide.prePrediction.options.filter((o) => o.isScientificallyAccurate).length,
      1
    );

    // Knowledge checks each have exactly one correct option
    assert.equal(guide.knowledgeChecks.length, 2);
    for (const kc of guide.knowledgeChecks) {
      assert.equal(kc.options.filter((o) => o.isCorrect).length, 1);
    }
  }

  // Strict Explorer requirement: zero Boolean algebra notation in Explorer tier copy & explanations
  const expGuide = DIGITAL_LOGIC_TIER_GUIDES.explorer;
  const expTexts: string[] = [
    DIGITAL_LOGIC_TIER_DESCRIPTIONS.explorer,
    expGuide.focusHeadline,
    expGuide.focusSummary,
    expGuide.prePrediction.prompt,
    ...expGuide.prePrediction.options.flatMap((o) => [o.label, o.feedback]),
    expGuide.interactivePrediction.prompt,
    expGuide.challenge.title,
    expGuide.challenge.goalText,
    expGuide.challenge.successMessage,
    ...expGuide.knowledgeChecks.flatMap((kc) => [
      kc.question,
      kc.explanation,
      ...kc.options.map((o) => o.label),
    ]),
  ];

  for (const circuitId of ['exp-and', 'exp-or', 'exp-not']) {
    const circuit = getCircuitById(circuitId);
    const table = generateTruthTable(circuit);
    for (const row of table) {
      const evalRes = evaluateCircuit(circuit, row.inputs);
      expTexts.push(generateDigitalLogicExplanation('explorer', circuit, evalRes));
    }
  }

  for (const text of expTexts) {
    assert.equal(
      booleanAlgebraSymbols.test(text),
      false,
      `Explorer text should not contain Boolean algebra symbols: "${text}"`
    );
  }

  // Verify each tier's guided challenge can be satisfied by its solution state
  const expWin = evaluateCircuit(getCircuitById('exp-and'), {A: 1, B: 1});
  assert.equal(
    DIGITAL_LOGIC_TIER_GUIDES.explorer.challenge.checkComplete('exp-and', expWin),
    true
  );

  const discWin = evaluateCircuit(getCircuitById('disc-two-stage-alarm'), {
    A: 0,
    B: 1,
    C: 0,
  });
  assert.equal(
    DIGITAL_LOGIC_TIER_GUIDES.discoverer.challenge.checkComplete(
      'disc-two-stage-alarm',
      discWin
    ),
    true
  );

  const innWin = evaluateCircuit(getCircuitById('inn-full-adder'), {
    A: 1,
    B: 1,
    Cin: 1,
  });
  assert.equal(
    DIGITAL_LOGIC_TIER_GUIDES.innovator.challenge.checkComplete(
      'inn-full-adder',
      innWin
    ),
    true
  );
});
