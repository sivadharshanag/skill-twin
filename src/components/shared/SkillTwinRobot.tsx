import { useRef, Suspense, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Float, Environment, ContactShadows } from "@react-three/drei";
import * as THREE from "three";
import { Sparkles, Cpu, Zap, Wifi, WifiOff } from "lucide-react";
import { useSkillTwin } from "@/context/SkillTwinContext";

// Enhanced Robot Head with Speaking Animation
const RobotHead = ({ isSpeaking, mood }: { isSpeaking: boolean; mood: string }) => {
  const headRef = useRef<THREE.Group>(null);
  const leftEyeRef = useRef<THREE.Mesh>(null);
  const rightEyeRef = useRef<THREE.Mesh>(null);
  const mouthRef = useRef<THREE.Mesh>(null);
  const antennaLeftRef = useRef<THREE.Mesh>(null);
  const antennaRightRef = useRef<THREE.Mesh>(null);
  
  // Mood-based colors
  const moodColors = useMemo(() => ({
    happy: { eye: "#10b981", antenna: "#10b981" },
    excited: { eye: "#f59e0b", antenna: "#f59e0b" },
    thinking: { eye: "#3b82f6", antenna: "#3b82f6" },
    concerned: { eye: "#f97316", antenna: "#f97316" },
    neutral: { eye: "#6366f1", antenna: "#6366f1" },
  }), []);
  
  const currentColors = moodColors[mood as keyof typeof moodColors] || moodColors.neutral;
  
  useFrame((state) => {
    if (headRef.current) {
      // Gentle idle animation
      headRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.15;
      headRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.8) * 0.05;
      
      // Speaking animation - more pronounced head movement
      if (isSpeaking) {
        headRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 8) * 0.03;
        headRef.current.position.y += Math.sin(state.clock.elapsedTime * 6) * 0.02;
      }
    }
    
    // Eye blinking
    if (leftEyeRef.current && rightEyeRef.current) {
      const blinkCycle = Math.sin(state.clock.elapsedTime * 0.5);
      if (blinkCycle > 0.95) {
        leftEyeRef.current.scale.y = 0.1;
        rightEyeRef.current.scale.y = 0.1;
      } else {
        leftEyeRef.current.scale.y = 1;
        rightEyeRef.current.scale.y = 1;
      }
      
      // Excited eyes pulse
      if (mood === 'excited') {
        const pulse = 1 + Math.sin(state.clock.elapsedTime * 4) * 0.1;
        leftEyeRef.current.scale.setScalar(pulse);
        rightEyeRef.current.scale.setScalar(pulse);
      }
    }
    
    // Mouth animation for speaking
    if (mouthRef.current) {
      if (isSpeaking) {
        // Simulate talking with varying mouth height
        const talkSpeed = state.clock.elapsedTime * 12;
        const mouthOpen = Math.abs(Math.sin(talkSpeed)) * 0.15 + 0.05;
        mouthRef.current.scale.y = mouthOpen / 0.08;
        mouthRef.current.position.z = 0.66;
      } else {
        // Resting mouth based on mood
        mouthRef.current.scale.y = mood === 'happy' || mood === 'excited' ? 1.5 : 1;
      }
    }
    
    // Antenna glow when speaking
    if (antennaLeftRef.current && antennaRightRef.current) {
      const glowIntensity = isSpeaking 
        ? 2 + Math.sin(state.clock.elapsedTime * 10) * 1
        : 1 + Math.sin(state.clock.elapsedTime * 2) * 0.3;
      
      (antennaLeftRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = glowIntensity;
      (antennaRightRef.current.material as THREE.MeshStandardMaterial).emissiveIntensity = glowIntensity;
    }
  });

  return (
    <Float speed={1.5} rotationIntensity={0.1} floatIntensity={0.3}>
      <group ref={headRef}>
        {/* Main Head - Rounded box shape */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[1.6, 1.4, 1.3]} />
          <meshStandardMaterial 
            color="#1e293b" 
            metalness={0.9} 
            roughness={0.15}
          />
        </mesh>
        
        {/* Face Plate - Darker recessed area */}
        <mesh position={[0, 0, 0.66]}>
          <boxGeometry args={[1.4, 1.2, 0.08]} />
          <meshStandardMaterial 
            color="#0f172a" 
            metalness={0.95} 
            roughness={0.05}
          />
        </mesh>
        
        {/* Left Eye */}
        <mesh ref={leftEyeRef} position={[-0.4, 0.2, 0.72]}>
          <sphereGeometry args={[0.18, 32, 32]} />
          <meshStandardMaterial 
            color={currentColors.eye}
            emissive={currentColors.eye}
            emissiveIntensity={2}
          />
        </mesh>
        
        {/* Right Eye */}
        <mesh ref={rightEyeRef} position={[0.4, 0.2, 0.72]}>
          <sphereGeometry args={[0.18, 32, 32]} />
          <meshStandardMaterial 
            color={currentColors.eye}
            emissive={currentColors.eye}
            emissiveIntensity={2}
          />
        </mesh>
        
        {/* Eye Rings (pupils) */}
        <mesh position={[-0.4, 0.2, 0.78]}>
          <ringGeometry args={[0.06, 0.1, 32]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        <mesh position={[0.4, 0.2, 0.78]}>
          <ringGeometry args={[0.06, 0.1, 32]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        
        {/* Mouth / Speaker - Animated when speaking */}
        <mesh ref={mouthRef} position={[0, -0.35, 0.66]}>
          <boxGeometry args={[0.6, 0.08, 0.08]} />
          <meshStandardMaterial 
            color={isSpeaking ? "#10b981" : "#475569"}
            emissive={isSpeaking ? "#10b981" : "#000000"}
            emissiveIntensity={isSpeaking ? 1.5 : 0}
          />
        </mesh>
        
        {/* Sound wave bars when speaking */}
        {isSpeaking && (
          <>
            <mesh position={[-0.4, -0.35, 0.72]}>
              <boxGeometry args={[0.05, 0.15, 0.02]} />
              <meshStandardMaterial color="#10b981" emissive="#10b981" emissiveIntensity={2} />
            </mesh>
            <mesh position={[-0.25, -0.35, 0.72]}>
              <boxGeometry args={[0.05, 0.2, 0.02]} />
              <meshStandardMaterial color="#10b981" emissive="#10b981" emissiveIntensity={2} />
            </mesh>
            <mesh position={[0.25, -0.35, 0.72]}>
              <boxGeometry args={[0.05, 0.2, 0.02]} />
              <meshStandardMaterial color="#10b981" emissive="#10b981" emissiveIntensity={2} />
            </mesh>
            <mesh position={[0.4, -0.35, 0.72]}>
              <boxGeometry args={[0.05, 0.15, 0.02]} />
              <meshStandardMaterial color="#10b981" emissive="#10b981" emissiveIntensity={2} />
            </mesh>
          </>
        )}
        
        {/* Visor Display Line */}
        <mesh position={[0, -0.1, 0.72]}>
          <boxGeometry args={[1.0, 0.03, 0.02]} />
          <meshStandardMaterial 
            color="#14b8a6" 
            emissive="#14b8a6" 
            emissiveIntensity={0.8}
          />
        </mesh>
        
        {/* Antenna Left */}
        <mesh position={[-0.55, 0.85, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 0.5]} />
          <meshStandardMaterial color="#475569" metalness={0.9} roughness={0.1} />
        </mesh>
        <mesh ref={antennaLeftRef} position={[-0.55, 1.15, 0]}>
          <sphereGeometry args={[0.1, 16, 16]} />
          <meshStandardMaterial 
            color={currentColors.antenna}
            emissive={currentColors.antenna}
            emissiveIntensity={1.5}
          />
        </mesh>
        
        {/* Antenna Right */}
        <mesh position={[0.55, 0.85, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 0.5]} />
          <meshStandardMaterial color="#475569" metalness={0.9} roughness={0.1} />
        </mesh>
        <mesh ref={antennaRightRef} position={[0.55, 1.15, 0]}>
          <sphereGeometry args={[0.1, 16, 16]} />
          <meshStandardMaterial 
            color={currentColors.antenna}
            emissive={currentColors.antenna}
            emissiveIntensity={1.5}
          />
        </mesh>
        
        {/* Ear Panels with details */}
        <mesh position={[-0.85, 0, 0]}>
          <boxGeometry args={[0.12, 0.7, 0.9]} />
          <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.2} />
        </mesh>
        <mesh position={[0.85, 0, 0]}>
          <boxGeometry args={[0.12, 0.7, 0.9]} />
          <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.2} />
        </mesh>
        
        {/* Ear vents */}
        {[-0.3, 0, 0.3].map((y, i) => (
          <mesh key={`vent-l-${i}`} position={[-0.92, y, 0]}>
            <boxGeometry args={[0.02, 0.08, 0.6]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>
        ))}
        {[-0.3, 0, 0.3].map((y, i) => (
          <mesh key={`vent-r-${i}`} position={[0.92, y, 0]}>
            <boxGeometry args={[0.02, 0.08, 0.6]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>
        ))}
        
        {/* Neck */}
        <mesh position={[0, -0.9, 0]}>
          <cylinderGeometry args={[0.3, 0.4, 0.5]} />
          <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.2} />
        </mesh>
        
        {/* Neck rings */}
        <mesh position={[0, -0.75, 0]}>
          <torusGeometry args={[0.32, 0.03, 16, 32]} />
          <meshStandardMaterial color="#64748b" metalness={0.9} roughness={0.1} />
        </mesh>
        
        {/* Shoulder base hint */}
        <mesh position={[0, -1.2, 0]}>
          <boxGeometry args={[1.8, 0.15, 0.8]} />
          <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.2} />
        </mesh>
      </group>
    </Float>
  );
};

// Floating Particles around robot
const FloatingParticles = ({ count = 30 }: { count?: number }) => {
  const particlesRef = useRef<THREE.Points>(null);
  
  const positions = useMemo(() => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 6;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 4;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 4;
    }
    return pos;
  }, [count]);
  
  useFrame((state) => {
    if (particlesRef.current) {
      particlesRef.current.rotation.y = state.clock.elapsedTime * 0.02;
      particlesRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.1) * 0.1;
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
        size={0.05}
        color="#3b82f6"
        transparent
        opacity={0.6}
        sizeAttenuation
      />
    </points>
  );
};

// Energy Ring around robot
const EnergyRing = ({ isSpeaking }: { isSpeaking: boolean }) => {
  const ringRef = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    if (ringRef.current) {
      ringRef.current.rotation.z = state.clock.elapsedTime * 0.3;
      const scale = isSpeaking 
        ? 1 + Math.sin(state.clock.elapsedTime * 4) * 0.1
        : 1;
      ringRef.current.scale.setScalar(scale);
    }
  });
  
  return (
    <mesh ref={ringRef} position={[0, -0.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[1.8, 0.02, 16, 64]} />
      <meshStandardMaterial 
        color={isSpeaking ? "#10b981" : "#3b82f6"}
        emissive={isSpeaking ? "#10b981" : "#3b82f6"}
        emissiveIntensity={isSpeaking ? 2 : 0.8}
        transparent
        opacity={0.7}
      />
    </mesh>
  );
};

// Main 3D Scene
const Scene = ({ isSpeaking, mood }: { isSpeaking: boolean; mood: string }) => {
  return (
    <>
      <ambientLight intensity={0.4} />
      <pointLight position={[5, 5, 5]} intensity={1} color="#ffffff" />
      <pointLight position={[-5, 3, -5]} intensity={0.5} color="#3b82f6" />
      <spotLight
        position={[0, 5, 5]}
        angle={0.3}
        penumbra={0.5}
        intensity={1}
        castShadow
      />
      
      <RobotHead isSpeaking={isSpeaking} mood={mood} />
      <FloatingParticles count={40} />
      <EnergyRing isSpeaking={isSpeaking} />
      
      <ContactShadows
        position={[0, -1.5, 0]}
        opacity={0.4}
        scale={5}
        blur={2}
        far={4}
      />
      
      <OrbitControls 
        enableZoom={false}
        enablePan={false}
        minPolarAngle={Math.PI / 3}
        maxPolarAngle={Math.PI / 2}
        autoRotate={!isSpeaking}
        autoRotateSpeed={0.5}
      />
      
      <Environment preset="city" />
    </>
  );
};

// Speech Bubble Component
const SpeechBubble = ({ message, isVisible }: { message: string; isVisible: boolean }) => {
  if (!isVisible) return null;
  
  return (
    <div className="absolute bottom-4 left-4 right-4 animate-fade-in">
      <div className="bg-gradient-to-r from-primary/20 to-primary/10 backdrop-blur-sm border border-primary/30 rounded-2xl p-4 shadow-lg">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0 animate-pulse">
            <Sparkles className="w-4 h-4 text-primary" />
          </div>
          <p className="text-sm text-foreground/90 leading-relaxed">{message}</p>
        </div>
      </div>
    </div>
  );
};

// Status Indicator
const StatusIndicator = ({ isConnected, mood }: { isConnected: boolean; mood: string }) => {
  const moodLabels = {
    happy: "Ready to help",
    excited: "Great progress!",
    thinking: "Analyzing...",
    concerned: "Need attention",
    neutral: "Standing by",
  };
  
  return (
    <div className="absolute top-4 left-4 flex items-center gap-2">
      <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium
        ${isConnected ? 'bg-ready/15 text-ready border border-ready/30' : 'bg-warning/15 text-warning border border-warning/30'}`}>
        {isConnected ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
        {isConnected ? 'Connected' : 'Offline'}
      </div>
      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/15 text-primary border border-primary/30 text-xs font-medium">
        <Cpu className="w-3 h-3" />
        {moodLabels[mood as keyof typeof moodLabels] || moodLabels.neutral}
      </div>
    </div>
  );
};

// Main Component
interface SkillTwinRobotProps {
  message?: string;
  status?: "ready" | "thinking" | "warning";
  className?: string;
}

export const SkillTwinRobot = ({ className }: SkillTwinRobotProps) => {
  const { currentMessage, isRobotSpeaking, robotMood, isConnected } = useSkillTwin();
  
  return (
    <div className={`relative w-full h-[400px] rounded-2xl overflow-hidden bg-gradient-to-b from-slate-900/50 to-slate-900/80 border border-border ${className}`}>
      {/* 3D Canvas */}
      <Suspense fallback={
        <div className="w-full h-full flex items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center animate-pulse">
              <Zap className="w-6 h-6 text-primary" />
            </div>
            <p className="text-sm text-muted-foreground">Loading Skill Twin...</p>
          </div>
        </div>
      }>
        <Canvas
          camera={{ position: [0, 0, 4], fov: 45 }}
          gl={{ antialias: true, alpha: true }}
        >
          <Scene isSpeaking={isRobotSpeaking} mood={robotMood} />
        </Canvas>
      </Suspense>
      
      {/* Status Indicator */}
      <StatusIndicator isConnected={isConnected} mood={robotMood} />
      
      {/* Speech Bubble */}
      <SpeechBubble 
        message={currentMessage?.text || "Hello! I'm your Skill Twin. Practice skills to help me learn about you!"} 
        isVisible={true}
      />
      
      {/* Speaking Indicator */}
      {isRobotSpeaking && (
        <div className="absolute top-4 right-4 flex items-center gap-2 px-3 py-1.5 rounded-full bg-ready/15 text-ready border border-ready/30 text-xs font-medium animate-pulse">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-ready opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-ready"></span>
          </span>
          Speaking
        </div>
      )}
    </div>
  );
};

export default SkillTwinRobot;
