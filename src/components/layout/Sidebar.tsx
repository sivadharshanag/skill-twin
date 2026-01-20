import { Link, useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import { 
  LayoutDashboard, 
  Brain, 
  Map, 
  FlaskConical, 
  Briefcase,
  Zap,
  User,
  LogOut,
  ChevronUp,
  Settings,
  Users,
  FileText,
  Building,
  Sparkles,
  BookOpen,
  Target,
  Share2,
  Award
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

// Student navigation items
const studentNavItems = [
  { path: "/", label: "Overview", icon: LayoutDashboard },
  { path: "/skill-twin", label: "Skill Twin", icon: Brain },
  { path: "/cognitive", label: "Practice Lab", icon: Sparkles },
  { path: "/roadmap", label: "Roadmap", icon: Map },
  { path: "/courses", label: "Courses", icon: BookOpen },
  { path: "/placement-prep", label: "Placement Prep", icon: Target },
  { path: "/resume-templates", label: "Resume Templates", icon: Award },
  { path: "/community-notes", label: "Community Notes", icon: Share2 },
  { path: "/simulations", label: "Simulations", icon: FlaskConical },
  { path: "/opportunities", label: "Opportunities", icon: Briefcase },
];

// Recruiter navigation items
const recruiterNavItems = [
  { path: "/recruiter", label: "Dashboard", icon: LayoutDashboard },
  { path: "/recruiter/jobs", label: "Job Postings", icon: Briefcase },
  { path: "/recruiter/applications", label: "Applications", icon: FileText },
  { path: "/recruiter/profile", label: "Company Profile", icon: Building },
];

export const Sidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, isAuthenticated } = useAuth();
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Determine which nav items to show based on user role
  const navItems = user?.role === 'recruiter' ? recruiterNavItems : studentNavItems;
  const homePath = user?.role === 'recruiter' ? '/recruiter' : '/';
  const profilePath = user?.role === 'recruiter' ? '/recruiter/profile' : '/profile';

  const userInitials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : 'AS';

  const userSubtitle = user?.role === 'recruiter' 
    ? 'Recruiter'
    : 'Student';

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-sidebar border-r border-border flex flex-col">
      {/* Logo */}
      <div className="p-6 border-b border-border">
        <Link to={homePath} className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
            <Zap className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-foreground tracking-tight">SKILLTWIN</h1>
            <p className="text-xs text-muted-foreground">
              {user?.role === 'recruiter' ? 'Recruiter Portal' : 'Skill Intelligence'}
            </p>
          </div>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;
          
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-item ${isActive ? 'nav-item-active' : ''}`}
            >
              <Icon className="w-5 h-5" />
              <span className="font-medium">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* User Section */}
      <div className="p-4 border-t border-border">
        <DropdownMenu open={isProfileOpen} onOpenChange={setIsProfileOpen}>
          <DropdownMenuTrigger asChild>
            <button className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200",
              "hover:bg-primary/10 focus:outline-none focus:ring-2 focus:ring-primary/20",
              isProfileOpen && "bg-primary/10"
            )}>
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center">
                <span className="text-sm font-semibold text-primary-foreground">{userInitials}</span>
              </div>
              <div className="flex-1 min-w-0 text-left">
                <p className="text-sm font-medium text-foreground truncate">
                  {user?.name || 'Alex Student'}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {userSubtitle}
                </p>
              </div>
              <ChevronUp className={cn(
                "w-4 h-4 text-muted-foreground transition-transform duration-200",
                isProfileOpen ? "rotate-180" : "rotate-0"
              )} />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent 
            align="start" 
            side="top" 
            className="w-56 mb-2"
            sideOffset={8}
          >
            <div className="px-2 py-1.5">
              <p className="text-sm font-medium text-foreground">{user?.name || 'Alex Student'}</p>
              <p className="text-xs text-muted-foreground">{user?.email || 'alex@university.edu'}</p>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link to={profilePath} className="cursor-pointer">
                <User className="w-4 h-4 mr-2" />
                Profile
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link to="/settings" className="cursor-pointer">
                <Settings className="w-4 h-4 mr-2" />
                Settings
              </Link>
            </DropdownMenuItem>
            {user?.role === 'student' && (
              <DropdownMenuItem asChild>
                <Link to="/community-notes" className="cursor-pointer">
                  <Share2 className="w-4 h-4 mr-2" />
                  Community Notes
                </Link>
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem 
              onClick={handleLogout}
              className="text-warning focus:text-warning cursor-pointer"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </aside>
  );
};
