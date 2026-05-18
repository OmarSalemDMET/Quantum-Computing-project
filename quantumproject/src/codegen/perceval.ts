/* ========================================
   PERCEVAL PYTHON CODE GENERATOR
   ======================================== */

import type { CircuitState, InputStateConfig } from '../types';

/**
 * Generate Perceval Python code from a circuit state and input configuration.
 */
export function generatePercevalCode(
  circuit: CircuitState,
  inputState: InputStateConfig,
  steps?: number
): string {
  const lines: string[] = [];

  // Imports
  lines.push('import perceval as pcvl');
  lines.push('from perceval.components.unitary_components import BS');
  lines.push('from perceval.backends import SLOSBackend');
  lines.push('from perceval.simulators import Simulator');
  lines.push('from perceval.components import Source');
  lines.push('import matplotlib.pyplot as plt');
  lines.push('import numpy as np');
  lines.push('');
  lines.push('# Use the symbolic skin for display');
  lines.push('from perceval.rendering import DisplayConfig, SymbSkin');
  lines.push('DisplayConfig.select_skin(SymbSkin)');
  lines.push('');

  // Circuit construction
  if (steps) {
    lines.push(`# Number of walk steps`);
    lines.push(`steps = ${steps}`);
    lines.push(`n = 2 * steps  # spatial modes`);
    lines.push('');
    lines.push('# Build BS array for quantum walk');
    lines.push('BS_array = [[[0]*2]*(i+1) for i in range(steps)]');
    lines.push('i_0 = n/2');
    lines.push('for s in range(steps):');
    lines.push('    if s == 0:');
    lines.push('        BS_array[s][0] = [i_0, i_0-1]');
    lines.push('    else:');
    lines.push('        z = 0');
    lines.push('        for i, j in BS_array[s-1]:');
    lines.push('            if [i+1, i] not in BS_array[s]:');
    lines.push('                BS_array[s][z] = [i+1, i]');
    lines.push('                z += 1');
    lines.push('            if [j, j-1] not in BS_array[s]:');
    lines.push('                BS_array[s][z] = [j, j-1]');
    lines.push('                z += 1');
    lines.push('');
    lines.push('# Build the circuit');
    lines.push('circuit = pcvl.Circuit(n)');
    lines.push('for s in range(steps):');
    lines.push('    for bs in BS_array[s]:');
    lines.push('        circuit.add(int(bs[1]), BS())');
    lines.push('');
    lines.push('# Display the circuit');
    lines.push('pcvl.pdisplay(circuit)');
  } else {
    lines.push(`# Build the circuit with ${circuit.numModes} modes`);
    lines.push(`circuit = pcvl.Circuit(${circuit.numModes})`);
    lines.push('');

    const sorted = [...circuit.components].sort((a, b) => a.step - b.step || a.mode - b.mode);
    for (const comp of sorted) {
      switch (comp.type) {
        case 'BS': {
          const theta = comp.params.theta ?? Math.PI / 2;
          if (Math.abs(theta - Math.PI / 2) < 0.001) {
            lines.push(`circuit.add(${comp.mode}, BS())`);
          } else {
            lines.push(`circuit.add(${comp.mode}, BS(theta=${theta.toFixed(4)}))`);
          }
          break;
        }
        case 'PS': {
          const phi = comp.params.phi ?? 0;
          lines.push(`circuit.add(${comp.mode}, pcvl.PS(${phi.toFixed(4)}))`);
          break;
        }
        case 'PERM':
          lines.push(`circuit.add(${comp.mode}, pcvl.PERM([1, 0]))`);
          break;
      }
    }
  }

  lines.push('');

  // Input state and simulation
  switch (inputState.type) {
    case 'single-photon': {
      lines.push('# Define single-photon input state');
      if (inputState.fockState) {
        const stateStr = inputState.fockState.join(', ');
        lines.push(`in_state = pcvl.BasicState([${stateStr}])`);
      }
      lines.push('');
      lines.push('# Simulate');
      lines.push('simulator = Simulator(SLOSBackend())');
      lines.push('simulator.set_circuit(circuit)');
      lines.push('source = Source(losses=0, indistinguishability=1)');
      lines.push('input_distribution = source.generate_distribution(expected_input=in_state)');
      lines.push('prob_dist = simulator.probs_svd(input_distribution)');
      lines.push('print("output distribution:", prob_dist["results"])');
      break;
    }

    case 'two-photon': {
      lines.push('# Define two-photon input state');
      if (inputState.fockState) {
        const stateStr = inputState.fockState.join(', ');
        lines.push(`in_state = pcvl.BasicState([${stateStr}])`);
      }
      lines.push('');
      lines.push('# Simulate');
      lines.push('simulator = Simulator(SLOSBackend())');
      lines.push('simulator.set_circuit(circuit)');
      lines.push('source = Source(losses=0, indistinguishability=1)');
      lines.push('input_distribution = source.generate_distribution(expected_input=in_state)');
      lines.push('prob_dist = simulator.probs_svd(input_distribution)');
      lines.push('print("output distribution:", prob_dist["results"])');
      break;
    }

    case 'bosonic-entangled': {
      const n = circuit.numModes;
      const center = Math.floor(n / 2) - 1;
      lines.push('# Define bosonic entangled input state');
      lines.push(`bosonic_state = pcvl.StateVector("|${buildAnnotatedState(n, center, center + 1, '{1}', '{2}')}>") + \\`);
      lines.push(`    pcvl.StateVector("|${buildAnnotatedState(n, center, center + 1, '{2}', '{1}')}>")`);
      lines.push('');
      lines.push('# Simulate');
      lines.push('simulator = Simulator(SLOSBackend())');
      lines.push('simulator.set_circuit(circuit)');
      lines.push('bosonic_prob_dist = simulator.probs(bosonic_state)');
      lines.push('print("bosonic output distribution:", bosonic_prob_dist)');
      break;
    }

    case 'fermionic-entangled': {
      const n = circuit.numModes;
      const center = Math.floor(n / 2) - 1;
      lines.push('# Define fermionic entangled input state');
      lines.push(`fermionic_state = pcvl.StateVector("|${buildAnnotatedState(n, center, center + 1, '{1}', '{2}')}>") - \\`);
      lines.push(`    pcvl.StateVector("|${buildAnnotatedState(n, center, center + 1, '{2}', '{1}')}>")`);
      lines.push('');
      lines.push('# Simulate');
      lines.push('simulator = Simulator(SLOSBackend())');
      lines.push('simulator.set_circuit(circuit)');
      lines.push('fermionic_prob_dist = simulator.probs(fermionic_state)');
      lines.push('print("fermionic output distribution:", fermionic_prob_dist)');
      break;
    }

    default: {
      if (inputState.fockState) {
        const stateStr = inputState.fockState.join(', ');
        lines.push(`in_state = pcvl.BasicState([${stateStr}])`);
        lines.push('');
        lines.push('simulator = Simulator(SLOSBackend())');
        lines.push('simulator.set_circuit(circuit)');
        lines.push('source = Source(losses=0, indistinguishability=1)');
        lines.push('input_distribution = source.generate_distribution(expected_input=in_state)');
        lines.push('prob_dist = simulator.probs_svd(input_distribution)');
        lines.push('print("output distribution:", prob_dist["results"])');
      }
    }
  }

  // Visualization
  if (inputState.type === 'bosonic-entangled' || inputState.type === 'fermionic-entangled') {
    lines.push('');
    lines.push('# --- Visualization ---');
    lines.push('# (Post-processing for walk position distribution)');
    lines.push('# See the Perceval quantum walk tutorial for full visualization code.');
  }

  return lines.join('\n');
}

/**
 * Build annotated state string like "0,0,0,{1},{2},0,0,0"
 */
function buildAnnotatedState(
  numModes: number,
  mode1: number,
  mode2: number,
  label1: string,
  label2: string
): string {
  const parts: string[] = [];
  for (let i = 0; i < numModes; i++) {
    if (i === mode1) parts.push(label1);
    else if (i === mode2) parts.push(label2);
    else parts.push('0');
  }
  return parts.join(',');
}
