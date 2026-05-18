/* ========================================
   RESULTS PANEL — CODE + SIMULATION OUTPUT
   ======================================== */

import { useState, useMemo } from 'react';
import type { SimulationResult, ResultsTab, CircuitState, InputStateConfig } from '../types';
import { generatePercevalCode } from '../codegen/perceval';
import BarChart from './BarChart';
import Chart3D from './Chart3D';

interface ResultsPanelProps {
  result: SimulationResult | null;
  circuit: CircuitState;
  inputState: InputStateConfig;
  isSimulating: boolean;
  walkSteps?: number;
}

// Simple token-based syntax highlighting for Python
function highlightPython(code: string): string {
  // Escape HTML first
  const escaped = code
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Single-pass tokenizer to avoid corrupting spans
  const KEYWORDS = new Set([
    'import', 'from', 'as', 'def', 'return', 'for', 'in', 'if', 'else',
    'elif', 'print', 'range', 'not', 'and', 'or', 'True', 'False', 'None',
    'class', 'with', 'try', 'except', 'lambda',
  ]);

  // Match tokens in priority order: comments, strings, numbers, words
  const tokenRegex = /(#[^\n]*)|(&quot;(?:[^&]|&(?!quot;))*?&quot;|&amp;quot;.*?&amp;quot;)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(\b\d+\.?\d*\b)|(\b[a-zA-Z_]\w*\b)/g;

  const result = escaped.replace(tokenRegex, (match, comment, _dq, str, num, word) => {
    if (comment) return `<span class="hl-comment">${match}</span>`;
    if (str) return `<span class="hl-string">${match}</span>`;
    if (num) return `<span class="hl-number">${match}</span>`;
    if (word && KEYWORDS.has(word)) return `<span class="hl-keyword">${match}</span>`;
    return match;
  });

  return result;
}

const ResultsPanel: React.FC<ResultsPanelProps> = ({
  result,
  circuit,
  inputState,
  isSimulating,
  walkSteps,
}) => {
  const [activeTab, setActiveTab] = useState<ResultsTab>('results');
  const [copied, setCopied] = useState(false);

  const code = useMemo(
    () => generatePercevalCode(circuit, inputState, walkSteps),
    [circuit, inputState, walkSteps]
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
      const textarea = document.createElement('textarea');
      textarea.value = code;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `quantum_walk_${walkSteps || 'custom'}_steps.py`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="results-panel">
      {/* Tab bar */}
      <div className="results-tabs">
        <button
          className={`tab-btn ${activeTab === 'results' ? 'active' : ''}`}
          onClick={() => setActiveTab('results')}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 20V10" /><path d="M12 20V4" /><path d="M6 20v-6" />
          </svg>
          Results
        </button>
        <button
          className={`tab-btn ${activeTab === 'code' ? 'active' : ''}`}
          onClick={() => setActiveTab('code')}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M16 18l6-6-6-6" /><path d="M8 6l-6 6 6 6" />
          </svg>
          Perceval Code
        </button>
        <button
          className={`tab-btn ${activeTab === 'circuit-info' ? 'active' : ''}`}
          onClick={() => setActiveTab('circuit-info')}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" /><path d="M12 16v-4" /><path d="M12 8h.01" />
          </svg>
          Info
        </button>
      </div>

      {/* Tab content */}
      <div className="results-content">
        {activeTab === 'results' && (
          <div className="results-view">
            {isSimulating && (
              <div className="simulating-indicator">
                <div className="spinner" />
                <span>Simulating…</span>
              </div>
            )}

            {!isSimulating && !result && (
              <div className="no-results">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1.5">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 6v6l4 2" />
                </svg>
                <p>Run a simulation to see results</p>
                <p className="hint">Select an input state and click "Simulate"</p>
              </div>
            )}

            {!isSimulating && result && (
              <div className="results-charts">
                {/* Computation stats */}
                <div className="compute-stats">
                  <span className="stat">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" />
                    </svg>
                    {result.computeTimeMs.toFixed(1)} ms
                  </span>
                  <span className="stat">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M18 20V10" /><path d="M12 20V4" /><path d="M6 20v-6" />
                    </svg>
                    {result.rawDistribution.states.size} output states
                  </span>
                </div>

                {/* 1D Walk Distribution */}
                {result.walkDistribution1D && (
                  <BarChart
                    data={result.walkDistribution1D}
                    title="Single-Photon Walk Distribution"
                    color="var(--accent-cyan)"
                  />
                )}

                {/* 2D Walk Distribution */}
                {result.walkDistribution2D && (
                  <Chart3D
                    data={result.walkDistribution2D}
                    title={
                      inputState.type === 'bosonic-entangled'
                        ? 'Bosonic (Symmetric) Correlation'
                        : inputState.type === 'fermionic-entangled'
                        ? 'Fermionic (Antisymmetric) Correlation'
                        : 'Two-Photon Correlation'
                    }
                  />
                )}

                {/* Raw distribution table */}
                <div className="raw-distribution">
                  <h3>Output Probability Distribution</h3>
                  <div className="dist-table-scroll">
                    <table className="dist-table">
                      <thead>
                        <tr>
                          <th>Output State</th>
                          <th>Probability</th>
                          <th>Visual</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Array.from(result.rawDistribution.states.entries())
                          .sort(([, a], [, b]) => b - a)
                          .map(([state, prob]) => (
                            <tr key={state}>
                              <td className="state-cell">
                                <code>{state}</code>
                              </td>
                              <td className="prob-cell">
                                <code>{prob.toFixed(6)}</code>
                              </td>
                              <td className="bar-cell">
                                <div
                                  className="mini-bar"
                                  style={{
                                    width: `${prob * 100 / Math.max(...Array.from(result.rawDistribution.states.values()))}%`,
                                  }}
                                />
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'code' && (
          <div className="code-view">
            <div className="code-header">
              <span className="code-lang">Python — Perceval</span>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button className="copy-btn" onClick={handleDownload} title="Download Python Script">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" y1="15" x2="12" y2="3" />
                  </svg>
                  Download .py
                </button>
                <button className="copy-btn" onClick={handleCopy}>
                  {copied ? (
                    <>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--accent-green)" strokeWidth="2">
                        <path d="M20 6L9 17l-5-5" />
                      </svg>
                      Copied!
                    </>
                  ) : (
                    <>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="9" y="9" width="13" height="13" rx="2" />
                        <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
                      </svg>
                      Copy
                    </>
                  )}
                </button>
              </div>
            </div>
            <pre className="code-block">
              <code dangerouslySetInnerHTML={{ __html: highlightPython(code) }} />
            </pre>
          </div>
        )}

        {activeTab === 'circuit-info' && (
          <div className="info-view">
            <div className="info-section">
              <h3>Two-Particle Bosonic-Fermionic Quantum Walk</h3>
              <p>
                This experiment reproduces the results of <em>"Two-particle bosonic-fermionic quantum walk via integrated photonics"</em> by L. Sansoni et al. using the Perceval framework.
              </p>
            </div>

            <div className="info-section">
              <h3>How It Works</h3>
              <ol>
                <li><strong>Circuit:</strong> An array of balanced beam splitters (BS) arranged in a triangular pattern creates the quantum walk dynamics.</li>
                <li><strong>Input States:</strong>
                  <ul>
                    <li><strong>Single photon:</strong> One photon at the center walk position</li>
                    <li><strong>Bosonic:</strong> Symmetric entangled state |&#123;1&#125;,&#123;2&#125;⟩ + |&#123;2&#125;,&#123;1&#125;⟩ — shows <em>bunching</em></li>
                    <li><strong>Fermionic:</strong> Antisymmetric state |&#123;1&#125;,&#123;2&#125;⟩ - |&#123;2&#125;,&#123;1&#125;⟩ — shows <em>anti-bunching</em></li>
                  </ul>
                </li>
                <li><strong>Simulation:</strong> The circuit unitary is computed, and output probabilities are calculated via the permanent of submatrices (Ryser's formula).</li>
              </ol>
            </div>

            <div className="info-section">
              <h3>Key Observations</h3>
              <ul>
                <li><strong>Bosonic walkers</strong> tend to bunch together (higher probability of both photons at the same position)</li>
                <li><strong>Fermionic walkers</strong> tend to avoid each other (anti-bunching, zero probability at same position)</li>
                <li>These behaviors are fundamentally different from classical random walks</li>
              </ul>
            </div>

            <div className="info-section">
              <h3>References</h3>
              <ul className="reference-list">
                <li>L. Sansoni et al., <a href="https://arxiv.org/pdf/1106.5713.pdf" target="_blank" rel="noreferrer">"Two-particle bosonic-fermionic quantum walk via integrated photonics"</a>, PRL 2012</li>
                <li>N. Heurtel et al., <a href="https://arxiv.org/abs/2204.00602" target="_blank" rel="noreferrer">"Perceval: A Software Platform for Discrete Variable Photonic Quantum Computing"</a>, Quantum 2023</li>
                <li><a href="https://perceval.quandela.net/docs/v1.1/notebooks/Two-particle_bosonic-fermionic_quantum_walk.html" target="_blank" rel="noreferrer">Perceval Quantum Walk Tutorial</a></li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ResultsPanel;
