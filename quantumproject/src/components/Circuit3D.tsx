/* ========================================
   CIRCUIT 3D — THREE.JS CIRCUIT RENDERER (PREMIUM)
   ======================================== */

import { useRef, useMemo, useEffect, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Text, Box, Cylinder, Sphere, MeshTransmissionMaterial } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';
import type { CircuitState, InputStateConfig } from '../types';

interface Circuit3DProps {
  circuit: CircuitState;
  inputState: InputStateConfig;
  isSimulating?: boolean;
}

const SPACING_X = 2.5; // distance between steps
const SPACING_Z = 1.5; // distance between modes
const BS_SIZE = 1.0;

// Base Waveguide Material
const waveGuideMaterial = new THREE.MeshStandardMaterial({ 
  color: '#4dd0e1', 
  transparent: true, 
  opacity: 0.15,
  roughness: 0.2,
  metalness: 0.8
});

const psMaterial = new THREE.MeshPhysicalMaterial({
  color: '#b388ff',
  transmission: 0.9,
  opacity: 1,
  metalness: 0.2,
  roughness: 0.1,
  ior: 1.5,
  thickness: 0.5,
});

// Component to animate a branching laser pulse
function LaserPulse({ 
  z, 
  startX, 
  endX, 
  stepIdx,
  isSimulating, 
  totalDuration = 2000,
  numSteps
}: { 
  z: number, 
  startX: number, 
  endX: number, 
  stepIdx: number,
  isSimulating: boolean,
  totalDuration?: number,
  numSteps: number
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.MeshBasicMaterial>(null);
  const [startTime, setStartTime] = useState<number | null>(null);

  const stepDuration = totalDuration / (numSteps + 1);
  const myStartTimeDelay = stepIdx * stepDuration;

  useEffect(() => {
    if (isSimulating) {
      setStartTime(performance.now());
    } else {
      setStartTime(null);
      if (meshRef.current) {
        meshRef.current.visible = false;
      }
    }
  }, [isSimulating]);

  useFrame(() => {
    if (isSimulating && startTime && meshRef.current && materialRef.current) {
      const now = performance.now();
      const elapsed = now - startTime;
      
      if (elapsed > myStartTimeDelay && elapsed < myStartTimeDelay + stepDuration) {
        meshRef.current.visible = true;
        const progress = (elapsed - myStartTimeDelay) / stepDuration;
        
        // Elongate cylinder from start to current
        const currentX = startX + (endX - startX) * progress;
        const length = currentX - startX;
        
        meshRef.current.scale.y = Math.max(0.001, length);
        meshRef.current.position.x = startX + length / 2;
        materialRef.current.opacity = 1;
      } else if (elapsed >= myStartTimeDelay + stepDuration) {
         // Fade out effect
         const postProgress = (elapsed - (myStartTimeDelay + stepDuration)) / 600; // 600ms fade
         if (postProgress < 1) {
            meshRef.current.visible = true;
            meshRef.current.scale.y = endX - startX;
            meshRef.current.position.x = (startX + endX) / 2;
            materialRef.current.opacity = 1 - postProgress;
         } else {
            meshRef.current.visible = false;
         }
      } else {
        meshRef.current.visible = false;
      }
    }
  });

  return (
    <Cylinder ref={meshRef} args={[0.06, 0.06, 1, 16]} position={[startX, 0, z]} rotation={[0, 0, Math.PI / 2]} visible={false}>
      {/* HDR Color for Post-Processing Bloom [R, G, B] > 1 */}
      <meshBasicMaterial ref={materialRef} color={[0, 3, 3]} transparent opacity={1} />
    </Cylinder>
  );
}

// Interactive Beam Splitter using Premium Refractive Material
function BeamSplitter3D({ x, z1, z2, step, isSimulating, numSteps, totalDuration = 2000 }: { x: number, z1: number, z2: number, step: number, isSimulating: boolean, numSteps: number, totalDuration?: number }) {
  const materialRef = useRef<any>(null);
  const midZ = (z1 + z2) / 2;
  const [flashStartTime, setFlashStartTime] = useState<number | null>(null);

  useEffect(() => {
    if (isSimulating) {
      // Flash exactly when the laser wave hits the beam splitter (end of step)
      const stepDuration = totalDuration / (numSteps + 1);
      const delay = (step + 1) * stepDuration;
      const timeout = setTimeout(() => {
        setFlashStartTime(performance.now());
      }, delay);
      return () => clearTimeout(timeout);
    } else {
      setFlashStartTime(null);
      if (materialRef.current) {
        materialRef.current.emissiveIntensity = 0;
      }
    }
  }, [isSimulating, step, numSteps, totalDuration]);

  useFrame(() => {
    if (flashStartTime && materialRef.current) {
      const now = performance.now();
      const progress = (now - flashStartTime) / 500; // 500ms flash decay
      if (progress >= 0 && progress <= 1) {
        const intensity = Math.sin(progress * Math.PI) * 2;
        // HDR emission
        materialRef.current.emissive = new THREE.Color(0, intensity, intensity);
      } else {
        materialRef.current.emissive = new THREE.Color(0, 0, 0);
      }
    }
  });

  return (
    <group position={[x, 0, midZ]}>
      <Box args={[BS_SIZE, 0.6, Math.abs(z2 - z1) + 0.3]}>
        <MeshTransmissionMaterial 
          ref={materialRef}
          transmission={0.95} 
          thickness={0.8} 
          roughness={0.05} 
          ior={1.5} 
          color="#ffffff"
          chromaticAberration={0.05}
        />
      </Box>
      {/* Visual connection dots */}
      <Sphere args={[0.08]} position={[-BS_SIZE/2, 0, (z1-z2)/2]} material={waveGuideMaterial} />
      <Sphere args={[0.08]} position={[BS_SIZE/2, 0, (z1-z2)/2]} material={waveGuideMaterial} />
      <Sphere args={[0.08]} position={[-BS_SIZE/2, 0, (z2-z1)/2]} material={waveGuideMaterial} />
      <Sphere args={[0.08]} position={[BS_SIZE/2, 0, (z2-z1)/2]} material={waveGuideMaterial} />
    </group>
  );
}

export default function Circuit3D({ circuit, inputState, isSimulating = false }: Circuit3DProps) {
  const { numModes, numSteps, components } = circuit;

  const lengthX = numSteps * SPACING_X + 2;
  const startX = -lengthX / 2;
  const endX = lengthX / 2;

  const modeZ = (mode: number) => (mode - (numModes - 1) / 2) * SPACING_Z;
  const stepX = (step: number) => startX + 1 + step * SPACING_X;

  // Compute accurate quantum branching paths
  const laserSegments = useMemo(() => {
    if (!inputState.fockState) return [];

    const segments: { startX: number; endX: number; z: number; stepIdx: number }[] = [];
    
    // Determine active input modes
    let activeModes = new Set<number>();
    inputState.fockState.forEach((count, mode) => {
      if (count > 0) activeModes.add(mode);
    });

    // Segment 0: inputs to step 0
    activeModes.forEach(mode => {
      segments.push({ startX, endX: stepX(0), z: modeZ(mode), stepIdx: 0 });
    });

    // Calculate paths step by step mimicking superposition spreading
    for (let s = 0; s < numSteps; s++) {
      const bs_in_s = components.filter(c => c.step === s && c.type === 'BS');
      
      const newActiveModes = new Set(activeModes);
      for (const bs of bs_in_s) {
        if (activeModes.has(bs.mode) || activeModes.has(bs.mode + 1)) {
          // Both paths become active due to splitting
          newActiveModes.add(bs.mode);
          newActiveModes.add(bs.mode + 1);
        }
      }
      activeModes = newActiveModes;

      const currentX = stepX(s);
      const nextX = (s === numSteps - 1) ? endX : stepX(s + 1);

      activeModes.forEach(mode => {
        segments.push({ startX: currentX, endX: nextX, z: modeZ(mode), stepIdx: s + 1 });
      });
    }

    return segments;
  }, [inputState, numSteps, components, startX, endX]);

  return (
    <div className="circuit-3d-wrapper" style={{ width: '100%', height: '100%', background: 'radial-gradient(circle at center, #111827 0%, #030712 100%)' }}>
      <Canvas
        camera={{ position: [0, numModes * 1.5, numModes * 2], fov: 45 }}
        gl={{ antialias: true, alpha: false, toneMappingExposure: 1.5 }}
      >
        <ambientLight intensity={0.2} />
        <directionalLight position={[5, 10, 5]} intensity={1.5} />
        <pointLight position={[-5, 5, -5]} intensity={0.8} color="#b388ff" />

        <group>
          {/* Base Waveguides */}
          {Array.from({ length: numModes }, (_, i) => {
            const z = modeZ(i);
            return (
              <group key={`mode-${i}`}>
                {/* Tube */}
                <Cylinder 
                  args={[0.04, 0.04, lengthX, 16]} 
                  position={[0, 0, z]} 
                  rotation={[0, 0, Math.PI / 2]}
                  material={waveGuideMaterial}
                />
                
                {/* Input Label */}
                <Text
                  position={[startX - 0.5, 0, z]}
                  fontSize={0.4}
                  color="#ffffff"
                  anchorX="right"
                  anchorY="middle"
                >
                  m{i}
                </Text>

                {/* Input Photon Indicator */}
                {inputState.fockState && inputState.fockState[i] > 0 && (
                  <group position={[startX, 0, z]}>
                    <Sphere args={[0.3, 16, 16]}>
                      <meshBasicMaterial color={[0, 1, 1]} transparent opacity={0.2} />
                    </Sphere>
                    <Sphere args={[0.15, 16, 16]}>
                      <meshBasicMaterial color={[0, 2, 2]} />
                    </Sphere>
                    <Text
                      position={[0, 0.5, 0]}
                      fontSize={0.3}
                      color="#ffffff"
                      anchorX="center"
                      anchorY="middle"
                    >
                      {inputState.fockState[i]}
                    </Text>
                  </group>
                )}

                {/* Output indicator */}
                <Sphere args={[0.1, 16, 16]} position={[endX, 0, z]} material={waveGuideMaterial} />
              </group>
            );
          })}

          {/* Accurate Branching Laser Pulses */}
          {laserSegments.map((seg, idx) => (
            <LaserPulse 
              key={`pulse-${idx}`}
              z={seg.z}
              startX={seg.startX}
              endX={seg.endX}
              stepIdx={seg.stepIdx}
              numSteps={numSteps}
              isSimulating={isSimulating}
              totalDuration={1800} // slightly less than the 2000ms UI timeout
            />
          ))}

          {/* Premium Beam Splitters */}
          {components.map((comp) => {
            if (comp.type !== 'BS') return null;
            return (
              <BeamSplitter3D
                key={comp.id}
                x={stepX(comp.step)}
                z1={modeZ(comp.mode)}
                z2={modeZ(comp.mode + 1)}
                step={comp.step}
                numSteps={numSteps}
                isSimulating={isSimulating}
                totalDuration={1800}
              />
            );
          })}

          {/* Phase Shifters */}
          {components.map((comp) => {
            if (comp.type !== 'PS') return null;
            const x = stepX(comp.step);
            const z = modeZ(comp.mode);
            return (
              <group key={comp.id} position={[x, 0, z]}>
                <Box args={[0.8, 0.6, 0.4]} material={psMaterial} />
                <Text
                  position={[0, 0.4, 0]}
                  fontSize={0.25}
                  color="#b388ff"
                  anchorX="center"
                  anchorY="middle"
                >
                  φ
                </Text>
              </group>
            );
          })}
        </group>

        {/* Premium Bloom Effect */}
        <EffectComposer>
          <Bloom luminanceThreshold={0.5} mipmapBlur intensity={1.5} />
        </EffectComposer>

        <OrbitControls
          enablePan={true}
          enableZoom={true}
          enableRotate={true}
          maxPolarAngle={Math.PI / 2 + 0.1}
          minDistance={5}
          maxDistance={50}
        />
      </Canvas>
    </div>
  );
}
