import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Sphere, MeshDistortMaterial, Float, Stars } from '@react-three/drei';
import * as THREE from 'three';

// AI States for the orb
export type AIState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'evaluating' | 'positive' | 'negative';

interface AIOrb3DProps {
  state: AIState;
  intensity?: number; // 0-1 for animation intensity
}

// Color configurations for each state
const STATE_COLORS: Record<AIState, { primary: string; secondary: string; emissive: string }> = {
  idle: { primary: '#4a90d9', secondary: '#2c5282', emissive: '#1a365d' },
  listening: { primary: '#38b2ac', secondary: '#234e52', emissive: '#1d4044' },
  thinking: { primary: '#9f7aea', secondary: '#553c9a', emissive: '#44337a' },
  speaking: { primary: '#4fd1c5', secondary: '#285e61', emissive: '#234e52' },
  evaluating: { primary: '#ed8936', secondary: '#c05621', emissive: '#7b341e' },
  positive: { primary: '#48bb78', secondary: '#276749', emissive: '#22543d' },
  negative: { primary: '#fc8181', secondary: '#c53030', emissive: '#742a2a' }
};

// Animated Orb Mesh
const AnimatedOrb: React.FC<{ state: AIState; intensity: number }> = ({ state, intensity }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<any>(null);
  
  const colors = STATE_COLORS[state];
  
  // Animation parameters based on state
  const animParams = useMemo(() => {
    switch (state) {
      case 'listening':
        return { distort: 0.3, speed: 2, scale: 1.0 };
      case 'thinking':
        return { distort: 0.5, speed: 4, scale: 1.1 };
      case 'speaking':
        return { distort: 0.4, speed: 3, scale: 1.05 };
      case 'evaluating':
        return { distort: 0.6, speed: 5, scale: 1.15 };
      case 'positive':
        return { distort: 0.2, speed: 1.5, scale: 1.2 };
      case 'negative':
        return { distort: 0.7, speed: 6, scale: 0.95 };
      default:
        return { distort: 0.2, speed: 1, scale: 1.0 };
    }
  }, [state]);
  
  useFrame(({ clock }) => {
    if (meshRef.current) {
      const time = clock.getElapsedTime();
      
      // Breathing animation
      const breathe = Math.sin(time * animParams.speed) * 0.05 * intensity;
      meshRef.current.scale.setScalar(animParams.scale + breathe);
      
      // Gentle rotation
      meshRef.current.rotation.y = time * 0.2;
      meshRef.current.rotation.x = Math.sin(time * 0.5) * 0.1;
    }
  });
  
  return (
    <Sphere ref={meshRef} args={[1, 64, 64]}>
      <MeshDistortMaterial
        ref={materialRef}
        color={colors.primary}
        emissive={colors.emissive}
        emissiveIntensity={0.5 + intensity * 0.5}
        roughness={0.2}
        metalness={0.8}
        distort={animParams.distort * intensity}
        speed={animParams.speed}
      />
    </Sphere>
  );
};

// Particle ring around the orb
const ParticleRing: React.FC<{ state: AIState; intensity: number }> = ({ state, intensity }) => {
  const pointsRef = useRef<THREE.Points>(null);
  
  const particleCount = 100;
  const positions = useMemo(() => {
    const pos = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2;
      const radius = 1.5 + Math.random() * 0.3;
      pos[i * 3] = Math.cos(angle) * radius;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 0.5;
      pos[i * 3 + 2] = Math.sin(angle) * radius;
    }
    return pos;
  }, []);
  
  useFrame(({ clock }) => {
    if (pointsRef.current) {
      pointsRef.current.rotation.y = clock.getElapsedTime() * 0.3;
      pointsRef.current.rotation.x = Math.sin(clock.getElapsedTime() * 0.2) * 0.2;
    }
  });
  
  const color = STATE_COLORS[state].primary;
  
  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={particleCount}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.03 + intensity * 0.02}
        color={color}
        transparent
        opacity={0.6 + intensity * 0.4}
        sizeAttenuation
      />
    </points>
  );
};

// Outer glow effect
const GlowRing: React.FC<{ state: AIState; intensity: number }> = ({ state, intensity }) => {
  const ringRef = useRef<THREE.Mesh>(null);
  const colors = STATE_COLORS[state];
  
  useFrame(({ clock }) => {
    if (ringRef.current) {
      const pulse = Math.sin(clock.getElapsedTime() * 2) * 0.1 + 1;
      ringRef.current.scale.setScalar(pulse * (1.3 + intensity * 0.2));
    }
  });
  
  return (
    <mesh ref={ringRef}>
      <ringGeometry args={[1.2, 1.5, 64]} />
      <meshBasicMaterial
        color={colors.secondary}
        transparent
        opacity={0.2 + intensity * 0.3}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
};

// Main AI Orb Component
const AIOrb3D: React.FC<AIOrb3DProps> = ({ state = 'idle', intensity = 0.5 }) => {
  return (
    <div className="w-full h-full" style={{ minHeight: '400px' }}>
      {/* State indicator */}
      <div className="absolute top-4 left-4 z-10 flex items-center gap-2">
        <div 
          className="w-3 h-3 rounded-full animate-pulse"
          style={{ backgroundColor: STATE_COLORS[state].primary }}
        />
        <span className="text-sm text-white/80 capitalize font-medium">
          {state === 'listening' && '🎤 Listening...'}
          {state === 'thinking' && '🤔 Processing...'}
          {state === 'speaking' && '💬 Speaking...'}
          {state === 'evaluating' && '📊 Evaluating...'}
          {state === 'positive' && '✅ Great!'}
          {state === 'negative' && '💭 Let me clarify...'}
          {state === 'idle' && '⏳ Ready'}
        </span>
      </div>
      
      <Canvas
        camera={{ position: [0, 0, 4], fov: 50 }}
        dpr={[1, 2]}
        style={{ width: '100%', height: '100%' }}
      >
        {/* Lighting */}
        <ambientLight intensity={0.4} />
        <pointLight position={[10, 10, 10]} intensity={1} />
        <pointLight position={[-10, -10, -10]} intensity={0.5} color={STATE_COLORS[state].primary} />
        <spotLight
          position={[0, 5, 0]}
          intensity={0.8}
          angle={0.6}
          penumbra={1}
          color={STATE_COLORS[state].secondary}
        />
        
        {/* Background stars */}
        <Stars radius={100} depth={50} count={1000} factor={4} saturation={0} fade speed={1} />
        
        {/* Floating orb group */}
        <Float
          speed={2}
          rotationIntensity={0.5}
          floatIntensity={0.5}
          floatingRange={[-0.1, 0.1]}
        >
          <group>
            <AnimatedOrb state={state} intensity={intensity} />
            <ParticleRing state={state} intensity={intensity} />
            <GlowRing state={state} intensity={intensity} />
          </group>
        </Float>
      </Canvas>
    </div>
  );
};

export default AIOrb3D;
