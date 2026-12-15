'use client';

/**
 * Genustride Learn — Interactive States of Matter & Molecular Motion Laboratory
 *
 * First complete interactive Chemistry simulation integrated with the standardized
 * `InteractiveActivitySlot` (`slot-chem-states-of-matter`) on `/learn/chemistry`.
 *
 * Reuses shared simulation primitives from Stages 6–7 while delivering a
 * Chemistry-native molecular thermal chamber and heating/cooling curve across
 * Explorer (8–10), Discoverer (11–13), and Innovator (14–16).
 */

import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Flame,
  Info,
  PauseCircle,
  Snowflake,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  LAUNCH_AGE_GROUPS,
  type AgeGroupId,
} from '@/lib/learning-taxonomy';
import {useMotionSystem} from '@/components/motion/motion-provider';
import {
  CHEMISTRY_MODEL_ASSUMPTIONS,
  MAX_TEMP_C,
  MIN_TEMP_C,
  computeStatesOfMatterSnapshot,
  createInitialStatesOfMatterState,
  getCurveSpec,
  sanitizeStatesOfMatterParams,
  setStatesOfMatterTemperature,
  stepStatesOfMatterState,
  type MatterPhase,
  type PressureRegime,
  type StatesOfMatterParams,
  type StatesOfMatterState,
  type ThermalActionMode,
} from '@/lib/simulations/states-of-matter-chemistry';
import {
  STATES_OF_MATTER_TIER_DESCRIPTIONS,
  STATES_OF_MATTER_TIER_GUIDES,
  generateStatesOfMatterExplanation,
} from '@/lib/simulations/states-of-matter-content';
import {
  SimulationKnowledgeCheckList,
  SimulationLevelTabs,
  SimulationPlaybackBar,
  SimulationPredictionCard,
  SimulationSliderControl,
} from './simulation-primitives';
import {StatesOfMatterStage} from './states-of-matter-stage';

export interface StatesOfMatterLabProps {
  initialTier?: AgeGroupId;
}

const SPEED_OPTIONS = [
  {value: 0.5, label: '0.5× Slow'},
  {value: 1.0, label: '1.0× Normal'},
  {value: 2.0, label: '2.0× Fast'},
] as const;

const INITIAL_STATE_OPTIONS: readonly {
  readonly id: MatterPhase;
  readonly label: string;
  readonly tempNote: string;
}[] = [
  {id: 'solid', label: 'Solid', tempNote: '−20 °C'},
  {id: 'liquid', label: 'Liquid', tempNote: '25 °C'},
  {id: 'gas', label: 'Gas', tempNote: '120 °C'},
];

const THERMAL_MODE_OPTIONS: readonly {
  readonly id: ThermalActionMode;
  readonly label: string;
  readonly shortHint: string;
}[] = [
  {id: 'cool', label: 'Cool (−Heat)', shortHint: 'Remove energy'},
  {id: 'hold', label: 'Hold Energy', shortHint: 'Insulated'},
  {id: 'heat', label: 'Heat (+Heat)', shortHint: 'Add energy'},
];

function formatPhaseName(phase: MatterPhase): string {
  if (phase === 'solid') return 'Solid';
  if (phase === 'liquid') return 'Liquid';
  return 'Gas';
}

function formatTransitionName(process: string, dominantPhase: MatterPhase): string {
  switch (process) {
    case 'melting':
      return 'Melting (0 °C plateau)';
    case 'freezing':
      return 'Freezing (0 °C plateau)';
    case 'evaporating':
      return 'Liquid + Surface Evaporation';
    case 'boiling':
      return 'Bulk Boiling (100 °C plateau)';
    case 'condensing':
      return 'Condensation (100 °C plateau)';
    case 'sublimating':
      return 'Sublimation (−10 °C plateau)';
    case 'depositing':
      return 'Deposition (−10 °C plateau)';
    default:
      return `${formatPhaseName(dominantPhase)} (steady phase)`;
  }
}

function fmtTempDisplay(t: number, decimals: 0 | 1): string {
  const safe = Number.isFinite(t) ? t : 0;
  const threshold = decimals === 0 ? 0.5 : 0.05;
  const normalized = Math.abs(safe) < threshold ? 0 : safe;
  return normalized.toFixed(decimals);
}

export function StatesOfMatterLab({
  initialTier = 'explorer',
}: StatesOfMatterLabProps) {
  const {reduceMotion} = useMotionSystem();

  const [activeTier, setActiveTier] = useState<AgeGroupId>(initialTier);
  const [params, setParams] = useState<StatesOfMatterParams>(
    STATES_OF_MATTER_TIER_GUIDES[initialTier].defaultParams
  );
  const [simState, setSimState] = useState<StatesOfMatterState>(() =>
    createInitialStatesOfMatterState(
      STATES_OF_MATTER_TIER_GUIDES[initialTier].defaultParams
    )
  );
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [showBonds, setShowBonds] = useState<boolean>(true);
  const [showMotionVectors, setShowMotionVectors] = useState<boolean>(
    initialTier !== 'explorer'
  );
  const [showHeatingCurve, setShowHeatingCurve] = useState<boolean>(
    initialTier === 'innovator'
  );
  const [simplifiedModeOverride, setSimplifiedModeOverride] = useState<
    boolean | null
  >(null);
  const [selectedPredictions, setSelectedPredictions] = useState<
    Record<AgeGroupId, string | null>
  >({
    explorer: null,
    discoverer: null,
    innovator: null,
  });
  const [selectedCheckAnswers, setSelectedCheckAnswers] = useState<
    Record<string, string>
  >({});
  const [showChallengeHint, setShowChallengeHint] = useState<boolean>(false);
  const [showAssumptions, setShowAssumptions] = useState<boolean>(false);

  const effectiveSimplifiedMode = simplifiedModeOverride ?? reduceMotion;
  const tierGuide = STATES_OF_MATTER_TIER_GUIDES[activeTier];
  const tierMeta =
    LAUNCH_AGE_GROUPS.find((g) => g.id === activeTier) || LAUNCH_AGE_GROUPS[0];
  const curveSpec = getCurveSpec(params.pressureRegime);

  // Keep latest refs accessible inside async rAF / interval callbacks
  const paramsRef = useRef<StatesOfMatterParams>(params);
  const stateRef = useRef<StatesOfMatterState>(simState);
  const labContainerRef = useRef<HTMLDivElement | null>(null);
  const [isStageVisible, setIsStageVisible] = useState<boolean>(true);
  const [isTabVisible, setIsTabVisible] = useState<boolean>(true);

  useEffect(() => {
    paramsRef.current = params;
  }, [params]);
  useEffect(() => {
    stateRef.current = simState;
  }, [simState]);

  // Suspend animation frames whenever the lab is scrolled off-screen or the tab is hidden
  useEffect(() => {
    const el = labContainerRef.current;
    let observer: IntersectionObserver | null = null;
    if (el && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (entry) {
            setIsStageVisible(entry.isIntersecting);
          }
        },
        {threshold: 0.05}
      );
      observer.observe(el);
    }

    const handleVisibility = () => {
      setIsTabVisible(!document.hidden);
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Sync lab tier if the parent Chemistry page's age-tier tab changes after mount
  const lastInitialTierRef = useRef<AgeGroupId>(initialTier);
  useEffect(() => {
    if (lastInitialTierRef.current !== initialTier) {
      lastInitialTierRef.current = initialTier;
      const nextDefaults = STATES_OF_MATTER_TIER_GUIDES[initialTier].defaultParams;
      const nextState = createInitialStatesOfMatterState(nextDefaults);
      paramsRef.current = nextDefaults;
      stateRef.current = nextState;
      setActiveTier(initialTier);
      setIsPlaying(false);
      setParams(nextDefaults);
      setSimState(nextState);
      setShowMotionVectors(initialTier !== 'explorer');
      setShowHeatingCurve(initialTier === 'innovator');
      setShowChallengeHint(false);
    }
  }, [initialTier]);

  const snapshot = useMemo(
    () => computeStatesOfMatterSnapshot(params, simState),
    [params, simState]
  );

  const dynamicExplanation = useMemo(
    () => generateStatesOfMatterExplanation(activeTier, params, snapshot),
    [activeTier, params, snapshot]
  );

  const challengeStatus = useMemo(
    () => tierGuide.challenge.checkCompleted(params, snapshot, simState),
    [tierGuide, params, snapshot, simState]
  );

  const handleTierChange = useCallback((nextTier: AgeGroupId) => {
    const nextDefaults = STATES_OF_MATTER_TIER_GUIDES[nextTier].defaultParams;
    const nextState = createInitialStatesOfMatterState(nextDefaults);
    paramsRef.current = nextDefaults;
    stateRef.current = nextState;
    setActiveTier(nextTier);
    setIsPlaying(false);
    setParams(nextDefaults);
    setSimState(nextState);
    setShowMotionVectors(nextTier !== 'explorer');
    setShowHeatingCurve(nextTier === 'innovator');
    setShowChallengeHint(false);
  }, []);

  const handleSelectInitialState = useCallback((phase: MatterPhase) => {
    const current = paramsRef.current;
    // In low-pressure mode, liquid is thermodynamically bypassed
    if (current.pressureRegime === 'low-pressure' && phase === 'liquid') {
      return;
    }
    const nextParams = sanitizeStatesOfMatterParams({
      ...current,
      initialState: phase,
      thermalMode: 'hold',
    });
    const nextState = createInitialStatesOfMatterState(nextParams);
    paramsRef.current = nextParams;
    stateRef.current = nextState;
    setParams(nextParams);
    setSimState(nextState);
  }, []);

  const handleSelectThermalMode = useCallback((mode: ThermalActionMode) => {
    const nextParams = sanitizeStatesOfMatterParams({
      ...paramsRef.current,
      thermalMode: mode,
    });
    paramsRef.current = nextParams;
    setParams(nextParams);
    if (mode !== 'hold') {
      setIsPlaying(true);
    }
  }, []);

  const handleTemperatureJump = useCallback((targetTempC: number) => {
    const current = paramsRef.current;
    const nextState = setStatesOfMatterTemperature(
      current,
      stateRef.current,
      targetTempC
    );
    stateRef.current = nextState;
    setSimState(nextState);
  }, []);

  const handleHeatRateChange = useCallback((nextRate: number) => {
    const nextParams = sanitizeStatesOfMatterParams({
      ...paramsRef.current,
      heatRateKJPerSec: nextRate,
    });
    paramsRef.current = nextParams;
    setParams(nextParams);
  }, []);

  const handleSpeedChange = useCallback((nextSpeed: number) => {
    const nextParams = sanitizeStatesOfMatterParams({
      ...paramsRef.current,
      simulationSpeed: nextSpeed,
    });
    paramsRef.current = nextParams;
    setParams(nextParams);
  }, []);

  const handlePressureRegimeChange = useCallback((regime: PressureRegime) => {
    const current = paramsRef.current;
    const safeInitialState: MatterPhase =
      regime === 'low-pressure' && current.initialState === 'liquid'
        ? 'solid'
        : current.initialState;
    const nextParams = sanitizeStatesOfMatterParams({
      ...current,
      pressureRegime: regime,
      initialState: safeInitialState,
      thermalMode: 'hold',
    });
    const nextState = createInitialStatesOfMatterState(nextParams);
    paramsRef.current = nextParams;
    stateRef.current = nextState;
    setIsPlaying(false);
    setParams(nextParams);
    setSimState(nextState);
  }, []);

  const handleReset = useCallback(() => {
    setIsPlaying(false);
    const resetParams = sanitizeStatesOfMatterParams({
      ...paramsRef.current,
      thermalMode: 'hold',
    });
    const nextState = createInitialStatesOfMatterState(resetParams);
    paramsRef.current = resetParams;
    stateRef.current = nextState;
    setParams(resetParams);
    setSimState(nextState);
  }, []);

  const handleStepForward = useCallback(() => {
    setIsPlaying(false);
    const nextState = stepStatesOfMatterState(
      paramsRef.current,
      stateRef.current,
      0.5
    );
    stateRef.current = nextState;
    setSimState(nextState);
  }, []);

  const handleTogglePlay = useCallback(() => {
    setIsPlaying((prev) => !prev);
  }, []);

  // Animation loop: continuous rAF or reduced-motion discrete stepping.
  // Automatically suspends when paused, scrolled off-screen, or tab is hidden.
  useEffect(() => {
    if (!isPlaying || !isStageVisible || !isTabVisible) return;

    if (effectiveSimplifiedMode) {
      const intervalId = window.setInterval(() => {
        const next = stepStatesOfMatterState(
          paramsRef.current,
          stateRef.current,
          0.25
        );
        stateRef.current = next;
        setSimState(next);
      }, 350);
      return () => window.clearInterval(intervalId);
    }

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dtSec = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const next = stepStatesOfMatterState(
        paramsRef.current,
        stateRef.current,
        dtSec
      );
      stateRef.current = next;
      setSimState(next);

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, isStageVisible, isTabVisible, effectiveSimplifiedMode]);

  const effectiveShowCurve = activeTier !== 'explorer' && showHeatingCurve;

  return (
    <div
      ref={labContainerRef}
      className="surface-card rounded-2xl bg-white border border-[#E6EBF2] overflow-hidden"
    >
      {/* ===================================================================
          HEADER: Age-Tier Switcher & Lab Context
         =================================================================== */}
      <div className="p-6 sm:p-8 border-b border-[#E6EBF2] bg-[#FAF9F6] space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="text-xs font-mono font-semibold text-[#16A6A0] uppercase tracking-wider">
              Interactive Chemistry Simulation · {tierMeta.label} ({tierMeta.ageRange})
            </div>
            <h3 className="text-2xl sm:text-3xl font-bold text-[#17243B] tracking-tight">
              States of Matter &amp; Molecular Motion Lab
            </h3>
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
              {tierGuide.introduction}
            </p>
          </div>

          <div className="text-xs text-[#64748B] font-mono tabular-nums lg:text-right shrink-0">
            <div>36 polar molecules · Constant particle size</div>
            <div>
              {params.pressureRegime === 'low-pressure'
                ? 'Low pressure (0.0026 atm · Sublimation −10 °C)'
                : 'Standard pressure (1.0 atm · Melt 0 °C · Boil 100 °C)'}
            </div>
          </div>
        </div>

        {/* Reusable Level Switcher */}
        <SimulationLevelTabs
          activeTier={activeTier}
          onChangeTier={handleTierChange}
          ariaLabel="Choose Chemistry simulation learning level"
          idPrefix="states-of-matter"
          panelId="states-of-matter-tabpanel"
          tierDescriptions={STATES_OF_MATTER_TIER_DESCRIPTIONS}
        />

        {/* Age-Specific Learning Objectives */}
        <div className="rounded-xl bg-white border border-[#E6EBF2] p-4 sm:p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#315BE8] mb-2.5">
            <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              Learning Objectives — {tierMeta.label} ({tierGuide.labSubtitle})
            </span>
          </div>
          <ul className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {tierGuide.learningObjectives.map((objective, idx) => (
              <li
                key={objective}
                className="flex items-start gap-2 text-xs sm:text-sm text-[#17243B] leading-snug"
              >
                <span className="font-mono text-xs font-bold text-[#16A6A0] shrink-0 mt-0.5">
                  0{idx + 1}
                </span>
                <span>{objective}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* ===================================================================
          ACTIVE TIER TABPANEL WORKBENCH
         =================================================================== */}
      <div
        id="states-of-matter-tabpanel"
        role="tabpanel"
        aria-labelledby={`states-of-matter-tab-${activeTier}`}
        className="p-6 sm:p-8 space-y-8"
      >
        {/* Step 1: Pre-Experiment Prediction */}
        <SimulationPredictionCard
          prompt={tierGuide.prediction.prompt}
          options={tierGuide.prediction.options}
          selectedOptionId={selectedPredictions[activeTier]}
          onSelectOption={(optionId) =>
            setSelectedPredictions((prev) => ({
              ...prev,
              [activeTier]: optionId,
            }))
          }
          subtitle="Pick your prediction, then test it in the molecular chamber"
        />

        {/* Step 2: Interactive Molecular Chamber + Control Deck */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN (7/12): 2D Molecular Stage + Playback + Live Observation */}
          <div className="xl:col-span-7 space-y-4">
            <StatesOfMatterStage
              tier={activeTier}
              params={params}
              snapshot={snapshot}
              state={simState}
              showBonds={showBonds}
              showMotionVectors={showMotionVectors}
              showHeatingCurve={effectiveShowCurve}
              isSimplifiedMode={effectiveSimplifiedMode}
            />

            {/* Playback Controls */}
            <div className="rounded-xl bg-[#FAF9F6] border border-[#E6EBF2] p-4 space-y-3">
              <SimulationPlaybackBar
                isPlaying={isPlaying}
                canPlay={true}
                isSimplifiedMode={effectiveSimplifiedMode}
                reducedMotionActive={reduceMotion}
                stepLabel="Step +0.5s"
                stepTitle="Advance molecular motion and heat transfer by 0.50 seconds"
                onTogglePlay={handleTogglePlay}
                onStepForward={handleStepForward}
                onReset={handleReset}
                onToggleSimplifiedMode={() =>
                  setSimplifiedModeOverride((prev) =>
                    prev === null ? !reduceMotion : !prev
                  )
                }
              />

              {/* Visual Overlay Toggles + Speed Selector */}
              <div className="pt-3 border-t border-[#E6EBF2] flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    aria-pressed={showBonds}
                    onClick={() => setShowBonds((v) => !v)}
                    className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                      showBonds
                        ? 'bg-[#EEF3FF] text-[#315BE8] border-[#315BE8]/40'
                        : 'bg-white text-[#64748B] border-[#E6EBF2] hover:text-[#17243B]'
                    }`}
                  >
                    {showBonds ? 'Solid Bonds: On' : 'Solid Bonds: Off'}
                  </button>

                  <button
                    type="button"
                    aria-pressed={showMotionVectors}
                    onClick={() => setShowMotionVectors((v) => !v)}
                    className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                      showMotionVectors
                        ? 'bg-[#EAF8F7] text-[#0F766E] border-[#16A6A0]/50'
                        : 'bg-white text-[#64748B] border-[#E6EBF2] hover:text-[#17243B]'
                    }`}
                  >
                    {showMotionVectors ? 'Motion Arrows: On' : 'Motion Arrows: Off'}
                  </button>

                  {activeTier !== 'explorer' && (
                    <button
                      type="button"
                      aria-pressed={showHeatingCurve}
                      onClick={() => setShowHeatingCurve((v) => !v)}
                      className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                        showHeatingCurve
                          ? 'bg-[#FEF6EB] text-[#B45309] border-[#F3A644]'
                          : 'bg-white text-[#64748B] border-[#E6EBF2] hover:text-[#17243B]'
                      }`}
                    >
                      <TrendingUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {showHeatingCurve ? 'Heating Curve: On' : 'Heating Curve: Off'}
                      </span>
                    </button>
                  )}
                </div>

                {/* Speed Control */}
                <div
                  role="group"
                  aria-label="Simulation playback speed"
                  className="flex items-center gap-1"
                >
                  <span className="text-xs font-mono text-[#64748B] mr-1">Speed:</span>
                  {SPEED_OPTIONS.map((opt) => {
                    const active = Math.abs(params.simulationSpeed - opt.value) < 0.01;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => handleSpeedChange(opt.value)}
                        className={`min-h-[40px] px-2.5 py-1 rounded-lg border text-xs font-mono font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                          active
                            ? 'bg-[#17243B] text-white border-[#17243B]'
                            : 'bg-white text-[#475569] border-[#E6EBF2] hover:border-[#315BE8]/50'
                        }`}
                      >
                        {opt.value.toFixed(1)}×
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Live Scientific Observation */}
            <div
              aria-live="polite"
              className="rounded-xl bg-[#F6F9FF] border border-[#E6EBF2] p-4 sm:p-5 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-mono font-semibold text-[#315BE8]">
                  Live Observation · t = {simState.elapsedSec.toFixed(1)} s
                </div>
                <div className="text-xs font-mono font-semibold text-[#0F766E] tabular-nums">
                  {fmtTempDisplay(snapshot.temperatureC, 1)} °C
                  {activeTier === 'innovator' &&
                    ` (${snapshot.temperatureK.toFixed(1)} K)`}
                </div>
              </div>
              <h4 className="text-sm sm:text-base font-bold text-[#17243B]">
                {dynamicExplanation.headline}
              </h4>
              <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                {dynamicExplanation.body}
              </p>
            </div>

            {/* Age-Calibrated Live Readouts */}
            {activeTier === 'explorer' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl bg-white border border-[#E6EBF2] p-3.5">
                  <div className="text-xs text-[#64748B]">Matter State</div>
                  <div className="text-base font-bold text-[#17243B] mt-0.5">
                    {formatPhaseName(snapshot.dominantPhase)}
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-[#E6EBF2] p-3.5">
                  <div className="text-xs text-[#64748B]">Temperature</div>
                  <div className="text-base font-mono font-bold text-[#315BE8] tabular-nums mt-0.5">
                    {fmtTempDisplay(snapshot.temperatureC, 0)} °C
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-[#E6EBF2] p-3.5">
                  <div className="text-xs text-[#64748B]">Particle Motion</div>
                  <div className="text-sm font-bold text-[#0F766E] mt-1">
                    {snapshot.dominantPhase === 'solid'
                      ? 'Jiggling in place'
                      : snapshot.dominantPhase === 'liquid'
                        ? 'Sliding together'
                        : 'Zipping everywhere'}
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-[#E6EBF2] p-3.5">
                  <div className="text-xs text-[#64748B]">Particle Size</div>
                  <div className="text-sm font-bold text-[#17243B] mt-1">
                    Always same size
                  </div>
                </div>
              </div>
            )}

            {activeTier === 'discoverer' && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="rounded-xl bg-white border border-[#E6EBF2] p-3.5">
                  <div className="text-xs text-[#64748B]">Temperature</div>
                  <div className="text-base font-mono font-bold text-[#315BE8] tabular-nums mt-0.5">
                    {fmtTempDisplay(snapshot.temperatureC, 1)} °C
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-[#E6EBF2] p-3.5">
                  <div className="text-xs text-[#64748B]">Phase / Process</div>
                  <div className="text-sm font-bold text-[#17243B] mt-1">
                    {formatTransitionName(
                      snapshot.transitionProcess,
                      snapshot.dominantPhase
                    )}
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-[#E6EBF2] p-3.5">
                  <div className="text-xs text-[#64748B]">Particle Speed</div>
                  <div className="text-base font-mono font-bold text-[#0F766E] tabular-nums mt-0.5">
                    {snapshot.relativeRmsSpeed.toFixed(2)}×
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-[#E6EBF2] p-3.5">
                  <div className="text-xs text-[#64748B]">Avg. Spacing</div>
                  <div className="text-base font-mono font-bold text-[#17243B] tabular-nums mt-0.5">
                    {snapshot.averageSpacingNm.toFixed(2)} nm
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-[#E6EBF2] p-3.5">
                  <div className="text-xs text-[#64748B]">Attraction Hold</div>
                  <div className="text-base font-mono font-bold text-[#315BE8] tabular-nums mt-0.5">
                    {Math.round(snapshot.intermolecularAttractionIndex * 100)}%
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-[#E6EBF2] p-3.5">
                  <div className="text-xs text-[#64748B]">Surface Evaporation</div>
                  <div className="text-sm font-mono font-bold text-[#B45309] tabular-nums mt-1">
                    {snapshot.transitionProcess === 'boiling'
                      ? 'Bulk boiling (100 °C)'
                      : snapshot.evaporatingMoleculeCount > 0
                        ? `${snapshot.evaporatingMoleculeCount} escaping`
                        : 'Minimal'}
                  </div>
                </div>
              </div>
            )}

            {activeTier === 'innovator' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-xl bg-white border border-[#E6EBF2] p-3">
                    <div className="text-[11px] text-[#64748B]">Temperature</div>
                    <div className="text-sm font-mono font-bold text-[#315BE8] tabular-nums mt-0.5">
                      {fmtTempDisplay(snapshot.temperatureC, 1)} °C
                    </div>
                    <div className="text-[11px] font-mono text-[#64748B] tabular-nums">
                      {snapshot.temperatureK.toFixed(1)} K
                    </div>
                  </div>
                  <div className="rounded-xl bg-white border border-[#E6EBF2] p-3">
                    <div className="text-[11px] text-[#64748B]">Total Energy E</div>
                    <div className="text-sm font-mono font-bold text-[#17243B] tabular-nums mt-0.5">
                      {snapshot.thermalEnergyKJ.toFixed(2)} kJ/mol
                    </div>
                    <div className="text-[11px] font-mono text-[#64748B] tabular-nums">
                      Sensible {snapshot.sensibleEnergyKJ.toFixed(2)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-white border border-[#E6EBF2] p-3">
                    <div className="text-[11px] text-[#64748B]">Latent Potential</div>
                    <div className="text-sm font-mono font-bold text-[#0F766E] tabular-nums mt-0.5">
                      {snapshot.latentPotentialKJ.toFixed(2)} kJ/mol
                    </div>
                    <div className="text-[11px] font-mono text-[#64748B]">
                      {snapshot.isOnPhasePlateau ? 'On plateau' : 'Stored in phase'}
                    </div>
                  </div>
                  <div className="rounded-xl bg-white border border-[#E6EBF2] p-3">
                    <div className="text-[11px] text-[#64748B]">Avg. Kinetic E_k</div>
                    <div className="text-sm font-mono font-bold text-[#B45309] tabular-nums mt-0.5">
                      {snapshot.avgKineticEnergyKJPerMol.toFixed(2)} kJ/mol
                    </div>
                    <div className="text-[11px] font-mono text-[#64748B] tabular-nums">
                      RMS {snapshot.relativeRmsSpeed.toFixed(2)}×
                    </div>
                  </div>
                  <div className="rounded-xl bg-white border border-[#E6EBF2] p-3">
                    <div className="text-[11px] text-[#64748B]">Vapor Pressure</div>
                    <div className="text-sm font-mono font-bold text-[#17243B] tabular-nums mt-0.5">
                      {snapshot.vaporPressureAtm.toFixed(3)} atm
                    </div>
                    <div className="text-[11px] font-mono text-[#64748B] tabular-nums">
                      P_ext = {snapshot.externalPressureAtm} atm
                    </div>
                  </div>
                  <div className="rounded-xl bg-white border border-[#E6EBF2] p-3">
                    <div className="text-[11px] text-[#64748B]">Avg. Spacing</div>
                    <div className="text-sm font-mono font-bold text-[#17243B] tabular-nums mt-0.5">
                      {snapshot.averageSpacingNm.toFixed(2)} nm
                    </div>
                    <div className="text-[11px] font-mono text-[#64748B]">
                      d_mol constant
                    </div>
                  </div>
                  <div className="rounded-xl bg-white border border-[#E6EBF2] p-3">
                    <div className="text-[11px] text-[#64748B]">Phase Mix</div>
                    <div className="text-xs font-mono font-bold text-[#17243B] tabular-nums mt-1">
                      S:{Math.round(snapshot.solidFraction * 100)}% L:
                      {Math.round(snapshot.liquidFraction * 100)}% G:
                      {Math.round(snapshot.gasFraction * 100)}%
                    </div>
                  </div>
                  <div className="rounded-xl bg-white border border-[#E6EBF2] p-3">
                    <div className="text-[11px] text-[#64748B]">Process</div>
                    <div className="text-xs font-bold text-[#315BE8] mt-1 leading-tight">
                      {formatTransitionName(
                        snapshot.transitionProcess,
                        snapshot.dominantPhase
                      )}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-[#FAF9F6] border border-[#E6EBF2] px-4 py-3 text-xs font-mono text-[#475569] flex flex-wrap items-center justify-between gap-2">
                  <span>E_total = E_sensible + E_latent</span>
                  <span>E_k = (3/2) R T_K</span>
                  <span>
                    L_f = {curveSpec.latentFusionKJ.toFixed(1)} · L_v ={' '}
                    {curveSpec.latentVaporizationKJ.toFixed(1)} · L_sub ={' '}
                    {curveSpec.latentSublimationKJ.toFixed(1)} kJ/mol
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN (5/12): Chemistry Controls & Guided Challenge */}
          <div className="xl:col-span-5 space-y-5">
            <div className="rounded-xl bg-[#FAF9F6] border border-[#E6EBF2] p-5 space-y-5">
              <div className="space-y-1">
                <div className="text-xs font-mono font-semibold text-[#16A6A0] uppercase tracking-wider">
                  Step 2 · Thermal Chamber Controls
                </div>
                <h4 className="text-base font-bold text-[#17243B]">
                  Choose Starting State &amp; Control Thermal Energy
                </h4>
              </div>

              {/* 1. Initial Matter State Selector */}
              <div className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs sm:text-sm font-semibold text-[#17243B]">
                    Starting State Preset
                  </span>
                  <span className="text-xs text-[#64748B]">
                    Resets chamber into state
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {INITIAL_STATE_OPTIONS.map((opt) => {
                    const isDisabled =
                      params.pressureRegime === 'low-pressure' &&
                      opt.id === 'liquid';
                    const isCurrent =
                      !isDisabled && snapshot.dominantPhase === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={isDisabled}
                        aria-pressed={isCurrent}
                        onClick={() => handleSelectInitialState(opt.id)}
                        className={`min-h-[48px] px-3 py-2 rounded-lg border text-center transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                          isCurrent
                            ? 'bg-[#315BE8] text-white border-[#315BE8]'
                            : 'bg-white text-[#17243B] border-[#E6EBF2] hover:border-[#315BE8]/50'
                        }`}
                      >
                        <span className="block text-xs sm:text-sm font-bold">
                          {opt.label}
                        </span>
                        <span
                          className={`block text-[11px] font-mono tabular-nums ${
                            isCurrent ? 'text-white/90' : 'text-[#64748B]'
                          }`}
                        >
                          {isDisabled ? 'Bypassed' : opt.tempNote}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {params.pressureRegime === 'low-pressure' && (
                  <p className="text-xs text-[#475569]">
                    At 0.0026 atm (below water’s ~0.0060 atm triple point), liquid is unstable—matter transitions directly between Solid and Gas at −10 °C.
                  </p>
                )}
              </div>

              {/* 2. Heating / Hold / Cooling Thermal Plate Control */}
              <div className="space-y-2 pt-4 border-t border-[#E6EBF2]">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs sm:text-sm font-semibold text-[#17243B]">
                    Thermal Plate (Add or Remove Heat)
                  </span>
                  <span className="text-xs font-mono text-[#64748B]">
                    {params.thermalMode === 'heat'
                      ? `+${params.heatRateKJPerSec.toFixed(1)} kJ/mol·s`
                      : params.thermalMode === 'cool'
                        ? `−${params.heatRateKJPerSec.toFixed(1)} kJ/mol·s`
                        : '0.0 kJ/mol·s'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {THERMAL_MODE_OPTIONS.map((opt) => {
                    const isActive = params.thermalMode === opt.id;
                    const activeClasses =
                      opt.id === 'heat'
                        ? 'bg-[#FEF6EB] text-[#B45309] border-[#F3A644]'
                        : opt.id === 'cool'
                          ? 'bg-[#EEF3FF] text-[#1D4ED8] border-[#315BE8]'
                          : 'bg-[#EAF8F7] text-[#0F766E] border-[#16A6A0]';

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => handleSelectThermalMode(opt.id)}
                        className={`min-h-[54px] px-2.5 py-2 rounded-lg border text-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                          isActive
                            ? `${activeClasses} font-bold`
                            : 'bg-white text-[#17243B] border-[#E6EBF2] hover:border-[#315BE8]/50'
                        }`}
                      >
                        <span className="inline-flex items-center justify-center gap-1 text-xs sm:text-sm font-semibold">
                          {opt.id === 'cool' && (
                            <Snowflake className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          )}
                          {opt.id === 'hold' && (
                            <PauseCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          )}
                          {opt.id === 'heat' && (
                            <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          )}
                          <span>{opt.label.split(' ')[0]}</span>
                        </span>
                        <span className="block text-[11px] text-[#475569] mt-0.5">
                          {opt.shortHint}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. Direct Temperature Slider */}
              <div className="pt-4 border-t border-[#E6EBF2]">
                <SimulationSliderControl
                  id="states-of-matter-temp-slider"
                  label="Jump Directly to Temperature"
                  value={(Math.round(snapshot.temperatureC / 5) * 5) || 0}
                  min={MIN_TEMP_C}
                  max={MAX_TEMP_C}
                  step={5}
                  unit="°C"
                  displayValue={fmtTempDisplay(snapshot.temperatureC, 0)}
                  helperText={
                    activeTier === 'explorer'
                      ? 'Slide left for colder ice, middle for water, right for hot steam'
                      : params.pressureRegime === 'low-pressure'
                        ? 'Sublimation occurs at −10 °C (P_vap = P_ext = 0.0026 atm)'
                        : 'Melting at 0 °C · Evaporation below 100 °C · Boiling at 100 °C'
                  }
                  minLabel="−40 °C (Ice)"
                  maxLabel="140 °C (Gas)"
                  onChange={handleTemperatureJump}
                />
              </div>

              {/* 4. Heating / Cooling Rate Slider (Discoverer & Innovator) */}
              {activeTier !== 'explorer' && (
                <div className="pt-4 border-t border-[#E6EBF2]">
                  <SimulationSliderControl
                    id="states-of-matter-heat-rate-slider"
                    label="Heating / Cooling Rate"
                    value={params.heatRateKJPerSec}
                    min={0.5}
                    max={4.0}
                    step={0.5}
                    unit="kJ/mol·s"
                    displayValue={params.heatRateKJPerSec.toFixed(1)}
                    helperText="Controls how quickly thermal energy enters or leaves the chamber"
                    minLabel="0.5 (Gentle)"
                    maxLabel="4.0 (Rapid)"
                    onChange={handleHeatRateChange}
                  />
                </div>
              )}

              {/* 5. Pressure Regime Selector (Innovator Only) */}
              {activeTier === 'innovator' && (
                <div className="space-y-2 pt-4 border-t border-[#E6EBF2]">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs sm:text-sm font-semibold text-[#17243B]">
                      External Pressure Regime
                    </span>
                    <span className="text-xs font-mono text-[#64748B]">
                      P_ext = {snapshot.externalPressureAtm} atm
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      aria-pressed={params.pressureRegime === 'standard'}
                      onClick={() => handlePressureRegimeChange('standard')}
                      className={`min-h-[48px] px-3 py-2 rounded-lg border text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                        params.pressureRegime === 'standard'
                          ? 'bg-[#315BE8] text-white border-[#315BE8]'
                          : 'bg-white text-[#17243B] border-[#E6EBF2] hover:border-[#315BE8]/50'
                      }`}
                    >
                      <span className="block text-xs font-bold">Standard (1.0 atm)</span>
                      <span
                        className={`block text-[11px] ${
                          params.pressureRegime === 'standard'
                            ? 'text-white/90'
                            : 'text-[#475569]'
                        }`}
                      >
                        Solid → Liquid → Gas
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={params.pressureRegime === 'low-pressure'}
                      onClick={() => handlePressureRegimeChange('low-pressure')}
                      className={`min-h-[48px] px-3 py-2 rounded-lg border text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                        params.pressureRegime === 'low-pressure'
                          ? 'bg-[#315BE8] text-white border-[#315BE8]'
                          : 'bg-white text-[#17243B] border-[#E6EBF2] hover:border-[#315BE8]/50'
                      }`}
                    >
                      <span className="block text-xs font-bold">
                        Low Pressure (0.0026 atm)
                      </span>
                      <span
                        className={`block text-[11px] ${
                          params.pressureRegime === 'low-pressure'
                            ? 'text-white/90'
                            : 'text-[#475569]'
                        }`}
                      >
                        Sublimation &amp; Deposition
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Step 3: Guided Investigation Challenge */}
            <div
              className={`rounded-xl border p-5 space-y-3.5 transition-colors ${
                challengeStatus.completed
                  ? 'bg-[#EAF8F7] border-[#16A6A0]'
                  : 'bg-white border-[#E6EBF2]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-mono font-semibold text-[#0F766E]">
                    <Target className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Step 3 · Guided Investigation Challenge</span>
                  </div>
                  <h4 className="text-sm sm:text-base font-bold text-[#17243B]">
                    {tierGuide.challenge.title}
                  </h4>
                </div>
                {challengeStatus.completed && (
                  <CheckCircle2
                    className="w-5 h-5 text-[#0F766E] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                )}
              </div>

              <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                {tierGuide.challenge.goal}
              </p>

              <div
                aria-live="polite"
                className={`p-3 rounded-lg border text-xs leading-relaxed ${
                  challengeStatus.completed
                    ? 'bg-white/90 border-[#16A6A0]/50 text-[#0F766E] font-semibold'
                    : 'bg-[#F6F9FF] border-[#E6EBF2] text-[#17243B]'
                }`}
              >
                {challengeStatus.progressMessage}
              </div>

              <div>
                <button
                  type="button"
                  aria-expanded={showChallengeHint}
                  aria-controls="states-of-matter-challenge-hint"
                  onClick={() => setShowChallengeHint((v) => !v)}
                  className="min-h-[40px] text-xs font-semibold text-[#315BE8] hover:text-[#2548C9] inline-flex items-center gap-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] rounded"
                >
                  <span>
                    {showChallengeHint ? 'Hide investigation hint' : 'Need a hint?'}
                  </span>
                  {showChallengeHint ? (
                    <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
                {showChallengeHint && (
                  <p
                    id="states-of-matter-challenge-hint"
                    className="mt-2 p-3 rounded-lg bg-[#FEF6EB] border border-[#F3A644]/50 text-xs text-[#17243B] leading-relaxed"
                  >
                    {tierGuide.challenge.hint}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Step 4: Quick Conceptual Check (Unscored, Temporary Browser State Only) */}
        <div className="pt-6 border-t border-[#E6EBF2] space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <div className="text-xs font-mono font-semibold text-[#315BE8] uppercase tracking-wider">
                Step 4 · Quick Conceptual Check
              </div>
              <h4 className="text-lg font-bold text-[#17243B] mt-0.5">
                Verify Your Chemistry Understanding ({tierMeta.label})
              </h4>
            </div>
            <p className="text-xs text-[#64748B]">
              Self-check only · No scores recorded or sent anywhere
            </p>
          </div>

          <SimulationKnowledgeCheckList
            checks={tierGuide.knowledgeChecks}
            selectedAnswers={selectedCheckAnswers}
            onSelectAnswer={(checkId, optionId) =>
              setSelectedCheckAnswers((prev) => ({
                ...prev,
                [checkId]: optionId,
              }))
            }
          />
        </div>

        {/* Scientific Model Notes & Assumptions (Expandable) */}
        <div className="pt-6 border-t border-[#E6EBF2]">
          <button
            type="button"
            aria-expanded={showAssumptions}
            aria-controls="states-of-matter-model-assumptions"
            onClick={() => setShowAssumptions((v) => !v)}
            className="w-full min-h-[44px] flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#FAF9F6] hover:bg-[#F6F9FF] border border-[#E6EBF2] text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8]"
          >
            <span className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#17243B]">
              <Info className="w-4 h-4 text-[#315BE8] shrink-0" aria-hidden="true" />
              <span>
                Chemistry Model Assumptions &amp; Educational Simplifications
              </span>
            </span>
            {showAssumptions ? (
              <ChevronUp className="w-4 h-4 text-[#64748B] shrink-0" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#64748B] shrink-0" aria-hidden="true" />
            )}
          </button>

          {showAssumptions && (
            <div
              id="states-of-matter-model-assumptions"
              className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3"
            >
              {CHEMISTRY_MODEL_ASSUMPTIONS.map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl bg-white border border-[#E6EBF2] p-4 space-y-1.5"
                >
                  <h5 className="text-xs sm:text-sm font-bold text-[#17243B]">
                    {item.title}
                  </h5>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
