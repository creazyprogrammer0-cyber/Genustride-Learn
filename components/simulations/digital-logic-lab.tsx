'use client';

/**
 * Genustride Learn — Logic Gates & Digital Circuits Explorer Interactive Lab
 *
 * Flagship Technology & Computing simulation demonstrating:
 * Input Signals → Logic Gates → Output Signals → Binary Representation → Digital Circuits
 * across Explorer (8–10), Discoverer (11–13), and Innovator (14–16).
 *
 * Strictly client-side deterministic state (zero auth, zero database, zero
 * tracking, zero eval, zero inline styles, zero hydration mismatches).
 */

import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Cpu,
  Eye,
  HelpCircle,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import type {AgeGroupId} from '@/lib/learning-taxonomy';
import {
  SimulationKnowledgeCheckList,
  SimulationLevelTabs,
  SimulationPredictionCard,
} from '@/components/simulations/simulation-primitives';
import {DigitalLogicStage} from '@/components/simulations/digital-logic-stage';
import {
  GATE_METADATA,
  buildDefaultInputsForCircuit,
  evaluateCircuit,
  evaluateLogicPrediction,
  generateTruthTable,
  getCircuitById,
  getCircuitsForTier,
  toggleBit,
  type Bit,
  type LogicPredictionEvaluation,
} from '@/lib/simulations/digital-logic-computing';
import {
  DIGITAL_LOGIC_TIER_DESCRIPTIONS,
  DIGITAL_LOGIC_TIER_GUIDES,
  generateDigitalLogicExplanation,
} from '@/lib/simulations/digital-logic-content';

export interface DigitalLogicLabProps {
  initialTier?: AgeGroupId;
}

export function DigitalLogicLab({
  initialTier = 'explorer',
}: DigitalLogicLabProps) {
  const [activeTier, setActiveTier] = useState<AgeGroupId>(initialTier);
  const lastInitialTierRef = useRef<AgeGroupId>(initialTier);

  const tierGuide = DIGITAL_LOGIC_TIER_GUIDES[activeTier];
  const tierCircuits = useMemo(
    () => getCircuitsForTier(activeTier),
    [activeTier]
  );

  const [selectedCircuitId, setSelectedCircuitId] = useState<string>(
    DIGITAL_LOGIC_TIER_GUIDES[initialTier].defaultCircuitId
  );
  const [inputValues, setInputValues] = useState<Record<string, Bit>>(() => {
    const startCircuit = getCircuitById(
      DIGITAL_LOGIC_TIER_GUIDES[initialTier].defaultCircuitId
    );
    return buildDefaultInputsForCircuit(
      startCircuit,
      DIGITAL_LOGIC_TIER_GUIDES[initialTier].defaultInputs
    );
  });

  // Step-by-step gate trace focus (null = show full circuit)
  const [activeTraceStep, setActiveTraceStep] = useState<number | null>(null);

  // Accessibility & visual modes
  const [reduceMotion, setReduceMotion] = useState<boolean>(false);
  const [isSimplifiedMode, setIsSimplifiedMode] = useState<boolean>(false);

  // Learning scaffolds (pre-prediction, interactive output prediction, hints, self-checks)
  const [prePredictions, setPrePredictions] = useState<
    Partial<Record<AgeGroupId, string>>
  >({});
  const [predictedBits, setPredictedBits] = useState<Record<string, Bit>>({});
  const [predictionFeedback, setPredictionFeedback] =
    useState<LogicPredictionEvaluation | null>(null);
  const [showChallengeHint, setShowChallengeHint] = useState<boolean>(false);
  const [showAssumptions, setShowAssumptions] = useState<boolean>(false);
  const [selectedChecks, setSelectedChecks] = useState<Record<string, string>>(
    {}
  );

  // Respect OS reduced-motion preference deterministically after mount
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = (matches: boolean) => {
      setReduceMotion(matches);
      if (matches) {
        setIsSimplifiedMode(true);
      }
    };
    apply(mq.matches);

    const listener = (event: MediaQueryListEvent) => apply(event.matches);
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, []);

  const switchToTier = (nextTier: AgeGroupId) => {
    const nextGuide = DIGITAL_LOGIC_TIER_GUIDES[nextTier];
    const nextCircuit = getCircuitById(nextGuide.defaultCircuitId);
    setActiveTier(nextTier);
    setSelectedCircuitId(nextCircuit.id);
    setInputValues(
      buildDefaultInputsForCircuit(nextCircuit, nextGuide.defaultInputs)
    );
    setActiveTraceStep(null);
    setPredictedBits({});
    setPredictionFeedback(null);
    setShowChallengeHint(false);
  };

  // Sync if parent subject page updates active learning tier
  useEffect(() => {
    if (lastInitialTierRef.current !== initialTier) {
      lastInitialTierRef.current = initialTier;
      switchToTier(initialTier);
    }
  }, [initialTier]);

  const activeCircuit = useMemo(
    () => getCircuitById(selectedCircuitId),
    [selectedCircuitId]
  );

  const evaluation = useMemo(
    () => evaluateCircuit(activeCircuit, inputValues),
    [activeCircuit, inputValues]
  );

  const truthTable = useMemo(
    () => generateTruthTable(activeCircuit),
    [activeCircuit]
  );

  const liveExplanation = useMemo(
    () => generateDigitalLogicExplanation(activeTier, activeCircuit, evaluation),
    [activeTier, activeCircuit, evaluation]
  );

  const isChallengeComplete = tierGuide.challenge.checkComplete(
    activeCircuit.id,
    evaluation
  );

  const handleSelectCircuit = (circuitId: string) => {
    const nextCircuit = getCircuitById(circuitId);
    setSelectedCircuitId(nextCircuit.id);
    setInputValues(buildDefaultInputsForCircuit(nextCircuit));
    setActiveTraceStep(null);
  };

  const handleToggleInput = (inputId: string) => {
    setInputValues((prev) => ({
      ...prev,
      [inputId]: toggleBit(prev[inputId] ?? 0),
    }));
  };

  const handleApplyRowInputs = (rowInputs: Readonly<Record<string, Bit>>) => {
    setInputValues({...rowInputs});
  };

  const handleSetAllInputs = (bit: Bit) => {
    const next: Record<string, Bit> = {};
    for (const inp of activeCircuit.inputs) {
      next[inp.id] = bit;
    }
    setInputValues(next);
  };

  const handleReset = () => {
    const defaultCircuit = getCircuitById(tierGuide.defaultCircuitId);
    setSelectedCircuitId(defaultCircuit.id);
    setInputValues(
      buildDefaultInputsForCircuit(defaultCircuit, tierGuide.defaultInputs)
    );
    setActiveTraceStep(null);
    setPredictedBits({});
    setPredictionFeedback(null);
    setShowChallengeHint(false);
  };

  // Interactive Prediction Panel (targets the tier's curated prediction prompt)
  const predCircuit = useMemo(
    () => getCircuitById(tierGuide.interactivePrediction.circuitId),
    [tierGuide.interactivePrediction.circuitId]
  );

  const handleCheckOutputPrediction = () => {
    const result = evaluateLogicPrediction(
      predCircuit,
      tierGuide.interactivePrediction.testInputs,
      predictedBits
    );
    setPredictionFeedback(result);
  };

  const handleLoadPredictionOnBoard = () => {
    setSelectedCircuitId(predCircuit.id);
    setInputValues(
      buildDefaultInputsForCircuit(
        predCircuit,
        tierGuide.interactivePrediction.testInputs
      )
    );
    setActiveTraceStep(null);
  };

  const totalTraceSteps = evaluation.gateTraces.length;
  const activeTraceObj =
    activeTraceStep !== null
      ? evaluation.gateTraces.find((t) => t.step === activeTraceStep) ?? null
      : null;

  return (
    <div className="surface-card rounded-2xl bg-white border border-[#E6EBF2] overflow-hidden">
      {/* Top Workbench Header */}
      <div className="px-5 sm:px-7 py-5 bg-[#F6F9FF] border-b border-[#E6EBF2] space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#315BE8] uppercase">
              <Cpu className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Interactive Digital Logic Workbench</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-extrabold text-[#17243B] tracking-tight">
              Logic Gates &amp; Digital Circuits Explorer
            </h3>
            <p className="text-xs sm:text-sm text-[#475569] max-w-2xl">
              {tierGuide.focusSummary}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={isSimplifiedMode}
              onClick={() => setIsSimplifiedMode((prev) => !prev)}
              className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                isSimplifiedMode
                  ? 'bg-[#EAF8F7] text-[#0F766E] border-[#16A6A0]'
                  : 'bg-white text-[#475569] border-[#E6EBF2] hover:text-[#17243B]'
              }`}
            >
              <Eye className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {isSimplifiedMode
                  ? reduceMotion
                    ? 'Simplified View (Reduced Motion)'
                    : 'Simplified View On'
                  : 'Simplified View'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-white hover:bg-[#F6F9FF] text-[#17243B] border border-[#E6EBF2] hover:border-[#315BE8]/50 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8]"
            >
              <RotateCcw
                className="w-3.5 h-3.5 text-[#64748B] shrink-0"
                aria-hidden="true"
              />
              <span>Reset Board</span>
            </button>
          </div>
        </div>

        {/* Age-Tier Tabs */}
        <SimulationLevelTabs
          activeTier={activeTier}
          onChangeTier={switchToTier}
          ariaLabel="Choose digital logic learning level"
          idPrefix="digital-logic"
          panelId="digital-logic-tabpanel"
          tierDescriptions={DIGITAL_LOGIC_TIER_DESCRIPTIONS}
        />
      </div>

      {/* Main Tab Panel */}
      <div
        id="digital-logic-tabpanel"
        role="tabpanel"
        aria-labelledby={`digital-logic-tab-${activeTier}`}
        className="p-5 sm:p-7 space-y-6"
      >
        {/* Step 1: Conceptual Pre-Prediction */}
        <SimulationPredictionCard
          prompt={tierGuide.prePrediction.prompt}
          subtitle={tierGuide.prePrediction.subtitle}
          options={tierGuide.prePrediction.options}
          selectedOptionId={prePredictions[activeTier] ?? null}
          onSelectOption={(optionId) =>
            setPrePredictions((prev) => ({...prev, [activeTier]: optionId}))
          }
        />

        {/* Guided Hands-On Mission Banner */}
        <div
          className={`rounded-xl border p-4 sm:p-5 transition-colors ${
            isChallengeComplete
              ? 'bg-[#EAF8F7] border-[#16A6A0]'
              : 'bg-white border-[#E6EBF2]'
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              {isChallengeComplete ? (
                <CheckCircle2
                  className="w-5 h-5 text-[#0F766E] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
              ) : (
                <Target
                  className="w-5 h-5 text-[#315BE8] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
              )}
              <div className="space-y-1">
                <div className="text-xs font-mono font-bold uppercase text-[#315BE8]">
                  {isChallengeComplete
                    ? 'Mission Completed'
                    : tierGuide.challenge.title}
                </div>
                <p className="text-sm font-semibold text-[#17243B] leading-snug">
                  {isChallengeComplete
                    ? tierGuide.challenge.successMessage
                    : tierGuide.challenge.goalText}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {activeCircuit.id !== tierGuide.challenge.requiredCircuitId && (
                <button
                  type="button"
                  onClick={() =>
                    handleSelectCircuit(tierGuide.challenge.requiredCircuitId)
                  }
                  className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#315BE8] hover:bg-[#2548C9] text-white text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8]"
                >
                  Load Mission Circuit
                </button>
              )}

              {!isChallengeComplete && (
                <button
                  type="button"
                  aria-expanded={showChallengeHint}
                  onClick={() => setShowChallengeHint((prev) => !prev)}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#F6F9FF] hover:bg-[#EAF1FF] text-[#17243B] border border-[#E6EBF2] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8]"
                >
                  <HelpCircle className="w-3.5 h-3.5 text-[#315BE8]" aria-hidden="true" />
                  <span>{showChallengeHint ? 'Hide Hint' : 'Show Hint'}</span>
                </button>
              )}
            </div>
          </div>

          {showChallengeHint && !isChallengeComplete && (
            <p className="mt-3 pt-3 border-t border-[#E6EBF2] text-xs text-[#475569] leading-relaxed">
              <strong className="text-[#17243B]">Hint: </strong>
              {tierGuide.challenge.hint}
            </p>
          )}
        </div>

        {/* Circuit Selector Strip */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-xs font-mono font-bold uppercase text-[#475569]">
              {activeTier === 'explorer'
                ? 'Choose a Gate to Test'
                : activeTier === 'discoverer'
                  ? 'Choose a Gate or Multi-Gate Circuit'
                  : 'Choose a Combinational or Arithmetic Circuit'}
            </span>
            <span className="text-xs text-[#475569]">
              {tierCircuits.length} interactive{' '}
              {tierCircuits.length === 1 ? 'circuit' : 'circuits'} available at
              this level
            </span>
          </div>

          <div
            role="group"
            aria-label="Select digital logic circuit"
            className="flex flex-wrap gap-2"
          >
            {tierCircuits.map((circuitOption) => {
              const isSelected = circuitOption.id === activeCircuit.id;
              return (
                <button
                  key={circuitOption.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleSelectCircuit(circuitOption.id)}
                  className={`min-h-[42px] px-3.5 py-2 rounded-lg border text-xs sm:text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                    isSelected
                      ? 'bg-[#17243B] text-white border-[#17243B]'
                      : 'bg-white text-[#17243B] border-[#E6EBF2] hover:border-[#315BE8]/60 hover:bg-[#F6F9FF]'
                  }`}
                >
                  {circuitOption.shortName}
                </button>
              );
            })}
          </div>
        </div>

        {/* Main 12-Column Workbench Area */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left / Main Circuit Column (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            {/* Active Circuit Info Header */}
            <div className="rounded-xl border border-[#E6EBF2] bg-[#F6F9FF] p-4 space-y-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h4 className="text-base sm:text-lg font-extrabold text-[#17243B]">
                  {activeCircuit.name}
                </h4>
                {activeTier !== 'explorer' && (
                  <span className="font-mono text-xs sm:text-sm font-bold text-[#315BE8]">
                    {activeCircuit.booleanExpression}
                  </span>
                )}
              </div>

              <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                {activeTier === 'explorer'
                  ? activeCircuit.everydayAnalogy
                  : activeCircuit.shortSummary}
              </p>

              {/* Innovator Simplification / Universal Equivalence Banner */}
              {activeTier === 'innovator' &&
                activeCircuit.simplifiedExpression && (
                  <div className="pt-2 border-t border-[#E6EBF2] space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-bold uppercase text-[#0F766E]">
                        Equivalent Simplified Form:
                      </span>
                      <span className="font-mono font-extrabold text-[#17243B]">
                        {activeCircuit.simplifiedExpression}
                      </span>
                    </div>
                    {activeCircuit.simplificationNote && (
                      <p className="text-xs text-[#475569] leading-relaxed">
                        {activeCircuit.simplificationNote}
                      </p>
                    )}
                  </div>
                )}
            </div>

            {/* Interactive SVG Circuit Board */}
            <DigitalLogicStage
              tier={activeTier}
              circuit={activeCircuit}
              evaluation={evaluation}
              activeTraceStep={activeTraceStep}
              isSimplifiedMode={isSimplifiedMode}
              reduceMotion={reduceMotion}
              onToggleInput={handleToggleInput}
            />

            {/* Large Tactile Input Switch Controls (synced with SVG switches) */}
            <div className="rounded-xl border border-[#E6EBF2] bg-white p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-mono font-bold uppercase text-[#475569]">
                  {activeTier === 'explorer'
                    ? 'Flip the Input Switches'
                    : 'Input Signal Switches (0 = LOW, 1 = HIGH)'}
                </span>
                {activeCircuit.inputs.length > 1 && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleSetAllInputs(0)}
                      className="min-h-[36px] px-2.5 py-1 rounded-md border border-[#E6EBF2] bg-[#F8FAFC] hover:bg-[#F1F5F9] text-xs font-mono font-semibold text-[#475569] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8]"
                    >
                      All 0
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetAllInputs(1)}
                      className="min-h-[36px] px-2.5 py-1 rounded-md border border-[#E6EBF2] bg-[#F8FAFC] hover:bg-[#EAF8F7] text-xs font-mono font-semibold text-[#0F766E] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8]"
                    >
                      All 1
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {activeCircuit.inputs.map((inp) => {
                  const bit = evaluation.inputValues[inp.id] ?? 0;
                  const isOn = bit === 1;
                  const labelText =
                    activeTier === 'explorer' && inp.everydayLabel
                      ? inp.everydayLabel
                      : inp.label;

                  return (
                    <button
                      key={inp.id}
                      type="button"
                      aria-pressed={isOn}
                      onClick={() => handleToggleInput(inp.id)}
                      className={`min-h-[54px] px-4 py-2.5 rounded-xl border flex items-center justify-between gap-3 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                        isOn
                          ? 'bg-[#EAF8F7] border-[#16A6A0] text-[#17243B]'
                          : 'bg-[#F8FAFC] border-[#CBD5E1] text-[#17243B] hover:border-[#315BE8]/60'
                      }`}
                    >
                      <span className="block text-left">
                        <span className="block text-xs font-bold">{labelText}</span>
                        <span className="block text-[11px] text-[#475569]">
                          {isOn ? 'Signal ON' : 'Signal OFF'}
                        </span>
                      </span>
                      <span
                        className={`font-mono text-base font-extrabold tabular-nums px-2.5 py-1 rounded-lg ${
                          isOn
                            ? 'bg-[#0F766E] text-white'
                            : 'bg-[#E2E8F0] text-[#334155]'
                        }`}
                      >
                        {bit}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step-by-Step Signal Tracer (for multi-gate circuits in Discoverer & Innovator) */}
            {activeTier !== 'explorer' && totalTraceSteps > 1 && (
              <div className="rounded-xl border border-[#E6EBF2] bg-[#F6F9FF] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-mono font-bold uppercase text-[#315BE8]">
                    <Zap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Step-by-Step Signal Tracer ({totalTraceSteps} Gates)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveTraceStep((prev) =>
                          prev === null || prev <= 1 ? null : prev - 1
                        )
                      }
                      disabled={activeTraceStep === null}
                      aria-label="Previous gate step"
                      className="min-h-[36px] min-w-[36px] rounded-lg border border-[#E6EBF2] bg-white disabled:opacity-40 flex items-center justify-center text-[#17243B] hover:border-[#315BE8] cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8]"
                    >
                      <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveTraceStep((prev) =>
                          prev === null
                            ? 1
                            : prev >= totalTraceSteps
                              ? null
                              : prev + 1
                        )
                      }
                      aria-label="Next gate step"
                      className="min-h-[36px] px-3 rounded-lg bg-[#315BE8] hover:bg-[#2548C9] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8]"
                    >
                      <span>
                        {activeTraceStep === null
                          ? 'Trace Step 1'
                          : activeTraceStep < totalTraceSteps
                            ? `Next: Step ${activeTraceStep + 1}`
                            : 'Show All'}
                      </span>
                      <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Step selector strip */}
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    aria-pressed={activeTraceStep === null}
                    onClick={() => setActiveTraceStep(null)}
                    className={`min-h-[36px] px-2.5 py-1 rounded-md text-xs font-mono font-semibold border cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                      activeTraceStep === null
                        ? 'bg-[#17243B] text-white border-[#17243B]'
                        : 'bg-white text-[#475569] border-[#E6EBF2] hover:border-[#315BE8]'
                    }`}
                  >
                    All Gates
                  </button>
                  {evaluation.gateTraces.map((trace) => {
                    const isFocused = activeTraceStep === trace.step;
                    return (
                      <button
                        key={trace.gateId}
                        type="button"
                        aria-pressed={isFocused}
                        onClick={() => setActiveTraceStep(trace.step)}
                        className={`min-h-[36px] px-2.5 py-1 rounded-md text-xs font-mono font-semibold border cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                          isFocused
                            ? 'bg-[#315BE8] text-white border-[#315BE8]'
                            : 'bg-white text-[#17243B] border-[#E6EBF2] hover:border-[#315BE8]'
                        }`}
                      >
                        {trace.step}. {trace.type} → {trace.outputValue}
                      </button>
                    );
                  })}
                </div>

                {activeTraceObj ? (
                  <div className="p-3 rounded-lg bg-white border border-[#315BE8]/40 text-xs text-[#17243B] space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold">
                        Step {activeTraceObj.step} · {activeTraceObj.label} (
                        {activeTraceObj.type})
                      </span>
                      {activeTier === 'innovator' && (
                        <span className="font-mono font-bold text-[#315BE8]">
                          {activeTraceObj.booleanExplanation}
                        </span>
                      )}
                    </div>
                    <p className="text-[#475569] leading-relaxed">
                      {activeTraceObj.plainExplanation}
                    </p>
                  </div>
                ) : (
                  <ol className="space-y-1.5 text-xs text-[#475569]">
                    {evaluation.gateTraces.map((trace) => (
                      <li
                        key={trace.gateId}
                        className="flex items-baseline justify-between gap-2 px-3 py-1.5 rounded-lg bg-white border border-[#E6EBF2]"
                      >
                        <span>
                          <strong className="font-mono text-[#315BE8]">
                            0{trace.step}.
                          </strong>{' '}
                          <strong className="text-[#17243B]">
                            {trace.label}
                          </strong>{' '}
                          ({trace.inputValues.join(', ')}) →{' '}
                          <strong
                            className={`font-mono ${
                              trace.outputValue === 1
                                ? 'text-[#0F766E]'
                                : 'text-[#475569]'
                            }`}
                          >
                            {trace.outputValue}
                          </strong>
                        </span>
                        {activeTier === 'innovator' && (
                          <span className="font-mono text-[11px] text-[#475569] shrink-0">
                            {trace.booleanExplanation}
                          </span>
                        )}
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            )}

            {/* Live Circuit Explanation Box */}
            <div
              aria-live="polite"
              className="rounded-xl border border-[#E6EBF2] bg-white p-4 space-y-1.5"
            >
              <div className="flex items-center gap-1.5 text-xs font-mono font-bold uppercase text-[#0F766E]">
                <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {activeTier === 'explorer'
                    ? 'Why Did the Light Do That?'
                    : 'Live Signal Explanation'}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#17243B] leading-relaxed">
                {liveExplanation}
              </p>
            </div>
          </div>

          {/* Right Column: Live Readout, Truth Table & Output Prediction (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            {/* Explorer: Big Visual Signal Story Card (Zero Boolean Algebra) */}
            {activeTier === 'explorer' ? (
              <div className="rounded-xl border border-[#E6EBF2] bg-[#F6F9FF] p-5 space-y-4">
                <div className="text-xs font-mono font-bold uppercase text-[#315BE8]">
                  How This Gate Decides
                </div>

                {activeCircuit.outputs.map((out) => {
                  const isOn = evaluation.outputValues[out.id] === 1;
                  return (
                    <div
                      key={out.id}
                      className={`p-4 rounded-xl border flex items-center justify-between gap-4 ${
                        isOn
                          ? 'bg-[#FEF6EB] border-[#F3A644]'
                          : 'bg-white border-[#E6EBF2]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Lightbulb
                          className={`w-7 h-7 shrink-0 ${
                            isOn ? 'text-[#D97706]' : 'text-[#94A3B8]'
                          }`}
                          aria-hidden="true"
                        />
                        <div>
                          <div className="text-xs font-semibold text-[#475569]">
                            {out.label}
                          </div>
                          <div className="text-base font-extrabold text-[#17243B]">
                            {isOn
                              ? out.everydayOnLabel ?? 'ON (1)'
                              : out.everydayOffLabel ?? 'OFF (0)'}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`font-mono text-2xl font-extrabold tabular-nums px-3 py-1 rounded-lg ${
                          isOn
                            ? 'bg-[#F59E0B] text-[#17243B]'
                            : 'bg-[#E2E8F0] text-[#475569]'
                        }`}
                      >
                        {evaluation.outputValues[out.id]}
                      </span>
                    </div>
                  );
                })}

                {/* Plain-language rule reminder */}
                <div className="p-3.5 rounded-lg bg-white border border-[#E6EBF2] space-y-1">
                  <div className="text-xs font-bold text-[#17243B]">
                    {GATE_METADATA[activeCircuit.gates[0].type].name} Rule:
                  </div>
                  <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                    {GATE_METADATA[activeCircuit.gates[0].type].plainRule}
                  </p>
                </div>

                {/* Simple Signal Flow Summary */}
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2.5 rounded-lg bg-white border border-[#E6EBF2]">
                    <div className="text-[11px] font-semibold text-[#475569]">
                      Inputs
                    </div>
                    <div className="font-mono text-sm font-extrabold tabular-nums text-[#17243B] mt-0.5">
                      {activeCircuit.inputs
                        .map((i) => evaluation.inputValues[i.id])
                        .join(' , ')}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white border border-[#E6EBF2]">
                    <div className="text-[11px] font-semibold text-[#475569]">
                      Gate
                    </div>
                    <div className="font-mono text-sm font-extrabold text-[#315BE8] mt-0.5">
                      {activeCircuit.gates[0].type}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white border border-[#E6EBF2]">
                    <div className="text-[11px] font-semibold text-[#475569]">
                      Output
                    </div>
                    <div className="font-mono text-sm font-extrabold tabular-nums text-[#0F766E] mt-0.5">
                      {evaluation.binaryOutputString}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {/* Discoverer & Innovator: Binary Register & Arithmetic Readout */}
                <div className="rounded-xl border border-[#E6EBF2] bg-[#F6F9FF] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-bold uppercase text-[#315BE8]">
                      {activeCircuit.isArithmetic
                        ? 'Live Binary Addition Readout'
                        : 'Binary Signal Register'}
                    </span>
                    <span className="text-xs font-mono font-bold text-[#0F766E]">
                      Base-2 → Base-10
                    </span>
                  </div>

                  {activeCircuit.isArithmetic ? (
                    <div className="p-3.5 rounded-lg bg-white border border-[#E6EBF2] space-y-2">
                      <div className="font-mono text-base sm:text-lg font-extrabold tabular-nums text-[#17243B] text-center">
                        {activeCircuit.inputs
                          .map((inp) => evaluation.inputValues[inp.id])
                          .join(' + ')}{' '}
                        ={' '}
                        <span className="text-[#315BE8]">
                          {evaluation.binaryOutputString}₂
                        </span>{' '}
                        <span className="text-sm font-semibold text-[#475569]">
                          (Decimal {evaluation.decimalOutputValue})
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[#E6EBF2] text-center">
                        <div className="p-2 rounded-md bg-[#F8FAFC]">
                          <div className="text-[11px] font-mono text-[#475569]">
                            Carry Bit (2¹ = 2s)
                          </div>
                          <div className="font-mono text-lg font-extrabold text-[#17243B] tabular-nums">
                            {evaluation.binaryOutputString[0] ?? '0'}
                          </div>
                        </div>
                        <div className="p-2 rounded-md bg-[#F8FAFC]">
                          <div className="text-[11px] font-mono text-[#475569]">
                            Sum Bit (2⁰ = 1s)
                          </div>
                          <div className="font-mono text-lg font-extrabold text-[#17243B] tabular-nums">
                            {evaluation.binaryOutputString[1] ?? '0'}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="p-3 rounded-lg bg-white border border-[#E6EBF2]">
                        <div className="text-[11px] font-mono text-[#475569]">
                          Input Bits ({activeCircuit.inputs.map((i) => i.shortLabel).join('')})
                        </div>
                        <div className="font-mono text-lg font-extrabold tabular-nums text-[#17243B] mt-0.5">
                          {evaluation.binaryInputString}₂
                        </div>
                      </div>
                      <div className="p-3 rounded-lg bg-white border border-[#E6EBF2]">
                        <div className="text-[11px] font-mono text-[#475569]">
                          Output ({activeCircuit.outputs.map((o) => o.shortLabel).join(', ')})
                        </div>
                        <div className="font-mono text-lg font-extrabold tabular-nums text-[#0F766E] mt-0.5">
                          {evaluation.binaryOutputString}₂{' '}
                          <span className="text-xs font-semibold text-[#475569]">
                            ({evaluation.binaryOutputString === '1' ? 'HIGH' : 'LOW'})
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Live Interactive Truth Table (Discoverer & Innovator) */}
                <div className="rounded-xl border border-[#E6EBF2] bg-white overflow-hidden">
                  <div className="px-4 py-3 bg-[#F6F9FF] border-b border-[#E6EBF2] flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-mono font-bold uppercase text-[#17243B]">
                      Live Truth Table ({truthTable.length} States)
                    </span>
                    <span className="text-[11px] text-[#475569]">
                      Click any row to apply inputs
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-xs font-mono tabular-nums border-collapse">
                      <thead>
                        <tr className="bg-[#F8FAFC] border-b border-[#E6EBF2] text-[#475569]">
                          {activeCircuit.inputs.map((inp) => (
                            <th
                              key={inp.id}
                              scope="col"
                              className="py-2 px-2.5 text-center font-bold"
                            >
                              {inp.shortLabel}
                            </th>
                          ))}
                          {activeCircuit.outputs.map((out) => (
                            <th
                              key={out.id}
                              scope="col"
                              className="py-2 px-2.5 text-center font-bold text-[#315BE8] border-l border-[#E6EBF2]"
                            >
                              {out.shortLabel}
                            </th>
                          ))}
                          {activeCircuit.isArithmetic && (
                            <th
                              scope="col"
                              className="py-2 px-2.5 text-center font-bold text-[#0F766E] border-l border-[#E6EBF2]"
                            >
                              Bin (Dec)
                            </th>
                          )}
                          <th scope="col" className="py-2 px-2 text-right font-semibold">
                            Test
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E6EBF2]">
                        {truthTable.map((row) => {
                          const isCurrentRow =
                            row.binaryInput === evaluation.binaryInputString;
                          return (
                            <tr
                              key={row.binaryInput}
                              className={
                                isCurrentRow
                                  ? 'bg-[#EAF8F7] font-bold text-[#17243B]'
                                  : 'bg-white hover:bg-[#F6F9FF] text-[#334155]'
                              }
                            >
                              {activeCircuit.inputs.map((inp) => (
                                <td
                                  key={inp.id}
                                  className="py-2 px-2.5 text-center"
                                >
                                  {row.inputs[inp.id]}
                                </td>
                              ))}
                              {activeCircuit.outputs.map((out) => {
                                const val = row.outputs[out.id];
                                return (
                                  <td
                                    key={out.id}
                                    className={`py-2 px-2.5 text-center border-l border-[#E6EBF2] font-bold ${
                                      val === 1
                                        ? 'text-[#0F766E]'
                                        : 'text-[#64748B]'
                                    }`}
                                  >
                                    {val}
                                  </td>
                                );
                              })}
                              {activeCircuit.isArithmetic && (
                                <td className="py-2 px-2.5 text-center border-l border-[#E6EBF2] text-[#315BE8]">
                                  {row.binaryOutput}₂ ({row.decimalValue})
                                </td>
                              )}
                              <td className="py-1.5 px-2 text-right">
                                <button
                                  type="button"
                                  aria-current={isCurrentRow ? 'true' : undefined}
                                  onClick={() => handleApplyRowInputs(row.inputs)}
                                  className={`min-h-[32px] px-2.5 py-1 rounded-md text-[11px] font-sans font-semibold border cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                                    isCurrentRow
                                      ? 'bg-[#0F766E] text-white border-[#0F766E]'
                                      : 'bg-white text-[#315BE8] border-[#E6EBF2] hover:border-[#315BE8]'
                                  }`}
                                >
                                  {isCurrentRow ? 'Active' : 'Load'}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}

            {/* Step 2: Interactive Output Prediction Challenge (Verified by Logic Engine) */}
            <div className="rounded-xl border border-[#E6EBF2] bg-white p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono font-bold uppercase text-[#315BE8]">
                  Step 2 · Predict the Circuit Output
                </span>
                <span className="text-[11px] font-mono text-[#475569]">
                  {predCircuit.shortName}
                </span>
              </div>

              <p className="text-xs sm:text-sm font-semibold text-[#17243B] leading-snug">
                {tierGuide.interactivePrediction.prompt}
              </p>

              {/* Output bit selectors */}
              <div className="space-y-2">
                {predCircuit.outputs.map((out) => {
                  const chosen = predictedBits[out.id];
                  return (
                    <div
                      key={out.id}
                      className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-[#F6F9FF] border border-[#E6EBF2]"
                    >
                      <span className="text-xs font-bold text-[#17243B]">
                        Predicted {out.label}:
                      </span>
                      <div className="flex items-center gap-2">
                        {([0, 1] as const).map((bitVal) => {
                          const isSelected = chosen === bitVal;
                          return (
                            <button
                              key={bitVal}
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() => {
                                setPredictedBits((prev) => ({
                                  ...prev,
                                  [out.id]: bitVal,
                                }));
                                setPredictionFeedback(null);
                              }}
                              className={`min-h-[40px] min-w-[68px] px-3 py-1.5 rounded-lg border font-mono text-xs font-bold cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                                isSelected
                                  ? 'bg-[#315BE8] text-white border-[#315BE8]'
                                  : 'bg-white text-[#17243B] border-[#CBD5E1] hover:border-[#315BE8]'
                              }`}
                            >
                              {bitVal === 1 ? '1 (ON)' : '0 (OFF)'}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCheckOutputPrediction}
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-[#315BE8] hover:bg-[#2548C9] text-white text-xs font-semibold cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8]"
                >
                  Check Prediction
                </button>
                <button
                  type="button"
                  onClick={handleLoadPredictionOnBoard}
                  className="min-h-[40px] px-3.5 py-2 rounded-lg bg-white hover:bg-[#F6F9FF] text-[#17243B] border border-[#E6EBF2] hover:border-[#315BE8]/50 text-xs font-semibold cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8]"
                >
                  Test on Board
                </button>
              </div>

              {predictionFeedback && (
                <div
                  aria-live="polite"
                  className={`p-3 rounded-lg border text-xs leading-relaxed ${
                    predictionFeedback.isCorrect
                      ? 'bg-[#EAF8F7] border-[#16A6A0] text-[#17243B]'
                      : 'bg-[#FEF6EB] border-[#F3A644] text-[#17243B]'
                  }`}
                >
                  {predictionFeedback.feedback}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Step 3: Unscored Conceptual Knowledge Checks */}
        <div className="pt-2 space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h4 className="text-sm sm:text-base font-extrabold text-[#17243B]">
              Step 3 · Quick Concept Checks (Self-Check)
            </h4>
            <span className="text-xs text-[#475569]">
              Unscored practice to cement digital logic reasoning
            </span>
          </div>
          <SimulationKnowledgeCheckList
            checks={tierGuide.knowledgeChecks}
            selectedAnswers={selectedChecks}
            onSelectAnswer={(checkId, optionId) =>
              setSelectedChecks((prev) => ({...prev, [checkId]: optionId}))
            }
          />
        </div>

        {/* Expandable Digital Logic Assumptions & Boolean Laws (Discoverer / Innovator) */}
        {activeTier !== 'explorer' && (
          <div className="rounded-xl border border-[#E6EBF2] bg-[#F8FAFC] overflow-hidden">
            <button
              type="button"
              aria-expanded={showAssumptions}
              onClick={() => setShowAssumptions((prev) => !prev)}
              className="w-full min-h-[44px] px-4 py-3 flex items-center justify-between gap-3 text-left text-xs font-mono font-bold uppercase text-[#17243B] hover:bg-[#F1F5F9] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#315BE8]"
            >
              <span>
                Digital Logic Model Assumptions &amp; Boolean Reference
              </span>
              {showAssumptions ? (
                <ChevronUp className="w-4 h-4 text-[#475569]" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#475569]" aria-hidden="true" />
              )}
            </button>

            {showAssumptions && (
              <div className="px-4 pb-4 pt-1 border-t border-[#E6EBF2] grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-[#475569] leading-relaxed">
                <div className="space-y-1.5">
                  <div className="font-bold text-[#17243B]">
                    Combinational Circuit Assumptions
                  </div>
                  <ul className="list-disc pl-4 space-y-1">
                    <li>
                      Signals are ideal discrete binary states (<code className="font-mono">0</code> = LOW voltage, <code className="font-mono">1</code> = HIGH voltage) with zero electrical noise.
                    </li>
                    <li>
                      Gates are modeled as zero-delay combinational blocks evaluated in strict topological order; feedback loops (sequential memory/latches) are explicitly rejected by cycle validation.
                    </li>
                    <li>
                      Every circuit uses deterministic pure TypeScript graph evaluation with zero dynamic string execution.
                    </li>
                  </ul>
                </div>

                <div className="space-y-1.5">
                  <div className="font-bold text-[#17243B]">
                    Key Boolean Identities &amp; Universal Gates
                  </div>
                  <ul className="list-disc pl-4 space-y-1 font-mono text-[11px]">
                    <li>De Morgan 1: ¬(A · B) = ¬A + ¬B</li>
                    <li>De Morgan 2: ¬(A + B) = ¬A · ¬B</li>
                    <li>NAND Universality: ¬A = A NAND A; A+B = (¬A) NAND (¬B)</li>
                    <li>Half Adder: Sum = A ⊕ B, Carry = A · B</li>
                    <li>Full Adder: Sum = (A ⊕ B) ⊕ Cin, Cout = (A · B) + (Cin · (A ⊕ B))</li>
                  </ul>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
