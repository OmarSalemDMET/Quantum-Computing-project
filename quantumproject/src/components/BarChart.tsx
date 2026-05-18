/* ========================================
   BAR CHART — SVG-BASED 1D VISUALIZATION
   ======================================== */

import { useMemo } from 'react';
import type { WalkDistribution1D } from '../types';

interface BarChartProps {
  data: WalkDistribution1D;
  title?: string;
  color?: string;
  height?: number;
}

const CHART_PADDING = { top: 30, right: 20, bottom: 50, left: 55 };

const BarChart: React.FC<BarChartProps> = ({
  data,
  title = 'Walk Position Distribution',
  color = 'var(--accent-cyan)',
  height = 260,
}) => {
  const width = 460;
  const chartWidth = width - CHART_PADDING.left - CHART_PADDING.right;
  const chartHeight = height - CHART_PADDING.top - CHART_PADDING.bottom;

  const { positions, probabilities } = data;
  const maxProb = useMemo(() => Math.max(...probabilities, 0.01), [probabilities]);

  const barWidth = Math.min(30, chartWidth / positions.length - 4);

  return (
    <div className="bar-chart-container">
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        {/* Title */}
        <text
          x={width / 2}
          y={18}
          textAnchor="middle"
          fill="var(--text-primary)"
          fontSize="12"
          fontWeight="600"
          fontFamily="var(--font-ui)"
        >
          {title}
        </text>

        {/* Y-axis grid lines and labels */}
        {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
          const y = CHART_PADDING.top + chartHeight * (1 - tick / (Math.ceil(maxProb * 4) / 4));
          if (y < CHART_PADDING.top || y > CHART_PADDING.top + chartHeight) return null;
          return (
            <g key={`ytick-${tick}`}>
              <line
                x1={CHART_PADDING.left}
                y1={y}
                x2={CHART_PADDING.left + chartWidth}
                y2={y}
                stroke="var(--border-subtle)"
                strokeWidth="0.5"
              />
              <text
                x={CHART_PADDING.left - 8}
                y={y + 3.5}
                textAnchor="end"
                fill="var(--text-muted)"
                fontSize="10"
                fontFamily="var(--font-mono)"
              >
                {tick.toFixed(2)}
              </text>
            </g>
          );
        })}

        {/* Y-axis label */}
        <text
          x={14}
          y={CHART_PADDING.top + chartHeight / 2}
          textAnchor="middle"
          fill="var(--text-secondary)"
          fontSize="10"
          fontFamily="var(--font-ui)"
          transform={`rotate(-90, 14, ${CHART_PADDING.top + chartHeight / 2})`}
        >
          probability
        </text>

        {/* Bars */}
        {positions.map((pos, i) => {
          const x = CHART_PADDING.left + (i + 0.5) * (chartWidth / positions.length) - barWidth / 2;
          const barH = (probabilities[i] / (Math.ceil(maxProb * 4) / 4)) * chartHeight;
          const y = CHART_PADDING.top + chartHeight - barH;

          return (
            <g key={`bar-${pos}`}>
              {/* Bar */}
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={Math.max(barH, 0)}
                fill={color}
                opacity={0.75}
                rx={2}
              >
                <animate
                  attributeName="height"
                  from="0"
                  to={Math.max(barH, 0)}
                  dur="0.5s"
                  fill="freeze"
                />
                <animate
                  attributeName="y"
                  from={CHART_PADDING.top + chartHeight}
                  to={y}
                  dur="0.5s"
                  fill="freeze"
                />
              </rect>

              {/* Glow effect */}
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={Math.max(barH, 0)}
                fill={color}
                opacity={0.15}
                rx={2}
                filter="url(#glow)"
              />

              {/* Value label */}
              {probabilities[i] > 0.001 && (
                <text
                  x={x + barWidth / 2}
                  y={y - 5}
                  textAnchor="middle"
                  fill="var(--text-secondary)"
                  fontSize="8"
                  fontFamily="var(--font-mono)"
                >
                  {probabilities[i].toFixed(4)}
                </text>
              )}

              {/* X-axis label */}
              <text
                x={x + barWidth / 2}
                y={CHART_PADDING.top + chartHeight + 16}
                textAnchor="middle"
                fill="var(--text-secondary)"
                fontSize="10"
                fontFamily="var(--font-mono)"
              >
                {pos}
              </text>
            </g>
          );
        })}

        {/* X-axis label */}
        <text
          x={CHART_PADDING.left + chartWidth / 2}
          y={height - 6}
          textAnchor="middle"
          fill="var(--text-secondary)"
          fontSize="10"
          fontFamily="var(--font-ui)"
        >
          walk position
        </text>

        {/* Axes */}
        <line
          x1={CHART_PADDING.left}
          y1={CHART_PADDING.top}
          x2={CHART_PADDING.left}
          y2={CHART_PADDING.top + chartHeight}
          stroke="var(--border-medium)"
          strokeWidth="1"
        />
        <line
          x1={CHART_PADDING.left}
          y1={CHART_PADDING.top + chartHeight}
          x2={CHART_PADDING.left + chartWidth}
          y2={CHART_PADDING.top + chartHeight}
          stroke="var(--border-medium)"
          strokeWidth="1"
        />
      </svg>
    </div>
  );
};

export default BarChart;
