/* ========================================
   COMPLEX NUMBER MATH & LINEAR ALGEBRA
   ======================================== */

import type { Complex } from '../types';

// -------- Complex Arithmetic --------

export function complex(re: number, im: number = 0): Complex {
  return [re, im];
}

export const ZERO: Complex = [0, 0];
export const ONE: Complex = [1, 0];
export const I: Complex = [0, 1];

export function cAdd(a: Complex, b: Complex): Complex {
  return [a[0] + b[0], a[1] + b[1]];
}

export function cSub(a: Complex, b: Complex): Complex {
  return [a[0] - b[0], a[1] - b[1]];
}

export function cMul(a: Complex, b: Complex): Complex {
  return [
    a[0] * b[0] - a[1] * b[1],
    a[0] * b[1] + a[1] * b[0],
  ];
}

export function cDiv(a: Complex, b: Complex): Complex {
  const denom = b[0] * b[0] + b[1] * b[1];
  if (denom === 0) throw new Error('Division by zero');
  return [
    (a[0] * b[0] + a[1] * b[1]) / denom,
    (a[1] * b[0] - a[0] * b[1]) / denom,
  ];
}

export function cConj(a: Complex): Complex {
  return [a[0], -a[1]];
}

export function cAbs(a: Complex): number {
  return Math.sqrt(a[0] * a[0] + a[1] * a[1]);
}

export function cAbsSq(a: Complex): number {
  return a[0] * a[0] + a[1] * a[1];
}

export function cScale(a: Complex, s: number): Complex {
  return [a[0] * s, a[1] * s];
}

export function cExp(a: Complex): Complex {
  const expRe = Math.exp(a[0]);
  return [expRe * Math.cos(a[1]), expRe * Math.sin(a[1])];
}

/** e^(i*theta) */
export function cExpI(theta: number): Complex {
  return [Math.cos(theta), Math.sin(theta)];
}

export function cNeg(a: Complex): Complex {
  return [-a[0], -a[1]];
}

// -------- Matrix Operations --------

export type Matrix = Complex[][];

/** Create an m×m identity matrix */
export function eye(m: number): Matrix {
  const mat: Matrix = [];
  for (let i = 0; i < m; i++) {
    mat[i] = [];
    for (let j = 0; j < m; j++) {
      mat[i][j] = i === j ? ONE : ZERO;
    }
  }
  return mat;
}

/** Create an m×m zero matrix */
export function zeros(m: number): Matrix {
  const mat: Matrix = [];
  for (let i = 0; i < m; i++) {
    mat[i] = [];
    for (let j = 0; j < m; j++) {
      mat[i][j] = ZERO;
    }
  }
  return mat;
}

/** Matrix multiplication C = A × B */
export function matMul(A: Matrix, B: Matrix): Matrix {
  const m = A.length;
  const n = B[0].length;
  const p = B.length;
  const C: Matrix = [];
  for (let i = 0; i < m; i++) {
    C[i] = [];
    for (let j = 0; j < n; j++) {
      let sum: Complex = ZERO;
      for (let k = 0; k < p; k++) {
        sum = cAdd(sum, cMul(A[i][k], B[k][j]));
      }
      C[i][j] = sum;
    }
  }
  return C;
}

/** Conjugate transpose (dagger) of a matrix */
export function dagger(A: Matrix): Matrix {
  const m = A.length;
  const n = A[0].length;
  const B: Matrix = [];
  for (let i = 0; i < n; i++) {
    B[i] = [];
    for (let j = 0; j < m; j++) {
      B[i][j] = cConj(A[j][i]);
    }
  }
  return B;
}

/**
 * Embed a 2×2 unitary into an m×m identity at modes (i, j).
 * Used to place a beam splitter on specific modes.
 */
export function embed2x2(U2: Matrix, mode: number, totalModes: number): Matrix {
  const M = eye(totalModes);
  M[mode][mode] = U2[0][0];
  M[mode][mode + 1] = U2[0][1];
  M[mode + 1][mode] = U2[1][0];
  M[mode + 1][mode + 1] = U2[1][1];
  return M;
}

/**
 * Embed a 1×1 phase on a single mode into an m×m identity.
 */
export function embed1x1(phase: Complex, mode: number, totalModes: number): Matrix {
  const M = eye(totalModes);
  M[mode][mode] = phase;
  return M;
}

/**
 * Extract a submatrix from A using row indices and column indices.
 * Handles repeated indices (for Fock states with multiple photons in a mode).
 */
export function submatrix(A: Matrix, rowIndices: number[], colIndices: number[]): Matrix {
  const m = rowIndices.length;
  const n = colIndices.length;
  const S: Matrix = [];
  for (let i = 0; i < m; i++) {
    S[i] = [];
    for (let j = 0; j < n; j++) {
      S[i][j] = A[rowIndices[i]][colIndices[j]];
    }
  }
  return S;
}

/**
 * Calculate the permanent of a square matrix using Ryser's formula.
 * Time complexity: O(2^n * n)
 */
export function permanent(A: Matrix): Complex {
  const n = A.length;
  if (n === 0) return ONE;
  if (n === 1) return A[0][0];

  // Ryser's formula:
  // perm(A) = (-1)^n * sum_{S⊆{1,...,n}} (-1)^|S| * prod_{i=1}^{n} sum_{j∈S} a_{ij}
  let result: Complex = ZERO;
  const totalSubsets = 1 << n; // 2^n

  for (let s = 0; s < totalSubsets; s++) {
    // Count bits in s (size of subset)
    let bits = s;
    let subsetSize = 0;
    while (bits > 0) {
      subsetSize += bits & 1;
      bits >>= 1;
    }

    // Product over rows
    let prod: Complex = ONE;
    for (let i = 0; i < n; i++) {
      let rowSum: Complex = ZERO;
      for (let j = 0; j < n; j++) {
        if (s & (1 << j)) {
          rowSum = cAdd(rowSum, A[i][j]);
        }
      }
      prod = cMul(prod, rowSum);
    }

    // Sign: (-1)^(n - |S|)
    const sign = ((n - subsetSize) % 2 === 0) ? 1 : -1;
    result = cAdd(result, cScale(prod, sign));
  }

  return result;
}

/**
 * Factorial
 */
export function factorial(n: number): number {
  if (n <= 1) return 1;
  let result = 1;
  for (let i = 2; i <= n; i++) result *= i;
  return result;
}

/**
 * Generate all output Fock states with n photons over m modes.
 */
export function generateFockStates(numPhotons: number, numModes: number): number[][] {
  const states: number[][] = [];

  function backtrack(remaining: number, mode: number, current: number[]) {
    if (mode === numModes - 1) {
      current.push(remaining);
      states.push([...current]);
      current.pop();
      return;
    }
    for (let k = 0; k <= remaining; k++) {
      current.push(k);
      backtrack(remaining - k, mode + 1, current);
      current.pop();
    }
  }

  backtrack(numPhotons, 0, []);
  return states;
}

/**
 * Convert a Fock state to mode indices (with repetition).
 * e.g., |1,0,2,0> -> [0, 2, 2]
 */
export function fockToModeIndices(state: number[]): number[] {
  const indices: number[] = [];
  for (let mode = 0; mode < state.length; mode++) {
    for (let k = 0; k < state[mode]; k++) {
      indices.push(mode);
    }
  }
  return indices;
}

/**
 * Convert mode indices to a Fock state.
 * e.g., [0, 2, 2] with 4 modes -> |1,0,2,0>
 */
export function modeIndicesToFock(indices: number[], numModes: number): number[] {
  const state = new Array(numModes).fill(0);
  for (const idx of indices) {
    state[idx]++;
  }
  return state;
}

/** Format a Fock state as a ket string, e.g. "|1,0,2,0>" */
export function fockToString(state: number[]): string {
  return `|${state.join(',')}>`;
}

/** Parse a ket string to a Fock state array */
export function stringToFock(s: string): number[] {
  const inner = s.replace(/[|>]/g, '');
  return inner.split(',').map(Number);
}
