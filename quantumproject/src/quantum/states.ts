/* ========================================
   QUANTUM STATE REPRESENTATIONS
   ======================================== */

import type { Complex, FockState } from '../types';
import { cAdd, cScale, cAbsSq, ZERO } from './math';

/**
 * A StateVector represents a superposition of Fock states:
 *   |ψ⟩ = Σ cᵢ |sᵢ⟩
 */
export interface StateVectorEntry {
  state: FockState;
  amplitude: Complex;
}

export class QuantumStateVector {
  entries: StateVectorEntry[];
  numModes: number;

  constructor(numModes: number) {
    this.entries = [];
    this.numModes = numModes;
  }

  /** Add a term to the superposition */
  addTerm(state: FockState, amplitude: Complex) {
    // Check if this state already exists
    const existing = this.entries.find(
      (e) => e.state.length === state.length && e.state.every((v, i) => v === state[i])
    );
    if (existing) {
      existing.amplitude = cAdd(existing.amplitude, amplitude);
    } else {
      this.entries.push({ state: [...state], amplitude });
    }
  }

  /** Create a simple Fock state |n1, n2, ..., nm⟩ */
  static fromFock(state: FockState): QuantumStateVector {
    const sv = new QuantumStateVector(state.length);
    sv.addTerm(state, [1, 0]);
    return sv;
  }

  /** Create a bosonic entangled state |{1},{2}⟩ + |{2},{1}⟩ (unnormalized) */
  static bosonicEntangled(numModes: number, mode1: number, mode2: number): QuantumStateVector {
    const sv = new QuantumStateVector(numModes);
    // |..., 1_mode1, ..., 1_mode2, ...⟩ with distinguishable photons
    // In the bosonic case, the state is symmetric
    const state1 = new Array(numModes).fill(0);
    state1[mode1] = 1;
    state1[mode2] = 1;
    sv.addTerm(state1, [1, 0]);
    return sv;
  }

  /** Get the total number of photons */
  totalPhotons(): number {
    if (this.entries.length === 0) return 0;
    return this.entries[0].state.reduce((a, b) => a + b, 0);
  }

  /** Normalize the state vector */
  normalize(): QuantumStateVector {
    let norm = 0;
    for (const entry of this.entries) {
      norm += cAbsSq(entry.amplitude);
    }
    if (norm === 0) return this;
    const factor = 1 / Math.sqrt(norm);
    for (const entry of this.entries) {
      entry.amplitude = cScale(entry.amplitude, factor);
    }
    return this;
  }

  /** Get probability of finding system in a given Fock state */
  probability(targetState: FockState): number {
    let totalAmp: Complex = ZERO;
    for (const entry of this.entries) {
      if (entry.state.every((v, i) => v === targetState[i])) {
        totalAmp = cAdd(totalAmp, entry.amplitude);
      }
    }
    return cAbsSq(totalAmp);
  }
}

/**
 * Represents a probability distribution over output Fock states.
 */
export class OutputDistribution {
  private probs: Map<string, number> = new Map();

  set(state: FockState, prob: number) {
    if (prob > 1e-12) {
      this.probs.set(this.stateKey(state), prob);
    }
  }

  get(state: FockState): number {
    return this.probs.get(this.stateKey(state)) || 0;
  }

  entries(): [string, number][] {
    return Array.from(this.probs.entries());
  }

  keys(): string[] {
    return Array.from(this.probs.keys());
  }

  private stateKey(state: FockState): string {
    return `|${state.join(',')}>`;
  }
}

/**
 * Create input state for the bosonic case:
 * Two distinguishable photons labeled {1} and {2}
 * Bosonic: |{1},{2}⟩ + |{2},{1}⟩ (symmetric)
 * Fermionic: |{1},{2}⟩ - |{2},{1}⟩ (antisymmetric)
 */
export type ParticleStatistics = 'bosonic' | 'fermionic' | 'distinguishable';
