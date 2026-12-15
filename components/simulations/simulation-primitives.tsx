'use client';

/**
 * Genustride Learn — Reusable Interactive Simulation UI Primitives
 *
 * Modular, lightweight building blocks shared across interactive STEM
 * simulations (level selector, labeled parameter sliders, playback bar,
 * pre-experiment predictions, and non-graded conceptual checks).
 *
 * Follows Genustride Learn visual tokens & accessibility rules:
 * - Zero static pill boxes (unboxed typographic metadata)
 * - No thick left accent borders (hairline borders & surface contrast)
 * - WCAG AA contrast, tabular numerals, and >=40px interactive touch targets
 * - Zero account/login/tracking dependencies (temporary in-browser state only)
 */

import React from 'react';
import {
  CheckCircle2,
  Pause,
  Play,
  RotateCcw,
  StepForward,
  AlertCircle,
  Eye,
} from 'lucide-react';
import {LAUNCH_AGE_GROUPS, type AgeGroupId} from '@/lib/learning-taxonomy';

export interface SimulationPredictionOption {
  readonly id: string;
  readonly label: string;
  readonly isScientificallyAccurate: boolean;
  readonly feedback: string;
}

export interface SimulationKnowledgeCheck {
  readonly id: string;
  readonly question: string;
  readonly options: readonly {
    readonly id: string;
    readonly label: string;
    readonly isCorrect: boolean;
  }[];
  readonly explanation: string;
}

export interface SimulationLevelTabsProps {
  activeTier: AgeGroupId;
  onChangeTier: (tier: AgeGroupId) => void;
  ariaLabel?: string;
  idPrefix?: string;
  panelId?: string;
  tierDescriptions?: Record<AgeGroupId, string>;
}

const DEFAULT_TIER_DESCRIPTIONS: Record<AgeGroupId, string> = {
  explorer: 'Visual pushes, pulls & smooth vs. rough',
  discoverer: 'Balanced forces, net force & fair tests',
  innovator: 'Force vectors, μ_s / μ_k & Newton’s 2nd Law',
};

export function SimulationLevelTabs({
  activeTier,
  onChangeTier,
  ariaLabel = 'Choose simulation learning level',
  idPrefix = 'sim-tier',
  panelId,
  tierDescriptions = DEFAULT_TIER_DESCRIPTIONS,
}: SimulationLevelTabsProps) {
  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    const count = LAUNCH_AGE_GROUPS.length;
    let nextIndex: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIndex = (index + 1) % count;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIndex = (index - 1 + count) % count;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = count - 1;
    }

    if (nextIndex !== null) {
      e.preventDefault();
      const targetGroup = LAUNCH_AGE_GROUPS[nextIndex];
      onChangeTier(targetGroup.id);
      const nextBtn = document.getElementById(`${idPrefix}-tab-${targetGroup.id}`);
      nextBtn?.focus();
    }
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="grid grid-cols-1 sm:grid-cols-3 gap-2"
    >
      {LAUNCH_AGE_GROUPS.map((group, index) => {
        const isActive = activeTier === group.id;
        return (
          <button
            key={group.id}
            id={`${idPrefix}-tab-${group.id}`}
            type="button"
            role="tab"
            tabIndex={isActive ? 0 : -1}
            aria-selected={isActive}
            aria-controls={panelId}
            onClick={() => onChangeTier(group.id)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={`min-h-[48px] px-4 py-2.5 rounded-xl border text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] focus-visible:ring-offset-2 ${
              isActive
                ? 'bg-[#315BE8] text-white border-[#315BE8]'
                : 'bg-white text-[#17243B] border-[#E6EBF2] hover:border-[#315BE8]/60 hover:bg-[#F6F9FF]'
            }`}
          >
            <span className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-bold whitespace-nowrap">
                {group.label}
              </span>
              <span
                className={`text-xs font-mono tabular-nums whitespace-nowrap ${
                  isActive ? 'text-white/95' : 'text-[#475569]'
                }`}
              >
                {group.ageRange}
              </span>
            </span>
            <span
              className={`block text-xs mt-0.5 truncate ${
                isActive ? 'text-white/90' : 'text-[#475569]'
              }`}
            >
              {tierDescriptions[group.id]}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export interface SimulationSliderControlProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  displayValue?: string;
  helperText?: string;
  minLabel?: string;
  maxLabel?: string;
  onChange: (nextValue: number) => void;
}

export function SimulationSliderControl({
  id,
  label,
  value,
  min,
  max,
  step,
  unit,
  displayValue,
  helperText,
  minLabel,
  maxLabel,
  onChange,
}: SimulationSliderControlProps) {
  const formattedValueText = `${displayValue ?? value}${unit ? ` ${unit}` : ''}`;

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <label
          htmlFor={id}
          className="text-xs sm:text-sm font-semibold text-[#17243B]"
        >
          {label}
        </label>
        <span className="text-xs sm:text-sm font-mono font-bold tabular-nums text-[#315BE8] whitespace-nowrap">
          {formattedValueText}
        </span>
      </div>

      <div className="min-h-[36px] flex items-center">
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-valuetext={formattedValueText}
          onChange={(e) => onChange(Number(e.target.value))}
          className="w-full h-2.5 rounded-lg bg-[#E6EBF2] accent-[#315BE8] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] focus-visible:ring-offset-2"
        />
      </div>

      <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#475569]">
        <span>{minLabel ?? `${min}${unit ? ` ${unit}` : ''}`}</span>
        {helperText && (
          <span className="font-sans text-[11px] text-[#475569] truncate px-2">
            {helperText}
          </span>
        )}
        <span>{maxLabel ?? `${max}${unit ? ` ${unit}` : ''}`}</span>
      </div>
    </div>
  );
}

export interface SimulationPlaybackBarProps {
  isPlaying: boolean;
  canPlay: boolean;
  isSimplifiedMode: boolean;
  reducedMotionActive: boolean;
  stepLabel?: string;
  stepTitle?: string;
  onTogglePlay: () => void;
  onStepForward: () => void;
  onReset: () => void;
  onToggleSimplifiedMode: () => void;
}

export function SimulationPlaybackBar({
  isPlaying,
  canPlay,
  isSimplifiedMode,
  reducedMotionActive,
  stepLabel = 'Step +0.1s',
  stepTitle = 'Advance simulation by 0.10 seconds',
  onTogglePlay,
  onStepForward,
  onReset,
  onToggleSimplifiedMode,
}: SimulationPlaybackBarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onTogglePlay}
          disabled={!canPlay && !isPlaying}
          className="min-h-[42px] px-4 py-2 rounded-lg bg-[#315BE8] hover:bg-[#2548C9] disabled:bg-[#CBD5E1] disabled:text-[#475569] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] focus-visible:ring-offset-2"
        >
          {isPlaying ? (
            <>
              <Pause className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Play</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onStepForward}
          title={stepTitle}
          className="min-h-[42px] px-3.5 py-2 rounded-lg bg-white hover:bg-[#F6F9FF] text-[#17243B] border border-[#E6EBF2] hover:border-[#315BE8]/50 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8]"
        >
          <StepForward className="w-4 h-4 text-[#315BE8] shrink-0" aria-hidden="true" />
          <span>{stepLabel}</span>
        </button>

        <button
          type="button"
          onClick={onReset}
          className="min-h-[42px] px-3.5 py-2 rounded-lg bg-white hover:bg-[#F6F9FF] text-[#17243B] border border-[#E6EBF2] hover:border-[#315BE8]/50 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8]"
        >
          <RotateCcw className="w-4 h-4 text-[#64748B] shrink-0" aria-hidden="true" />
          <span>Reset</span>
        </button>
      </div>

      <button
        type="button"
        aria-pressed={isSimplifiedMode}
        onClick={onToggleSimplifiedMode}
        className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
          isSimplifiedMode
            ? 'bg-[#EAF8F7] text-[#0F766E] border-[#16A6A0]'
            : 'bg-white text-[#64748B] border-[#E6EBF2] hover:text-[#17243B]'
        }`}
      >
        <Eye className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>
          {isSimplifiedMode
            ? reducedMotionActive
              ? 'Simplified Mode (Reduced Motion)'
              : 'Simplified Step Mode On'
            : 'Simplified View'}
        </span>
      </button>
    </div>
  );
}

export interface SimulationPredictionCardProps {
  prompt: string;
  options: readonly SimulationPredictionOption[];
  selectedOptionId: string | null;
  onSelectOption: (optionId: string) => void;
  subtitle?: string;
}

export function SimulationPredictionCard({
  prompt,
  options,
  selectedOptionId,
  onSelectOption,
  subtitle = 'Pick your prediction, then test it on the ramp',
}: SimulationPredictionCardProps) {
  const selectedOption = options.find((opt) => opt.id === selectedOptionId);

  return (
    <div className="rounded-xl bg-[#F6F9FF] border border-[#E6EBF2] p-5 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-semibold text-[#315BE8]">
          Step 1 · Predict Before Testing
        </div>
        <div className="text-xs text-[#475569]">{subtitle}</div>
      </div>

      <p className="text-sm font-semibold text-[#17243B] leading-relaxed">
        {prompt}
      </p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        {options.map((option) => {
          const isChosen = selectedOptionId === option.id;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={isChosen}
              onClick={() => onSelectOption(option.id)}
              className={`min-h-[44px] p-3.5 rounded-lg border text-left text-xs sm:text-sm leading-snug transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                isChosen
                  ? option.isScientificallyAccurate
                    ? 'bg-[#EAF8F7] border-[#16A6A0] text-[#17243B] font-semibold'
                    : 'bg-[#FEF6EB] border-[#F3A644] text-[#17243B] font-semibold'
                  : 'bg-white border-[#E6EBF2] text-[#17243B] hover:border-[#315BE8]/50'
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      {selectedOption && (
        <div
          className={`p-3.5 rounded-lg border text-xs sm:text-sm leading-relaxed flex items-start gap-2.5 ${
            selectedOption.isScientificallyAccurate
              ? 'bg-[#EAF8F7] border-[#16A6A0]/50 text-[#17243B]'
              : 'bg-[#FEF6EB] border-[#F3A644]/60 text-[#17243B]'
          }`}
        >
          {selectedOption.isScientificallyAccurate ? (
            <CheckCircle2
              className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5"
              aria-hidden="true"
            />
          ) : (
            <AlertCircle
              className="w-4 h-4 text-[#B86E14] shrink-0 mt-0.5"
              aria-hidden="true"
            />
          )}
          <div>
            <span className="font-bold">
              {selectedOption.isScientificallyAccurate
                ? 'Strong scientific reasoning: '
                : 'Good hypothesis to test: '}
            </span>
            <span>{selectedOption.feedback}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export interface SimulationKnowledgeCheckListProps {
  checks: readonly SimulationKnowledgeCheck[];
  selectedAnswers: Record<string, string>;
  onSelectAnswer: (checkId: string, optionId: string) => void;
}

export function SimulationKnowledgeCheckList({
  checks,
  selectedAnswers,
  onSelectAnswer,
}: SimulationKnowledgeCheckListProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {checks.map((check, idx) => {
        const chosenId = selectedAnswers[check.id];
        const chosenOption = check.options.find((opt) => opt.id === chosenId);

        return (
          <div
            key={check.id}
            className="rounded-xl bg-white border border-[#E6EBF2] p-5 space-y-3.5"
          >
            <div className="text-xs font-mono font-semibold text-[#64748B]">
              Concept Check 0{idx + 1} · Self-Check (Unscored)
            </div>
            <p className="text-sm font-bold text-[#17243B] leading-snug">
              {check.question}
            </p>

            <div className="space-y-2">
              {check.options.map((option) => {
                const isSelected = chosenId === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onSelectAnswer(check.id, option.id)}
                    className={`w-full min-h-[42px] px-3.5 py-2.5 rounded-lg border text-left text-xs sm:text-sm transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                      isSelected
                        ? option.isCorrect
                          ? 'bg-[#EAF8F7] border-[#16A6A0] text-[#17243B] font-semibold'
                          : 'bg-[#FEF6EB] border-[#F3A644] text-[#17243B] font-semibold'
                        : 'bg-[#F6F9FF] border-[#E6EBF2] text-[#17243B] hover:border-[#315BE8]/50'
                    }`}
                  >
                    <span className="font-mono text-xs text-[#64748B] mr-2">
                      {option.id.toUpperCase()}.
                    </span>
                    <span>{option.label}</span>
                  </button>
                );
              })}
            </div>

            {chosenOption && (
              <div
                className={`p-3 rounded-lg border text-xs leading-relaxed ${
                  chosenOption.isCorrect
                    ? 'bg-[#EAF8F7] border-[#16A6A0]/50 text-[#17243B]'
                    : 'bg-[#FEF6EB] border-[#F3A644]/60 text-[#17243B]'
                }`}
              >
                <strong className="font-bold">
                  {chosenOption.isCorrect ? 'Correct — ' : 'Not quite — '}
                </strong>
                {check.explanation}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
