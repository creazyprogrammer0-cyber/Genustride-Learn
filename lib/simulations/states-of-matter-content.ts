/**
 * Genustride Learn — Age-Tiered Curriculum & Guided Workflow Content
 * for the States of Matter & Molecular Motion Interactive Chemistry Simulation.
 *
 * Aligns directly with `LAUNCH_AGE_GROUPS` (Explorer 8–10, Discoverer 11–13,
 * Innovator 14–16) and the Chemistry `chemical-bonding` topic scaffold
 * (`slot-chem-states-of-matter`).
 */

import type {AgeGroupId} from '@/lib/learning-taxonomy';
import type {
  SimulationKnowledgeCheck,
  SimulationPredictionOption,
} from '@/components/simulations/simulation-primitives';
import {
  type StatesOfMatterParams,
  type StatesOfMatterSnapshot,
  type StatesOfMatterState,
} from './states-of-matter-chemistry';

export interface StatesOfMatterChallengeSpec {
  readonly title: string;
  readonly goal: string;
  readonly hint: string;
  readonly checkCompleted: (
    params: StatesOfMatterParams,
    snapshot: StatesOfMatterSnapshot,
    state: StatesOfMatterState
  ) => {
    readonly completed: boolean;
    readonly progressMessage: string;
  };
}

export interface AgeTieredStatesOfMatterGuide {
  readonly ageGroup: AgeGroupId;
  readonly labSubtitle: string;
  readonly introduction: string;
  readonly learningObjectives: readonly string[];
  readonly defaultParams: StatesOfMatterParams;
  readonly prediction: {
    readonly prompt: string;
    readonly options: readonly SimulationPredictionOption[];
  };
  readonly challenge: StatesOfMatterChallengeSpec;
  readonly knowledgeChecks: readonly SimulationKnowledgeCheck[];
}

export const STATES_OF_MATTER_TIER_DESCRIPTIONS: Record<AgeGroupId, string> = {
  explorer: 'Solids, liquids, gases & heating/cooling',
  discoverer: 'Particle motion, melting, evaporation & boiling',
  innovator: 'Latent heat, heating curves & sublimation',
};

export const STATES_OF_MATTER_TIER_GUIDES: Record<
  AgeGroupId,
  AgeTieredStatesOfMatterGuide
> = {
  explorer: {
    ageGroup: 'explorer',
    labSubtitle: 'Tiny Moving Particles in Solids, Liquids & Gases',
    introduction:
      'Everything around you—ice cubes, drinking water, and the air you breathe—is matter made of unimaginably tiny particles called molecules. In a solid, particles hold tight and jiggle in place. In a liquid, they stay close while sliding past each other. In a gas, they zip freely everywhere! Heat or cool the container and watch how the particles change!',
    learningObjectives: [
      'Describe how tiny particles behave differently in a solid, a liquid, and a gas.',
      'Notice that even in a frozen solid, particles still jiggle in place—they never completely freeze motionless.',
      'Observe how heating helps solid ice melt into liquid water and boil into gas, while cooling reverses the change.',
    ],
    defaultParams: {
      initialState: 'solid',
      pressureRegime: 'standard',
      thermalMode: 'hold',
      heatRateKJPerSec: 2.0,
      simulationSpeed: 1.0,
    },
    prediction: {
      prompt:
        'Before pressing Play: Right now the chamber holds frozen solid ice (−20 °C). If you turn on the Heater and watch the particles warm up into a liquid and then a gas, what will happen to the individual particles themselves?',
      options: [
        {
          id: 'chem-exp-pred-motion',
          label: 'The particles stay the same size, but they jiggle faster, loosen their hold, and spread farther apart.',
          isScientificallyAccurate: true,
          feedback:
            'Great thinking! Heating gives particles more motion energy so they move faster and spread apart—the tiny particles themselves do not grow bigger.',
        },
        {
          id: 'chem-exp-pred-grow',
          label: 'Each tiny particle inflates like a balloon and becomes twice as big.',
          isScientificallyAccurate: false,
          feedback:
            'Watch the particles carefully when you turn on the Heater! Each molecule keeps the exact same size—only the empty space between them and their speed increase.',
        },
        {
          id: 'chem-exp-pred-still',
          label: 'Solid ice particles sit completely motionless until they suddenly teleport into gas.',
          isScientificallyAccurate: false,
          feedback:
            'Look closely at the frozen ice right now when you press Play! Even in cold solid ice, every particle is constantly vibrating in its spot.',
        },
      ],
    },
    challenge: {
      title: 'Mini-Investigation: Melt the Solid Ice into a Flowing Liquid',
      goal: 'Start from Solid (−20 °C), switch the thermal plate to "Heat (+Heat)", and press Play until the ice melts completely into a flowing liquid.',
      hint: 'Click "Solid", select "Heat (+Heat)", and press Play (or Step +0.5s). Watch the thermometer pause at 0 °C while the crystal loosens, then rise as liquid water!',
      checkCompleted: (params, snapshot, state) => {
        if (state.elapsedSec < 0.3) {
          return {
            completed: false,
            progressMessage:
              'Step 1: Select "Heat (+Heat)" and press Play to warm the frozen solid particles.',
          };
        }
        if (snapshot.solidFraction > 0.05) {
          if (snapshot.transitionProcess === 'melting') {
            return {
              completed: false,
              progressMessage: `Melting in progress at 0 °C! About ${(snapshot.liquidFraction * 100).toFixed(0)}% has loosened into liquid—keep heating!`,
            };
          }
          return {
            completed: false,
            progressMessage: `Still solid at ${snapshot.temperatureC.toFixed(0)} °C. Keep "Heat (+Heat)" turned on so the particles vibrate faster and reach 0 °C!`,
          };
        }
        if (snapshot.dominantPhase === 'gas') {
          return {
            completed: false,
            progressMessage:
              'Whoa, you heated it all the way into a gas! Cool it down below 100 °C or click "Solid" to try stopping cleanly in the liquid state.',
          };
        }
        return {
          completed: true,
          progressMessage: `Awesome discovery! The solid melted completely into a liquid (${snapshot.temperatureC.toFixed(0)} °C)—notice how the particles stay close together while sliding around one another!`,
        };
      },
    },
    knowledgeChecks: [
      {
        id: 'chem-exp-kc-1',
        question:
          'How do particles behave inside a cold solid ice cube?',
        options: [
          {
            id: 'a',
            label: 'They stay packed close together and vibrate in place around neat positions.',
            isCorrect: true,
          },
          {
            id: 'b',
            label: 'They freeze completely dead still with zero vibration.',
            isCorrect: false,
          },
          {
            id: 'c',
            label: 'They fly rapidly to every corner of the container.',
            isCorrect: false,
          },
        ],
        explanation:
          'Even in a very cold solid, particles never stop moving—strong attractions hold them close together while they vibrate continuously in place.',
      },
      {
        id: 'chem-exp-kc-2',
        question:
          'When liquid water is heated until it turns into steam (a gas), what changes?',
        options: [
          {
            id: 'a',
            label: 'Each water particle swells up into a giant bubble.',
            isCorrect: false,
          },
          {
            id: 'b',
            label: 'The particles move much faster and spread far apart to fill the whole container.',
            isCorrect: true,
          },
          {
            id: 'c',
            label: 'The particles lock tightly into a rigid crystal grid.',
            isCorrect: false,
          },
        ],
        explanation:
          'Individual molecules stay the same size! Heating gives them enough energy to break free from their neighbors and zoom widely across the whole space.',
      },
    ],
  },

  discoverer: {
    ageGroup: 'discoverer',
    labSubtitle: 'Particle Arrangement, Kinetic Energy & Changes of State',
    introduction:
      'Explore how temperature relates to average particle kinetic energy and how heating or cooling drives melting, freezing, evaporation, boiling, and condensation. Compare how surface evaporation happens below 100 °C while boiling transforms the entire liquid at 100 °C—and notice what happens to the thermometer during a phase change!',
    learningObjectives: [
      'Connect higher temperature to faster average molecular motion (higher kinetic energy) across solid, liquid, and gas.',
      'Compare melting, freezing, evaporation, boiling, and condensation in terms of particle spacing and intermolecular attraction.',
      'Distinguish surface evaporation (occurring below the boiling point) from bulk boiling (occurring throughout the liquid at 100 °C).',
    ],
    defaultParams: {
      initialState: 'liquid',
      pressureRegime: 'standard',
      thermalMode: 'hold',
      heatRateKJPerSec: 2.2,
      simulationSpeed: 1.0,
    },
    prediction: {
      prompt:
        'Prediction: Right now the vessel holds liquid water at 25 °C. Can any water molecules escape into the empty space above the liquid BEFORE the thermometer reaches the 100 °C boiling point?',
      options: [
        {
          id: 'chem-disc-pred-evap',
          label: 'Yes — faster molecules near the liquid surface can escape into gas by evaporation below 100 °C.',
          isScientificallyAccurate: true,
          feedback:
            'Spot on! Even at room temperature (25 °C) or warm temperatures (60 °C), a few energetic surface molecules escape into the headspace by evaporation. Bulk boiling throughout the liquid waits until 100 °C.',
        },
        {
          id: 'chem-disc-pred-none',
          label: 'No — not a single molecule can become gas until the entire container hits exactly 100 °C.',
          isScientificallyAccurate: false,
          feedback:
            'Press Play at 25 °C or warm the liquid to 60 °C and watch the space above the liquid! That is why a puddle dries on a sunny afternoon without ever boiling.',
        },
        {
          id: 'chem-disc-pred-freeze',
          label: 'Warming the liquid below 100 °C pushes molecules into a frozen solid crystal.',
          isScientificallyAccurate: false,
          feedback:
            'Heating increases molecular kinetic energy and weakens cohesive holds—you need cooling down to 0 °C to freeze a liquid into a solid.',
        },
      ],
    },
    challenge: {
      title: 'Lab Challenge: Compare Evaporation Below 100 °C vs. Boiling into Gas',
      goal: 'Start with Liquid water, observe surface evaporation below 100 °C, then turn on "Heat (+Heat)" and heat the liquid all the way through the 100 °C boiling plateau until it becomes 100% gas.',
      hint: 'Click "Heat (+Heat)" and press Play (2.0× speed helps!). Watch vapor molecules escape from the surface below 100 °C, then see the thermometer stay flat at 100 °C while boiling bubbles break up the whole liquid into gas.',
      checkCompleted: (params, snapshot, state) => {
        if (params.pressureRegime === 'low-pressure') {
          return {
            completed: false,
            progressMessage:
              'Switch back to Standard Pressure (1.0 atm) to investigate liquid evaporation and boiling.',
          };
        }
        if (state.elapsedSec < 0.5) {
          return {
            completed: false,
            progressMessage:
              'Press Play to observe warm liquid molecules and surface evaporation, then select "Heat (+Heat)" to climb toward 100 °C.',
          };
        }
        if (snapshot.temperatureC < 99.5) {
          return {
            completed: false,
            progressMessage: `Currently ${snapshot.temperatureC.toFixed(0)} °C (${snapshot.evaporatingMoleculeCount} surface molecules evaporating). Keep heating to reach the 100 °C boiling point!`,
          };
        }
        if (snapshot.gasFraction < 0.99) {
          return {
            completed: false,
            progressMessage: `Boiling at constant 100 °C! ${(snapshot.gasFraction * 100).toFixed(0)}% has vaporized into gas—notice the temperature holds steady while intermolecular attractions break!`,
          };
        }
        return {
          completed: true,
          progressMessage: `Challenge complete! You observed surface evaporation below 100 °C, bulk boiling at a steady 100 °C, and full gas motion (${snapshot.temperatureC.toFixed(0)} °C) filling the chamber!`,
        };
      },
    },
    knowledgeChecks: [
      {
        id: 'chem-disc-kc-1',
        question:
          'What is the key difference between evaporation and boiling in a liquid at standard pressure?',
        options: [
          {
            id: 'a',
            label: 'Evaporation occurs at the surface below the boiling point, whereas boiling occurs throughout the liquid when vapor pressure reaches external pressure (100 °C).',
            isCorrect: true,
          },
          {
            id: 'b',
            label: 'Evaporation turns gas into solid, whereas boiling turns solid into liquid.',
            isCorrect: false,
          },
          {
            id: 'c',
            label: 'Boiling happens only when you cool a liquid below 0 °C.',
            isCorrect: false,
          },
        ],
        explanation:
          'Evaporation is a surface process that occurs across a wide range of temperatures below boiling; boiling happens throughout the liquid volume once vapor pressure matches atmospheric pressure.',
      },
      {
        id: 'chem-disc-kc-2',
        question:
          'When hot steam (gas) touches a cold lid and cools down, what phase transition turns it back into liquid droplets?',
        options: [
          {
            id: 'a',
            label: 'Melting',
            isCorrect: false,
          },
          {
            id: 'b',
            label: 'Condensation',
            isCorrect: true,
          },
          {
            id: 'c',
            label: 'Sublimation',
            isCorrect: false,
          },
        ],
        explanation:
          'Removing thermal energy slows gas molecules down so intermolecular attractions pull them back together into liquid droplets—a process called condensation.',
      },
    ],
  },

  innovator: {
    ageGroup: 'innovator',
    labSubtitle:
      'Kinetic vs. Potential Energy, Latent Heat Plateaus & Sublimation',
    introduction:
      'Separate temperature (proportional to average molecular kinetic energy, E_k = 3/2 R T_K) from total thermal energy (E_total = E_sensible + E_latent). Trace live heating and cooling curves at 1.0 atm to analyze constant-temperature latent-heat plateaus (L_f vs. L_v), then switch to Low Pressure (<0.006 atm) to investigate direct sublimation and deposition.',
    learningObjectives: [
      'Distinguish average kinetic energy (temperature-dependent) from intermolecular potential energy (latent heat absorbed/released during phase changes).',
      'Interpret slopes (sensible heat capacities) and flat isothermal plateaus (L_f and L_v) on a heating or cooling curve.',
      'Compare normal boiling (P_vap = P_ext at 1.0 atm) with low-pressure sublimation and deposition below the triple point.',
    ],
    defaultParams: {
      initialState: 'solid',
      pressureRegime: 'standard',
      thermalMode: 'heat',
      heatRateKJPerSec: 2.5,
      simulationSpeed: 1.0,
    },
    prediction: {
      prompt:
        'Quantitative Prediction: Starting with solid ice at −20 °C at constant 1.0 atm pressure, we supply heat continuously at a steady rate. When the thermometer hits 0 °C and melting begins, what happens to temperature and energy?',
      options: [
        {
          id: 'chem-inn-pred-plateau',
          label: 'Temperature and average kinetic energy stay constant at 0 °C while added energy raises intermolecular potential energy (latent heat of fusion).',
          isScientificallyAccurate: true,
          feedback:
            'Exact! Across an idealized constant-pressure phase plateau, incoming thermal energy breaks intermolecular crystal bonds (increasing potential energy, E_latent) without raising average kinetic energy or temperature.',
        },
        {
          id: 'chem-inn-pred-linear',
          label: 'Temperature rises smoothly in a straight line from −20 °C to +120 °C with no flat plateaus.',
          isScientificallyAccurate: false,
          feedback:
            'Watch the live Heating Curve when you press Play! You will see two distinct flat isothermal plateaus—one at 0 °C (L_f = 6.0 kJ/mol) and a much wider one at 100 °C (L_v = 16.0 kJ/mol).',
        },
        {
          id: 'chem-inn-pred-drop',
          label: 'Temperature drops back to −40 °C whenever intermolecular bonds begin breaking.',
          isScientificallyAccurate: false,
          feedback:
            'Continuous heating never lowers temperature in a constant-pressure phase transition; instead, temperature pauses flat at the melting point until the solid phase finishes melting.',
        },
      ],
    },
    challenge: {
      title: 'Thermodynamic Investigation: Trace a Latent-Heat Plateau on the Heating Curve',
      goal: 'Start from Solid (−20 °C) at 1.0 atm, turn on Heat (+Heat), and run the heating curve cleanly through the 0 °C melting plateau and into the 100 °C boiling plateau (or complete vaporization) while observing constant T during phase transition.',
      hint: 'Keep Standard Pressure (1.0 atm), select Solid, set Heat (+Heat) at 3.0–4.0 kJ/mol·s, press Play (2.0× speed helps!), and watch the Heating Curve flatten across 0 °C and 100 °C while Latent Potential Energy climbs.',
      checkCompleted: (params, snapshot, state) => {
        if (params.pressureRegime === 'low-pressure') {
          if (state.cumulativeEnergyAddedKJ >= 10 && snapshot.latentPotentialKJ >= 10) {
            return {
              completed: true,
              progressMessage: `Sublimation plateau verified! At low pressure (<0.006 atm), solid absorbed ${snapshot.latentPotentialKJ.toFixed(1)} kJ/mol latent energy directly at −10 °C bypassing the liquid phase.`,
            };
          }
          return {
            completed: false,
            progressMessage:
              'Low-pressure mode active: heat the solid across the −10 °C sublimation plateau (≥10 kJ/mol latent energy) or switch to 1.0 atm to trace melting & boiling plateaus.',
          };
        }
        if (state.cumulativeEnergyAddedKJ < 4.5) {
          return {
            completed: false,
            progressMessage:
              'Press Play with "Heat (+Heat)" to add thermal energy and reach the 0 °C melting plateau on the heating curve.',
          };
        }
        if (snapshot.latentPotentialKJ < 6.0) {
          return {
            completed: false,
            progressMessage: `Crossing the 0 °C melting plateau! Temperature holds at ${snapshot.temperatureC.toFixed(1)} °C while latent potential energy climbs (${snapshot.latentPotentialKJ.toFixed(1)} / 6.0 kJ/mol). Keep heating!`,
          };
        }
        if (snapshot.temperatureC < 99.5 && snapshot.latentPotentialKJ < 8.0) {
          return {
            completed: false,
            progressMessage: `Melting plateau complete (L_f = 6.0 kJ/mol absorbed)! Liquid is now warming (${snapshot.temperatureC.toFixed(0)} °C)—continue heating to reach the wider 100 °C boiling plateau!`,
          };
        }
        return {
          completed: true,
          progressMessage: `Plateau analysis verified! Added ${state.cumulativeEnergyAddedKJ.toFixed(1)} kJ/mol total energy (${snapshot.latentPotentialKJ.toFixed(1)} kJ/mol stored as intermolecular potential energy across phase plateaus).`,
        };
      },
    },
    knowledgeChecks: [
      {
        id: 'chem-inn-kc-1',
        question:
          'Why does the temperature of boiling water at 1.0 atm remain constant at 100 °C even while a burner continuously supplies thermal energy?',
        options: [
          {
            id: 'a',
            label: 'Because incoming thermal energy is used to overcome intermolecular attractions (increasing latent potential energy) rather than increasing average molecular kinetic energy.',
            isCorrect: true,
          },
          {
            id: 'b',
            label: 'Because energy stops entering the container once water reaches 100 °C.',
            isCorrect: false,
          },
          {
            id: 'c',
            label: 'Because water molecules grow larger instead of moving faster.',
            isCorrect: false,
          },
        ],
        explanation:
          'Temperature measures average molecular kinetic energy (E_k = 3/2 R T_K). During an idealized constant-pressure phase transition, supplied heat increases intermolecular potential energy (latent heat of vaporization) at constant T.',
      },
      {
        id: 'chem-inn-kc-2',
        question:
          'At very low external pressure (below the triple point), what happens when a solid is heated continuously?',
        options: [
          {
            id: 'a',
            label: 'It melts into a dense liquid that can never boil.',
            isCorrect: false,
          },
          {
            id: 'b',
            label: 'It undergoes sublimation directly from solid to gas without forming a stable liquid phase.',
            isCorrect: true,
          },
          {
            id: 'c',
            label: 'It undergoes condensation from solid to liquid.',
            isCorrect: false,
          },
        ],
        explanation:
          'Below the triple-point pressure, the liquid phase is thermodynamically unstable; heating drives sublimation (solid → gas) and cooling drives deposition (gas → solid).',
      },
    ],
  },
};

/**
 * Generates an age-appropriate, scientifically accurate live explanation of the
 * substance's current phase, molecular motion, and energy partitioning.
 */
export function generateStatesOfMatterExplanation(
  tier: AgeGroupId,
  params: StatesOfMatterParams,
  snapshot: StatesOfMatterSnapshot
): {
  readonly headline: string;
  readonly body: string;
} {
  // 1. Active Isothermal Phase-Change Plateaus
  if (snapshot.transitionProcess === 'melting') {
    if (tier === 'explorer') {
      return {
        headline: 'Melting! Solid ice is turning into liquid water at 0 °C',
        body: `Heat energy is helping the tightly held solid particles loosen their grip (${(snapshot.liquidFraction * 100).toFixed(0)}% liquid). Notice the thermometer pauses at 0 °C until all the ice has melted!`,
      };
    }
    if (tier === 'discoverer') {
      return {
        headline: 'Melting Plateau at 0 °C — Breaking Rigid Crystal Attractions',
        body: `Even though heat keeps entering, temperature stays at 0 °C while ${(snapshot.liquidFraction * 100).toFixed(0)}% of molecules break out of the solid lattice into a close, sliding liquid.`,
      };
    }
    return {
      headline: `Isothermal Melting Plateau (T = 0.0 °C, ${(snapshot.liquidFraction * 100).toFixed(0)}% liquid)`,
      body: `Average kinetic energy stays constant (E_k = ${snapshot.avgKineticEnergyKJPerMol.toFixed(2)} kJ/mol) while incoming heat increases intermolecular potential energy (E_latent = ${snapshot.latentPotentialKJ.toFixed(2)} kJ/mol, L_f = 6.0 kJ/mol).`,
    };
  }

  if (snapshot.transitionProcess === 'freezing') {
    if (tier === 'explorer') {
      return {
        headline: 'Freezing! Liquid water is locking into solid ice at 0 °C',
        body: `Cooling removes energy so sliding liquid particles slow down and lock back into a neat solid pattern (${(snapshot.solidFraction * 100).toFixed(0)}% solid), still jiggling gently in place.`,
      };
    }
    if (tier === 'discoverer') {
      return {
        headline: 'Freezing Plateau at 0 °C — Forming a Solid Crystal Lattice',
        body: `Removing heat at 0 °C lets intermolecular attractions pull sliding liquid molecules back into ordered vibrating solid positions (${(snapshot.solidFraction * 100).toFixed(0)}% solid).`,
      };
    }
    return {
      headline: `Isothermal Freezing Plateau (T = 0.0 °C, ${(snapshot.solidFraction * 100).toFixed(0)}% solid)`,
      body: `Cooling removes latent heat of fusion while T stays fixed at 0.0 °C; intermolecular potential energy drops (${snapshot.latentPotentialKJ.toFixed(2)} kJ/mol) as crystal bonds re-form.`,
    };
  }

  if (snapshot.transitionProcess === 'boiling') {
    if (tier === 'explorer') {
      return {
        headline: 'Boiling! Liquid water is bubbling into gas at 100 °C',
        body: `At 100 °C, particles throughout the whole liquid get enough energy to break completely free and zip around as gas (${(snapshot.gasFraction * 100).toFixed(0)}% gas)—while each particle stays the same size!`,
      };
    }
    if (tier === 'discoverer') {
      return {
        headline: 'Bulk Boiling at 100 °C — Vaporization Throughout the Liquid',
        body: `Vapor pressure now equals external pressure (1.00 atm), so bubbles form throughout the liquid (${(snapshot.gasFraction * 100).toFixed(0)}% gas). Temperature stays steady at 100 °C until all liquid vaporizes.`,
      };
    }
    return {
      headline: `Isothermal Boiling Plateau (T = 100.0 °C, P_vap = P_ext = 1.00 atm)`,
      body: `Bulk vaporization absorbs latent heat of vaporization (E_latent = ${snapshot.latentPotentialKJ.toFixed(2)} kJ/mol; ${(snapshot.gasFraction * 100).toFixed(0)}% gas) at constant E_k = ${snapshot.avgKineticEnergyKJPerMol.toFixed(2)} kJ/mol, separating molecules from ~0.35 nm to ~2.6 nm.`,
    };
  }

  if (snapshot.transitionProcess === 'condensing') {
    if (tier === 'explorer') {
      return {
        headline: 'Condensing! Fast gas particles are cooling back into liquid',
        body: `Cooling removes energy so zooming gas particles slow down and clump back together into a liquid pool at 100 °C (${(snapshot.liquidFraction * 100).toFixed(0)}% liquid).`,
      };
    }
    if (tier === 'discoverer') {
      return {
        headline: 'Condensation Plateau at 100 °C — Gas Turning Back to Liquid',
        body: `Removing heat at 100 °C releases latent heat and allows intermolecular attractions to recapture fast gas molecules into close-packed liquid (${(snapshot.liquidFraction * 100).toFixed(0)}% liquid).`,
      };
    }
    return {
      headline: `Isothermal Condensation Plateau (T = 100.0 °C, ${(snapshot.liquidFraction * 100).toFixed(0)}% liquid)`,
      body: `Cooling extracts latent heat of vaporization at constant T = 100.0 °C, lowering intermolecular potential energy (${snapshot.latentPotentialKJ.toFixed(2)} kJ/mol) as cohesive liquid bonds re-establish.`,
    };
  }

  if (snapshot.transitionProcess === 'sublimating') {
    return {
      headline: `Low-Pressure Sublimation Plateau (T = −10.0 °C, ${(snapshot.gasFraction * 100).toFixed(0)}% gas)`,
      body: `At 0.0026 atm (below water’s ~0.0060 atm triple point), the liquid phase is bypassed: solid molecules absorb latent heat of sublimation (L_sub = 25.1 kJ/mol at −10 °C, Kirchhoff-consistent with L_f and L_v) and escape directly into gas.`,
    };
  }

  if (snapshot.transitionProcess === 'depositing') {
    return {
      headline: `Low-Pressure Deposition Plateau (T = −10.0 °C, ${(snapshot.solidFraction * 100).toFixed(0)}% solid)`,
      body: `Cooling gas at 0.0026 atm causes molecules to deposit directly onto crystalline solid lattice sites at −10.0 °C, releasing latent heat without passing through a liquid state.`,
    };
  }

  // 2. Pure Solid Phase
  if (snapshot.dominantPhase === 'solid') {
    if (tier === 'explorer') {
      return {
        headline: `Solid (${snapshot.temperatureC.toFixed(0)} °C) — Packed Close & Vibrating in Place`,
        body:
          params.thermalMode === 'heat'
            ? 'Heating is making the solid particles jiggle faster and faster in their neat crystal rows as temperature climbs toward 0 °C!'
            : 'Strong invisible attractions hold these solid particles tightly together in a fixed shape—yet every single particle still jiggles in place!',
      };
    }
    if (tier === 'discoverer') {
      return {
        headline: `Solid State (${snapshot.temperatureC.toFixed(1)} °C) — Ordered Lattice Vibrations`,
        body: `Strong intermolecular attractions lock molecules into fixed positions (~${snapshot.averageSpacingNm.toFixed(2)} nm apart). Molecules continuously vibrate around their anchors; raising temperature increases their vibration kinetic energy.`,
      };
    }
    return {
      headline: `Solid Phase (${snapshot.temperatureC.toFixed(1)} °C / ${snapshot.temperatureK.toFixed(1)} K) — Sensible Lattice Heating`,
      body: `Average kinetic energy E_k = ${snapshot.avgKineticEnergyKJPerMol.toFixed(2)} kJ/mol (non-zero lattice vibration; relative RMS speed ${snapshot.relativeRmsSpeed.toFixed(2)}×). Total thermal energy = ${snapshot.thermalEnergyKJ.toFixed(2)} kJ/mol.`,
    };
  }

  // 3. Pure Liquid Phase (with explicit Surface Evaporation below 100 °C!)
  if (snapshot.dominantPhase === 'liquid') {
    if (tier === 'explorer') {
      return {
        headline: `Liquid (${snapshot.temperatureC.toFixed(0)} °C) — Close Together & Sliding Around`,
        body:
          snapshot.evaporatingMoleculeCount > 0
            ? `Liquid particles stay close at the bottom while sliding past one another. Notice ${snapshot.evaporatingMoleculeCount} extra-fast particles near the top surface escaping into the air—that is evaporation, even below 100 °C!`
            : 'Liquid particles stay close together while slipping and tumbling around one another so the liquid can pour and take the shape of its container.',
      };
    }
    if (tier === 'discoverer') {
      return {
        headline:
          snapshot.evaporatingMoleculeCount > 0
            ? `Liquid + Surface Evaporation (${snapshot.temperatureC.toFixed(1)} °C — Below Boiling)`
            : `Liquid State (${snapshot.temperatureC.toFixed(1)} °C) — Cohesive Flowing Motion`,
        body: `Molecules remain close (~${snapshot.averageSpacingNm.toFixed(2)} nm) but overcome rigid lattice locks to slide past neighbors. ${
          snapshot.evaporatingMoleculeCount > 0
            ? `${snapshot.evaporatingMoleculeCount} higher-energy surface molecules escape into the headspace by evaporation while vapor pressure (${snapshot.vaporPressureAtm.toFixed(2)} atm) stays below 1.00 atm.`
            : 'Warming the liquid increases molecular kinetic energy and speeds up surface evaporation.'
        }`,
      };
    }
    return {
      headline: `Liquid Phase (${snapshot.temperatureC.toFixed(1)} °C) — Surface Evaporation (P_vap = ${snapshot.vaporPressureAtm.toFixed(2)} atm < 1.00 atm)`,
      body: `Sensible heating raises E_k = ${snapshot.avgKineticEnergyKJPerMol.toFixed(2)} kJ/mol while L_f (6.0 kJ/mol) remains stored in intermolecular potential energy. Surface evaporation occurs continuously below 100 °C; bulk boiling starts when P_vap reaches P_ext = 1.00 atm.`,
    };
  }

  // 4. Pure Gas Phase
  if (tier === 'explorer') {
    return {
      headline: `Gas (${snapshot.temperatureC.toFixed(0)} °C) — Spreading Far & Zipping Everywhere!`,
      body: 'Gas particles have broken free from one another and zoom across the entire container, bouncing off the walls and each other. Remember: heating makes them move faster, NOT grow bigger!',
    };
  }
  if (tier === 'discoverer') {
    return {
      headline: `Gas State (${snapshot.temperatureC.toFixed(1)} °C) — Wide Spacing & Rapid Collisions`,
      body: `With intermolecular attractions largely overcome, molecules move rapidly in straight lines throughout the entire container (~${snapshot.averageSpacingNm.toFixed(2)} nm average spacing), colliding elastically with the walls.`,
    };
  }
  return {
    headline: `Gas Phase (${snapshot.temperatureC.toFixed(1)} °C / ${snapshot.temperatureK.toFixed(1)} K) — High Kinetic & Potential Energy`,
    body: `Both fusion and vaporization latent energies (${snapshot.latentPotentialKJ.toFixed(1)} kJ/mol) are stored as intermolecular separation (~${snapshot.averageSpacingNm.toFixed(2)} nm). Sensible heating raises E_k = ${snapshot.avgKineticEnergyKJPerMol.toFixed(2)} kJ/mol and RMS speed (${snapshot.relativeRmsSpeed.toFixed(2)}×) while molecule diameter stays constant.`,
  };
}
