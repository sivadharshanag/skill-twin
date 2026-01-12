import { useRef, Suspense, useMemo, useEffect, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Float, Text, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { Sparkles, Cpu, Zap, MessageCircle, Volume2 } from "lucide-react";
import { useSkillTwin } from "@/context/SkillTwinContext";

// Animated Eye Component
const AnimatedEye = ({ position, isSpeaking, mood }: { position: [number, number, number], isSpeaking: boolean, mood: string }) => {
  const eyeRef = useRef<THREE.Mesh>(null);
  const pupilRef = useRef<THREE.Mesh>(null);
  const [blinkState, setBlinkState] = useState(1);
  
  // Blinking effect
  useEffect(() => {
    const blinkInterval = setInterval(() => {
      setBlinkState(0.1);
      setTimeout(() => setBlinkState(1), 150);
    }, 3000 + Math.random() * 2000);
    
    return () => clearInterval(blinkInterval);
  }, []);
  
  useFrame((state) => {
    if (eyeRef.current) {
      // Eye scaling for blink
      eyeRef.current.scale.y = THREE.MathUtils.lerp(eyeRef.current.scale.y, blinkState, 0.3);
      
      // Subtle eye movement following a pattern
      if (pupilRef.current) {
        pupilRef.current.position.x = Math.sin(state.clock.elapsedTime * 2) * 0.02;
        pupilRef.current.position.y = Math.cos(state.clock.elapsedTime * 1.5) * 0.02;
      }
    }
  });

  const eyeColor = mood === "excited" ? "#22c55e" : 
                   mood === "concerned" ? "#f59e0b" : 
                   mood === "thinking" ? "#a855f7" : "#3b82f6";

  return (
    <group position={position}>
      {/* Eye socket */}
      <mesh>
        <sphereGeometry args={[0.18, 32, 32]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      {/* Eye ball */}
      <mesh ref={eyeRef} position={[0, 0, 0.02]}>
        <sphereGeometry args={[0.15, 32, 32]} />
        <meshStandardMaterial 
          color={eyeColor} 
          emissive={eyeColor} 
          emissiveIntensity={isSpeaking ? 3 : 1.5} 
        />
      </mesh>
      {/* Pupil */}
      <mesh ref={pupilRef} position={[0, 0, 0.14]}>
        <sphereGeometry args={[0.05, 16, 16]} />
        <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.5} />
      </mesh>
    </group>
  );
};

// Animated Mouth Component
const AnimatedMouth = ({ isSpeaking, mood }: { isSpeaking: boolean, mood: string }) => {
  const mouthRef = useRef<THREE.Mesh>(null);
  const [mouthOpen, setMouthOpen] = useState(0);
  
  useFrame((state) => {
    if (mouthRef.current && isSpeaking) {
      // Simulate talking animation
      const speakingAnim = Math.sin(state.clock.elapsedTime * 15) * 0.5 + 0.5;
      setMouthOpen(speakingAnim);
      mouthRef.current.scale.y = 0.3 + speakingAnim * 0.7;
    } else if (mouthRef.current) {
      mouthRef.current.scale.y = THREE.MathUtils.lerp(mouthRef.current.scale.y, mood === "happy" || mood === "excited" ? 0.8 : 0.4, 0.1);
    }
  });

  const mouthColor = mood === "excited" ? "#22c55e" : 
                     mood === "happy" ? "#14b8a6" : 
                     mood === "concerned" ? "#f59e0b" : "#3b82f6";

  return (
    <group position={[0, -0.3, 0.65]}>
      {/* Mouth base */}
      <mesh ref={mouthRef}>
        <boxGeometry args={[0.5, 0.12, 0.05]} />
        <meshStandardMaterial 
          color={mouthColor} 
          emissive={mouthColor} 
          emissiveIntensity={isSpeaking ? 2 : 0.8} 
        />
      </mesh>
      {/* Sound wave indicators when speaking */}
      {isSpeaking && (
        <>
          <mesh position={[0.35, 0, 0]}>
            <ringGeometry args={[0.05, 0.07, 16]} />
            <meshStandardMaterial color="#3b82f6" emissive="#3b82f6" emissiveIntensity={2} transparent opacity={0.6} />
          </mesh>
          <mesh position={[0.45, 0, 0]}>
            <ringGeometry args={[0.08, 0.1, 16]} />
            <meshStandardMaterial color="#3b82f6" emissive="#3b82f6" emissiveIntensity={1.5} transparent opacity={0.4} />
          </mesh>
        </>
      )}
    </group>
  );
};

// Expression Eyebrows
const Eyebrows = ({ mood }: { mood: string }) => {
  const leftRef = useRef<THREE.Mesh>(null);
  const rightRef = useRef<THREE.Mesh>(null);
  
  useFrame(() => {
    if (leftRef.current && rightRef.current) {
      const targetRotation = mood === "concerned" ? 0.3 : 
                            mood === "excited" ? -0.2 : 0;
      leftRef.current.rotation.z = THREE.MathUtils.lerp(leftRef.current.rotation.z, targetRotation, 0.1);
      rightRef.current.rotation.z = THREE.MathUtils.lerp(rightRef.current.rotation.z, -targetRotation, 0.1);
    }
  });

  return (
    <>
      <mesh ref={leftRef} position={[-0.35, 0.4, 0.65]}>
        <boxGeometry args={[0.2, 0.04, 0.02]} />
        <meshStandardMaterial color="#475569" />
      </mesh>
      <mesh ref={rightRef} position={[0.35, 0.4, 0.65]}>
        <boxGeometry args={[0.2, 0.04, 0.02]} />
        <meshStandardMaterial color="#475569" />
      </mesh>
    </>
  );
};

// Main Robot Head with expressions
const RobotAvatar = ({ isSpeaking, mood, userName }: { isSpeaking: boolean, mood: string, userName: string }) => {
  const headRef = useRef<THREE.Group>(null);
  const [headTilt, setHeadTilt] = useState(0);
  
  useFrame((state) => {
    if (headRef.current) {
      // Natural idle movement
      headRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.15;
      headRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.8) * 0.05;
      
      // Head tilt when speaking
      if (isSpeaking) {
        headRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 3) * 0.05;
      } else {
        headRef.current.rotation.z = THREE.MathUtils.lerp(headRef.current.rotation.z, 0, 0.1);
      }
      
      // Mood-based head position
      if (mood === "thinking") {
        headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, 0.1, 0.05);
      } else if (mood === "excited") {
        headRef.current.position.y += Math.sin(state.clock.elapsedTime * 4) * 0.02;
      }
    }
  });

  // Color based on mood
  const accentColor = mood === "excited" ? "#22c55e" : 
                      mood === "concerned" ? "#f59e0b" : 
                      mood === "thinking" ? "#a855f7" : "#3b82f6";

  return (
    <Float speed={2} rotationIntensity={0.1} floatIntensity={0.3}>
      <group ref={headRef}>
        {/* Main Head */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[1.6, 1.4, 1.3]} />
          <meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.1} />
        </mesh>
        
        {/* Face Plate */}
        <mesh position={[0, 0, 0.66]}>
          <boxGeometry args={[1.4, 1.2, 0.05]} />
          <meshStandardMaterial color="#0f172a" metalness={0.95} roughness={0.05} />
        </mesh>
        
        {/* Glowing edge trim */}
        <mesh position={[0, 0, 0.68]}>
          <boxGeometry args={[1.5, 1.3, 0.01]} />
          <meshStandardMaterial 
            color={accentColor} 
            emissive={accentColor} 
            emissiveIntensity={0.3} 
            transparent 
            opacity={0.3}
          />
        </mesh>
        
        {/* Eyes */}
        <AnimatedEye position={[-0.35, 0.15, 0.65]} isSpeaking={isSpeaking} mood={mood} />
        <AnimatedEye position={[0.35, 0.15, 0.65]} isSpeaking={isSpeaking} mood={mood} />
        
        {/* Eyebrows */}
        <Eyebrows mood={mood} />
        
        {/* Mouth */}
        <AnimatedMouth isSpeaking={isSpeaking} mood={mood} />
        
        {/* Cheek indicators */}
        <mesh position={[-0.55, -0.1, 0.65]}>
          <circleGeometry args={[0.08, 16]} />
          <meshStandardMaterial 
            color={mood === "excited" ? "#f472b6" : accentColor} 
            emissive={mood === "excited" ? "#f472b6" : accentColor}
            emissiveIntensity={mood === "excited" ? 1 : 0.3}
            transparent 
            opacity={0.6} 
          />
        </mesh>
        <mesh position={[0.55, -0.1, 0.65]}>
          <circleGeometry args={[0.08, 16]} />
          <meshStandardMaterial 
            color={mood === "excited" ? "#f472b6" : accentColor} 
            emissive={mood === "excited" ? "#f472b6" : accentColor}
            emissiveIntensity={mood === "excited" ? 1 : 0.3}
            transparent 
            opacity={0.6} 
          />
        </mesh>
        
        {/* Antenna Left */}
        <mesh position={[-0.55, 0.85, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 0.5]} />
          <meshStandardMaterial color="#475569" metalness={0.9} roughness={0.1} />
        </mesh>
        <mesh position={[-0.55, 1.15, 0]}>
          <sphereGeometry args={[0.1, 16, 16]} />
          <meshStandardMaterial 
            color={isSpeaking ? "#22c55e" : "#f59e0b"} 
            emissive={isSpeaking ? "#22c55e" : "#f59e0b"} 
            emissiveIntensity={isSpeaking ? 3 : 1.5} 
          />
        </mesh>
        
        {/* Antenna Right */}
        <mesh position={[0.55, 0.85, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 0.5]} />
          <meshStandardMaterial color="#475569" metalness={0.9} roughness={0.1} />
        </mesh>
        <mesh position={[0.55, 1.15, 0]}>
          <sphereGeometry args={[0.1, 16, 16]} />
          <meshStandardMaterial 
            color={isSpeaking ? "#22c55e" : "#f59e0b"} 
            emissive={isSpeaking ? "#22c55e" : "#f59e0b"} 
            emissiveIntensity={isSpeaking ? 3 : 1.5} 
          />
        </mesh>
        
        {/* Ear panels with details */}
        <mesh position={[-0.85, 0, 0]}>
          <boxGeometry args={[0.1, 0.7, 0.9]} />
          <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.2} />
        </mesh>
        <mesh position={[-0.91, 0, 0]}>
          <boxGeometry args={[0.02, 0.5, 0.7]} />
          <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.5} />
        </mesh>
        <mesh position={[0.85, 0, 0]}>
          <boxGeometry args={[0.1, 0.7, 0.9]} />
          <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.2} />
        </mesh>
        <mesh position={[0.91, 0, 0]}>
          <boxGeometry args={[0.02, 0.5, 0.7]} />
          <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.5} />
        </mesh>
        
        {/* Neck */}
        <mesh position={[0, -0.9, 0]}>
          <cylinderGeometry args={[0.3, 0.4, 0.5]} />
          <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
        </mesh>
        
        {/* Neck rings */}
        <mesh position={[0, -0.75, 0]}>
          <torusGeometry args={[0.35, 0.02, 8, 32]} />
          <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.5} />
        </mesh>
        
        {/* Shoulder hint */}
        <mesh position={[0, -1.2, 0]}>
          <boxGeometry args={[1.8, 0.2, 0.8]} />
          <meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.1} />
        </mesh>
      </group>
    </Float>
  );
};

// Floating Particles with dynamic color
const FloatingParticles = ({ mood }: { mood: string }) => {
  const particlesRef = useRef<THREE.Points>(null);
  
  useFrame((state) => {
    if (particlesRef.current) {
      particlesRef.current.rotation.y = state.clock.elapsedTime * 0.05;
      particlesRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.3) * 0.1;
    }
  });

  const particlePositions = useMemo(() => {
    const positions = new Float32Array(80 * 3);
    for (let i = 0; i < 80; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 8;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 8;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 8;
    }
    return positions;
  }, []);

  const particleColor = mood === "excited" ? "#22c55e" : 
                        mood === "concerned" ? "#f59e0b" : "#3b82f6";

  return (
    <points ref={particlesRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[particlePositions, 3]}
        />
      </bufferGeometry>
      <pointsMaterial size={0.06} color={particleColor} transparent opacity={0.7} />
    </points>
  );
};

// Energy Rings
const EnergyRings = ({ isSpeaking, mood }: { isSpeaking: boolean, mood: string }) => {
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const ring3Ref = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    const speed = isSpeaking ? 2 : 0.5;
    if (ring1Ref.current) {
      ring1Ref.current.rotation.z = state.clock.elapsedTime * speed;
      ring1Ref.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.5) * 0.3;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.z = -state.clock.elapsedTime * speed * 0.7;
      ring2Ref.current.rotation.y = Math.cos(state.clock.elapsedTime * 0.3) * 0.2;
    }
    if (ring3Ref.current) {
      ring3Ref.current.rotation.z = state.clock.elapsedTime * speed * 0.5;
    }
  });

  const ringColor = mood === "excited" ? "#22c55e" : 
                    mood === "concerned" ? "#f59e0b" : "#3b82f6";

  return (
    <>
      <mesh ref={ring1Ref} position={[0, -0.3, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.8, 0.02, 16, 100]} />
        <meshStandardMaterial color={ringColor} emissive={ringColor} emissiveIntensity={isSpeaking ? 1 : 0.4} transparent opacity={0.6} />
      </mesh>
      <mesh ref={ring2Ref} position={[0, -0.3, 0]} rotation={[Math.PI / 2.5, 0.3, 0]}>
        <torusGeometry args={[2.1, 0.015, 16, 100]} />
        <meshStandardMaterial color={ringColor} emissive={ringColor} emissiveIntensity={isSpeaking ? 0.8 : 0.3} transparent opacity={0.4} />
      </mesh>
      <mesh ref={ring3Ref} position={[0, -0.3, 0]} rotation={[Math.PI / 1.8, -0.2, 0]}>
        <torusGeometry args={[2.4, 0.01, 16, 100]} />
        <meshStandardMaterial color={ringColor} emissive={ringColor} emissiveIntensity={isSpeaking ? 0.6 : 0.2} transparent opacity={0.3} />
      </mesh>
    </>
  );
};

// Main Scene
const Scene = ({ isSpeaking, mood, userName }: { isSpeaking: boolean, mood: string, userName: string }) => {
  return (
    <>
      <ambientLight intensity={0.4} />
      <directionalLight position={[5, 5, 5]} intensity={1.2} />
      <directionalLight position={[-5, 3, -5]} intensity={0.6} color="#3b82f6" />
      <pointLight position={[0, 2, 3]} intensity={0.8} color="#14b8a6" />
      <pointLight position={[0, -2, 2]} intensity={0.3} color="#a855f7" />
      
      <RobotAvatar isSpeaking={isSpeaking} mood={mood} userName={userName} />
      <FloatingParticles mood={mood} />
      <EnergyRings isSpeaking={isSpeaking} mood={mood} />
      
      <OrbitControls 
        enableZoom={false} 
        enablePan={false}
        minPolarAngle={Math.PI / 3}
        maxPolarAngle={Math.PI / 1.7}
        autoRotate
        autoRotateSpeed={0.3}
      />
    </>
  );
};

// Typing animation component
const TypewriterText = ({ text, isActive }: { text: string, isActive: boolean }) => {
  const [displayText, setDisplayText] = useState("");
  const [currentIndex, setCurrentIndex] = useState(0);
  
  useEffect(() => {
    if (isActive && currentIndex < text.length) {
      const timeout = setTimeout(() => {
        setDisplayText(text.slice(0, currentIndex + 1));
        setCurrentIndex(currentIndex + 1);
      }, 30);
      return () => clearTimeout(timeout);
    }
  }, [isActive, currentIndex, text]);
  
  useEffect(() => {
    setDisplayText("");
    setCurrentIndex(0);
  }, [text]);
  
  return (
    <span>
      {displayText}
      {isActive && currentIndex < text.length && (
        <span className="animate-pulse">|</span>
      )}
    </span>
  );
};

interface SkillTwinAvatarProps {
  compact?: boolean;
}

export const SkillTwinAvatar = ({ compact = false }: SkillTwinAvatarProps) => {
  const { user, currentMessage, isRobotSpeaking, robotMood, skills } = useSkillTwin();
  
  const strongSkills = skills.filter(s => s.status === "strong").length;
  const developingSkills = skills.filter(s => s.status === "developing").length;
  const weakSkills = skills.filter(s => s.status === "weak").length;

  const statusConfig = {
    happy: { label: "Online", color: "text-ready", bgColor: "bg-ready/20" },
    thinking: { label: "Analyzing...", color: "text-primary", bgColor: "bg-primary/20" },
    concerned: { label: "Needs Attention", color: "text-caution", bgColor: "bg-caution/20" },
    excited: { label: "Great Progress!", color: "text-ready", bgColor: "bg-ready/20" },
    neutral: { label: "Ready", color: "text-muted-foreground", bgColor: "bg-muted/20" },
  };

  const currentStatus = statusConfig[robotMood];

  if (compact) {
    return (
      <div className="flex items-center gap-4 p-4 card-surface">
        <div className="w-16 h-16 rounded-xl overflow-hidden bg-gradient-to-br from-background to-card relative">
          <Suspense fallback={<div className="w-full h-full animate-pulse bg-muted" />}>
            <Canvas camera={{ position: [0, 0, 3], fov: 50 }}>
              <ambientLight intensity={0.5} />
              <directionalLight position={[2, 2, 2]} intensity={1} />
              <RobotAvatar isSpeaking={isRobotSpeaking} mood={robotMood} userName={user.name} />
            </Canvas>
          </Suspense>
        </div>
        <div className="flex-1">
          <p className="text-sm text-foreground/90 line-clamp-2">"{currentMessage.text}"</p>
        </div>
      </div>
    );
  }

  return (
    <div className="card-surface overflow-hidden">
      <div className="grid md:grid-cols-2 gap-0">
        {/* 3D Robot Canvas */}
        <div className="h-[350px] md:h-[380px] bg-gradient-to-br from-background via-card to-background relative">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(59,130,246,0.15),transparent_70%)]" />
          
          {/* Speaking indicator overlay */}
          {isRobotSpeaking && (
            <div className="absolute top-4 left-4 flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/20 backdrop-blur-sm border border-primary/30">
              <Volume2 className="w-4 h-4 text-primary animate-pulse" />
              <span className="text-xs font-medium text-primary">Speaking...</span>
            </div>
          )}
          
          <Suspense fallback={
            <div className="h-full flex items-center justify-center">
              <div className="text-center space-y-3">
                <div className="w-12 h-12 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
                <p className="text-sm text-muted-foreground">Initializing Twin...</p>
              </div>
            </div>
          }>
            <Canvas camera={{ position: [0, 0, 4.5], fov: 45 }}>
              <Scene isSpeaking={isRobotSpeaking} mood={robotMood} userName={user.name} />
            </Canvas>
          </Suspense>
        </div>

        {/* Message Panel */}
        <div className="p-6 flex flex-col justify-between border-t md:border-t-0 md:border-l border-border bg-gradient-to-b from-card to-card/50">
          <div className="space-y-4">
            {/* Status Badge */}
            <div className="flex items-center justify-between">
              <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full ${currentStatus.bgColor}`}>
                <span className={`w-2 h-2 rounded-full ${currentStatus.color === "text-ready" ? "bg-ready" : currentStatus.color === "text-caution" ? "bg-caution" : "bg-primary"} ${isRobotSpeaking ? "animate-pulse" : ""}`} />
                <span className={`text-xs font-medium ${currentStatus.color}`}>{currentStatus.label}</span>
              </div>
              {isRobotSpeaking && (
                <div className="flex gap-1">
                  <span className="w-1 h-3 bg-primary rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                  <span className="w-1 h-4 bg-primary rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                  <span className="w-1 h-3 bg-primary rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                </div>
              )}
            </div>

            {/* Title */}
            <div>
              <h3 className="text-xl font-bold text-foreground flex items-center gap-2">
                {user.name}'s Skill Twin
                <Sparkles className="w-5 h-5 text-caution" />
              </h3>
              <p className="text-sm text-muted-foreground">Your intelligent learning companion</p>
            </div>

            {/* Message with typing effect */}
            <div className="relative min-h-[80px]">
              <div className="absolute -left-2 top-0 bottom-0 w-1 bg-gradient-to-b from-primary via-primary/50 to-transparent rounded-full" />
              <div className="pl-4">
                <MessageCircle className="w-4 h-4 text-primary mb-2" />
                <p className="text-sm text-foreground/90 leading-relaxed">
                  "<TypewriterText text={currentMessage.text} isActive={isRobotSpeaking} />"
                </p>
              </div>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="space-y-3 pt-4">
            <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Twin Status</div>
            <div className="grid grid-cols-3 gap-3">
              <div className="text-center p-3 rounded-xl bg-ready/10 border border-ready/20">
                <p className="text-2xl font-bold text-ready">{strongSkills}</p>
                <p className="text-xs text-muted-foreground">Strong</p>
              </div>
              <div className="text-center p-3 rounded-xl bg-caution/10 border border-caution/20">
                <p className="text-2xl font-bold text-caution">{developingSkills}</p>
                <p className="text-xs text-muted-foreground">Developing</p>
              </div>
              <div className="text-center p-3 rounded-xl bg-warning/10 border border-warning/20">
                <p className="text-2xl font-bold text-warning">{weakSkills}</p>
                <p className="text-xs text-muted-foreground">Focus</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
