import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { SkillTwinProvider } from "@/context/SkillTwinContext";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import ErrorBoundary from "@/components/shared/ErrorBoundary";

// Loading fallback component
const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="flex flex-col items-center gap-4">
      <div className="animate-spin w-12 h-12 border-4 border-primary border-t-transparent rounded-full" />
      <p className="text-sm text-muted-foreground">Loading...</p>
    </div>
  </div>
);

// Lazy load all pages for code splitting
// Critical pages (loaded immediately)
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import OAuthCallback from "./pages/OAuthCallback";

// Student Pages (lazy loaded)
const Overview = lazy(() => import("./pages/Overview"));
const SkillTwin = lazy(() => import("./pages/SkillTwin"));
const Roadmap = lazy(() => import("./pages/Roadmap"));
const Simulations = lazy(() => import("./pages/Simulations"));
const Opportunities = lazy(() => import("./pages/Opportunities"));
const Profile = lazy(() => import("./pages/Profile"));
const Settings = lazy(() => import("./pages/Settings"));
const Onboarding = lazy(() => import("./pages/Onboarding"));
const Practice = lazy(() => import("./pages/Practice"));
const Learn = lazy(() => import("./pages/Learn"));
const Courses = lazy(() => import("./pages/Courses"));
const CourseDetail = lazy(() => import("./pages/CourseDetail"));
const Quiz = lazy(() => import("./pages/Quiz"));
const PlacementPrep = lazy(() => import("./pages/PlacementPrep"));
const CommunityNotes = lazy(() => import("./pages/CommunityNotes"));
const ResumeTemplates = lazy(() => import("./pages/ResumeTemplates"));

// Cognitive Lab Pages (lazy loaded)
const CognitiveLab = lazy(() => import("./pages/CognitiveLab"));
const CognitivePractice = lazy(() => import("./pages/CognitivePractice"));
const CognitiveHistory = lazy(() => import("./pages/CognitiveHistory"));
const CodeMirror = lazy(() => import("./pages/CodeMirror"));
const PressureEmulator = lazy(() => import("./pages/PressureEmulator"));
const InterviewSimulator = lazy(() => import("./pages/InterviewSimulator"));
const InterviewReplay = lazy(() => import("./pages/InterviewReplay"));

// Recruiter Pages (lazy loaded)
const RecruiterDashboard = lazy(() => import("./pages/recruiter/RecruiterDashboard"));
const JobManagement = lazy(() => import("./pages/recruiter/JobManagement"));
const ApplicationsReview = lazy(() => import("./pages/recruiter/ApplicationsReview"));
const RecruiterProfilePage = lazy(() => import("./pages/recruiter/RecruiterProfilePage"));

// Admin Pages (lazy loaded)
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminUserManagement = lazy(() => import("./pages/admin/AdminUserManagement"));
const AdminSystemMonitor = lazy(() => import("./pages/admin/AdminSystemMonitor"));
const AdminDSAAnalytics = lazy(() => import("./pages/admin/AdminDSAAnalytics"));
const AdminInterviewAnalytics = lazy(() => import("./pages/admin/AdminInterviewAnalytics"));
const AdminPlacementAnalytics = lazy(() => import("./pages/admin/AdminPlacementAnalytics"));
const AdminCognitiveAnalytics = lazy(() => import("./pages/admin/AdminCognitiveAnalytics"));
const AdminAuditLogs = lazy(() => import("./pages/admin/AdminAuditLogs"));

// Enhanced QueryClient with aggressive caching
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 5 * 60 * 1000, // 5 minutes
      gcTime: 10 * 60 * 1000, // 10 minutes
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

  if (user?.role === 'admin') {
    return <Navigate to="/admin" replace />;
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

// Admin-only Route - redirect non-admins to their appropriate dashboard
const AdminRoute = ({ children }: { children: React.ReactNode }) => {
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

  if (user?.role !== 'admin') {
    // Redirect to appropriate dashboard based on role
    if (user?.role === 'recruiter') {
      return <Navigate to="/recruiter" replace />;
    }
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
    if (user?.role === 'admin') {
      return <Navigate to="/admin" replace />;
    }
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
  <Suspense fallback={<PageLoader />}>
    <Routes>
      {/* Public Route */}
      <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />

      {/* OAuth callback (student sign-in) */}
      <Route path="/auth/callback" element={<OAuthCallback />} />

      {/* Onboarding - accessible without completion */}
      <Route path="/onboarding" element={<ProtectedRoute><Suspense fallback={<PageLoader />}><Onboarding /></Suspense></ProtectedRoute>} />

      {/* Student Routes */}
      <Route path="/" element={<StudentRoute><Suspense fallback={<PageLoader />}><Overview /></Suspense></StudentRoute>} />
      <Route path="/overview" element={<StudentRoute><Suspense fallback={<PageLoader />}><Overview /></Suspense></StudentRoute>} />
      <Route path="/skill-twin" element={<StudentRoute><Suspense fallback={<PageLoader />}><SkillTwin /></Suspense></StudentRoute>} />
      <Route path="/roadmap" element={<StudentRoute><Suspense fallback={<PageLoader />}><Roadmap /></Suspense></StudentRoute>} />
      <Route path="/simulations" element={<StudentRoute><Suspense fallback={<PageLoader />}><Simulations /></Suspense></StudentRoute>} />
      <Route path="/opportunities" element={<StudentRoute><Suspense fallback={<PageLoader />}><Opportunities /></Suspense></StudentRoute>} />
      <Route path="/practice" element={<StudentRoute><Suspense fallback={<PageLoader />}><Practice /></Suspense></StudentRoute>} />
      <Route path="/learn" element={<StudentRoute><Suspense fallback={<PageLoader />}><Learn /></Suspense></StudentRoute>} />
      <Route path="/courses" element={<StudentRoute><Suspense fallback={<PageLoader />}><Courses /></Suspense></StudentRoute>} />
      <Route path="/courses/:slug" element={<StudentRoute><Suspense fallback={<PageLoader />}><CourseDetail /></Suspense></StudentRoute>} />
      <Route path="/quiz/:quizId" element={<StudentRoute><Suspense fallback={<PageLoader />}><Quiz /></Suspense></StudentRoute>} />
      <Route path="/placement-prep" element={<StudentRoute><Suspense fallback={<PageLoader />}><PlacementPrep /></Suspense></StudentRoute>} />
      <Route path="/community-notes" element={<StudentRoute><Suspense fallback={<PageLoader />}><CommunityNotes /></Suspense></StudentRoute>} />
      <Route path="/resume-templates" element={<StudentRoute><Suspense fallback={<PageLoader />}><ResumeTemplates /></Suspense></StudentRoute>} />
      <Route path="/profile" element={<ProtectedRoute><Suspense fallback={<PageLoader />}><Profile /></Suspense></ProtectedRoute>} />
      <Route path="/settings" element={<ProtectedRoute><Suspense fallback={<PageLoader />}><Settings /></Suspense></ProtectedRoute>} />

      {/* Cognitive Lab Routes */}
      <Route path="/cognitive" element={<StudentRoute><Suspense fallback={<PageLoader />}><CognitiveLab /></Suspense></StudentRoute>} />
      <Route path="/cognitive/practice" element={<StudentRoute><Suspense fallback={<PageLoader />}><CognitivePractice /></Suspense></StudentRoute>} />
      <Route path="/cognitive/history" element={<StudentRoute><Suspense fallback={<PageLoader />}><CognitiveHistory /></Suspense></StudentRoute>} />
      <Route path="/cognitive/mirror" element={<StudentRoute><Suspense fallback={<PageLoader />}><CodeMirror /></Suspense></StudentRoute>} />
      <Route path="/cognitive/pressure" element={<StudentRoute><Suspense fallback={<PageLoader />}><PressureEmulator /></Suspense></StudentRoute>} />
      <Route path="/simulations/interview" element={<StudentRoute><Suspense fallback={<PageLoader />}><InterviewSimulator /></Suspense></StudentRoute>} />
      <Route path="/simulations/replay/:sessionId" element={<StudentRoute><Suspense fallback={<PageLoader />}><InterviewReplay /></Suspense></StudentRoute>} />

      {/* Recruiter Routes */}
      <Route path="/recruiter" element={<RecruiterRoute><Suspense fallback={<PageLoader />}><RecruiterDashboard /></Suspense></RecruiterRoute>} />
      <Route path="/recruiter/jobs" element={<RecruiterRoute><Suspense fallback={<PageLoader />}><JobManagement /></Suspense></RecruiterRoute>} />
      <Route path="/recruiter/applications" element={<RecruiterRoute><Suspense fallback={<PageLoader />}><ApplicationsReview /></Suspense></RecruiterRoute>} />
      <Route path="/recruiter/profile" element={<RecruiterRoute><Suspense fallback={<PageLoader />}><RecruiterProfilePage /></Suspense></RecruiterRoute>} />

      {/* Admin Routes */}
      <Route path="/admin" element={<AdminRoute><Suspense fallback={<PageLoader />}><AdminDashboard /></Suspense></AdminRoute>} />
      <Route path="/admin/users" element={<AdminRoute><Suspense fallback={<PageLoader />}><AdminUserManagement /></Suspense></AdminRoute>} />
      <Route path="/admin/system" element={<AdminRoute><Suspense fallback={<PageLoader />}><AdminSystemMonitor /></Suspense></AdminRoute>} />
      <Route path="/admin/dsa" element={<AdminRoute><Suspense fallback={<PageLoader />}><AdminDSAAnalytics /></Suspense></AdminRoute>} />
      <Route path="/admin/interviews" element={<AdminRoute><Suspense fallback={<PageLoader />}><AdminInterviewAnalytics /></Suspense></AdminRoute>} />
      <Route path="/admin/placements" element={<AdminRoute><Suspense fallback={<PageLoader />}><AdminPlacementAnalytics /></Suspense></AdminRoute>} />
      <Route path="/admin/cognitive" element={<AdminRoute><Suspense fallback={<PageLoader />}><AdminCognitiveAnalytics /></Suspense></AdminRoute>} />
      <Route path="/admin/audit" element={<AdminRoute><Suspense fallback={<PageLoader />}><AdminAuditLogs /></Suspense></AdminRoute>} />

      {/* 404 */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  </Suspense>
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

export default App;
