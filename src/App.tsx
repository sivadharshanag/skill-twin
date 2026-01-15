import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { SkillTwinProvider } from "@/context/SkillTwinContext";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import ErrorBoundary from "@/components/shared/ErrorBoundary";
// Student Pages
import Overview from "./pages/Overview";
import SkillTwin from "./pages/SkillTwin";
import Roadmap from "./pages/Roadmap";
import Simulations from "./pages/Simulations";
import Opportunities from "./pages/Opportunities";
import Login from "./pages/Login";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";
import Onboarding from "./pages/Onboarding";
import Practice from "./pages/Practice";
import Learn from "./pages/Learn";
import Courses from "./pages/Courses";
import CourseDetail from "./pages/CourseDetail";
import Quiz from "./pages/Quiz";
import PlacementPrep from "./pages/PlacementPrep";
import NotFound from "./pages/NotFound";
// Cognitive Lab Pages
import CognitiveLab from "./pages/CognitiveLab";
import CognitivePractice from "./pages/CognitivePractice";
import CognitiveHistory from "./pages/CognitiveHistory";
import CodeMirror from "./pages/CodeMirror";
import PressureEmulator from "./pages/PressureEmulator";
import InterviewSimulator from "./pages/InterviewSimulator";
import InterviewReplay from "./pages/InterviewReplay";
// Recruiter Pages
import RecruiterDashboard from "./pages/recruiter/RecruiterDashboard";
import JobManagement from "./pages/recruiter/JobManagement";
import ApplicationsReview from "./pages/recruiter/ApplicationsReview";
import RecruiterProfilePage from "./pages/recruiter/RecruiterProfilePage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 5 * 60 * 1000, // 5 minutes
      refetchOnWindowFocus: false,
    },
  },
});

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
  
  // Redirect to onboarding if not completed (except for onboarding and profile pages)
  if (user?.role === 'student' && !user?.onboarding?.completed) {
    const allowedPaths = ['/onboarding', '/profile'];
    if (!allowedPaths.some(path => window.location.pathname.startsWith(path))) {
      return <Navigate to="/onboarding" replace />;
    }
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
    // Redirect students to onboarding if not completed, otherwise to overview
    if (user?.role === 'student' && !user?.onboarding?.completed) {
      return <Navigate to="/onboarding" replace />;
    }
    return <Navigate to="/" replace />;
  }
  
  return <>{children}</>;
};

const AppRoutes = () => (
  <Routes>
    {/* Public Route */}
    <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
    
    {/* Onboarding - accessible without completion */}
    <Route path="/onboarding" element={<ProtectedRoute><Onboarding /></ProtectedRoute>} />
    
    {/* Student Routes */}
    <Route path="/" element={<StudentRoute><Overview /></StudentRoute>} />
    <Route path="/overview" element={<StudentRoute><Overview /></StudentRoute>} />
    <Route path="/skill-twin" element={<StudentRoute><SkillTwin /></StudentRoute>} />
    <Route path="/roadmap" element={<StudentRoute><Roadmap /></StudentRoute>} />
    <Route path="/simulations" element={<StudentRoute><Simulations /></StudentRoute>} />
    <Route path="/opportunities" element={<StudentRoute><Opportunities /></StudentRoute>} />
    <Route path="/practice" element={<StudentRoute><Practice /></StudentRoute>} />
    <Route path="/learn" element={<StudentRoute><Learn /></StudentRoute>} />
    <Route path="/courses" element={<StudentRoute><Courses /></StudentRoute>} />
    <Route path="/courses/:slug" element={<StudentRoute><CourseDetail /></StudentRoute>} />
    <Route path="/quiz/:quizId" element={<StudentRoute><Quiz /></StudentRoute>} />
    <Route path="/placement-prep" element={<StudentRoute><PlacementPrep /></StudentRoute>} />
    <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
    <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
    
    {/* Cognitive Lab Routes */}
    <Route path="/cognitive" element={<StudentRoute><CognitiveLab /></StudentRoute>} />
    <Route path="/cognitive/practice" element={<StudentRoute><CognitivePractice /></StudentRoute>} />
    <Route path="/cognitive/history" element={<StudentRoute><CognitiveHistory /></StudentRoute>} />
    <Route path="/cognitive/mirror" element={<StudentRoute><CodeMirror /></StudentRoute>} />
    <Route path="/cognitive/pressure" element={<StudentRoute><PressureEmulator /></StudentRoute>} />
    <Route path="/simulations/interview" element={<StudentRoute><InterviewSimulator /></StudentRoute>} />
    <Route path="/simulations/replay/:sessionId" element={<StudentRoute><InterviewReplay /></StudentRoute>} />
    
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
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ErrorBoundary>
          <AuthProvider>
            <ErrorBoundary>
              <SkillTwinProvider>
                <TooltipProvider>
                  <Toaster />
                  <Sonner />
                  <BrowserRouter>
                    <ErrorBoundary>
                      <AppRoutes />
                    </ErrorBoundary>
                  </BrowserRouter>
                </TooltipProvider>
              </SkillTwinProvider>
            </ErrorBoundary>
          </AuthProvider>
        </ErrorBoundary>
      </ThemeProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);
          </TooltipProvider>
        </SkillTwinProvider>
      </AuthProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
