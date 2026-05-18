/* ========================================
   PERCEVAL QUANTUM COMPOSER — MAIN APP
   ======================================== */

import { useState, useCallback } from 'react';
import type { CircuitState, CircuitPreset, InputStateConfig, SimulationResult } from './types';
import { QUANTUM_WALK_4_STEP, buildQuantumWalkCircuit, buildModeToWalkPosMapping } from './presets/quantumWalk';
import { runSimulation } from './quantum/simulator';
import ComponentPalette from './components/ComponentPalette';
import CircuitCanvas from './components/CircuitCanvas';
import Circuit3D from './components/Circuit3D';
import ResultsPanel from './components/ResultsPanel';
import './App.css';

function App() {
  // Circuit state
  const [circuit, setCircuit] = useState<CircuitState>(QUANTUM_WALK_4_STEP.circuit);
  const [activePresetId, setActivePresetId] = useState<string | null>(QUANTUM_WALK_4_STEP.id);
  const [numSteps, setNumSteps] = useState(4);

  // Input state
  const [inputStates, setInputStates] = useState<InputStateConfig[]>(QUANTUM_WALK_4_STEP.inputStates);
  const [selectedInputIdx, setSelectedInputIdx] = useState(0);

  // Mode mapping
  const [modeToWalkPos, setModeToWalkPos] = useState<Record<number, number>>(
    QUANTUM_WALK_4_STEP.modeToWalkPos || {}
  );

  // Simulation
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);

  // View Mode
  const [viewMode, setViewMode] = useState<'2D' | '3D'>('2D');

  const currentInput = inputStates[selectedInputIdx];

  // Load a preset
  const handleLoadPreset = useCallback((preset: CircuitPreset) => {
    setCircuit(preset.circuit);
    setActivePresetId(preset.id);
    setInputStates(preset.inputStates);
    setSelectedInputIdx(preset.defaultInputStateIndex);
    setNumSteps(preset.circuit.numSteps);
    setModeToWalkPos(preset.modeToWalkPos || {});
    setResult(null);
  }, []);

  // Change number of steps
  const handleNumStepsChange = useCallback((steps: number) => {
    setNumSteps(steps);
    const newCircuit = buildQuantumWalkCircuit(steps);
    setCircuit(newCircuit);
    setModeToWalkPos(buildModeToWalkPosMapping(steps));
    setActivePresetId(null);

    // Rebuild input states for new mode count
    const n = 2 * steps;
    const center = Math.floor(n / 2) - 1;
    const singlePhoton = new Array(n).fill(0);
    singlePhoton[center] = 1;
    const twoPhoton = new Array(n).fill(0);
    twoPhoton[center] = 1;
    twoPhoton[center + 1] = 1;

    const newInputStates: InputStateConfig[] = [
      {
        type: 'single-photon',
        label: 'Single Photon',
        description: `One photon in mode ${center}`,
        fockState: singlePhoton,
      },
      {
        type: 'two-photon',
        label: 'Two Photons (Indistinguishable)',
        description: `Two indistinguishable photons in modes ${center}, ${center + 1}`,
        fockState: twoPhoton,
      },
      {
        type: 'bosonic-entangled',
        label: 'Bosonic (Symmetric)',
        description: `Entangled: |{1},{2}⟩ + |{2},{1}⟩`,
        fockState: twoPhoton,
      },
      {
        type: 'fermionic-entangled',
        label: 'Fermionic (Antisymmetric)',
        description: `Entangled: |{1},{2}⟩ - |{2},{1}⟩`,
        fockState: twoPhoton,
      },
    ];
    setInputStates(newInputStates);
    setSelectedInputIdx(0);
    setResult(null);
  }, []);

  // Run simulation
  const handleSimulate = useCallback(() => {
    if (!currentInput?.fockState) return;

    setIsSimulating(true);

    // Use setTimeout to let the UI update before heavy computation
    // Increased to 2000ms to allow the photon traversal animation to complete
    setTimeout(() => {
      try {
        const n = circuit.numModes;
        const center = Math.floor(n / 2) - 1;

        let statistics: 'bosonic' | 'fermionic' | null = null;
        let mode1: number | undefined;
        let mode2: number | undefined;

        if (currentInput.type === 'bosonic-entangled') {
          statistics = 'bosonic';
          mode1 = center;
          mode2 = center + 1;
        } else if (currentInput.type === 'fermionic-entangled') {
          statistics = 'fermionic';
          mode1 = center;
          mode2 = center + 1;
        }

        const simResult = runSimulation(
          circuit,
          currentInput.fockState!,
          statistics,
          mode1,
          mode2,
          modeToWalkPos
        );

        setResult(simResult);
      } catch (err) {
        console.error('Simulation error:', err);
      } finally {
        setIsSimulating(false);
      }
    }, 2000);
  }, [circuit, currentInput, modeToWalkPos]);

  return (
    <div className="app-layout">
      {/* Top Bar */}
      <header className="top-bar">
        <div className="top-bar-left">
          <div className="app-logo">
            <svg width="28" height="28" viewBox="0 0 32 32" fill="none">
              <circle cx="16" cy="16" r="14" stroke="var(--accent-cyan)" strokeWidth="1.5" opacity="0.5" />
              <circle cx="16" cy="16" r="8" stroke="var(--accent-cyan)" strokeWidth="1.5" />
              <circle cx="16" cy="16" r="3" fill="var(--accent-cyan)" />
              <circle cx="16" cy="5" r="2" fill="var(--accent-purple)" />
              <circle cx="16" cy="27" r="2" fill="var(--accent-purple)" />
              <circle cx="5" cy="16" r="2" fill="var(--accent-cyan)" />
              <circle cx="27" cy="16" r="2" fill="var(--accent-cyan)" />
            </svg>
          </div>
          <div className="app-title">
            <h1>Perceval Quantum Composer</h1>
            <span className="app-subtitle">Two-Particle Bosonic-Fermionic Quantum Walk</span>
          </div>
        </div>
        <div className="top-bar-center">
          {/* Input state selector */}
          <div className="input-state-selector">
            <label>Input State</label>
            <div className="state-buttons">
              {inputStates.map((state, idx) => (
                <button
                  key={idx}
                  className={`state-btn ${selectedInputIdx === idx ? 'active' : ''}`}
                  onClick={() => {
                    setSelectedInputIdx(idx);
                    setResult(null);
                  }}
                  title={state.description}
                >
                  {state.type === 'single-photon' && (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="4" />
                    </svg>
                  )}
                  {state.type === 'two-photon' && (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="9" cy="12" r="3" /><circle cx="15" cy="12" r="3" />
                    </svg>
                  )}
                  {state.type === 'bosonic-entangled' && (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="9" cy="12" r="3" /><circle cx="15" cy="12" r="3" />
                      <path d="M12 9v6" strokeDasharray="2,1" />
                    </svg>
                  )}
                  {state.type === 'fermionic-entangled' && (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="9" cy="12" r="3" /><circle cx="15" cy="12" r="3" />
                      <path d="M10 15l4-6" />
                    </svg>
                  )}
                  <span>{state.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="top-bar-right">
          <button
            className="simulate-btn"
            onClick={handleSimulate}
            disabled={isSimulating}
          >
            {isSimulating ? (
              <>
                <div className="spinner-small" />
                Simulating…
              </>
            ) : (
              <>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <polygon points="5,3 19,12 5,21" />
                </svg>
                Simulate
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="main-content">
        {/* Left Panel — Component Palette */}
        <aside className="left-panel">
          <ComponentPalette
            onLoadPreset={handleLoadPreset}
            activePresetId={activePresetId}
            numSteps={numSteps}
            onNumStepsChange={handleNumStepsChange}
          />
        </aside>

        {/* Center Panel — Circuit Canvas */}
        <main className="center-panel" style={{ position: 'relative' }}>
          <div className="view-toggle" style={{
            position: 'absolute',
            top: '16px',
            right: '16px',
            zIndex: 10,
            display: 'flex',
            background: 'var(--bg-surface)',
            borderRadius: '6px',
            padding: '4px',
            border: '1px solid var(--border-subtle)',
            boxShadow: '0 2px 8px rgba(0,0,0,0.2)'
          }}>
            <button 
              className={`toggle-btn ${viewMode === '2D' ? 'active' : ''}`}
              onClick={() => setViewMode('2D')}
              style={{
                background: viewMode === '2D' ? 'var(--accent-cyan)' : 'transparent',
                color: viewMode === '2D' ? '#000' : 'var(--text-secondary)',
                border: 'none',
                padding: '4px 12px',
                borderRadius: '4px',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
            >
              2D Schematic
            </button>
            <button 
              className={`toggle-btn ${viewMode === '3D' ? 'active' : ''}`}
              onClick={() => setViewMode('3D')}
              style={{
                background: viewMode === '3D' ? 'var(--accent-purple)' : 'transparent',
                color: viewMode === '3D' ? '#fff' : 'var(--text-secondary)',
                border: 'none',
                padding: '4px 12px',
                borderRadius: '4px',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
            >
              3D Environment
            </button>
          </div>
          {viewMode === '2D' ? (
            <CircuitCanvas circuit={circuit} inputState={currentInput} isSimulating={isSimulating} />
          ) : (
            <Circuit3D circuit={circuit} inputState={currentInput} isSimulating={isSimulating} />
          )}
        </main>

        {/* Right Panel — Results */}
        <aside className="right-panel">
          <ResultsPanel
            result={result}
            circuit={circuit}
            inputState={currentInput}
            isSimulating={isSimulating}
            walkSteps={numSteps}
          />
        </aside>
      </div>
    </div>
  );
}

export default App;
