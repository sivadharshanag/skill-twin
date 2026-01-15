import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Environment, MeshDistortMaterial } from '@react-three/drei';
import { useRef, Suspense } from 'react';
import * as THREE from 'three';

function RobotHead() {
  const headRef = useRef<THREE.Group>(null);
  const eyeLeftRef = useRef<THREE.Mesh>(null);
  const eyeRightRef = useRef<THREE.Mesh>(null);
  const coreRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const time = state.clock.getElapsedTime();

    // Subtle head movement - breathing and attention
    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(time * 0.5) * 0.1;
      headRef.current.rotation.x = Math.sin(time * 0.3) * 0.05;
    }

    // Eye tracking effect
    const targetX = Math.sin(time * 0.7) * 0.02;
    const targetY = Math.sin(time * 0.5) * 0.02;

    if (eyeLeftRef.current) {
      eyeLeftRef.current.position.x = -0.25 + targetX;
      eyeLeftRef.current.position.y = 0.15 + targetY;
    }
    if (eyeRightRef.current) {
      eyeRightRef.current.position.x = 0.25 + targetX;
      eyeRightRef.current.position.y = 0.15 + targetY;
    }

    // Core glow animation
    if (coreRef.current) {
      const scale = 1 + Math.sin(time * 2) * 0.05;
      coreRef.current.scale.set(scale, scale, scale);
    }
  });

  return (
    <group ref={headRef} position={[0, 0, 0]}>
      {/* Main head shell */}
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[1, 64, 64]} />
        <meshStandardMaterial
          color="#1a2332"
          metalness={0.9}
          roughness={0.1}
          envMapIntensity={1}
        />
      </mesh>

      {/* Face plate */}
      <mesh position={[0, 0, 0.6]} rotation={[0, 0, 0]}>
        <capsuleGeometry args={[0.5, 0.3, 16, 32]} />
        <meshStandardMaterial
          color="#0a0f1a"
          metalness={0.95}
          roughness={0.05}
        />
      </mesh>

      {/* Left Eye */}
      <mesh ref={eyeLeftRef} position={[-0.25, 0.15, 0.85]}>
        <sphereGeometry args={[0.12, 32, 32]} />
        <meshStandardMaterial
          color="#22d3ee"
          emissive="#22d3ee"
          emissiveIntensity={2}
        />
      </mesh>

      {/* Right Eye */}
      <mesh ref={eyeRightRef} position={[0.25, 0.15, 0.85]}>
        <sphereGeometry args={[0.12, 32, 32]} />
        <meshStandardMaterial
          color="#22d3ee"
          emissive="#22d3ee"
          emissiveIntensity={2}
        />
      </mesh>

      {/* Eye glow rings */}
      <mesh position={[-0.25, 0.15, 0.82]}>
        <ringGeometry args={[0.15, 0.18, 32]} />
        <meshStandardMaterial
          color="#22d3ee"
          emissive="#22d3ee"
          emissiveIntensity={0.5}
          transparent
          opacity={0.6}
        />
      </mesh>
      <mesh position={[0.25, 0.15, 0.82]}>
        <ringGeometry args={[0.15, 0.18, 32]} />
        <meshStandardMaterial
          color="#22d3ee"
          emissive="#22d3ee"
          emissiveIntensity={0.5}
          transparent
          opacity={0.6}
        />
      </mesh>

      {/* Central processing indicator */}
      <mesh position={[0, -0.2, 0.9]}>
        <boxGeometry args={[0.4, 0.08, 0.02]} />
        <meshStandardMaterial
          color="#22d3ee"
          emissive="#22d3ee"
          emissiveIntensity={1}
        />
      </mesh>

      {/* Antenna */}
      <mesh position={[0, 1.1, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 0.3]} />
        <meshStandardMaterial color="#1a2332" metalness={0.9} roughness={0.1} />
      </mesh>
      <mesh ref={coreRef} position={[0, 1.3, 0]}>
        <sphereGeometry args={[0.06, 16, 16]} />
        <meshStandardMaterial
          color="#22d3ee"
          emissive="#22d3ee"
          emissiveIntensity={3}
        />
      </mesh>

      {/* Side panels */}
      <mesh position={[-0.9, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.15, 0.2, 0.1]} />
        <meshStandardMaterial color="#1a2332" metalness={0.9} roughness={0.1} />
      </mesh>
      <mesh position={[0.9, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.15, 0.2, 0.1]} />
        <meshStandardMaterial color="#1a2332" metalness={0.9} roughness={0.1} />
      </mesh>

      {/* Neck connection */}
      <mesh position={[0, -0.9, 0]}>
        <cylinderGeometry args={[0.25, 0.35, 0.3]} />
        <meshStandardMaterial color="#1a2332" metalness={0.9} roughness={0.1} />
      </mesh>
    </group>
  );
}

function AmbientParticles() {
  const particlesRef = useRef<THREE.Points>(null);
  const count = 50;

  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 8;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 6;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 4;
  }

  useFrame((state) => {
    if (particlesRef.current) {
      particlesRef.current.rotation.y = state.clock.getElapsedTime() * 0.02;
    }
  });

  return (
    <points ref={particlesRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.03}
        color="#22d3ee"
        transparent
        opacity={0.6}
        sizeAttenuation
      />
    </points>
  );
}

function GlowOrb() {
  const orbRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (orbRef.current) {
      const scale = 1 + Math.sin(state.clock.getElapsedTime() * 1.5) * 0.1;
      orbRef.current.scale.set(scale, scale, scale);
    }
  });

  return (
    <mesh ref={orbRef} position={[0, 0, -1]}>
      <sphereGeometry args={[1.8, 32, 32]} />
      <MeshDistortMaterial
        color="#22d3ee"
        transparent
        opacity={0.05}
        distort={0.2}
        speed={2}
      />
    </mesh>
  );
}

export default function RobotAvatar3D() {
  return (
    <div className="w-full h-[400px] relative">
      <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent pointer-events-none" />
      <Canvas
        camera={{ position: [0, 0, 4], fov: 45 }}
        className="w-full h-full"
      >
        <Suspense fallback={null}>
          <ambientLight intensity={0.3} />
          <pointLight position={[10, 10, 10]} intensity={0.5} />
          <pointLight position={[-10, -10, -10]} intensity={0.2} color="#22d3ee" />
          <spotLight
            position={[0, 5, 5]}
            angle={0.3}
            penumbra={1}
            intensity={0.8}
            color="#22d3ee"
          />

          <Float
            speed={2}
            rotationIntensity={0.1}
            floatIntensity={0.5}
          >
            <RobotHead />
          </Float>

          <AmbientParticles />
          <GlowOrb />

          <Environment preset="night" />
        </Suspense>
      </Canvas>
    </div>
  );
}
