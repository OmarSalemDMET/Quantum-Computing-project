/* ========================================
   COMPONENT PALETTE
   ======================================== */


import type { CircuitPreset } from '../types';
import { ALL_PRESETS } from '../presets/quantumWalk';

interface ComponentPaletteProps {
  onLoadPreset: (preset: CircuitPreset) => void;
  activePresetId: string | null;
  numSteps: number;
  onNumStepsChange: (steps: number) => void;
}

const ComponentPalette = ({
  onLoadPreset,
  activePresetId,
  numSteps,
  onNumStepsChange,
}: ComponentPaletteProps) => {
  return (
    <div className="component-palette">
      <div className="palette-header">
        <div className="palette-icon">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="7" height="7" rx="1" />
            <rect x="14" y="3" width="7" height="7" rx="1" />
            <rect x="3" y="14" width="7" height="7" rx="1" />
            <rect x="14" y="14" width="7" height="7" rx="1" />
          </svg>
        </div>
        <h2>Components</h2>
      </div>

      {/* Optical Components */}
      <div className="palette-section">
        <h3 className="section-title">Optical Elements</h3>
        <div className="component-list">
          <div className="component-item" title="Beam Splitter — 50:50 balanced beam splitter">
            <div className="component-icon bs-icon">
              <svg width="36" height="36" viewBox="0 0 40 40">
                <line x1="5" y1="10" x2="35" y2="30" stroke="var(--accent-cyan)" strokeWidth="2" />
                <line x1="5" y1="30" x2="35" y2="10" stroke="var(--accent-cyan)" strokeWidth="2" />
                <circle cx="20" cy="20" r="4" fill="var(--bg-elevated)" stroke="var(--accent-cyan)" strokeWidth="1.5" />
                <text x="20" y="23" textAnchor="middle" fill="var(--accent-cyan)" fontSize="8" fontWeight="600">BS</text>
              </svg>
            </div>
            <div className="component-info">
              <span className="component-name">Beam Splitter</span>
              <span className="component-params">θ = π/2</span>
            </div>
          </div>

          <div className="component-item" title="Phase Shifter — adjustable phase on a single mode">
            <div className="component-icon ps-icon">
              <svg width="36" height="36" viewBox="0 0 40 40">
                <line x1="5" y1="20" x2="35" y2="20" stroke="var(--accent-purple)" strokeWidth="2" />
                <rect x="14" y="14" width="12" height="12" rx="2" fill="var(--bg-elevated)" stroke="var(--accent-purple)" strokeWidth="1.5" />
                <text x="20" y="23" textAnchor="middle" fill="var(--accent-purple)" fontSize="7" fontWeight="600">φ</text>
              </svg>
            </div>
            <div className="component-info">
              <span className="component-name">Phase Shifter</span>
              <span className="component-params">φ adjustable</span>
            </div>
          </div>
        </div>
      </div>

      {/* Walk Steps Control */}
      <div className="palette-section">
        <h3 className="section-title">Walk Parameters</h3>
        <div className="steps-control">
          <label htmlFor="steps-input">Number of Steps</label>
          <div className="steps-input-group">
            <button
              className="steps-btn"
              onClick={() => onNumStepsChange(Math.max(2, numSteps - 1))}
              disabled={numSteps <= 2}
            >−</button>
            <input
              id="steps-input"
              type="number"
              min={2}
              max={8}
              value={numSteps}
              onChange={(e) => onNumStepsChange(Math.min(8, Math.max(2, parseInt(e.target.value) || 2)))}
            />
            <button
              className="steps-btn"
              onClick={() => onNumStepsChange(Math.min(8, numSteps + 1))}
              disabled={numSteps >= 8}
            >+</button>
          </div>
          <span className="steps-info">{numSteps * 2} modes</span>
        </div>
      </div>

      {/* Preset Circuits */}
      <div className="palette-section">
        <h3 className="section-title">Preset Circuits</h3>
        <div className="preset-list">
          {ALL_PRESETS.map((preset) => (
            <button
              key={preset.id}
              className={`preset-btn ${activePresetId === preset.id ? 'active' : ''}`}
              onClick={() => onLoadPreset(preset)}
            >
              <div className="preset-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 2L2 7l10 5 10-5-10-5z" />
                  <path d="M2 17l10 5 10-5" />
                  <path d="M2 12l10 5 10-5" />
                </svg>
              </div>
              <div className="preset-info">
                <span className="preset-name">{preset.name}</span>
                <span className="preset-desc">{preset.description.slice(0, 60)}…</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Info */}
      <div className="palette-section palette-footer">
        <div className="info-card">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--accent-cyan)" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 16v-4" />
            <path d="M12 8h.01" />
          </svg>
          <p>Based on the Perceval framework by Quandela. Reproduces the two-particle bosonic-fermionic quantum walk.</p>
        </div>
      </div>
    </div>
  );
};

export default ComponentPalette;
