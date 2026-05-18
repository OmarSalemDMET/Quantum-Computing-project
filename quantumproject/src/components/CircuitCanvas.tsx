/* ========================================
   CIRCUIT CANVAS — SVG CIRCUIT RENDERER
   ======================================== */

import { motion, AnimatePresence } from 'framer-motion';
import type { CircuitState, InputStateConfig } from '../types';

interface CircuitCanvasProps {
  circuit: CircuitState;
  inputState: InputStateConfig;
  isSimulating?: boolean;
}

const MODE_SPACING = 40;
const STEP_WIDTH = 80;
const PADDING_LEFT = 120;
const PADDING_RIGHT = 60;
const PADDING_TOP = 40;
const BS_SIZE = 14;

const CircuitCanvas = ({ circuit, inputState, isSimulating }: CircuitCanvasProps) => {
  const { numModes, numSteps, components } = circuit;

  const width = PADDING_LEFT + numSteps * STEP_WIDTH + PADDING_RIGHT;
  const height = PADDING_TOP * 2 + (numModes - 1) * MODE_SPACING;


  const modeY = (mode: number) => PADDING_TOP + mode * MODE_SPACING;
  const stepX = (step: number) => PADDING_LEFT + step * STEP_WIDTH + STEP_WIDTH / 2;

  return (
    <div className="circuit-canvas-wrapper">
      <div className="canvas-header">
        <h2>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{marginRight: 8, verticalAlign: 'middle'}}>
            <circle cx="12" cy="12" r="3" />
            <path d="M12 1v4M12 19v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M1 12h4M19 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83" />
          </svg>
          Quantum Circuit
        </h2>
        <span className="canvas-info">{numModes} modes · {numSteps} steps · {components.length} components</span>
      </div>

      <div className="canvas-scroll">
        <motion.svg
          layout
          width={Math.max(width, 600)}
          height={Math.max(height, 200)}
          viewBox={`0 0 ${Math.max(width, 600)} ${Math.max(height, 200)}`}
          className="circuit-svg"
          transition={{ type: 'spring', stiffness: 100, damping: 20 }}
        >
          <defs>
            {/* Glow filter for photon paths */}
            <filter id="glow">
              <feGaussianBlur stdDeviation="2" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            {/* Gradient for mode lines */}
            <linearGradient id="mode-line-grad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="var(--accent-cyan)" stopOpacity="0.2" />
              <stop offset="15%" stopColor="var(--accent-cyan)" stopOpacity="0.5" />
              <stop offset="85%" stopColor="var(--accent-cyan)" stopOpacity="0.5" />
              <stop offset="100%" stopColor="var(--accent-cyan)" stopOpacity="0.2" />
            </linearGradient>
          </defs>

          {/* Mode labels (left side) */}
          {Array.from({ length: numModes }, (_, i) => (
            <g key={`label-${i}`}>
              <text
                x={PADDING_LEFT - 50}
                y={modeY(i) + 4}
                className="mode-label"
                textAnchor="end"
                fill="var(--text-secondary)"
                fontSize="11"
                fontFamily="var(--font-mono)"
              >
                m{i}
              </text>
              {/* Input state indicator */}
              {inputState.fockState && inputState.fockState[i] > 0 && (
                <motion.g
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring' }}
                >
                  <motion.circle
                    cx={PADDING_LEFT - 30}
                    cy={modeY(i)}
                    r={8}
                    fill="var(--accent-cyan)"
                    opacity={0.2}
                    animate={{
                      scale: [1, 1.5, 1],
                      opacity: [0.2, 0.5, 0.2]
                    }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                      ease: "easeInOut"
                    }}
                  />
                  <circle
                    cx={PADDING_LEFT - 30}
                    cy={modeY(i)}
                    r={4}
                    fill="var(--accent-cyan)"
                    filter="url(#glow)"
                  />
                  <text
                    x={PADDING_LEFT - 30}
                    y={modeY(i) + 3.5}
                    textAnchor="middle"
                    fill="white"
                    fontSize="7"
                    fontWeight="700"
                  >
                    {inputState.fockState[i]}
                  </text>
                </motion.g>
              )}
            </g>
          ))}

          {/* Mode lines (waveguides) */}
          {Array.from({ length: numModes }, (_, i) => (
            <g key={`mode-${i}`}>
              <line
                x1={PADDING_LEFT - 15}
                y1={modeY(i)}
                x2={PADDING_LEFT + numSteps * STEP_WIDTH + 15}
                y2={modeY(i)}
                stroke="url(#mode-line-grad)"
                strokeWidth="1.5"
              />
              <AnimatePresence>
                {isSimulating && (
                  <motion.line
                    x1={PADDING_LEFT - 15}
                    y1={modeY(i)}
                    y2={modeY(i)}
                    stroke="var(--accent-cyan)"
                    strokeWidth="3"
                    filter="url(#glow)"
                    initial={{ x2: PADDING_LEFT - 15, opacity: 0 }}
                    animate={{ 
                      x2: PADDING_LEFT + numSteps * STEP_WIDTH + 15, 
                      opacity: [0, 0.8, 0.8, 0] 
                    }}
                    exit={{ opacity: 0 }}
                    transition={{ 
                      duration: 1.8, 
                      ease: "easeInOut", 
                      times: [0, 0.1, 0.8, 1] 
                    }}
                  />
                )}
              </AnimatePresence>
            </g>
          ))}

          {/* Step column indicators */}
          {Array.from({ length: numSteps }, (_, s) => (
            <g key={`step-${s}`}>
              <text
                x={stepX(s)}
                y={PADDING_TOP - 18}
                textAnchor="middle"
                fill="var(--text-muted)"
                fontSize="10"
                fontFamily="var(--font-mono)"
              >
                step {s + 1}
              </text>
              <line
                x1={stepX(s)}
                y1={PADDING_TOP - 10}
                x2={stepX(s)}
                y2={modeY(numModes - 1) + 10}
                stroke="var(--border-subtle)"
                strokeWidth="0.5"
                strokeDasharray="4,4"
              />
            </g>
          ))}

          {/* Beam Splitters */}
          {components.map((comp) => {
            if (comp.type !== 'BS') return null;
            const x = stepX(comp.step);
            const y1 = modeY(comp.mode);
            const y2 = modeY(comp.mode + 1);
            const midY = (y1 + y2) / 2;

            return (
              <motion.g 
                key={comp.id} 
                className="bs-component"
                whileHover={{ scale: 1.15 }}
                style={{ transformOrigin: `${x}px ${midY}px` }}
              >
                {/* Connection lines */}
                <line
                  x1={x - BS_SIZE}
                  y1={y1}
                  x2={x + BS_SIZE}
                  y2={y2}
                  stroke="var(--accent-cyan)"
                  strokeWidth="2"
                  opacity="0.7"
                />
                <line
                  x1={x - BS_SIZE}
                  y1={y2}
                  x2={x + BS_SIZE}
                  y2={y1}
                  stroke="var(--accent-cyan)"
                  strokeWidth="2"
                  opacity="0.7"
                />

                {/* Center circle */}
                <motion.circle
                  cx={x}
                  cy={midY}
                  r={10}
                  fill="var(--bg-surface)"
                  stroke="var(--accent-cyan)"
                  strokeWidth="1.5"
                  animate={isSimulating ? {
                    scale: [1, 1.3, 1],
                    strokeWidth: [1.5, 3, 1.5],
                    filter: ["none", "drop-shadow(0 0 6px var(--accent-cyan))", "none"]
                  } : {}}
                  transition={{ 
                    duration: 0.6, 
                    delay: (comp.step / numSteps) * 1.5 
                  }}
                />

                {/* Label */}
                <text
                  x={x}
                  y={midY + 3.5}
                  textAnchor="middle"
                  fill="var(--accent-cyan)"
                  fontSize="8"
                  fontWeight="600"
                  fontFamily="var(--font-mono)"
                >
                  BS
                </text>

                {/* Dots at mode intersections */}
                <circle cx={x - BS_SIZE} cy={y1} r="2.5" fill="var(--accent-cyan)" opacity="0.6" />
                <circle cx={x + BS_SIZE} cy={y1} r="2.5" fill="var(--accent-cyan)" opacity="0.6" />
                <circle cx={x - BS_SIZE} cy={y2} r="2.5" fill="var(--accent-cyan)" opacity="0.6" />
                <circle cx={x + BS_SIZE} cy={y2} r="2.5" fill="var(--accent-cyan)" opacity="0.6" />
              </motion.g>
            );
          })}

          {/* Phase Shifters */}
          {components.map((comp) => {
            if (comp.type !== 'PS') return null;
            const x = stepX(comp.step);
            const y = modeY(comp.mode);

            return (
              <motion.g 
                key={comp.id} 
                className="ps-component"
                whileHover={{ scale: 1.15 }}
                style={{ transformOrigin: `${x}px ${y}px` }}
              >
                <motion.rect
                  x={x - 12}
                  y={y - 8}
                  width={24}
                  height={16}
                  rx={3}
                  fill="var(--bg-surface)"
                  stroke="var(--accent-purple)"
                  strokeWidth="1.5"
                  animate={isSimulating ? {
                    scale: [1, 1.3, 1],
                    strokeWidth: [1.5, 3, 1.5],
                    filter: ["none", "drop-shadow(0 0 6px var(--accent-purple))", "none"]
                  } : {}}
                  transition={{ 
                    duration: 0.6, 
                    delay: (comp.step / numSteps) * 1.5 
                  }}
                />
                <text
                  x={x}
                  y={y + 3.5}
                  textAnchor="middle"
                  fill="var(--accent-purple)"
                  fontSize="9"
                  fontWeight="600"
                  fontFamily="var(--font-mono)"
                >
                  φ
                </text>
              </motion.g>
            );
          })}

          {/* Output indicators */}
          {Array.from({ length: numModes }, (_, i) => (
            <g key={`out-${i}`}>
              <circle
                cx={PADDING_LEFT + numSteps * STEP_WIDTH + 30}
                cy={modeY(i)}
                r={5}
                fill="none"
                stroke="var(--text-muted)"
                strokeWidth="1"
                strokeDasharray="2,2"
              />
            </g>
          ))}


        </motion.svg>
      </div>
    </div>
  );
};

export default CircuitCanvas;
