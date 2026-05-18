/* ========================================
   3D BAR CHART — THREE.JS VISUALIZATION
   ======================================== */

import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Text } from '@react-three/drei';
import * as THREE from 'three';
import type { WalkDistribution2D } from '../types';

interface Chart3DProps {
  data: WalkDistribution2D;
  title?: string;
  colorScheme?: 'cyan' | 'purple' | 'orange';
}

// Jet-like colormap
function jetColormap(t: number): [number, number, number] {
  const clamp = (v: number) => Math.max(0, Math.min(1, v));
  const r = clamp(1.5 - Math.abs(4 * t - 3));
  const g = clamp(1.5 - Math.abs(4 * t - 2));
  const b = clamp(1.5 - Math.abs(4 * t - 1));
  return [r, g, b];
}

// Individual bar component with animation
function Bar({
  position,
  height,
  color,
}: {
  position: [number, number, number];
  height: number;
  color: [number, number, number];
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const scaleRef = useRef(0);

  useFrame((_, delta) => {
    if (meshRef.current && scaleRef.current < 1) {
      scaleRef.current = Math.min(1, scaleRef.current + delta * 2);
      const currentHeight = height * scaleRef.current;
      meshRef.current.scale.y = Math.max(0.001, currentHeight / Math.max(height, 0.001));
      meshRef.current.position.y = currentHeight / 2;
    }
  });

  if (height < 0.001) return null;

  return (
    <mesh ref={meshRef} position={[position[0], height / 2, position[2]]}>
      <boxGeometry args={[0.7, height, 0.7]} />
      <meshStandardMaterial
        color={new THREE.Color(color[0], color[1], color[2])}
        transparent
        opacity={0.85}
        emissive={new THREE.Color(color[0] * 0.3, color[1] * 0.3, color[2] * 0.3)}
      />
    </mesh>
  );
}

// Grid line component using imperative approach
function GridLine({ points }: { points: Float32Array }) {
  const ref = useRef<THREE.BufferGeometry>(null);
  useMemo(() => {
    if (ref.current) {
      ref.current.setAttribute('position', new THREE.BufferAttribute(points, 3));
    }
  }, [points]);
  return (
    <line>
      <bufferGeometry ref={ref}>
        <bufferAttribute
          attach="attributes-position"
          args={[points, 3]}
        />
      </bufferGeometry>
      <lineBasicMaterial color="#1a2040" opacity={0.5} transparent />
    </line>
  );
}

// Grid and labels
function GridFloor({ positions }: { positions: number[] }) {
  const n = positions.length;
  return (
    <group>
      {/* Grid lines */}
      {positions.map((_, i) => (
        <group key={`grid-${i}`}>
          <GridLine points={new Float32Array([i - n / 2 + 0.5, 0, -n / 2 + 0.5, i - n / 2 + 0.5, 0, n / 2 - 0.5])} />
          <GridLine points={new Float32Array([-n / 2 + 0.5, 0, i - n / 2 + 0.5, n / 2 - 0.5, 0, i - n / 2 + 0.5])} />
        </group>
      ))}

      {/* Floor plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
        <planeGeometry args={[n + 1, n + 1]} />
        <meshStandardMaterial color="#0a0e1a" transparent opacity={0.8} />
      </mesh>

      {/* Axis labels */}
      {positions.map((pos, i) => (
        <group key={`label-${i}`}>
          <Text
            position={[i - n / 2 + 0.5, -0.1, n / 2 + 0.8]}
            rotation={[-Math.PI / 4, 0, 0]}
            fontSize={0.35}
            color="#5c6bc0"
            anchorX="center"
          >
            {pos}
          </Text>
          <Text
            position={[-n / 2 - 0.8, -0.1, i - n / 2 + 0.5]}
            rotation={[-Math.PI / 4, Math.PI / 4, 0]}
            fontSize={0.35}
            color="#5c6bc0"
            anchorX="center"
          >
            {pos}
          </Text>
        </group>
      ))}
    </group>
  );
}

const Chart3D = ({ data, title = '2-Photon Correlation' }: Chart3DProps) => {
  const { positions, probabilities } = data;
  const n = positions.length;

  const maxProb = useMemo(() => {
    let max = 0;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++)
        if (probabilities[i][j] > max) max = probabilities[i][j];
    return max || 1;
  }, [probabilities, n]);

  const bars = useMemo(() => {
    const result: { pos: [number, number, number]; height: number; color: [number, number, number] }[] = [];
    const scale = 4; // Scale height for visibility
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const prob = probabilities[i][j];
        if (prob > 1e-6) {
          const height = (prob / maxProb) * scale;
          const color = jetColormap(prob / maxProb);
          result.push({
            pos: [i - n / 2 + 0.5, 0, j - n / 2 + 0.5],
            height,
            color,
          });
        }
      }
    }
    return result;
  }, [probabilities, maxProb, n]);

  return (
    <div className="chart-3d-container">
      <div className="chart-3d-title">{title}</div>
      <div className="chart-3d-canvas">
        <Canvas
          camera={{ position: [n, n * 0.8, n * 1.2], fov: 40 }}
          gl={{ antialias: true, alpha: true }}
          style={{ background: 'transparent' }}
        >
          <ambientLight intensity={0.4} />
          <directionalLight position={[5, 10, 5]} intensity={0.8} />
          <pointLight position={[-5, 8, -5]} intensity={0.4} color="#b388ff" />

          <GridFloor positions={positions} />

          {bars.map((bar, i) => (
            <Bar
              key={i}
              position={bar.pos}
              height={bar.height}
              color={bar.color}

            />
          ))}

          <OrbitControls
            enablePan={true}
            enableZoom={true}
            enableRotate={true}
            autoRotate={true}
            autoRotateSpeed={0.5}
            minDistance={3}
            maxDistance={30}
          />
        </Canvas>
      </div>
      <div className="chart-3d-legend">
        <span className="legend-label">0</span>
        <div className="legend-gradient" />
        <span className="legend-label">{maxProb.toFixed(4)}</span>
      </div>
    </div>
  );
};

export default Chart3D;
