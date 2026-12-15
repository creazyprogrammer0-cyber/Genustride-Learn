/**
 * Genustride Learn — Digital Logic & Circuits Age-Tiered Educational Content
 *
 * Supplies learning-level descriptions, pre-experiment conceptual predictions,
 * interactive output-prediction challenges, guided hands-on missions,
 * unscored self-check questions, and live circuit explanations for:
 *   - Explorer (8–10): Everyday ON/OFF switches, 1 and 0 signals, AND/OR/NOT (zero Boolean algebra)
 *   - Discoverer (11–13): AND/OR/NOT/NAND/NOR/XOR, truth tables, multi-gate signal flow
 *   - Innovator (14–16): Boolean expressions, De Morgan's laws, universal NAND/NOR,
 *     Half Adder, Full Adder, binary addition, and circuit simplification
 */

import type {AgeGroupId} from '@/lib/learning-taxonomy';
import type {
  SimulationKnowledgeCheck,
  SimulationPredictionOption,
} from '@/components/simulations/simulation-primitives';
import {
  type Bit,
  type CircuitEvaluationResult,
  type LogicCircuitDefinition,
} from '@/lib/simulations/digital-logic-computing';

export const DIGITAL_LOGIC_TIER_DESCRIPTIONS: Record<AgeGroupId, string> = {
  explorer: 'ON/OFF switches (1 & 0), AND, OR & NOT rules',
  discoverer: 'Truth tables, NAND/NOR/XOR & multi-gate circuits',
  innovator: 'Boolean algebra, universal NAND & binary adders',
};

export interface DigitalLogicChallenge {
  readonly id: string;
  readonly title: string;
  readonly goalText: string;
  readonly hint: string;
  readonly requiredCircuitId: string;
  readonly checkComplete: (
    circuitId: string,
    evaluation: CircuitEvaluationResult
  ) => boolean;
  readonly successMessage: string;
}

export interface InteractivePredictionPrompt {
  readonly circuitId: string;
  readonly prompt: string;
  readonly testInputs: Readonly<Record<string, Bit>>;
  readonly hint: string;
}

export interface DigitalLogicTierGuide {
  readonly tier: AgeGroupId;
  readonly defaultCircuitId: string;
  readonly defaultInputs: Readonly<Record<string, Bit>>;
  readonly focusHeadline: string;
  readonly focusSummary: string;
  readonly prePrediction: {
    readonly prompt: string;
    readonly subtitle: string;
    readonly options: readonly SimulationPredictionOption[];
  };
  readonly interactivePrediction: InteractivePredictionPrompt;
  readonly challenge: DigitalLogicChallenge;
  readonly knowledgeChecks: readonly SimulationKnowledgeCheck[];
}

export const DIGITAL_LOGIC_TIER_GUIDES: Readonly<
  Record<AgeGroupId, DigitalLogicTierGuide>
> = {
  explorer: {
    tier: 'explorer',
    defaultCircuitId: 'exp-and',
    defaultInputs: {A: 1, B: 0},
    focusHeadline: 'ON and OFF Switches Make Smart Decisions',
    focusSummary:
      'Computers talk using just two signals: 1 means ON, and 0 means OFF. Flip the big switches below and watch how AND, OR, and NOT gates decide whether the output light turns ON or stays OFF.',
    prePrediction: {
      prompt:
        'A treasure vault uses an AND gate with two keys (Switch A and Switch B). Switch A is ON (1), and Switch B is OFF (0). What happens to the vault light?',
      subtitle: 'Pick your guess, then test the switches on the circuit board',
      options: [
        {
          id: 'exp-pred-off',
          label: 'The vault light stays OFF (0) because both keys must be ON.',
          isScientificallyAccurate: true,
          feedback:
            'Exactly right! An AND gate is strict — it turns the light ON (1) only when Switch A AND Switch B are both ON (1).',
        },
        {
          id: 'exp-pred-on',
          label: 'The vault light turns ON (1) because one key is enough.',
          isScientificallyAccurate: false,
          feedback:
            'That describes an OR gate! With an AND gate, one switch alone is not enough — test both switches below to see the difference.',
        },
        {
          id: 'exp-pred-half',
          label: 'The vault light glows dimly at half brightness.',
          isScientificallyAccurate: false,
          feedback:
            'Digital circuits only use two clean states: completely ON (1) or completely OFF (0). Flip the switches to check!',
        },
      ],
    },
    interactivePrediction: {
      circuitId: 'exp-and',
      prompt:
        'Before flipping Switch B on the board: if Switch A is ON (1) and Switch B is ON (1) on the AND gate, will the Vault Light be OFF (0) or ON (1)?',
      testInputs: {A: 1, B: 1},
      hint: 'Remember the AND rule: both keys turned ON unlocks the vault light.',
    },
    challenge: {
      id: 'exp-unlock-vault',
      title: 'Explorer Mission: Unlock the Two-Key Vault',
      goalText:
        'Choose the AND Gate (Two-Key Vault Door) and set the switches so the Vault Light turns ON (1).',
      hint: 'Turn both Key A and Key B to ON (1).',
      requiredCircuitId: 'exp-and',
      checkComplete: (circuitId, evaluation) =>
        circuitId === 'exp-and' &&
        evaluation.valid &&
        evaluation.outputValues.Y === 1,
      successMessage:
        'Vault unlocked! When Switch A is 1 AND Switch B is 1, both active signals reach the AND gate and turn the light ON (1).',
    },
    knowledgeChecks: [
      {
        id: 'exp-kc-1',
        question:
          'You want a hallway lamp to turn ON when you press the front button, the back button, or both. Which gate fits best?',
        options: [
          {id: 'a', label: 'AND Gate', isCorrect: false},
          {id: 'b', label: 'OR Gate', isCorrect: true},
          {id: 'c', label: 'NOT Gate', isCorrect: false},
        ],
        explanation:
          'An OR gate turns the output ON (1) whenever at least one input switch is ON (1).',
      },
      {
        id: 'exp-kc-2',
        question:
          'A sunlight sensor sends ON (1) into a NOT gate. What signal comes out of the NOT gate?',
        options: [
          {id: 'a', label: 'OFF (0)', isCorrect: true},
          {id: 'b', label: 'ON (1)', isCorrect: false},
          {id: 'c', label: 'It stays stuck halfway', isCorrect: false},
        ],
        explanation:
          'A NOT gate always flips the signal to its opposite: ON (1) becomes OFF (0), and OFF (0) becomes ON (1).',
      },
    ],
  },

  discoverer: {
    tier: 'discoverer',
    defaultCircuitId: 'disc-two-stage-alarm',
    defaultInputs: {A: 1, B: 0, C: 0},
    focusHeadline: 'Truth Tables & Multi-Gate Signal Flow',
    focusSummary:
      'Explore all six core gates (AND, OR, NOT, NAND, NOR, XOR) and multi-gate circuits where one gate’s output feeds the next gate’s input. Click any row of the live truth table to test its exact signal path.',
    prePrediction: {
      prompt:
        'In the Smart Room Alarm circuit — (Window A OR Door B) AND (NOT Disable C) — suppose the Door opens (B = 1), the Window is closed (A = 0), and the Disable switch is ON (C = 1). Will the Alarm sound?',
      subtitle: 'Predict first, then trace each gate in the circuit below',
      options: [
        {
          id: 'disc-pred-off',
          label: 'No (0) — NOT C turns 1 into 0, which blocks the final AND gate.',
          isScientificallyAccurate: true,
          feedback:
            'Great signal tracing! Even though (A OR B) outputs 1, the NOT gate flips C = 1 into 0, so the final AND gate receives (1, 0) and outputs 0.',
        },
        {
          id: 'disc-pred-on',
          label: 'Yes (1) — whenever Door B opens, the alarm always turns ON.',
          isScientificallyAccurate: false,
          feedback:
            'Look at Stage 2: the OR gate feeds into an AND gate with (NOT C). When Disable C is 1, NOT C becomes 0 and shuts off the alarm.',
        },
        {
          id: 'disc-pred-both',
          label: 'Only if both Window A and Door B are open at the same time.',
          isScientificallyAccurate: false,
          feedback:
            'Stage 1 is an OR gate, so either sensor alone sends 1 forward — the real blocker here is Disable switch C = 1.',
        },
      ],
    },
    interactivePrediction: {
      circuitId: 'disc-two-stage-alarm',
      prompt:
        'Test your gate tracing on the Smart Room Alarm: with Window A = 0, Door B = 1, and Disable C = 0, predict the Alarm output (0 or 1).',
      testInputs: {A: 0, B: 1, C: 0},
      hint: 'First compute G1 = (0 OR 1), then G2 = (NOT 0), then G3 = (G1 AND G2).',
    },
    challenge: {
      id: 'disc-trigger-alarm-door-only',
      title: 'Discoverer Mission: Trigger Alarm via Door Only',
      goalText:
        'In the Smart Room Alarm circuit, leave Window A closed (0) and make the Alarm output 1 using only the Door and Disable switches.',
      hint: 'Set Window A = 0, Door B = 1, and make sure Disable C = 0 so NOT C outputs 1.',
      requiredCircuitId: 'disc-two-stage-alarm',
      checkComplete: (circuitId, evaluation) =>
        circuitId === 'disc-two-stage-alarm' &&
        evaluation.valid &&
        evaluation.inputValues.A === 0 &&
        evaluation.inputValues.B === 1 &&
        evaluation.inputValues.C === 0 &&
        evaluation.outputValues.Y === 1,
      successMessage:
        'Mission complete! Window (0) OR Door (1) outputs 1, NOT Disable (0) outputs 1, and 1 AND 1 triggers the Alarm (1).',
    },
    knowledgeChecks: [
      {
        id: 'disc-kc-1',
        question:
          'When does a 2-input XOR gate output 1, and how does it differ from a regular OR gate?',
        options: [
          {
            id: 'a',
            label: 'XOR outputs 1 only when inputs differ; when both are 1, OR outputs 1 but XOR outputs 0.',
            isCorrect: true,
          },
          {
            id: 'b',
            label: 'XOR outputs 1 only when both inputs are 1.',
            isCorrect: false,
          },
          {
            id: 'c',
            label: 'XOR and OR have identical truth tables.',
            isCorrect: false,
          },
        ],
        explanation:
          'Exclusive OR (XOR) outputs 1 for (0, 1) and (1, 0), but outputs 0 for (1, 1) where standard OR outputs 1.',
      },
      {
        id: 'disc-kc-2',
        question:
          'You connect the output of an AND gate directly into a NOT gate. Which single gate has the exact same truth table?',
        options: [
          {id: 'a', label: 'NOR Gate', isCorrect: false},
          {id: 'b', label: 'NAND Gate', isCorrect: true},
          {id: 'c', label: 'XOR Gate', isCorrect: false},
        ],
        explanation:
          'NAND literally stands for NOT-AND: inverting the output of an AND gate produces 0 only when both inputs are 1.',
      },
    ],
  },

  innovator: {
    tier: 'innovator',
    defaultCircuitId: 'inn-full-adder',
    defaultInputs: {A: 1, B: 1, Cin: 0},
    focusHeadline: 'Boolean Algebra, Universal Gates & Binary Adders',
    focusSummary:
      'Analyze combinational circuits with Boolean expressions, trace Half Adders and Full Adders that perform binary arithmetic (A + B + Cin = Carry, Sum), verify De Morgan’s universal NAND construction, and compare unsimplified vs. simplified logic.',
    prePrediction: {
      prompt:
        'In a 1-bit Full Adder, you set A = 1, B = 1, and Carry-In (Cin) = 1. What 2-bit binary output (Cout, Sum) must the circuit produce?',
      subtitle: 'Apply binary addition (1 + 1 + 1), then verify with the step-by-step signal tracer',
      options: [
        {
          id: 'inn-pred-11',
          label: 'Cout = 1, Sum = 1 (binary 11₂ = decimal 3)',
          isScientificallyAccurate: true,
          feedback:
            'Correct! In base-2, 1 + 1 + 1 = 3 = (1 × 2¹) + (1 × 2⁰), so Carry-Out = 1 and Sum = 1.',
        },
        {
          id: 'inn-pred-10',
          label: 'Cout = 1, Sum = 0 (binary 10₂ = decimal 2)',
          isScientificallyAccurate: false,
          feedback:
            '10₂ is the result of 1 + 1 + 0 (two 1s). Adding a third 1 (Cin = 1) raises the Sum bit to 1 as well: 11₂ = 3.',
        },
        {
          id: 'inn-pred-01',
          label: 'Cout = 0, Sum = 1 (binary 01₂ = decimal 1)',
          isScientificallyAccurate: false,
          feedback:
            'When two or more inputs are 1, the carry logic (A·B) + (Cin·(A⊕B)) asserts Cout = 1.',
        },
      ],
    },
    interactivePrediction: {
      circuitId: 'inn-full-adder',
      prompt:
        'Full Adder quantitative check: with A = 1, B = 0, and Cin = 1, predict both Sum (2⁰) and Carry Out (2¹) before checking the live circuit.',
      testInputs: {A: 1, B: 0, Cin: 1},
      hint: '1 + 0 + 1 = 2 in decimal. Write 2 as a 2-bit binary number (Cout Sum).',
    },
    challenge: {
      id: 'inn-full-adder-max',
      title: 'Innovator Mission: Produce Binary 11₂ (Decimal 3) on the Full Adder',
      goalText:
        'Select the Full Adder and configure A, B, and Cin so both Carry Out (2¹) and Sum (2⁰) equal 1, then step through the 5-gate trace.',
      hint: 'Adding three 1-bits (A = 1, B = 1, Cin = 1) outputs Cout = 1 and Sum = 1 (11₂ = 3).',
      requiredCircuitId: 'inn-full-adder',
      checkComplete: (circuitId, evaluation) =>
        circuitId === 'inn-full-adder' &&
        evaluation.valid &&
        evaluation.outputValues.COUT === 1 &&
        evaluation.outputValues.SUM === 1 &&
        evaluation.decimalOutputValue === 3,
      successMessage:
        'Verified! 1 + 1 + 1 = 11₂ (3): G1 (A⊕B) = 0, G2 (A·B) = 1, G3 (0⊕1) sets Sum = 1, and G5 (1+0) sets Cout = 1.',
    },
    knowledgeChecks: [
      {
        id: 'inn-kc-1',
        question:
          'Why are NAND and NOR called "universal" (functionally complete) gates in digital hardware design?',
        options: [
          {
            id: 'a',
            label: 'Because any Boolean function (NOT, AND, OR, XOR, adders) can be built using only NAND gates or only NOR gates.',
            isCorrect: true,
          },
          {
            id: 'b',
            label: 'Because they only require a single input wire.',
            isCorrect: false,
          },
          {
            id: 'c',
            label: 'Because they can represent three voltage levels (0, 1, and 2).',
            isCorrect: false,
          },
        ],
        explanation:
          'Tying both inputs of a NAND gate creates NOT; inverting a NAND gives AND; and by De Morgan’s Law, NANDing ¬A and ¬B creates OR.',
      },
      {
        id: 'inn-kc-2',
        question:
          'Using Boolean algebra identities, what does the 4-gate expression Y = (A · B) + (A · ¬B) simplify to?',
        options: [
          {id: 'a', label: 'Y = B', isCorrect: false},
          {id: 'b', label: 'Y = A', isCorrect: true},
          {id: 'c', label: 'Y = A ⊕ B', isCorrect: false},
        ],
        explanation:
          'Factoring out A gives A · (B + ¬B). By the complement law (B + ¬B = 1) and identity law (A · 1 = A), all four gates collapse to a single wire from A.',
      },
    ],
  },
};

/**
 * Generates an age-appropriate live explanation of the current circuit state.
 * Explorer explanations strictly avoid Boolean algebra notation and symbols.
 */
export function generateDigitalLogicExplanation(
  tier: AgeGroupId,
  circuit: LogicCircuitDefinition,
  evaluation: CircuitEvaluationResult
): string {
  if (!evaluation.valid) {
    return `Circuit configuration error: ${evaluation.errors.join(' ')}`;
  }

  if (tier === 'explorer') {
    const outPort = circuit.outputs[0];
    const outVal = evaluation.outputValues[outPort.id];
    const outState =
      outVal === 1
        ? outPort.everydayOnLabel ?? 'ON (1)'
        : outPort.everydayOffLabel ?? 'OFF (0)';

    if (circuit.id === 'exp-and') {
      const a = evaluation.inputValues.A;
      const b = evaluation.inputValues.B;
      return outVal === 1
        ? `Both Key A (1) and Key B (1) are ON! The AND gate sees two active signals, so the ${outPort.label} turns ON — ${outState}.`
        : `Key A is ${a === 1 ? 'ON (1)' : 'OFF (0)'} and Key B is ${b === 1 ? 'ON (1)' : 'OFF (0)'}. An AND gate needs BOTH switches ON, so the ${outPort.label} stays ${outState}.`;
    }

    if (circuit.id === 'exp-or') {
      const a = evaluation.inputValues.A;
      const b = evaluation.inputValues.B;
      return outVal === 1
        ? `At least one button is ON (Front = ${a}, Back = ${b}), so the OR gate sends power through and turns the ${outPort.label} ON — ${outState}.`
        : `Both Front Button (0) and Back Button (0) are OFF, so the OR gate has no ON signal and the ${outPort.label} stays ${outState}.`;
    }

    const a = evaluation.inputValues.A;
    return a === 1
      ? `Sunlight is ON (1), so the NOT gate flips it to OFF (0) and keeps the ${outPort.label} turned OFF during the day.`
      : `Sunlight is OFF (0), so the NOT gate flips it to ON (1) and automatically turns the ${outPort.label} ON!`;
  }

  if (tier === 'discoverer') {
    const inputSummary = circuit.inputs
      .map((inp) => `${inp.shortLabel}=${evaluation.inputValues[inp.id]}`)
      .join(', ');
    const outputSummary = circuit.outputs
      .map((out) => `${out.shortLabel}=${evaluation.outputValues[out.id]}`)
      .join(', ');
    const lastTrace = evaluation.gateTraces[evaluation.gateTraces.length - 1];
    const stageCount = evaluation.gateTraces.length;

    return stageCount === 1 && lastTrace
      ? `With ${inputSummary}, ${lastTrace.plainExplanation} Final output: ${outputSummary}.`
      : `Signal traced across ${stageCount} connected gates for ${inputSummary}. ${lastTrace ? lastTrace.plainExplanation : ''} Final output: ${outputSummary}.`;
  }

  // Innovator (14–16): Formal Boolean & arithmetic explanation
  if (circuit.isArithmetic) {
    const a = evaluation.inputValues.A ?? 0;
    const b = evaluation.inputValues.B ?? 0;
    const hasCin = 'Cin' in evaluation.inputValues;
    const cin = evaluation.inputValues.Cin ?? 0;
    const carryPort = circuit.outputs.find((o) => o.bitRole === 'carry');
    const sumPort = circuit.outputs.find((o) => o.bitRole === 'sum');
    const carryVal = carryPort ? evaluation.outputValues[carryPort.id] : 0;
    const sumVal = sumPort ? evaluation.outputValues[sumPort.id] : 0;

    if (hasCin) {
      return `Full Adder computes ${a} + ${b} + ${cin} = ${evaluation.decimalOutputValue}₁₀ = ${evaluation.binaryOutputString}₂ (Carry Out = ${carryVal}, Sum = ${sumVal}). Trace: Sum = (${a}⊕${b})⊕${cin} = ${sumVal}; Cout = (${a}·${b}) + (${cin}·(${a}⊕${b})) = ${carryVal}.`;
    }
    return `Half Adder computes ${a} + ${b} = ${evaluation.decimalOutputValue}₁₀ = ${evaluation.binaryOutputString}₂ (Carry = ${carryVal}, Sum = ${sumVal}). Trace: Sum = ${a}⊕${b} = ${sumVal}; Carry = ${a}·${b} = ${carryVal}.`;
  }

  const traceChain = evaluation.gateTraces
    .map((t) => `${t.label}: ${t.booleanExplanation}`)
    .join(' → ');

  if (circuit.simplifiedExpression) {
    return `Evaluated ${circuit.booleanExpression} (${traceChain}). Notice this produces the identical output bit as ${circuit.simplifiedExpression}.`;
  }

  return `Evaluated ${circuit.booleanExpression} with binary input ${evaluation.binaryInputString}₂ → ${traceChain}. Output = ${evaluation.binaryOutputString}₂.`;
}
