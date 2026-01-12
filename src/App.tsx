import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { SkillTwinProvider } from "@/context/SkillTwinContext";
import { AuthProvider, useAuth } from "@/context/AuthContext";
// Student Pages
import Overview from "./pages/Overview";
import SkillTwin from "./pages/SkillTwin";
import Roadmap from "./pages/Roadmap";
import Simulations from "./pages/Simulations";
import Opportunities from "./pages/Opportunities";
import Login from "./pages/Login";
import Profile from "./pages/Profile";
import NotFound from "./pages/NotFound";
// Recruiter Pages
import RecruiterDashboard from "./pages/recruiter/RecruiterDashboard";
import JobManagement from "./pages/recruiter/JobManagement";
import ApplicationsReview from "./pages/recruiter/ApplicationsReview";
import RecruiterProfilePage from "./pages/recruiter/RecruiterProfilePage";

const queryClient = new QueryClient();

// Protected Route Component
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, isLoading } = useAuth();
  
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  return <>{children}</>;
};

// Student-only Route - redirect recruiters to their dashboard
const StudentRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, isLoading, user } = useAuth();
  
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  if (user?.role === 'recruiter') {
    return <Navigate to="/recruiter" replace />;
  }
  
  return <>{children}</>;
};

// Recruiter-only Route - redirect students to their dashboard
const RecruiterRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, isLoading, user } = useAuth();
  
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  if (user?.role !== 'recruiter') {
    return <Navigate to="/" replace />;
  }
  
  return <>{children}</>;
};

// Public Route - redirect to appropriate dashboard if already logged in
const PublicRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, isLoading, user } = useAuth();
  
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }
  
  if (isAuthenticated) {
    // Redirect based on role
    if (user?.role === 'recruiter') {
      return <Navigate to="/recruiter" replace />;
    }
    return <Navigate to="/" replace />;
  }
  
  return <>{children}</>;
};

const AppRoutes = () => (
  <Routes>
    {/* Public Route */}
    <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
    
    {/* Student Routes */}
    <Route path="/" element={<StudentRoute><Overview /></StudentRoute>} />
    <Route path="/skill-twin" element={<StudentRoute><SkillTwin /></StudentRoute>} />
    <Route path="/roadmap" element={<StudentRoute><Roadmap /></StudentRoute>} />
    <Route path="/simulations" element={<StudentRoute><Simulations /></StudentRoute>} />
    <Route path="/opportunities" element={<StudentRoute><Opportunities /></StudentRoute>} />
    <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
    
    {/* Recruiter Routes */}
    <Route path="/recruiter" element={<RecruiterRoute><RecruiterDashboard /></RecruiterRoute>} />
    <Route path="/recruiter/jobs" element={<RecruiterRoute><JobManagement /></RecruiterRoute>} />
    <Route path="/recruiter/applications" element={<RecruiterRoute><ApplicationsReview /></RecruiterRoute>} />
    <Route path="/recruiter/profile" element={<RecruiterRoute><RecruiterProfilePage /></RecruiterRoute>} />
    
    {/* 404 */}
    <Route path="*" element={<NotFound />} />
  </Routes>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <SkillTwinProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </TooltipProvider>
      </SkillTwinProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
