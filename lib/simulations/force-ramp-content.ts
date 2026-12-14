/**
 * Genustride Learn — Age-Tiered Curriculum & Guided Workflow Content
 * for the Force & Ramp Friction Interactive Simulation.
 *
 * Aligns directly with `LAUNCH_AGE_GROUPS` (Explorer 8–10, Discoverer 11–13,
 * Innovator 14–16) and the `physics:force` topic scaffold without duplicating
 * canonical taxonomy definitions.
 */

import type {AgeGroupId} from '@/lib/learning-taxonomy';
import {
  getSurfacePreset,
  type ForceRampMotionState,
  type ForceRampParams,
  type ForceRampPhysicsSnapshot,
} from './force-ramp-physics';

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

export interface SimulationChallengeSpec {
  readonly title: string;
  readonly goal: string;
  readonly hint: string;
  readonly checkCompleted: (
    params: ForceRampParams,
    snapshot: ForceRampPhysicsSnapshot,
    motion: ForceRampMotionState
  ) => {
    readonly completed: boolean;
    readonly progressMessage: string;
  };
}

export interface AgeTieredForceRampGuide {
  readonly ageGroup: AgeGroupId;
  readonly labSubtitle: string;
  readonly introduction: string;
  readonly learningObjectives: readonly string[];
  readonly defaultParams: ForceRampParams;
  readonly prediction: {
    readonly prompt: string;
    readonly options: readonly SimulationPredictionOption[];
  };
  readonly challenge: SimulationChallengeSpec;
  readonly knowledgeChecks: readonly SimulationKnowledgeCheck[];
}

export const FORCE_RAMP_TIER_GUIDES: Record<
  AgeGroupId,
  AgeTieredForceRampGuide
> = {
  explorer: {
    ageGroup: 'explorer',
    labSubtitle: 'Pushes, Pulls, Gravity & Rough vs. Smooth Surfaces',
    introduction:
      'Place a block on a tilted ramp and watch gravity pull it downward while the surface rubs against it to slow it down. Tilt the ramp steeper or switch between smooth ice and a rough grip surface to see what makes objects stay still or slide!',
    learningObjectives: [
      'See how gravity pulls objects down a sloped ramp.',
      'Compare how smooth surfaces let blocks slide easily while rough surfaces hold them back with friction.',
      'Observe when the pull down the ramp beats friction so the block starts sliding.',
    ],
    defaultParams: {
      angleDeg: 20,
      massKg: 2.0,
      surfaceId: 'dry-wood',
      muStatic: 0.45,
      muKinetic: 0.35,
      initialPositionM: 0.5,
      gravityMs2: 9.81,
    },
    prediction: {
      prompt:
        'Before pressing Play: The block is resting on a gentle 20° wooden ramp. If you switch the ramp to Very Smooth Ice (keeping the same tilt), what do you think will happen?',
      options: [
        {
          id: 'exp-pred-slide',
          label: 'It will slide down quickly because smooth ice has very little friction.',
          isScientificallyAccurate: true,
          feedback:
            'Spot on! Smooth ice has almost no rubbing grip (friction), so gravity easily pulls the block down the slope.',
        },
        {
          id: 'exp-pred-stuck',
          label: 'It will stay stuck because the ramp tilt did not change.',
          isScientificallyAccurate: false,
          feedback:
            'Try it! Even at the same gentle tilt, switching from medium wood to smooth ice removes most of the friction holding the block back.',
        },
        {
          id: 'exp-pred-uphill',
          label: 'It will slide upward toward the top of the ramp.',
          isScientificallyAccurate: false,
          feedback:
            'Gravity always pulls downward, never uphill. Friction can only resist sliding—it never pushes a resting block uphill.',
        },
      ],
    },
    challenge: {
      title: 'Mini-Investigation: Beat Friction on a Rough Ramp',
      goal: 'Choose the "Rough Grip Surface" (Rubber on Rough Mat), then tilt the ramp steep enough so the block breaks free and starts sliding down.',
      hint: 'Rough surfaces grip tightly! Try tilting the ramp past 38° and press Play.',
      checkCompleted: (params, snapshot, motion) => {
        if (params.surfaceId !== 'rubber-asphalt') {
          return {
            completed: false,
            progressMessage:
              'Step 1: Select "Rough Grip Surface" from the surface choices.',
          };
        }
        if (!snapshot.willBreakAwayFromRest && !motion.hasStartedMoving) {
          return {
            completed: false,
            progressMessage: `Step 2: Tilt the ramp steeper (currently ${params.angleDeg}°). The rough grip is still holding the block still!`,
          };
        }
        if (!motion.hasStartedMoving) {
          return {
            completed: false,
            progressMessage:
              'Great angle! Press Play to watch the block break free and slide down.',
          };
        }
        return {
          completed: true,
          progressMessage:
            'Challenge complete! At this steep tilt, the downhill pull of gravity overcomes the rough surface grip.',
        };
      },
    },
    knowledgeChecks: [
      {
        id: 'exp-kc-1',
        question:
          'Why does a heavy wooden block stay completely still on a gently tilted rough ramp?',
        options: [
          {
            id: 'a',
            label: 'Gravity stops working on rough ramps.',
            isCorrect: false,
          },
          {
            id: 'b',
            label: 'Friction between the block and ramp pulls backward just as strongly as gravity pulls down the ramp.',
            isCorrect: true,
          },
          {
            id: 'c',
            label: 'The air pushes the block up the hill.',
            isCorrect: false,
          },
        ],
        explanation:
          'Gravity is still pulling the block, but the rubbing grip of friction pushes back up the ramp with an equal force so the pulls balance out.',
      },
      {
        id: 'exp-kc-2',
        question:
          'Which change will make a sliding block speed up faster down the ramp?',
        options: [
          {
            id: 'a',
            label: 'Making the ramp steeper or switching to a smoother surface.',
            isCorrect: true,
          },
          {
            id: 'b',
            label: 'Making the ramp flatter and rougher.',
            isCorrect: false,
          },
          {
            id: 'c',
            label: 'Laying the ramp completely flat at 0°.',
            isCorrect: false,
          },
        ],
        explanation:
          'A steeper ramp increases the downhill pull of gravity, and a smoother surface reduces friction—both help the block slide faster.',
      },
    ],
  },

  discoverer: {
    ageGroup: 'discoverer',
    labSubtitle: 'Balanced vs. Unbalanced Forces, Net Force & Acceleration',
    introduction:
      'Test how ramp angle, mass, and surface friction combine to determine net force (F_net). Compare balanced forces (zero acceleration) with unbalanced forces (a = F_net / m), and run a fair test by changing one variable at a time.',
    learningObjectives: [
      'Distinguish balanced forces (F_net = 0 N, no acceleration) from unbalanced forces (F_net > 0 N).',
      'Observe how changing ramp angle alters both the downhill pull and the surface pressing force.',
      'Run a fair test on object mass to see how mass affects force sizes versus sliding acceleration.',
    ],
    defaultParams: {
      angleDeg: 28,
      massKg: 4.0,
      surfaceId: 'dry-wood',
      muStatic: 0.45,
      muKinetic: 0.35,
      initialPositionM: 0.5,
      gravityMs2: 9.81,
    },
    prediction: {
      prompt:
        'Fair-Test Prediction: Suppose a 4 kg dry wood block slides down a 28° ramp. If you double its mass to 8 kg (keeping angle and surface identical), what happens to its acceleration down the ramp?',
      options: [
        {
          id: 'disc-pred-same',
          label: 'Acceleration stays the same because both gravity pull and friction double along with mass.',
          isScientificallyAccurate: true,
          feedback:
            'Correct! Doubling mass doubles both the downhill gravity pull and friction (doubling F_net), and since a = F_net / m, dividing double the net force by double the mass gives the exact same acceleration.',
        },
        {
          id: 'disc-pred-double',
          label: 'Acceleration doubles because heavier objects always fall and slide twice as fast.',
          isScientificallyAccurate: false,
          feedback:
            'A very common intuition—test it in the simulator! Heavier mass doubles the force pulling downhill, but it also doubles inertia (resistance to accelerating) and friction, so acceleration stays unchanged.',
        },
        {
          id: 'disc-pred-half',
          label: 'Acceleration drops in half because heavier objects are harder to push.',
          isScientificallyAccurate: false,
          feedback:
            'If a fixed external push stayed constant, doubling mass would halve acceleration. Here, gravity itself pulls twice as hard on twice the mass!',
        },
      ],
    },
    challenge: {
      title: 'Fair-Test Challenge: Find the Tipping Point on Dry Wood',
      goal: 'Keep "Dry Wood on Wood" selected, set Mass to 8.0 kg, and find a ramp angle between 25° and 30° where Net Force becomes positive and the block slides to the bottom.',
      hint: 'Check when the downhill gravity pull exceeds the maximum static friction force—around 25° for dry wood!',
      checkCompleted: (params, snapshot, motion) => {
        if (params.surfaceId !== 'dry-wood') {
          return {
            completed: false,
            progressMessage: 'Select "Dry Wood on Wood" to keep the surface constant.',
          };
        }
        if (Math.abs(params.massKg - 8.0) > 0.25) {
          return {
            completed: false,
            progressMessage: `Set Object Mass to 8.0 kg (currently ${params.massKg.toFixed(1)} kg).`,
          };
        }
        if (params.angleDeg < 25 || params.angleDeg > 30) {
          return {
            completed: false,
            progressMessage: `Set Ramp Angle between 25° and 30° (currently ${params.angleDeg}°).`,
          };
        }
        if (!motion.reachedBottom) {
          return {
            completed: false,
            progressMessage: `Unbalanced! F_net = ${snapshot.netForceN.toFixed(1)} N. Press Play and let the block reach the 10 m mark.`,
          };
        }
        const slidingAccel =
          (snapshot.gravityParallelN - snapshot.kineticFrictionN) /
          params.massKg;
        return {
          completed: true,
          progressMessage: `Fair test verified! At ${params.angleDeg}° with 8.0 kg, sliding acceleration is ${slidingAccel.toFixed(2)} m/s²—identical to a 4.0 kg block at the same angle.`,
        };
      },
    },
    knowledgeChecks: [
      {
        id: 'disc-kc-1',
        question:
          'When a 5 kg block rests motionless on a 15° ramp with downhill gravity pull = 12.7 N, how large is the friction force acting on it right now?',
        options: [
          {id: 'a', label: '0 N because it is not moving.', isCorrect: false},
          {
            id: 'b',
            label: '12.7 N pointing up the ramp, balancing the downhill pull.',
            isCorrect: true,
          },
          {
            id: 'c',
            label: 'Greater than 12.7 N so it pushes the block uphill.',
            isCorrect: false,
          },
        ],
        explanation:
          'Because the block is at rest (zero acceleration), forces must balance: static friction matches the 12.7 N downhill pull exactly.',
      },
      {
        id: 'disc-kc-2',
        question:
          'If you lower the ramp angle while the block is already sliding downhill so that friction becomes larger than the downhill gravity pull, what happens?',
        options: [
          {
            id: 'a',
            label: 'Net force points uphill, so the block decelerates smoothly to a stop.',
            isCorrect: true,
          },
          {
            id: 'b',
            label: 'The block instantly teleports to a stop.',
            isCorrect: false,
          },
          {
            id: 'c',
            label: 'The block reverses direction and speeds up uphill.',
            isCorrect: false,
          },
        ],
        explanation:
          'Opposing net force causes negative acceleration (deceleration) until velocity reaches 0 m/s, where static friction holds the block at rest.',
      },
    ],
  },

  innovator: {
    ageGroup: 'innovator',
    labSubtitle:
      'Vector Force Decomposition, Static vs. Kinetic Friction & Newton’s Second Law',
    introduction:
      'Decompose gravitational weight (F_g = mg) into parallel (mg·sin θ) and normal (N = mg·cos θ) components. Compare static breakaway (tan θ_c = μ_s) against kinetic sliding acceleration a = g(sin θ − μ_k cos θ) across surfaces and planetary gravity fields.',
    learningObjectives: [
      'Resolve weight into orthogonal inclined-plane components: F∥ = mg·sin θ and N = mg·cos θ.',
      'Distinguish the static friction ceiling (f_s ≤ μ_s·N) from kinetic friction during motion (f_k = μ_k·N).',
      'Verify why critical slip angle θ_c = arctan(μ_s) is independent of both mass m and gravitational acceleration g.',
    ],
    defaultParams: {
      angleDeg: 32,
      massKg: 5.0,
      surfaceId: 'custom',
      muStatic: 0.5,
      muKinetic: 0.35,
      initialPositionM: 0.0,
      gravityMs2: 9.81,
    },
    prediction: {
      prompt:
        'Quantitative Prediction: If you move this exact ramp experiment from Earth (g = 9.81 m/s²) to the Moon (g = 1.62 m/s²) with μ_s = 0.50, how does the critical slip angle θ_c change?',
      options: [
        {
          id: 'inn-pred-same',
          label: 'θ_c stays identical (~26.6°), because g cancels out in mg·sin θ_c = μ_s·mg·cos θ_c.',
          isScientificallyAccurate: true,
          feedback:
            'Exact! Both F∥ = mg·sin θ and f_s,max = μ_s·mg·cos θ scale linearly with m·g, so tan(θ_c) = μ_s regardless of planet—though once sliding begins, acceleration a = g(sin θ − μ_k cos θ) is ~6× smaller on the Moon.',
        },
        {
          id: 'inn-pred-larger',
          label: 'θ_c becomes much steeper on the Moon because gravity is weaker.',
          isScientificallyAccurate: false,
          feedback:
            'Weaker gravity lowers the downhill pull, but it lowers the normal force N = mg·cos θ and maximum static friction by the exact same factor! Test Earth vs. Moon in the simulator.',
        },
        {
          id: 'inn-pred-smaller',
          label: 'θ_c drops close to 0° because there is almost no normal force on the Moon.',
          isScientificallyAccurate: false,
          feedback:
            'Normal force and parallel weight both scale with g, leaving their ratio tan(θ) = F∥ / N completely unchanged.',
        },
      ],
    },
    challenge: {
      title: 'Quantitative Investigation: Verify tan(θ_c) = μ_s on Another World',
      goal: 'Switch Gravity to Moon (1.62 m/s²), set Custom Friction μ_s = 0.50 (θ_c ≈ 26.6°), tilt to 27°–35° so the block breaks away, and run the slide to inspect lunar acceleration.',
      hint: 'Notice how θ_c remains 26.6° on the Moon, while a = g(sin θ − μ_k cos θ) drops dramatically compared to Earth.',
      checkCompleted: (params, snapshot, motion) => {
        if (Math.abs(params.gravityMs2 - 1.62) > 0.15) {
          return {
            completed: false,
            progressMessage: 'Select Moon gravity (1.62 m/s²) in the Gravity control.',
          };
        }
        if (Math.abs(params.muStatic - 0.5) > 0.03) {
          return {
            completed: false,
            progressMessage: `Set Static Friction μ_s = 0.50 (currently ${params.muStatic.toFixed(2)}).`,
          };
        }
        if (params.angleDeg < 27 || params.angleDeg > 35) {
          return {
            completed: false,
            progressMessage: `Set Ramp Angle between 27° and 35° (just above θ_c = ${snapshot.criticalSlipAngleDeg.toFixed(1)}°).`,
          };
        }
        if (!motion.hasStartedMoving) {
          return {
            completed: false,
            progressMessage:
              'Parameters locked! Press Play to observe lunar sliding acceleration.',
          };
        }
        const slidingAccel =
          (snapshot.gravityParallelN - snapshot.kineticFrictionN) /
          params.massKg;
        return {
          completed: true,
          progressMessage: `Verified! Even on the Moon (g = 1.62 m/s²), breakaway still occurs above θ_c = ${snapshot.criticalSlipAngleDeg.toFixed(1)}°, producing sliding acceleration a = ${slidingAccel.toFixed(2)} m/s².`,
        };
      },
    },
    knowledgeChecks: [
      {
        id: 'inn-kc-1',
        question:
          'Why does a block suddenly jump into acceleration as soon as the ramp angle passes θ_c = arctan(μ_s) when μ_k < μ_s?',
        options: [
          {
            id: 'a',
            label: 'Once static grip breaks, friction drops from μ_s·N down to the smaller kinetic value μ_k·N, creating an immediate positive net force.',
            isCorrect: true,
          },
          {
            id: 'b',
            label: 'Normal force drops to zero as soon as motion begins.',
            isCorrect: false,
          },
          {
            id: 'c',
            label: 'Mass decreases slightly once the block starts moving.',
            isCorrect: false,
          },
        ],
        explanation:
          'At θ slightly above θ_c, F∥ ≈ μ_s·N. The instant sliding starts, resisting friction drops to f_k = μ_k·N, yielding an abrupt net force F_net = (μ_s − μ_k)·N > 0.',
      },
      {
        id: 'inn-kc-2',
        question:
          'For a block sliding down an inclined plane with angle θ, which expression correctly gives its acceleration along the ramp?',
        options: [
          {
            id: 'a',
            label: 'a = g · (sin θ − μ_k · cos θ)',
            isCorrect: true,
          },
          {
            id: 'b',
            label: 'a = m · g · (sin θ − μ_k · cos θ)',
            isCorrect: false,
          },
          {
            id: 'c',
            label: 'a = g · (cos θ − μ_k · sin θ)',
            isCorrect: false,
          },
        ],
        explanation:
          'From Newton’s Second Law, m·a = mg·sin θ − μ_k·mg·cos θ. Dividing both sides by mass m cancels m and gives a = g(sin θ − μ_k cos θ).',
      },
    ],
  },
};

/**
 * Generates an age-appropriate, physically accurate explanation of the
 * exact current simulation state so learners immediately connect what they
 * see on screen to the underlying mechanism.
 */
export function generateDynamicExplanation(
  tier: AgeGroupId,
  params: ForceRampParams,
  snapshot: ForceRampPhysicsSnapshot,
  motion: ForceRampMotionState
): {
  readonly headline: string;
  readonly body: string;
} {
  const surface = getSurfacePreset(params.surfaceId);

  if (snapshot.regime === 'reached-bottom') {
    if (tier === 'explorer') {
      return {
        headline: 'The block reached the bottom of the ramp!',
        body: `Gravity pulled the block all the way down the ${params.angleDeg}° ${surface.explorerLabel.toLowerCase()} ramp in ${motion.elapsedSec.toFixed(2)} seconds. Press Reset to try a new angle or a rougher surface.`,
      };
    }
    if (tier === 'discoverer') {
      return {
        headline: `Slide complete in ${motion.elapsedSec.toFixed(2)} s`,
        body: `An unbalanced downhill net force accelerated the ${params.massKg.toFixed(1)} kg block to ${motion.velocityMs.toFixed(2)} m/s at the bottom of the ramp. Reset to compare with another mass or surface.`,
      };
    }
    return {
      headline: `Terminal ramp arrival at t = ${motion.elapsedSec.toFixed(2)} s (v = ${motion.velocityMs.toFixed(2)} m/s)`,
      body: `Across ${(10 - params.initialPositionM).toFixed(1)} m of travel, constant kinetic acceleration matched theoretical kinematics${snapshot.theoreticalTimeToBottomSec !== null ? ` (t_theory = ${snapshot.theoreticalTimeToBottomSec.toFixed(2)} s)` : ''}.`,
    };
  }

  if (snapshot.regime === 'flat-at-rest') {
    if (tier === 'explorer') {
      return {
        headline: 'Flat ramp — no downhill pull yet',
        body: 'Because the ramp is completely flat (0°), gravity pulls straight down into the table and the table pushes straight back up. Tilt the ramp upward to give gravity a downhill direction!',
      };
    }
    if (tier === 'discoverer') {
      return {
        headline: 'Balanced vertical forces on a level surface (0°)',
        body: `Weight (${snapshot.weightN.toFixed(1)} N) and Normal Force (${snapshot.normalForceN.toFixed(1)} N) cancel vertically. With 0 N pulling sideways, friction is 0 N and F_net = 0 N.`,
      };
    }
    return {
      headline: 'Zero parallel component (θ = 0° → F∥ = 0 N)',
      body: `At θ = 0°, sin(0°) = 0 and cos(0°) = 1, so N = mg = ${snapshot.normalForceN.toFixed(2)} N, F∥ = 0 N, f_s = 0 N, and a = 0 m/s².`,
    };
  }

  if (snapshot.regime === 'resting-static') {
    if (tier === 'explorer') {
      return {
        headline: 'Balanced! Friction is holding the block still',
        body: `Even though gravity is pulling down the ${params.angleDeg}° ramp, the ${surface.explorerLabel.toLowerCase()} surface grips the block equally hard in the opposite direction. Tilt the ramp steeper or pick a smoother surface to make it slide!`,
      };
    }
    if (tier === 'discoverer') {
      return {
        headline: 'Balanced forces — Static friction prevents sliding',
        body: `Downhill gravity (${snapshot.gravityParallelN.toFixed(1)} N) is weaker than the surface’s maximum grip (${snapshot.maxStaticFrictionN.toFixed(1)} N). Static friction matches the pull at ${snapshot.activeFrictionN.toFixed(1)} N, so F_net = 0 N and the block stays at rest.`,
      };
    }
    return {
      headline: `Static equilibrium: F∥ (${snapshot.gravityParallelN.toFixed(2)} N) ≤ f_s,max (${snapshot.maxStaticFrictionN.toFixed(2)} N)`,
      body: `Because θ (${params.angleDeg}°) ≤ θ_c (${snapshot.criticalSlipAngleDeg.toFixed(1)}°), actual static friction self-adjusts to f_s = F∥ = ${snapshot.activeFrictionN.toFixed(2)} N, maintaining ΣF∥ = 0 N and a = 0 m/s².`,
    };
  }

  if (snapshot.regime === 'sliding-decelerating') {
    if (tier === 'explorer') {
      return {
        headline: 'Friction is winning — the block is slowing down!',
        body: 'Because the ramp is now gentler or rougher while the block is sliding, friction pulls backward harder than gravity pulls forward, slowing the block toward a stop.',
      };
    }
    if (tier === 'discoverer') {
      return {
        headline: `Decelerating: Friction (${snapshot.activeFrictionN.toFixed(1)} N) > Downhill Pull (${snapshot.gravityParallelN.toFixed(1)} N)`,
        body: `Net force points up the ramp (${snapshot.netForceN.toFixed(1)} N), causing negative acceleration (${snapshot.accelerationMs2.toFixed(2)} m/s²) until velocity drops to 0 m/s.`,
      };
    }
    return {
      headline: `Kinetic deceleration (a = ${snapshot.accelerationMs2.toFixed(2)} m/s²)`,
      body: `While v > 0, kinetic friction f_k = μ_k·N = ${snapshot.kineticFrictionN.toFixed(2)} N exceeds F∥ = ${snapshot.gravityParallelN.toFixed(2)} N, yielding F_net = ${snapshot.netForceN.toFixed(2)} N until motion halts.`,
    };
  }

  if (snapshot.regime === 'sliding-constant') {
    if (tier === 'explorer') {
      return {
        headline: 'Balanced while moving — gliding at a steady speed!',
        body: 'The downhill pull and friction match right now, so the moving block keeps gliding steadily without speeding up or slowing down.',
      };
    }
    if (tier === 'discoverer') {
      return {
        headline: 'Balanced kinetic forces: F_net = 0.0 N (Constant Velocity)',
        body: `Downhill pull (${snapshot.gravityParallelN.toFixed(1)} N) equals sliding friction (${snapshot.activeFrictionN.toFixed(1)} N), so a = 0.00 m/s² and the block continues moving at a steady ${motion.velocityMs.toFixed(2)} m/s.`,
      };
    }
    return {
      headline: `Dynamic equilibrium (F∥ = f_k → a = 0.00 m/s², v = ${motion.velocityMs.toFixed(2)} m/s)`,
      body: `With ΣF∥ = ${snapshot.gravityParallelN.toFixed(2)} N − ${snapshot.kineticFrictionN.toFixed(2)} N = 0.00 N, Newton’s First Law maintains constant velocity down the plane.`,
    };
  }

  // Sliding & accelerating (or ready to accelerate on Play)
  if (tier === 'explorer') {
    return {
      headline: motion.velocityMs > 0
        ? 'Unbalanced! Gravity is pulling the block faster down the ramp'
        : 'Ready to slide! Downhill gravity is stronger than friction',
      body: `On this ${params.angleDeg}° ${surface.explorerLabel.toLowerCase()} ramp, gravity pulls harder downhill than friction can hold back—so the block speeds up as it glides down.`,
    };
  }
  if (tier === 'discoverer') {
    return {
      headline: `Unbalanced forces: F_net = ${snapshot.netForceN.toFixed(1)} N downhill`,
      body: `Downhill gravity (${snapshot.gravityParallelN.toFixed(1)} N) beats sliding friction (${snapshot.activeFrictionN.toFixed(1)} N), producing an acceleration of a = F_net / m = ${snapshot.accelerationMs2.toFixed(2)} m/s².`,
    };
  }
  return {
    headline: `Kinetic acceleration: a = g(sin θ − μ_k cos θ) = ${snapshot.accelerationMs2.toFixed(2)} m/s²`,
    body: `With θ (${params.angleDeg}°) > θ_c (${snapshot.criticalSlipAngleDeg.toFixed(1)}°), F∥ = ${snapshot.gravityParallelN.toFixed(2)} N overcomes f_k = ${snapshot.kineticFrictionN.toFixed(2)} N, giving ΣF∥ = ${snapshot.netForceN.toFixed(2)} N on m = ${params.massKg.toFixed(1)} kg.`,
  };
}
