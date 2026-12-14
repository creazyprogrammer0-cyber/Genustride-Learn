/**
 * Genustride Learn — Age-Tiered Curriculum & Guided Workflow Content
 * for the Cell Membrane, Diffusion & Osmosis Interactive Simulation.
 *
 * Aligns directly with `LAUNCH_AGE_GROUPS` (Explorer 8–10, Discoverer 11–13,
 * Innovator 14–16) and the `biology:cells` topic scaffold (`slot-bio-osmosis-membrane`).
 */

import type {AgeGroupId} from '@/lib/learning-taxonomy';
import type {
  SimulationKnowledgeCheck,
  SimulationPredictionOption,
} from '@/components/simulations/simulation-primitives';
import {
  getPermeabilityPreset,
  type CellMembraneParams,
  type CellMembraneSnapshot,
  type CellMembraneState,
} from './cell-membrane-biology';

export interface CellMembraneChallengeSpec {
  readonly title: string;
  readonly goal: string;
  readonly hint: string;
  readonly checkCompleted: (
    params: CellMembraneParams,
    snapshot: CellMembraneSnapshot,
    state: CellMembraneState
  ) => {
    readonly completed: boolean;
    readonly progressMessage: string;
  };
}

export interface AgeTieredCellMembraneGuide {
  readonly ageGroup: AgeGroupId;
  readonly labSubtitle: string;
  readonly introduction: string;
  readonly learningObjectives: readonly string[];
  readonly defaultParams: CellMembraneParams;
  readonly prediction: {
    readonly prompt: string;
    readonly options: readonly SimulationPredictionOption[];
  };
  readonly challenge: CellMembraneChallengeSpec;
  readonly knowledgeChecks: readonly SimulationKnowledgeCheck[];
}

export const CELL_MEMBRANE_TIER_DESCRIPTIONS: Record<AgeGroupId, string> = {
  explorer: 'Cell boundary, crowded spaces & water flow',
  discoverer: 'Diffusion, osmosis & hypotonic/hypertonic',
  innovator: 'Gradients, selective pores & equilibrium',
};

export const CELL_MEMBRANE_TIER_GUIDES: Record<
  AgeGroupId,
  AgeTieredCellMembraneGuide
> = {
  explorer: {
    ageGroup: 'explorer',
    labSubtitle: 'The Living Cell Boundary, Moving Particles & Water Balance',
    introduction:
      'Every living plant and animal is built from tiny living units called cells. Around each cell sits a thin protective skin called the cell membrane. It lets tiny water droplets slip in and out through microscopic gates while keeping larger dissolved bits (like sugar or salt) from crowding straight through. Change how crowded the outside water is and watch the cell swell, stay balanced, or shrink!',
    learningObjectives: [
      'Recognize the cell membrane as a protective boundary that lets some tiny things pass while blocking bigger particles.',
      'See how tiny molecules are always jiggling and spreading from crowded spaces toward less crowded spaces.',
      'Observe how water moves into a cell in fresh water and leaves a cell in very salty or sugary water.',
    ],
    defaultParams: {
      initialInsideSolutePct: 3.0,
      initialOutsideSolutePct: 0.5,
      waterEnvironmentId: 'fresh-water',
      permeabilityId: 'water-only',
      waterPermeability: 1.0,
      smallSolutePermeability: 0.0,
      largeSolutePermeability: 0.0,
      simulationSpeed: 1.0,
    },
    prediction: {
      prompt:
        'Before pressing Play: Right now there are more dissolved particles inside the cell than outside in the fresh water. If you switch the outside to "Very Crowded Outside" (salty water) and press Play, what do you think will happen to the cell?',
      options: [
        {
          id: 'bio-exp-pred-shrink',
          label: 'Water will leave the cell toward the crowded outside, making the cell shrink.',
          isScientificallyAccurate: true,
          feedback:
            'Nice thinking! When the outside water is much more crowded with dissolved particles than the inside, more water leaves the cell than enters—so the cell shrinks.',
        },
        {
          id: 'bio-exp-pred-swell',
          label: 'The cell will swell bigger because the extra salt pushes water inside.',
          isScientificallyAccurate: false,
          feedback:
            'Test it in the cell chamber! When outside water is crowded with salt or sugar, there is less free water outside, so water actually moves OUT of the cell.',
        },
        {
          id: 'bio-exp-pred-freeze',
          label: 'All the water and particles will completely freeze in place.',
          isScientificallyAccurate: false,
          feedback:
            'Watch closely when you press Play! Tiny water molecules and particles never stop moving—even when the cell size stays steady.',
        },
      ],
    },
    challenge: {
      title: 'Mini-Investigation: Help a Thirsty Cell Shrink, Then Balance',
      goal: 'Switch the outside environment to "Very Crowded Outside" (concentrated solution) and run the simulation until water leaves the cell and it visibly shrinks.',
      hint: 'Click "Very Crowded Outside" (8% solute), keep "Water Gate Only" selected, and press Play for a few seconds!',
      checkCompleted: (params, snapshot, state) => {
        if (params.initialOutsideSolutePct < 6.0) {
          return {
            completed: false,
            progressMessage:
              'Step 1: Make the outside water much more crowded (pick "Very Crowded Outside" or slide Outside Crowding to 6% or higher).',
          };
        }
        if (state.elapsedSec < 0.5) {
          return {
            completed: false,
            progressMessage:
              'Step 2: Press Play (or Step +1s) to watch water move out through the cell membrane gates.',
          };
        }
        if (snapshot.cellStructuralState !== 'shrunken') {
          return {
            completed: false,
            progressMessage: `Water is leaving the cell! Keep running for a few more seconds until the cell shrinks below 92% size (currently ${(state.cellVolumeRatio * 100).toFixed(0)}%).`,
          };
        }
        return {
          completed: true,
          progressMessage:
            'Investigation complete! Because the outside was much more crowded than the inside, more water moved out of the cell than in, causing the cell to shrink.',
        };
      },
    },
    knowledgeChecks: [
      {
        id: 'bio-exp-kc-1',
        question:
          'What is the main job of the cell membrane around a living cell?',
        options: [
          {
            id: 'a',
            label: 'It is a solid brick wall that blocks everything—even water.',
            isCorrect: false,
          },
          {
            id: 'b',
            label: 'It is a protective boundary that lets small water molecules pass while holding larger dissolved particles back.',
            isCorrect: true,
          },
          {
            id: 'c',
            label: 'It disappears whenever the cell sits in water.',
            isCorrect: false,
          },
        ],
        explanation:
          'A cell membrane protects the cell while acting like a selective screen—letting tiny molecules like water pass through special gates while blocking bigger dissolved particles.',
      },
      {
        id: 'bio-exp-kc-2',
        question:
          'When a cell is balanced (neither swelling nor shrinking), what are the water molecules doing?',
        options: [
          {
            id: 'a',
            label: 'They stop moving completely and freeze.',
            isCorrect: false,
          },
          {
            id: 'b',
            label: 'They keep moving in and out of the cell equally in both directions.',
            isCorrect: true,
          },
          {
            id: 'c',
            label: 'They turn into solid salt crystals.',
            isCorrect: false,
          },
        ],
        explanation:
          'Even when the cell looks balanced and stays the same size, water molecules never stop jiggling—just as many cross in as cross out!',
      },
    ],
  },

  discoverer: {
    ageGroup: 'discoverer',
    labSubtitle: 'Diffusion, Osmosis, Concentration Gradients & Tonicity',
    introduction:
      'Compare how dissolved solutes spread by diffusion with how water moves across a selectively permeable membrane by osmosis. Test hypotonic, isotonic, and hypertonic solutions to observe how concentration gradients drive net movement toward equilibrium—while random molecular motion continues.',
    learningObjectives: [
      'Distinguish diffusion (net movement of solutes from high to low concentration) from osmosis (net movement of water across a selectively permeable membrane).',
      'Predict whether a cell swells, stays balanced, or shrinks in hypotonic, isotonic, and hypertonic solutions.',
      'Observe how equilibrium stops net change while individual particles continue moving in both directions.',
    ],
    defaultParams: {
      initialInsideSolutePct: 3.0,
      initialOutsideSolutePct: 8.0,
      waterEnvironmentId: 'concentrated-brine',
      permeabilityId: 'selective-small',
      waterPermeability: 1.0,
      smallSolutePermeability: 0.65,
      largeSolutePermeability: 0.0,
      simulationSpeed: 1.0,
    },
    prediction: {
      prompt:
        'Prediction: The cell interior starts at 3.0% solute, and the surrounding bath is a 8.0% hypertonic solution. With a selectively permeable membrane (water + tiny O₂ pass, large salt/sugar blocked), which way will water move?',
      options: [
        {
          id: 'bio-disc-pred-out',
          label: 'Net water moves OUT of the cell toward the higher solute concentration, causing the cell to shrink.',
          isScientificallyAccurate: true,
          feedback:
            'Correct! Because large solutes cannot cross the selectively permeable membrane, water moves by osmosis from the lower-solute interior (3.0%) toward the higher-solute hypertonic exterior (8.0%).',
        },
        {
          id: 'bio-disc-pred-in',
          label: 'Net water moves INTO the cell to dilute the inside to 0%.',
          isScientificallyAccurate: false,
          feedback:
            'Look at where free water is more abundant: inside has 3.0% solute (more free water), while outside has 8.0% solute (less free water). Water moves down its own gradient—OUT of the cell.',
        },
        {
          id: 'bio-disc-pred-solute',
          label: 'The large salt solutes cross freely into the cell so water does not move at all.',
          isScientificallyAccurate: false,
          feedback:
            'With a selectively permeable membrane, large dissolved solutes are blocked! Try switching to "Porous Membrane" afterward to see how different the outcome is when solutes can diffuse.',
        },
      ],
    },
    challenge: {
      title: 'Lab Challenge: Find the Isotonic Point (Zero Net Water Movement)',
      goal: 'Using a selectively permeable membrane ("Water Only" or "Water + Small O₂"), adjust Inside and Outside solute concentrations so the environment is isotonic and run the cell for at least 3 seconds with no net swelling or shrinking.',
      hint: 'Match the Outside Solute (%) to the Inside Solute (%)—for example, both at 3.0%—then press Play and watch water move equally in both directions!',
      checkCompleted: (params, snapshot, state) => {
        if (params.largeSolutePermeability > 0.05) {
          return {
            completed: false,
            progressMessage:
              'Keep the membrane selectively permeable (select "Water Only" or "Water + Small O₂") so large solutes stay separated.',
          };
        }
        if (snapshot.tonicity !== 'isotonic') {
          return {
            completed: false,
            progressMessage: `Currently ${snapshot.tonicity} (Inside ${snapshot.insideSolutePct.toFixed(1)}% vs. Outside ${snapshot.outsideSolutePct.toFixed(1)}%). Match both concentrations to reach an isotonic balance.`,
          };
        }
        if (state.elapsedSec < 3.0) {
          return {
            completed: false,
            progressMessage: `Isotonic match achieved! Press Play or Step +1s until at least 3.0 s pass (currently ${state.elapsedSec.toFixed(1)} s) to verify cell volume stays steady.`,
          };
        }
        return {
          completed: true,
          progressMessage: `Isotonic equilibrium verified! At ${snapshot.insideSolutePct.toFixed(1)}% inside and ${snapshot.outsideSolutePct.toFixed(1)}% outside, net water flow is 0 while molecules keep crossing in both directions.`,
        };
      },
    },
    knowledgeChecks: [
      {
        id: 'bio-disc-kc-1',
        question:
          'How is osmosis different from general diffusion of dissolved oxygen across a cell membrane?',
        options: [
          {
            id: 'a',
            label: 'Osmosis is specifically the net movement of water across a selectively permeable membrane toward higher impermeable solute concentration.',
            isCorrect: true,
          },
          {
            id: 'b',
            label: 'Osmosis moves sugar from low concentration to high concentration, while diffusion only moves water.',
            isCorrect: false,
          },
          {
            id: 'c',
            label: 'Osmosis only happens when molecules stop moving randomly.',
            isCorrect: false,
          },
        ],
        explanation:
          'Both processes are passive and driven by random molecular motion, but osmosis specifically describes net water movement across a selectively permeable membrane when solutes cannot freely equalize.',
      },
      {
        id: 'bio-disc-kc-2',
        question:
          'An animal cell in our model (3.0% internal solute) is placed into a beaker of nearly pure fresh water (0.5% solute). What tonicity is the beaker, and what happens?',
        options: [
          {
            id: 'a',
            label: 'Hypertonic — water leaves and the cell shrivels.',
            isCorrect: false,
          },
          {
            id: 'b',
            label: 'Hypotonic — net water enters by osmosis and the cell swells.',
            isCorrect: true,
          },
          {
            id: 'c',
            label: 'Isotonic — nothing enters or leaves.',
            isCorrect: false,
          },
        ],
        explanation:
          'Because 0.5% outside is lower than 3.0% inside, the fresh water is hypotonic relative to the cell, so net water enters by osmosis and swells the cell.',
      },
    ],
  },

  innovator: {
    ageGroup: 'innovator',
    labSubtitle:
      'Selective Permeability, Osmotic vs. Solute Gradients & Dynamic Equilibrium',
    introduction:
      'Quantify how selective membrane permeability separates passive solute diffusion (J_s ∝ P_s · ΔC) from osmotic water transport (J_w ∝ P_w · σ · ΔC_osm). Manipulate intracellular/extracellular osmolarity and water vs. solute permeabilities to analyze hypotonic swelling, hypertonic shrinkage, reflection effects, and dynamic equilibrium.',
    learningObjectives: [
      'Distinguish bidirectional random thermal flux from macroscopic net flux as gradients decay toward dynamic equilibrium.',
      'Quantify how reducing solute reflection (increasing P_s) shifts a system from sustained osmotic volume change to direct solute diffusion.',
      'Relate osmolarity (mOsm/L) and permeability (P_w, P_s) to transport kinetics while identifying where real cells differ from passive models.',
    ],
    defaultParams: {
      initialInsideSolutePct: 3.0,
      initialOutsideSolutePct: 7.5,
      waterEnvironmentId: 'custom',
      permeabilityId: 'selective-small',
      waterPermeability: 1.0,
      smallSolutePermeability: 0.65,
      largeSolutePermeability: 0.0,
      simulationSpeed: 1.0,
    },
    prediction: {
      prompt:
        'Quantitative Prediction: Start with 3.0% solute inside and 7.5% outside. If you increase large-solute permeability from P_s = 0.00 (selectively impermeable) to P_s = 0.70 (porous membrane), how does the cell’s outcome change?',
      options: [
        {
          id: 'bio-inn-pred-diffuse',
          label: 'Large solutes diffuse directly into the cell down their gradient, reducing the effective osmotic gradient and minimizing shrinkage.',
          isScientificallyAccurate: true,
          feedback:
            'Exact! Raising P_s lowers the reflection coefficient σ = 1 − P_s: instead of water leaving to balance trapped solutes, solutes themselves diffuse inward until C_in ≈ C_out.',
        },
        {
          id: 'bio-inn-pred-more-shrink',
          label: 'The cell shrinks twice as fast because solutes pull water out more strongly when pores are wide open.',
          isScientificallyAccurate: false,
          feedback:
            'Osmotic pressure requires solutes to be reflected by the membrane! When pores let solutes cross freely, solutes diffuse down their gradient rather than sustaining an osmotic pull.',
        },
        {
          id: 'bio-inn-pred-no-change',
          label: 'Nothing changes because water permeability P_w stayed the same.',
          isScientificallyAccurate: false,
          feedback:
            'Test both P_s = 0.00 and P_s = 0.70 in the lab! Selective impermeability to solutes is what creates an osmotic gradient in the first place.',
        },
      ],
    },
    challenge: {
      title: 'Quantitative Investigation: Compare Selective Osmosis vs. Porous Diffusion',
      goal: 'Start with a steep gradient (Outside ≥ 7.0% vs. Inside ≤ 3.5%), set Large-Solute Permeability P_s ≥ 0.50 (or pick "Porous Membrane"), and run until solutes diffuse into the cell and reach dynamic equilibrium.',
      hint: 'Switch to "Porous Membrane" (or drag P_s ≥ 0.50) with Outside ≥ 7.0% and Inside ≤ 3.5%, press Play (2× speed helps!), and observe C_in rising by solute diffusion until |C_out − C_in| nears zero.',
      checkCompleted: (params, snapshot, state) => {
        if (
          params.initialOutsideSolutePct < 7.0 ||
          params.initialInsideSolutePct > 3.5
        ) {
          return {
            completed: false,
            progressMessage: `Set an initial hypertonic gradient with Outside ≥ 7.0% (currently ${params.initialOutsideSolutePct.toFixed(1)}%) and Inside ≤ 3.5% (currently ${params.initialInsideSolutePct.toFixed(1)}%).`,
          };
        }
        if (params.largeSolutePermeability < 0.5) {
          return {
            completed: false,
            progressMessage: `Increase Large-Solute Permeability P_s to ≥ 0.50 (currently ${params.largeSolutePermeability.toFixed(2)}) or choose "Porous Membrane".`,
          };
        }
        if (state.cumulativeNetSoluteIn < 1.0) {
          return {
            completed: false,
            progressMessage:
              'Press Play to observe passive solute diffusion crossing inward down the concentration gradient.',
          };
        }
        if (!snapshot.isAtDynamicEquilibrium) {
          return {
            completed: false,
            progressMessage: `Solutes diffusing inward! Inside is now ${snapshot.insideSolutePct.toFixed(2)}% vs. Outside ${snapshot.outsideSolutePct.toFixed(2)}%. Keep running toward dynamic equilibrium.`,
          };
        }
        return {
          completed: true,
          progressMessage: `Verified! With P_s = ${params.largeSolutePermeability.toFixed(2)}, passive solute diffusion equalized concentrations (~${snapshot.insideSolutePct.toFixed(1)}% / ${snapshot.insideOsmolarityMOsm.toFixed(0)} mOsm/L) with minimal volume loss.`,
        };
      },
    },
    knowledgeChecks: [
      {
        id: 'bio-inn-kc-1',
        question:
          'Why does reducing water permeability P_w from 1.00 to 0.25 (while keeping P_s = 0) change the speed of osmosis without changing the direction of net water movement?',
        options: [
          {
            id: 'a',
            label: 'Permeability sets the kinetic transport conductance (how fast water crosses), whereas the osmotic gradient determines the direction.',
            isCorrect: true,
          },
          {
            id: 'b',
            label: 'Lower water permeability reverses the concentration gradient.',
            isCorrect: false,
          },
          {
            id: 'c',
            label: 'Permeability changes the osmolarity of the extracellular bath.',
            isCorrect: false,
          },
        ],
        explanation:
          'In passive membrane transport (J_w = k_w · P_w · σ · ΔC), permeability P_w scales the rate of transport, while the sign of ΔC dictates direction.',
      },
      {
        id: 'bio-inn-kc-2',
        question:
          'At dynamic equilibrium across a selectively permeable membrane, which statement is scientifically accurate?',
        options: [
          {
            id: 'a',
            label: 'Thermal kinetic energy drops to zero so molecules stop colliding with the membrane.',
            isCorrect: false,
          },
          {
            id: 'b',
            label: 'Inward and outward molecular crossing rates become equal, so macroscopic net flux is zero while microscopic motion continues.',
            isCorrect: true,
          },
          {
            id: 'c',
            label: 'All solute particles move completely to one side of the membrane.',
            isCorrect: false,
          },
        ],
        explanation:
          'Equilibrium in biological systems is dynamic: random Brownian motion keeps water and permeable molecules crossing in both directions at equal rates, yielding zero net flux.',
      },
    ],
  },
};

/**
 * Generates an age-appropriate, scientifically accurate live explanation of the
 * cell's current transport state (diffusion, osmosis, tonicity, and dynamic equilibrium).
 */
export function generateCellMembraneExplanation(
  tier: AgeGroupId,
  params: CellMembraneParams,
  snapshot: CellMembraneSnapshot,
  state: CellMembraneState
): {
  readonly headline: string;
  readonly body: string;
} {
  const permPreset = getPermeabilityPreset(params.permeabilityId);

  // 1. Dynamic Equilibrium (no net flux, random motion continues!)
  if (snapshot.isAtDynamicEquilibrium) {
    if (tier === 'explorer') {
      return {
        headline: 'Balanced! Water moves in and out equally',
        body: `Inside and outside now have matching water balance, so the cell stays steady at ${(state.cellVolumeRatio * 100).toFixed(0)}% size. Notice the tiny water droplets are still jiggling and crossing both ways—they never stop moving!`,
      };
    }
    if (tier === 'discoverer') {
      return {
        headline: 'Dynamic Equilibrium Reached (Isotonic Balance)',
        body: `Inside (${snapshot.insideSolutePct.toFixed(1)}%) and outside (${snapshot.outsideSolutePct.toFixed(1)}%) concentrations are balanced, so net water movement is zero. Random molecular crossings continue equally in both directions.`,
      };
    }
    return {
      headline: `Dynamic equilibrium: ΔC_osm ≈ 0 (Inward flux ≈ Outward flux)`,
      body: `Intracellular (${snapshot.insideOsmolarityMOsm.toFixed(0)} mOsm/L) and extracellular (${snapshot.outsideOsmolarityMOsm.toFixed(0)} mOsm/L) compartments have equalized with zero net flux while bidirectional thermal crossings remain active.`,
    };
  }

  // 1B. Educational volume cap reached while an osmotic gradient still persists
  if (snapshot.volumeLimitReached === 'max') {
    if (tier === 'explorer') {
      return {
        headline: 'Full size reached (142% model limit) — outside is still fresher!',
        body: `The cell has swelled to the maximum size allowed in this safe learning model (142%). Inside (${snapshot.insideSolutePct.toFixed(1)}%) is still more crowded than outside (${snapshot.outsideSolutePct.toFixed(1)}%)—in real life, an animal cell without a cell wall could burst in pure fresh water!`,
      };
    }
    if (tier === 'discoverer') {
      return {
        headline: 'Educational Max Volume Reached (142%) — Still Hypotonic Outside',
        body: `Inside (${snapshot.insideSolutePct.toFixed(1)}%) remains more concentrated than outside (${snapshot.outsideSolutePct.toFixed(1)}%), so the solution is still hypotonic—not isotonic. This simulation caps swelling at 142% for safe reversible exploration; real animal cells can lyse without a wall.`,
      };
    }
    return {
      headline: `Model volume cap (142% V₀) reached — osmotic gradient still active (ΔC_osm = +${snapshot.effectiveOsmoticGradientPct.toFixed(2)}%)`,
      body: `Because C_in (${snapshot.insideSolutePct.toFixed(2)}%) > C_out (${snapshot.outsideSolutePct.toFixed(2)}%), true isotonic equilibrium has not been reached; net volume expansion is halted by the educational elastic bound (1.42 V₀) rather than osmotic equalization.`,
    };
  }

  if (snapshot.volumeLimitReached === 'min') {
    if (tier === 'explorer') {
      return {
        headline: 'Smallest size reached (58% model limit) — outside is still very crowded!',
        body: `The cell has shrunk down to the smallest size allowed in this safe learning model (58%). Outside (${snapshot.outsideSolutePct.toFixed(1)}%) is still more crowded than inside (${snapshot.insideSolutePct.toFixed(1)}%), so water stays pulled outward unless you make the outside water fresher.`,
      };
    }
    if (tier === 'discoverer') {
      return {
        headline: 'Educational Min Volume Reached (58%) — Still Hypertonic Outside',
        body: `Outside (${snapshot.outsideSolutePct.toFixed(1)}%) remains more concentrated than inside (${snapshot.insideSolutePct.toFixed(1)}%), so the bath is still hypertonic—not isotonic. This model bounds shrinkage at 58% so you can add fresher water and watch recovery.`,
      };
    }
    return {
      headline: `Model volume floor (58% V₀) reached — osmotic gradient still active (ΔC_osm = ${snapshot.effectiveOsmoticGradientPct.toFixed(2)}%)`,
      body: `Because C_out (${snapshot.outsideSolutePct.toFixed(2)}%) > C_in (${snapshot.insideSolutePct.toFixed(2)}%), true isotonic equilibrium has not been reached; further volume contraction is bounded by the educational model constraint (0.58 V₀).`,
    };
  }

  // 2. Porous membrane where large solutes are actively diffusing across
  if (
    params.largeSolutePermeability > 0.05 &&
    Math.abs(snapshot.netLargeSoluteFluxPerSec) > 0.015
  ) {
    const dir = snapshot.netLargeSoluteFluxPerSec > 0 ? 'into' : 'out of';
    if (tier === 'explorer') {
      return {
        headline: `Wide-open gates! Dissolved particles are spreading ${dir} the cell`,
        body: `Because the membrane gates are open wide (${permPreset.explorerLabel}), dissolved particles move from the more crowded side toward the less crowded side until both sides match.`,
      };
    }
    if (tier === 'discoverer') {
      return {
        headline: `Solute Diffusion Dominant — Particles moving ${dir} the cell`,
        body: `Because this membrane lets large solutes cross, solutes diffuse directly from higher concentration (${Math.max(snapshot.insideSolutePct, snapshot.outsideSolutePct).toFixed(1)}%) toward lower concentration (${Math.min(snapshot.insideSolutePct, snapshot.outsideSolutePct).toFixed(1)}%), reducing the osmotic pull.`,
      };
    }
    return {
      headline: `Passive solute diffusion (P_s = ${params.largeSolutePermeability.toFixed(2)}, σ = ${snapshot.reflectionSigma.toFixed(2)})`,
      body: `Solutes diffuse ${dir} the cell down ΔC = ${Math.abs(snapshot.soluteConcentrationGradientPct).toFixed(2)}% (J_s = ${snapshot.netLargeSoluteFluxPerSec.toFixed(3)} %·V₀/s), lowering the reflection coefficient σ and moderating osmotic volume change.`,
    };
  }

  // 3. Hypotonic Exterior — Net Water Moving IN (Osmosis)
  if (snapshot.tonicity === 'hypotonic') {
    const smallNote =
      params.smallSolutePermeability > 0.05 &&
      Math.abs(snapshot.smallDiffusingGradientPct) > 0.2
        ? ' Meanwhile, tiny O₂ molecules diffuse inward down their own gradient.'
        : '';

    if (tier === 'explorer') {
      return {
        headline: 'More free water outside — water is flowing into the cell!',
        body: `The outside liquid is less crowded than inside the cell, so water slips inward through the membrane gates and swells the cell (${(state.cellVolumeRatio * 100).toFixed(0)}% size).${smallNote}`,
      };
    }
    if (tier === 'discoverer') {
      return {
        headline: 'Hypotonic Exterior — Net Osmosis Into the Cell',
        body: `Outside solute (${snapshot.outsideSolutePct.toFixed(1)}%) is lower than inside (${snapshot.insideSolutePct.toFixed(1)}%), meaning more free water sits outside (${snapshot.outsideFreeWaterPct.toFixed(1)}% vs. ${snapshot.insideFreeWaterPct.toFixed(1)}%). Water crosses inward by osmosis, swelling the cell toward equilibrium.${smallNote}`,
      };
    }
    return {
      headline: `Hypotonic osmosis: C_out (${snapshot.outsideSolutePct.toFixed(1)}%) < C_in (${snapshot.insideSolutePct.toFixed(1)}%) → Net Water Inflow`,
      body: `An inward osmotic gradient (ΔC_osm = +${snapshot.effectiveOsmoticGradientPct.toFixed(2)}%, P_w = ${params.waterPermeability.toFixed(2)}) drives net water influx (J_w = +${snapshot.netWaterFluxPerSec.toFixed(3)} V₀/s), expanding cell volume to ${(state.cellVolumeRatio * 100).toFixed(0)}% and diluting intracellular osmolarity.${smallNote}`,
    };
  }

  // 4. Hypertonic Exterior — Net Water Moving OUT (Osmosis)
  if (snapshot.tonicity === 'hypertonic') {
    const smallNote =
      params.smallSolutePermeability > 0.05 &&
      Math.abs(snapshot.smallDiffusingGradientPct) > 0.2
        ? ' At the same time, tiny permeable O₂ molecules still diffuse independently from higher to lower concentration.'
        : '';

    if (tier === 'explorer') {
      return {
        headline: 'Crowded outside — water is leaving the cell!',
        body: `Because the outside water is packed with more dissolved particles than the inside, more water moves out through the cell membrane than comes in, making the cell shrink (${(state.cellVolumeRatio * 100).toFixed(0)}% size).${smallNote}`,
      };
    }
    if (tier === 'discoverer') {
      return {
        headline: 'Hypertonic Exterior — Net Osmosis Out of the Cell',
        body: `Outside solute (${snapshot.outsideSolutePct.toFixed(1)}%) is higher than inside (${snapshot.insideSolutePct.toFixed(1)}%). With large solutes blocked by the membrane, water moves out by osmosis and the cell shrinks.${smallNote}`,
      };
    }
    return {
      headline: `Hypertonic osmosis: C_out (${snapshot.outsideSolutePct.toFixed(1)}%) > C_in (${snapshot.insideSolutePct.toFixed(1)}%) → Net Water Efflux`,
      body: `With blocked solutes (σ = ${snapshot.reflectionSigma.toFixed(2)}), an outward osmotic gradient (ΔC_osm = ${snapshot.effectiveOsmoticGradientPct.toFixed(2)}%) drives water efflux (J_w = ${snapshot.netWaterFluxPerSec.toFixed(3)} V₀/s), contracting cell volume to ${(state.cellVolumeRatio * 100).toFixed(0)}%.${smallNote}`,
    };
  }

  // 5. Isotonic water balance while small diffusing molecules (O2) are still equalizing
  if (tier === 'explorer') {
    return {
      headline: 'Water is balanced while tiny oxygen particles spread inside!',
      body: 'Water is moving in and out equally so the cell size stays steady, while tiny green oxygen particles spread from the crowded outside into the cell.',
    };
  }
  if (tier === 'discoverer') {
    return {
      headline: 'Isotonic Water Balance + Active Small-Solute Diffusion',
      body: `Water is in osmotic balance (${snapshot.insideSolutePct.toFixed(1)}% vs. ${snapshot.outsideSolutePct.toFixed(1)}%), while small permeable molecules diffuse inward from ${snapshot.outsideSmallDiffusingPct.toFixed(1)}% toward ${snapshot.insideSmallDiffusingPct.toFixed(1)}%.`,
    };
  }
  return {
    headline: 'Osmotic equilibrium reached; passive small-solute diffusion continuing',
    body: `Net water flux is ~0 while small nonpolar molecules continue diffusing down their independent gradient (ΔC_small = ${snapshot.smallDiffusingGradientPct.toFixed(2)}%).`,
  };
}
