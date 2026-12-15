'use client';

/**
 * Genustride Learn — Bridge & Truss Design Explorer Interactive Workbench
 *
 * Flagship Engineering & Innovation simulation teaching how engineers design
 * structures that safely carry loads while balancing strength, stability,
 * material usage, and cost across Explorer (8–10), Discoverer (11–13), and
 * Innovator (14–16).
 *
 * Strictly client-side deterministic calculation engine (zero auth, zero DB,
 * zero inline styles, synced with MotionProvider reduced-motion preferences).
 */

import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  HelpCircle,
  Info,
  Layers,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Target,
} from 'lucide-react';
import type {AgeGroupId} from '@/lib/learning-taxonomy';
import {useMotionSystem} from '@/components/motion/motion-provider';
import {
  SimulationKnowledgeCheckList,
  SimulationLevelTabs,
  SimulationPredictionCard,
  SimulationSliderControl,
} from '@/components/simulations/simulation-primitives';
import {BridgeTrussStage} from '@/components/simulations/bridge-truss-stage';
import {BridgeTrussBucklingPanel} from '@/components/simulations/bridge-truss-buckling-panel';
import {
  BRIDGE_MODEL_ASSUMPTIONS,
  STRUCTURAL_MATERIAL_LIST,
  TARGET_SAFETY_FACTOR,
  analyzePresetTruss,
  compareDeterminatePresets,
  getTrussPresetById,
  getTrussPresetsForTier,
  type LoadDistributionMode,
  type StructuralMaterialId,
} from '@/lib/simulations/bridge-truss-engineering';
import {
  BRIDGE_TRUSS_TIER_DESCRIPTIONS,
  BRIDGE_TRUSS_TIER_GUIDES,
  generateBridgeLiveExplanation,
} from '@/lib/simulations/bridge-truss-content';

export interface BridgeTrussLabProps {
  initialTier?: AgeGroupId;
}

export function BridgeTrussLab({
  initialTier = 'explorer',
}: BridgeTrussLabProps) {
  const [activeTier, setActiveTier] = useState<AgeGroupId>(initialTier);
  const lastInitialTierRef = useRef<AgeGroupId>(initialTier);

  const startGuide = BRIDGE_TRUSS_TIER_GUIDES[initialTier];
  const startPreset = getTrussPresetById(startGuide.defaultPresetId);

  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    startGuide.defaultPresetId
  );
  const [materialId, setMaterialId] = useState<StructuralMaterialId>(
    startGuide.defaultMaterialId
  );
  const [crossSectionAreaCm2, setCrossSectionAreaCm2] = useState<number>(
    startGuide.defaultAreaCm2
  );
  const [verticalLoadDownKN, setVerticalLoadDownKN] = useState<number>(
    startGuide.defaultVerticalLoadKN
  );
  const [horizontalLoadRightKN, setHorizontalLoadRightKN] = useState<number>(
    startGuide.defaultHorizontalLoadKN
  );
  const [loadNodeId, setLoadNodeId] = useState<string>(
    startPreset.defaultLoadNodeId
  );
  const [distribution, setDistribution] = useState<LoadDistributionMode>(
    startGuide.defaultDistribution
  );
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(
    initialTier === 'innovator'
      ? (startPreset.members.find((m) => m.role === 'top-chord')?.id ??
          startPreset.members[0]?.id ??
          null)
      : (startPreset.members[0]?.id ?? null)
  );

  // Diagram overlays & accessibility preferences
  const [showForceLabels, setShowForceLabels] = useState<boolean>(true);
  const [showReactions, setShowReactions] = useState<boolean>(true);
  const [showDeflection, setShowDeflection] = useState<boolean>(true);
  const {reduceMotion} = useMotionSystem();
  const [simplifiedModeOverride, setSimplifiedModeOverride] = useState<
    boolean | null
  >(null);
  const isSimplifiedMode = simplifiedModeOverride ?? reduceMotion;

  // Guided workflow state (predictions, hints, assumptions drawer, self-checks)
  const [prePredictions, setPrePredictions] = useState<
    Partial<Record<AgeGroupId, string>>
  >({});
  const [showChallengeHint, setShowChallengeHint] = useState<boolean>(false);
  const [showAssumptions, setShowAssumptions] = useState<boolean>(false);
  const [selectedChecks, setSelectedChecks] = useState<Record<string, string>>(
    {}
  );

  const tierGuide = BRIDGE_TRUSS_TIER_GUIDES[activeTier];
  const tierPresets = useMemo(
    () => getTrussPresetsForTier(activeTier),
    [activeTier]
  );

  const switchToTier = (nextTier: AgeGroupId) => {
    const nextGuide = BRIDGE_TRUSS_TIER_GUIDES[nextTier];
    const nextPreset = getTrussPresetById(nextGuide.defaultPresetId);
    setActiveTier(nextTier);
    setSelectedPresetId(nextPreset.id);
    setMaterialId(nextGuide.defaultMaterialId);
    setCrossSectionAreaCm2(nextGuide.defaultAreaCm2);
    setVerticalLoadDownKN(nextGuide.defaultVerticalLoadKN);
    setHorizontalLoadRightKN(nextGuide.defaultHorizontalLoadKN);
    setLoadNodeId(nextPreset.defaultLoadNodeId);
    setDistribution(nextGuide.defaultDistribution);
    setSelectedMemberId(
      nextTier === 'innovator'
        ? (nextPreset.members.find((m) => m.role === 'top-chord')?.id ??
            nextPreset.members[0]?.id ??
            null)
        : (nextPreset.members[0]?.id ?? null)
    );
    setShowChallengeHint(false);
  };

  useEffect(() => {
    if (lastInitialTierRef.current !== initialTier) {
      lastInitialTierRef.current = initialTier;
      switchToTier(initialTier);
    }
  }, [initialTier]);

  const effectiveHorizontalLoadKN =
    activeTier === 'innovator' ? horizontalLoadRightKN : 0;

  const {preset, loads, result} = useMemo(
    () =>
      analyzePresetTruss({
        presetId: selectedPresetId,
        materialId,
        crossSectionAreaCm2,
        loadNodeId,
        verticalLoadDownKN,
        horizontalLoadRightKN: effectiveHorizontalLoadKN,
        distribution,
      }),
    [
      selectedPresetId,
      materialId,
      crossSectionAreaCm2,
      loadNodeId,
      verticalLoadDownKN,
      effectiveHorizontalLoadKN,
      distribution,
    ]
  );

  const comparisonRows = useMemo(
    () =>
      compareDeterminatePresets({
        tier: activeTier,
        materialId,
        crossSectionAreaCm2,
        verticalLoadDownKN,
        horizontalLoadRightKN: effectiveHorizontalLoadKN,
        distribution: 'uniform-deck',
      }),
    [
      activeTier,
      materialId,
      crossSectionAreaCm2,
      verticalLoadDownKN,
      effectiveHorizontalLoadKN,
    ]
  );

  const loadableNodes = useMemo(
    () => preset.nodes.filter((n) => n.loadable),
    [preset]
  );

  const resolvedSelectedMember = useMemo(() => {
    if (!result.valid) return null;
    return (
      result.members.find((m) => m.id === selectedMemberId) ??
      result.members.find((m) => m.id === result.metrics?.criticalMemberId) ??
      result.members[0] ??
      null
    );
  }, [result, selectedMemberId]);

  const liveExplanation = useMemo(
    () =>
      generateBridgeLiveExplanation(
        activeTier,
        preset,
        result,
        resolvedSelectedMember
      ),
    [activeTier, preset, result, resolvedSelectedMember]
  );

  const isChallengeComplete = tierGuide.challenge.checkComplete({
    preset,
    result,
    verticalLoadDownKN,
    horizontalLoadRightKN: effectiveHorizontalLoadKN,
  });

  const handleSelectPreset = (nextPresetId: string) => {
    const nextPreset = getTrussPresetById(nextPresetId);
    setSelectedPresetId(nextPreset.id);
    setLoadNodeId(nextPreset.defaultLoadNodeId);
    setSelectedMemberId(
      activeTier === 'innovator'
        ? (nextPreset.members.find((m) => m.role === 'top-chord')?.id ??
            nextPreset.members.find((m) => m.role === 'end-post')?.id ??
            nextPreset.members[0]?.id ??
            null)
        : (nextPreset.members[0]?.id ?? null)
    );
  };

  const handleReset = () => {
    switchToTier(activeTier);
  };

  const maxVerticalLoadKN =
    activeTier === 'explorer' ? 60 : activeTier === 'discoverer' ? 120 : 160;

  return (
    <div className="surface-card rounded-2xl bg-white border border-[#E6EBF2] overflow-hidden">
      {/* =====================================================================
          TOP WORKBENCH HEADER & LEARNING LEVEL TABS
         ===================================================================== */}
      <div className="px-5 sm:px-7 py-5 bg-[#F6F9FF] border-b border-[#E6EBF2] space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#B86E14]">
              <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Interactive Structural Engineering Workbench</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-extrabold text-[#17243B] tracking-tight">
              Bridge &amp; Truss Design Explorer
            </h3>
            <p className="text-xs sm:text-sm text-[#475569] max-w-2xl leading-relaxed">
              {tierGuide.introduction}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={isSimplifiedMode}
              onClick={() => setSimplifiedModeOverride(!isSimplifiedMode)}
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
              <RotateCcw className="w-3.5 h-3.5 text-[#64748B] shrink-0" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        <SimulationLevelTabs
          activeTier={activeTier}
          onChangeTier={switchToTier}
          ariaLabel="Choose Bridge & Truss learning level"
          idPrefix="bridge-truss-tier"
          panelId="bridge-truss-workbench-panel"
          tierDescriptions={BRIDGE_TRUSS_TIER_DESCRIPTIONS}
        />
      </div>

      {/* =====================================================================
          MAIN WORKBENCH BODY
         ===================================================================== */}
      <div
        id="bridge-truss-workbench-panel"
        role="tabpanel"
        aria-labelledby={`bridge-truss-tier-tab-${activeTier}`}
        className="p-5 sm:p-7 space-y-7"
      >
        {/* 1 & 2. Learning Objectives Strip */}
        <div className="rounded-xl bg-[#FAFBFD] border border-[#E6EBF2] p-4 sm:p-5 space-y-2.5">
          <div className="text-xs font-semibold text-[#17243B]">
            Learning Objectives for This Level
          </div>
          <ul className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {tierGuide.learningObjectives.map((obj, idx) => (
              <li
                key={obj}
                className="flex items-start gap-2.5 text-xs sm:text-sm text-[#475569] leading-relaxed"
              >
                <span className="font-mono tabular-nums text-xs font-bold text-[#315BE8] shrink-0 mt-0.5">
                  0{idx + 1}
                </span>
                <span>{obj}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* 3. Predict Before Testing */}
        <SimulationPredictionCard
          prompt={tierGuide.prePrediction.prompt}
          subtitle={tierGuide.prePrediction.subtitle}
          options={tierGuide.prePrediction.options}
          selectedOptionId={prePredictions[activeTier] ?? null}
          onSelectOption={(optId) =>
            setPrePredictions((prev) => ({...prev, [activeTier]: optId}))
          }
        />

        {/* ===================================================================
            4, 5, 6. TWO-ZONE STRUCTURAL STAGE & CONTROL DECK
           =================================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT / TOP ZONE: Interactive 2D Truss Stage + Live Structural Feedback */}
          <div className="lg:col-span-8 space-y-4">
            <BridgeTrussStage
              tier={activeTier}
              preset={preset}
              loads={loads}
              distribution={distribution}
              result={result}
              selectedMemberId={resolvedSelectedMember?.id ?? null}
              showForceLabels={showForceLabels}
              showReactions={showReactions}
              showExaggeratedDeflection={showDeflection}
              isSimplifiedMode={isSimplifiedMode}
              onSelectMember={(memberId) => setSelectedMemberId(memberId)}
              onSelectLoadNode={(nodeId) => setLoadNodeId(nodeId)}
            />

            {/* Stage Display Toggles */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button
                type="button"
                aria-pressed={showForceLabels}
                onClick={() => setShowForceLabels((prev) => !prev)}
                className={`min-h-[40px] px-3 py-1.5 rounded-lg border font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                  showForceLabels
                    ? 'bg-[#F6F9FF] text-[#315BE8] border-[#315BE8]'
                    : 'bg-white text-[#475569] border-[#E6EBF2]'
                }`}
              >
                {showForceLabels ? 'Force Labels: On' : 'Force Labels: Off'}
              </button>

              <button
                type="button"
                aria-pressed={showReactions}
                onClick={() => setShowReactions((prev) => !prev)}
                className={`min-h-[40px] px-3 py-1.5 rounded-lg border font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                  showReactions
                    ? 'bg-[#EAF8F7] text-[#0F766E] border-[#16A6A0]'
                    : 'bg-white text-[#475569] border-[#E6EBF2]'
                }`}
              >
                {showReactions
                  ? 'Support Reactions: On'
                  : 'Support Reactions: Off'}
              </button>

              {!isSimplifiedMode && (
                <button
                  type="button"
                  aria-pressed={showDeflection}
                  onClick={() => setShowDeflection((prev) => !prev)}
                  className={`min-h-[40px] px-3 py-1.5 rounded-lg border font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                    showDeflection
                      ? 'bg-[#F6F9FF] text-[#315BE8] border-[#315BE8]'
                      : 'bg-white text-[#475569] border-[#E6EBF2]'
                  }`}
                >
                  {showDeflection
                    ? 'Exaggerated Sag Preview: On'
                    : 'Exaggerated Sag Preview: Off'}
                </button>
              )}
            </div>

            {/* Live Structural Status & Contextual Engineering Interpretation */}
            <div
              role="status"
              aria-live="polite"
              className={`rounded-xl border p-4 sm:p-5 space-y-2 ${
                !result.valid
                  ? result.status === 'indeterminate'
                    ? 'bg-[#F6F9FF] border-[#315BE8]/40'
                    : 'bg-[#FEF2F2] border-[#DC2626]/50'
                  : result.metrics?.safetyRating === 'overstressed'
                    ? 'bg-[#FEF2F2] border-[#DC2626]/50'
                    : result.metrics?.safetyRating === 'marginal'
                      ? 'bg-[#FEF6EB] border-[#F3A644]/70'
                      : 'bg-[#EAF8F7] border-[#16A6A0]/50'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {!result.valid ||
                result.metrics?.safetyRating === 'overstressed' ? (
                  <ShieldAlert
                    className="w-5 h-5 text-[#B91C1C] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                ) : result.metrics?.safetyRating === 'marginal' ? (
                  <AlertTriangle
                    className="w-5 h-5 text-[#B86E14] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                ) : (
                  <ShieldCheck
                    className="w-5 h-5 text-[#0F766E] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                )}
                <div className="space-y-1">
                  <div className="text-sm font-bold text-[#17243B]">
                    {liveExplanation.headline}
                  </div>
                  <p className="text-xs sm:text-sm text-[#17243B]/90 leading-relaxed">
                    {liveExplanation.summary}
                  </p>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    {liveExplanation.detail}
                  </p>
                </div>
              </div>
            </div>

            {/* 7. Structural Performance Summary & Member Inspector */}
            {result.valid && result.metrics && (
              <div className="space-y-4">
                {/* 4-Metric Structural Readout Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-xl border border-[#E6EBF2] bg-white p-3.5 space-y-1">
                    <div className="text-[11px] text-[#475569]">
                      Axial Safety Factor
                    </div>
                    <div
                      className={`text-lg font-mono font-extrabold tabular-nums ${
                        result.metrics.safetyRating === 'overstressed'
                          ? 'text-[#B91C1C]'
                          : result.metrics.safetyRating === 'marginal'
                            ? 'text-[#B86E14]'
                            : 'text-[#0F766E]'
                      }`}
                    >
                      {result.metrics.minSafetyFactor !== null
                        ? `${result.metrics.minSafetyFactor.toFixed(2)}×`
                        : '—'}
                    </div>
                    <div className="text-[11px] text-[#64748B]">
                      Target ≥ {TARGET_SAFETY_FACTOR.toFixed(1)}×
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#E6EBF2] bg-white p-3.5 space-y-1">
                    <div className="text-[11px] text-[#475569]">
                      {activeTier === 'explorer' ? 'Hardest Working Bar' : 'Peak Axial Stress'}
                    </div>
                    <div className="text-lg font-mono font-extrabold tabular-nums text-[#17243B]">
                      {activeTier === 'explorer'
                        ? `${Math.max(
                            result.metrics.maxTensionKN,
                            result.metrics.maxCompressionKN
                          ).toFixed(1)} kN`
                        : `${result.metrics.maxAbsStressMPa.toFixed(1)} MPa`}
                    </div>
                    <div className="text-[11px] text-[#64748B] truncate">
                      {activeTier === 'explorer'
                        ? `Bar limit: ${(
                            (result.material.allowableStressMPa *
                              crossSectionAreaCm2) /
                            10
                          ).toFixed(0)} kN`
                        : `Limit: ${result.material.allowableStressMPa} MPa`}
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#E6EBF2] bg-white p-3.5 space-y-1">
                    <div className="text-[11px] text-[#475569]">
                      Bridge Mass &amp; Length
                    </div>
                    <div className="text-lg font-mono font-extrabold tabular-nums text-[#17243B]">
                      {result.metrics.totalMassKg.toFixed(0)} kg
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-[#64748B]">
                      {result.metrics.totalMaterialLengthM.toFixed(1)} m total bars
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#E6EBF2] bg-white p-3.5 space-y-1">
                    <div className="text-[11px] text-[#475569]">
                      Est. Material Cost
                    </div>
                    <div className="text-lg font-mono font-extrabold tabular-nums text-[#17243B]">
                      ${result.metrics.estimatedMaterialCostUsd.toFixed(0)}
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-[#64748B]">
                      Peak sag: {result.metrics.maxDeflectionMm.toFixed(2)} mm
                    </div>
                  </div>
                </div>

                {/* Selected Member Inspector Panel */}
                {resolvedSelectedMember && (
                  <div className="rounded-xl border border-[#E6EBF2] bg-[#FAFBFD] p-4 sm:p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="text-xs font-semibold text-[#315BE8]">
                          Inspected Member · {resolvedSelectedMember.id}
                        </div>
                        <div className="text-sm sm:text-base font-bold text-[#17243B]">
                          {resolvedSelectedMember.label}
                        </div>
                      </div>

                      <div className="text-xs font-mono font-bold text-[#17243B]">
                        {resolvedSelectedMember.state === 'tension'
                          ? 'TENSION (+ Pulling)'
                          : resolvedSelectedMember.state === 'compression'
                            ? 'COMPRESSION (− Squeezing)'
                            : 'ZERO-FORCE (Unloaded)'}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div className="rounded-lg bg-white border border-[#E6EBF2] p-2.5">
                        <div className="text-[#64748B]">
                          {activeTier === 'explorer'
                            ? 'Force on Bar'
                            : 'Axial Force (F)'}
                        </div>
                        <div className="font-mono font-bold tabular-nums text-[#17243B] mt-0.5">
                          {resolvedSelectedMember.axialForceKN > 0 ? '+' : ''}
                          {resolvedSelectedMember.axialForceKN.toFixed(2)} kN
                        </div>
                      </div>
                      <div className="rounded-lg bg-white border border-[#E6EBF2] p-2.5">
                        <div className="text-[#64748B]">
                          {activeTier === 'explorer'
                            ? 'Bar Length'
                            : 'Length & Angle'}
                        </div>
                        <div className="font-mono font-bold tabular-nums text-[#17243B] mt-0.5">
                          {activeTier === 'explorer'
                            ? `${resolvedSelectedMember.lengthM.toFixed(2)} m`
                            : `${resolvedSelectedMember.lengthM.toFixed(2)} m · ${resolvedSelectedMember.angleDeg.toFixed(1)}°`}
                        </div>
                      </div>
                      <div className="rounded-lg bg-white border border-[#E6EBF2] p-2.5">
                        <div className="text-[#64748B]">
                          {activeTier === 'explorer'
                            ? 'Bar Effort'
                            : 'Axial Stress (σ)'}
                        </div>
                        <div className="font-mono font-bold tabular-nums text-[#17243B] mt-0.5">
                          {activeTier === 'explorer'
                            ? `${Math.round(
                                resolvedSelectedMember.utilizationRatio * 100
                              )}% of limit`
                            : `${
                                resolvedSelectedMember.stressMPa > 0 ? '+' : ''
                              }${resolvedSelectedMember.stressMPa.toFixed(2)} MPa`}
                        </div>
                      </div>
                      <div className="rounded-lg bg-white border border-[#E6EBF2] p-2.5">
                        <div className="text-[#64748B]">
                          {activeTier === 'explorer'
                            ? 'Safety Cushion'
                            : 'Member SF'}
                        </div>
                        <div className="font-mono font-bold tabular-nums text-[#17243B] mt-0.5">
                          {resolvedSelectedMember.safetyFactor !== null
                            ? `${resolvedSelectedMember.safetyFactor.toFixed(2)}×`
                            : 'Unloaded'}
                        </div>
                      </div>
                    </div>

                    {resolvedSelectedMember.bucklingCaution && (
                      <div className="text-xs text-[#92400E] bg-[#FEF6EB] border border-[#F3A644]/60 rounded-lg p-2.5 leading-relaxed">
                        <strong>Compression Buckling Note:</strong> This bar is
                        carrying substantial compression (
                        {resolvedSelectedMember.absForceKN.toFixed(1)} kN over{' '}
                        {resolvedSelectedMember.lengthM.toFixed(2)} m). A simple
                        axial stress check (σ ≤ σ_allow) does not automatically
                        prevent slender sideways buckling.
                      </div>
                    )}

                    {/* Keyboard-Accessible Member Quick-Select Strip */}
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-semibold text-[#475569]">
                        Select Any Member to Inspect:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {result.members.map((m) => {
                          const isChosen = m.id === resolvedSelectedMember.id;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              aria-pressed={isChosen}
                              onClick={() => setSelectedMemberId(m.id)}
                              className={`min-h-[40px] px-2.5 py-1 rounded-md border text-[11px] font-mono tabular-nums font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                                isChosen
                                  ? 'bg-[#315BE8] text-white border-[#315BE8]'
                                  : m.isOverstressed
                                    ? 'bg-[#FEF2F2] text-[#991B1B] border-[#FCA5A5]'
                                    : 'bg-white text-[#17243B] border-[#E6EBF2] hover:border-[#315BE8]/50'
                              }`}
                            >
                              {m.id}:{' '}
                              {m.state === 'zero'
                                ? '0'
                                : `${m.axialForceKN > 0 ? '+' : '−'}${m.absForceKN.toFixed(
                                    0
                                  )}`}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* Innovator Static Equilibrium Verification Ledger */}
                {activeTier === 'innovator' && result.equilibrium && (
                  <div className="rounded-xl border border-[#E6EBF2] bg-white p-4 sm:p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-semibold text-[#17243B]">
                        Static Equilibrium &amp; Determinacy Verification
                      </div>
                      <span className="text-xs font-mono font-semibold text-[#0F766E]">
                        {result.determinacyFormula}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono tabular-nums">
                      <div className="rounded-lg bg-[#FAFBFD] border border-[#E6EBF2] p-3 space-y-1">
                        <div className="text-[#475569] font-sans font-semibold">
                          Horizontal Equilibrium (ΣFx = 0)
                        </div>
                        <div className="text-[#17243B]">
                          Ext: {result.equilibrium.sumExternalFxKN.toFixed(2)} kN
                          · Rx: {result.equilibrium.sumReactionFxKN.toFixed(2)} kN
                        </div>
                        <div className="text-[#0F766E] font-bold">
                          Net ΣFx = {result.equilibrium.netFxKN.toFixed(4)} kN
                        </div>
                      </div>

                      <div className="rounded-lg bg-[#FAFBFD] border border-[#E6EBF2] p-3 space-y-1">
                        <div className="text-[#475569] font-sans font-semibold">
                          Vertical Equilibrium (ΣFy = 0)
                        </div>
                        <div className="text-[#17243B]">
                          Ext: {result.equilibrium.sumExternalFyKN.toFixed(2)} kN
                          · Ry: {result.equilibrium.sumReactionFyKN.toFixed(2)} kN
                        </div>
                        <div className="text-[#0F766E] font-bold">
                          Net ΣFy = {result.equilibrium.netFyKN.toFixed(4)} kN
                        </div>
                      </div>

                      <div className="rounded-lg bg-[#FAFBFD] border border-[#E6EBF2] p-3 space-y-1">
                        <div className="text-[#475569] font-sans font-semibold">
                          Moment &amp; Joint Residuals
                        </div>
                        <div className="text-[#17243B]">
                          Net ΣM_A ={' '}
                          {result.equilibrium.netMomentAboutOriginKNm.toFixed(4)}{' '}
                          kN·m
                        </div>
                        <div className="text-[#0F766E] font-bold">
                          Max Joint Err:{' '}
                          {result.equilibrium.maxJointResidualKN.toExponential(1)}{' '}
                          kN
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                {/* Innovator-Only Compression Stability & Euler Buckling Inspector */}
                {activeTier === 'innovator' && (
                  <BridgeTrussBucklingPanel
                    result={result}
                    materialId={materialId}
                    trussAreaCm2={crossSectionAreaCm2}
                    selectedMember={resolvedSelectedMember}
                    isSimplifiedMode={isSimplifiedMode}
                    onSelectMember={(memberId) => setSelectedMemberId(memberId)}
                  />
                )}
              </div>
            )}
          </div>

          {/* RIGHT ZONE: Design Configuration & Load Control Deck */}
          <div className="lg:col-span-4 space-y-5">
            {/* Step 4: Choose Bridge / Truss Configuration */}
            <div className="rounded-xl border border-[#E6EBF2] bg-white p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[#17243B]">
                  1. Bridge Structure Design
                </div>
                <span className="text-[11px] font-mono text-[#64748B]">
                  12 m Span
                </span>
              </div>

              <div className="space-y-2">
                {tierPresets.map((item) => {
                  const isActive = item.id === preset.id;
                  const classTag =
                    item.structuralClass === 'unstable-mechanism'
                      ? 'Unstable'
                      : item.structuralClass === 'indeterminate'
                        ? 'Indeterminate'
                        : `${item.heightM.toFixed(1)} m tall`;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => handleSelectPreset(item.id)}
                      className={`w-full min-h-[48px] px-3.5 py-2.5 rounded-lg border text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                        isActive
                          ? 'bg-[#315BE8] text-white border-[#315BE8]'
                          : 'bg-[#FAFBFD] text-[#17243B] border-[#E6EBF2] hover:border-[#315BE8]/50'
                      }`}
                    >
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="text-xs sm:text-sm font-bold">
                          {activeTier === 'explorer'
                            ? item.explorerName
                            : item.name}
                        </span>
                        <span
                          className={`text-[11px] font-mono shrink-0 ${
                            isActive ? 'text-white/90' : 'text-[#475569]'
                          }`}
                        >
                          {classTag}
                        </span>
                      </span>
                      <span
                        className={`block text-[11px] mt-0.5 leading-snug ${
                          isActive ? 'text-white/90' : 'text-[#64748B]'
                        }`}
                      >
                        {activeTier === 'explorer'
                          ? item.explorerSummary
                          : item.shortSummary}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 5: Material & Cross-Section Controls */}
            <div className="rounded-xl border border-[#E6EBF2] bg-white p-4 sm:p-5 space-y-4">
              <div className="text-xs font-semibold text-[#17243B]">
                2. Structural Material{activeTier === 'innovator' ? ' & Bar Section' : ''}
              </div>

              <div className="grid grid-cols-3 gap-2">
                {STRUCTURAL_MATERIAL_LIST.map((mat) => {
                  const isActive = mat.id === materialId;
                  const barCapacityKN =
                    (mat.allowableStressMPa * crossSectionAreaCm2) / 10;
                  return (
                    <button
                      key={mat.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setMaterialId(mat.id)}
                      className={`min-h-[48px] px-2 sm:px-2.5 py-2 rounded-lg border text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                        isActive
                          ? 'bg-[#17243B] text-white border-[#17243B]'
                          : 'bg-[#FAFBFD] text-[#17243B] border-[#E6EBF2] hover:border-[#315BE8]/50'
                      }`}
                    >
                      <span className="block text-xs font-bold truncate">
                        {mat.shortName}
                      </span>
                      <span
                        className={`block text-[10px] font-mono tabular-nums truncate ${
                          isActive ? 'text-white/85' : 'text-[#64748B]'
                        }`}
                      >
                        {activeTier === 'explorer'
                          ? `${barCapacityKN.toFixed(0)} kN limit`
                          : `${mat.allowableStressMPa} MPa`}
                      </span>
                    </button>
                  );
                })}
              </div>

              <p className="text-xs text-[#475569] leading-relaxed">
                {activeTier === 'explorer'
                  ? result.material.description
                  : result.material.engineeringNote}
              </p>

              {activeTier === 'innovator' && (
                <SimulationSliderControl
                  id="bridge-area-slider"
                  label="Member Cross-Section Area (A)"
                  value={crossSectionAreaCm2}
                  min={8}
                  max={36}
                  step={1}
                  unit="cm²"
                  helperText="Larger A lowers σ = F/A but raises mass & cost"
                  onChange={setCrossSectionAreaCm2}
                />
              )}
            </div>

            {/* Step 5B: External Load Controls */}
            <div className="rounded-xl border border-[#E6EBF2] bg-white p-4 sm:p-5 space-y-4">
              <div className="text-xs font-semibold text-[#17243B]">
                3. Applied Traffic &amp; External Loads
              </div>

              <SimulationSliderControl
                id="bridge-vertical-load-slider"
                label={
                  activeTier === 'explorer'
                    ? 'Truck Weight Pushing Down'
                    : 'Total Vertical Load (Fy ↓)'
                }
                value={verticalLoadDownKN}
                min={0}
                max={maxVerticalLoadKN}
                step={5}
                unit="kN"
                helperText={`≈ ${(verticalLoadDownKN * 102).toLocaleString('en-US')} kg`}
                onChange={setVerticalLoadDownKN}
              />

              {/* Load Distribution Toggle */}
              {loadableNodes.length > 1 && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#475569]">
                    Load Placement on Deck
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      aria-pressed={distribution === 'single-node'}
                      onClick={() => setDistribution('single-node')}
                      className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                        distribution === 'single-node'
                          ? 'bg-[#315BE8] text-white border-[#315BE8]'
                          : 'bg-[#FAFBFD] text-[#17243B] border-[#E6EBF2]'
                      }`}
                    >
                      Single Point Load
                    </button>
                    <button
                      type="button"
                      aria-pressed={distribution === 'uniform-deck'}
                      onClick={() => setDistribution('uniform-deck')}
                      className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                        distribution === 'uniform-deck'
                          ? 'bg-[#315BE8] text-white border-[#315BE8]'
                          : 'bg-[#FAFBFD] text-[#17243B] border-[#E6EBF2]'
                      }`}
                    >
                      Shared Across Deck
                    </button>
                  </div>

                  {distribution === 'single-node' && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {loadableNodes.map((node) => {
                        const isTarget =
                          loads.some((l) => l.nodeId === node.id);
                        return (
                          <button
                            key={node.id}
                            type="button"
                            aria-pressed={isTarget}
                            onClick={() => setLoadNodeId(node.id)}
                            className={`min-h-[38px] px-3 py-1 rounded-lg border text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                              isTarget
                                ? 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B]'
                                : 'bg-white text-[#475569] border-[#E6EBF2] hover:border-[#315BE8]/50'
                            }`}
                          >
                            {node.deckPositionLabel ?? node.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Innovator Horizontal Braking / Wind Load */}
              {activeTier === 'innovator' && (
                <SimulationSliderControl
                  id="bridge-horizontal-load-slider"
                  label="Horizontal Braking / Wind Load (Fx →)"
                  value={horizontalLoadRightKN}
                  min={0}
                  max={40}
                  step={5}
                  unit="kN"
                  helperText="Resisted entirely by the pinned abutment (Rx)"
                  onChange={setHorizontalLoadRightKN}
                />
              )}
            </div>
          </div>
        </div>

        {/* ===================================================================
            SIDE-BY-SIDE MATERIAL & DESIGN COMPARISON TABLE
           =================================================================== */}
        <div className="rounded-xl border border-[#E6EBF2] bg-white overflow-hidden">
          <div className="px-5 py-4 bg-[#FAFBFD] border-b border-[#E6EBF2] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#315BE8]" aria-hidden="true" />
              <h4 className="text-sm font-bold text-[#17243B]">
                Side-by-Side Design Comparison (Same {verticalLoadDownKN} kN
                {effectiveHorizontalLoadKN > 0
                  ? ` Vert. + ${effectiveHorizontalLoadKN} kN Horiz.`
                  : ''}{' '}
                Across Deck · {result.material.shortName})
              </h4>
            </div>
            <span className="text-xs text-[#64748B]">
              Click any design row to load it onto the workbench
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E6EBF2] bg-white text-[#475569]">
                  <th scope="col" className="py-3 px-4 font-semibold whitespace-nowrap">
                    Bridge Design
                  </th>
                  <th scope="col" className="py-3 px-3 font-semibold text-right whitespace-nowrap">
                    Total Bar Length
                  </th>
                  <th scope="col" className="py-3 px-3 font-semibold text-right whitespace-nowrap">
                    Mass
                  </th>
                  <th scope="col" className="py-3 px-3 font-semibold text-right whitespace-nowrap">
                    Est. Cost
                  </th>
                  <th scope="col" className="py-3 px-3 font-semibold text-right whitespace-nowrap">
                    Peak Force
                  </th>
                  <th scope="col" className="py-3 px-3 font-semibold text-right whitespace-nowrap">
                    Safety Factor
                  </th>
                  <th scope="col" className="py-3 px-4 font-semibold text-right whitespace-nowrap">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6EBF2]">
                {comparisonRows.map((row) => {
                  const isCurrent = row.presetId === preset.id;
                  return (
                    <tr
                      key={row.presetId}
                      className={
                        isCurrent ? 'bg-[#F6F9FF]' : 'bg-white hover:bg-[#FAFBFD]'
                      }
                    >
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleSelectPreset(row.presetId)}
                          className="text-left font-bold text-[#315BE8] hover:underline cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] rounded"
                        >
                          {activeTier === 'explorer' ? row.explorerName : row.name}
                        </button>
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-right text-[#17243B] whitespace-nowrap">
                        {row.totalLengthM.toFixed(1)} m
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-right text-[#17243B] whitespace-nowrap">
                        {row.totalMassKg.toFixed(0)} kg
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-right text-[#17243B] whitespace-nowrap">
                        ${row.estimatedCostUsd.toFixed(0)}
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-right text-[#17243B] whitespace-nowrap">
                        {row.maxForceKN.toFixed(1)} kN
                      </td>
                      <td className="py-2.5 px-3 font-mono tabular-nums font-bold text-right text-[#17243B] whitespace-nowrap">
                        {row.minSafetyFactor !== null
                          ? `${row.minSafetyFactor.toFixed(2)}×`
                          : '—'}
                      </td>
                      <td className="py-2.5 px-4 text-right font-semibold whitespace-nowrap">
                        <span
                          className={
                            row.safetyRating === 'overstressed'
                              ? 'text-[#B91C1C]'
                              : row.safetyRating === 'marginal'
                                ? 'text-[#B86E14]'
                                : row.safetyRating === 'safe'
                                  ? 'text-[#0F766E]'
                                  : 'text-[#64748B]'
                          }
                        >
                          {row.safetyRating === 'overstressed'
                            ? 'Overstressed'
                            : row.safetyRating === 'marginal'
                              ? 'Low Margin'
                              : row.safetyRating === 'safe'
                                ? 'Safe (≥ 2.0)'
                                : 'Unloaded'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* ===================================================================
            8. UNDERSTANDING THE ENGINEERING PRINCIPLE & FOUR CORE DISTINCTIONS
           =================================================================== */}
        <div className="rounded-xl border border-[#E6EBF2] bg-[#FAFBFD] p-5 sm:p-6 space-y-5">
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[#315BE8]">
              Underlying Engineering Principle
            </div>
            <h4 className="text-base sm:text-lg font-bold text-[#17243B]">
              {tierGuide.underlyingPrincipleTitle}
            </h4>
            <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
              {tierGuide.underlyingPrincipleSummary}
            </p>
          </div>

          {tierGuide.keyEquations && tierGuide.keyEquations.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {tierGuide.keyEquations.map((eq) => (
                <div
                  key={eq.formula}
                  className="rounded-lg bg-white border border-[#E6EBF2] p-3.5 space-y-1"
                >
                  <div className="font-mono text-xs sm:text-sm font-bold text-[#315BE8]">
                    {eq.formula}
                  </div>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    {eq.explanation}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Clear Distinction: Strength vs. Stability vs. Efficiency vs. Safety Factor */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
            <div className="rounded-lg bg-white border border-[#E6EBF2] p-3.5 space-y-1">
              <div className="text-xs font-bold text-[#17243B]">
                Structural Strength
              </div>
              <p className="text-[11px] text-[#475569] leading-relaxed">
                Whether each bar’s axial stress (σ = F/A) stays below the
                material’s allowable stress limit.
              </p>
            </div>
            <div className="rounded-lg bg-white border border-[#E6EBF2] p-3.5 space-y-1">
              <div className="text-xs font-bold text-[#17243B]">
                Structural Stability
              </div>
              <p className="text-[11px] text-[#475569] leading-relaxed">
                Whether geometry and supports lock the frame against folding or
                sliding—strong steel still fails in an unbraced square.
              </p>
            </div>
            <div className="rounded-lg bg-white border border-[#E6EBF2] p-3.5 space-y-1">
              <div className="text-xs font-bold text-[#17243B]">
                Material Efficiency
              </div>
              <p className="text-[11px] text-[#475569] leading-relaxed">
                How much load a bridge carries per kilogram of material and
                dollar of cost through smart truss depth and bracing.
              </p>
            </div>
            <div className="rounded-lg bg-white border border-[#E6EBF2] p-3.5 space-y-1">
              <div className="text-xs font-bold text-[#17243B]">
                Safety Factor (SF)
              </div>
              <p className="text-[11px] text-[#475569] leading-relaxed">
                Ratio σ_allow / |σ_max|. A high axial SF provides margin against
                material yielding, but does NOT alone rule out buckling or
                joint failure.
              </p>
            </div>
          </div>

          {/* Collapsible Model Scope & Scientific Assumptions Drawer */}
          <div className="border-t border-[#E6EBF2] pt-3">
            <button
              type="button"
              aria-expanded={showAssumptions}
              onClick={() => setShowAssumptions((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#17243B] hover:text-[#315BE8] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] rounded"
            >
              <Info className="w-3.5 h-3.5 text-[#315BE8]" aria-hidden="true" />
              <span>Model Scope &amp; Engineering Assumptions</span>
              {showAssumptions ? (
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>

            {showAssumptions && (
              <ul className="mt-3 space-y-1.5 text-xs text-[#475569] leading-relaxed list-disc pl-5">
                {BRIDGE_MODEL_ASSUMPTIONS.map((assumption) => (
                  <li key={assumption}>{assumption}</li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* ===================================================================
            9. UNSCORED CONCEPTUAL KNOWLEDGE CHECK
           =================================================================== */}
        <div className="space-y-3">
          <div className="text-xs font-semibold text-[#17243B]">
            Check Your Engineering Understanding (Unscored Self-Check)
          </div>
          <SimulationKnowledgeCheckList
            checks={tierGuide.knowledgeChecks}
            selectedAnswers={selectedChecks}
            onSelectAnswer={(checkId, optId) =>
              setSelectedChecks((prev) => ({...prev, [checkId]: optId}))
            }
          />
        </div>

        {/* ===================================================================
            10. ENGINEERING DESIGN CHALLENGE
           =================================================================== */}
        <div
          className={`rounded-xl border p-5 sm:p-6 space-y-3 ${
            isChallengeComplete
              ? 'bg-[#EAF8F7] border-[#16A6A0]'
              : 'bg-[#F6F9FF] border-[#E6EBF2]'
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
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
                <div className="text-xs font-mono font-bold text-[#315BE8]">
                  {isChallengeComplete
                    ? 'Challenge Specification Achieved'
                    : 'Engineering Design Challenge'}
                </div>
                <h4 className="text-base font-bold text-[#17243B]">
                  {tierGuide.challenge.title}
                </h4>
              </div>
            </div>

            {!isChallengeComplete && (
              <button
                type="button"
                onClick={() => setShowChallengeHint((prev) => !prev)}
                className="min-h-[38px] px-3 py-1.5 rounded-lg bg-white border border-[#E6EBF2] hover:border-[#315BE8]/50 text-xs font-semibold text-[#315BE8] inline-flex items-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8]"
              >
                <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{showChallengeHint ? 'Hide Hint' : 'Show Hint'}</span>
              </button>
            )}
          </div>

          <p className="text-xs sm:text-sm text-[#17243B] leading-relaxed">
            {tierGuide.challenge.goalText}
          </p>
          <p className="text-xs text-[#475569] leading-relaxed">
            <strong>Why this constraint matters:</strong>{' '}
            {tierGuide.challenge.reasoningNote}
          </p>

          {showChallengeHint && !isChallengeComplete && (
            <div className="rounded-lg bg-white border border-[#E6EBF2] p-3 text-xs text-[#17243B]">
              <strong>Engineering Hint:</strong> {tierGuide.challenge.hint}
            </div>
          )}

          {isChallengeComplete && (
            <div className="rounded-lg bg-white/90 border border-[#16A6A0]/50 p-3.5 text-xs sm:text-sm font-semibold text-[#0F766E]">
              {tierGuide.challenge.successMessage}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
