'use client';

/**
 * Genustride Learn — Function & Pattern Explorer Interactive Mathematics Lab
 *
 * Flagship Mathematics simulation connecting:
 * Input → Mathematical Rule → Output → Pattern → Table → Coordinate Graph
 * across Explorer (8–10), Discoverer (11–13), and Innovator (14–16).
 *
 * Strictly client-side deterministic state (zero auth, zero database, zero
 * tracking, zero background animation loops, zero hydration mismatches).
 */

import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  GitCompare,
  HelpCircle,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  Target,
  Triangle,
} from 'lucide-react';
import type {AgeGroupId} from '@/lib/learning-taxonomy';
import {
  SimulationKnowledgeCheckList,
  SimulationLevelTabs,
  SimulationPredictionCard,
  SimulationSliderControl,
} from '@/components/simulations/simulation-primitives';
import {FunctionPatternStage} from '@/components/simulations/function-pattern-stage';
import {
  EXPLORER_RULE_PRESETS,
  MATH_MODEL_ASSUMPTIONS,
  MAX_INPUT_X,
  MAX_INTERCEPT,
  MAX_SLOPE,
  MIN_INPUT_X,
  MIN_INTERCEPT,
  MIN_SLOPE,
  REAL_WORLD_LINEAR_PRESETS,
  computeFunctionPatternSnapshot,
  evaluateLinearFunction,
  evaluateNumericPrediction,
  formatLinearEquation,
  formatMathNumber,
  formatSignedDisplay,
  parseSafeNumericInput,
  sanitizeInputX,
  sanitizeRule,
  type MathematicalRule,
  type NumericPredictionResult,
  type Point2D,
} from '@/lib/simulations/function-pattern-math';
import {
  FUNCTION_PATTERN_TIER_DESCRIPTIONS,
  FUNCTION_PATTERN_TIER_GUIDES,
  generateFunctionPatternExplanation,
} from '@/lib/simulations/function-pattern-content';

export interface FunctionPatternLabProps {
  initialTier?: AgeGroupId;
}

type ChangedField =
  | 'initial'
  | 'rule'
  | 'slope'
  | 'intercept'
  | 'input'
  | 'table'
  | 'preset';

const DISCOVERER_QUICK_PRESETS: readonly {
  readonly id: string;
  readonly label: string;
  readonly rule: MathematicalRule;
}[] = [
  {id: 'd-2x1', label: '2 × Input + 1', rule: {slope: 2, intercept: 1}},
  {id: 'd-2x', label: '2 × Input (Proportional)', rule: {slope: 2, intercept: 0}},
  {id: 'd-neg1x3', label: '−1 × Input + 3', rule: {slope: -1, intercept: 3}},
  {id: 'd-half-2', label: '0.5 × Input − 2', rule: {slope: 0.5, intercept: -2}},
];

export function FunctionPatternLab({
  initialTier = 'explorer',
}: FunctionPatternLabProps) {
  const [activeTier, setActiveTier] = useState<AgeGroupId>(initialTier);
  const lastInitialTierRef = useRef<AgeGroupId>(initialTier);

  const initialGuide = FUNCTION_PATTERN_TIER_GUIDES[initialTier];

  const [rule, setRule] = useState<MathematicalRule>(initialGuide.defaultRule);
  const [previousRule, setPreviousRule] = useState<MathematicalRule>({
    slope: 1,
    intercept: 0,
  });
  const [activeInputX, setActiveInputX] = useState<number>(
    initialGuide.defaultActiveInputX
  );
  const [tableInputs, setTableInputs] = useState<number[]>([
    ...initialGuide.defaultTableInputs,
  ]);
  const [tableInputDrafts, setTableInputDrafts] = useState<string[]>(
    initialGuide.defaultTableInputs.map((v) => formatMathNumber(v))
  );
  const [tableErrorIndex, setTableErrorIndex] = useState<number | null>(null);

  // Innovator fine-input text drafts & validation flags (for decimal / negative typing)
  const [slopeDraft, setSlopeDraft] = useState<string>(
    formatMathNumber(initialGuide.defaultRule.slope)
  );
  const [interceptDraft, setInterceptDraft] = useState<string>(
    formatMathNumber(initialGuide.defaultRule.intercept)
  );
  const [inputXDraft, setInputXDraft] = useState<string>(
    formatMathNumber(initialGuide.defaultActiveInputX)
  );
  const [slopeError, setSlopeError] = useState<boolean>(false);
  const [interceptError, setInterceptError] = useState<boolean>(false);
  const [inputXError, setInputXError] = useState<boolean>(false);

  // Graph & scenario toggles
  const [showSlopeTriangle, setShowSlopeTriangle] = useState<boolean>(true);
  const [showIntercepts, setShowIntercepts] = useState<boolean>(true);
  const [showReferenceLine, setShowReferenceLine] = useState<boolean>(false);
  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(null);
  const [showAssumptions, setShowAssumptions] = useState<boolean>(false);
  const [showChallengeHint, setShowChallengeHint] = useState<boolean>(false);

  // Guided interaction & prediction states
  const [lastChangedField, setLastChangedField] =
    useState<ChangedField>('initial');
  const [hasTestedChange, setHasTestedChange] = useState<boolean>(false);
  const [selectedPredictionByTier, setSelectedPredictionByTier] = useState<
    Record<AgeGroupId, string | null>
  >({
    explorer: null,
    discoverer: null,
    innovator: null,
  });
  const [selectedChecks, setSelectedChecks] = useState<Record<string, string>>(
    {}
  );

  // Numeric prediction box state
  const [numericGuess, setNumericGuess] = useState<string>('');
  const [numericResult, setNumericResult] =
    useState<NumericPredictionResult | null>(null);
  const [revealedPredictionPoint, setRevealedPredictionPoint] =
    useState<Point2D | null>(null);

  const guide = FUNCTION_PATTERN_TIER_GUIDES[activeTier];

  const applyTierDefaults = (nextTier: AgeGroupId) => {
    const nextGuide = FUNCTION_PATTERN_TIER_GUIDES[nextTier];
    setActiveTier(nextTier);
    setRule(nextGuide.defaultRule);
    setPreviousRule({slope: 1, intercept: 0});
    setActiveInputX(nextGuide.defaultActiveInputX);
    setTableInputs([...nextGuide.defaultTableInputs]);
    setTableInputDrafts(
      nextGuide.defaultTableInputs.map((v) => formatMathNumber(v))
    );
    setTableErrorIndex(null);
    setSlopeDraft(formatMathNumber(nextGuide.defaultRule.slope));
    setInterceptDraft(formatMathNumber(nextGuide.defaultRule.intercept));
    setInputXDraft(formatMathNumber(nextGuide.defaultActiveInputX));
    setSlopeError(false);
    setInterceptError(false);
    setInputXError(false);
    setActiveScenarioId(null);
    setShowReferenceLine(false);
    setShowChallengeHint(false);
    setLastChangedField('initial');
    setHasTestedChange(false);
    setNumericGuess('');
    setNumericResult(null);
    setRevealedPredictionPoint(null);
  };

  // Sync if parent SubjectPageTemplate age filter changes initialTier
  useEffect(() => {
    if (lastInitialTierRef.current !== initialTier) {
      lastInitialTierRef.current = initialTier;
      applyTierDefaults(initialTier);
    }
  }, [initialTier]);

  const snapshot = useMemo(
    () => computeFunctionPatternSnapshot(rule, activeInputX, tableInputs),
    [rule, activeInputX, tableInputs]
  );

  const explanation = useMemo(
    () =>
      generateFunctionPatternExplanation(activeTier, snapshot, lastChangedField),
    [activeTier, snapshot, lastChangedField]
  );

  const challengeStatus = useMemo(
    () => guide.challenge.checkCompleted(snapshot, hasTestedChange),
    [guide.challenge, snapshot, hasTestedChange]
  );

  const activeScenario = useMemo(
    () => REAL_WORLD_LINEAR_PRESETS.find((p) => p.id === activeScenarioId) ?? null,
    [activeScenarioId]
  );

  const updateRule = (nextRule: MathematicalRule, source: ChangedField) => {
    const clean = sanitizeRule(nextRule);
    const ruleUnchanged =
      clean.slope === rule.slope && clean.intercept === rule.intercept;
    if (ruleUnchanged) {
      setSlopeDraft(formatMathNumber(clean.slope));
      setInterceptDraft(formatMathNumber(clean.intercept));
      setSlopeError(false);
      setInterceptError(false);
      return;
    }
    // Keep reference line anchored while comparison mode is active so students
    // can watch the live line pivot/shift cleanly against a fixed baseline.
    if (!showReferenceLine) {
      setPreviousRule(rule);
    }
    setRule(clean);
    setSlopeDraft(formatMathNumber(clean.slope));
    setInterceptDraft(formatMathNumber(clean.intercept));
    setSlopeError(false);
    setInterceptError(false);
    setLastChangedField(source);
    setHasTestedChange(true);
    setNumericGuess('');
    setNumericResult(null);
    setRevealedPredictionPoint(null);
    if (source !== 'preset') {
      setActiveScenarioId(null);
    }
  };

  const handleToggleReferenceLine = () => {
    setShowReferenceLine((currentlyShowing) => {
      if (!currentlyShowing) {
        const sameAsCurrent =
          previousRule.slope === rule.slope &&
          previousRule.intercept === rule.intercept;
        if (sameAsCurrent) {
          // Compare against canonical identity line y = x unless already y = x
          setPreviousRule(
            rule.slope === 1 && rule.intercept === 0
              ? {slope: 2, intercept: 0}
              : {slope: 1, intercept: 0}
          );
        }
      }
      return !currentlyShowing;
    });
  };

  const updateActiveInput = (nextX: number) => {
    const cleanX = sanitizeInputX(nextX);
    setActiveInputX(cleanX);
    setInputXDraft(formatMathNumber(cleanX));
    setInputXError(false);
    setLastChangedField('input');
    setHasTestedChange(true);
  };

  const handleExplorerPreset = (presetRule: MathematicalRule) => {
    updateRule(presetRule, 'rule');
  };

  const handleRealWorldPreset = (presetId: string) => {
    const found = REAL_WORLD_LINEAR_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setActiveScenarioId(found.id);
    setShowReferenceLine(false);
    updateRule(found.rule, 'preset');
    // Keep x in a natural non-negative domain for real-world modeling
    const nextTable = [0, 1, 2, 3, 4];
    setTableInputs(nextTable);
    setTableInputDrafts(nextTable.map((v) => formatMathNumber(v)));
    setTableErrorIndex(null);
    updateActiveInput(2);
  };

  const handleTableDraftChange = (rowIdx: number, raw: string) => {
    setTableInputDrafts((prev) => {
      const next = [...prev];
      next[rowIdx] = raw;
      return next;
    });
    const parsed = parseSafeNumericInput(raw);
    if (parsed === null || parsed < MIN_INPUT_X || parsed > MAX_INPUT_X) {
      setTableErrorIndex(rowIdx);
      return;
    }
    setTableErrorIndex(null);
    setTableInputs((prev) => {
      const next = [...prev];
      next[rowIdx] = parsed;
      return next;
    });
    setLastChangedField('table');
    setHasTestedChange(true);
  };

  const handleTableDraftBlur = (rowIdx: number) => {
    const raw = tableInputDrafts[rowIdx] ?? '';
    const parsed = parseSafeNumericInput(raw);
    if (parsed === null || parsed < MIN_INPUT_X || parsed > MAX_INPUT_X) {
      // Recover cleanly to synchronized table value so table & graph never desync
      setTableInputDrafts((prev) => {
        const next = [...prev];
        next[rowIdx] = formatMathNumber(tableInputs[rowIdx] ?? 0);
        return next;
      });
      setTableErrorIndex((prev) => (prev === rowIdx ? null : prev));
    } else {
      setTableInputDrafts((prev) => {
        const next = [...prev];
        next[rowIdx] = formatMathNumber(parsed);
        return next;
      });
    }
  };

  const handleSlopeDraftChange = (raw: string) => {
    setSlopeDraft(raw);
    const parsed = parseSafeNumericInput(raw);
    if (parsed !== null && parsed >= MIN_SLOPE && parsed <= MAX_SLOPE) {
      setSlopeError(false);
      updateRule({slope: parsed, intercept: rule.intercept}, 'slope');
    } else {
      setSlopeError(true);
    }
  };

  const handleSlopeDraftBlur = () => {
    setSlopeDraft(formatMathNumber(rule.slope));
    setSlopeError(false);
  };

  const handleInterceptDraftChange = (raw: string) => {
    setInterceptDraft(raw);
    const parsed = parseSafeNumericInput(raw);
    if (parsed !== null && parsed >= MIN_INTERCEPT && parsed <= MAX_INTERCEPT) {
      setInterceptError(false);
      updateRule({slope: rule.slope, intercept: parsed}, 'intercept');
    } else {
      setInterceptError(true);
    }
  };

  const handleInterceptDraftBlur = () => {
    setInterceptDraft(formatMathNumber(rule.intercept));
    setInterceptError(false);
  };

  const handleInputXDraftChange = (raw: string) => {
    setInputXDraft(raw);
    const parsed = parseSafeNumericInput(raw);
    if (parsed !== null && parsed >= MIN_INPUT_X && parsed <= MAX_INPUT_X) {
      setInputXError(false);
      updateActiveInput(parsed);
    } else {
      setInputXError(true);
    }
  };

  const handleInputXDraftBlur = () => {
    setInputXDraft(formatMathNumber(activeInputX));
    setInputXError(false);
  };

  const handleCheckNumericPrediction = (e: React.FormEvent) => {
    e.preventDefault();
    const result = evaluateNumericPrediction(
      snapshot.rule,
      guide.numericPrediction.targetInputX,
      numericGuess
    );
    setNumericResult(result);
    if (result.isCorrect) {
      setRevealedPredictionPoint({
        x: guide.numericPrediction.targetInputX,
        y: result.expectedValue,
      });
    }
  };

  const handleRevealNumericPrediction = () => {
    const targetX = guide.numericPrediction.targetInputX;
    const expectedY = evaluateLinearFunction(snapshot.rule, targetX);
    setNumericGuess(formatMathNumber(expectedY));
    setNumericResult({
      valid: true,
      isCorrect: true,
      parsedValue: expectedY,
      expectedValue: expectedY,
      errorMargin: 0,
      feedback: `Calculated output revealed: for input ${formatSignedDisplay(targetX)}, the rule produces exactly ${formatSignedDisplay(expectedY)}.`,
    });
    setRevealedPredictionPoint({x: targetX, y: expectedY});
  };

  const handleReset = () => {
    applyTierDefaults(activeTier);
  };

  const referenceLabel =
    previousRule.slope === 1 && previousRule.intercept === 0
      ? 'Reference: y = x'
      : `Previous: ${formatLinearEquation(previousRule)}`;

  return (
    <div className="space-y-8">
      {/* Level Selector + Header */}
      <div className="rounded-2xl bg-white border border-[#E6EBF2] p-5 sm:p-7 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-[#E6EBF2] pb-5">
          <div className="space-y-1.5">
            <div className="text-xs font-mono font-semibold text-[#315BE8]">
              MATHEMATICS INTERACTIVE WORKBENCH · FUNCTION &amp; PATTERN EXPLORER
            </div>
            <h3 className="text-xl sm:text-2xl font-bold text-[#17243B] tracking-tight">
              {guide.labSubtitle}
            </h3>
            <p className="text-sm text-[#475569] leading-relaxed max-w-3xl">
              {guide.introduction}
            </p>
          </div>
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleReset}
              className="min-h-[42px] px-4 py-2 rounded-lg bg-[#F6F9FF] hover:bg-[#EEF3FF] text-[#17243B] border border-[#E6EBF2] hover:border-[#315BE8]/50 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8]"
            >
              <RotateCcw className="w-4 h-4 text-[#315BE8]" aria-hidden="true" />
              <span>Reset Workbench</span>
            </button>
          </div>
        </div>

        <SimulationLevelTabs
          activeTier={activeTier}
          onChangeTier={applyTierDefaults}
          ariaLabel="Choose Function & Pattern Explorer learning level"
          idPrefix="function-pattern"
          panelId="function-pattern-tabpanel"
          tierDescriptions={FUNCTION_PATTERN_TIER_DESCRIPTIONS}
        />

        {/* Learning Objectives Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
          {guide.learningObjectives.map((obj, idx) => (
            <div
              key={obj}
              className="rounded-xl bg-[#FAF9F6] border border-[#E6EBF2] px-4 py-3 text-xs text-[#17243B] leading-relaxed"
            >
              <span className="font-mono font-bold text-[#315BE8] mr-1.5">
                0{idx + 1}.
              </span>
              <span>{obj}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Main Active Tier Panel */}
      <div
        id="function-pattern-tabpanel"
        role="tabpanel"
        aria-labelledby={`function-pattern-tab-${activeTier}`}
        className="space-y-6"
      >
        {/* Step 1: Pre-Experiment Prediction */}
        <SimulationPredictionCard
          prompt={guide.prePrediction.prompt}
          options={guide.prePrediction.options}
          selectedOptionId={selectedPredictionByTier[activeTier]}
          onSelectOption={(optionId) =>
            setSelectedPredictionByTier((prev) => ({
              ...prev,
              [activeTier]: optionId,
            }))
          }
          subtitle="Pick your prediction, then test it in the math workbench"
        />

        {/* Step 2: Interactive Stage + Controls + Synchronized Table */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT / MAIN COLUMN (Stage + Live Explanation + Quantitative Readouts) */}
          <div className="lg:col-span-7 space-y-5">
            {/* Innovator Live Equation Banner OR Discoverer Live Rule Banner */}
            {activeTier === 'innovator' && (
              <div className="rounded-xl bg-[#17243B] text-white px-5 py-4 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <div className="text-[11px] font-mono text-[#94A3B8] uppercase tracking-wider">
                    Live Linear Function (Slope–Intercept Form)
                  </div>
                  <div className="text-2xl sm:text-3xl font-mono font-bold tracking-tight text-white tabular-nums">
                    {snapshot.equationText}
                  </div>
                </div>
                <div className="text-right space-y-0.5">
                  <div className="text-[11px] font-mono text-[#94A3B8] uppercase tracking-wider">
                    Evaluated At Active Input
                  </div>
                  <div className="text-lg sm:text-xl font-mono font-bold text-[#5EEAD4] tabular-nums">
                    f({formatSignedDisplay(snapshot.activeInputX)}) ={' '}
                    {formatSignedDisplay(snapshot.activeOutputY)}
                  </div>
                </div>
              </div>
            )}

            {activeTier === 'discoverer' && (
              <div className="rounded-xl bg-[#EEF3FF] border border-[#315BE8]/25 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-mono font-semibold text-[#315BE8] uppercase">
                    Active Mathematical Rule
                  </div>
                  <div className="text-lg sm:text-xl font-bold text-[#17243B] font-mono tabular-nums">
                    {snapshot.discovererRuleText}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] font-mono font-semibold text-[#475569] uppercase">
                    Relationship Type
                  </div>
                  <div
                    className={`text-sm font-bold ${
                      snapshot.isProportional
                        ? 'text-[#0F766E]'
                        : snapshot.rule.slope === 0 && snapshot.rule.intercept === 0
                          ? 'text-[#475569]'
                          : 'text-[#B45309]'
                    }`}
                  >
                    {snapshot.isProportional
                      ? 'Proportional · Passes through (0, 0)'
                      : snapshot.rule.slope === 0 && snapshot.rule.intercept === 0
                        ? 'Constant Zero · Lies along x-axis (y = 0)'
                        : `Non-Proportional · Crosses (0, ${formatSignedDisplay(snapshot.rule.intercept)})`}
                  </div>
                </div>
              </div>
            )}

            {/* Innovator / Discoverer Visual Overlay Controls */}
            {activeTier !== 'explorer' && (
              <div className="flex flex-wrap items-center gap-2">
                {activeTier === 'innovator' && (
                  <>
                    <button
                      type="button"
                      aria-pressed={showSlopeTriangle}
                      onClick={() => setShowSlopeTriangle((v) => !v)}
                      className={`min-h-[40px] px-3.5 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                        showSlopeTriangle
                          ? 'bg-[#EAF8F7] text-[#0F766E] border-[#16A6A0]'
                          : 'bg-white text-[#475569] border-[#E6EBF2] hover:border-[#315BE8]/50'
                      }`}
                    >
                      <Triangle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Slope Triangle (Rise/Run)</span>
                    </button>

                    <button
                      type="button"
                      aria-pressed={showIntercepts}
                      onClick={() => setShowIntercepts((v) => !v)}
                      className={`min-h-[40px] px-3.5 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                        showIntercepts
                          ? 'bg-[#EAF8F7] text-[#0F766E] border-[#16A6A0]'
                          : 'bg-white text-[#475569] border-[#E6EBF2] hover:border-[#315BE8]/50'
                      }`}
                    >
                      <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Axis Intercepts</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  aria-pressed={showReferenceLine}
                  onClick={handleToggleReferenceLine}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                    showReferenceLine
                      ? 'bg-[#EEF3FF] text-[#315BE8] border-[#315BE8]'
                      : 'bg-white text-[#475569] border-[#E6EBF2] hover:border-[#315BE8]/50'
                  }`}
                >
                  <GitCompare className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Compare Reference Line</span>
                </button>
              </div>
            )}

            {/* Primary Mathematical Visual Stage */}
            <FunctionPatternStage
              tier={activeTier}
              snapshot={snapshot}
              onSelectPoint={updateActiveInput}
              showSlopeTriangle={showSlopeTriangle}
              showIntercepts={showIntercepts}
              showReferenceLine={showReferenceLine}
              referenceRule={previousRule}
              referenceLabel={referenceLabel}
              revealedPredictionPoint={revealedPredictionPoint}
              axisLabels={
                activeTier === 'innovator' && activeScenario
                  ? {
                      x: `${activeScenario.xLabel} (${activeScenario.xUnit})`,
                      y: `${activeScenario.yLabel} (${activeScenario.yUnit})`,
                    }
                  : null
              }
            />

            {/* Innovator Quantitative Metrics Strip */}
            {activeTier === 'innovator' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl bg-white border border-[#E6EBF2] p-3.5">
                  <div className="text-[11px] font-mono text-[#64748B] uppercase">
                    Slope (m)
                  </div>
                  <div className="text-lg font-mono font-bold text-[#315BE8] tabular-nums mt-0.5">
                    {formatSignedDisplay(snapshot.rule.slope)}
                  </div>
                  <div className="text-[11px] text-[#475569] mt-0.5">
                    {snapshot.slopeType === 'positive'
                      ? 'Rising left → right'
                      : snapshot.slopeType === 'negative'
                        ? 'Falling left → right'
                        : 'Horizontal (zero)'}
                  </div>
                </div>

                <div className="rounded-xl bg-white border border-[#E6EBF2] p-3.5">
                  <div className="text-[11px] font-mono text-[#64748B] uppercase">
                    y-Intercept (b)
                  </div>
                  <div className="text-lg font-mono font-bold text-[#0F766E] tabular-nums mt-0.5">
                    (0, {formatSignedDisplay(snapshot.yIntercept.y)})
                  </div>
                  <div className="text-[11px] text-[#475569] mt-0.5">
                    Value when x = 0
                  </div>
                </div>

                <div className="rounded-xl bg-white border border-[#E6EBF2] p-3.5">
                  <div className="text-[11px] font-mono text-[#64748B] uppercase">
                    x-Intercept
                  </div>
                  <div className="text-lg font-mono font-bold text-[#B45309] tabular-nums mt-0.5">
                    {snapshot.xInterceptKind === 'single' &&
                    snapshot.xInterceptX !== null
                      ? `(${formatSignedDisplay(snapshot.xInterceptX)}, 0)`
                      : snapshot.xInterceptKind === 'all-real'
                        ? 'All real x'
                        : 'None'}
                  </div>
                  <div className="text-[11px] text-[#475569] mt-0.5">
                    Where y = 0
                  </div>
                </div>

                <div className="rounded-xl bg-white border border-[#E6EBF2] p-3.5">
                  <div className="text-[11px] font-mono text-[#64748B] uppercase">
                    Origin Test
                  </div>
                  <div className="text-sm font-bold text-[#17243B] mt-1">
                    {snapshot.isProportional
                      ? 'Proportional'
                      : snapshot.rule.slope === 0 && snapshot.rule.intercept === 0
                        ? 'Constant Zero'
                        : 'Non-Proportional'}
                  </div>
                  <div className="text-[11px] text-[#475569] mt-0.5">
                    {snapshot.isProportional
                      ? 'Passes (0, 0), m ≠ 0'
                      : snapshot.rule.slope === 0 && snapshot.rule.intercept === 0
                        ? 'y = 0 (zero slope)'
                        : 'Vertical shift b'}
                  </div>
                </div>
              </div>
            )}

            {/* Live "Why Did It Change?" Mathematical Explanation */}
            <div
              aria-live="polite"
              className="rounded-xl bg-white border border-[#E6EBF2] p-5 space-y-1.5"
            >
              <div className="text-xs font-mono font-semibold text-[#16A6A0] uppercase">
                Live Mathematical Observation
              </div>
              <h4 className="text-base font-bold text-[#17243B]">
                {explanation.headline}
              </h4>
              <p className="text-sm text-[#475569] leading-relaxed">
                {explanation.body}
              </p>
            </div>
          </div>

          {/* RIGHT COLUMN (Age-Appropriate Controls + Synchronized Table + Numeric Prediction) */}
          <div className="lg:col-span-5 space-y-5">
            {/* CONTROLS CARD */}
            <div className="rounded-xl bg-white border border-[#E6EBF2] p-5 space-y-5">
              <div className="flex items-center justify-between gap-2 border-b border-[#E6EBF2] pb-3">
                <div className="text-sm font-bold text-[#17243B]">
                  {activeTier === 'explorer'
                    ? 'Pattern Machine Controls'
                    : activeTier === 'discoverer'
                      ? 'Rule & Input Controls'
                      : 'Linear Function Parameters'}
                </div>
                <div className="text-xs font-mono text-[#64748B]">
                  Live Updates
                </div>
              </div>

              {/* EXPLORER CONTROLS */}
              {activeTier === 'explorer' && (
                <div className="space-y-5">
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-[#17243B]">
                      1. Choose a Pattern Rule
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {EXPLORER_RULE_PRESETS.map((preset) => {
                        const isActive =
                          snapshot.rule.slope === preset.rule.slope &&
                          snapshot.rule.intercept === preset.rule.intercept;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            aria-pressed={isActive}
                            onClick={() => handleExplorerPreset(preset.rule)}
                            className={`min-h-[44px] px-3 py-2 rounded-lg border text-xs sm:text-sm font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                              isActive
                                ? 'bg-[#315BE8] text-white border-[#315BE8]'
                                : 'bg-[#F6F9FF] text-[#17243B] border-[#E6EBF2] hover:border-[#315BE8]/60'
                            }`}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#17243B]">
                        2. Pick Your Input Number
                      </span>
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label="Decrease input by 1"
                          onClick={() =>
                            updateActiveInput(Math.max(0, activeInputX - 1))
                          }
                          disabled={activeInputX <= 0}
                          className="min-w-[40px] min-h-[40px] rounded-lg border border-[#E6EBF2] bg-white hover:bg-[#F6F9FF] disabled:opacity-40 inline-flex items-center justify-center cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8]"
                        >
                          <Minus className="w-4 h-4 text-[#17243B]" aria-hidden="true" />
                        </button>
                        <span className="min-w-[36px] text-center font-mono font-bold text-base text-[#315BE8] tabular-nums">
                          {formatMathNumber(activeInputX)}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase input by 1"
                          onClick={() =>
                            updateActiveInput(Math.min(10, activeInputX + 1))
                          }
                          disabled={activeInputX >= 10}
                          className="min-w-[40px] min-h-[40px] rounded-lg border border-[#E6EBF2] bg-white hover:bg-[#F6F9FF] disabled:opacity-40 inline-flex items-center justify-center cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8]"
                        >
                          <Plus className="w-4 h-4 text-[#17243B]" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <SimulationSliderControl
                      id="math-exp-input-slider"
                      label="Slide Input Blocks"
                      value={Math.max(0, Math.min(10, Math.round(activeInputX)))}
                      min={0}
                      max={10}
                      step={1}
                      unit="blocks"
                      minLabel="0"
                      maxLabel="10"
                      onChange={(val) => updateActiveInput(val)}
                    />
                  </div>
                </div>
              )}

              {/* DISCOVERER CONTROLS */}
              {activeTier === 'discoverer' && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-[#17243B]">
                      Quick Rule Starters
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {DISCOVERER_QUICK_PRESETS.map((preset) => {
                        const isActive =
                          snapshot.rule.slope === preset.rule.slope &&
                          snapshot.rule.intercept === preset.rule.intercept;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            aria-pressed={isActive}
                            onClick={() => updateRule(preset.rule, 'preset')}
                            className={`min-h-[40px] px-3 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                              isActive
                                ? 'bg-[#315BE8] text-white border-[#315BE8]'
                                : 'bg-[#F6F9FF] text-[#17243B] border-[#E6EBF2] hover:border-[#315BE8]/50'
                            }`}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <SimulationSliderControl
                    id="math-disc-multiplier"
                    label="Multiplier (Step per +1 Input)"
                    value={snapshot.rule.slope}
                    min={-4}
                    max={4}
                    step={0.5}
                    unit=""
                    displayValue={formatSignedDisplay(snapshot.rule.slope)}
                    helperText="Tilts the line"
                    minLabel="−4"
                    maxLabel="+4"
                    onChange={(val) =>
                      updateRule(
                        {slope: val, intercept: snapshot.rule.intercept},
                        'slope'
                      )
                    }
                  />

                  <SimulationSliderControl
                    id="math-disc-offset"
                    label="Starting Offset (Output when Input = 0)"
                    value={snapshot.rule.intercept}
                    min={-6}
                    max={6}
                    step={0.5}
                    unit=""
                    displayValue={formatSignedDisplay(snapshot.rule.intercept)}
                    helperText="0 = proportional"
                    minLabel="−6"
                    maxLabel="+6"
                    onChange={(val) =>
                      updateRule(
                        {slope: snapshot.rule.slope, intercept: val},
                        'intercept'
                      )
                    }
                  />

                  <SimulationSliderControl
                    id="math-disc-input-x"
                    label="Active Test Input (x)"
                    value={Math.max(-8, Math.min(8, snapshot.activeInputX))}
                    min={-8}
                    max={8}
                    step={0.5}
                    unit=""
                    displayValue={formatSignedDisplay(snapshot.activeInputX)}
                    minLabel="−8"
                    maxLabel="+8"
                    onChange={updateActiveInput}
                  />
                </div>
              )}

              {/* INNOVATOR CONTROLS */}
              {activeTier === 'innovator' && (
                <div className="space-y-4">
                  {/* Real-world linear presets */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#17243B]">
                        Real-World Linear Models
                      </span>
                      {activeScenario && (
                        <button
                          type="button"
                          onClick={() => setActiveScenarioId(null)}
                          className="text-xs font-semibold text-[#315BE8] hover:underline cursor-pointer"
                        >
                          Clear Context
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {REAL_WORLD_LINEAR_PRESETS.map((preset) => {
                        const isActive = activeScenarioId === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            aria-pressed={isActive}
                            onClick={() => handleRealWorldPreset(preset.id)}
                            className={`min-h-[42px] px-3 py-2 rounded-lg border text-left text-xs transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                              isActive
                                ? 'bg-[#EAF8F7] text-[#0F766E] border-[#16A6A0] font-bold'
                                : 'bg-[#F6F9FF] text-[#17243B] border-[#E6EBF2] hover:border-[#315BE8]/50 font-semibold'
                            }`}
                          >
                            <span className="block">{preset.title}</span>
                            <span className="block font-mono text-[11px] opacity-80">
                              {formatLinearEquation(preset.rule)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    {activeScenario && (
                      <div className="rounded-lg bg-[#EAF8F7] border border-[#16A6A0]/40 px-3 py-2 text-xs text-[#17243B]">
                        <strong className="font-bold text-[#0F766E]">
                          {activeScenario.title}:{' '}
                        </strong>
                        {activeScenario.summary}
                      </div>
                    )}
                  </div>

                  {/* Slope m slider + fine numeric box */}
                  <div className="space-y-1.5">
                    <SimulationSliderControl
                      id="math-inn-slope"
                      label="Slope (m = rise / run)"
                      value={snapshot.rule.slope}
                      min={MIN_SLOPE}
                      max={MAX_SLOPE}
                      step={0.5}
                      unit=""
                      displayValue={formatSignedDisplay(snapshot.rule.slope)}
                      minLabel="−5"
                      maxLabel="+5"
                      onChange={(val) =>
                        updateRule(
                          {slope: val, intercept: snapshot.rule.intercept},
                          'slope'
                        )
                      }
                    />
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <label htmlFor="math-inn-slope-exact" className="text-[#475569]">
                        Exact m ({MIN_SLOPE} to {MAX_SLOPE}):
                      </label>
                      <input
                        id="math-inn-slope-exact"
                        type="text"
                        inputMode="decimal"
                        aria-invalid={slopeError}
                        value={slopeDraft}
                        onChange={(e) => handleSlopeDraftChange(e.target.value)}
                        onBlur={handleSlopeDraftBlur}
                        className={`w-24 min-h-[40px] px-2.5 py-1 rounded-lg border bg-white font-mono text-xs text-[#17243B] text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                          slopeError ? 'border-[#DC2626]' : 'border-[#CBD5E1]'
                        }`}
                      />
                    </div>
                    {slopeError && (
                      <p className="text-[11px] text-[#B91C1C]">
                        Enter a number from {MIN_SLOPE} to {MAX_SLOPE}.
                      </p>
                    )}
                  </div>

                  {/* y-Intercept b slider + fine numeric box */}
                  <div className="space-y-1.5">
                    <SimulationSliderControl
                      id="math-inn-intercept"
                      label="y-Intercept (b)"
                      value={snapshot.rule.intercept}
                      min={MIN_INTERCEPT}
                      max={MAX_INTERCEPT}
                      step={0.5}
                      unit=""
                      displayValue={formatSignedDisplay(snapshot.rule.intercept)}
                      minLabel="−8"
                      maxLabel="+8"
                      onChange={(val) =>
                        updateRule(
                          {slope: snapshot.rule.slope, intercept: val},
                          'intercept'
                        )
                      }
                    />
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <label htmlFor="math-inn-b-exact" className="text-[#475569]">
                        Exact b ({MIN_INTERCEPT} to {MAX_INTERCEPT}):
                      </label>
                      <input
                        id="math-inn-b-exact"
                        type="text"
                        inputMode="decimal"
                        aria-invalid={interceptError}
                        value={interceptDraft}
                        onChange={(e) =>
                          handleInterceptDraftChange(e.target.value)
                        }
                        onBlur={handleInterceptDraftBlur}
                        className={`w-24 min-h-[40px] px-2.5 py-1 rounded-lg border bg-white font-mono text-xs text-[#17243B] text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                          interceptError ? 'border-[#DC2626]' : 'border-[#CBD5E1]'
                        }`}
                      />
                    </div>
                    {interceptError && (
                      <p className="text-[11px] text-[#B91C1C]">
                        Enter a number from {MIN_INTERCEPT} to {MAX_INTERCEPT}.
                      </p>
                    )}
                  </div>

                  {/* Active test x slider + fine numeric box */}
                  <div className="space-y-1.5">
                    <SimulationSliderControl
                      id="math-inn-input-x"
                      label="Inspect Coordinate Input (x)"
                      value={Math.max(-8, Math.min(8, snapshot.activeInputX))}
                      min={-8}
                      max={8}
                      step={0.5}
                      unit=""
                      displayValue={formatSignedDisplay(snapshot.activeInputX)}
                      minLabel="−8"
                      maxLabel="+8"
                      onChange={updateActiveInput}
                    />
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <label htmlFor="math-inn-x-exact" className="text-[#475569]">
                        Exact x ({MIN_INPUT_X} to {MAX_INPUT_X}):
                      </label>
                      <input
                        id="math-inn-x-exact"
                        type="text"
                        inputMode="decimal"
                        aria-invalid={inputXError}
                        value={inputXDraft}
                        onChange={(e) => handleInputXDraftChange(e.target.value)}
                        onBlur={handleInputXDraftBlur}
                        className={`w-24 min-h-[40px] px-2.5 py-1 rounded-lg border bg-white font-mono text-xs text-[#17243B] text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                          inputXError ? 'border-[#DC2626]' : 'border-[#CBD5E1]'
                        }`}
                      />
                    </div>
                    {inputXError && (
                      <p className="text-[11px] text-[#B91C1C]">
                        Enter a number from {MIN_INPUT_X} to {MAX_INPUT_X}.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* SYNCHRONIZED INPUT–OUTPUT TABLE */}
            <div className="rounded-xl bg-white border border-[#E6EBF2] p-5 space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <h4 className="text-sm font-bold text-[#17243B]">
                  {activeTier === 'explorer'
                    ? 'Input → Output Pattern Table'
                    : activeTier === 'discoverer'
                      ? 'Editable Input–Output Table & Ordered Pairs'
                      : 'Synchronized Function Table (Δy / Δx)'}
                </h4>
                <span className="text-[11px] text-[#64748B]">
                  {activeTier === 'explorer'
                    ? 'Click any row to test'
                    : 'Edit inputs or click a row'}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[290px] text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-[#E6EBF2] text-[11px] font-mono text-[#64748B] uppercase">
                      <th className="py-2 pr-2 whitespace-nowrap">
                        {activeTier === 'explorer' ? 'Input' : 'x (Input)'}
                      </th>
                      <th className="py-2 px-2 whitespace-nowrap">
                        {activeTier === 'explorer' ? 'Output' : 'y (Output)'}
                      </th>
                      {activeTier === 'discoverer' && (
                        <>
                          <th className="py-2 px-2 whitespace-nowrap">Ordered Pair</th>
                          <th className="py-2 pl-2 text-right whitespace-nowrap">y ÷ x</th>
                        </>
                      )}
                      {activeTier === 'innovator' && (
                        <>
                          <th className="py-2 px-2 whitespace-nowrap">(x, y)</th>
                          <th className="py-2 pl-2 text-right whitespace-nowrap">Δy / Δx</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF2F8] font-mono tabular-nums">
                    {snapshot.tableRows.map((row) => {
                      const isSelected =
                        Math.abs(row.x - snapshot.activeInputX) < 1e-4;
                      const slopeRatio =
                        row.deltaXFromPrev !== null &&
                        row.deltaXFromPrev !== 0 &&
                        row.deltaYFromPrev !== null
                          ? formatSignedDisplay(
                              row.deltaYFromPrev / row.deltaXFromPrev,
                              3
                            )
                          : '—';

                      return (
                        <tr
                          key={`row-${row.index}`}
                          onClick={() => updateActiveInput(row.x)}
                          className={`cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-[#EEF3FF] text-[#17243B] font-bold'
                              : 'hover:bg-[#FAFBFD] text-[#17243B]'
                          }`}
                        >
                          <td className="py-1.5 pr-2 whitespace-nowrap">
                            {activeTier === 'explorer' ? (
                              <button
                                type="button"
                                aria-pressed={isSelected}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateActiveInput(row.x);
                                }}
                                className="min-w-[40px] min-h-[40px] px-2.5 py-1 rounded-md font-bold text-[#315BE8] hover:bg-white/80 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8]"
                              >
                                {formatMathNumber(row.x)}
                              </button>
                            ) : (
                              <input
                                type="text"
                                inputMode="decimal"
                                aria-label={`Edit input x for row ${row.index + 1}`}
                                aria-invalid={tableErrorIndex === row.index}
                                value={tableInputDrafts[row.index] ?? ''}
                                onClick={(e) => e.stopPropagation()}
                                onChange={(e) =>
                                  handleTableDraftChange(
                                    row.index,
                                    e.target.value
                                  )
                                }
                                onBlur={() => handleTableDraftBlur(row.index)}
                                className={`w-16 min-h-[40px] px-2 py-1 rounded-md border text-xs font-mono text-[#17243B] bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                                  tableErrorIndex === row.index
                                    ? 'border-[#DC2626]'
                                    : 'border-[#CBD5E1]'
                                }`}
                              />
                            )}
                          </td>
                          <td className="py-1.5 px-2 font-bold text-[#0F766E] whitespace-nowrap">
                            {formatSignedDisplay(row.y)}
                          </td>
                          {activeTier === 'discoverer' && (
                            <>
                              <td className="py-1.5 px-2 text-[#475569] whitespace-nowrap">
                                <button
                                  type="button"
                                  aria-pressed={isSelected}
                                  aria-label={`Inspect ordered pair (${formatSignedDisplay(row.x)}, ${formatSignedDisplay(row.y)}) on graph`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    updateActiveInput(row.x);
                                  }}
                                  className="min-h-[40px] px-1.5 rounded-md hover:text-[#315BE8] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8]"
                                >
                                  ({formatSignedDisplay(row.x)},{' '}
                                  {formatSignedDisplay(row.y)})
                                </button>
                              </td>
                              <td
                                className="py-1.5 pl-2 text-right text-[#475569] whitespace-nowrap"
                                title={
                                  row.ratioYOverX === null
                                    ? 'Undefined when x = 0 (cannot divide by zero)'
                                    : undefined
                                }
                              >
                                {row.ratioYOverX !== null ? (
                                  formatSignedDisplay(row.ratioYOverX, 2)
                                ) : (
                                  <span aria-label="Undefined when x equals 0">
                                    — <span className="font-sans text-[10px] text-[#64748B]">(x=0)</span>
                                  </span>
                                )}
                              </td>
                            </>
                          )}
                          {activeTier === 'innovator' && (
                            <>
                              <td className="py-1.5 px-2 text-[#475569] whitespace-nowrap">
                                <button
                                  type="button"
                                  aria-pressed={isSelected}
                                  aria-label={`Inspect coordinate (${formatSignedDisplay(row.x)}, ${formatSignedDisplay(row.y)}) on graph`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    updateActiveInput(row.x);
                                  }}
                                  className="min-h-[40px] px-1.5 rounded-md hover:text-[#315BE8] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8]"
                                >
                                  ({formatSignedDisplay(row.x)},{' '}
                                  {formatSignedDisplay(row.y)})
                                </button>
                              </td>
                              <td className="py-1.5 pl-2 text-right text-[#315BE8] whitespace-nowrap">
                                {slopeRatio}
                              </td>
                            </>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {tableErrorIndex !== null && (
                <p className="text-xs text-[#B91C1C]">
                  Enter a valid number between {MIN_INPUT_X} and {MAX_INPUT_X}. Leaving the field restores the last valid input.
                </p>
              )}
            </div>

            {/* NUMERIC PREDICTION INTERACTION CARD */}
            <form
              onSubmit={handleCheckNumericPrediction}
              className="rounded-xl bg-[#FAF9F6] border border-[#E6EBF2] p-5 space-y-3"
            >
              <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#315BE8] uppercase">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{guide.numericPrediction.title}</span>
              </div>
              <p className="text-xs sm:text-sm text-[#17243B] leading-relaxed">
                {guide.numericPrediction.prompt(snapshot.rule)}
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor="math-numeric-prediction" className="sr-only">
                  Predicted output number
                </label>
                <input
                  id="math-numeric-prediction"
                  type="text"
                  inputMode="decimal"
                  value={numericGuess}
                  onChange={(e) => {
                    setNumericGuess(e.target.value);
                    setNumericResult(null);
                  }}
                  placeholder={guide.numericPrediction.placeholder}
                  className="flex-1 min-w-[140px] min-h-[42px] px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white font-mono text-sm text-[#17243B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8]"
                />
                <button
                  type="submit"
                  className="min-h-[42px] px-4 py-2 rounded-lg bg-[#315BE8] hover:bg-[#2548C9] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] focus-visible:ring-offset-2"
                >
                  Check
                </button>
                <button
                  type="button"
                  onClick={handleRevealNumericPrediction}
                  className="min-h-[42px] px-3.5 py-2 rounded-lg bg-white hover:bg-[#F6F9FF] text-[#17243B] border border-[#E6EBF2] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8]"
                >
                  <Eye className="w-3.5 h-3.5 text-[#315BE8]" aria-hidden="true" />
                  <span>Reveal</span>
                </button>
              </div>

              {numericResult && (
                <div
                  aria-live="polite"
                  className={`p-3 rounded-lg border text-xs leading-relaxed ${
                    numericResult.isCorrect
                      ? 'bg-[#EAF8F7] border-[#16A6A0]/60 text-[#17243B]'
                      : 'bg-[#FEF6EB] border-[#F3A644]/60 text-[#17243B]'
                  }`}
                >
                  {numericResult.feedback}
                </div>
              )}
            </form>
          </div>
        </div>

        {/* Step 3: Guided Mathematical Challenge */}
        <div
          className={`rounded-xl border p-5 sm:p-6 space-y-3 ${
            challengeStatus.completed
              ? 'bg-[#EAF8F7] border-[#16A6A0]'
              : 'bg-white border-[#E6EBF2]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase text-[#315BE8]">
              {challengeStatus.completed ? (
                <CheckCircle2
                  className="w-4 h-4 text-[#0F766E]"
                  aria-hidden="true"
                />
              ) : (
                <Target className="w-4 h-4 text-[#315BE8]" aria-hidden="true" />
              )}
              <span
                className={
                  challengeStatus.completed ? 'text-[#0F766E]' : 'text-[#315BE8]'
                }
              >
                {challengeStatus.completed
                  ? 'Challenge Verified!'
                  : 'Step 2 · Guided Pattern Challenge'}
              </span>
            </div>

            <button
              type="button"
              aria-expanded={showChallengeHint}
              onClick={() => setShowChallengeHint((v) => !v)}
              className="min-h-[40px] px-3.5 py-1.5 rounded-lg border border-[#E6EBF2] bg-white hover:bg-[#F6F9FF] text-xs font-semibold text-[#475569] inline-flex items-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8]"
            >
              <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{showChallengeHint ? 'Hide Hint' : 'Need a Hint?'}</span>
            </button>
          </div>

          <h4 className="text-base sm:text-lg font-bold text-[#17243B]">
            {guide.challenge.title}
          </h4>
          <p className="text-sm text-[#475569] leading-relaxed">
            {guide.challenge.goal}
          </p>

          <div
            aria-live="polite"
            className="text-xs sm:text-sm font-semibold text-[#17243B] pt-1"
          >
            {challengeStatus.progressMessage}
          </div>

          {showChallengeHint && (
            <div className="rounded-lg bg-[#FAF9F6] border border-[#E6EBF2] px-4 py-3 text-xs text-[#475569] leading-relaxed">
              <strong className="text-[#17243B]">Hint: </strong>
              {guide.challenge.hint}
            </div>
          )}
        </div>

        {/* Step 4: Conceptual Self-Checks (Unscored) */}
        <div className="space-y-3">
          <div className="text-xs font-mono font-semibold text-[#315BE8] uppercase">
            Step 3 · Quick Concept Checks (Unscored)
          </div>
          <SimulationKnowledgeCheckList
            checks={guide.knowledgeChecks}
            selectedAnswers={selectedChecks}
            onSelectAnswer={(checkId, optionId) =>
              setSelectedChecks((prev) => ({...prev, [checkId]: optionId}))
            }
          />
        </div>

        {/* Innovator Expandable Mathematical Model & Precision Assumptions */}
        {activeTier === 'innovator' && (
          <div className="rounded-xl bg-white border border-[#E6EBF2] overflow-hidden">
            <button
              type="button"
              aria-expanded={showAssumptions}
              onClick={() => setShowAssumptions((v) => !v)}
              className="w-full min-h-[48px] px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#FAFBFD] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8]"
            >
              <span className="text-xs sm:text-sm font-bold text-[#17243B]">
                Mathematical Model &amp; Precision Notes
              </span>
              {showAssumptions ? (
                <ChevronUp className="w-4 h-4 text-[#64748B]" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#64748B]" aria-hidden="true" />
              )}
            </button>
            {showAssumptions && (
              <div className="border-t border-[#E6EBF2] px-5 py-4 grid grid-cols-1 md:grid-cols-2 gap-4 bg-[#FAF9F6]">
                {MATH_MODEL_ASSUMPTIONS.map((item) => (
                  <div key={item.title} className="space-y-1">
                    <div className="text-xs font-bold text-[#17243B]">
                      {item.title}
                    </div>
                    <p className="text-xs text-[#475569] leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
