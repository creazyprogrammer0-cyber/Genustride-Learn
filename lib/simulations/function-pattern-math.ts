/**
 * Genustride Learn — Function & Pattern Explorer Mathematical Engine
 *
 * Pure, deterministic TypeScript calculation engine for input-output rules,
 * tables, ordered pairs, linear functions (y = mx + b), mathematical coordinate
 * mapping, and numeric prediction evaluation.
 *
 * Strictly independent from React, DOM, Physics, Biology, and Chemistry modules.
 */

export type ExplorerOperationKind = 'add' | 'multiply' | 'subtract';

export type SlopeClassification = 'positive' | 'negative' | 'zero';

export interface MathematicalRule {
  /** Linear rate of change / multiplier (m in y = mx + b). */
  readonly slope: number;
  /** Vertical offset / y-intercept (b in y = mx + b). */
  readonly intercept: number;
}

export interface ExplorerRulePreset {
  readonly id: string;
  readonly label: string;
  readonly operation: ExplorerOperationKind;
  readonly operand: number;
  readonly rule: MathematicalRule;
  readonly plainSentence: string;
  readonly whatStaysTheSame: string;
}

export interface RealWorldLinearPreset {
  readonly id: string;
  readonly title: string;
  readonly rule: MathematicalRule;
  readonly xLabel: string;
  readonly yLabel: string;
  readonly xUnit: string;
  readonly yUnit: string;
  readonly summary: string;
}

export interface FunctionTableRow {
  readonly index: number;
  readonly x: number;
  readonly y: number;
  readonly ratioYOverX: number | null; // null when x === 0
  readonly deltaYFromPrev: number | null;
  readonly deltaXFromPrev: number | null;
  readonly isWithinGraphBounds: boolean;
}

export interface CoordinateBounds {
  readonly xMin: number;
  readonly xMax: number;
  readonly yMin: number;
  readonly yMax: number;
}

export interface SvgViewportRect {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

export interface Point2D {
  readonly x: number;
  readonly y: number;
}

export interface ClippedLineSegment {
  readonly start: Point2D;
  readonly end: Point2D;
}

export interface SlopeTriangleGeometry {
  readonly p1: Point2D;
  readonly pCorner: Point2D;
  readonly p2: Point2D;
  readonly run: number;
  readonly rise: number;
}

export interface FunctionPatternSnapshot {
  readonly rule: MathematicalRule;
  readonly activeInputX: number;
  readonly activeOutputY: number;
  readonly slopeType: SlopeClassification;
  readonly isProportional: boolean;
  readonly yIntercept: Point2D;
  readonly xInterceptKind: 'single' | 'none' | 'all-real';
  readonly xInterceptX: number | null;
  readonly equationText: string;
  readonly discovererRuleText: string;
  readonly explorerRuleText: string;
  readonly tableRows: readonly FunctionTableRow[];
  readonly lineSegment: ClippedLineSegment | null;
  readonly slopeTriangle: SlopeTriangleGeometry | null;
}

export interface NumericPredictionResult {
  readonly valid: boolean;
  readonly isCorrect: boolean;
  readonly parsedValue: number | null;
  readonly expectedValue: number;
  readonly errorMargin: number | null;
  readonly feedback: string;
}

export const GRAPH_BOUNDS_STANDARD: CoordinateBounds = {
  xMin: -8,
  xMax: 8,
  yMin: -10,
  yMax: 10,
};

export const GRAPH_STAGE_W = 680;
export const GRAPH_STAGE_H = 460;
export const GRAPH_PLOT_RECT: SvgViewportRect = {
  left: 64,
  right: 644,
  top: 34,
  bottom: 414,
};

export const MIN_SLOPE = -5;
export const MAX_SLOPE = 5;
export const MIN_INTERCEPT = -8;
export const MAX_INTERCEPT = 8;
export const MIN_INPUT_X = -10;
export const MAX_INPUT_X = 10;

export const EXPLORER_RULE_PRESETS: readonly ExplorerRulePreset[] = [
  {
    id: 'add-2',
    label: 'Add 2',
    operation: 'add',
    operand: 2,
    rule: {slope: 1, intercept: 2},
    plainSentence: 'Add 2 to every input',
    whatStaysTheSame: 'Every input gets 2 extra blocks added to it.',
  },
  {
    id: 'add-3',
    label: 'Add 3',
    operation: 'add',
    operand: 3,
    rule: {slope: 1, intercept: 3},
    plainSentence: 'Add 3 to every input',
    whatStaysTheSame: 'Every input gets 3 extra blocks added to it.',
  },
  {
    id: 'multiply-2',
    label: 'Multiply by 2',
    operation: 'multiply',
    operand: 2,
    rule: {slope: 2, intercept: 0},
    plainSentence: 'Multiply each input by 2 (double it)',
    whatStaysTheSame: 'Every input is copied into 2 equal groups.',
  },
  {
    id: 'multiply-3',
    label: 'Multiply by 3',
    operation: 'multiply',
    operand: 3,
    rule: {slope: 3, intercept: 0},
    plainSentence: 'Multiply each input by 3 (triple it)',
    whatStaysTheSame: 'Every input is copied into 3 equal groups.',
  },
  {
    id: 'subtract-1',
    label: 'Subtract 1',
    operation: 'subtract',
    operand: 1,
    rule: {slope: 1, intercept: -1},
    plainSentence: 'Take away 1 from every input',
    whatStaysTheSame: 'Every output is always 1 less than the input.',
  },
] as const;

export const REAL_WORLD_LINEAR_PRESETS: readonly RealWorldLinearPreset[] = [
  {
    id: 'taxi-fare',
    title: 'City Ride Fare',
    rule: {slope: 2, intercept: 3},
    xLabel: 'Distance',
    yLabel: 'Total Fare',
    xUnit: 'km',
    yUnit: '$',
    summary: 'Starts at $3 base fare (b = 3) and adds $2 per kilometer (m = 2).',
  },
  {
    id: 'water-drain',
    title: 'Draining Tank',
    rule: {slope: -1.5, intercept: 8},
    xLabel: 'Time',
    yLabel: 'Water Left',
    xUnit: 'min',
    yUnit: 'L',
    summary: 'Starts with 8 L (b = 8) and drains 1.5 L each minute (negative slope m = −1.5).',
  },
  {
    id: 'constant-plan',
    title: 'Flat-Rate Pass',
    rule: {slope: 0, intercept: 5},
    xLabel: 'Days Used',
    yLabel: 'Weekly Cost',
    xUnit: 'days',
    yUnit: '$',
    summary: 'Costs a flat $5 regardless of days used (zero slope m = 0, horizontal line y = 5).',
  },
  {
    id: 'walking-speed',
    title: 'Steady Cycling Speed',
    rule: {slope: 2.5, intercept: 0},
    xLabel: 'Time',
    yLabel: 'Distance',
    xUnit: 'min',
    yUnit: 'km',
    summary: 'Proportional growth from 0 (b = 0) at 2.5 units per step (m = 2.5).',
  },
] as const;

export const MATH_MODEL_ASSUMPTIONS: readonly {
  readonly title: string;
  readonly detail: string;
}[] = [
  {
    title: 'Linear Function Domain & Coordinate Window',
    detail:
      'All rules are evaluated over real numbers via exact linear mapping y = mx + b. The interactive coordinate plane displays x ∈ [−8, 8] and y ∈ [−10, 10], clipping the mathematical line cleanly to the viewport boundary while still computing exact outputs for any valid input.',
  },
  {
    title: 'Exact Mathematical Coordinates vs. Screen Pixels',
    detail:
      'Every gridline, plotted point, intercept, and rise/run triangle is computed in mathematical (x, y) space first and linearly mapped into SVG coordinates via pure world-to-viewport functions—screen pixels are never treated as mathematical values.',
  },
  {
    title: 'Floating-Point Normalization & Zero Canonicalization',
    detail:
      'JavaScript IEEE-754 decimal arithmetic (such as 0.1 + 0.2 or −0) is sanitized to 6 decimal places of precision for display and comparison so students see clean mathematical numbers (e.g., 0.3 and 0) without rounding away legitimate decimals.',
  },
  {
    title: 'Age-Calibrated Representation Across Tiers',
    detail:
      'Explorer (8–10) uses whole-number inputs and concrete block/machine rules without algebraic symbols. Discoverer (11–13) connects rules, tables, ordered pairs, and proportional vs. non-proportional graphs. Innovator (14–16) explores slope-intercept form y = mx + b, negative/zero slopes, intercepts, and real-world linear models.',
  },
] as const;

/**
 * Removes IEEE-754 floating-point noise (e.g., 0.30000000000000004 -> 0.3)
 * and canonicalizes negative zero (-0 -> 0).
 */
export function cleanMathNumber(value: number, maxDecimals = 6): number {
  if (!Number.isFinite(value)) return 0;
  const factor = Math.pow(10, maxDecimals);
  const scaled = value * factor;
  // Symmetric tiny nudge avoids IEEE-754 half-way bias equally for positive and negative values
  const rounded = Math.round(scaled + Math.sign(scaled) * 1e-11) / factor;
  return Object.is(rounded, -0) || Math.abs(rounded) < 1e-10 ? 0 : rounded;
}

/**
 * Formats a finite mathematical number cleanly without floating-point artifacts
 * or trailing decimal zeros (e.g., 2.0000000004 -> "2", -0 -> "0", 1.5 -> "1.5").
 */
export function formatMathNumber(value: number, maxDecimals = 3): string {
  if (!Number.isFinite(value)) return '—';
  const cleaned = cleanMathNumber(value, maxDecimals);
  if (cleaned === 0) return '0';
  // Fixed then trim trailing zeros after decimal point
  const fixed = cleaned.toFixed(maxDecimals);
  const trimmed = fixed.includes('.')
    ? fixed.replace(/\.?0+$/, '')
    : fixed;
  return trimmed === '-0' ? '0' : trimmed;
}

/**
 * Uses a typographic minus sign (−) for clean math presentation in labels.
 */
export function formatSignedDisplay(value: number, maxDecimals = 3): string {
  const s = formatMathNumber(value, maxDecimals);
  return s.startsWith('-') ? `−${s.slice(1)}` : s;
}

export function clampFiniteMath(
  value: number,
  min: number,
  max: number,
  fallback: number
): number {
  const safe = Number.isFinite(value) ? value : fallback;
  const clamped = Math.min(Math.max(safe, min), max);
  return cleanMathNumber(clamped, 4);
}

/**
 * Safely parses a user-entered string (handles whitespace, unicode minus '−',
 * rejects empty strings, non-numeric junk, NaN, and Infinity).
 */
export function parseSafeNumericInput(raw: string): number | null {
  if (typeof raw !== 'string') return null;
  const normalized = raw.trim().replace(/[−–]/g, '-');
  if (normalized.length === 0) return null;
  // Strictly accept finite decimal / integer syntax (rejects "12abc", "Infinity", "NaN", "1e999")
  if (!/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(normalized)) {
    return null;
  }
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) return null;
  return cleanMathNumber(parsed, 6);
}

export function sanitizeRule(rule: MathematicalRule): MathematicalRule {
  return {
    slope: clampFiniteMath(rule.slope, MIN_SLOPE, MAX_SLOPE, 1),
    intercept: clampFiniteMath(rule.intercept, MIN_INTERCEPT, MAX_INTERCEPT, 0),
  };
}

export function sanitizeInputX(x: number): number {
  return clampFiniteMath(x, MIN_INPUT_X, MAX_INPUT_X, 0);
}

export function sanitizeTableInputs(inputs: readonly number[]): readonly number[] {
  if (!Array.isArray(inputs) || inputs.length === 0) {
    return [0, 1, 2, 3, 4];
  }
  return inputs.map((val, idx) =>
    clampFiniteMath(val, MIN_INPUT_X, MAX_INPUT_X, idx)
  );
}

/**
 * Evaluates y = m * x + b cleanly with finite input sanitization.
 */
export function evaluateLinearFunction(rule: MathematicalRule, x: number): number {
  const safeRule = sanitizeRule(rule);
  const safeX = Number.isFinite(x) ? x : 0;
  return cleanMathNumber(safeRule.slope * safeX + safeRule.intercept, 6);
}

export function classifySlope(slope: number): SlopeClassification {
  const s = cleanMathNumber(slope, 6);
  if (s > 0) return 'positive';
  if (s < 0) return 'negative';
  return 'zero';
}

/**
 * Formats canonical linear equation string in slope-intercept form y = mx + b
 * (e.g., "y = 2x + 3", "y = −x + 4", "y = 0.5x − 2", "y = 4", "y = 0").
 */
export function formatLinearEquation(rule: MathematicalRule): string {
  const {slope: m, intercept: b} = sanitizeRule(rule);
  if (m === 0) {
    return `y = ${formatSignedDisplay(b)}`;
  }

  let mPart: string;
  if (m === 1) {
    mPart = 'x';
  } else if (m === -1) {
    mPart = '−x';
  } else {
    mPart = `${formatSignedDisplay(m)}x`;
  }

  if (b === 0) {
    return `y = ${mPart}`;
  }
  if (b > 0) {
    return `y = ${mPart} + ${formatMathNumber(b)}`;
  }
  return `y = ${mPart} − ${formatMathNumber(Math.abs(b))}`;
}

/**
 * Plain-English Discoverer rule phrasing (connects multiplication & addition without requiring formal m/b jargon).
 */
export function formatDiscovererRule(rule: MathematicalRule): string {
  const {slope: m, intercept: b} = sanitizeRule(rule);
  if (m === 0) {
    return `Output is always ${formatSignedDisplay(b)}`;
  }
  const mulPart =
    m === 1
      ? 'Input'
      : m === -1
        ? '−1 × Input'
        : `${formatSignedDisplay(m)} × Input`;

  if (b === 0) {
    return `Output = ${mulPart}`;
  }
  if (b > 0) {
    return `Output = ${mulPart} + ${formatMathNumber(b)}`;
  }
  return `Output = ${mulPart} − ${formatMathNumber(Math.abs(b))}`;
}

/**
 * Friendly Explorer (ages 8–10) rule sentence with ZERO algebraic notation.
 */
export function formatExplorerRule(rule: MathematicalRule): string {
  const {slope: m, intercept: b} = sanitizeRule(rule);
  const preset = EXPLORER_RULE_PRESETS.find(
    (p) => p.rule.slope === m && p.rule.intercept === b
  );
  if (preset) return preset.plainSentence;

  if (m === 1 && b > 0) return `Add ${formatMathNumber(b)} to every input`;
  if (m === 1 && b < 0) return `Subtract ${formatMathNumber(Math.abs(b))} from every input`;
  if (b === 0 && m > 0) return `Multiply each input by ${formatMathNumber(m)}`;
  if (m === 0) return `Every input gives ${formatSignedDisplay(b)}`;
  const op = b >= 0 ? `then add ${formatMathNumber(b)}` : `then subtract ${formatMathNumber(Math.abs(b))}`;
  return `Multiply by ${formatSignedDisplay(m)}, ${op}`;
}

/**
 * Generates an ordered input-output table including y/x ratios (for proportionality checks)
 * and step-to-step Δy / Δx differences.
 */
export function generateFunctionTable(
  rule: MathematicalRule,
  inputs: readonly number[],
  bounds: CoordinateBounds = GRAPH_BOUNDS_STANDARD
): readonly FunctionTableRow[] {
  const safeRule = sanitizeRule(rule);
  const safeInputs = sanitizeTableInputs(inputs);

  return safeInputs.map((x, index) => {
    const y = evaluateLinearFunction(safeRule, x);
    const ratioYOverX = x !== 0 ? cleanMathNumber(y / x, 4) : null;
    const prevX = index > 0 ? safeInputs[index - 1] : null;
    const prevY = prevX !== null ? evaluateLinearFunction(safeRule, prevX) : null;
    const deltaXFromPrev = prevX !== null ? cleanMathNumber(x - prevX, 4) : null;
    const deltaYFromPrev = prevY !== null ? cleanMathNumber(y - prevY, 4) : null;
    const isWithinGraphBounds =
      x >= bounds.xMin &&
      x <= bounds.xMax &&
      y >= bounds.yMin &&
      y <= bounds.yMax;

    return {
      index,
      x,
      y,
      ratioYOverX,
      deltaYFromPrev,
      deltaXFromPrev,
      isWithinGraphBounds,
    };
  });
}

/**
 * Maps a mathematical point (x, y) in world bounds strictly to SVG pixel space.
 */
export function worldToSvgPoint(
  point: Point2D,
  bounds: CoordinateBounds = GRAPH_BOUNDS_STANDARD,
  rect: SvgViewportRect = GRAPH_PLOT_RECT
): Point2D {
  const xSpan = Math.max(1e-6, bounds.xMax - bounds.xMin);
  const ySpan = Math.max(1e-6, bounds.yMax - bounds.yMin);
  const nx = (point.x - bounds.xMin) / xSpan;
  const ny = (point.y - bounds.yMin) / ySpan;
  return {
    x: cleanMathNumber(rect.left + nx * (rect.right - rect.left), 2),
    y: cleanMathNumber(rect.bottom - ny * (rect.bottom - rect.top), 2),
  };
}

/**
 * Maps an SVG coordinate back to mathematical world space (inverse of worldToSvgPoint).
 */
export function svgToWorldPoint(
  svgPoint: Point2D,
  bounds: CoordinateBounds = GRAPH_BOUNDS_STANDARD,
  rect: SvgViewportRect = GRAPH_PLOT_RECT
): Point2D {
  const w = Math.max(1e-6, rect.right - rect.left);
  const h = Math.max(1e-6, rect.bottom - rect.top);
  const nx = (svgPoint.x - rect.left) / w;
  const ny = (rect.bottom - svgPoint.y) / h;
  return {
    x: cleanMathNumber(bounds.xMin + nx * (bounds.xMax - bounds.xMin), 4),
    y: cleanMathNumber(bounds.yMin + ny * (bounds.yMax - bounds.yMin), 4),
  };
}

/**
 * Computes the exact clipped mathematical segment of y = mx + b inside `bounds`
 * so even steep slopes stay strictly within the coordinate viewport.
 */
export function computeClippedLineSegment(
  rule: MathematicalRule,
  bounds: CoordinateBounds = GRAPH_BOUNDS_STANDARD
): ClippedLineSegment | null {
  const {slope: m, intercept: b} = sanitizeRule(rule);
  const eps = 1e-9;
  const candidates: Point2D[] = [];

  const pushUnique = (pt: Point2D) => {
    const cx = cleanMathNumber(pt.x, 6);
    const cy = cleanMathNumber(pt.y, 6);
    if (
      cx < bounds.xMin - eps ||
      cx > bounds.xMax + eps ||
      cy < bounds.yMin - eps ||
      cy > bounds.yMax + eps
    ) {
      return;
    }
    const already = candidates.some(
      (c) => Math.abs(c.x - cx) < 1e-5 && Math.abs(c.y - cy) < 1e-5
    );
    if (!already) {
      candidates.push({
        x: clampFiniteMath(cx, bounds.xMin, bounds.xMax, cx),
        y: clampFiniteMath(cy, bounds.yMin, bounds.yMax, cy),
      });
    }
  };

  // Intersect left & right vertical boundaries
  pushUnique({x: bounds.xMin, y: m * bounds.xMin + b});
  pushUnique({x: bounds.xMax, y: m * bounds.xMax + b});

  // Intersect bottom & top horizontal boundaries (when m !== 0)
  if (Math.abs(m) > eps) {
    pushUnique({x: (bounds.yMin - b) / m, y: bounds.yMin});
    pushUnique({x: (bounds.yMax - b) / m, y: bounds.yMax});
  }

  if (candidates.length < 2) {
    return null;
  }

  // Sort left-to-right (then bottom-to-top) for deterministic SVG line orientation
  candidates.sort((a, bPt) => (a.x !== bPt.x ? a.x - bPt.x : a.y - bPt.y));
  return {
    start: candidates[0],
    end: candidates[candidates.length - 1],
  };
}

/**
 * Computes a legible mathematical rise/run right triangle anchored neatly along
 * the visible portion of y = mx + b (null when slope is 0 or line is out of bounds).
 */
export function computeSlopeTriangle(
  rule: MathematicalRule,
  bounds: CoordinateBounds = GRAPH_BOUNDS_STANDARD
): SlopeTriangleGeometry | null {
  const {slope: m, intercept: b} = sanitizeRule(rule);
  if (m === 0) return null;

  const candidateRuns = Math.abs(m) <= 1 ? [2, 1] : [1];
  const preferredAnchors = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7];

  for (const run of candidateRuns) {
    const rise = cleanMathNumber(m * run, 4);
    for (const x1 of preferredAnchors) {
      const y1 = cleanMathNumber(m * x1 + b, 4);
      const x2 = x1 + run;
      const y2 = cleanMathNumber(y1 + rise, 4);
      if (
        x1 >= bounds.xMin + 0.5 &&
        x2 <= bounds.xMax - 0.5 &&
        y1 >= bounds.yMin + 0.5 &&
        y1 <= bounds.yMax - 0.5 &&
        y2 >= bounds.yMin + 0.5 &&
        y2 <= bounds.yMax - 0.5
      ) {
        return {
          p1: {x: x1, y: y1},
          pCorner: {x: x2, y: y1},
          p2: {x: x2, y: y2},
          run,
          rise,
        };
      }
    }
  }
  return null;
}

/**
 * Computes a complete deterministic mathematical snapshot for UI rendering and verification.
 */
export function computeFunctionPatternSnapshot(
  rawRule: MathematicalRule,
  rawActiveInputX: number,
  rawTableInputs: readonly number[],
  bounds: CoordinateBounds = GRAPH_BOUNDS_STANDARD
): FunctionPatternSnapshot {
  const rule = sanitizeRule(rawRule);
  const activeInputX = sanitizeInputX(rawActiveInputX);
  const activeOutputY = evaluateLinearFunction(rule, activeInputX);
  const slopeType = classifySlope(rule.slope);
  // Direct proportionality y = kx requires passing through (0, 0) with a non-zero constant of proportionality (m !== 0)
  const isProportional = rule.intercept === 0 && rule.slope !== 0;
  const yIntercept: Point2D = {x: 0, y: rule.intercept};

  let xInterceptKind: 'single' | 'none' | 'all-real' = 'single';
  let xInterceptX: number | null = null;
  if (rule.slope === 0) {
    if (rule.intercept === 0) {
      xInterceptKind = 'all-real';
    } else {
      xInterceptKind = 'none';
    }
  } else {
    xInterceptKind = 'single';
    xInterceptX = cleanMathNumber(-rule.intercept / rule.slope, 4);
  }

  const tableRows = generateFunctionTable(rule, rawTableInputs, bounds);
  const lineSegment = computeClippedLineSegment(rule, bounds);
  const slopeTriangle = computeSlopeTriangle(rule, bounds);

  return {
    rule,
    activeInputX,
    activeOutputY,
    slopeType,
    isProportional,
    yIntercept,
    xInterceptKind,
    xInterceptX,
    equationText: formatLinearEquation(rule),
    discovererRuleText: formatDiscovererRule(rule),
    explorerRuleText: formatExplorerRule(rule),
    tableRows,
    lineSegment,
    slopeTriangle,
  };
}

/**
 * Evaluates a student's numeric prediction against the mathematical engine's exact output.
 * Never returns generic success without actually verifying the parsed answer.
 */
export function evaluateNumericPrediction(
  rule: MathematicalRule,
  testInputX: number,
  rawAnswer: string,
  tolerance = 1e-4
): NumericPredictionResult {
  const safeRule = sanitizeRule(rule);
  const expectedValue = evaluateLinearFunction(safeRule, testInputX);
  const parsedValue = parseSafeNumericInput(rawAnswer);

  if (parsedValue === null) {
    return {
      valid: false,
      isCorrect: false,
      parsedValue: null,
      expectedValue,
      errorMargin: null,
      feedback:
        'Please enter a valid number (for example: 6, −2, or 3.5) to check your prediction.',
    };
  }

  const errorMargin = cleanMathNumber(Math.abs(parsedValue - expectedValue), 6);
  const isCorrect = errorMargin <= tolerance;

  if (isCorrect) {
    return {
      valid: true,
      isCorrect: true,
      parsedValue,
      expectedValue,
      errorMargin,
      feedback: `Spot on! For input ${formatSignedDisplay(testInputX)}, the rule produces exactly ${formatSignedDisplay(expectedValue)}.`,
    };
  }

  const directionHint =
    parsedValue < expectedValue
      ? 'Your prediction is slightly too low.'
      : 'Your prediction is slightly too high.';

  return {
    valid: true,
    isCorrect: false,
    parsedValue,
    expectedValue,
    errorMargin,
    feedback: `Not quite yet — ${directionHint} Apply the rule step-by-step to input ${formatSignedDisplay(testInputX)} and try again, or reveal the calculated output.`,
  };
}
