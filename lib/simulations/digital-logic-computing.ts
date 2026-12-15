/**
 * Genustride Learn — Digital Logic & Combinational Circuits Computation Engine
 *
 * Pure, deterministic TypeScript digital-logic engine with zero React/DOM
 * dependencies and zero dynamic string evaluation (`eval` / `Function`).
 *
 * Supports:
 * - All 7 standard Boolean logic gates: AND, OR, NOT, NAND, NOR, XOR, XNOR
 * - Directed-graph combinational circuit validation (arity, duplicate IDs,
 *   missing/dangling wire references, and topological cycle detection)
 * - Deterministic step-by-step circuit evaluation and signal tracing
 * - Complete truth-table generation in canonical binary counting order
 * - Binary addition, Half Adder, and Full Adder verification
 * - Boolean identities: De Morgan's laws and NAND / NOR universal gate constructions
 * - Curated age-tiered circuits for Explorer (8–10), Discoverer (11–13), and
 *   Innovator (14–16)
 */

import type {AgeGroupId} from '@/lib/learning-taxonomy';

export type Bit = 0 | 1;

export type LogicGateType =
  | 'AND'
  | 'OR'
  | 'NOT'
  | 'NAND'
  | 'NOR'
  | 'XOR'
  | 'XNOR';

export const ALL_LOGIC_GATES: readonly LogicGateType[] = [
  'AND',
  'OR',
  'NOT',
  'NAND',
  'NOR',
  'XOR',
  'XNOR',
];

export interface GateMetadata {
  readonly type: LogicGateType;
  readonly name: string;
  readonly shortName: string;
  readonly arity: 1 | 2;
  readonly booleanSymbol: string;
  readonly plainRule: string;
  readonly formalRule: string;
  readonly isUniversal: boolean;
}

export const GATE_METADATA: Readonly<Record<LogicGateType, GateMetadata>> = {
  AND: {
    type: 'AND',
    name: 'AND Gate',
    shortName: 'AND',
    arity: 2,
    booleanSymbol: 'A · B',
    plainRule: 'Turns ON only when both switches are ON.',
    formalRule: 'Outputs 1 if and only if both inputs equal 1.',
    isUniversal: false,
  },
  OR: {
    type: 'OR',
    name: 'OR Gate',
    shortName: 'OR',
    arity: 2,
    booleanSymbol: 'A + B',
    plainRule: 'Turns ON when at least one switch is ON.',
    formalRule: 'Outputs 1 if one or both inputs equal 1; outputs 0 only when both are 0.',
    isUniversal: false,
  },
  NOT: {
    type: 'NOT',
    name: 'NOT Gate (Inverter)',
    shortName: 'NOT',
    arity: 1,
    booleanSymbol: '¬A',
    plainRule: 'Flips the signal: ON becomes OFF, and OFF becomes ON.',
    formalRule: 'Inverts a single binary input: 0 becomes 1 and 1 becomes 0.',
    isUniversal: false,
  },
  NAND: {
    type: 'NAND',
    name: 'NAND Gate',
    shortName: 'NAND',
    arity: 2,
    booleanSymbol: '¬(A · B)',
    plainRule: 'Opposite of AND: stays ON unless both switches are ON.',
    formalRule: 'Outputs 0 only when both inputs are 1; outputs 1 for all other input pairs. Functionally complete (universal).',
    isUniversal: true,
  },
  NOR: {
    type: 'NOR',
    name: 'NOR Gate',
    shortName: 'NOR',
    arity: 2,
    booleanSymbol: '¬(A + B)',
    plainRule: 'Opposite of OR: turns ON only when both switches are OFF.',
    formalRule: 'Outputs 1 only when both inputs are 0; outputs 0 if any input is 1. Functionally complete (universal).',
    isUniversal: true,
  },
  XOR: {
    type: 'XOR',
    name: 'XOR Gate (Exclusive OR)',
    shortName: 'XOR',
    arity: 2,
    booleanSymbol: 'A ⊕ B',
    plainRule: 'Turns ON when the two switches are different (one ON, one OFF).',
    formalRule: 'Outputs 1 when inputs differ (0,1 or 1,0) and 0 when inputs match (0,0 or 1,1). Core of binary addition.',
    isUniversal: false,
  },
  XNOR: {
    type: 'XNOR',
    name: 'XNOR Gate (Equivalence)',
    shortName: 'XNOR',
    arity: 2,
    booleanSymbol: '¬(A ⊕ B)',
    plainRule: 'Turns ON when both switches match (both OFF or both ON).',
    formalRule: 'Outputs 1 when inputs are equal (0,0 or 1,1) and 0 when they differ. Acts as a 1-bit equality comparator.',
    isUniversal: false,
  },
};

export interface CircuitInputPort {
  readonly id: string;
  readonly label: string;
  readonly shortLabel: string;
  readonly everydayLabel?: string;
  readonly x: number;
  readonly y: number;
}

export interface CircuitGateNode {
  readonly id: string;
  readonly type: LogicGateType;
  readonly label: string;
  readonly inputs: readonly string[];
  readonly x: number;
  readonly y: number;
}

export interface CircuitOutputPort {
  readonly id: string;
  readonly label: string;
  readonly shortLabel: string;
  readonly everydayOnLabel?: string;
  readonly everydayOffLabel?: string;
  readonly sourceId: string;
  readonly bitRole?: 'output' | 'sum' | 'carry';
  readonly x: number;
  readonly y: number;
}

export type CircuitCategory =
  | 'single-gate'
  | 'multi-gate'
  | 'arithmetic'
  | 'universal-gate'
  | 'simplification';

export interface LogicCircuitDefinition {
  readonly id: string;
  readonly name: string;
  readonly shortName: string;
  readonly tier: AgeGroupId;
  readonly category: CircuitCategory;
  readonly shortSummary: string;
  readonly everydayAnalogy: string;
  readonly booleanExpression: string;
  readonly simplifiedExpression?: string;
  readonly simplificationNote?: string;
  readonly isArithmetic?: boolean;
  readonly inputs: readonly CircuitInputPort[];
  readonly gates: readonly CircuitGateNode[];
  readonly outputs: readonly CircuitOutputPort[];
}

export interface CircuitValidationResult {
  readonly valid: boolean;
  readonly errors: readonly string[];
  readonly topologicalOrder: readonly string[];
  readonly hasCycle: boolean;
  readonly cycleNodes: readonly string[];
  readonly missingReferences: readonly string[];
}

export interface GateEvaluationTrace {
  readonly step: number;
  readonly gateId: string;
  readonly type: LogicGateType;
  readonly label: string;
  readonly inputIds: readonly string[];
  readonly inputValues: readonly Bit[];
  readonly outputValue: Bit;
  readonly plainExplanation: string;
  readonly booleanExplanation: string;
}

export interface CircuitEvaluationResult {
  readonly valid: boolean;
  readonly errors: readonly string[];
  readonly inputValues: Readonly<Record<string, Bit>>;
  readonly wireValues: Readonly<Record<string, Bit>>;
  readonly outputValues: Readonly<Record<string, Bit>>;
  readonly gateTraces: readonly GateEvaluationTrace[];
  readonly binaryInputString: string;
  readonly binaryOutputString: string;
  readonly decimalOutputValue: number;
}

export interface TruthTableRow {
  readonly rowIndex: number;
  readonly inputs: Readonly<Record<string, Bit>>;
  readonly outputs: Readonly<Record<string, Bit>>;
  readonly binaryInput: string;
  readonly binaryOutput: string;
  readonly decimalValue: number;
}

export interface BinaryAdditionResult {
  readonly a: Bit;
  readonly b: Bit;
  readonly cin: Bit;
  readonly sum: Bit;
  readonly carry: Bit;
  readonly binaryResult: string;
  readonly decimalSum: number;
}

export interface LogicPredictionEvaluation {
  readonly valid: boolean;
  readonly isCorrect: boolean;
  readonly expectedOutputs: Readonly<Record<string, Bit>>;
  readonly predictedOutputs: Readonly<Record<string, Bit>>;
  readonly feedback: string;
}

/**
 * Strictly validates that an unknown value is a valid binary signal (0 or 1).
 * Returns null for invalid numbers (e.g., 2, -1, 0.5, NaN), strings, booleans,
 * null, or undefined.
 */
export function validateBitValue(value: unknown): Bit | null {
  if (value === 0 || value === 1) {
    return value;
  }
  return null;
}

/**
 * Coerces a binary-like value safely to a Bit (0 or 1), defaulting invalid
 * inputs to 0. Use validateBitValue when strict validation errors are needed.
 */
export function sanitizeBit(value: unknown): Bit {
  if (value === 1 || value === true) return 1;
  return 0;
}

/**
 * Flips a Bit: 0 -> 1, 1 -> 0.
 */
export function toggleBit(bit: Bit): Bit {
  return bit === 1 ? 0 : 1;
}

/**
 * Evaluates a single logic gate deterministically with strict arity and bit validation.
 */
export function evaluateGate(
  type: LogicGateType,
  inputs: readonly Bit[]
): Bit {
  const meta = GATE_METADATA[type];
  if (!meta) {
    throw new Error(`Unsupported logic gate type: ${String(type)}`);
  }

  if (inputs.length !== meta.arity) {
    throw new Error(
      `${meta.name} requires exactly ${meta.arity} input(s), received ${inputs.length}.`
    );
  }

  for (let i = 0; i < inputs.length; i += 1) {
    if (validateBitValue(inputs[i]) === null) {
      throw new Error(
        `Invalid binary signal at input index ${i}: ${String(inputs[i])}. Expected 0 or 1.`
      );
    }
  }

  if (type === 'NOT') {
    return inputs[0] === 1 ? 0 : 1;
  }

  const a = inputs[0];
  const b = inputs[1];

  switch (type) {
    case 'AND':
      return a === 1 && b === 1 ? 1 : 0;
    case 'OR':
      return a === 1 || b === 1 ? 1 : 0;
    case 'NAND':
      return a === 1 && b === 1 ? 0 : 1;
    case 'NOR':
      return a === 1 || b === 1 ? 0 : 1;
    case 'XOR':
      return a !== b ? 1 : 0;
    case 'XNOR':
      return a === b ? 1 : 0;
  }
}

/**
 * Validates a directed combinational logic circuit:
 * 1. Ensures non-empty inputs, gates, and outputs
 * 2. Ensures unique IDs across input ports and gate nodes
 * 3. Validates gate types and exact input arity (1 for NOT, 2 for binary gates)
 * 4. Checks for missing/dangling input or output source references
 * 5. Performs Kahn topological sorting to detect combinational feedback cycles
 */
export function validateCircuit(
  circuit: LogicCircuitDefinition
): CircuitValidationResult {
  const errors: string[] = [];
  const missingReferences: string[] = [];

  if (circuit.inputs.length === 0) {
    errors.push('Circuit must define at least one input switch.');
  }
  if (circuit.outputs.length === 0) {
    errors.push('Circuit must define at least one output indicator.');
  }

  const inputIds = new Set<string>();
  const gateIds = new Set<string>();
  const allSignalIds = new Set<string>();
  const gateById = new Map<string, CircuitGateNode>();

  for (const inp of circuit.inputs) {
    if (allSignalIds.has(inp.id)) {
      errors.push(`Duplicate signal ID detected: "${inp.id}".`);
    }
    inputIds.add(inp.id);
    allSignalIds.add(inp.id);
  }

  for (const gate of circuit.gates) {
    if (allSignalIds.has(gate.id)) {
      errors.push(`Duplicate signal ID detected: "${gate.id}".`);
    }
    gateIds.add(gate.id);
    allSignalIds.add(gate.id);
    gateById.set(gate.id, gate);
  }

  // Validate gate definitions & wiring references
  for (const gate of circuit.gates) {
    const meta = GATE_METADATA[gate.type];
    if (!meta) {
      errors.push(
        `Gate "${gate.id}" uses unsupported gate type "${String(gate.type)}".`
      );
      continue;
    }

    if (gate.inputs.length !== meta.arity) {
      errors.push(
        `Gate "${gate.id}" (${gate.type}) expects ${meta.arity} input(s), but has ${gate.inputs.length}.`
      );
    }

    for (const refId of gate.inputs) {
      if (!allSignalIds.has(refId)) {
        const msg = `Gate "${gate.id}" references missing signal "${refId}".`;
        errors.push(msg);
        missingReferences.push(`${gate.id}<-${refId}`);
      }
    }
  }

  // Validate output connections
  const outputIds = new Set<string>();
  for (const out of circuit.outputs) {
    if (outputIds.has(out.id)) {
      errors.push(`Duplicate output port ID detected: "${out.id}".`);
    }
    outputIds.add(out.id);

    if (!allSignalIds.has(out.sourceId)) {
      const msg = `Output "${out.id}" references missing source "${out.sourceId}".`;
      errors.push(msg);
      missingReferences.push(`${out.id}<-${out.sourceId}`);
    }
  }

  // Build deduplicated gate-to-gate dependency graph for Kahn topological sort
  // (Handles fan-out where a gate uses the same upstream signal twice, e.g. A NAND A)
  const inDegree = new Map<string, number>();
  const downstream = new Map<string, string[]>();

  for (const gate of circuit.gates) {
    inDegree.set(gate.id, 0);
    downstream.set(gate.id, []);
  }

  let hasSelfLoop = false;
  const selfLoopNodes: string[] = [];

  for (const gate of circuit.gates) {
    const uniqueUpstreamGates = new Set<string>();
    for (const refId of gate.inputs) {
      if (refId === gate.id) {
        hasSelfLoop = true;
        if (!selfLoopNodes.includes(gate.id)) {
          selfLoopNodes.push(gate.id);
        }
      }
      if (gateIds.has(refId)) {
        uniqueUpstreamGates.add(refId);
      }
    }

    inDegree.set(gate.id, uniqueUpstreamGates.size);
    for (const upstreamId of uniqueUpstreamGates) {
      downstream.get(upstreamId)?.push(gate.id);
    }
  }

  // Deterministic queue order preserving circuit gate declaration order
  const queue: string[] = [];
  for (const gate of circuit.gates) {
    if ((inDegree.get(gate.id) ?? 0) === 0) {
      queue.push(gate.id);
    }
  }

  const topologicalOrder: string[] = [];
  while (queue.length > 0) {
    const currentId = queue.shift()!;
    topologicalOrder.push(currentId);

    const dependents = downstream.get(currentId) ?? [];
    for (const nextId of dependents) {
      const remaining = (inDegree.get(nextId) ?? 0) - 1;
      inDegree.set(nextId, remaining);
      if (remaining === 0) {
        queue.push(nextId);
      }
    }
  }

  const hasCycle =
    hasSelfLoop || topologicalOrder.length < circuit.gates.length;
  const orderedSet = new Set(topologicalOrder);
  const cycleNodes = hasCycle
    ? circuit.gates
        .filter((g) => !orderedSet.has(g.id) || selfLoopNodes.includes(g.id))
        .map((g) => g.id)
    : [];

  if (hasCycle) {
    errors.push(
      `Combinational feedback cycle detected involving gate(s): ${cycleNodes.join(', ')}.`
    );
  }

  // Ensure all gates in gateById were checked
  void gateById;

  return {
    valid: errors.length === 0,
    errors,
    topologicalOrder,
    hasCycle,
    cycleNodes,
    missingReferences,
  };
}

function buildPlainGateExplanation(
  gate: CircuitGateNode,
  inputValues: readonly Bit[],
  outputValue: Bit
): string {
  const onOff = (b: Bit) => (b === 1 ? 'ON (1)' : 'OFF (0)');
  if (gate.type === 'NOT') {
    return `${gate.label} flips ${onOff(inputValues[0])} to ${onOff(outputValue)}.`;
  }
  const [a, b] = inputValues;
  switch (gate.type) {
    case 'AND':
      return outputValue === 1
        ? `${gate.label} sees both inputs ON (1, 1), so its output turns ON (1).`
        : `${gate.label} sees inputs ${a} and ${b} — not both ON — so its output stays OFF (0).`;
    case 'OR':
      return outputValue === 1
        ? `${gate.label} sees at least one ON input (${a}, ${b}), so its output turns ON (1).`
        : `${gate.label} sees both inputs OFF (0, 0), so its output stays OFF (0).`;
    case 'NAND':
      return outputValue === 1
        ? `${gate.label} sees (${a}, ${b}) — not both ON — so NAND outputs ON (1).`
        : `${gate.label} sees both inputs ON (1, 1), so NAND inverts AND and outputs OFF (0).`;
    case 'NOR':
      return outputValue === 1
        ? `${gate.label} sees both inputs OFF (0, 0), so NOR outputs ON (1).`
        : `${gate.label} sees at least one ON input (${a}, ${b}), so NOR outputs OFF (0).`;
    case 'XOR':
      return outputValue === 1
        ? `${gate.label} sees different inputs (${a}, ${b}), so XOR outputs ON (1).`
        : `${gate.label} sees matching inputs (${a}, ${b}), so XOR outputs OFF (0).`;
    case 'XNOR':
      return outputValue === 1
        ? `${gate.label} sees matching inputs (${a}, ${b}), so XNOR outputs ON (1).`
        : `${gate.label} sees different inputs (${a}, ${b}), so XNOR outputs OFF (0).`;
  }
}

function buildBooleanGateExplanation(
  gate: CircuitGateNode,
  inputValues: readonly Bit[],
  outputValue: Bit
): string {
  if (gate.type === 'NOT') {
    return `¬${inputValues[0]} = ${outputValue}`;
  }
  const [a, b] = inputValues;
  switch (gate.type) {
    case 'AND':
      return `${a} · ${b} = ${outputValue}`;
    case 'OR':
      return `${a} + ${b} = ${outputValue}`;
    case 'NAND':
      return `¬(${a} · ${b}) = ${outputValue}`;
    case 'NOR':
      return `¬(${a} + ${b}) = ${outputValue}`;
    case 'XOR':
      return `${a} ⊕ ${b} = ${outputValue}`;
    case 'XNOR':
      return `¬(${a} ⊕ ${b}) = ${outputValue}`;
  }
}

/**
 * Formats circuit outputs as an MSB-first binary string.
 * For arithmetic circuits (Half Adder / Full Adder), guarantees Carry (weight 2)
 * precedes Sum (weight 1), so 1 + 1 -> "10" (2) and 1 + 1 + 1 -> "11" (3).
 */
function formatBinaryOutputs(
  outputs: readonly CircuitOutputPort[],
  outputValues: Readonly<Record<string, Bit>>
): {binaryOutputString: string; decimalOutputValue: number} {
  const carryPort = outputs.find((o) => o.bitRole === 'carry');
  const sumPort = outputs.find((o) => o.bitRole === 'sum');

  let orderedPorts: readonly CircuitOutputPort[] = outputs;
  if (carryPort && sumPort) {
    const others = outputs.filter(
      (o) => o.id !== carryPort.id && o.id !== sumPort.id
    );
    orderedPorts = [carryPort, sumPort, ...others];
  }

  const bits = orderedPorts.map((o) => outputValues[o.id] ?? 0);
  const binaryOutputString = bits.join('');
  const decimalOutputValue =
    binaryOutputString.length > 0 ? parseInt(binaryOutputString, 2) : 0;

  return {binaryOutputString, decimalOutputValue};
}

/**
 * Evaluates a validated combinational circuit for a set of binary input values.
 * Rejects invalid circuit graphs or invalid/missing binary input values cleanly
 * without throwing.
 */
export function evaluateCircuit(
  circuit: LogicCircuitDefinition,
  rawInputs: Readonly<Record<string, unknown>>
): CircuitEvaluationResult {
  const validation = validateCircuit(circuit);
  const errors: string[] = [...validation.errors];

  const inputValues: Record<string, Bit> = {};
  for (const port of circuit.inputs) {
    if (!(port.id in rawInputs)) {
      errors.push(`Missing input value for switch "${port.id}".`);
      inputValues[port.id] = 0;
      continue;
    }
    const parsed = validateBitValue(rawInputs[port.id]);
    if (parsed === null) {
      errors.push(
        `Invalid binary value for input "${port.id}": ${String(rawInputs[port.id])}. Expected 0 or 1.`
      );
      inputValues[port.id] = 0;
    } else {
      inputValues[port.id] = parsed;
    }
  }

  if (errors.length > 0) {
    return {
      valid: false,
      errors,
      inputValues,
      wireValues: {...inputValues},
      outputValues: {},
      gateTraces: [],
      binaryInputString: circuit.inputs.map((i) => inputValues[i.id] ?? 0).join(''),
      binaryOutputString: '',
      decimalOutputValue: 0,
    };
  }

  const wireValues: Record<string, Bit> = {...inputValues};
  const gateMap = new Map<string, CircuitGateNode>(
    circuit.gates.map((g) => [g.id, g])
  );
  const gateTraces: GateEvaluationTrace[] = [];

  for (let i = 0; i < validation.topologicalOrder.length; i += 1) {
    const gateId = validation.topologicalOrder[i];
    const gate = gateMap.get(gateId)!;
    const resolvedInputs = gate.inputs.map((refId) => wireValues[refId]);
    const outBit = evaluateGate(gate.type, resolvedInputs);
    wireValues[gate.id] = outBit;

    gateTraces.push({
      step: i + 1,
      gateId: gate.id,
      type: gate.type,
      label: gate.label,
      inputIds: gate.inputs,
      inputValues: resolvedInputs,
      outputValue: outBit,
      plainExplanation: buildPlainGateExplanation(gate, resolvedInputs, outBit),
      booleanExplanation: buildBooleanGateExplanation(
        gate,
        resolvedInputs,
        outBit
      ),
    });
  }

  const outputValues: Record<string, Bit> = {};
  for (const outPort of circuit.outputs) {
    outputValues[outPort.id] = wireValues[outPort.sourceId];
  }

  const binaryInputString = circuit.inputs
    .map((port) => inputValues[port.id])
    .join('');
  const {binaryOutputString, decimalOutputValue} = formatBinaryOutputs(
    circuit.outputs,
    outputValues
  );

  return {
    valid: true,
    errors: [],
    inputValues,
    wireValues,
    outputValues,
    gateTraces,
    binaryInputString,
    binaryOutputString,
    decimalOutputValue,
  };
}

/**
 * Generates the complete deterministic truth table for any valid circuit in
 * canonical binary counting order (00..0 to 11..1).
 */
export function generateTruthTable(
  circuit: LogicCircuitDefinition
): readonly TruthTableRow[] {
  const validation = validateCircuit(circuit);
  if (!validation.valid) {
    return [];
  }

  const numInputs = circuit.inputs.length;
  const totalRows = 1 << numInputs;
  const rows: TruthTableRow[] = [];

  for (let rowIndex = 0; rowIndex < totalRows; rowIndex += 1) {
    const rowInputs: Record<string, Bit> = {};
    for (let bitIdx = 0; bitIdx < numInputs; bitIdx += 1) {
      const shift = numInputs - 1 - bitIdx;
      const bit: Bit = ((rowIndex >> shift) & 1) === 1 ? 1 : 0;
      rowInputs[circuit.inputs[bitIdx].id] = bit;
    }

    const result = evaluateCircuit(circuit, rowInputs);
    rows.push({
      rowIndex,
      inputs: result.inputValues,
      outputs: result.outputValues,
      binaryInput: result.binaryInputString,
      binaryOutput: result.binaryOutputString,
      decimalValue: result.decimalOutputValue,
    });
  }

  return rows;
}

/**
 * Pure Half Adder arithmetic: Sum = A ⊕ B, Carry = A · B.
 */
export function evaluateHalfAdder(a: Bit, b: Bit): BinaryAdditionResult {
  const sum = evaluateGate('XOR', [a, b]);
  const carry = evaluateGate('AND', [a, b]);
  const binaryResult = `${carry}${sum}`;
  return {
    a,
    b,
    cin: 0,
    sum,
    carry,
    binaryResult,
    decimalSum: a + b,
  };
}

/**
 * Pure Full Adder arithmetic:
 * Sum = (A ⊕ B) ⊕ Cin
 * Carry = (A · B) + (Cin · (A ⊕ B))
 */
export function evaluateFullAdder(
  a: Bit,
  b: Bit,
  cin: Bit
): BinaryAdditionResult {
  const xorAB = evaluateGate('XOR', [a, b]);
  const sum = evaluateGate('XOR', [xorAB, cin]);
  const andAB = evaluateGate('AND', [a, b]);
  const andCinXor = evaluateGate('AND', [xorAB, cin]);
  const carry = evaluateGate('OR', [andAB, andCinXor]);
  const binaryResult = `${carry}${sum}`;
  return {
    a,
    b,
    cin,
    sum,
    carry,
    binaryResult,
    decimalSum: a + b + cin,
  };
}

/**
 * Verifies both of De Morgan's Laws exhaustively across all 4 input pairs:
 * 1) ¬(A · B) ≡ ¬A + ¬B  (NAND equivalence)
 * 2) ¬(A + B) ≡ ¬A · ¬B  (NOR equivalence)
 */
export function verifyDeMorganIdentities(): {
  readonly nandLawHolds: boolean;
  readonly norLawHolds: boolean;
} {
  const pairs: readonly (readonly [Bit, Bit])[] = [
    [0, 0],
    [0, 1],
    [1, 0],
    [1, 1],
  ];

  let nandLawHolds = true;
  let norLawHolds = true;

  for (const [a, b] of pairs) {
    const notA = evaluateGate('NOT', [a]);
    const notB = evaluateGate('NOT', [b]);

    const lhs1 = evaluateGate('NOT', [evaluateGate('AND', [a, b])]);
    const rhs1 = evaluateGate('OR', [notA, notB]);
    if (lhs1 !== rhs1) nandLawHolds = false;

    const lhs2 = evaluateGate('NOT', [evaluateGate('OR', [a, b])]);
    const rhs2 = evaluateGate('AND', [notA, notB]);
    if (lhs2 !== rhs2) norLawHolds = false;
  }

  return {nandLawHolds, norLawHolds};
}

/**
 * Verifies that NAND alone can construct NOT, AND, and OR (functional completeness).
 */
export function verifyUniversalNandConstructions(): {
  readonly notMatches: boolean;
  readonly andMatches: boolean;
  readonly orMatches: boolean;
} {
  const bits: readonly Bit[] = [0, 1];
  let notMatches = true;
  let andMatches = true;
  let orMatches = true;

  for (const a of bits) {
    const nandNot = evaluateGate('NAND', [a, a]);
    if (nandNot !== evaluateGate('NOT', [a])) {
      notMatches = false;
    }

    for (const b of bits) {
      const nandAB = evaluateGate('NAND', [a, b]);
      const nandAnd = evaluateGate('NAND', [nandAB, nandAB]);
      if (nandAnd !== evaluateGate('AND', [a, b])) {
        andMatches = false;
      }

      const nandNotA = evaluateGate('NAND', [a, a]);
      const nandNotB = evaluateGate('NAND', [b, b]);
      const nandOr = evaluateGate('NAND', [nandNotA, nandNotB]);
      if (nandOr !== evaluateGate('OR', [a, b])) {
        orMatches = false;
      }
    }
  }

  return {notMatches, andMatches, orMatches};
}

/**
 * Verifies that NOR alone can construct NOT, OR, and AND (functional completeness).
 */
export function verifyUniversalNorConstructions(): {
  readonly notMatches: boolean;
  readonly orMatches: boolean;
  readonly andMatches: boolean;
} {
  const bits: readonly Bit[] = [0, 1];
  let notMatches = true;
  let orMatches = true;
  let andMatches = true;

  for (const a of bits) {
    const norNot = evaluateGate('NOR', [a, a]);
    if (norNot !== evaluateGate('NOT', [a])) {
      notMatches = false;
    }

    for (const b of bits) {
      const norAB = evaluateGate('NOR', [a, b]);
      const norOr = evaluateGate('NOR', [norAB, norAB]);
      if (norOr !== evaluateGate('OR', [a, b])) {
        orMatches = false;
      }

      const norNotA = evaluateGate('NOR', [a, a]);
      const norNotB = evaluateGate('NOR', [b, b]);
      const norAnd = evaluateGate('NOR', [norNotA, norNotB]);
      if (norAnd !== evaluateGate('AND', [a, b])) {
        andMatches = false;
      }
    }
  }

  return {notMatches, orMatches, andMatches};
}

/**
 * Verifies a learner's predicted circuit output(s) against the live logic engine
 * for a given test input combination.
 */
export function evaluateLogicPrediction(
  circuit: LogicCircuitDefinition,
  testInputs: Readonly<Record<string, Bit>>,
  predictedOutputs: Readonly<Record<string, unknown>>
): LogicPredictionEvaluation {
  const evaluated = evaluateCircuit(circuit, testInputs);
  if (!evaluated.valid) {
    return {
      valid: false,
      isCorrect: false,
      expectedOutputs: {},
      predictedOutputs: {},
      feedback: `Could not evaluate circuit: ${evaluated.errors.join(' ')}`,
    };
  }

  const parsedPredictions: Record<string, Bit> = {};
  for (const outPort of circuit.outputs) {
    const bit = validateBitValue(predictedOutputs[outPort.id]);
    if (bit === null) {
      return {
        valid: false,
        isCorrect: false,
        expectedOutputs: evaluated.outputValues,
        predictedOutputs: {},
        feedback: `Please choose 0 or 1 for "${outPort.label}" before checking your prediction.`,
      };
    }
    parsedPredictions[outPort.id] = bit;
  }

  const isCorrect = circuit.outputs.every(
    (outPort) => parsedPredictions[outPort.id] === evaluated.outputValues[outPort.id]
  );

  const expectedSummary = circuit.outputs
    .map((o) => `${o.shortLabel} = ${evaluated.outputValues[o.id]}`)
    .join(', ');

  const inputSummary = circuit.inputs
    .map((i) => `${i.shortLabel} = ${testInputs[i.id]}`)
    .join(', ');

  return {
    valid: true,
    isCorrect,
    expectedOutputs: evaluated.outputValues,
    predictedOutputs: parsedPredictions,
    feedback: isCorrect
      ? `Spot on! With ${inputSummary}, the circuit produces ${expectedSummary}.`
      : `Not quite yet — with ${inputSummary}, the circuit actually produces ${expectedSummary}. Trace each gate from left to right to see why.`,
  };
}

/* ============================================================================
   CURATED DIGITAL LOGIC CIRCUITS (AGE-TIERED)
   Coordinates target SVG viewBox 0 0 720 380 for clear, non-overlapping wiring.
   ============================================================================ */

export const CURATED_LOGIC_CIRCUITS: readonly LogicCircuitDefinition[] = [
  // ── EXPLORER (8–10): Everyday single-gate ON/OFF rules ────────────────────
  {
    id: 'exp-and',
    name: 'AND Gate — Two-Key Vault Door',
    shortName: 'AND Gate',
    tier: 'explorer',
    category: 'single-gate',
    shortSummary: 'The vault light turns ON only when Switch A and Switch B are both ON.',
    everydayAnalogy:
      'Like a treasure box with two locks: both keys must be turned ON at the same time to open it.',
    booleanExpression: 'Y = A · B',
    inputs: [
      {id: 'A', label: 'Switch A', shortLabel: 'A', everydayLabel: 'Key A', x: 76, y: 125},
      {id: 'B', label: 'Switch B', shortLabel: 'B', everydayLabel: 'Key B', x: 76, y: 255},
    ],
    gates: [
      {id: 'G1', type: 'AND', label: 'AND', inputs: ['A', 'B'], x: 345, y: 190},
    ],
    outputs: [
      {
        id: 'Y',
        label: 'Vault Light',
        shortLabel: 'Light',
        everydayOnLabel: 'Vault Open (1)',
        everydayOffLabel: 'Vault Locked (0)',
        sourceId: 'G1',
        bitRole: 'output',
        x: 634,
        y: 190,
      },
    ],
  },
  {
    id: 'exp-or',
    name: 'OR Gate — Two-Button Hallway Lamp',
    shortName: 'OR Gate',
    tier: 'explorer',
    category: 'single-gate',
    shortSummary: 'The hallway lamp turns ON if Switch A, Switch B, or both are ON.',
    everydayAnalogy:
      'Like a hallway with a light button at each end: pressing either button turns the lamp ON.',
    booleanExpression: 'Y = A + B',
    inputs: [
      {id: 'A', label: 'Switch A', shortLabel: 'A', everydayLabel: 'Front Button', x: 76, y: 125},
      {id: 'B', label: 'Switch B', shortLabel: 'B', everydayLabel: 'Back Button', x: 76, y: 255},
    ],
    gates: [
      {id: 'G1', type: 'OR', label: 'OR', inputs: ['A', 'B'], x: 345, y: 190},
    ],
    outputs: [
      {
        id: 'Y',
        label: 'Hallway Lamp',
        shortLabel: 'Lamp',
        everydayOnLabel: 'Lamp ON (1)',
        everydayOffLabel: 'Lamp OFF (0)',
        sourceId: 'G1',
        bitRole: 'output',
        x: 634,
        y: 190,
      },
    ],
  },
  {
    id: 'exp-not',
    name: 'NOT Gate — Automatic Night-Light',
    shortName: 'NOT Gate',
    tier: 'explorer',
    category: 'single-gate',
    shortSummary: 'Flips the signal: when sunlight is OFF (0), the night-light turns ON (1).',
    everydayAnalogy:
      'Like a streetlamp sensor: when daytime sunlight is ON, the lamp stays OFF; when sunlight turns OFF, the lamp turns ON.',
    booleanExpression: 'Y = ¬A',
    inputs: [
      {id: 'A', label: 'Sunlight Sensor', shortLabel: 'A', everydayLabel: 'Sunlight', x: 76, y: 190},
    ],
    gates: [
      {id: 'G1', type: 'NOT', label: 'NOT', inputs: ['A'], x: 345, y: 190},
    ],
    outputs: [
      {
        id: 'Y',
        label: 'Night-Light',
        shortLabel: 'Light',
        everydayOnLabel: 'Lamp ON (1)',
        everydayOffLabel: 'Lamp OFF (0)',
        sourceId: 'G1',
        bitRole: 'output',
        x: 634,
        y: 190,
      },
    ],
  },

  // ── DISCOVERER (11–13): 6 gates + truth tables + multi-gate signal chains ──
  {
    id: 'disc-and',
    name: 'AND Gate',
    shortName: 'AND',
    tier: 'discoverer',
    category: 'single-gate',
    shortSummary: 'Outputs 1 only when both A and B are 1.',
    everydayAnalogy: 'A two-hand safety press that runs only when both buttons are held.',
    booleanExpression: 'Y = A AND B',
    inputs: [
      {id: 'A', label: 'Input A', shortLabel: 'A', x: 76, y: 125},
      {id: 'B', label: 'Input B', shortLabel: 'B', x: 76, y: 255},
    ],
    gates: [
      {id: 'G1', type: 'AND', label: 'AND', inputs: ['A', 'B'], x: 345, y: 190},
    ],
    outputs: [
      {id: 'Y', label: 'Output Y', shortLabel: 'Y', sourceId: 'G1', bitRole: 'output', x: 634, y: 190},
    ],
  },
  {
    id: 'disc-or',
    name: 'OR Gate',
    shortName: 'OR',
    tier: 'discoverer',
    category: 'single-gate',
    shortSummary: 'Outputs 1 whenever A is 1, B is 1, or both are 1.',
    everydayAnalogy: 'A smoke detector system that alerts if either kitchen or hallway detects smoke.',
    booleanExpression: 'Y = A OR B',
    inputs: [
      {id: 'A', label: 'Input A', shortLabel: 'A', x: 76, y: 125},
      {id: 'B', label: 'Input B', shortLabel: 'B', x: 76, y: 255},
    ],
    gates: [
      {id: 'G1', type: 'OR', label: 'OR', inputs: ['A', 'B'], x: 345, y: 190},
    ],
    outputs: [
      {id: 'Y', label: 'Output Y', shortLabel: 'Y', sourceId: 'G1', bitRole: 'output', x: 634, y: 190},
    ],
  },
  {
    id: 'disc-not',
    name: 'NOT Gate (Inverter)',
    shortName: 'NOT',
    tier: 'discoverer',
    category: 'single-gate',
    shortSummary: 'Inverts a single signal from 0 to 1 or 1 to 0.',
    everydayAnalogy: 'An automatic backup power switch that activates only when grid power drops to 0.',
    booleanExpression: 'Y = NOT A',
    inputs: [
      {id: 'A', label: 'Input A', shortLabel: 'A', x: 76, y: 190},
    ],
    gates: [
      {id: 'G1', type: 'NOT', label: 'NOT', inputs: ['A'], x: 345, y: 190},
    ],
    outputs: [
      {id: 'Y', label: 'Output Y', shortLabel: 'Y', sourceId: 'G1', bitRole: 'output', x: 634, y: 190},
    ],
  },
  {
    id: 'disc-nand',
    name: 'NAND Gate',
    shortName: 'NAND',
    tier: 'discoverer',
    category: 'single-gate',
    shortSummary: 'Outputs 0 only when both inputs are 1; outputs 1 in all other cases.',
    everydayAnalogy: 'A cooling pump that stays ON unless both temperature sensors confirm it is already cool.',
    booleanExpression: 'Y = NOT (A AND B)',
    inputs: [
      {id: 'A', label: 'Input A', shortLabel: 'A', x: 76, y: 125},
      {id: 'B', label: 'Input B', shortLabel: 'B', x: 76, y: 255},
    ],
    gates: [
      {id: 'G1', type: 'NAND', label: 'NAND', inputs: ['A', 'B'], x: 345, y: 190},
    ],
    outputs: [
      {id: 'Y', label: 'Output Y', shortLabel: 'Y', sourceId: 'G1', bitRole: 'output', x: 634, y: 190},
    ],
  },
  {
    id: 'disc-nor',
    name: 'NOR Gate',
    shortName: 'NOR',
    tier: 'discoverer',
    category: 'single-gate',
    shortSummary: 'Outputs 1 only when both A and B are 0.',
    everydayAnalogy: 'An "All Clear" indicator light that turns ON only when neither warning sensor is active.',
    booleanExpression: 'Y = NOT (A OR B)',
    inputs: [
      {id: 'A', label: 'Input A', shortLabel: 'A', x: 76, y: 125},
      {id: 'B', label: 'Input B', shortLabel: 'B', x: 76, y: 255},
    ],
    gates: [
      {id: 'G1', type: 'NOR', label: 'NOR', inputs: ['A', 'B'], x: 345, y: 190},
    ],
    outputs: [
      {id: 'Y', label: 'Output Y', shortLabel: 'Y', sourceId: 'G1', bitRole: 'output', x: 634, y: 190},
    ],
  },
  {
    id: 'disc-xor',
    name: 'XOR Gate (Exclusive OR)',
    shortName: 'XOR',
    tier: 'discoverer',
    category: 'single-gate',
    shortSummary: 'Outputs 1 when inputs are different (one is 1 and the other is 0).',
    everydayAnalogy: 'A staircase light controlled by upstairs and downstairs switches: flipping either switch changes the light.',
    booleanExpression: 'Y = A XOR B',
    inputs: [
      {id: 'A', label: 'Input A', shortLabel: 'A', x: 76, y: 125},
      {id: 'B', label: 'Input B', shortLabel: 'B', x: 76, y: 255},
    ],
    gates: [
      {id: 'G1', type: 'XOR', label: 'XOR', inputs: ['A', 'B'], x: 345, y: 190},
    ],
    outputs: [
      {id: 'Y', label: 'Output Y', shortLabel: 'Y', sourceId: 'G1', bitRole: 'output', x: 634, y: 190},
    ],
  },
  {
    id: 'disc-and-not-chain',
    name: 'Two-Gate Chain: AND → NOT',
    shortName: 'AND → NOT',
    tier: 'discoverer',
    category: 'multi-gate',
    shortSummary: 'Watch one gate feed another: an AND gate followed by a NOT gate produces the exact same truth table as NAND.',
    everydayAnalogy: 'A two-step decision: first check if both switches are ON, then invert the signal.',
    booleanExpression: 'Y = NOT (A AND B)',
    inputs: [
      {id: 'A', label: 'Input A', shortLabel: 'A', x: 76, y: 125},
      {id: 'B', label: 'Input B', shortLabel: 'B', x: 76, y: 255},
    ],
    gates: [
      {id: 'G1', type: 'AND', label: 'Stage 1: AND', inputs: ['A', 'B'], x: 265, y: 190},
      {id: 'G2', type: 'NOT', label: 'Stage 2: NOT', inputs: ['G1'], x: 455, y: 190},
    ],
    outputs: [
      {id: 'Y', label: 'Output Y', shortLabel: 'Y', sourceId: 'G2', bitRole: 'output', x: 634, y: 190},
    ],
  },
  {
    id: 'disc-two-stage-alarm',
    name: 'Multi-Gate Circuit: Smart Room Alarm',
    shortName: 'Smart Alarm',
    tier: 'discoverer',
    category: 'multi-gate',
    shortSummary: 'Triggers the alarm if Window (A) OR Door (B) opens, AND the Disable switch (C) is OFF.',
    everydayAnalogy: 'A real security panel combining two entry sensors with an override switch.',
    booleanExpression: 'Alarm = (A OR B) AND (NOT C)',
    inputs: [
      {id: 'A', label: 'Window A', shortLabel: 'A', everydayLabel: 'Window', x: 76, y: 95},
      {id: 'B', label: 'Door B', shortLabel: 'B', everydayLabel: 'Door', x: 76, y: 190},
      {id: 'C', label: 'Disable C', shortLabel: 'C', everydayLabel: 'Disable', x: 76, y: 290},
    ],
    gates: [
      {id: 'G1', type: 'OR', label: 'Entry OR', inputs: ['A', 'B'], x: 265, y: 140},
      {id: 'G2', type: 'NOT', label: 'Enable NOT', inputs: ['C'], x: 265, y: 290},
      {id: 'G3', type: 'AND', label: 'Trigger AND', inputs: ['G1', 'G2'], x: 460, y: 210},
    ],
    outputs: [
      {
        id: 'Y',
        label: 'Alarm',
        shortLabel: 'Alarm',
        everydayOnLabel: 'Alarm Active (1)',
        everydayOffLabel: 'Silent (0)',
        sourceId: 'G3',
        bitRole: 'output',
        x: 634,
        y: 210,
      },
    ],
  },

  // ── INNOVATOR (14–16): Boolean algebra, universal gates, binary adders ────
  {
    id: 'inn-half-adder',
    name: 'Half Adder (Binary Addition: A + B)',
    shortName: 'Half Adder',
    tier: 'innovator',
    category: 'arithmetic',
    shortSummary: 'Adds two 1-bit binary numbers using XOR for the Sum bit (2⁰) and AND for the Carry bit (2¹).',
    everydayAnalogy: 'The fundamental 2-gate arithmetic block inside every CPU ALU that turns logic gates into addition.',
    booleanExpression: 'Sum = A ⊕ B,  Carry = A · B',
    isArithmetic: true,
    inputs: [
      {id: 'A', label: 'Bit A', shortLabel: 'A', x: 76, y: 125},
      {id: 'B', label: 'Bit B', shortLabel: 'B', x: 76, y: 255},
    ],
    gates: [
      {id: 'G_SUM', type: 'XOR', label: 'Sum XOR', inputs: ['A', 'B'], x: 345, y: 125},
      {id: 'G_CARRY', type: 'AND', label: 'Carry AND', inputs: ['A', 'B'], x: 345, y: 255},
    ],
    outputs: [
      {id: 'SUM', label: 'Sum (1s)', shortLabel: 'S', sourceId: 'G_SUM', bitRole: 'sum', x: 634, y: 125},
      {id: 'CARRY', label: 'Carry (2s)', shortLabel: 'C', sourceId: 'G_CARRY', bitRole: 'carry', x: 634, y: 255},
    ],
  },
  {
    id: 'inn-full-adder',
    name: 'Full Adder (A + B + Carry-In)',
    shortName: 'Full Adder',
    tier: 'innovator',
    category: 'arithmetic',
    shortSummary: 'Combines two Half Adders and an OR gate to add three bits (A + B + Cin) into a 2-bit binary result (Cout, Sum).',
    everydayAnalogy: 'Chained side by side, 64 Full Adders form the ripple-carry arithmetic core of a 64-bit processor.',
    booleanExpression: 'Sum = (A ⊕ B) ⊕ Cin,  Cout = (A · B) + (Cin · (A ⊕ B))',
    isArithmetic: true,
    inputs: [
      {id: 'A', label: 'Bit A', shortLabel: 'A', x: 72, y: 90},
      {id: 'B', label: 'Bit B', shortLabel: 'B', x: 72, y: 190},
      {id: 'Cin', label: 'Carry In', shortLabel: 'Cin', x: 72, y: 295},
    ],
    gates: [
      {id: 'G1', type: 'XOR', label: 'Half Sum', inputs: ['A', 'B'], x: 228, y: 125},
      {id: 'G2', type: 'AND', label: 'Gen Carry', inputs: ['A', 'B'], x: 228, y: 225},
      {id: 'G3', type: 'XOR', label: 'Final Sum', inputs: ['G1', 'Cin'], x: 390, y: 95},
      {id: 'G4', type: 'AND', label: 'Prop Carry', inputs: ['G1', 'Cin'], x: 390, y: 295},
      {id: 'G5', type: 'OR', label: 'Carry Out', inputs: ['G2', 'G4'], x: 516, y: 255},
    ],
    outputs: [
      {id: 'SUM', label: 'Sum (2⁰)', shortLabel: 'Sum', sourceId: 'G3', bitRole: 'sum', x: 640, y: 95},
      {id: 'COUT', label: 'Carry Out (2¹)', shortLabel: 'Cout', sourceId: 'G5', bitRole: 'carry', x: 640, y: 255},
    ],
  },
  {
    id: 'inn-nand-universal-or',
    name: 'Universal NAND → OR (De Morgan’s Law)',
    shortName: 'NAND → OR',
    tier: 'innovator',
    category: 'universal-gate',
    shortSummary: 'Builds an OR gate purely from three NAND gates by applying De Morgan’s theorem: ¬(¬A · ¬B) = A + B.',
    everydayAnalogy: 'Chip foundries use universal NAND cells to fabricate entire processors from a single repeating transistor layout.',
    booleanExpression: 'Y = ¬(¬(A · A) · ¬(B · B)) = ¬(¬A · ¬B)',
    simplifiedExpression: 'Y = A + B',
    simplificationNote:
      'By De Morgan’s Law, inverting both inputs with tied-input NAND gates and feeding them into a third NAND gate yields an exact OR gate.',
    inputs: [
      {id: 'A', label: 'Input A', shortLabel: 'A', x: 76, y: 125},
      {id: 'B', label: 'Input B', shortLabel: 'B', x: 76, y: 255},
    ],
    gates: [
      {id: 'G1', type: 'NAND', label: '¬A (NAND)', inputs: ['A', 'A'], x: 265, y: 125},
      {id: 'G2', type: 'NAND', label: '¬B (NAND)', inputs: ['B', 'B'], x: 265, y: 255},
      {id: 'G3', type: 'NAND', label: 'De Morgan NAND', inputs: ['G1', 'G2'], x: 460, y: 190},
    ],
    outputs: [
      {id: 'Y', label: 'Output Y', shortLabel: 'Y', sourceId: 'G3', bitRole: 'output', x: 634, y: 190},
    ],
  },
  {
    id: 'inn-xnor',
    name: 'XNOR Gate — 1-Bit Equality Comparator',
    shortName: 'XNOR',
    tier: 'innovator',
    category: 'single-gate',
    shortSummary: 'Outputs 1 when A and B carry identical bits (0=0 or 1=1), forming the core of digital address and equality comparators.',
    everydayAnalogy: 'Used in CPU branch instructions and cache tag matchers to check whether two binary values are equal.',
    booleanExpression: 'Y = ¬(A ⊕ B) = (A · B) + (¬A · ¬B)',
    inputs: [
      {id: 'A', label: 'Bit A', shortLabel: 'A', x: 76, y: 125},
      {id: 'B', label: 'Bit B', shortLabel: 'B', x: 76, y: 255},
    ],
    gates: [
      {id: 'G1', type: 'XNOR', label: 'XNOR', inputs: ['A', 'B'], x: 345, y: 190},
    ],
    outputs: [
      {id: 'Y', label: 'Equal (A = B)', shortLabel: 'Eq', sourceId: 'G1', bitRole: 'output', x: 634, y: 190},
    ],
  },
  {
    id: 'inn-simplification-demo',
    name: 'Boolean Simplification: (A·B) + (A·¬B)',
    shortName: 'Simplification',
    tier: 'innovator',
    category: 'simplification',
    shortSummary: 'Uses 4 gates to compute (A · B) + (A · ¬B), yet factoring A · (B + ¬B) = A · 1 proves the entire circuit simplifies to just wire A.',
    everydayAnalogy: 'Logic synthesis tools automatically apply Boolean algebra identities to eliminate redundant gates, cutting chip area and power.',
    booleanExpression: 'Y = (A · B) + (A · ¬B)',
    simplifiedExpression: 'Y = A  (saves 4 logic gates!)',
    simplificationNote:
      'Factor out A: A · (B + ¬B). Since B + ¬B is always 1 (complement law), A · 1 = A (identity law). Notice in the truth table that Y always matches A regardless of B.',
    inputs: [
      {id: 'A', label: 'Input A', shortLabel: 'A', x: 72, y: 120},
      {id: 'B', label: 'Input B', shortLabel: 'B', x: 72, y: 260},
    ],
    gates: [
      {id: 'G1', type: 'NOT', label: 'Invert B', inputs: ['B'], x: 222, y: 278},
      {id: 'G2', type: 'AND', label: 'A · B', inputs: ['A', 'B'], x: 355, y: 125},
      {id: 'G3', type: 'AND', label: 'A · ¬B', inputs: ['A', 'G1'], x: 355, y: 255},
      {id: 'G4', type: 'OR', label: 'Combine OR', inputs: ['G2', 'G3'], x: 500, y: 190},
    ],
    outputs: [
      {id: 'Y', label: 'Output Y', shortLabel: 'Y', sourceId: 'G4', bitRole: 'output', x: 638, y: 190},
    ],
  },
];

export function getCircuitById(id: string): LogicCircuitDefinition {
  return (
    CURATED_LOGIC_CIRCUITS.find((c) => c.id === id) ?? CURATED_LOGIC_CIRCUITS[0]
  );
}

export function getCircuitsForTier(
  tier: AgeGroupId
): readonly LogicCircuitDefinition[] {
  return CURATED_LOGIC_CIRCUITS.filter((c) => c.tier === tier);
}

export function buildDefaultInputsForCircuit(
  circuit: LogicCircuitDefinition,
  overrides?: Readonly<Record<string, Bit>>
): Record<string, Bit> {
  const result: Record<string, Bit> = {};
  for (const inp of circuit.inputs) {
    result[inp.id] = overrides?.[inp.id] ?? 0;
  }
  return result;
}
