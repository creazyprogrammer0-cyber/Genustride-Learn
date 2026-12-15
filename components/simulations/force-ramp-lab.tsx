'use client';

/**
 * Genustride Learn — Interactive Force & Ramp Friction Laboratory
 *
 * First complete interactive STEM simulation integrated with the standardized
 * `InteractiveActivitySlot` (`slot-physics-inclined-plane`) on `/learn/physics`.
 *
 * Supports three calibrated learning experiences:
 * - Explorer (8–10): visual pushes/pulls, gravity vs. friction, smooth vs. rough surfaces
 * - Discoverer (11–13): balanced vs. unbalanced forces, net force, fair-test investigations
 * - Innovator (14–16): vector decomposition (mg sin θ, mg cos θ), μ_s vs. μ_k, Newton's 2nd Law, planetary gravity
 */

import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  FlaskConical,
  Info,
  Target,
} from 'lucide-react';
import {
  LAUNCH_AGE_GROUPS,
  type AgeGroupId,
} from '@/lib/learning-taxonomy';
import {useMotionSystem} from '@/components/motion/motion-provider';
import {
  GRAVITY_PRESETS,
  MAX_ANGLE_DEG,
  MAX_GRAVITY_MS2,
  MAX_INITIAL_POSITION_M,
  MAX_MASS_KG,
  MIN_ANGLE_DEG,
  MIN_GRAVITY_MS2,
  MIN_INITIAL_POSITION_M,
  MIN_MASS_KG,
  PHYSICS_MODEL_ASSUMPTIONS,
  RAMP_LENGTH_M,
  SURFACE_MATERIAL_PRESETS,
  computeForceRampSnapshot,
  createInitialMotionState,
  getSurfacePreset,
  sanitizeForceRampParams,
  stepForceRampMotion,
  type ForceRampMotionState,
  type ForceRampParams,
  type SurfaceMaterialId,
} from '@/lib/simulations/force-ramp-physics';
import {
  FORCE_RAMP_TIER_GUIDES,
  generateDynamicExplanation,
} from '@/lib/simulations/force-ramp-content';
import {
  SimulationKnowledgeCheckList,
  SimulationLevelTabs,
  SimulationPlaybackBar,
  SimulationPredictionCard,
  SimulationSliderControl,
} from './simulation-primitives';
import {ForceRampStage} from './force-ramp-stage';

export interface ForceRampLabProps {
  initialTier?: AgeGroupId;
}

export function ForceRampLab({initialTier = 'explorer'}: ForceRampLabProps) {
  const {reduceMotion} = useMotionSystem();

  const [activeTier, setActiveTier] = useState<AgeGroupId>(initialTier);
  const [params, setParams] = useState<ForceRampParams>(
    FORCE_RAMP_TIER_GUIDES[initialTier].defaultParams
  );
  const [motion, setMotion] = useState<ForceRampMotionState>(() =>
    createInitialMotionState(
      FORCE_RAMP_TIER_GUIDES[initialTier].defaultParams.initialPositionM
    )
  );
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [showForceVectors, setShowForceVectors] = useState<boolean>(true);
  const [showComponents, setShowComponents] = useState<boolean>(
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
  const tierGuide = FORCE_RAMP_TIER_GUIDES[activeTier];
  const tierMeta =
    LAUNCH_AGE_GROUPS.find((g) => g.id === activeTier) || LAUNCH_AGE_GROUPS[0];

  // Keep latest params and motion accessible inside async rAF/interval callbacks
  const paramsRef = useRef<ForceRampParams>(params);
  const motionRef = useRef<ForceRampMotionState>(motion);
  useEffect(() => {
    paramsRef.current = params;
  }, [params]);
  useEffect(() => {
    motionRef.current = motion;
  }, [motion]);

  // Sync lab tier when parent subject-page tier selector changes after mount
  const lastInitialTierRef = useRef<AgeGroupId>(initialTier);
  useEffect(() => {
    if (lastInitialTierRef.current !== initialTier) {
      lastInitialTierRef.current = initialTier;
      const nextDefaults = FORCE_RAMP_TIER_GUIDES[initialTier].defaultParams;
      const nextMotion = createInitialMotionState(nextDefaults.initialPositionM);
      paramsRef.current = nextDefaults;
      motionRef.current = nextMotion;
      setActiveTier(initialTier);
      setIsPlaying(false);
      setParams(nextDefaults);
      setMotion(nextMotion);
      setShowComponents(initialTier === 'innovator');
      setShowChallengeHint(false);
    }
  }, [initialTier]);

  const snapshot = useMemo(
    () => computeForceRampSnapshot(params, motion),
    [params, motion]
  );

  const dynamicExplanation = useMemo(
    () => generateDynamicExplanation(activeTier, params, snapshot, motion),
    [activeTier, params, snapshot, motion]
  );

  const challengeStatus = useMemo(
    () => tierGuide.challenge.checkCompleted(params, snapshot, motion),
    [tierGuide, params, snapshot, motion]
  );

  // Switch learning level and apply that tier's calibrated initial experiment setup
  const handleTierChange = useCallback((nextTier: AgeGroupId) => {
    const nextDefaults = FORCE_RAMP_TIER_GUIDES[nextTier].defaultParams;
    const nextMotion = createInitialMotionState(nextDefaults.initialPositionM);
    paramsRef.current = nextDefaults;
    motionRef.current = nextMotion;
    setActiveTier(nextTier);
    setIsPlaying(false);
    setParams(nextDefaults);
    setMotion(nextMotion);
    setShowComponents(nextTier === 'innovator');
    setShowChallengeHint(false);
  }, []);

  const handleParamUpdate = useCallback(
    (patch: Partial<ForceRampParams>, resetToStart = false) => {
      const next = sanitizeForceRampParams({...paramsRef.current, ...patch});
      paramsRef.current = next;
      setParams(next);
      if (resetToStart) {
        const nextMotion = createInitialMotionState(next.initialPositionM);
        motionRef.current = nextMotion;
        setIsPlaying(false);
        setMotion(nextMotion);
      }
    },
    []
  );

  const handleSurfaceSelect = useCallback((surfaceId: SurfaceMaterialId) => {
    const preset = getSurfacePreset(surfaceId);
    const prev = paramsRef.current;
    const next = sanitizeForceRampParams({
      ...prev,
      surfaceId,
      muStatic: surfaceId === 'custom' ? prev.muStatic : preset.muStatic,
      muKinetic: surfaceId === 'custom' ? prev.muKinetic : preset.muKinetic,
    });
    paramsRef.current = next;
    setParams(next);
  }, []);

  const handleReset = useCallback(() => {
    const resetMotion = createInitialMotionState(
      paramsRef.current.initialPositionM
    );
    motionRef.current = resetMotion;
    setIsPlaying(false);
    setMotion(resetMotion);
  }, []);

  const handleStepForward = useCallback(() => {
    setIsPlaying(false);
    const current = motionRef.current;
    const baseMotion = current.reachedBottom
      ? createInitialMotionState(paramsRef.current.initialPositionM)
      : current;
    const next = stepForceRampMotion(paramsRef.current, baseMotion, 0.1);
    motionRef.current = next;
    setMotion(next);
  }, []);

  const handleTogglePlay = useCallback(() => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (motionRef.current.reachedBottom) {
      const restarted = createInitialMotionState(
        paramsRef.current.initialPositionM
      );
      motionRef.current = restarted;
      setMotion(restarted);
    }
    setIsPlaying(true);
  }, [isPlaying]);

  // Main physics simulation loop (60fps rAF normally; discrete 250ms interval in simplified/reduced-motion mode)
  useEffect(() => {
    if (!isPlaying) return;

    if (effectiveSimplifiedMode) {
      const intervalId = window.setInterval(() => {
        const next = stepForceRampMotion(
          paramsRef.current,
          motionRef.current,
          0.25
        );
        motionRef.current = next;
        setMotion(next);
        if (next.reachedBottom) {
          window.clearInterval(intervalId);
          setIsPlaying(false);
        }
      }, 250);
      return () => window.clearInterval(intervalId);
    }

    let rafId = 0;
    let lastTimestamp = performance.now();

    const tick = (now: number) => {
      const dtSec = Math.min((now - lastTimestamp) / 1000, 0.05);
      lastTimestamp = now;

      const next = stepForceRampMotion(
        paramsRef.current,
        motionRef.current,
        dtSec
      );
      motionRef.current = next;
      setMotion(next);

      if (next.reachedBottom) {
        setIsPlaying(false);
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, effectiveSimplifiedMode]);

  // Explorer-friendly visual force balance percentages
  const maxExplorerForce = Math.max(
    snapshot.gravityParallelN,
    snapshot.maxStaticFrictionN,
    snapshot.activeFrictionN,
    1
  );
  const pullBarPct = Math.min(
    100,
    (snapshot.gravityParallelN / maxExplorerForce) * 100
  );
  const frictionBarPct = Math.min(
    100,
    (snapshot.activeFrictionN / maxExplorerForce) * 100
  );

  // Visible surface presets for the current tier
  const surfaceOptions =
    activeTier === 'explorer'
      ? SURFACE_MATERIAL_PRESETS.filter((s) => s.id !== 'custom')
      : SURFACE_MATERIAL_PRESETS;

  return (
    <div className="space-y-8">
      {/* =====================================================================
          HEADER: AGE-TIERED LEVEL SELECTOR + EXPERIMENT INTRO & OBJECTIVES
         ===================================================================== */}
      <div className="rounded-2xl bg-white border border-[#E6EBF2] p-5 sm:p-7 space-y-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
            <span className="font-mono font-bold text-[#315BE8] uppercase">
              Interactive Physics Laboratory · Slot: Force &amp; Ramp Friction
            </span>
            <span className="font-mono">
              {tierMeta.label} ({tierMeta.ageRange}) · No Login Required
            </span>
          </div>

          <h3 className="text-2xl sm:text-3xl font-extrabold text-[#17243B] tracking-tight">
            Force &amp; Ramp Friction Simulator
          </h3>
          <p className="text-sm sm:text-base font-semibold text-[#0F766E]">
            {tierGuide.labSubtitle}
          </p>
        </div>

        {/* 3-Tier Learning Level Switcher */}
        <SimulationLevelTabs
          activeTier={activeTier}
          onChangeTier={handleTierChange}
          ariaLabel="Select learning level for Force and Ramp Friction simulation"
          idPrefix="force-ramp"
          panelId="force-ramp-tabpanel"
        />

        {/* Introduction & Learning Objectives Split */}
        <div
          id="force-ramp-tabpanel"
          role="tabpanel"
          aria-labelledby={`force-ramp-tab-${activeTier}`}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2 border-t border-[#E6EBF2]"
        >
          <div className="lg:col-span-6 space-y-2">
            <div className="text-xs font-semibold text-[#17243B]">
              Experiment Introduction
            </div>
            <p className="text-sm text-[#64748B] leading-relaxed">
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
                  className="flex items-start gap-2 text-xs sm:text-sm text-[#64748B] leading-relaxed"
                >
                  <CheckCircle2
                    className="w-4 h-4 text-[#16A6A0] shrink-0 mt-0.5"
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
        onSelectOption={(optionId) =>
          setSelectedPredictions((prev) => ({
            ...prev,
            [activeTier]: optionId,
          }))
        }
      />

      {/* =====================================================================
          STEP 2: TWO-ZONE INTERACTIVE WORKBENCH (STAGE + CONTROLS)
         ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT / TOP ZONE (7 Cols): Large 2D Physics Stage + Playback + Readouts */}
        <div className="lg:col-span-7 space-y-4">
          <ForceRampStage
            tier={activeTier}
            params={params}
            snapshot={snapshot}
            motion={motion}
            showForceVectors={showForceVectors}
            showComponents={showComponents}
            isSimplifiedMode={effectiveSimplifiedMode}
          />

          {/* Playback & Mode Controls */}
          <div className="rounded-xl bg-white border border-[#E6EBF2] p-4 space-y-4">
            <SimulationPlaybackBar
              isPlaying={isPlaying}
              canPlay={true}
              isSimplifiedMode={effectiveSimplifiedMode}
              reducedMotionActive={reduceMotion}
              onTogglePlay={handleTogglePlay}
              onStepForward={handleStepForward}
              onReset={handleReset}
              onToggleSimplifiedMode={() =>
                setSimplifiedModeOverride((prev) => !(prev ?? reduceMotion))
              }
            />

            {/* Vector Display Toggles */}
            <div className="pt-3 border-t border-[#E6EBF2] flex flex-wrap items-center gap-4 text-xs">
              <label className="min-h-[36px] inline-flex items-center gap-2 font-semibold text-[#17243B] cursor-pointer">
                <input
                  type="checkbox"
                  checked={showForceVectors}
                  onChange={(e) => setShowForceVectors(e.target.checked)}
                  className="w-4 h-4 accent-[#315BE8] rounded cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] focus-visible:ring-offset-2"
                />
                <span>Show Force Arrows</span>
              </label>

              {activeTier !== 'explorer' && (
                <label className="min-h-[36px] inline-flex items-center gap-2 font-semibold text-[#17243B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showComponents}
                    onChange={(e) => setShowComponents(e.target.checked)}
                    className="w-4 h-4 accent-[#315BE8] rounded cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] focus-visible:ring-offset-2"
                  />
                  <span>Show Gravity Components (F∥ &amp; F⊥)</span>
                </label>
              )}
            </div>
          </div>

          {/* Live Dynamic Explanation ("What Happened & Why") */}
          <div className="rounded-xl bg-white border border-[#E6EBF2] p-5 space-y-2">
            <div className="text-xs font-mono font-semibold text-[#0F766E] uppercase">
              Live Observation · What Is Happening Right Now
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

          {/* Age-Calibrated Results & Quantitative Analysis Panel */}
          {activeTier === 'explorer' ? (
            <div className="rounded-xl bg-[#F6F9FF] border border-[#E6EBF2] p-5 space-y-4">
              <div className="text-xs font-semibold text-[#17243B]">
                Tug-of-War Along the Ramp (Visual Force Comparison)
              </div>

              <div className="space-y-3">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-[#991B1B]">
                      Gravity Pulling Down the Ramp
                    </span>
                    <span className="font-mono tabular-nums text-[#64748B]">
                      {params.angleDeg === 0
                        ? 'None (flat)'
                        : snapshot.gravityParallelN >
                            snapshot.maxStaticFrictionN
                          ? 'Stronger!'
                          : 'Held back'}
                    </span>
                  </div>
                  <div className="h-3 rounded-full bg-white border border-[#E6EBF2] overflow-hidden">
                    <div
                      style={{width: `${pullBarPct.toFixed(1)}%`}}
                      className="h-full bg-[#DC2626] rounded-full transition-[width] duration-150"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-[#B45309]">
                      Surface Friction Pulling Back
                    </span>
                    <span className="font-mono tabular-nums text-[#64748B]">
                      {getSurfacePreset(params.surfaceId).explorerLabel}
                    </span>
                  </div>
                  <div className="h-3 rounded-full bg-white border border-[#E6EBF2] overflow-hidden">
                    <div
                      style={{width: `${frictionBarPct.toFixed(1)}%`}}
                      className="h-full bg-[#D97706] rounded-full transition-[width] duration-150"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-[#E6EBF2] grid grid-cols-2 gap-3 text-xs">
                <div>
                  <div className="text-[#64748B]">Distance Traveled</div>
                  <div className="text-base font-mono font-bold tabular-nums text-[#17243B]">
                    {Math.max(0, motion.positionM - params.initialPositionM).toFixed(1)} m
                  </div>
                </div>
                <div>
                  <div className="text-[#475569]">
                    {motion.reachedBottom ? 'Arrival Speed (at 10 m)' : 'Current Speed'}
                  </div>
                  <div className="text-base font-mono font-bold tabular-nums text-[#315BE8]">
                    {motion.velocityMs.toFixed(1)} m/s
                  </div>
                </div>
              </div>
            </div>
          ) : activeTier === 'discoverer' ? (
            <div className="rounded-xl bg-[#F6F9FF] border border-[#E6EBF2] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[#17243B]">
                  Live Force &amp; Motion Measurements
                </div>
                <div className="text-xs font-mono text-[#315BE8] font-semibold">
                  a = F_net / m
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="p-3 rounded-lg bg-white border border-[#E6EBF2]">
                  <div className="text-[11px] text-[#64748B]">Downhill Pull</div>
                  <div className="text-base font-mono font-bold tabular-nums text-[#991B1B]">
                    {snapshot.gravityParallelN.toFixed(1)} N
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-white border border-[#E6EBF2]">
                  <div className="text-[11px] text-[#64748B]">Active Friction</div>
                  <div className="text-base font-mono font-bold tabular-nums text-[#B45309]">
                    {snapshot.activeFrictionN.toFixed(1)} N
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-white border border-[#E6EBF2]">
                  <div className="text-[11px] text-[#64748B]">Net Force (F_net)</div>
                  <div className="text-base font-mono font-bold tabular-nums text-[#315BE8]">
                    {snapshot.netForceN.toFixed(1)} N
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-white border border-[#E6EBF2]">
                  <div className="text-[11px] text-[#64748B]">Normal Force (N)</div>
                  <div className="text-base font-mono font-bold tabular-nums text-[#0F766E]">
                    {snapshot.normalForceN.toFixed(1)} N
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-white border border-[#E6EBF2]">
                  <div className="text-[11px] text-[#64748B]">Acceleration (a)</div>
                  <div className="text-base font-mono font-bold tabular-nums text-[#17243B]">
                    {snapshot.accelerationMs2.toFixed(2)} m/s²
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-white border border-[#E6EBF2]">
                  <div className="text-[11px] text-[#475569]">
                    {motion.reachedBottom ? 'Arrival Speed (at 10 m)' : 'Velocity (v)'}
                  </div>
                  <div className="text-base font-mono font-bold tabular-nums text-[#17243B]">
                    {motion.velocityMs.toFixed(2)} m/s
                  </div>
                </div>
              </div>

              <div className="text-xs font-mono text-[#64748B] pt-1 border-t border-[#E6EBF2]">
                Calculation: a = {snapshot.netForceN.toFixed(1)} N ÷{' '}
                {params.massKg.toFixed(1)} kg ={' '}
                <strong className="text-[#17243B]">
                  {snapshot.accelerationMs2.toFixed(2)} m/s²
                </strong>
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-[#F6F9FF] border border-[#E6EBF2] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[#17243B]">
                  Quantitative Mechanics &amp; Equation Verification
                </div>
                <div className="text-xs font-mono text-[#315BE8] font-semibold">
                  ΣF∥ = mg·sin θ − f = m·a
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3 rounded-lg bg-white border border-[#E6EBF2]">
                  <div className="text-[11px] font-mono text-[#64748B]">
                    F_g = m·g
                  </div>
                  <div className="text-sm font-mono font-bold tabular-nums text-[#DC2626]">
                    {snapshot.weightN.toFixed(2)} N
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-white border border-[#E6EBF2]">
                  <div className="text-[11px] font-mono text-[#64748B]">
                    F∥ = mg·sin θ
                  </div>
                  <div className="text-sm font-mono font-bold tabular-nums text-[#991B1B]">
                    {snapshot.gravityParallelN.toFixed(2)} N
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-white border border-[#E6EBF2]">
                  <div className="text-[11px] font-mono text-[#64748B]">
                    N = mg·cos θ
                  </div>
                  <div className="text-sm font-mono font-bold tabular-nums text-[#0F766E]">
                    {snapshot.normalForceN.toFixed(2)} N
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-white border border-[#E6EBF2]">
                  <div className="text-[11px] font-mono text-[#64748B]">
                    f_s,max = μ_s·N
                  </div>
                  <div className="text-sm font-mono font-bold tabular-nums text-[#B45309]">
                    {snapshot.maxStaticFrictionN.toFixed(2)} N
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-white border border-[#E6EBF2]">
                  <div className="text-[11px] font-mono text-[#475569]">
                    f_k = μ_k·N
                  </div>
                  <div className="text-sm font-mono font-bold tabular-nums text-[#B45309]">
                    {snapshot.kineticFrictionN.toFixed(2)} N
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-white border border-[#E6EBF2]">
                  <div className="text-[11px] font-mono text-[#64748B]">
                    F_net
                  </div>
                  <div className="text-sm font-mono font-bold tabular-nums text-[#315BE8]">
                    {snapshot.netForceN.toFixed(2)} N
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-white border border-[#E6EBF2]">
                  <div className="text-[11px] font-mono text-[#64748B]">
                    a = F_net / m
                  </div>
                  <div className="text-sm font-mono font-bold tabular-nums text-[#17243B]">
                    {snapshot.accelerationMs2.toFixed(2)} m/s²
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-white border border-[#E6EBF2]">
                  <div className="text-[11px] font-mono text-[#64748B]">
                    θ_c = arctan(μ_s)
                  </div>
                  <div className="text-sm font-mono font-bold tabular-nums text-[#17243B]">
                    {snapshot.criticalSlipAngleDeg.toFixed(1)}°
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-white border border-[#E6EBF2] space-y-1.5 text-xs font-mono text-[#17243B]">
                <div>
                  <span className="text-[#64748B]">Slip threshold: </span>
                  tan(θ_c) = μ_s = {params.muStatic.toFixed(2)} → θ_c ={' '}
                  {snapshot.criticalSlipAngleDeg.toFixed(1)}°
                </div>
                <div>
                  <span className="text-[#64748B]">Newton’s 2nd Law: </span>
                  a = g(sin θ − μ_k cos θ) = {params.gravityMs2.toFixed(2)} × (
                  {Math.sin(snapshot.angleRad).toFixed(3)} −{' '}
                  {params.muKinetic.toFixed(2)} ×{' '}
                  {Math.cos(snapshot.angleRad).toFixed(3)}) ={' '}
                  <strong>
                    {(
                      params.gravityMs2 *
                      (Math.sin(snapshot.angleRad) -
                        params.muKinetic * Math.cos(snapshot.angleRad))
                    ).toFixed(2)}{' '}
                    m/s²
                  </strong>{' '}
                  <span className="text-[#64748B]">
                    (active a = {snapshot.accelerationMs2.toFixed(2)} m/s²)
                  </span>
                </div>
                {snapshot.theoreticalTimeToBottomSec !== null && (
                  <div>
                    <span className="text-[#64748B]">
                      Predicted slide time (Δs ={' '}
                      {(RAMP_LENGTH_M - params.initialPositionM).toFixed(1)} m):{' '}
                    </span>
                    t = √(2·Δs / a) ={' '}
                    <strong>
                      {snapshot.theoreticalTimeToBottomSec.toFixed(2)} s
                    </strong>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT / BOTTOM ZONE (5 Cols): Parameter Control Deck */}
        <div className="lg:col-span-5 rounded-2xl bg-white border border-[#E6EBF2] p-5 sm:p-6 space-y-6">
          <div className="space-y-1 border-b border-[#E6EBF2] pb-4">
            <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#315BE8] uppercase">
              <FlaskConical className="w-4 h-4" aria-hidden="true" />
              <span>Experiment Controls</span>
            </div>
            <p className="text-xs text-[#64748B]">
              Adjust any variable below to observe immediate changes in forces
              and sliding motion.
            </p>
          </div>

          {/* 1. Ramp Angle */}
          <SimulationSliderControl
            id="force-ramp-angle"
            label={activeTier === 'explorer' ? 'Ramp Tilt (Angle)' : 'Ramp Angle (θ)'}
            value={params.angleDeg}
            min={MIN_ANGLE_DEG}
            max={MAX_ANGLE_DEG}
            step={1}
            unit="°"
            minLabel="0° (Flat)"
            maxLabel="60° (Steep)"
            helperText={
              activeTier === 'innovator'
                ? `Critical θ_c = ${snapshot.criticalSlipAngleDeg.toFixed(1)}°`
                : undefined
            }
            onChange={(angleDeg) => handleParamUpdate({angleDeg})}
          />

          {/* 2. Surface Material Selector */}
          <div className="space-y-2.5 pt-4 border-t border-[#E6EBF2]">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs sm:text-sm font-semibold text-[#17243B]">
                {activeTier === 'explorer'
                  ? 'Ramp Surface (Smooth vs. Rough)'
                  : 'Surface Material & Friction'}
              </span>
              {activeTier !== 'explorer' && (
                <span className="text-xs font-mono tabular-nums text-[#64748B]">
                  μ_s={params.muStatic.toFixed(2)} · μ_k={params.muKinetic.toFixed(2)}
                </span>
              )}
            </div>

            <div
              role="group"
              aria-label="Choose ramp surface material"
              className="grid grid-cols-1 sm:grid-cols-2 gap-2"
            >
              {surfaceOptions.map((surface) => {
                const isSelected = params.surfaceId === surface.id;
                return (
                  <button
                    key={surface.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleSurfaceSelect(surface.id)}
                    className={`min-h-[44px] px-3 py-2 rounded-lg border text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                      isSelected
                        ? 'bg-[#EEF3FF] border-[#315BE8] text-[#17243B]'
                        : 'bg-white border-[#E6EBF2] text-[#17243B] hover:border-[#315BE8]/50'
                    }`}
                  >
                    <span className="block text-xs font-bold leading-snug">
                      {activeTier === 'explorer'
                        ? surface.explorerLabel
                        : surface.label}
                    </span>
                    <span className="block text-[11px] font-mono text-[#64748B] mt-0.5">
                      {activeTier === 'explorer'
                        ? surface.roughnessLevel === 'very-smooth'
                          ? 'Very low friction'
                          : surface.roughnessLevel === 'smooth'
                            ? 'Low friction'
                            : surface.roughnessLevel === 'medium'
                              ? 'Medium friction'
                              : 'High grip friction'
                        : surface.id === 'custom'
                          ? 'Manual sliders'
                          : `μ_s ${surface.muStatic.toFixed(2)} / μ_k ${surface.muKinetic.toFixed(2)}`}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Direct Friction Coefficient Sliders (Discoverer Custom or Innovator) */}
            {(activeTier === 'innovator' || params.surfaceId === 'custom') && (
              <div className="pt-2 space-y-3">
                <SimulationSliderControl
                  id="force-ramp-mu-static"
                  label="Static Friction Coefficient (μ_s)"
                  value={params.muStatic}
                  min={0}
                  max={1}
                  step={0.01}
                  unit=""
                  displayValue={params.muStatic.toFixed(2)}
                  minLabel="0.00 (Frictionless)"
                  maxLabel="1.00 (Very High)"
                  onChange={(nextMuS) =>
                    handleParamUpdate({
                      surfaceId: 'custom',
                      muStatic: nextMuS,
                      muKinetic: Math.min(params.muKinetic, nextMuS),
                    })
                  }
                />

                {activeTier === 'innovator' && (
                  <SimulationSliderControl
                    id="force-ramp-mu-kinetic"
                    label="Kinetic Friction Coefficient (μ_k ≤ μ_s)"
                    value={params.muKinetic}
                    min={0}
                    max={Math.max(0.01, params.muStatic)}
                    step={0.01}
                    unit=""
                    displayValue={params.muKinetic.toFixed(2)}
                    minLabel="0.00"
                    maxLabel={`Max ${params.muStatic.toFixed(2)}`}
                    onChange={(nextMuK) =>
                      handleParamUpdate({
                        surfaceId: 'custom',
                        muKinetic: Math.min(nextMuK, params.muStatic),
                      })
                    }
                  />
                )}
              </div>
            )}
          </div>

          {/* 3. Object Mass */}
          <div className="pt-4 border-t border-[#E6EBF2]">
            <SimulationSliderControl
              id="force-ramp-mass"
              label={
                activeTier === 'explorer'
                  ? 'Block Weight / Mass'
                  : 'Object Mass (m)'
              }
              value={params.massKg}
              min={MIN_MASS_KG}
              max={MAX_MASS_KG}
              step={0.5}
              unit="kg"
              displayValue={params.massKg.toFixed(1)}
              minLabel="0.5 kg (Light)"
              maxLabel="20.0 kg (Heavy)"
              onChange={(massKg) => handleParamUpdate({massKg})}
            />
          </div>

          {/* 4. Initial Starting Position along the Ramp */}
          <div className="pt-4 border-t border-[#E6EBF2]">
            <SimulationSliderControl
              id="force-ramp-initial-pos"
              label={
                activeTier === 'explorer'
                  ? 'Starting Spot on Ramp'
                  : 'Initial Position from Top (s₀)'
              }
              value={params.initialPositionM}
              min={MIN_INITIAL_POSITION_M}
              max={MAX_INITIAL_POSITION_M}
              step={0.5}
              unit="m"
              displayValue={params.initialPositionM.toFixed(1)}
              minLabel="0.0 m (Top)"
              maxLabel="7.0 m (Lower)"
              onChange={(initialPositionM) =>
                handleParamUpdate({initialPositionM}, true)
              }
            />
          </div>

          {/* 5. Gravity Environment Control (Innovator Mode) */}
          {activeTier === 'innovator' && (
            <div className="pt-4 border-t border-[#E6EBF2] space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs sm:text-sm font-semibold text-[#17243B]">
                  Gravitational Field (g)
                </span>
                <span className="text-xs font-mono font-bold tabular-nums text-[#315BE8]">
                  {params.gravityMs2.toFixed(2)} m/s²
                </span>
              </div>

              <div
                role="group"
                aria-label="Select planetary gravity preset"
                className="grid grid-cols-2 sm:grid-cols-4 gap-1.5"
              >
                {GRAVITY_PRESETS.map((preset) => {
                  const isActive =
                    Math.abs(params.gravityMs2 - preset.gravityMs2) < 0.05;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() =>
                        handleParamUpdate({gravityMs2: preset.gravityMs2})
                      }
                      className={`min-h-[40px] px-2.5 py-1.5 rounded-lg border text-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                        isActive
                          ? 'bg-[#315BE8] text-white border-[#315BE8]'
                          : 'bg-[#F6F9FF] text-[#17243B] border-[#E6EBF2] hover:border-[#315BE8]/50'
                      }`}
                    >
                      <span className="block text-xs font-bold">{preset.label}</span>
                      <span
                        className={`block text-[10px] font-mono tabular-nums ${
                          isActive ? 'text-white/85' : 'text-[#64748B]'
                        }`}
                      >
                        {preset.gravityMs2}
                      </span>
                    </button>
                  );
                })}
              </div>

              <SimulationSliderControl
                id="force-ramp-gravity"
                label="Fine-Tune Gravity (g)"
                value={params.gravityMs2}
                min={MIN_GRAVITY_MS2}
                max={MAX_GRAVITY_MS2}
                step={0.05}
                unit="m/s²"
                displayValue={params.gravityMs2.toFixed(2)}
                minLabel="1.6 m/s² (Moon)"
                maxLabel="25.0 m/s² (Jupiter)"
                onChange={(gravityMs2) => handleParamUpdate({gravityMs2})}
              />
            </div>
          )}
        </div>
      </div>

      {/* =====================================================================
          STEP 3: GUIDED MINI-CHALLENGE / INVESTIGATION
         ===================================================================== */}
      <div
        className={`rounded-xl border p-5 sm:p-6 space-y-3 transition-colors ${
          challengeStatus.completed
            ? 'bg-[#EAF8F7] border-[#16A6A0]'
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
            onClick={() => setShowChallengeHint((prev) => !prev)}
            className="min-h-[36px] px-2.5 py-1 rounded-md text-xs font-semibold text-[#315BE8] hover:text-[#2548C9] hover:bg-[#EEF3FF] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8]"
          >
            {showChallengeHint ? 'Hide Hint' : 'Need a Hint?'}
          </button>
        </div>

        <p className="text-sm text-[#17243B] leading-relaxed">
          {tierGuide.challenge.goal}
        </p>

        {showChallengeHint && (
          <p className="text-xs text-[#475569] bg-[#F6F9FF] border border-[#E6EBF2] rounded-lg p-3">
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
          STEP 4: KNOWLEDGE CHECKS (NON-GRADED, TEMPORARY STATE)
         ===================================================================== */}
      <div className="space-y-4">
        <div className="space-y-1">
          <div className="text-xs font-mono font-bold text-[#315BE8] uppercase">
            Check Your Understanding · {tierMeta.label} ({tierMeta.ageRange})
          </div>
          <p className="text-sm text-[#64748B]">
            Test what you observed in the simulation. Answers stay only in this
            session—no grades or tracking.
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
          PHYSICS MODEL ASSUMPTIONS & LIMITATIONS (SCIENTIFIC TRANSPARENCY)
         ===================================================================== */}
      <div className="rounded-xl bg-[#F6F9FF] border border-[#E6EBF2] overflow-hidden">
        <button
          type="button"
          aria-expanded={showAssumptions}
          onClick={() => setShowAssumptions((prev) => !prev)}
          className="w-full min-h-[48px] px-5 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[#EEF3FF]/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#315BE8]"
        >
          <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#17243B]">
            <Info className="w-4 h-4 text-[#315BE8] shrink-0" aria-hidden="true" />
            <span>Physics Model Assumptions &amp; Scope</span>
          </span>
          {showAssumptions ? (
            <ChevronUp className="w-4 h-4 text-[#64748B]" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#64748B]" aria-hidden="true" />
          )}
        </button>

        {showAssumptions && (
          <div className="px-5 pb-5 pt-2 border-t border-[#E6EBF2] grid grid-cols-1 md:grid-cols-2 gap-4">
            {PHYSICS_MODEL_ASSUMPTIONS.map((item) => (
              <div
                key={item.title}
                className="p-3.5 rounded-lg bg-white border border-[#E6EBF2] space-y-1"
              >
                <div className="text-xs font-bold text-[#17243B]">
                  {item.title}
                </div>
                <p className="text-xs text-[#64748B] leading-relaxed">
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
