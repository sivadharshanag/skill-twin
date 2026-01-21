import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Stars, MeshDistortMaterial, GradientTexture, Environment, PerspectiveCamera } from "@react-three/drei";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  GraduationCap,
  Briefcase,
  Zap,
  ArrowRight,
  Mail,
  Lock,
  User,
  Loader2,
  Eye,
  EyeOff,
  Sparkles,
  Github,
  Chrome
} from "lucide-react";
import { cn } from "@/lib/utils";
import * as THREE from "three";

// Animated 3D Sphere Component
const AnimatedSphere = ({ position, color, speed = 1, distort = 0.4 }: {
  position: [number, number, number];
  color: string;
  speed?: number;
  distort?: number;
}) => {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.x = state.clock.elapsedTime * 0.2 * speed;
      meshRef.current.rotation.y = state.clock.elapsedTime * 0.3 * speed;
    }
  });

  return (
    <Float speed={2} rotationIntensity={1} floatIntensity={2}>
      <mesh ref={meshRef} position={position}>
        <sphereGeometry args={[1, 64, 64]} />
        <MeshDistortMaterial
          color={color}
          speed={2}
          distort={distort}
          radius={1}
          transparent
          opacity={0.8}
        />
      </mesh>
    </Float>
  );
};

// Floating Particles
const FloatingParticles = () => {
  const particlesRef = useRef<THREE.Points>(null);
  const count = 200;

  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count * 3; i += 3) {
    positions[i] = (Math.random() - 0.5) * 20;
    positions[i + 1] = (Math.random() - 0.5) * 20;
    positions[i + 2] = (Math.random() - 0.5) * 20;
  }

  useFrame((state) => {
    if (particlesRef.current) {
      particlesRef.current.rotation.y = state.clock.elapsedTime * 0.02;
      particlesRef.current.rotation.x = state.clock.elapsedTime * 0.01;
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
        color="#60a5fa"
        transparent
        opacity={0.6}
        sizeAttenuation
      />
    </points>
  );
};

// 3D Scene for Login Page
const LoginScene = ({ role }: { role: 'student' | 'recruiter' | null }) => {
  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 0, 8]} />
      <Environment preset="night" />
      <Stars radius={100} depth={50} count={2000} factor={4} saturation={0} fade speed={1} />

      <ambientLight intensity={0.3} />
      <directionalLight position={[10, 10, 5]} intensity={1} />
      <pointLight position={[-10, -10, -5]} intensity={0.5} color="#60a5fa" />

      <FloatingParticles />

      {/* Main decorative spheres */}
      <AnimatedSphere
        position={[-4, 2, -3]}
        color={role === 'student' ? "#3b82f6" : role === 'recruiter' ? "#8b5cf6" : "#60a5fa"}
        speed={0.8}
        distort={0.5}
      />
      <AnimatedSphere
        position={[4, -2, -2]}
        color={role === 'student' ? "#06b6d4" : role === 'recruiter' ? "#ec4899" : "#34d399"}
        speed={1.2}
        distort={0.3}
      />
      <AnimatedSphere
        position={[0, 3, -5]}
        color="#f59e0b"
        speed={0.5}
        distort={0.6}
      />

      {/* Small accent spheres */}
      <Float speed={3} floatIntensity={3}>
        <mesh position={[-3, -3, -4]}>
          <sphereGeometry args={[0.3, 32, 32]} />
          <meshStandardMaterial color="#f472b6" emissive="#f472b6" emissiveIntensity={0.5} />
        </mesh>
      </Float>

      <Float speed={4} floatIntensity={2}>
        <mesh position={[3, 3, -3]}>
          <sphereGeometry args={[0.2, 32, 32]} />
          <meshStandardMaterial color="#a78bfa" emissive="#a78bfa" emissiveIntensity={0.5} />
        </mesh>
      </Float>
    </>
  );
};

const Login = () => {
  const navigate = useNavigate();
  const { login, signup, isLoading } = useAuth();

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

  const [selectedRole, setSelectedRole] = useState<'student' | 'recruiter' | null>(null);
  const [isSignup, setIsSignup] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
  });
  const [error, setError] = useState('');

  const handleRoleSelect = (role: 'student' | 'recruiter') => {
    setSelectedRole(role);
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!selectedRole) {
      setError('Please select your role first');
      return;
    }

    if (!formData.email || !formData.password) {
      setError('Please fill in all required fields');
      return;
    }

    if (isSignup && !formData.name) {
      setError('Please enter your name');
      return;
    }

    try {
      if (isSignup) {
        await signup(formData.name, formData.email, formData.password, selectedRole);
      } else {
        await login(formData.email, formData.password);
      }
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please try again.');
    }
  };

  const startOAuth = (provider: 'google' | 'github') => {
    if (selectedRole !== 'student') return;
    const url = `${API_URL}/auth/oauth/${provider}/start?redirect=${encodeURIComponent('/')}`;
    window.location.href = url;
  };

  return (
    <div className="min-h-screen w-full relative overflow-hidden bg-background">
      {/* 3D Background */}
      <div className="absolute inset-0 z-0">
        <Canvas>
          <LoginScene role={selectedRole} />
        </Canvas>
      </div>

      {/* Gradient Overlays */}
      <div className="absolute inset-0 bg-gradient-to-br from-background/80 via-background/60 to-background/80 z-10" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/20 via-transparent to-transparent z-10" />

      {/* Content */}
      <div className="relative z-20 min-h-screen flex flex-col items-center justify-center p-4">
        {/* Logo */}
        <div className="mb-8 flex items-center gap-3 animate-fade-in">
          <div className="w-14 h-14 rounded-2xl bg-primary/20 backdrop-blur-sm flex items-center justify-center border border-primary/30">
            <Zap className="w-7 h-7 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground tracking-tight">SKILLTWIN</h1>
            <p className="text-sm text-muted-foreground">Skill Intelligence Platform</p>
          </div>
        </div>

        {/* Main Card */}
        <div className="w-full max-w-md">
          <div className="card-surface backdrop-blur-xl border border-border/50 p-8 rounded-2xl shadow-2xl animate-slide-up">
            {/* Header */}
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-foreground mb-2">
                {isSignup ? 'Create Account' : 'Welcome Back'}
              </h2>
              <p className="text-muted-foreground">
                {selectedRole
                  ? `Continue as a ${selectedRole}`
                  : 'Select your role to continue'}
              </p>
            </div>

            {/* Role Selection */}
            <div className="grid grid-cols-2 gap-4 mb-8">
              <button
                onClick={() => handleRoleSelect('student')}
                className={cn(
                  "relative p-6 rounded-xl border-2 transition-all duration-300 group overflow-hidden",
                  selectedRole === 'student'
                    ? "border-primary bg-primary/10"
                    : "border-border hover:border-primary/50 hover:bg-primary/5"
                )}
              >
                {/* Animated background */}
                <div className={cn(
                  "absolute inset-0 bg-gradient-to-br from-blue-500/20 to-cyan-500/20 opacity-0 transition-opacity duration-300",
                  selectedRole === 'student' && "opacity-100"
                )} />

                <div className="relative z-10 flex flex-col items-center gap-3">
                  <div className={cn(
                    "w-14 h-14 rounded-xl flex items-center justify-center transition-all duration-300",
                    selectedRole === 'student'
                      ? "bg-primary text-primary-foreground"
                      : "bg-primary/15 text-primary group-hover:bg-primary/25"
                  )}>
                    <GraduationCap className="w-7 h-7" />
                  </div>
                  <span className="font-semibold text-foreground">Student</span>
                  <span className="text-xs text-muted-foreground text-center">
                    Track skills & get job-ready
                  </span>
                </div>

                {selectedRole === 'student' && (
                  <div className="absolute top-2 right-2">
                    <Sparkles className="w-4 h-4 text-primary animate-pulse" />
                  </div>
                )}
              </button>

              <button
                onClick={() => handleRoleSelect('recruiter')}
                className={cn(
                  "relative p-6 rounded-xl border-2 transition-all duration-300 group overflow-hidden",
                  selectedRole === 'recruiter'
                    ? "border-purple-500 bg-purple-500/10"
                    : "border-border hover:border-purple-500/50 hover:bg-purple-500/5"
                )}
              >
                {/* Animated background */}
                <div className={cn(
                  "absolute inset-0 bg-gradient-to-br from-purple-500/20 to-pink-500/20 opacity-0 transition-opacity duration-300",
                  selectedRole === 'recruiter' && "opacity-100"
                )} />

                <div className="relative z-10 flex flex-col items-center gap-3">
                  <div className={cn(
                    "w-14 h-14 rounded-xl flex items-center justify-center transition-all duration-300",
                    selectedRole === 'recruiter'
                      ? "bg-purple-500 text-white"
                      : "bg-purple-500/15 text-purple-500 group-hover:bg-purple-500/25"
                  )}>
                    <Briefcase className="w-7 h-7" />
                  </div>
                  <span className="font-semibold text-foreground">Recruiter</span>
                  <span className="text-xs text-muted-foreground text-center">
                    Find verified talent
                  </span>
                </div>

                {selectedRole === 'recruiter' && (
                  <div className="absolute top-2 right-2">
                    <Sparkles className="w-4 h-4 text-purple-500 animate-pulse" />
                  </div>
                )}
              </button>
            </div>

            {/* Login Form */}
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Student-only OAuth */}
              {selectedRole === 'student' && (
                <div className="space-y-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => startOAuth('google')}
                    disabled={isLoading}
                    className="w-full h-12"
                  >
                    <Chrome className="w-5 h-5 mr-2" />
                    Continue with Google
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => startOAuth('github')}
                    disabled={isLoading}
                    className="w-full h-12"
                  >
                    <Github className="w-5 h-5 mr-2" />
                    Continue with GitHub
                  </Button>

                  <div className="flex items-center gap-3">
                    <div className="h-px flex-1 bg-border/60" />
                    <span className="text-xs text-muted-foreground">or</span>
                    <div className="h-px flex-1 bg-border/60" />
                  </div>
                </div>
              )}

              {isSignup && (
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-sm font-medium">Full Name</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <Input
                      id="name"
                      type="text"
                      placeholder="Enter your full name"
                      value={formData.name}
                      onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                      className="pl-11 h-12 bg-background/50 border-border/50 focus:border-primary"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="Enter your email"
                    value={formData.email}
                    onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                    className="pl-11 h-12 bg-background/50 border-border/50 focus:border-primary"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={formData.password}
                    onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
                    className="pl-11 pr-11 h-12 bg-background/50 border-border/50 focus:border-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-lg bg-warning/10 border border-warning/30 text-warning text-sm">
                  {error}
                </div>
              )}

              <Button
                type="submit"
                disabled={isLoading || !selectedRole}
                className={cn(
                  "w-full h-12 text-base font-semibold transition-all duration-300",
                  selectedRole === 'recruiter' && "bg-purple-500 hover:bg-purple-600"
                )}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    {isSignup ? 'Creating Account...' : 'Signing In...'}
                  </>
                ) : (
                  <>
                    {isSignup ? 'Create Account' : 'Sign In'}
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </>
                )}
              </Button>
            </form>

            {/* Toggle Signup/Login */}
            <div className="mt-6 text-center">
              <p className="text-muted-foreground">
                {isSignup ? 'Already have an account?' : "Don't have an account?"}
                <button
                  onClick={() => {
                    setIsSignup(!isSignup);
                    setError('');
                  }}
                  className="ml-2 text-primary hover:underline font-medium"
                >
                  {isSignup ? 'Sign In' : 'Sign Up'}
                </button>
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <p className="mt-8 text-sm text-muted-foreground animate-fade-in">
          © 2026 SkillTwin. Empowering students with AI-driven skill intelligence.
        </p>
      </div>
    </div>
  );
};

export default Login;
