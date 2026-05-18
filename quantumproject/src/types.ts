/* ========================================
   PERCEVAL QUANTUM COMPOSER — TYPE DEFINITIONS
   ======================================== */

/** Supported optical component types */
export type ComponentType = 'BS' | 'PS' | 'PERM';

/** A single optical component placed on the circuit */
export interface CircuitComponent {
  id: string;
  type: ComponentType;
  /** Top mode index (0-based) this component starts on */
  mode: number;
  /** Column/step index in the circuit grid */
  step: number;
  /** Parameters: θ for BS, φ for PS */
  params: {
    theta?: number;  // BS reflectivity angle (default π/2 for 50:50)
    phi?: number;    // PS phase shift
    phiTL?: number;  // BS top-left phase
    phiTR?: number;  // BS top-right phase
    phiBL?: number;  // BS bottom-left phase
    phiBR?: number;  // BS bottom-right phase
  };
}

/** The full circuit state */
export interface CircuitState {
  /** Number of spatial modes (waveguides) */
  numModes: number;
  /** Number of horizontal steps/columns */
  numSteps: number;
  /** Placed components */
  components: CircuitComponent[];
}

/** Input state type */
export type InputStateType =
  | 'single-photon'
  | 'two-photon'
  | 'bosonic-entangled'
  | 'fermionic-entangled'
  | 'custom';

/** Input state configuration */
export interface InputStateConfig {
  type: InputStateType;
  label: string;
  description: string;
  /** For Fock states: photon counts per mode */
  fockState?: number[];
  /** For entangled states: superposition terms */
  superposition?: {
    states: number[][];
    coefficients: [number, number][]; // [real, imag]
  };
}

/** Complex number as a tuple [real, imaginary] */
export type Complex = [number, number];

/** A Fock state: array of photon counts per mode */
export type FockState = number[];

/** Simulation output probability distribution */
export interface ProbabilityDistribution {
  /** Map from state string "|n1,n2,...,nm>" to probability */
  states: Map<string, number>;
}

/** Walk position probability (for 1D and 2D plots) */
export interface WalkDistribution1D {
  positions: number[];
  probabilities: number[];
}

export interface WalkDistribution2D {
  positions: number[];
  probabilities: number[][]; // [pos1][pos2]
}

/** Full simulation result */
export interface SimulationResult {
  /** Raw output probability distribution */
  rawDistribution: ProbabilityDistribution;
  /** 1D walk position distribution (single photon) */
  walkDistribution1D?: WalkDistribution1D;
  /** 2D walk position correlation (two photons) */
  walkDistribution2D?: WalkDistribution2D;
  /** Circuit unitary matrix */
  unitaryMatrix?: Complex[][];
  /** Simulation time in ms */
  computeTimeMs: number;
}

/** A preset circuit configuration */
export interface CircuitPreset {
  id: string;
  name: string;
  description: string;
  circuit: CircuitState;
  inputStates: InputStateConfig[];
  defaultInputStateIndex: number;
  /** Mode to walk position mapping */
  modeToWalkPos?: Record<number, number>;
}

/** Simulation mode */
export type SimulationMode = 'probabilities' | 'amplitudes';

/** Currently selected tab in results panel */
export type ResultsTab = 'code' | 'results' | 'circuit-info';
