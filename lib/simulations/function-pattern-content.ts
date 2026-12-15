/**
 * Genustride Learn — Age-Tiered Curriculum & Guided Workflow Content
 * for the Function & Pattern Explorer Interactive Mathematics Simulation.
 *
 * Aligns directly with `LAUNCH_AGE_GROUPS` (Explorer 8–10, Discoverer 11–13,
 * Innovator 14–16) and the Mathematics `algebra` topic scaffold
 * (`slot-math-function-pattern-explorer`).
 */

import type {AgeGroupId} from '@/lib/learning-taxonomy';
import type {
  SimulationKnowledgeCheck,
  SimulationPredictionOption,
} from '@/components/simulations/simulation-primitives';
import {
  evaluateLinearFunction,
  formatMathNumber,
  formatSignedDisplay,
  type FunctionPatternSnapshot,
  type MathematicalRule,
} from './function-pattern-math';

export interface FunctionPatternChallengeSpec {
  readonly title: string;
  readonly goal: string;
  readonly hint: string;
  readonly checkCompleted: (
    snapshot: FunctionPatternSnapshot,
    hasTestedChange: boolean
  ) => {
    readonly completed: boolean;
    readonly progressMessage: string;
  };
}

export interface NumericPredictionChallengeSpec {
  readonly title: string;
  readonly prompt: (rule: MathematicalRule) => string;
  readonly targetInputX: number;
  readonly placeholder: string;
}

export interface AgeTieredFunctionPatternGuide {
  readonly ageGroup: AgeGroupId;
  readonly labSubtitle: string;
  readonly introduction: string;
  readonly learningObjectives: readonly string[];
  readonly defaultRule: MathematicalRule;
  readonly defaultActiveInputX: number;
  readonly defaultTableInputs: readonly number[];
  readonly prePrediction: {
    readonly prompt: string;
    readonly options: readonly SimulationPredictionOption[];
  };
  readonly numericPrediction: NumericPredictionChallengeSpec;
  readonly challenge: FunctionPatternChallengeSpec;
  readonly knowledgeChecks: readonly SimulationKnowledgeCheck[];
}

export const FUNCTION_PATTERN_TIER_DESCRIPTIONS: Record<AgeGroupId, string> = {
  explorer: 'Number machines, blocks & pattern rules',
  discoverer: 'Tables, ordered pairs & coordinate graphs',
  innovator: 'Linear functions y = mx + b, slope & intercepts',
};

export const FUNCTION_PATTERN_TIER_GUIDES: Record<
  AgeGroupId,
  AgeTieredFunctionPatternGuide
> = {
  explorer: {
    ageGroup: 'explorer',
    labSubtitle: 'Input–Output Number Machines & Visual Block Patterns',
    introduction:
      'A mathematical rule works like a trusty pattern machine: you drop in a starting number of blocks, the machine applies the exact same rule every time, and out comes a predictable result! Test "Add 2", "Multiply by 2", and other rules to spot what changes and what stays the same.',
    learningObjectives: [
      'Use a pattern rule (like "Add 2" or "Multiply by 2") to predict the output from any input number.',
      'Spot what stays the same inside a rule and what changes as the input grows.',
      'Read a small input–output table and predict the next number in a steady pattern.',
    ],
    defaultRule: {slope: 1, intercept: 2},
    defaultActiveInputX: 3,
    defaultTableInputs: [1, 2, 3, 4, 5],
    prePrediction: {
      prompt:
        'Before testing: Right now the machine rule is "Add 2 to every input". If you put in 3 blocks, out come 5 blocks. What will happen if you put in 4 blocks instead?',
      options: [
        {
          id: 'math-exp-pred-add2',
          label: 'Out come 6 blocks — because the machine still adds 2 to the new input.',
          isScientificallyAccurate: true,
          feedback:
            'Spot on! The input went up by 1 (from 3 to 4), and the rule stayed the same ("Add 2"), so the output climbs predictably from 5 to 6.',
        },
        {
          id: 'math-exp-pred-same',
          label: 'Out still come 5 blocks — the output never changes when the input changes.',
          isScientificallyAccurate: false,
          feedback:
            'Test input 4 in the machine below! Because the rule adds 2 to whatever input you give it, a bigger input produces a bigger output.',
        },
        {
          id: 'math-exp-pred-random',
          label: 'Any random number could come out each time you press the machine.',
          isScientificallyAccurate: false,
          feedback:
            'A mathematical rule is completely predictable—putting the same input into the same rule always produces the exact same output!',
        },
      ],
    },
    numericPrediction: {
      title: 'Predict the Next Output',
      prompt: () =>
        'Look at the pattern in your table for inputs 1 to 5. What output will the machine produce when you drop in input 6?',
      targetInputX: 6,
      placeholder: 'Type a number (e.g. 8)',
    },
    challenge: {
      title: 'Pattern Builder: Make the Machine Double Every Input',
      goal: 'Switch the machine rule to "Multiply by 2" and set the input to 5 so the machine outputs 10 blocks in two equal groups of 5.',
      hint: 'Click the "Multiply by 2" rule button, then use the input stepper or slider to set Input = 5.',
      checkCompleted: (snapshot) => {
        const isDoubleRule =
          snapshot.rule.slope === 2 && snapshot.rule.intercept === 0;
        if (!isDoubleRule) {
          return {
            completed: false,
            progressMessage:
              'Step 1: Choose the "Multiply by 2" rule button so the machine doubles every input.',
          };
        }
        if (snapshot.activeInputX !== 5) {
          return {
            completed: false,
            progressMessage: `Great — "Multiply by 2" is active (Input ${formatMathNumber(snapshot.activeInputX)} → Output ${formatMathNumber(snapshot.activeOutputY)}). Now set Input to 5!`,
          };
        }
        return {
          completed: true,
          progressMessage:
            'Pattern unlocked! With "Multiply by 2" and Input = 5, the machine builds 2 equal groups of 5 to output exactly 10 blocks!',
        };
      },
    },
    knowledgeChecks: [
      {
        id: 'math-exp-kc-1',
        question:
          'A pattern machine uses the rule "Add 3 to every input". If you drop in 7 blocks, how many blocks come out?',
        options: [
          {id: 'a', label: '10 blocks', isCorrect: true},
          {id: 'b', label: '4 blocks', isCorrect: false},
          {id: 'c', label: '21 blocks', isCorrect: false},
        ],
        explanation:
          'Starting with 7 blocks and adding 3 more always gives 7 + 3 = 10 blocks.',
      },
      {
        id: 'math-exp-kc-2',
        question:
          'A table shows: Input 1 → 2, Input 2 → 4, Input 3 → 6, Input 4 → 8. What rule is the machine using?',
        options: [
          {id: 'a', label: 'Add 1 to every input', isCorrect: false},
          {id: 'b', label: 'Multiply each input by 2', isCorrect: true},
          {id: 'c', label: 'Subtract 2 from every input', isCorrect: false},
        ],
        explanation:
          'Every output is exactly double its input (1×2 = 2, 2×2 = 4, 3×2 = 6, 4×2 = 8).',
      },
    ],
  },

  discoverer: {
    ageGroup: 'discoverer',
    labSubtitle: 'Rules, Input–Output Tables, Ordered Pairs & Coordinate Graphs',
    introduction:
      'Every input–output rule creates a table of ordered pairs (x, y) that plot onto a coordinate grid. Experiment with multiplier and addition rules, edit table inputs directly, and discover why proportional rules pass straight through the origin (0, 0) while non-proportional rules shift up or down.',
    learningObjectives: [
      'Translate between a multiplication-and-addition rule, an input–output table, and ordered pairs (x, y).',
      'Observe how changing the multiplier tilts the line of plotted points while changing the starting offset shifts it vertically.',
      'Distinguish proportional relationships (constant y ÷ x ratio, passing through (0, 0)) from non-proportional relationships.',
    ],
    defaultRule: {slope: 2, intercept: 1},
    defaultActiveInputX: 2,
    defaultTableInputs: [-1, 0, 1, 2, 3],
    prePrediction: {
      prompt:
        'Prediction: The current rule is "Output = 2 × Input + 1". Because it adds +1 at the end, will the line of plotted points pass through the origin (0, 0) as a proportional relationship?',
      options: [
        {
          id: 'math-disc-pred-nonprop',
          label: 'No — when Input is 0, Output is 1, so the line crosses at (0, 1) and is non-proportional.',
          isScientificallyAccurate: true,
          feedback:
            'Exactly right! A proportional relationship must give Output = 0 when Input = 0 so that y ÷ x stays constant for every pair.',
        },
        {
          id: 'math-disc-pred-prop',
          label: 'Yes — every straight line on a coordinate grid passes through (0, 0).',
          isScientificallyAccurate: false,
          feedback:
            'Look at the row for Input = 0 on the table and coordinate grid! Adding +1 lifts the entire line 1 unit above (0, 0).',
        },
        {
          id: 'math-disc-pred-curve',
          label: 'Adding +1 bends the plotted points into a curved circle.',
          isScientificallyAccurate: false,
          feedback:
            'Because each +1 step in Input still increases Output by the exact same jump (+2), the points stay perfectly aligned on a straight line.',
        },
      ],
    },
    numericPrediction: {
      title: 'Predict an Unplotted Ordered Pair',
      prompt: () =>
        'Using your current rule, predict the Output when Input = 4 before revealing the coordinate pair (4, ?).',
      targetInputX: 4,
      placeholder: 'Enter predicted y value',
    },
    challenge: {
      title: 'Coordinate Challenge: Build a Proportional Rule Passing Through (3, 6)',
      goal: 'Adjust the mathematical rule so that the relationship is PROPORTIONAL (passes through (0, 0)) AND passes directly through the ordered pair (3, 6).',
      hint: 'For a proportional relationship, the starting offset must be 0. What multiplier turns Input = 3 into Output = 6?',
      checkCompleted: (snapshot) => {
        const yAt3 = evaluateLinearFunction(snapshot.rule, 3);
        const passesThrough36 = Math.abs(yAt3 - 6) < 1e-4;
        if (!snapshot.isProportional && !passesThrough36) {
          return {
            completed: false,
            progressMessage: `Currently ${snapshot.discovererRuleText} (non-proportional; at x = 3, y = ${formatSignedDisplay(yAt3)}). Set offset to 0 and match (3, 6)!`,
          };
        }
        if (!snapshot.isProportional) {
          return {
            completed: false,
            progressMessage: `Close! Your rule hits (3, 6), but its starting offset is ${formatSignedDisplay(snapshot.rule.intercept)} instead of 0—so it does not pass through (0, 0).`,
          };
        }
        if (!passesThrough36) {
          return {
            completed: false,
            progressMessage: `Nice — your rule is proportional through (0, 0)! Right now at x = 3 it gives y = ${formatSignedDisplay(yAt3)}. Adjust the multiplier to hit y = 6.`,
          };
        }
        return {
          completed: true,
          progressMessage:
            'Challenge verified! Output = 2 × Input passes through (0, 0) and (3, 6) with a constant proportional ratio y ÷ x = 2!',
        };
      },
    },
    knowledgeChecks: [
      {
        id: 'math-disc-kc-1',
        question:
          'Which of these rules represents a proportional relationship whose graph passes through (0, 0)?',
        options: [
          {id: 'a', label: 'Output = 3 × Input', isCorrect: true},
          {id: 'b', label: 'Output = 3 × Input + 2', isCorrect: false},
          {id: 'c', label: 'Output = Input − 4', isCorrect: false},
        ],
        explanation:
          'Only Output = 3 × Input gives (0, 0) when Input = 0 and keeps the ratio Output ÷ Input equal to 3 for every non-zero point.',
      },
      {
        id: 'math-disc-kc-2',
        question:
          'If you keep the multiplier fixed at 2 and change the rule from "2 × Input + 1" to "2 × Input + 4", how does the graph change?',
        options: [
          {id: 'a', label: 'Every plotted point shifts straight upward by 3 units with the same steepness.', isCorrect: true},
          {id: 'b', label: 'The line becomes horizontal and flat.', isCorrect: false},
          {id: 'c', label: 'The line flips downward from left to right.', isCorrect: false},
        ],
        explanation:
          'Changing the added constant from +1 to +4 adds 3 to every y-coordinate, sliding the line vertically upward by 3 units without changing its steepness.',
      },
    ],
  },

  innovator: {
    ageGroup: 'innovator',
    labSubtitle: 'Linear Functions y = mx + b, Slope–Intercept Analysis & Modeling',
    introduction:
      'Analyze linear functions in slope–intercept form y = mx + b across equations, tables, and the coordinate plane. Vary slope m (positive, negative, zero, decimal) and y-intercept b, inspect the rise/run triangle and axis intercepts, and model real-world linear rates.',
    learningObjectives: [
      'Explain geometrically and numerically how slope m controls rate of change (rise/run) and sign direction (rising, falling, horizontal).',
      'Explain how y-intercept b translates the graph vertically and determines whether y = mx + b is proportional.',
      'Connect equations, table differences (Δy / Δx), coordinate points, and real-world linear scenarios quantitatively.',
    ],
    defaultRule: {slope: 1.5, intercept: -2},
    defaultActiveInputX: 2,
    defaultTableInputs: [-2, 0, 2, 4, 6],
    prePrediction: {
      prompt:
        'Quantitative Prediction: For y = 1.5x − 2, suppose we flip the slope from m = +1.5 to m = −1.5 while keeping b = −2 fixed. What changes on the graph, and what stays fixed?',
      options: [
        {
          id: 'math-inn-pred-pivot',
          label: 'The line pivots around the y-intercept (0, −2) to slope downward left-to-right at −1.5 units per +1 step in x.',
          isScientificallyAccurate: true,
          feedback:
            'Exact! Because b = −2 is unchanged, (0, −2) remains anchored on the y-axis while negating m reverses the vertical change Δy from +1.5 to −1.5 per unit run.',
        },
        {
          id: 'math-inn-pred-shift',
          label: 'The line keeps rising upward but slides down to cross the y-axis at (0, −5).',
          isScientificallyAccurate: false,
          feedback:
            'Vertical translation comes from changing b, not m. Test m = −1.5 with b = −2 in the graph to see the pivot around (0, −2)!',
        },
        {
          id: 'math-inn-pred-horiz',
          label: 'The line becomes perfectly horizontal along y = −2.',
          isScientificallyAccurate: false,
          feedback:
            'A horizontal line occurs only when m = 0 (zero rate of change). A negative slope m = −1.5 falls steadily as x increases.',
        },
      ],
    },
    numericPrediction: {
      title: 'Quantitative Function Prediction',
      prompt: () =>
        'Evaluate your active linear function y = mx + b mentally or on paper for x = −2.5 before revealing the exact output:',
      targetInputX: -2.5,
      placeholder: 'Enter exact y (decimals ok)',
    },
    challenge: {
      title: 'Linear Modeling Challenge: Match a Declining Rate Function',
      goal: 'Configure y = mx + b so the line has a NEGATIVE slope, crosses the y-axis at (0, 6), AND passes through (4, 0) on the x-axis.',
      hint: 'Crossing (0, 6) fixes b = 6. From (0, 6) to (4, 0), rise = −6 and run = +4, so what is slope m = rise / run?',
      checkCompleted: (snapshot) => {
        const {slope: m, intercept: b} = snapshot.rule;
        const bMatches = Math.abs(b - 6) < 1e-4;
        const yAt4 = evaluateLinearFunction(snapshot.rule, 4);
        const hitsXInt = Math.abs(yAt4 - 0) < 1e-4;
        const isNegSlope = m < 0;

        if (!bMatches) {
          return {
            completed: false,
            progressMessage: `Current y-intercept is (0, ${formatSignedDisplay(b)}). First set b = 6 so the line crosses (0, 6).`,
          };
        }
        if (!isNegSlope) {
          return {
            completed: false,
            progressMessage: `y-intercept (0, 6) is locked! Now set a negative slope m so the line falls toward (4, 0).`,
          };
        }
        if (!hitsXInt) {
          return {
            completed: false,
            progressMessage: `Good progress: ${snapshot.equationText} crosses (0, 6) with negative slope, giving y = ${formatSignedDisplay(yAt4)} at x = 4. Adjust m = −6 ÷ 4 to hit (4, 0)!`,
          };
        }
        return {
          completed: true,
          progressMessage:
            'Exact linear model matched! y = −1.5x + 6 crosses (0, 6), falls at m = −1.5 per unit x, and hits the x-intercept at (4, 0)!',
        };
      },
    },
    knowledgeChecks: [
      {
        id: 'math-inn-kc-1',
        question:
          'What does a linear function with slope m = 0 and y-intercept b = 4 (y = 4) look like on a coordinate plane?',
        options: [
          {id: 'a', label: 'A horizontal line crossing the y-axis at (0, 4) where every x produces y = 4.', isCorrect: true},
          {id: 'b', label: 'A vertical line through x = 4.', isCorrect: false},
          {id: 'c', label: 'A diagonal line rising 4 units for every 1 unit right.', isCorrect: false},
        ],
        explanation:
          'Zero slope means Δy / Δx = 0: as x changes, y does not change at all, producing the horizontal constant line y = 4.',
      },
      {
        id: 'math-inn-kc-2',
        question:
          'A water tank holds 8 L initially and drains steadily at 1.5 L per minute. Which linear function models the water remaining y after x minutes?',
        options: [
          {id: 'a', label: 'y = 1.5x + 8', isCorrect: false},
          {id: 'b', label: 'y = −1.5x + 8', isCorrect: true},
          {id: 'c', label: 'y = 8x − 1.5', isCorrect: false},
        ],
        explanation:
          'The starting amount at x = 0 is the y-intercept b = 8, and draining 1.5 L/min is a negative rate of change m = −1.5, giving y = −1.5x + 8.',
      },
    ],
  },
};

/**
 * Generates an age-appropriate live explanation describing WHY the output and
 * visual representation behave the way they do (including how the latest change affected it).
 */
export function generateFunctionPatternExplanation(
  tier: AgeGroupId,
  snapshot: FunctionPatternSnapshot,
  lastChangedField: 'initial' | 'rule' | 'slope' | 'intercept' | 'input' | 'table' | 'preset'
): {
  readonly headline: string;
  readonly body: string;
} {
  const {slope: m, intercept: b} = snapshot.rule;
  const xStr = formatSignedDisplay(snapshot.activeInputX);
  const yStr = formatSignedDisplay(snapshot.activeOutputY);

  if (tier === 'explorer') {
    if (lastChangedField === 'input') {
      return {
        headline: `Input ${xStr} → Output ${yStr} (${snapshot.explorerRuleText})`,
        body: `You changed the input to ${xStr}, while the machine rule stayed "${snapshot.explorerRuleText}". Because the rule is always the same, every step up by 1 in the input changes the output by ${formatSignedDisplay(m)}!`,
      };
    }
    return {
      headline: `Active Rule: ${snapshot.explorerRuleText}`,
      body:
        b === 0
          ? `Right now input ${xStr} becomes ${formatMathNumber(m)} equal groups of ${xStr}, making ${yStr} blocks total. What stays the same: the number of equal groups (${formatMathNumber(m)}). What changes: the input size and total output!`
          : `Right now input ${xStr} starts with ${xStr} blocks and ${b > 0 ? `adds ${formatMathNumber(b)} extra blocks` : `takes away ${formatMathNumber(Math.abs(b))} block`} to make ${yStr}. Notice how the step pattern climbs steadily by ${formatSignedDisplay(m)} each time!`,
    };
  }

  if (tier === 'discoverer') {
    const offsetVerb =
      b > 0
        ? `adds ${formatMathNumber(b)}`
        : `subtracts ${formatMathNumber(Math.abs(b))}`;
    const propText = snapshot.isProportional
      ? `Because the starting offset is 0 and the multiplier is non-zero, the line passes right through (0, 0) — a PROPORTIONAL relationship where Output ÷ Input is always ${formatSignedDisplay(m)} (for x ≠ 0).`
      : m === 0 && b === 0
        ? 'Because both the multiplier and starting offset are 0, every input produces Output = 0 along the horizontal x-axis — a constant zero rule rather than proportional scaling.'
        : `Because the rule ${offsetVerb}, it crosses the y-axis at (0, ${formatSignedDisplay(b)}) instead of (0, 0) — making it NON-PROPORTIONAL.`;

    if (lastChangedField === 'slope') {
      return {
        headline: `Multiplier Changed to ${formatSignedDisplay(m)} — Graph Steepness Tilted`,
        body: `Each +1 increase in Input now changes Output by ${formatSignedDisplay(m)}, tilting the plotted points ${m > 0 ? 'upward' : m < 0 ? 'downward' : 'flat horizontally'}. For Input ${xStr}, the ordered pair is (${xStr}, ${yStr}). ${propText}`,
      };
    }
    if (lastChangedField === 'intercept') {
      return {
        headline: `Starting Offset Shifted to ${formatSignedDisplay(b)} — Line Moved Vertically`,
        body: `Changing the offset slid every plotted point vertically so the line now crosses the y-axis at (0, ${formatSignedDisplay(b)}) without changing its tilt. ${propText}`,
      };
    }
    return {
      headline: `${snapshot.discovererRuleText} · Active Point (${xStr}, ${yStr})`,
      body: `Every row in the table plots as an ordered pair (x, y) on the same straight line. ${propText}`,
    };
  }

  // Innovator (14–16)
  const slopeDesc =
    snapshot.slopeType === 'positive'
      ? `positive slope m = ${formatSignedDisplay(m)} (rising ${formatMathNumber(m)} units vertically per +1 unit horizontally)`
      : snapshot.slopeType === 'negative'
        ? `negative slope m = ${formatSignedDisplay(m)} (falling ${formatMathNumber(Math.abs(m))} units vertically per +1 unit horizontally)`
        : 'zero slope m = 0 (constant horizontal line with zero rate of change)';

  const xIntDesc =
    snapshot.xInterceptKind === 'single' && snapshot.xInterceptX !== null
      ? `x-intercept at (${formatSignedDisplay(snapshot.xInterceptX)}, 0)`
      : snapshot.xInterceptKind === 'all-real'
        ? 'lies along the entire x-axis'
        : 'no x-intercept (parallel to the x-axis)';

  const proportionalityNote = snapshot.isProportional
    ? 'proportional through the origin'
    : m === 0 && b === 0
      ? 'constant zero line along the x-axis (zero slope)'
      : 'non-proportional vertical shift';

  if (lastChangedField === 'slope') {
    return {
      headline: `${snapshot.equationText} — Slope m Controls Rate of Change`,
      body: `Updating m pivoted the line around (0, ${formatSignedDisplay(b)}) to a ${slopeDesc}. At x = ${xStr}, y = ${yStr}, and the line has ${xIntDesc}.`,
    };
  }
  if (lastChangedField === 'intercept') {
    return {
      headline: `${snapshot.equationText} — Intercept b Translates the Graph Vertically`,
      body: `Adjusting b shifted the entire line vertically to cross the y-axis at (0, ${formatSignedDisplay(b)}) while keeping slope m = ${formatSignedDisplay(m)} constant (${proportionalityNote}).`,
    };
  }
  return {
    headline: `${snapshot.equationText} · f(${xStr}) = ${yStr}`,
    body: `This linear function has ${slopeDesc}, y-intercept (0, ${formatSignedDisplay(b)}), and ${xIntDesc}. Every consecutive table difference preserves the constant ratio Δy / Δx = ${formatSignedDisplay(m)}.`,
  };
}
