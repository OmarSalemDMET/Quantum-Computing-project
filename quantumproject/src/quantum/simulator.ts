/* ========================================
   LINEAR OPTICS QUANTUM SIMULATOR
   ======================================== */

import type { CircuitState, Complex, FockState, SimulationResult, WalkDistribution1D, WalkDistribution2D } from '../types';
import {
  complex, cMul, cAdd, cScale, cAbsSq, cExpI, ZERO, ONE,
  type Matrix, eye, matMul, embed2x2, embed1x1,
  submatrix, permanent, factorial, fockToModeIndices,
  generateFockStates, fockToString,
} from './math';
import type { ParticleStatistics } from './states';

// -------- Component Unitaries --------

/**
 * Beam Splitter unitary (Rx convention, Perceval default).
 * U_BS(θ) = [[cos(θ/2), i·sin(θ/2)],
 *            [i·sin(θ/2), cos(θ/2)]]
 */
export function beamSplitterMatrix(theta: number = Math.PI / 2): Matrix {
  const cosT = Math.cos(theta / 2);
  const sinT = Math.sin(theta / 2);
  return [
    [complex(cosT, 0), complex(0, sinT)],
    [complex(0, sinT), complex(cosT, 0)],
  ];
}

/**
 * Phase Shifter unitary.
 * U_PS(φ) = [[e^(iφ)]]
 */
export function phaseShifterValue(phi: number): Complex {
  return cExpI(phi);
}

// -------- Circuit Unitary Construction --------

/**
 * Build the full m×m unitary matrix from a circuit description.
 * Components are applied left-to-right (ordered by step).
 */
export function buildCircuitUnitary(circuit: CircuitState): Matrix {
  const m = circuit.numModes;
  let U = eye(m);

  // Sort components by step (left to right)
  const sorted = [...circuit.components].sort((a, b) => a.step - b.step);

  for (const comp of sorted) {
    let compMatrix: Matrix;
    switch (comp.type) {
      case 'BS': {
        const theta = comp.params.theta ?? Math.PI / 2;
        const bs2x2 = beamSplitterMatrix(theta);
        compMatrix = embed2x2(bs2x2, comp.mode, m);
        break;
      }
      case 'PS': {
        const phi = comp.params.phi ?? 0;
        const phase = phaseShifterValue(phi);
        compMatrix = embed1x1(phase, comp.mode, m);
        break;
      }
      case 'PERM': {
        // Swap modes mode and mode+1
        const permMat: Matrix = [
          [ZERO, ONE],
          [ONE, ZERO],
        ];
        compMatrix = embed2x2(permMat, comp.mode, m);
        break;
      }
      default:
        compMatrix = eye(m);
    }
    U = matMul(compMatrix, U);
  }

  return U;
}

// -------- Fock State Probability Calculation --------

/**
 * Calculate the probability of transitioning from input Fock state to output Fock state
 * through a unitary U.
 *
 * P(output|input) = |perm(U_sub)|² / (s1!...sm! * t1!...tm!)
 *
 * where U_sub is the submatrix of U with rows repeated according to output
 * and columns repeated according to input.
 */
export function transitionProbability(
  U: Matrix,
  inputState: FockState,
  outputState: FockState
): number {
  const inputIndices = fockToModeIndices(inputState);
  const outputIndices = fockToModeIndices(outputState);

  if (inputIndices.length !== outputIndices.length) return 0;
  if (inputIndices.length === 0) return 1;

  const sub = submatrix(U, outputIndices, inputIndices);
  const perm = permanent(sub);
  const prob = cAbsSq(perm);

  // Normalization: divide by product of factorials
  let normInput = 1;
  let normOutput = 1;
  for (const n of inputState) normInput *= factorial(n);
  for (const n of outputState) normOutput *= factorial(n);

  return prob / (normInput * normOutput);
}

/**
 * Calculate the transition amplitude from input Fock state to output Fock state.
 */
export function transitionAmplitude(
  U: Matrix,
  inputState: FockState,
  outputState: FockState
): Complex {
  const inputIndices = fockToModeIndices(inputState);
  const outputIndices = fockToModeIndices(outputState);

  if (inputIndices.length !== outputIndices.length) return ZERO;
  if (inputIndices.length === 0) return ONE;

  const sub = submatrix(U, outputIndices, inputIndices);
  const perm = permanent(sub);

  // Normalization
  let normInput = 1;
  let normOutput = 1;
  for (const n of inputState) normInput *= factorial(n);
  for (const n of outputState) normOutput *= factorial(n);

  const normFactor = 1 / Math.sqrt(normInput * normOutput);
  return cScale(perm, normFactor);
}

/**
 * Calculate the full output probability distribution for a given input Fock state.
 */
export function simulateFockState(
  U: Matrix,
  inputState: FockState
): Map<string, number> {
  const numPhotons = inputState.reduce((a, b) => a + b, 0);
  const numModes = inputState.length;
  const outputStates = generateFockStates(numPhotons, numModes);

  const distribution = new Map<string, number>();

  for (const outState of outputStates) {
    const prob = transitionProbability(U, inputState, outState);
    if (prob > 1e-12) {
      distribution.set(fockToString(outState), prob);
    }
  }

  return distribution;
}

/**
 * Simulate two distinguishable photons with bosonic or fermionic statistics.
 * 
 * For the bosonic/fermionic quantum walk, we use distinguishable photons
 * with the following entangled input states:
 * - Bosonic:   (|mode1⟩⊗|mode2⟩ + |mode2⟩⊗|mode1⟩) / √2
 * - Fermionic: (|mode1⟩⊗|mode2⟩ - |mode2⟩⊗|mode1⟩) / √2
 *
 * The output probability for detecting one photon in mode i and another in mode j:
 * - Bosonic:   P(i,j) = |U_i,mode1 * U_j,mode2 + U_i,mode2 * U_j,mode1|²/2
 * - Fermionic: P(i,j) = |U_i,mode1 * U_j,mode2 - U_i,mode2 * U_j,mode1|²/2
 *
 * For i=j (bunching):
 * - Bosonic:   P(i,i) = |U_i,mode1 * U_i,mode2 + U_i,mode2 * U_i,mode1|²/2 = 2|U_i,mode1 * U_i,mode2|²
 * - Fermionic: P(i,i) = 0 (anti-bunching, Pauli exclusion analogy)
 */
export function simulateEntangledTwoPhoton(
  U: Matrix,
  mode1: number,
  mode2: number,
  statistics: ParticleStatistics
): Map<string, number> {
  const m = U.length;
  const sign = statistics === 'fermionic' ? -1 : 1;
  const distribution = new Map<string, number>();

  // Generate all two-photon output states
  for (let i = 0; i < m; i++) {
    for (let j = i; j < m; j++) {
      // Amplitude: (U[i][mode1]*U[j][mode2] ± U[i][mode2]*U[j][mode1]) / sqrt(2)
      const amp1 = cMul(U[i][mode1], U[j][mode2]);
      const amp2 = cMul(U[i][mode2], U[j][mode1]);
      const totalAmp = cScale(cAdd(amp1, cScale(amp2, sign)), 1 / Math.sqrt(2));
      let prob = cAbsSq(totalAmp);

      if (i !== j) {
        // Also compute (j, i) which by symmetry gives the same probability
        // but we also need the j,i amplitude for the full distribution
        const amp1b = cMul(U[j][mode1], U[i][mode2]);
        const amp2b = cMul(U[j][mode2], U[i][mode1]);
        const totalAmpB = cScale(cAdd(amp1b, cScale(amp2b, sign)), 1 / Math.sqrt(2));
        const probB = cAbsSq(totalAmpB);
        prob = prob + probB;
      }

      if (prob > 1e-12) {
        const outState = new Array(m).fill(0);
        if (i === j) {
          outState[i] = 2;
        } else {
          outState[i] = 1;
          outState[j] = 1;
        }
        distribution.set(fockToString(outState), prob);
      }
    }
  }

  return distribution;
}

// -------- High-level simulation --------

/**
 * Run a full simulation for a circuit with a given input configuration.
 */
export function runSimulation(
  circuit: CircuitState,
  inputState: FockState,
  statistics: ParticleStatistics | null,
  mode1?: number,
  mode2?: number,
  modeToWalkPos?: Record<number, number>
): SimulationResult {
  const startTime = performance.now();

  const U = buildCircuitUnitary(circuit);
  const numPhotons = inputState.reduce((a, b) => a + b, 0);

  let rawDistribution: Map<string, number>;

  if (statistics && mode1 !== undefined && mode2 !== undefined) {
    // Entangled two-photon simulation (bosonic/fermionic)
    rawDistribution = simulateEntangledTwoPhoton(U, mode1, mode2, statistics);
  } else {
    // Standard Fock state simulation
    rawDistribution = simulateFockState(U, inputState);
  }

  const result: SimulationResult = {
    rawDistribution: { states: rawDistribution },
    unitaryMatrix: U,
    computeTimeMs: performance.now() - startTime,
  };

  // Build walk distributions if mapping is provided
  if (modeToWalkPos) {
    if (numPhotons === 1) {
      result.walkDistribution1D = buildWalkDistribution1D(rawDistribution, modeToWalkPos);
    } else if (numPhotons === 2) {
      result.walkDistribution2D = buildWalkDistribution2D(rawDistribution, modeToWalkPos, circuit.numModes);
    }
  }

  return result;
}

/**
 * Build a 1D walk distribution from output probabilities.
 */
function buildWalkDistribution1D(
  dist: Map<string, number>,
  modeToWalkPos: Record<number, number>
): WalkDistribution1D {
  const walkProbs = new Map<number, number>();

  for (const [stateStr, prob] of dist.entries()) {
    const state = stateStr.replace(/[|>]/g, '').split(',').map(Number);
    for (let mode = 0; mode < state.length; mode++) {
      if (state[mode] > 0 && modeToWalkPos[mode] !== undefined) {
        const pos = modeToWalkPos[mode];
        walkProbs.set(pos, (walkProbs.get(pos) || 0) + prob);
      }
    }
  }

  const positions = Array.from(walkProbs.keys()).sort((a, b) => a - b);
  const probabilities = positions.map((p) => walkProbs.get(p) || 0);

  return { positions, probabilities };
}

/**
 * Build a 2D walk distribution (correlation matrix) from output probabilities.
 */
function buildWalkDistribution2D(
  dist: Map<string, number>,
  modeToWalkPos: Record<number, number>,
  _numModes: number
): WalkDistribution2D {
  // Get all unique walk positions
  const allPositions = new Set<number>();
  for (const pos of Object.values(modeToWalkPos)) {
    allPositions.add(pos);
  }
  const positions = Array.from(allPositions).sort((a, b) => a - b);
  const posIdx = new Map<number, number>();
  positions.forEach((p, i) => posIdx.set(p, i));

  const n = positions.length;
  const probMatrix: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));

  for (const [stateStr, prob] of dist.entries()) {
    const state = stateStr.replace(/[|>]/g, '').split(',').map(Number);
    const modes = fockToModeIndices(state);

    if (modes.length === 2) {
      const pos1 = modeToWalkPos[modes[0]];
      const pos2 = modeToWalkPos[modes[1]];
      if (pos1 !== undefined && pos2 !== undefined) {
        const i = posIdx.get(pos1)!;
        const j = posIdx.get(pos2)!;
        probMatrix[i][j] += prob;
      }
    }
  }

  return { positions, probabilities: probMatrix };
}

