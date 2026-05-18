/* ========================================
   QUANTUM WALK PRESETS
   ======================================== */

import type { CircuitPreset, CircuitState, CircuitComponent, InputStateConfig } from '../types';

/**
 * Build a beam splitter array circuit for a quantum walk.
 * This reproduces the Perceval tutorial's BS array construction.
 *
 * @param steps Number of walk steps
 * @returns Circuit state with all BS components placed
 */
export function buildQuantumWalkCircuit(steps: number): CircuitState {
  const n = 2 * steps; // number of spatial modes

  // Build BS_array: input modes of BSs at each step
  // Matches Perceval's logic from the tutorial
  const bsArray: [number, number][][] = [];

  for (let s = 0; s < steps; s++) {
    bsArray[s] = [];
    if (s === 0) {
      const i0 = n / 2;
      bsArray[s].push([i0, i0 - 1]);
    } else {
      const usedPairs = new Set<string>();
      for (const [i, j] of bsArray[s - 1]) {
        const pair1: [number, number] = [i + 1, i];
        const pair2: [number, number] = [j, j - 1];
        const key1 = `${pair1[0]},${pair1[1]}`;
        const key2 = `${pair2[0]},${pair2[1]}`;

        if (!usedPairs.has(key1) && pair1[0] < n && pair1[1] >= 0) {
          bsArray[s].push(pair1);
          usedPairs.add(key1);
        }
        if (!usedPairs.has(key2) && pair2[0] < n && pair2[1] >= 0) {
          bsArray[s].push(pair2);
          usedPairs.add(key2);
        }
      }
    }
  }

  // Convert BS_array to CircuitComponents
  const components: CircuitComponent[] = [];
  let id = 0;

  for (let s = 0; s < steps; s++) {
    for (const [_upper, lower] of bsArray[s]) {
      components.push({
        id: `bs-${id++}`,
        type: 'BS',
        mode: lower, // lower mode index (BS spans mode and mode+1)
        step: s,
        params: { theta: Math.PI / 2 }, // 50:50 beam splitter
      });
    }
  }

  return {
    numModes: n,
    numSteps: steps,
    components,
  };
}

/**
 * Build the mode-to-walk-position mapping for a quantum walk.
 * For a 4-step walk (8 modes):
 * Mode 0 → position 4, Mode 1 → position 2, Mode 2 → position 2,
 * Mode 3 → position 0, Mode 4 → position 0, Mode 5 → position -2,
 * Mode 6 → position -2, Mode 7 → position -4
 */
export function buildModeToWalkPosMapping(steps: number): Record<number, number> {
  const n = 2 * steps;
  const mapping: Record<number, number> = {};

  for (let mode = 0; mode < n; mode++) {
    // Walk positions decrease from top to bottom
    // Mode 0 → max position, Mode n-1 → min position
    // Even/odd pairs map to the same walk position
    const pairIndex = Math.floor(mode / 2);
    mapping[mode] = (steps - pairIndex) * 2 - steps;
    // Simpler: modes map to walk positions in pairs
    // mapping[mode] = steps * 2 - mode * 2 + ... need to match Perceval's mapping
  }

  // Actually let's just hardcode the correct mapping from the Perceval tutorial
  // For 4 steps (8 modes):
  // mode 0 → pos 4, mode 1 → pos 2, mode 2 → pos 2, mode 3 → pos 0
  // mode 4 → pos 0, mode 5 → pos -2, mode 6 → pos -2, mode 7 → pos -4
  for (let mode = 0; mode < n; mode++) {
    mapping[mode] = n - 2 - mode * 1;
  }

  // Use the pattern: position = steps*2 - 2*floor(mode/1) but paired
  // Correct pattern: pos = (steps - 1)*2 - mode*... 
  // Let's derive it properly:
  // For n=8 modes, positions are: 4, 2, 2, 0, 0, -2, -2, -4
  // Pattern: pos(mode) = (steps) - floor(mode/2)*2  ... nah
  // pos(0)=4, pos(1)=2, pos(2)=2, pos(3)=0, pos(4)=0, pos(5)=-2, pos(6)=-2, pos(7)=-4
  // This is: pos(m) for even m: steps*2 - m*... 
  // Actually the simplest: 
  // Group by pairs: pair k (modes 2k, 2k+1) → walk position (steps - k) * 2 - steps... no
  // pair 0 (modes 0, 1) → [4, 2]... that doesn't work for pairs.
  // 
  // Looking at the tutorial mapping more carefully:
  // mode_to_walk_pos_mapping = { 0: 4, 1: 2, 2: 2, 3: 0, 4: 0, 5: -2, 6: -2, 7: -4 }
  // 
  // Mode 0: 4 = 2*(4-0) - 4 = 4
  // Mode 1: 2 = 2*(4-1) - 4 = 2
  // Mode 2: 2 = 2*(4-2) - 4 = 0 ❌
  // 
  // Let me try: pos = steps*2 - 2*ceil((mode+1)/2) ... 
  // Mode 0: 8 - 2*1 = 6 ❌
  // 
  // Direct observation: it's step-dependent, based on which walk position each mode 
  // corresponds to at the OUTPUT of the array.
  // The mapping is: the walk positions go 4, 2, 2, 0, 0, -2, -2, -4
  // This is: pos(m) = steps - m  when m < steps, then it repeats...
  // Actually: pos(m) for m=0: 4, m=1: 2, m=2: 2, m=3: 0, m=4: 0, m=5: -2, m=6: -2, m=7: -4
  // 
  // The pattern: 
  // m=0 → 4, m=7 → -4 (extremes are unique)
  // m=1,2 → 2, m=3,4 → 0, m=5,6 → -2 (interior modes pair up)
  // 
  // Formula: pos = steps - floor((m + 1) / 2) * 2 + ... let me try differently.
  // pos = 2*steps - 2*floor((m+1)/2) when m is odd or the first
  // 
  // Simplest approach for generality:
  // For m=0: unique, maps to +steps
  // For m=n-1: unique, maps to -steps
  // For interior: consecutive pairs map to the same position
  // pos(0) = steps
  // pos(m) for m=1..n-2: pos = steps - ceil(m/2)  ... 
  // Actually multiply by 2:
  // pos(0) = 2*steps = 2*4 = 8 ❌, should be 4
  //
  // OK, The Perceval tutorial values for steps=4:
  // { 0: 4, 1: 2, 2: 2, 3: 0, 4: 0, 5: -2, 6: -2, 7: -4 }
  // Divide by 2: { 0: 2, 1: 1, 2: 1, 3: 0, 4: 0, 5: -1, 6: -1, 7: -2 }
  // These are the HALVED walk positions.
  // The walk positions are even numbers from -steps to +steps, step 2.
  // So walk positions = {-4, -2, 0, 2, 4} for steps=4
  // 
  // Pattern for the mapping (using actual walk positions):
  // mode m → walk_pos = steps - m  for m = 0 to steps (first half)
  // But that gives: 0→4, 1→3, 2→2, 3→1, 4→0 which is wrong (positions should be even)
  // 
  // The correct direct formula seems to be that the output modes at the bottom of the 
  // BS array are numbered by position, and the actual construction gives:
  // Starting from the center, modes expand outward. Let me just use the 
  // known pattern and generalize it.
  
  // After careful analysis, the mapping for the quantum walk is:
  // Odd modes at the top, even modes at the bottom of each pair
  // Mode 0 → leftmost exit → rightmost position (highest)
  // Mode n-1 → rightmost exit → leftmost position (lowest)
  // Pairs of consecutive modes (except extremes) map to the same position
  
  // For n modes (n = 2*steps), walk positions range from -steps to +steps in steps of 1
  // But only odd or even positions are populated
  // The mapping from the tutorial: pos = -(mode - steps + 1) when adjusted
  // 
  // After analysis, the general formula is simply derived from the array structure:
  // The modes at the output are ordered: mode 0 is top, mode n-1 is bottom
  // In the walk picture: top modes → positive positions, bottom → negative
  // Pairs: (0,1) → same pos, (2,3) → same pos, etc., EXCEPT mode 0 and mode n-1 are alone

  // The exact Perceval mapping for steps=4:
  // 0→4, 1→2, 2→2, 3→0, 4→0, 5→-2, 6→-2, 7→-4
  
  // General: mode 0 → 2*steps - 2*0 = 2*steps... no, 2*4-2*0 = 8 ≠ 4
  // mode 0 → steps, mode 7 → -steps... 4 and -4 ✓
  // But for steps=4, the step in positions is 2, and we have 5 positions: 4,2,0,-2,-4
  
  // The actual relationship is determined by the BS array topology.
  // Let me just implement it with the known pattern:

  // Reset mapping and use the correct formula
  // For a walk with `steps` steps:
  // Walk positions: from +steps to -steps, step size 1... but only reached on every other
  // Actually in the tutorial they use step size 2: positions are -4,-2,0,2,4
  
  // Pattern: mode m maps to walk position:
  // m=0 → +steps (topmost, only mode reaching this position)
  // m=1, m=2 → +(steps-2)
  // m=3, m=4 → +(steps-4)
  // ...
  // m=n-2, m=n-1 → -(steps)... but m=n-1 is alone
  
  // Actually looking more carefully:
  // m=0 → 4 (alone)
  // m=1,2 → 2 (pair)
  // m=3,4 → 0 (pair)
  // m=5,6 → -2 (pair)
  // m=7 → -4 (alone)
  // 
  // For the first mode: pos = 2*steps - 0 = 8?? No.
  // pos = 2*(steps - floor(m/2)) - 2... let me check:
  // m=0: 2*(4-0)-2 = 6 ❌
  // 
  // Let me try: pos = 2*(steps - floor((m+1)/2))
  // m=0: 2*(4-0) = 8 ❌
  // 
  // pos = steps - m ... then scale:
  // The positions go: 4, 2, 2, 0, 0, -2, -2, -4
  // This is a sequence where: pos[m] = steps - m  when m < steps,
  //   and pairs are created naturally... but 4-0=4✓, 4-1=3❌
  //
  // OK I think the simplest is:
  // For 4 steps, the 5 walk positions are: -4, -2, 0, 2, 4
  // The 8 output modes are assigned as:
  //   0→4  (first mode → highest position)
  //   1,2→2  (next pair → next position)
  //   3,4→0  (next pair → center)
  //   5,6→-2 (next pair → next)
  //   7→-4   (last mode → lowest position)
  //
  // The pattern: mode 0 alone at top, then pairs, mode n-1 alone at bottom
  // Positions assigned from highest to lowest: steps, steps-2, steps-4, ..., -steps
  // Mode 0 → steps
  // Modes 1,2 → steps-2
  // Modes 3,4 → steps-4
  // Modes 5,6 → steps-6
  // Mode 7 → steps-8 = -4 ✓
  
  // So the general formula:
  // Group index g: mode 0 is group 0, modes 1-2 are group 1, modes 3-4 are group 2, etc.
  // g(0) = 0
  // g(m) = ceil(m/2) for m >= 1
  // pos = steps - 2*g

  for (let mode = 0; mode < n; mode++) {
    const g = mode === 0 ? 0 : Math.ceil(mode / 2);
    mapping[mode] = steps - 2 * g;
  }

  // Verify for steps=4:
  // mode 0: g=0, pos=4 ✓
  // mode 1: g=1, pos=2 ✓
  // mode 2: g=1, pos=2 ✓
  // mode 3: g=2, pos=0 ✓
  // mode 4: g=2, pos=0 ✓
  // mode 5: g=3, pos=-2 ✓
  // mode 6: g=3, pos=-2 ✓
  // mode 7: g=4, pos=-4 ✓

  return mapping;
}

/**
 * Get all walk positions for a given number of steps.
 */
export function getWalkPositions(steps: number): number[] {
  const positions: number[] = [];
  for (let p = -steps; p <= steps; p++) {
    positions.push(p);
  }
  return positions;
}

// -------- Presets --------

function buildInputStates(steps: number): InputStateConfig[] {
  const n = 2 * steps;
  const centerMode = Math.floor(n / 2) - 1; // mode 3 for steps=4

  const singlePhoton: number[] = new Array(n).fill(0);
  singlePhoton[centerMode] = 1;

  const twoPhoton: number[] = new Array(n).fill(0);
  twoPhoton[centerMode] = 1;
  twoPhoton[centerMode + 1] = 1;

  return [
    {
      type: 'single-photon',
      label: 'Single Photon',
      description: `One photon in mode ${centerMode} (walk position 0)`,
      fockState: singlePhoton,
    },
    {
      type: 'two-photon',
      label: 'Two Photons (Indistinguishable)',
      description: `Two indistinguishable photons in modes ${centerMode} and ${centerMode + 1}`,
      fockState: twoPhoton,
    },
    {
      type: 'bosonic-entangled',
      label: 'Bosonic (Symmetric)',
      description: `Entangled state: |{1},{2}⟩ + |{2},{1}⟩ in modes ${centerMode},${centerMode + 1}`,
      fockState: twoPhoton,
    },
    {
      type: 'fermionic-entangled',
      label: 'Fermionic (Antisymmetric)',
      description: `Entangled state: |{1},{2}⟩ - |{2},{1}⟩ in modes ${centerMode},${centerMode + 1}`,
      fockState: twoPhoton,
    },
  ];
}

export const QUANTUM_WALK_4_STEP: CircuitPreset = {
  id: 'qw-4',
  name: '4-Step Quantum Walk',
  description: 'Two-particle bosonic-fermionic quantum walk with 4 steps and 8 modes, reproducing the Perceval tutorial.',
  circuit: buildQuantumWalkCircuit(4),
  inputStates: buildInputStates(4),
  defaultInputStateIndex: 0,
  modeToWalkPos: buildModeToWalkPosMapping(4),
};

export const QUANTUM_WALK_6_STEP: CircuitPreset = {
  id: 'qw-6',
  name: '6-Step Quantum Walk',
  description: 'Extended quantum walk with 6 steps and 12 spatial modes.',
  circuit: buildQuantumWalkCircuit(6),
  inputStates: buildInputStates(6),
  defaultInputStateIndex: 0,
  modeToWalkPos: buildModeToWalkPosMapping(6),
};

export const QUANTUM_WALK_3_STEP: CircuitPreset = {
  id: 'qw-3',
  name: '3-Step Quantum Walk',
  description: 'Small quantum walk with 3 steps and 6 spatial modes.',
  circuit: buildQuantumWalkCircuit(3),
  inputStates: buildInputStates(3),
  defaultInputStateIndex: 0,
  modeToWalkPos: buildModeToWalkPosMapping(3),
};

export const ALL_PRESETS: CircuitPreset[] = [
  QUANTUM_WALK_3_STEP,
  QUANTUM_WALK_4_STEP,
  QUANTUM_WALK_6_STEP,
];
