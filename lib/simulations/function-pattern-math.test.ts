import assert from 'node:assert/strict';
import test from 'node:test';
import {
  EXPLORER_RULE_PRESETS,
  GRAPH_BOUNDS_STANDARD,
  GRAPH_PLOT_RECT,
  REAL_WORLD_LINEAR_PRESETS,
  classifySlope,
  cleanMathNumber,
  computeClippedLineSegment,
  computeFunctionPatternSnapshot,
  computeSlopeTriangle,
  evaluateLinearFunction,
  evaluateNumericPrediction,
  formatLinearEquation,
  formatMathNumber,
  generateFunctionTable,
  parseSafeNumericInput,
  sanitizeInputX,
  sanitizeRule,
  sanitizeTableInputs,
  svgToWorldPoint,
  worldToSvgPoint,
} from './function-pattern-math';
import {
  FUNCTION_PATTERN_TIER_GUIDES,
  generateFunctionPatternExplanation,
} from './function-pattern-content';

test('1. Addition and multiplication rules across positive, negative, zero, and decimal inputs', () => {
  const add2 = {slope: 1, intercept: 2};
  assert.equal(evaluateLinearFunction(add2, 0), 2);
  assert.equal(evaluateLinearFunction(add2, 4), 6);
  assert.equal(evaluateLinearFunction(add2, -5), -3);
  assert.equal(evaluateLinearFunction(add2, 1.5), 3.5);

  const mul2 = {slope: 2, intercept: 0};
  assert.equal(evaluateLinearFunction(mul2, 0), 0);
  assert.equal(evaluateLinearFunction(mul2, 5), 10);
  assert.equal(evaluateLinearFunction(mul2, -3), -6);
  assert.equal(evaluateLinearFunction(mul2, 2.25), 4.5);

  const combined = {slope: 3, intercept: -4};
  assert.equal(evaluateLinearFunction(combined, 0), -4);
  assert.equal(evaluateLinearFunction(combined, 2), 2);
  assert.equal(evaluateLinearFunction(combined, -2), -10);
  assert.equal(evaluateLinearFunction(combined, 0.5), -2.5);
});

test('2. Linear function y = mx + b across positive, negative, and zero slopes & intercepts', () => {
  // Positive slope & positive intercept
  const posSnap = computeFunctionPatternSnapshot({slope: 2, intercept: 3}, 2, [-2, 0, 2]);
  assert.equal(posSnap.slopeType, 'positive');
  assert.equal(posSnap.isProportional, false);
  assert.equal(posSnap.activeOutputY, 7);
  assert.deepEqual(posSnap.yIntercept, {x: 0, y: 3});
  assert.equal(posSnap.xInterceptKind, 'single');
  assert.equal(posSnap.xInterceptX, -1.5);
  assert.equal(posSnap.equationText, 'y = 2x + 3');

  // Negative slope & positive intercept
  const negSnap = computeFunctionPatternSnapshot({slope: -1.5, intercept: 6}, 4, [0, 2, 4]);
  assert.equal(negSnap.slopeType, 'negative');
  assert.equal(negSnap.activeOutputY, 0);
  assert.equal(negSnap.xInterceptX, 4);
  assert.equal(negSnap.equationText, 'y = −1.5x + 6');

  // Zero slope & positive intercept (horizontal line with no x-intercept)
  const zeroSlopePos = computeFunctionPatternSnapshot({slope: 0, intercept: 4}, -3, [-2, 0, 3]);
  assert.equal(zeroSlopePos.slopeType, 'zero');
  assert.equal(zeroSlopePos.activeOutputY, 4);
  assert.equal(zeroSlopePos.xInterceptKind, 'none');
  assert.equal(zeroSlopePos.xInterceptX, null);
  assert.equal(zeroSlopePos.equationText, 'y = 4');
  assert.equal(zeroSlopePos.slopeTriangle, null);

  // Zero slope & zero intercept (y = 0, entire x-axis — constant zero, NOT non-zero proportional scaling)
  const zeroBoth = computeFunctionPatternSnapshot({slope: 0, intercept: 0}, 5, [-1, 0, 1]);
  assert.equal(zeroBoth.slopeType, 'zero');
  assert.equal(zeroBoth.isProportional, false);
  assert.equal(zeroBoth.xInterceptKind, 'all-real');
  assert.equal(zeroBoth.equationText, 'y = 0');

  // Negative intercept & proportional zero intercept
  assert.equal(formatLinearEquation({slope: 1, intercept: -5}), 'y = x − 5');
  assert.equal(formatLinearEquation({slope: -1, intercept: 0}), 'y = −x');
  assert.equal(classifySlope(-0.5), 'negative');
  assert.equal(classifySlope(0), 'zero');
  assert.equal(classifySlope(0.25), 'positive');
});

test('3. Coordinate generation, world-to-SVG round-trip, clipped line bounds, and slope triangle', () => {
  // Exact world <-> SVG round-trip mapping
  const samplePoints = [
    {x: 0, y: 0},
    {x: -8, y: -10},
    {x: 8, y: 10},
    {x: 2.5, y: -3.5},
  ];
  for (const pt of samplePoints) {
    const svgPt = worldToSvgPoint(pt, GRAPH_BOUNDS_STANDARD, GRAPH_PLOT_RECT);
    const back = svgToWorldPoint(svgPt, GRAPH_BOUNDS_STANDARD, GRAPH_PLOT_RECT);
    assert.ok(Math.abs(back.x - pt.x) < 0.05, `x round-trip drifted: ${pt.x} -> ${back.x}`);
    assert.ok(Math.abs(back.y - pt.y) < 0.05, `y round-trip drifted: ${pt.y} -> ${back.y}`);
  }

  // Steep line clipping strictly inside mathematical bounds
  const steep = computeClippedLineSegment({slope: 5, intercept: 6}, GRAPH_BOUNDS_STANDARD);
  assert.ok(steep !== null, 'Steep line through (0,6) must intersect viewport bounds');
  for (const end of [steep.start, steep.end]) {
    assert.ok(end.x >= GRAPH_BOUNDS_STANDARD.xMin && end.x <= GRAPH_BOUNDS_STANDARD.xMax);
    assert.ok(end.y >= GRAPH_BOUNDS_STANDARD.yMin && end.y <= GRAPH_BOUNDS_STANDARD.yMax);
    assert.ok(
      Math.abs(end.y - (5 * end.x + 6)) < 1e-4,
      'Clipped endpoint must lie exactly on y = 5x + 6'
    );
  }

  // Slope triangle geometry satisfies rise / run === m
  const tri = computeSlopeTriangle({slope: -2, intercept: 4}, GRAPH_BOUNDS_STANDARD);
  assert.ok(tri !== null);
  assert.ok(Math.abs(tri.rise / tri.run - -2) < 1e-6);
  assert.equal(tri.pCorner.x, tri.p2.x);
  assert.equal(tri.pCorner.y, tri.p1.y);

  // Table row differences & proportionality ratios
  const rows = generateFunctionTable({slope: 2, intercept: 0}, [-2, 0, 2, 4]);
  assert.equal(rows.length, 4);
  assert.equal(rows[0].ratioYOverX, 2);
  assert.equal(rows[1].ratioYOverX, null); // x === 0 has no y/x ratio
  assert.equal(rows[2].ratioYOverX, 2);
  assert.equal(rows[2].deltaYFromPrev, 4);
  assert.equal(rows[2].deltaXFromPrev, 2);
});

test('4. Floating-point artifact elimination & zero canonicalization', () => {
  // Classic IEEE-754 traps: 0.1 + 0.2, 0.3 * 3, -0
  assert.equal(cleanMathNumber(0.1 + 0.2), 0.3);
  assert.equal(formatMathNumber(0.1 + 0.2), '0.3');
  assert.equal(formatMathNumber(-0), '0');
  assert.equal(Object.is(cleanMathNumber(-0), -0), false);
  assert.equal(evaluateLinearFunction({slope: 0.1, intercept: 0.2}, 1), 0.3);
  assert.equal(formatMathNumber(2.000000000004), '2');
  assert.equal(formatMathNumber(Number.NaN), '—');
});

test('5. Input sanitization & invalid mathematical inputs', () => {
  const dirtyRule = sanitizeRule({
    slope: Number.NaN,
    intercept: Number.POSITIVE_INFINITY,
  });
  assert.equal(dirtyRule.slope, 1);
  assert.equal(dirtyRule.intercept, 0);

  const clampedRule = sanitizeRule({slope: 99, intercept: -50});
  assert.equal(clampedRule.slope, 5);
  assert.equal(clampedRule.intercept, -8);

  assert.equal(sanitizeInputX(Number.NEGATIVE_INFINITY), 0);
  assert.equal(sanitizeInputX(42), 10);
  assert.equal(sanitizeInputX(-42), -10);

  assert.deepEqual(sanitizeTableInputs([]), [0, 1, 2, 3, 4]);
  assert.deepEqual(sanitizeTableInputs([Number.NaN, 25, -25]), [0, 10, -10]);

  // Safe string parser accepts valid forms & rejects invalid text
  assert.equal(parseSafeNumericInput(' 3.5 '), 3.5);
  assert.equal(parseSafeNumericInput('−4.25'), -4.25);
  assert.equal(parseSafeNumericInput('.5'), 0.5);
  assert.equal(parseSafeNumericInput(''), null);
  assert.equal(parseSafeNumericInput('abc'), null);
  assert.equal(parseSafeNumericInput('12px'), null);
  assert.equal(parseSafeNumericInput('Infinity'), null);
  assert.equal(parseSafeNumericInput('NaN'), null);
});

test('6. Deterministic behavior & real numeric prediction evaluation', () => {
  const snapA = computeFunctionPatternSnapshot({slope: 1.5, intercept: -2}, 2, [-2, 0, 2, 4]);
  const snapB = computeFunctionPatternSnapshot({slope: 1.5, intercept: -2}, 2, [-2, 0, 2, 4]);
  assert.deepEqual(snapA, snapB);

  // Prediction evaluator checks actual student answers against engine output
  const rule = {slope: 2, intercept: 3}; // at x = 4 -> y = 11
  const correct = evaluateNumericPrediction(rule, 4, '11');
  assert.equal(correct.valid, true);
  assert.equal(correct.isCorrect, true);
  assert.equal(correct.expectedValue, 11);

  const wrongLow = evaluateNumericPrediction(rule, 4, '9');
  assert.equal(wrongLow.valid, true);
  assert.equal(wrongLow.isCorrect, false);
  assert.equal(wrongLow.errorMargin, 2);
  assert.ok(wrongLow.feedback.includes('too low'));

  const wrongHigh = evaluateNumericPrediction(rule, 4, '15');
  assert.equal(wrongHigh.valid, true);
  assert.equal(wrongHigh.isCorrect, false);
  assert.ok(wrongHigh.feedback.includes('too high'));

  const invalid = evaluateNumericPrediction(rule, 4, 'hello');
  assert.equal(invalid.valid, false);
  assert.equal(invalid.isCorrect, false);
  assert.equal(invalid.parsedValue, null);

  // Negative decimal prediction test (Innovator: y = 1.5x - 2 at x = -2.5 -> y = -5.75)
  const decPred = evaluateNumericPrediction({slope: 1.5, intercept: -2}, -2.5, '−5.75');
  assert.equal(decPred.valid, true);
  assert.equal(decPred.isCorrect, true);
});

test('7. Guided challenges, presets, and all 3 age-tier guides evaluate accurately', () => {
  assert.ok(EXPLORER_RULE_PRESETS.length >= 5);
  assert.ok(REAL_WORLD_LINEAR_PRESETS.length >= 4);

  // Explorer challenge: requires Multiply by 2 & Input = 5 (output 10)
  const expGuide = FUNCTION_PATTERN_TIER_GUIDES.explorer;
  const expStart = computeFunctionPatternSnapshot(
    expGuide.defaultRule,
    expGuide.defaultActiveInputX,
    expGuide.defaultTableInputs
  );
  assert.equal(expGuide.challenge.checkCompleted(expStart, false).completed, false);
  const expSolved = computeFunctionPatternSnapshot({slope: 2, intercept: 0}, 5, [1, 2, 3, 4, 5]);
  assert.equal(expGuide.challenge.checkCompleted(expSolved, true).completed, true);

  // Discoverer challenge: proportional rule passing through (3, 6) -> m = 2, b = 0
  const discGuide = FUNCTION_PATTERN_TIER_GUIDES.discoverer;
  const discWrongOffset = computeFunctionPatternSnapshot({slope: 1, intercept: 3}, 3, [-1, 0, 1, 2, 3]);
  assert.equal(
    discGuide.challenge.checkCompleted(discWrongOffset, true).completed,
    false,
    'Non-proportional line through (3,6) must NOT pass Discoverer proportional challenge'
  );
  const discSolved = computeFunctionPatternSnapshot({slope: 2, intercept: 0}, 3, [-1, 0, 1, 2, 3]);
  assert.equal(discGuide.challenge.checkCompleted(discSolved, true).completed, true);

  // Innovator challenge: negative slope, y-intercept (0, 6), x-intercept (4, 0) -> y = -1.5x + 6
  const innGuide = FUNCTION_PATTERN_TIER_GUIDES.innovator;
  const innWrongSlope = computeFunctionPatternSnapshot({slope: -1, intercept: 6}, 4, [-2, 0, 2, 4, 6]);
  assert.equal(innGuide.challenge.checkCompleted(innWrongSlope, true).completed, false);
  const innSolved = computeFunctionPatternSnapshot({slope: -1.5, intercept: 6}, 4, [-2, 0, 2, 4, 6]);
  assert.equal(innGuide.challenge.checkCompleted(innSolved, true).completed, true);

  // Validate structure & live explanations across all 3 age tiers
  for (const tier of ['explorer', 'discoverer', 'innovator'] as const) {
    const guide = FUNCTION_PATTERN_TIER_GUIDES[tier];
    assert.ok(guide.learningObjectives.length >= 3);
    assert.equal(guide.prePrediction.options.length, 3);
    assert.ok(guide.knowledgeChecks.length >= 2);
    const snap = computeFunctionPatternSnapshot(
      guide.defaultRule,
      guide.defaultActiveInputX,
      guide.defaultTableInputs
    );
    const expl = generateFunctionPatternExplanation(tier, snap, 'initial');
    assert.ok(expl.headline.length > 5 && expl.body.length > 20);
  }
});

test('8. Stage 9.1 QA Regression: Four-quadrant SVG orientation, tight round-trip (< 0.002), and extreme slope-triangle bounds', () => {
  const originSvg = worldToSvgPoint({x: 0, y: 0}, GRAPH_BOUNDS_STANDARD, GRAPH_PLOT_RECT);

  // Verify all 4 quadrants map to exact mathematical screen directions (+x right, +y up => smaller SVG y)
  const q1 = worldToSvgPoint({x: 3, y: 4}, GRAPH_BOUNDS_STANDARD, GRAPH_PLOT_RECT);
  const q2 = worldToSvgPoint({x: -3, y: 4}, GRAPH_BOUNDS_STANDARD, GRAPH_PLOT_RECT);
  const q3 = worldToSvgPoint({x: -3, y: -4}, GRAPH_BOUNDS_STANDARD, GRAPH_PLOT_RECT);
  const q4 = worldToSvgPoint({x: 3, y: -4}, GRAPH_BOUNDS_STANDARD, GRAPH_PLOT_RECT);
  assert.ok(q1.x > originSvg.x && q1.y < originSvg.y, 'Q1 (+,+) must be upper-right of origin');
  assert.ok(q2.x < originSvg.x && q2.y < originSvg.y, 'Q2 (-,+) must be upper-left of origin');
  assert.ok(q3.x < originSvg.x && q3.y > originSvg.y, 'Q3 (-,-) must be lower-left of origin');
  assert.ok(q4.x > originSvg.x && q4.y > originSvg.y, 'Q4 (+,-) must be lower-right of origin');

  // Tight documented round-trip accuracy (< 0.002 world units across corners, origin, and decimals)
  const precisionPoints = [
    {x: 0, y: 0},
    {x: -8, y: -10},
    {x: 8, y: 10},
    {x: -6.25, y: 7.75},
    {x: 4.5, y: -9.25},
  ];
  for (const pt of precisionPoints) {
    const svgPt = worldToSvgPoint(pt, GRAPH_BOUNDS_STANDARD, GRAPH_PLOT_RECT);
    const back = svgToWorldPoint(svgPt, GRAPH_BOUNDS_STANDARD, GRAPH_PLOT_RECT);
    assert.ok(
      Math.abs(back.x - pt.x) < 0.002,
      `x round-trip exceeded 0.002 tolerance: ${pt.x} -> ${back.x}`
    );
    assert.ok(
      Math.abs(back.y - pt.y) < 0.002,
      `y round-trip exceeded 0.002 tolerance: ${pt.y} -> ${back.y}`
    );
  }

  // Extreme slope + extreme intercept combinations must still produce valid in-bounds lines & slope triangles
  const extremeRules = [
    {slope: 5, intercept: 8},
    {slope: -5, intercept: -8},
    {slope: 5, intercept: -8},
    {slope: -5, intercept: 8},
    {slope: 1, intercept: 8},
    {slope: -1, intercept: -8},
    {slope: 0.25, intercept: 8},
  ];
  for (const rule of extremeRules) {
    const seg = computeClippedLineSegment(rule, GRAPH_BOUNDS_STANDARD);
    assert.ok(seg !== null, `Line ${formatLinearEquation(rule)} should be visible in standard window`);
    for (const end of [seg.start, seg.end]) {
      assert.ok(end.x >= GRAPH_BOUNDS_STANDARD.xMin && end.x <= GRAPH_BOUNDS_STANDARD.xMax);
      assert.ok(end.y >= GRAPH_BOUNDS_STANDARD.yMin && end.y <= GRAPH_BOUNDS_STANDARD.yMax);
      assert.ok(
        Math.abs(end.y - (rule.slope * end.x + rule.intercept)) < 1e-3,
        `Clipped endpoint (${end.x}, ${end.y}) drifted off ${formatLinearEquation(rule)}`
      );
    }

    const tri = computeSlopeTriangle(rule, GRAPH_BOUNDS_STANDARD);
    assert.ok(tri !== null, `Slope triangle for ${formatLinearEquation(rule)} must fit in window`);
    assert.ok(Math.abs(tri.rise / tri.run - rule.slope) < 1e-6);
    assert.ok(tri.p1.x >= GRAPH_BOUNDS_STANDARD.xMin && tri.p2.x <= GRAPH_BOUNDS_STANDARD.xMax);
    assert.ok(tri.p1.y >= GRAPH_BOUNDS_STANDARD.yMin && tri.p1.y <= GRAPH_BOUNDS_STANDARD.yMax);
    assert.ok(tri.p2.y >= GRAPH_BOUNDS_STANDARD.yMin && tri.p2.y <= GRAPH_BOUNDS_STANDARD.yMax);
  }
});

test('9. Stage 9.1 QA Regression: Proportionality rigor, x = 0 ratio safety, symmetric negative decimals, and phrasing', () => {
  // Proportional requires b === 0 AND m !== 0
  assert.equal(computeFunctionPatternSnapshot({slope: 2, intercept: 0}, 1, [-1, 0, 1]).isProportional, true);
  assert.equal(computeFunctionPatternSnapshot({slope: -0.5, intercept: 0}, 2, [-2, 0, 2]).isProportional, true);
  assert.equal(computeFunctionPatternSnapshot({slope: 0, intercept: 0}, 0, [-1, 0, 1]).isProportional, false);
  assert.equal(computeFunctionPatternSnapshot({slope: 2, intercept: 0.5}, 1, [-1, 0, 1]).isProportional, false);
  assert.equal(computeFunctionPatternSnapshot({slope: 0, intercept: 5}, 1, [-1, 0, 1]).isProportional, false);

  // Explicit x = 0 ratio safety (never NaN or Infinity)
  const tableWithZero = generateFunctionTable({slope: 3, intercept: 2}, [-2, 0, 2]);
  assert.equal(tableWithZero[1].x, 0);
  assert.equal(tableWithZero[1].y, 2);
  assert.equal(tableWithZero[1].ratioYOverX, null);

  // Symmetric negative floating-point cleanup & en-dash input support
  assert.equal(cleanMathNumber(-0.1 - 0.2), -0.3);
  assert.equal(cleanMathNumber(-1.005, 2), -1.01);
  assert.equal(cleanMathNumber(1.005, 2), 1.01);
  assert.equal(parseSafeNumericInput('–3.75'), -3.75);
  assert.equal(parseSafeNumericInput('−0'), 0);

  // Discoverer explanation phrasing for negative offset ("subtracts", not "adds −2") and y = 0
  const negOffsetSnap = computeFunctionPatternSnapshot({slope: 2, intercept: -2}, 1, [0, 1, 2]);
  const negExpl = generateFunctionPatternExplanation('discoverer', negOffsetSnap, 'intercept');
  assert.ok(negExpl.body.includes('subtracts 2'), `Expected natural subtraction wording, got: ${negExpl.body}`);
  assert.ok(!negExpl.body.includes('adds −2'), 'Must not say "adds −2"');

  const zeroSnap = computeFunctionPatternSnapshot({slope: 0, intercept: 0}, 0, [-1, 0, 1]);
  const zeroDiscExpl = generateFunctionPatternExplanation('discoverer', zeroSnap, 'initial');
  assert.ok(zeroDiscExpl.body.includes('constant zero rule'));
  const zeroInnExpl = generateFunctionPatternExplanation('innovator', zeroSnap, 'intercept');
  assert.ok(zeroInnExpl.body.includes('constant zero line'));
});
