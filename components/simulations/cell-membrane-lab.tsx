'use client';

/**
 * Genustride Learn — Interactive Cell Membrane, Diffusion & Osmosis Laboratory
 *
 * First complete interactive Biology simulation integrated with the standardized
 * `InteractiveActivitySlot` (`slot-bio-osmosis-membrane`) on `/learn/biology`.
 *
 * Reuses shared simulation primitives from Stage 6 while delivering a Biology-native
 * cellular microscopy environment across Explorer (8–10), Discoverer (11–13), and
 * Innovator (14–16).
 */

import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Droplets,
  Info,
  Target,
} from 'lucide-react';
import {
  LAUNCH_AGE_GROUPS,
  type AgeGroupId,
} from '@/lib/learning-taxonomy';
import {useMotionSystem} from '@/components/motion/motion-provider';
import {
  BIOLOGY_MODEL_ASSUMPTIONS,
  MAX_SOLUTE_PCT,
  MEMBRANE_PERMEABILITY_PRESETS,
  MIN_SOLUTE_PCT,
  MOSM_PER_PCT,
  TOTAL_SYSTEM_VOLUME,
  WATER_ENVIRONMENT_PRESETS,
  computeCellMembraneSnapshot,
  createInitialCellMembraneState,
  getPermeabilityPreset,
  getWaterEnvironmentPreset,
  sanitizeCellMembraneParams,
  stepCellMembraneState,
  syncParticlesToCompartmentState,
  type CellMembraneParams,
  type CellMembraneState,
  type MembranePermeabilityId,
  type WaterEnvironmentPresetId,
} from '@/lib/simulations/cell-membrane-biology';
import {
  CELL_MEMBRANE_TIER_DESCRIPTIONS,
  CELL_MEMBRANE_TIER_GUIDES,
  generateCellMembraneExplanation,
} from '@/lib/simulations/cell-membrane-content';
import {
  SimulationKnowledgeCheckList,
  SimulationLevelTabs,
  SimulationPlaybackBar,
  SimulationPredictionCard,
  SimulationSliderControl,
} from './simulation-primitives';
import {CellMembraneStage} from './cell-membrane-stage';

export interface CellMembraneLabProps {
  initialTier?: AgeGroupId;
}

const SPEED_OPTIONS = [
  {value: 0.5, label: '0.5× Slow'},
  {value: 1.0, label: '1.0× Normal'},
  {value: 2.0, label: '2.0× Fast'},
] as const;

export function CellMembraneLab({
  initialTier = 'explorer',
}: CellMembraneLabProps) {
  const {reduceMotion} = useMotionSystem();

  const [activeTier, setActiveTier] = useState<AgeGroupId>(initialTier);
  const [params, setParams] = useState<CellMembraneParams>(
    CELL_MEMBRANE_TIER_GUIDES[initialTier].defaultParams
  );
  const [simState, setSimState] = useState<CellMembraneState>(() =>
    createInitialCellMembraneState(
      CELL_MEMBRANE_TIER_GUIDES[initialTier].defaultParams
    )
  );
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [showFlowArrows, setShowFlowArrows] = useState<boolean>(true);
  const [showLabels, setShowLabels] = useState<boolean>(true);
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
  const tierGuide = CELL_MEMBRANE_TIER_GUIDES[activeTier];
  const tierMeta =
    LAUNCH_AGE_GROUPS.find((g) => g.id === activeTier) || LAUNCH_AGE_GROUPS[0];

  // Keep latest refs accessible inside async rAF / interval callbacks
  const paramsRef = useRef<CellMembraneParams>(params);
  const stateRef = useRef<CellMembraneState>(simState);
  useEffect(() => {
    paramsRef.current = params;
  }, [params]);
  useEffect(() => {
    stateRef.current = simState;
  }, [simState]);

  // Sync lab tier if the parent Biology page's age-tier tab changes after mount
  const lastInitialTierRef = useRef<AgeGroupId>(initialTier);
  useEffect(() => {
    if (lastInitialTierRef.current !== initialTier) {
      lastInitialTierRef.current = initialTier;
      const nextDefaults = CELL_MEMBRANE_TIER_GUIDES[initialTier].defaultParams;
      const nextState = createInitialCellMembraneState(nextDefaults);
      paramsRef.current = nextDefaults;
      stateRef.current = nextState;
      setActiveTier(initialTier);
      setIsPlaying(false);
      setParams(nextDefaults);
      setSimState(nextState);
      setShowChallengeHint(false);
    }
  }, [initialTier]);

  const snapshot = useMemo(
    () => computeCellMembraneSnapshot(params, simState),
    [params, simState]
  );

  const dynamicExplanation = useMemo(
    () => generateCellMembraneExplanation(activeTier, params, snapshot, simState),
    [activeTier, params, snapshot, simState]
  );

  const challengeStatus = useMemo(
    () => tierGuide.challenge.checkCompleted(params, snapshot, simState),
    [tierGuide, params, snapshot, simState]
  );

  const handleTierChange = useCallback((nextTier: AgeGroupId) => {
    const nextDefaults = CELL_MEMBRANE_TIER_GUIDES[nextTier].defaultParams;
    const nextState = createInitialCellMembraneState(nextDefaults);
    paramsRef.current = nextDefaults;
    stateRef.current = nextState;
    setActiveTier(nextTier);
    setIsPlaying(false);
    setParams(nextDefaults);
    setSimState(nextState);
    setShowChallengeHint(false);
  }, []);

  /**
   * Updates concentration parameters seamlessly:
   * - Before starting (t = 0), resets initial particles to reflect exact concentrations.
   * - Mid-experiment (t > 0), updates the live compartment solute amount immediately
   *   so learners can observe real-time hypotonic/hypertonic reversals!
   */
  const handleSoluteChange = useCallback(
    (
      patch: Partial<
        Pick<
          CellMembraneParams,
          'initialInsideSolutePct' | 'initialOutsideSolutePct' | 'waterEnvironmentId'
        >
      >
    ) => {
      const nextParams = sanitizeCellMembraneParams({
        ...paramsRef.current,
        ...patch,
      });
      paramsRef.current = nextParams;
      setParams(nextParams);

      const cur = stateRef.current;
      if (cur.elapsedSec < 0.05) {
        const fresh = createInitialCellMembraneState(nextParams);
        stateRef.current = fresh;
        setSimState(fresh);
      } else {
        const outsideVol = Math.max(0.5, TOTAL_SYSTEM_VOLUME - cur.cellVolumeRatio);
        const updatedAmounts: CellMembraneState = {
          ...cur,
          insideSoluteAmount:
            patch.initialInsideSolutePct !== undefined
              ? nextParams.initialInsideSolutePct * cur.cellVolumeRatio
              : cur.insideSoluteAmount,
          outsideSoluteAmount:
            patch.initialOutsideSolutePct !== undefined
              ? nextParams.initialOutsideSolutePct * outsideVol
              : cur.outsideSoluteAmount,
        };
        const synced = syncParticlesToCompartmentState(nextParams, updatedAmounts);
        stateRef.current = synced;
        setSimState(synced);
      }
    },
    []
  );

  const handleWaterEnvironmentSelect = useCallback(
    (envId: WaterEnvironmentPresetId) => {
      const preset = getWaterEnvironmentPreset(envId);
      handleSoluteChange({
        waterEnvironmentId: envId,
        initialOutsideSolutePct:
          envId === 'custom'
            ? paramsRef.current.initialOutsideSolutePct
            : preset.outsideSolutePct,
      });
    },
    [handleSoluteChange]
  );

  const handlePermeabilityPresetSelect = useCallback(
    (permeabilityId: MembranePermeabilityId) => {
      const preset = getPermeabilityPreset(permeabilityId);
      const prev = paramsRef.current;
      const nextParams = sanitizeCellMembraneParams({
        ...prev,
        permeabilityId,
        waterPermeability:
          permeabilityId === 'custom'
            ? prev.waterPermeability
            : preset.waterPermeability,
        smallSolutePermeability:
          permeabilityId === 'custom'
            ? prev.smallSolutePermeability
            : preset.smallSolutePermeability,
        largeSolutePermeability:
          permeabilityId === 'custom'
            ? prev.largeSolutePermeability
            : preset.largeSolutePermeability,
      });
      const smallPresenceChanged =
        (prev.smallSolutePermeability > 0.01) !==
        (nextParams.smallSolutePermeability > 0.01);

      paramsRef.current = nextParams;
      setParams(nextParams);

      if (stateRef.current.elapsedSec < 0.05) {
        const fresh = createInitialCellMembraneState(nextParams);
        stateRef.current = fresh;
        setSimState(fresh);
      } else if (smallPresenceChanged) {
        // Add or remove small diffusing particles cleanly without wiping cell volume/time
        const synced = syncParticlesToCompartmentState(
          nextParams,
          stateRef.current
        );
        stateRef.current = synced;
        setSimState(synced);
      }
    },
    []
  );

  const handleCustomPermeabilityChange = useCallback(
    (
      patch: Partial<
        Pick<
          CellMembraneParams,
          'waterPermeability' | 'largeSolutePermeability' | 'smallSolutePermeability'
        >
      >
    ) => {
      const nextParams = sanitizeCellMembraneParams({
        ...paramsRef.current,
        permeabilityId: 'custom',
        ...patch,
      });
      paramsRef.current = nextParams;
      setParams(nextParams);
    },
    []
  );

  const handleSpeedChange = useCallback((simulationSpeed: number) => {
    const nextParams = sanitizeCellMembraneParams({
      ...paramsRef.current,
      simulationSpeed,
    });
    paramsRef.current = nextParams;
    setParams(nextParams);
  }, []);

  const handleReset = useCallback(() => {
    const resetState = createInitialCellMembraneState(paramsRef.current);
    stateRef.current = resetState;
    setIsPlaying(false);
    setSimState(resetState);
  }, []);

  const handleStepForward = useCallback(() => {
    setIsPlaying(false);
    const next = stepCellMembraneState(paramsRef.current, stateRef.current, 1.0);
    stateRef.current = next;
    setSimState(next);
  }, []);

  const handleTogglePlay = useCallback(() => {
    setIsPlaying((prev) => !prev);
  }, []);

  // Main transport simulation loop (smooth rAF normally; calm 350ms discrete snapshots in simplified/reduced-motion mode)
  useEffect(() => {
    if (!isPlaying) return;

    if (effectiveSimplifiedMode) {
      const intervalId = window.setInterval(() => {
        const next = stepCellMembraneState(
          paramsRef.current,
          stateRef.current,
          0.5
        );
        stateRef.current = next;
        setSimState(next);
      }, 350);
      return () => window.clearInterval(intervalId);
    }

    let rafId = 0;
    let lastTimestamp = performance.now();

    const tick = (now: number) => {
      const dtSec = Math.min((now - lastTimestamp) / 1000, 0.05);
      lastTimestamp = now;

      const next = stepCellMembraneState(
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
  }, [isPlaying, effectiveSimplifiedMode]);

  // Visible presets calibrated per learning tier
  const waterPresets =
    activeTier === 'explorer'
      ? WATER_ENVIRONMENT_PRESETS.filter((w) => w.id !== 'custom')
      : WATER_ENVIRONMENT_PRESETS;

  const permeabilityPresets =
    activeTier === 'explorer'
      ? MEMBRANE_PERMEABILITY_PRESETS.filter(
          (p) => p.id === 'water-only' || p.id === 'selective-small' || p.id === 'freely-permeable'
        )
      : activeTier === 'discoverer'
        ? MEMBRANE_PERMEABILITY_PRESETS.filter((p) => p.id !== 'custom')
        : MEMBRANE_PERMEABILITY_PRESETS;

  return (
    <div className="space-y-8">
      {/* =====================================================================
          HEADER: AGE-TIERED LEVEL SELECTOR + CELL MEMBRANE INTRO & OBJECTIVES
         ===================================================================== */}
      <div className="rounded-2xl bg-white border border-[#E6EBF2] p-5 sm:p-7 space-y-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
            <span className="font-mono font-bold text-[#0F766E] uppercase">
              Interactive Biology Laboratory · Slot: Cell Membrane &amp; Osmosis
            </span>
            <span className="font-mono">
              {tierMeta.label} ({tierMeta.ageRange}) · No Login Required
            </span>
          </div>

          <h3 className="text-2xl sm:text-3xl font-extrabold text-[#17243B] tracking-tight">
            Cell Membrane, Diffusion &amp; Osmosis Simulator
          </h3>
          <p className="text-sm sm:text-base font-semibold text-[#0F766E]">
            {tierGuide.labSubtitle}
          </p>
        </div>

        {/* Shared 3-Tier Learning Level Switcher */}
        <SimulationLevelTabs
          activeTier={activeTier}
          onChangeTier={handleTierChange}
          ariaLabel="Select learning level for Cell Membrane, Diffusion and Osmosis simulation"
          idPrefix="cell-membrane"
          panelId="cell-membrane-tabpanel"
          tierDescriptions={CELL_MEMBRANE_TIER_DESCRIPTIONS}
        />

        {/* Introduction & Learning Objectives Split */}
        <div
          id="cell-membrane-tabpanel"
          role="tabpanel"
          aria-labelledby={`cell-membrane-tab-${activeTier}`}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2 border-t border-[#E6EBF2]"
        >
          <div className="lg:col-span-6 space-y-2">
            <div className="text-xs font-semibold text-[#17243B]">
              Introduction to the Cell Membrane
            </div>
            <p className="text-sm text-[#475569] leading-relaxed">
              {tierGuide.introduction}
            </p>
          </div>

          <div className="lg:col-span-6 space-y-2">
            <div className="text-xs font-semibold text-[#17243B]">
              What You Will Discover ({tierMeta.label})
            </div>
            <ul className="space-y-1.5">
              {tierGuide.learningObjectives.map((objective) => (
                <li
                  key={objective}
                  className="flex items-start gap-2 text-xs sm:text-sm text-[#475569] leading-relaxed"
                >
                  <CheckCircle2
                    className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{objective}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* =====================================================================
          STEP 1: PRE-EXPERIMENT PREDICTION
         ===================================================================== */}
      <SimulationPredictionCard
        prompt={tierGuide.prediction.prompt}
        options={tierGuide.prediction.options}
        selectedOptionId={selectedPredictions[activeTier]}
        subtitle="Pick your prediction, then test it in the cell chamber"
        onSelectOption={(optionId) =>
          setSelectedPredictions((prev) => ({
            ...prev,
            [activeTier]: optionId,
          }))
        }
      />

      {/* =====================================================================
          STEP 2: TWO-ZONE CELLULAR MICROSCOPY SANDBOX (STAGE + CONTROLS)
         ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT / TOP ZONE (7 Cols): 2D Cellular Stage + Playback + Live Biology Explanation */}
        <div className="lg:col-span-7 space-y-4">
          <CellMembraneStage
            tier={activeTier}
            params={params}
            snapshot={snapshot}
            state={simState}
            showFlowArrows={showFlowArrows}
            showLabels={showLabels}
            isSimplifiedMode={effectiveSimplifiedMode}
          />

          {/* Playback, Speed & Display Toggles */}
          <div className="rounded-xl bg-white border border-[#E6EBF2] p-4 space-y-4">
            <SimulationPlaybackBar
              isPlaying={isPlaying}
              canPlay={true}
              isSimplifiedMode={effectiveSimplifiedMode}
              reducedMotionActive={reduceMotion}
              stepLabel="Step +1s"
              stepTitle="Advance cellular transport by 1.0 second"
              onTogglePlay={handleTogglePlay}
              onStepForward={handleStepForward}
              onReset={handleReset}
              onToggleSimplifiedMode={() =>
                setSimplifiedModeOverride((prev) => !(prev ?? reduceMotion))
              }
            />

            {/* Speed Selector + Visual Overlay Toggles */}
            <div className="pt-3 border-t border-[#E6EBF2] flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-4">
                <label className="min-h-[40px] inline-flex items-center gap-2 font-semibold text-[#17243B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showFlowArrows}
                    onChange={(e) => setShowFlowArrows(e.target.checked)}
                    className="w-4 h-4 accent-[#0F766E] rounded cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] focus-visible:ring-offset-2"
                  />
                  <span>Show Flow Arrows</span>
                </label>

                <label className="min-h-[40px] inline-flex items-center gap-2 font-semibold text-[#17243B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showLabels}
                    onChange={(e) => setShowLabels(e.target.checked)}
                    className="w-4 h-4 accent-[#0F766E] rounded cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] focus-visible:ring-offset-2"
                  />
                  <span>Show Chamber Labels</span>
                </label>
              </div>

              <div
                role="group"
                aria-label="Simulation speed"
                className="inline-flex items-center gap-1"
              >
                <span className="text-[#475569] font-medium mr-1">Speed:</span>
                {SPEED_OPTIONS.map((opt) => {
                  const isActive = Math.abs(params.simulationSpeed - opt.value) < 0.05;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => handleSpeedChange(opt.value)}
                      className={`min-h-[40px] px-2.5 py-1 rounded-md border font-mono text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                        isActive
                          ? 'bg-[#0F766E] text-white border-[#0F766E]'
                          : 'bg-[#F6F9FF] text-[#17243B] border-[#E6EBF2] hover:border-[#0F766E]/60'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Live Biological Explanation ("What Is Happening Right Now") */}
          <div className="rounded-xl bg-white border border-[#E6EBF2] p-5 space-y-2">
            <div className="text-xs font-mono font-semibold text-[#0F766E] uppercase">
              Live Observation · Cellular Transport Process
            </div>
            <h4
              aria-live="polite"
              className="text-base sm:text-lg font-bold text-[#17243B]"
            >
              {dynamicExplanation.headline}
            </h4>
            <p className="text-sm text-[#475569] leading-relaxed">
              {dynamicExplanation.body}
            </p>
          </div>

          {/* Age-Calibrated Concentration & Transport Readouts */}
          {activeTier === 'explorer' ? (
            <div className="rounded-xl bg-[#F6F9FF] border border-[#E6EBF2] p-5 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="text-xs font-semibold text-[#17243B]">
                  Crowding vs. Free Water Comparison
                </div>
                <div className="text-[11px] font-mono text-[#475569]">
                  Water % + Solute % = 100%
                </div>
              </div>

              <div className="space-y-3">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-[#0369A1]">Inside Cell: Dissolved Crowding</span>
                    <span className="font-mono tabular-nums text-[#475569]">
                      {snapshot.insideSolutePct.toFixed(1)}% solute ·{' '}
                      {snapshot.insideFreeWaterPct.toFixed(1)}% water
                    </span>
                  </div>
                  <div className="h-3 rounded-full bg-white border border-[#E6EBF2] overflow-hidden">
                    <div
                      style={{
                        width: `${Math.min(100, snapshot.insideSolutePct * 10).toFixed(1)}%`,
                      }}
                      className="h-full bg-[#B45309] rounded-full transition-[width] duration-150"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-[#0F766E]">Outside Cell: Dissolved Crowding</span>
                    <span className="font-mono tabular-nums text-[#475569]">
                      {snapshot.outsideSolutePct.toFixed(1)}% solute ·{' '}
                      {snapshot.outsideFreeWaterPct.toFixed(1)}% water
                    </span>
                  </div>
                  <div className="h-3 rounded-full bg-white border border-[#E6EBF2] overflow-hidden">
                    <div
                      style={{
                        width: `${Math.min(100, snapshot.outsideSolutePct * 10).toFixed(1)}%`,
                      }}
                      className="h-full bg-[#0F766E] rounded-full transition-[width] duration-150"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-[#E6EBF2] grid grid-cols-2 gap-3 text-xs">
                <div>
                  <div className="text-[#475569]">Cell Shape Right Now</div>
                  <div className="text-base font-bold text-[#17243B] capitalize">
                    {snapshot.cellStructuralState === 'swollen'
                      ? 'Swollen (Full of Water)'
                      : snapshot.cellStructuralState === 'shrunken'
                        ? 'Shrunken (Lost Water)'
                        : 'Healthy & Balanced'}
                  </div>
                </div>
                <div>
                  <div className="text-[#475569]">Cell Size vs. Start</div>
                  <div className="text-base font-mono font-bold tabular-nums text-[#0F766E]">
                    {(simState.cellVolumeRatio * 100).toFixed(0)}%
                  </div>
                </div>
              </div>
            </div>
          ) : activeTier === 'discoverer' ? (
            <div className="rounded-xl bg-[#F6F9FF] border border-[#E6EBF2] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[#17243B]">
                  Live Concentration, Tonicity &amp; Transport Readouts
                </div>
                <div className="text-xs font-mono font-semibold text-[#0F766E]">
                  External Tonicity: {snapshot.tonicity.toUpperCase()}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="p-3 rounded-lg bg-white border border-[#E6EBF2]">
                  <div className="text-[11px] text-[#475569]">Inside Solute</div>
                  <div className="text-base font-mono font-bold tabular-nums text-[#B45309]">
                    {snapshot.insideSolutePct.toFixed(1)}%
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-white border border-[#E6EBF2]">
                  <div className="text-[11px] text-[#475569]">Outside Solute</div>
                  <div className="text-base font-mono font-bold tabular-nums text-[#B45309]">
                    {snapshot.outsideSolutePct.toFixed(1)}%
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-white border border-[#E6EBF2]">
                  <div className="text-[11px] text-[#475569]">Cell Volume</div>
                  <div className="text-base font-mono font-bold tabular-nums text-[#0F766E]">
                    {(simState.cellVolumeRatio * 100).toFixed(0)}%
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-white border border-[#E6EBF2]">
                  <div className="text-[11px] text-[#475569]">Net Water Flow</div>
                  <div className="text-sm font-mono font-bold tabular-nums text-[#0369A1]">
                    {snapshot.netWaterFluxPerSec > 0.0025
                      ? 'Into Cell →'
                      : snapshot.netWaterFluxPerSec < -0.0025
                        ? '← Out of Cell'
                        : 'Balanced (0 net)'}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-white border border-[#E6EBF2]">
                  <div className="text-[11px] text-[#475569]">Water In / Out Motion</div>
                  <div className="text-sm font-mono font-bold tabular-nums text-[#17243B]">
                    {snapshot.waterInwardThermalRate.toFixed(0)} in ·{' '}
                    {snapshot.waterOutwardThermalRate.toFixed(0)} out
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-white border border-[#E6EBF2]">
                  <div className="text-[11px] text-[#475569]">
                    {params.smallSolutePermeability > 0.01
                      ? 'Small O₂ (In / Out)'
                      : 'Large Solute Crossing'}
                  </div>
                  <div className="text-sm font-mono font-bold tabular-nums text-[#0F766E]">
                    {params.smallSolutePermeability > 0.01
                      ? `${snapshot.insideSmallDiffusingPct.toFixed(1)}% / ${snapshot.outsideSmallDiffusingPct.toFixed(1)}%`
                      : params.largeSolutePermeability > 0.05
                        ? 'Diffusing'
                        : 'Blocked'}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-[#F6F9FF] border border-[#E6EBF2] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[#17243B]">
                  Quantitative Membrane Transport &amp; Gradient Analysis
                </div>
                <div className="text-xs font-mono text-[#0F766E] font-semibold">
                  J_w ∝ P_w · σ · (C_in − C_out)
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3 rounded-lg bg-white border border-[#E6EBF2]">
                  <div className="text-[11px] font-mono text-[#475569]">C_in (Osm)</div>
                  <div className="text-sm font-mono font-bold tabular-nums text-[#B45309]">
                    {snapshot.insideSolutePct.toFixed(2)}%
                  </div>
                  <div className="text-[10px] font-mono tabular-nums text-[#475569]">
                    {snapshot.insideOsmolarityMOsm.toFixed(0)} mOsm/L
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-white border border-[#E6EBF2]">
                  <div className="text-[11px] font-mono text-[#475569]">C_out (Osm)</div>
                  <div className="text-sm font-mono font-bold tabular-nums text-[#B45309]">
                    {snapshot.outsideSolutePct.toFixed(2)}%
                  </div>
                  <div className="text-[10px] font-mono tabular-nums text-[#475569]">
                    {snapshot.outsideOsmolarityMOsm.toFixed(0)} mOsm/L
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-white border border-[#E6EBF2]">
                  <div className="text-[11px] font-mono text-[#475569]">ΔC_osm (Eff.)</div>
                  <div className="text-sm font-mono font-bold tabular-nums text-[#0369A1]">
                    {snapshot.effectiveOsmoticGradientPct >= 0 ? '+' : ''}
                    {snapshot.effectiveOsmoticGradientPct.toFixed(2)}%
                  </div>
                  <div className="text-[10px] font-mono tabular-nums text-[#475569]">
                    σ = {(1 - params.largeSolutePermeability).toFixed(2)}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-white border border-[#E6EBF2]">
                  <div className="text-[11px] font-mono text-[#475569]">Cell Volume</div>
                  <div className="text-sm font-mono font-bold tabular-nums text-[#0F766E]">
                    {(simState.cellVolumeRatio * 100).toFixed(1)}%
                  </div>
                  <div className="text-[10px] font-mono tabular-nums text-[#475569]">
                    {snapshot.tonicity}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-white border border-[#E6EBF2]">
                  <div className="text-[11px] font-mono text-[#475569]">Water Flux J_w</div>
                  <div className="text-sm font-mono font-bold tabular-nums text-[#0369A1]">
                    {snapshot.netWaterFluxPerSec >= 0 ? '+' : ''}
                    {snapshot.netWaterFluxPerSec.toFixed(3)} V₀/s
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-white border border-[#E6EBF2]">
                  <div className="text-[11px] font-mono text-[#475569]">Solute Flux J_s</div>
                  <div className="text-sm font-mono font-bold tabular-nums text-[#B45309]">
                    {snapshot.netLargeSoluteFluxPerSec >= 0 ? '+' : ''}
                    {snapshot.netLargeSoluteFluxPerSec.toFixed(3)} %·V₀/s
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-white border border-[#E6EBF2]">
                  <div className="text-[11px] font-mono text-[#475569]">Thermal In / Out</div>
                  <div className="text-sm font-mono font-bold tabular-nums text-[#17243B]">
                    {snapshot.waterInwardThermalRate.toFixed(1)} /{' '}
                    {snapshot.waterOutwardThermalRate.toFixed(1)}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-white border border-[#E6EBF2]">
                  <div className="text-[11px] font-mono text-[#475569]">Status</div>
                  <div className="text-sm font-mono font-bold text-[#0F766E]">
                    {snapshot.isAtDynamicEquilibrium
                      ? 'Dynamic Eq.'
                      : snapshot.volumeLimitReached !== 'none'
                        ? 'Model Cap'
                        : 'Active Flux'}
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-white border border-[#E6EBF2] space-y-1.5 text-xs font-mono text-[#17243B]">
                <div>
                  <span className="text-[#475569]">Osmotic gradient: </span>
                  σ · (C_in − C_out) = {snapshot.reflectionSigma.toFixed(2)} × (
                  {snapshot.insideSolutePct.toFixed(2)} − {snapshot.outsideSolutePct.toFixed(2)}) ={' '}
                  <strong>{snapshot.effectiveOsmoticGradientPct.toFixed(2)}%</strong>
                </div>
                <div>
                  <span className="text-[#475569]">Thermal crossings: </span>
                  Random H₂O motion stays active in both directions ({snapshot.waterInwardThermalRate.toFixed(1)} in vs.{' '}
                  {snapshot.waterOutwardThermalRate.toFixed(1)} out), yielding net flux only when rates differ.
                </div>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT / BOTTOM ZONE (5 Cols): Cellular Environment & Membrane Controls */}
        <div className="lg:col-span-5 rounded-2xl bg-white border border-[#E6EBF2] p-5 sm:p-6 space-y-6">
          <div className="space-y-1 border-b border-[#E6EBF2] pb-4">
            <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#0F766E] uppercase">
              <Droplets className="w-4 h-4" aria-hidden="true" />
              <span>Cellular Environment Controls</span>
            </div>
            <p className="text-xs text-[#475569]">
              Adjust solutes inside and outside the cell or change membrane
              selectivity to test diffusion and osmosis live.
            </p>
          </div>

          {/* 1. Water Availability / External Solution Presets */}
          <div className="space-y-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs sm:text-sm font-semibold text-[#17243B]">
                {activeTier === 'explorer'
                  ? 'Outside Water Environment'
                  : 'Water Availability & External Solution'}
              </span>
              <span className="text-xs font-mono tabular-nums text-[#0369A1] font-semibold">
                Water: {snapshot.outsideFreeWaterPct.toFixed(1)}%
              </span>
            </div>

            <div
              role="group"
              aria-label="Choose external water environment preset"
              className="grid grid-cols-1 sm:grid-cols-2 gap-2"
            >
              {waterPresets.map((preset) => {
                const isSelected = params.waterEnvironmentId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleWaterEnvironmentSelect(preset.id)}
                    className={`min-h-[44px] px-3 py-2 rounded-lg border text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                      isSelected
                        ? 'bg-[#EAF8F7] border-[#0F766E] text-[#17243B]'
                        : 'bg-white border-[#E6EBF2] text-[#17243B] hover:border-[#0F766E]/60'
                    }`}
                  >
                    <span className="block text-xs font-bold leading-snug">
                      {activeTier === 'explorer'
                        ? preset.explorerLabel
                        : preset.label}
                    </span>
                    <span className="block text-[11px] font-mono text-[#475569] mt-0.5">
                      {preset.id === 'custom'
                        ? 'Set sliders below'
                        : `${preset.outsideSolutePct.toFixed(1)}% solute outside`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Outside Solute Concentration Slider */}
          <div className="pt-4 border-t border-[#E6EBF2]">
            <SimulationSliderControl
              id="cell-outside-solute"
              label={
                activeTier === 'explorer'
                  ? 'Set Outside Crowding (Salt / Sugar)'
                  : 'Set Outside Solute Concentration (C_out)'
              }
              value={params.initialOutsideSolutePct}
              min={MIN_SOLUTE_PCT}
              max={MAX_SOLUTE_PCT}
              step={0.5}
              unit="%"
              displayValue={params.initialOutsideSolutePct.toFixed(1)}
              minLabel="0.0% (Pure Water)"
              maxLabel="10.0% (Very Salty)"
              helperText={
                simState.elapsedSec > 0.05 &&
                Math.abs(snapshot.outsideSolutePct - params.initialOutsideSolutePct) > 0.15
                  ? activeTier === 'innovator'
                    ? `Live: ${snapshot.outsideSolutePct.toFixed(1)}% (${snapshot.outsideOsmolarityMOsm.toFixed(0)} mOsm/L)`
                    : `Live now: ${snapshot.outsideSolutePct.toFixed(1)}%`
                  : activeTier === 'innovator'
                    ? `${(params.initialOutsideSolutePct * MOSM_PER_PCT).toFixed(0)} mOsm/L`
                    : undefined
              }
              onChange={(val) =>
                handleSoluteChange({
                  initialOutsideSolutePct: val,
                  waterEnvironmentId: 'custom',
                })
              }
            />
          </div>

          {/* 3. Inside Solute Concentration Slider */}
          <div className="pt-4 border-t border-[#E6EBF2]">
            <SimulationSliderControl
              id="cell-inside-solute"
              label={
                activeTier === 'explorer'
                  ? 'Set Inside Crowding'
                  : 'Set Inside Solute Concentration (C_in)'
              }
              value={params.initialInsideSolutePct}
              min={MIN_SOLUTE_PCT}
              max={MAX_SOLUTE_PCT}
              step={0.5}
              unit="%"
              displayValue={params.initialInsideSolutePct.toFixed(1)}
              minLabel="0.0% (Empty)"
              maxLabel="10.0% (Very Crowded)"
              helperText={
                simState.elapsedSec > 0.05 &&
                Math.abs(snapshot.insideSolutePct - params.initialInsideSolutePct) > 0.15
                  ? activeTier === 'innovator'
                    ? `Live: ${snapshot.insideSolutePct.toFixed(1)}% (${snapshot.insideOsmolarityMOsm.toFixed(0)} mOsm/L)`
                    : `Live now: ${snapshot.insideSolutePct.toFixed(1)}%`
                  : activeTier === 'innovator'
                    ? `${(params.initialInsideSolutePct * MOSM_PER_PCT).toFixed(0)} mOsm/L`
                    : undefined
              }
              onChange={(val) =>
                handleSoluteChange({initialInsideSolutePct: val})
              }
            />
          </div>

          {/* 4. Selective Membrane Permeability Controls */}
          <div className="pt-4 border-t border-[#E6EBF2] space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs sm:text-sm font-semibold text-[#17243B]">
                {activeTier === 'explorer'
                  ? 'Cell Membrane Gates (What Can Cross?)'
                  : 'Membrane Selective Permeability'}
              </span>
              {activeTier === 'innovator' && (
                <span className="text-xs font-mono tabular-nums text-[#475569]">
                  P_w={params.waterPermeability.toFixed(2)} · P_s=
                  {params.largeSolutePermeability.toFixed(2)}
                </span>
              )}
            </div>

            <div
              role="group"
              aria-label="Choose cell membrane permeability mode"
              className="space-y-2"
            >
              {permeabilityPresets.map((preset) => {
                const isSelected = params.permeabilityId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handlePermeabilityPresetSelect(preset.id)}
                    className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                      isSelected
                        ? 'bg-[#EEF3FF] border-[#315BE8] text-[#17243B]'
                        : 'bg-white border-[#E6EBF2] text-[#17243B] hover:border-[#315BE8]/50'
                    }`}
                  >
                    <span className="block text-xs font-bold leading-snug">
                      {activeTier === 'explorer'
                        ? preset.explorerLabel
                        : preset.label}
                    </span>
                    <span className="block text-[11px] text-[#475569] mt-0.5 leading-snug">
                      {preset.description}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Innovator Direct Permeability Sliders */}
            {activeTier === 'innovator' && (
              <div className="pt-2 space-y-3">
                <SimulationSliderControl
                  id="cell-water-permeability"
                  label="Water Permeability — Aquaporins (P_w)"
                  value={params.waterPermeability}
                  min={0.1}
                  max={1.0}
                  step={0.05}
                  unit=""
                  displayValue={params.waterPermeability.toFixed(2)}
                  minLabel="0.10 (Tight)"
                  maxLabel="1.00 (High)"
                  onChange={(waterPermeability) =>
                    handleCustomPermeabilityChange({waterPermeability})
                  }
                />

                <SimulationSliderControl
                  id="cell-solute-permeability"
                  label="Large-Solute Permeability (P_s)"
                  value={params.largeSolutePermeability}
                  min={0.0}
                  max={1.0}
                  step={0.05}
                  unit=""
                  displayValue={params.largeSolutePermeability.toFixed(2)}
                  minLabel="0.00 (Impermeable)"
                  maxLabel="1.00 (Freely Porous)"
                  helperText={`σ = ${(1 - params.largeSolutePermeability).toFixed(2)}`}
                  onChange={(largeSolutePermeability) =>
                    handleCustomPermeabilityChange({largeSolutePermeability})
                  }
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* =====================================================================
          STEP 3: GUIDED INVESTIGATION CHALLENGE
         ===================================================================== */}
      <div
        className={`rounded-xl border p-5 sm:p-6 space-y-3 transition-colors ${
          challengeStatus.completed
            ? 'bg-[#EAF8F7] border-[#0F766E]'
            : 'bg-white border-[#E6EBF2]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase text-[#17243B]">
            <Target
              className={`w-4 h-4 ${
                challengeStatus.completed ? 'text-[#0F766E]' : 'text-[#315BE8]'
              }`}
              aria-hidden="true"
            />
            <span>{tierGuide.challenge.title}</span>
          </div>

          <button
            type="button"
            aria-expanded={showChallengeHint}
            aria-controls="cell-membrane-hint-panel"
            onClick={() => setShowChallengeHint((prev) => !prev)}
            className="min-h-[40px] px-2.5 py-1 rounded-md text-xs font-semibold text-[#315BE8] hover:text-[#2548C9] hover:bg-[#EEF3FF] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8]"
          >
            {showChallengeHint ? 'Hide Hint' : 'Need a Hint?'}
          </button>
        </div>

        <p className="text-sm text-[#17243B] leading-relaxed">
          {tierGuide.challenge.goal}
        </p>

        {showChallengeHint && (
          <p
            id="cell-membrane-hint-panel"
            className="text-xs text-[#475569] bg-[#F6F9FF] border border-[#E6EBF2] rounded-lg p-3"
          >
            <strong className="text-[#17243B]">Hint: </strong>
            {tierGuide.challenge.hint}
          </p>
        )}

        <div
          aria-live="polite"
          className="pt-2 border-t border-[#E6EBF2] flex items-start gap-2 text-xs sm:text-sm font-medium text-[#17243B]"
        >
          {challengeStatus.completed ? (
            <CheckCircle2
              className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5"
              aria-hidden="true"
            />
          ) : (
            <Compass
              className="w-4 h-4 text-[#315BE8] shrink-0 mt-0.5"
              aria-hidden="true"
            />
          )}
          <span>{challengeStatus.progressMessage}</span>
        </div>
      </div>

      {/* =====================================================================
          STEP 4: UNSCORED KNOWLEDGE CHECKS (TEMPORARY BROWSER STATE ONLY)
         ===================================================================== */}
      <div className="space-y-4">
        <div className="space-y-1">
          <div className="text-xs font-mono font-bold text-[#0F766E] uppercase">
            Check Your Understanding · {tierMeta.label} ({tierMeta.ageRange})
          </div>
          <p className="text-sm text-[#475569]">
            Test what you observed in the cell chamber. Answers stay only in
            this session—no grades or tracking.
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

      {/* =====================================================================
          BIOLOGICAL MODEL ASSUMPTIONS & LIMITATIONS (SCIENTIFIC TRANSPARENCY)
         ===================================================================== */}
      <div className="rounded-xl bg-[#F6F9FF] border border-[#E6EBF2] overflow-hidden">
        <button
          type="button"
          aria-expanded={showAssumptions}
          aria-controls="cell-membrane-assumptions-panel"
          onClick={() => setShowAssumptions((prev) => !prev)}
          className="w-full min-h-[48px] px-5 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[#EEF3FF]/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#315BE8]"
        >
          <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#17243B]">
            <Info className="w-4 h-4 text-[#0F766E] shrink-0" aria-hidden="true" />
            <span>Simplified Biological Model Assumptions &amp; Limitations</span>
          </span>
          {showAssumptions ? (
            <ChevronUp className="w-4 h-4 text-[#475569]" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#475569]" aria-hidden="true" />
          )}
        </button>

        {showAssumptions && (
          <div
            id="cell-membrane-assumptions-panel"
            className="px-5 pb-5 pt-2 border-t border-[#E6EBF2] grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            {BIOLOGY_MODEL_ASSUMPTIONS.map((item) => (
              <div
                key={item.title}
                className="p-3.5 rounded-lg bg-white border border-[#E6EBF2] space-y-1"
              >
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
    </div>
  );
}
