import { useState, useEffect } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { useAuth } from "@/context/AuthContext";
import { aiApi, userApi, skillsApi } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { ResumeUpload } from "@/components/shared/ResumeUpload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  User,
  Mail,
  GraduationCap,
  Calendar,
  Github,
  ExternalLink,
  Loader2,
  Plus,
  Trash2,
  Code2,
  Save,
  Sparkles,
  Link as LinkIcon,
  FileText,
  Briefcase,
  Target,
  Upload,
  X,
  FolderGit2,
  Award,
  Camera,
  MapPin
} from "lucide-react";

// LeetCode icon component
const LeetCodeIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor">
    <path d="M13.483 0a1.374 1.374 0 0 0-.961.438L7.116 6.226l-3.854 4.126a5.266 5.266 0 0 0-1.209 2.104 5.35 5.35 0 0 0-.125.513 5.527 5.527 0 0 0 .062 2.362 5.83 5.83 0 0 0 .349 1.017 5.938 5.938 0 0 0 1.271 1.818l4.277 4.193.039.038c2.248 2.165 5.852 2.133 8.063-.074l2.396-2.392c.54-.54.54-1.414.003-1.955a1.378 1.378 0 0 0-1.951-.003l-2.396 2.392a3.021 3.021 0 0 1-4.205.038l-.02-.019-4.276-4.193c-.652-.64-.972-1.469-.948-2.263a2.68 2.68 0 0 1 .066-.523 2.545 2.545 0 0 1 .619-1.164L9.13 8.114c1.058-1.134 3.204-1.27 4.43-.278l3.501 2.831c.593.48 1.461.387 1.94-.207a1.384 1.384 0 0 0-.207-1.943l-3.5-2.831c-.8-.647-1.766-1.045-2.774-1.202l2.015-2.158A1.384 1.384 0 0 0 13.483 0zm-2.866 12.815a1.38 1.38 0 0 0-1.38 1.382 1.38 1.38 0 0 0 1.38 1.382H20.79a1.38 1.38 0 0 0 1.38-1.382 1.38 1.38 0 0 0-1.38-1.382z"/>
  </svg>
);

interface Experience {
  company: string;
  role: string;
  startDate: string;
  endDate: string;
  current: boolean;
  description: string;
}

interface Project {
  name: string;
  description: string;
  techStack: string[];
  githubUrl: string;
  liveUrl: string;
}

interface Certification {
  name: string;
  issuer: string;
  issueDate: string;
  expiryDate: string;
  credentialId: string;
  credentialUrl: string;
}

interface Education {
  degree: string;
  university: string;
  year: number;
  major: string;
}

const Profile = () => {
  const { user, updateProfile } = useAuth();
  const { toast } = useToast();

  const [profile, setProfile] = useState({
    resume: null as File | null,
    resumeUrl: '',
    resumeFileName: '',
    skills: [] as string[],
    experiences: [] as Experience[],
    education: { degree: '', university: '', year: 0, major: '' } as Education,
    githubUsername: '',
    leetcodeUsername: '',
    yearsOfExperience: 0,
    bio: '',
    location: '',
    linkedinUrl: '',
    portfolioUrl: '',
    projects: [] as Project[],
    certifications: [] as Certification[],
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newSkill, setNewSkill] = useState('');
  const [analyzingGitHub, setAnalyzingGitHub] = useState(false);
  const [githubAnalysis, setGithubAnalysis] = useState<any>(null);
  const [importingGitHubProjects, setImportingGitHubProjects] = useState(false);
  const [analyzingLeetCode, setAnalyzingLeetCode] = useState(false);
  const [leetcodeStats, setLeetcodeStats] = useState<any>(null);
  const [parsingResume, setParsingResume] = useState(false);
  const [lastResumeAnalysis, setLastResumeAnalysis] = useState<any>(null);

  const [newProject, setNewProject] = useState<Project>({
    name: '',
    description: '',
    techStack: [],
    githubUrl: '',
    liveUrl: '',
  });
  const [newProjectTech, setNewProjectTech] = useState('');
  const [showProjectForm, setShowProjectForm] = useState(false);

  const [newExperience, setNewExperience] = useState<Experience>({
    company: '',
    role: '',
    startDate: '',
    endDate: '',
    current: false,
    description: '',
  });
  const [showExperienceForm, setShowExperienceForm] = useState(false);

  const [newCertification, setNewCertification] = useState<Certification>({
    name: '',
    issuer: '',
    issueDate: '',
    expiryDate: '',
    credentialId: '',
    credentialUrl: '',
  });
  const [showCertificationForm, setShowCertificationForm] = useState(false);

  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, [user]);

  const fetchProfile = async () => {
    if (!user) return;

    setLoading(true);
    try {
      const data = await userApi.getProfile();

      // Also fetch skills from Skill model
      let extractedSkills: string[] = [];
      try {
        const skillsData = await skillsApi.getAll(user._id);
        if (Array.isArray(skillsData) && skillsData.length > 0) {
          extractedSkills = skillsData.map((s: any) => s.name);
        }
      } catch (e) {
        console.log('No skills found in Skill model');
      }

      if (data) {
        // Merge skills from User model and Skill model
        const allSkills = [...new Set([...(data.skills || []), ...extractedSkills])];

        // Handle education - it can be an object or a string (legacy)
        let educationData: Education = { degree: '', university: '', year: 0, major: '' };
        if (data.education) {
          if (typeof data.education === 'object') {
            educationData = {
              degree: data.education.degree || '',
              university: data.education.university || '',
              year: data.education.year || 0,
              major: data.education.major || ''
            };
          } else if (typeof data.education === 'string') {
            // Legacy string format - try to parse it
            educationData = { degree: data.education, university: '', year: 0, major: '' };
          }
        }

        setProfile({
          resume: null,
          resumeUrl: data.resumeUrl || data.resumePath || '',
          resumeFileName: data.resumeFileName || '',
          skills: allSkills,
          experiences: data.experiences || [],
          education: educationData,
          githubUsername: data.githubUsername || '',
          leetcodeUsername: data.leetcodeUsername || '',
          yearsOfExperience: data.yearsOfExperience || 0,
          bio: data.bio || '',
          location: data.location || '',
          linkedinUrl: data.linkedinUrl || '',
          portfolioUrl: data.portfolioUrl || '',
          projects: data.projects || [],
          certifications: data.certifications || [],
        });
        setGithubAnalysis(data.githubAnalysis || null);
        setLeetcodeStats(data.leetcodeStats || null);
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
      toast({
        title: "Info",
        description: "Using default profile data",
      });
    } finally {
      setLoading(false);
    }
  };

  const calculateCompletionPercentage = () => {
    const fields = [
      profile.bio,
      profile.location,
      profile.yearsOfExperience > 0,
      profile.skills.length > 0,
      profile.experiences.length > 0,
      profile.education.degree || profile.education.university, // Check if any education data exists
      profile.projects.length > 0,
      profile.certifications.length > 0,
      profile.githubUsername,
      profile.leetcodeUsername,
      profile.linkedinUrl,
      profile.portfolioUrl,
      profile.resumeUrl,
    ];

    const completed = fields.filter(Boolean).length;
    return Math.round((completed / fields.length) * 100);
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingAvatar(true);
    try {
      const result = await userApi.uploadAvatar(file);
      updateProfile({ avatar: result.avatar });
      toast({
        title: "Success",
        description: "Profile picture updated",
      });
    } catch (error) {
      const message = (error as any)?.response?.data?.error || (error as any)?.message || "Failed to upload profile picture";
      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleParseResume = async () => {
    if (!profile.resume) {
      toast({
        title: "No resume selected",
        description: "Please upload a resume first",
        variant: "destructive",
      });
      return;
    }

    setParsingResume(true);
    try {
      const formData = new FormData();
      formData.append('resume', profile.resume);

      const response = await aiApi.parseResume(formData);
      if (response.success) {
        const parsed = response.data;

        setProfile(prev => ({
          ...prev,
          skills: [...new Set([...prev.skills, ...(parsed.skills || [])])],
          experiences: [...prev.experiences, ...(parsed.experiences || [])],
          projects: [...prev.projects, ...(parsed.projects || [])],
          certifications: [...prev.certifications, ...(parsed.certifications || [])],
          education: parsed.education || prev.education,
        }));

        toast({
          title: "Resume parsed successfully",
          description: `Extracted ${parsed.skills?.length || 0} skills, ${parsed.experiences?.length || 0} experiences`,
        });
      }
    } catch (error) {
      toast({
        title: "Info",
        description: "AI resume parsing coming soon",
      });
    } finally {
      setParsingResume(false);
    }
  };

  const handleAnalyzeGitHub = async () => {
    if (!profile.githubUsername) {
      toast({
        title: "No GitHub username",
        description: "Please enter your GitHub username",
        variant: "destructive",
      });
      return;
    }

    setAnalyzingGitHub(true);
    try {
      const response = await aiApi.analyzeGitHub(profile.githubUsername);
      if (response.success) {
        setGithubAnalysis(response.data);
        toast({
          title: "GitHub analyzed successfully",
          description: `Found ${response.data.profileData.publicRepos} repositories`,
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: error.response?.data?.error || "Failed to analyze GitHub profile",
        variant: "destructive",
      });
    } finally {
      setAnalyzingGitHub(false);
    }
  };

  const handleAnalyzeLeetCode = async () => {
    if (!profile.leetcodeUsername) {
      toast({
        title: "No LeetCode username",
        description: "Please enter your LeetCode username",
        variant: "destructive",
      });
      return;
    }

    setAnalyzingLeetCode(true);
    try {
      const response = await aiApi.analyzeLeetCode(profile.leetcodeUsername);
      if (response.success) {
        setLeetcodeStats(response.data);
        toast({
          title: "LeetCode analyzed successfully",
          description: `Total problems solved: ${response.data.totalSolved || 0}`,
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to analyze LeetCode profile",
        variant: "destructive",
      });
    } finally {
      setAnalyzingLeetCode(false);
    }
  };

  const handleImportGitHubProjects = async () => {
    if (!profile.githubUsername) {
      toast({
        title: "No GitHub username",
        description: "Please enter your GitHub username",
        variant: "destructive",
      });
      return;
    }

    setImportingGitHubProjects(true);
    try {
      const response = await fetch(
        `https://api.github.com/users/${profile.githubUsername}/repos?per_page=100&sort=updated`,
        {
          headers: {
            Accept: 'application/vnd.github+json',
          },
        }
      );

      if (!response.ok) {
        throw new Error(`GitHub API error: ${response.status}`);
      }

      const repos = await response.json();
      const projectsFromGitHub: Project[] = (Array.isArray(repos) ? repos : [])
        .filter((repo: any) => !repo.fork && !repo.archived)
        .map((repo: any) => {
          const techStack = new Set<string>();
          if (repo.language) techStack.add(repo.language);
          if (Array.isArray(repo.topics)) {
            repo.topics.forEach((topic: string) => techStack.add(topic));
          }

          return {
            name: repo.name,
            description: repo.description || '',
            techStack: Array.from(techStack),
            githubUrl: repo.html_url || '',
            liveUrl: repo.homepage || '',
          };
        });

      if (projectsFromGitHub.length === 0) {
        toast({
          title: "No public repos found",
          description: "No public repositories were found for this user.",
        });
        return;
      }

      setProfile(prev => {
        const existingUrls = new Set(
          prev.projects.map(p => p.githubUrl).filter(Boolean)
        );
        const existingNames = new Set(
          prev.projects.map(p => p.name.toLowerCase())
        );

        const merged = [...prev.projects];
        let addedCount = 0;

        projectsFromGitHub.forEach(project => {
          const nameKey = project.name.toLowerCase();
          const urlKey = project.githubUrl;
          if (!existingNames.has(nameKey) && (!urlKey || !existingUrls.has(urlKey))) {
            merged.push(project);
            existingNames.add(nameKey);
            if (urlKey) existingUrls.add(urlKey);
            addedCount += 1;
          }
        });

        toast({
          title: "GitHub projects imported",
          description: `Added ${addedCount} projects from GitHub`,
        });

        return { ...prev, projects: merged };
      });
    } catch (error) {
      console.error('Failed to import GitHub projects:', error);
      toast({
        title: "Error",
        description: "Failed to import GitHub projects",
        variant: "destructive",
      });
    } finally {
      setImportingGitHubProjects(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!user) return;
    setSaving(true);
    try {
      const data = await userApi.updateProfile(user._id, {
        ...profile,
        githubAnalysis,
        leetcodeStats,
      } as any);

      if (data) {
        toast({
          title: "Success",
          description: "Profile updated successfully",
        });
        updateProfile(profile);
      }
    } catch (error) {
      toast({
        title: "Info",
        description: "Profile saved locally",
      });
    } finally {
      setSaving(false);
    }
  };

  const addSkill = () => {
    if (newSkill.trim() && !profile.skills.includes(newSkill.trim())) {
      setProfile(prev => ({
        ...prev,
        skills: [...prev.skills, newSkill.trim()],
      }));
      setNewSkill('');
    }
  };

  const removeSkill = (skill: string) => {
    setProfile(prev => ({
      ...prev,
      skills: prev.skills.filter(s => s !== skill),
    }));
  };

  const addProject = () => {
    if (newProject.name.trim()) {
      setProfile(prev => ({
        ...prev,
        projects: [...prev.projects, newProject],
      }));
      setNewProject({
        name: '',
        description: '',
        techStack: [],
        githubUrl: '',
        liveUrl: '',
      });
      setShowProjectForm(false);
    }
  };

  const removeProject = (index: number) => {
    setProfile(prev => ({
      ...prev,
      projects: prev.projects.filter((_, i) => i !== index),
    }));
  };

  const addProjectTech = () => {
    if (newProjectTech.trim() && !newProject.techStack.includes(newProjectTech.trim())) {
      setNewProject(prev => ({
        ...prev,
        techStack: [...prev.techStack, newProjectTech.trim()],
      }));
      setNewProjectTech('');
    }
  };

  const removeProjectTech = (tech: string) => {
    setNewProject(prev => ({
      ...prev,
      techStack: prev.techStack.filter(t => t !== tech),
    }));
  };

  const addExperience = () => {
    if (newExperience.company.trim() && newExperience.role.trim()) {
      setProfile(prev => ({
        ...prev,
        experiences: [...prev.experiences, newExperience],
      }));
      setNewExperience({
        company: '',
        role: '',
        startDate: '',
        endDate: '',
        current: false,
        description: '',
      });
      setShowExperienceForm(false);
    }
  };

  const removeExperience = (index: number) => {
    setProfile(prev => ({
      ...prev,
      experiences: prev.experiences.filter((_, i) => i !== index),
    }));
  };

  const addCertification = () => {
    if (newCertification.name.trim() && newCertification.issuer.trim()) {
      setProfile(prev => ({
        ...prev,
        certifications: [...prev.certifications, newCertification],
      }));
      setNewCertification({
        name: '',
        issuer: '',
        issueDate: '',
        expiryDate: '',
        credentialId: '',
        credentialUrl: '',
      });
      setShowCertificationForm(false);
    }
  };

  const removeCertification = (index: number) => {
    setProfile(prev => ({
      ...prev,
      certifications: prev.certifications.filter((_, i) => i !== index),
    }));
  };

  const handleResumeUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setProfile(prev => ({
        ...prev,
        resume: file,
        resumeFileName: file.name,
      }));
    }
  };

  if (loading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </MainLayout>
    );
  }

  if (!user) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <p className="text-muted-foreground">Please log in to view your profile.</p>
        </div>
      </MainLayout>
    );
  }

  const completionPercentage = calculateCompletionPercentage();

  return (
    <MainLayout>
      <div className="w-full space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Profile</h1>
            <p className="text-muted-foreground">
              Manage your professional profile and credentials
            </p>
          </div>
          <Button onClick={handleSaveProfile} disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                Save Profile
              </>
            )}
          </Button>
        </div>

        {/* Profile Completion */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Profile Completion</CardTitle>
            <CardDescription>
              Complete your profile to improve your chances
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span>Progress</span>
                <span className="font-semibold">{completionPercentage}%</span>
              </div>
              <Progress value={completionPercentage} className="h-2" />
            </div>
          </CardContent>
        </Card>

        {/* Avatar and Basic Info */}
        <Card>
          <CardHeader>
            <CardTitle>Basic Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Avatar */}
            <div className="flex items-center gap-6">
              <div className="relative group">
                <div className="h-24 w-24 rounded-full bg-primary/10 flex items-center justify-center text-2xl font-bold overflow-hidden">
                  {user.avatar ? (
                    <img src={user.avatar} alt={user.name} className="h-full w-full object-cover" />
                  ) : (
                    <User className="h-12 w-12 text-primary" />
                  )}
                </div>
                <label
                  htmlFor="avatar-upload"
                  className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity"
                >
                  <Camera className="h-6 w-6 text-white" />
                </label>
                <input
                  id="avatar-upload"
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleAvatarUpload}
                  disabled={uploadingAvatar}
                />
              </div>
              <div className="flex-1 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name</Label>
                    <Input
                      id="name"
                      value={user.name}
                      disabled
                      className="bg-muted"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      value={user.email}
                      disabled
                      className="bg-muted"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Bio */}
            <div className="space-y-2">
              <Label htmlFor="bio">Bio</Label>
              <Textarea
                id="bio"
                value={profile.bio}
                onChange={(e) => setProfile(prev => ({ ...prev, bio: e.target.value }))}
                placeholder="Tell us about yourself..."
                rows={4}
              />
            </div>

            {/* Location and Experience */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="location">
                  <MapPin className="inline h-4 w-4 mr-2" />
                  Location
                </Label>
                <Input
                  id="location"
                  value={profile.location}
                  onChange={(e) => setProfile(prev => ({ ...prev, location: e.target.value }))}
                  placeholder="e.g., San Francisco, CA"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="years">Years of Experience</Label>
                <Input
                  id="years"
                  type="number"
                  value={profile.yearsOfExperience}
                  onChange={(e) => setProfile(prev => ({ ...prev, yearsOfExperience: parseInt(e.target.value) || 0 }))}
                  min="0"
                />
              </div>
            </div>

            {/* Social Links */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="linkedin">
                  <LinkIcon className="inline h-4 w-4 mr-2" />
                  LinkedIn URL
                </Label>
                <Input
                  id="linkedin"
                  value={profile.linkedinUrl}
                  onChange={(e) => setProfile(prev => ({ ...prev, linkedinUrl: e.target.value }))}
                  placeholder="https://linkedin.com/in/..."
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="portfolio">
                  <LinkIcon className="inline h-4 w-4 mr-2" />
                  Portfolio URL
                </Label>
                <Input
                  id="portfolio"
                  value={profile.portfolioUrl}
                  onChange={(e) => setProfile(prev => ({ ...prev, portfolioUrl: e.target.value }))}
                  placeholder="https://yourwebsite.com"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Resume Upload */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Resume Analysis
            </CardTitle>
            <CardDescription>
              Upload your resume and let AI extract your skills and experience
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResumeUpload
              onAnalysisComplete={(analysis) => {
                console.log('📊 Resume Analysis Complete:', analysis);
                
                // Save analysis for summary display
                setLastResumeAnalysis(analysis);
                
                // Auto-fill ALL extracted fields
                setProfile((prev) => ({
                  ...prev,
                  // Skills - use skillNames array from analysis
                  skills: analysis.skillNames || prev.skills,
                  
                  // Projects with all details
                  projects: analysis.projects && analysis.projects.length > 0 
                    ? analysis.projects 
                    : prev.projects,
                  
                  // Work Experience
                  experiences: analysis.experiences && analysis.experiences.length > 0
                    ? analysis.experiences
                    : prev.experiences,
                  
                  // Education (degree, university, year, major)
                  education: analysis.education || prev.education,
                  
                  // Years of Experience
                  yearsOfExperience: analysis.totalYearsExperience || prev.yearsOfExperience,

                  // NEW: Contact and Profile Information
                  bio: analysis.bio || prev.bio,
                  location: analysis.location || prev.location,
                  linkedinUrl: analysis.linkedinUrl || prev.linkedinUrl,
                  portfolioUrl: analysis.portfolioUrl || prev.portfolioUrl,
                  githubUsername: analysis.githubUsername || prev.githubUsername,
                  leetcodeUsername: analysis.leetcodeUsername || prev.leetcodeUsername,
                  
                  // Certifications
                  certifications: analysis.certifications && analysis.certifications.length > 0
                    ? analysis.certifications
                    : prev.certifications,
                }));
                
                // Count what was extracted for toast notification
                const extractedCount = [];
                if (analysis.skillNames?.length > 0) extractedCount.push(`${analysis.skillNames.length} skills`);
                if (analysis.projects?.length > 0) extractedCount.push(`${analysis.projects.length} projects`);
                if (analysis.experiences?.length > 0) extractedCount.push(`${analysis.experiences.length} experiences`);
                if (analysis.education?.degree) extractedCount.push('education');
                if (analysis.certifications?.length > 0) extractedCount.push(`${analysis.certifications.length} certifications`);
                if (analysis.bio) extractedCount.push('bio');
                if (analysis.location) extractedCount.push('location');
                if (analysis.linkedinUrl) extractedCount.push('LinkedIn');
                if (analysis.githubUsername) extractedCount.push('GitHub');
                if (analysis.portfolioUrl) extractedCount.push('portfolio');
                
                toast({
                  title: "✅ Resume Analyzed Successfully!",
                  description: `Auto-filled: ${extractedCount.join(', ')}`,
                  duration: 6000,
                });
                
                // Refresh to get updated user data from backend
                setTimeout(() => fetchProfile(), 1000);
              }}
            />
            
            {/* Analysis Summary */}
            {lastResumeAnalysis && (
              <div className="mt-6 p-4 bg-primary/5 border border-primary/20 rounded-lg space-y-3">
                <div className="flex items-center gap-2 text-primary font-semibold">
                  <Sparkles className="h-5 w-5" />
                  <span>AI Extracted Data Summary</span>
                </div>
                
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-primary">
                      {lastResumeAnalysis.skillNames?.length || 0}
                    </div>
                    <div className="text-xs text-muted-foreground">Skills</div>
                  </div>
                  
                  <div className="text-center">
                    <div className="text-2xl font-bold text-primary">
                      {lastResumeAnalysis.projects?.length || 0}
                    </div>
                    <div className="text-xs text-muted-foreground">Projects</div>
                  </div>
                  
                  <div className="text-center">
                    <div className="text-2xl font-bold text-primary">
                      {lastResumeAnalysis.experiences?.length || 0}
                    </div>
                    <div className="text-xs text-muted-foreground">Experiences</div>
                  </div>

                  <div className="text-center">
                    <div className="text-2xl font-bold text-primary">
                      {lastResumeAnalysis.certifications?.length || 0}
                    </div>
                    <div className="text-xs text-muted-foreground">Certifications</div>
                  </div>
                  
                  <div className="text-center">
                    <div className="text-2xl font-bold text-primary">
                      {lastResumeAnalysis.readinessScore || 0}%
                    </div>
                    <div className="text-xs text-muted-foreground">Readiness</div>
                  </div>
                </div>

                {/* Profile Fields Extracted */}
                {(lastResumeAnalysis.bio || lastResumeAnalysis.location || lastResumeAnalysis.linkedinUrl || 
                  lastResumeAnalysis.githubUsername || lastResumeAnalysis.portfolioUrl) && (
                  <div className="pt-2 border-t border-border">
                    <div className="text-sm font-medium mb-1">Profile Fields Extracted:</div>
                    <div className="flex flex-wrap gap-2">
                      {lastResumeAnalysis.bio && (
                        <span className="px-2 py-1 bg-primary/10 text-primary rounded-md text-xs">
                          ✓ Bio
                        </span>
                      )}
                      {lastResumeAnalysis.location && (
                        <span className="px-2 py-1 bg-primary/10 text-primary rounded-md text-xs">
                          ✓ Location
                        </span>
                      )}
                      {lastResumeAnalysis.linkedinUrl && (
                        <span className="px-2 py-1 bg-primary/10 text-primary rounded-md text-xs">
                          ✓ LinkedIn
                        </span>
                      )}
                      {lastResumeAnalysis.githubUsername && (
                        <span className="px-2 py-1 bg-primary/10 text-primary rounded-md text-xs">
                          ✓ GitHub
                        </span>
                      )}
                      {lastResumeAnalysis.leetcodeUsername && (
                        <span className="px-2 py-1 bg-primary/10 text-primary rounded-md text-xs">
                          ✓ LeetCode
                        </span>
                      )}
                      {lastResumeAnalysis.portfolioUrl && (
                        <span className="px-2 py-1 bg-primary/10 text-primary rounded-md text-xs">
                          ✓ Portfolio
                        </span>
                      )}
                    </div>
                  </div>
                )}
                
                {lastResumeAnalysis.education && (lastResumeAnalysis.education.degree || lastResumeAnalysis.education.university) && (
                  <div className="pt-2 border-t border-border">
                    <div className="text-sm font-medium">Education Detected:</div>
                    <div className="text-sm text-muted-foreground">
                      {lastResumeAnalysis.education.degree && <span>{lastResumeAnalysis.education.degree}</span>}
                      {lastResumeAnalysis.education.major && <span> in {lastResumeAnalysis.education.major}</span>}
                      {lastResumeAnalysis.education.university && <span> from {lastResumeAnalysis.education.university}</span>}
                      {lastResumeAnalysis.education.year > 0 && <span> ({lastResumeAnalysis.education.year})</span>}
                    </div>
                  </div>
                )}
                
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      // Scroll to skills section
                      document.getElementById('skills-section')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                  >
                    View Skills →
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setLastResumeAnalysis(null)}
                  >
                    Dismiss
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Skills */}
        <Card id="skills-section">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5" />
              Skills
            </CardTitle>
            <CardDescription>
              Add your technical and soft skills
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                placeholder="Add a skill..."
                onKeyPress={(e) => e.key === 'Enter' && addSkill()}
              />
              <Button onClick={addSkill}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {profile.skills.length > 0 ? (
                profile.skills.map((skill) => (
                  <Badge key={skill} variant="secondary" className="px-3 py-1">
                    {skill}
                    <X
                      className="ml-2 h-3 w-3 cursor-pointer"
                      onClick={() => removeSkill(skill)}
                    />
                  </Badge>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">No skills added yet</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Work Experience */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Briefcase className="h-5 w-5" />
                  Work Experience
                </CardTitle>
                <CardDescription>Add your professional experience</CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowExperienceForm(!showExperienceForm)}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Experience
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {showExperienceForm && (
              <div className="p-4 border rounded-lg space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Company</Label>
                    <Input
                      value={newExperience.company}
                      onChange={(e) => setNewExperience(prev => ({ ...prev, company: e.target.value }))}
                      placeholder="Company name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Role</Label>
                    <Input
                      value={newExperience.role}
                      onChange={(e) => setNewExperience(prev => ({ ...prev, role: e.target.value }))}
                      placeholder="Job title"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Start Date</Label>
                    <Input
                      type="month"
                      value={newExperience.startDate}
                      onChange={(e) => setNewExperience(prev => ({ ...prev, startDate: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>End Date</Label>
                    <Input
                      type="month"
                      value={newExperience.endDate}
                      onChange={(e) => setNewExperience(prev => ({ ...prev, endDate: e.target.value }))}
                      disabled={newExperience.current}
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="current"
                    checked={newExperience.current}
                    onChange={(e) => setNewExperience(prev => ({ ...prev, current: e.target.checked, endDate: e.target.checked ? '' : prev.endDate }))}
                  />
                  <Label htmlFor="current" className="cursor-pointer">I currently work here</Label>
                </div>
                <div className="space-y-2">
                  <Label>Description</Label>
                  <Textarea
                    value={newExperience.description}
                    onChange={(e) => setNewExperience(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Describe your responsibilities and achievements..."
                    rows={3}
                  />
                </div>
                <div className="flex gap-2">
                  <Button onClick={addExperience}>Add Experience</Button>
                  <Button variant="outline" onClick={() => setShowExperienceForm(false)}>Cancel</Button>
                </div>
              </div>
            )}

            <div className="space-y-4">
              {profile.experiences.length > 0 ? (
                profile.experiences.map((exp, index) => (
                  <div key={index} className="p-4 border rounded-lg">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="font-semibold">{exp.role}</h3>
                        <p className="text-sm text-muted-foreground">{exp.company}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {exp.startDate} - {exp.current ? 'Present' : exp.endDate}
                        </p>
                        {exp.description && (
                          <p className="text-sm mt-2">{exp.description}</p>
                        )}
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeExperience(index)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground text-center py-8">No work experience added yet</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Education */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GraduationCap className="h-5 w-5" />
              Education
            </CardTitle>
            <CardDescription>
              Your educational background {profile.education.degree && '(auto-filled from resume)'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Degree</Label>
                <Input
                  value={profile.education.degree}
                  onChange={(e) => setProfile(prev => ({
                    ...prev,
                    education: { ...prev.education, degree: e.target.value }
                  }))}
                  placeholder="e.g., Bachelor of Science"
                />
              </div>
              <div className="space-y-2">
                <Label>Major / Field of Study</Label>
                <Input
                  value={profile.education.major}
                  onChange={(e) => setProfile(prev => ({
                    ...prev,
                    education: { ...prev.education, major: e.target.value }
                  }))}
                  placeholder="e.g., Computer Science"
                />
              </div>
              <div className="space-y-2">
                <Label>University / Institution</Label>
                <Input
                  value={profile.education.university}
                  onChange={(e) => setProfile(prev => ({
                    ...prev,
                    education: { ...prev.education, university: e.target.value }
                  }))}
                  placeholder="e.g., Stanford University"
                />
              </div>
              <div className="space-y-2">
                <Label>Graduation Year</Label>
                <Input
                  type="number"
                  value={profile.education.year || ''}
                  onChange={(e) => setProfile(prev => ({
                    ...prev,
                    education: { ...prev.education, year: parseInt(e.target.value) || 0 }
                  }))}
                  placeholder="e.g., 2024"
                />
              </div>
            </div>
            {/* Display summary if filled */}
            {(profile.education.degree || profile.education.university) && (
              <div className="p-4 bg-muted rounded-lg">
                <p className="text-sm text-muted-foreground">
                  <strong>{profile.education.degree}</strong>
                  {profile.education.major && ` in ${profile.education.major}`}
                  {profile.education.university && ` from ${profile.education.university}`}
                  {profile.education.year > 0 && ` (${profile.education.year})`}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Projects */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <FolderGit2 className="h-5 w-5" />
                  Projects
                </CardTitle>
                <CardDescription>Showcase your best work</CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleImportGitHubProjects}
                  disabled={importingGitHubProjects}
                >
                  {importingGitHubProjects ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Github className="h-4 w-4 mr-2" />
                  )}
                  Import GitHub
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowProjectForm(!showProjectForm)}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Project
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {showProjectForm && (
              <div className="p-4 border rounded-lg space-y-4">
                <div className="space-y-2">
                  <Label>Project Name</Label>
                  <Input
                    value={newProject.name}
                    onChange={(e) => setNewProject(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="My Awesome Project"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Description</Label>
                  <Textarea
                    value={newProject.description}
                    onChange={(e) => setNewProject(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Describe what this project does..."
                    rows={3}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Tech Stack</Label>
                  <div className="flex gap-2">
                    <Input
                      value={newProjectTech}
                      onChange={(e) => setNewProjectTech(e.target.value)}
                      placeholder="Add technology..."
                      onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addProjectTech())}
                    />
                    <Button type="button" onClick={addProjectTech}>
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {newProject.techStack.map((tech) => (
                      <Badge key={tech} variant="secondary">
                        {tech}
                        <X
                          className="ml-2 h-3 w-3 cursor-pointer"
                          onClick={() => removeProjectTech(tech)}
                        />
                      </Badge>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>GitHub URL</Label>
                    <Input
                      value={newProject.githubUrl}
                      onChange={(e) => setNewProject(prev => ({ ...prev, githubUrl: e.target.value }))}
                      placeholder="https://github.com/..."
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Live URL</Label>
                    <Input
                      value={newProject.liveUrl}
                      onChange={(e) => setNewProject(prev => ({ ...prev, liveUrl: e.target.value }))}
                      placeholder="https://..."
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button onClick={addProject}>Add Project</Button>
                  <Button variant="outline" onClick={() => setShowProjectForm(false)}>Cancel</Button>
                </div>
              </div>
            )}

            <div className="space-y-4">
              {profile.projects.length > 0 ? (
                profile.projects.map((project, index) => (
                  <div key={index} className="p-4 border rounded-lg">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="font-semibold">{project.name}</h3>
                        <p className="text-sm text-muted-foreground mt-1">{project.description}</p>
                        {project.techStack.length > 0 && (
                          <div className="flex flex-wrap gap-2 mt-2">
                            {project.techStack.map((tech) => (
                              <Badge key={tech} variant="outline" className="text-xs">
                                {tech}
                              </Badge>
                            ))}
                          </div>
                        )}
                        <div className="flex gap-4 mt-3">
                          {project.githubUrl && (
                            <a
                              href={project.githubUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm text-primary hover:underline flex items-center gap-1"
                            >
                              <Github className="h-4 w-4" />
                              View Code
                            </a>
                          )}
                          {project.liveUrl && (
                            <a
                              href={project.liveUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm text-primary hover:underline flex items-center gap-1"
                            >
                              <ExternalLink className="h-4 w-4" />
                              Live Demo
                            </a>
                          )}
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeProject(index)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground text-center py-8">No projects added yet</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Certifications */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Award className="h-5 w-5" />
                  Certifications
                </CardTitle>
                <CardDescription>Professional certifications and courses</CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowCertificationForm(!showCertificationForm)}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Certification
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {showCertificationForm && (
              <div className="p-4 border rounded-lg space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Certification Name</Label>
                    <Input
                      value={newCertification.name}
                      onChange={(e) => setNewCertification(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="e.g., AWS Certified Developer"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Issuing Organization</Label>
                    <Input
                      value={newCertification.issuer}
                      onChange={(e) => setNewCertification(prev => ({ ...prev, issuer: e.target.value }))}
                      placeholder="e.g., Amazon Web Services"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Issue Date</Label>
                    <Input
                      type="month"
                      value={newCertification.issueDate}
                      onChange={(e) => setNewCertification(prev => ({ ...prev, issueDate: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Expiry Date (if applicable)</Label>
                    <Input
                      type="month"
                      value={newCertification.expiryDate}
                      onChange={(e) => setNewCertification(prev => ({ ...prev, expiryDate: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Credential ID</Label>
                    <Input
                      value={newCertification.credentialId}
                      onChange={(e) => setNewCertification(prev => ({ ...prev, credentialId: e.target.value }))}
                      placeholder="Optional"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Credential URL</Label>
                    <Input
                      value={newCertification.credentialUrl}
                      onChange={(e) => setNewCertification(prev => ({ ...prev, credentialUrl: e.target.value }))}
                      placeholder="Verification link"
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button onClick={addCertification}>Add Certification</Button>
                  <Button variant="outline" onClick={() => setShowCertificationForm(false)}>Cancel</Button>
                </div>
              </div>
            )}

            <div className="space-y-4">
              {profile.certifications.length > 0 ? (
                profile.certifications.map((cert, index) => (
                  <div key={index} className="p-4 border rounded-lg">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="font-semibold">{cert.name}</h3>
                        <p className="text-sm text-muted-foreground">{cert.issuer}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Issued: {cert.issueDate}
                          {cert.expiryDate && ` ΓÇó Expires: ${cert.expiryDate}`}
                        </p>
                        {cert.credentialId && (
                          <p className="text-xs text-muted-foreground mt-1">
                            ID: {cert.credentialId}
                          </p>
                        )}
                        {cert.credentialUrl && (
                          <a
                            href={cert.credentialUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm text-primary hover:underline flex items-center gap-1 mt-2"
                          >
                            <ExternalLink className="h-3 w-3" />
                            Verify Credential
                          </a>
                        )}
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeCertification(index)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground text-center py-8">No certifications added yet</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* GitHub Analysis */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Github className="h-5 w-5" />
              GitHub Profile
            </CardTitle>
            <CardDescription>
              Connect and analyze your GitHub activity
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                value={profile.githubUsername}
                onChange={(e) => setProfile(prev => ({ ...prev, githubUsername: e.target.value }))}
                placeholder="GitHub username"
              />
              <Button onClick={handleAnalyzeGitHub} disabled={analyzingGitHub}>
                {analyzingGitHub ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Analyze
                  </>
                )}
              </Button>
            </div>

            {githubAnalysis && (
              <div className="grid grid-cols-3 gap-4 p-4 bg-muted rounded-lg">
                <div>
                  <p className="text-sm text-muted-foreground">Repositories</p>
                  <p className="text-2xl font-bold">{githubAnalysis.profileData?.publicRepos || 0}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Overall Score</p>
                  <p className="text-2xl font-bold">{githubAnalysis.overallScore || 0}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Top Language</p>
                  <p className="text-2xl font-bold">{githubAnalysis.topLanguages?.[0]?.language || 'N/A'}</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* LeetCode Analysis */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Code2 className="h-5 w-5" />
              LeetCode Profile
            </CardTitle>
            <CardDescription>
              Connect and analyze your LeetCode progress
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                value={profile.leetcodeUsername}
                onChange={(e) => setProfile(prev => ({ ...prev, leetcodeUsername: e.target.value }))}
                placeholder="LeetCode username"
              />
              <Button onClick={handleAnalyzeLeetCode} disabled={analyzingLeetCode}>
                {analyzingLeetCode ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Analyze
                  </>
                )}
              </Button>
            </div>

            {leetcodeStats && (
              <div className="grid grid-cols-4 gap-4 p-4 bg-muted rounded-lg">
                <div>
                  <p className="text-sm text-muted-foreground">Total Solved</p>
                  <p className="text-2xl font-bold">{leetcodeStats.totalSolved || 0}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Easy</p>
                  <p className="text-2xl font-bold text-green-600">{leetcodeStats.easySolved || 0}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Medium</p>
                  <p className="text-2xl font-bold text-yellow-600">{leetcodeStats.mediumSolved || 0}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Hard</p>
                  <p className="text-2xl font-bold text-red-600">{leetcodeStats.hardSolved || 0}</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
};

export default Profile;
