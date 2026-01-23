import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { MainLayout } from "@/components/layout/MainLayout";
import { AIInsight } from "@/components/shared/AIInsight";
import { ProgressBar } from "@/components/shared/ProgressBar";
import { RiskBadge } from "@/components/shared/RiskBadge";
import { ApplyConfirmModal } from "@/components/shared/ApplyConfirmModal";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Briefcase, 
  Building2, 
  MapPin, 
  ArrowUpRight, 
  Sparkles, 
  Search,
  IndianRupee,
  Clock,
  CheckCircle2,
  Loader2,
  Send
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { useSkillTwin } from "@/context/SkillTwinContext";
import { useToast } from "@/hooks/use-toast";
import { jobsApi, applicationsApi, Job } from "@/lib/api";

interface JobWithReadiness extends Job {
  readiness: number;
  riskPercentage: number;
  riskLevel: "low" | "medium" | "high";
  insight: string;
  skillGaps: string[];
  riskFactors: string[];
}

const Opportunities = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { skills } = useSkillTwin();
  const { toast } = useToast();
  const [jobs, setJobs] = useState<JobWithReadiness[]>([]);
  const [filteredJobs, setFilteredJobs] = useState<JobWithReadiness[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterRisk, setFilterRisk] = useState('all');
  const [selectedJob, setSelectedJob] = useState<JobWithReadiness | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isApplyDialogOpen, setIsApplyDialogOpen] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');
  const [appliedJobs, setAppliedJobs] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchJobs();
    fetchAppliedJobs();
  }, [user, skills]);

  useEffect(() => {
    filterJobs();
  }, [jobs, searchQuery, filterType, filterRisk]);

  // Normalize skill names for better matching
  const normalizeSkill = (skill: string): string => {
    return skill
      .toLowerCase()
      .trim()
      .replace(/[.\-_]/g, '') // Remove dots, hyphens, underscores
      .replace(/\s+/g, '') // Remove all whitespace
      .replace(/js$/, 'javascript') // ReactJS -> reactjavascript
      .replace(/^node$/, 'nodejs')
      .replace(/^react$/, 'reactjs')
      .replace(/^vue$/, 'vuejs')
      .replace(/^next$/, 'nextjs')
      .replace(/s$/, ''); // Remove plural 's'
  };

  // Check if two skills match using fuzzy logic
  const skillsMatch = (userSkill: string, jobSkill: string): boolean => {
    const normalizedUser = normalizeSkill(userSkill);
    const normalizedJob = normalizeSkill(jobSkill);
    
    // Exact match after normalization
    if (normalizedUser === normalizedJob) return true;
    
    // One contains the other (e.g., "React" matches "React Native")
    if (normalizedUser.includes(normalizedJob) || normalizedJob.includes(normalizedUser)) return true;
    
    // Check common synonyms - expanded dictionary for modern tech stack
    const synonyms: Record<string, string[]> = {
      'javascript': ['js', 'ecmascript', 'es6', 'es2015', 'es2020', 'es2021', 'vanilla js', 'vanillajs'],
      'typescript': ['ts', 'tsc'],
      'nodejs': ['node', 'nodej', 'express', 'expressjs', 'nestjs', 'nest'],
      'reactjs': ['react', 'reactnative', 'react native', 'reactdom', 'jsx'],
      'nextjs': ['next', 'next.js', 'vercel'],
      'vuejs': ['vue', 'vue3', 'vuex', 'nuxt', 'nuxtjs'],
      'angular': ['angularjs', 'ng', 'rxjs'],
      'python': ['py', 'python3', 'python2', 'django', 'flask', 'fastapi'],
      'java': ['jdk', 'jvm', 'spring', 'springboot', 'spring boot', 'maven', 'gradle'],
      'csharp': ['c#', 'dotnet', '.net', 'asp.net', 'aspnet', 'blazor'],
      'cpp': ['c++', 'cplusplus', 'c plus plus'],
      'golang': ['go', 'go lang'],
      'rust': ['rustlang'],
      'ruby': ['rails', 'ruby on rails', 'ror'],
      'php': ['laravel', 'symfony', 'wordpress'],
      'database': ['db', 'sql', 'nosql', 'rdbms'],
      'mysql': ['mariadb', 'sql server', 'mssql'],
      'postgresql': ['postgres', 'psql', 'pg'],
      'mongodb': ['mongo', 'mongoose', 'nosql'],
      'redis': ['cache', 'caching'],
      'aws': ['amazon web services', 'ec2', 's3', 'lambda', 'cloudformation'],
      'azure': ['microsoft azure', 'azure devops'],
      'gcp': ['google cloud', 'google cloud platform', 'firebase'],
      'kubernetes': ['k8s', 'k8', 'helm', 'kubectl'],
      'docker': ['container', 'containerization', 'dockerfile', 'docker compose'],
      'git': ['github', 'gitlab', 'bitbucket', 'version control'],
      'cicd': ['ci/cd', 'jenkins', 'github actions', 'circleci', 'travis'],
      'html': ['html5', 'markup'],
      'css': ['css3', 'scss', 'sass', 'less', 'tailwind', 'tailwindcss', 'bootstrap'],
      'machinelearning': ['ml', 'machine learning', 'deep learning', 'ai', 'artificial intelligence'],
      'tensorflow': ['tf', 'keras', 'pytorch', 'torch'],
      'datascience': ['data science', 'data analysis', 'pandas', 'numpy', 'scipy'],
      'graphql': ['apollo', 'hasura'],
      'restapi': ['rest', 'api', 'rest api', 'restful'],
      'agile': ['scrum', 'kanban', 'jira', 'sprint'],
      'testing': ['jest', 'mocha', 'cypress', 'selenium', 'junit', 'pytest', 'unit testing'],
    };
    
    for (const [key, values] of Object.entries(synonyms)) {
      const allVariants = [key, ...values];
      if (allVariants.includes(normalizedUser) && allVariants.includes(normalizedJob)) {
        return true;
      }
    }
    
    return false;
  };

  const fetchJobs = async () => {
    try {
      setIsLoading(true);
      const response = await jobsApi.getAll();
      
      // Enhance jobs with AI readiness analysis
      const userSkills = skills?.map(s => s.name) || [];
      const userSkillCount = userSkills.length;
      
      const enhancedJobs: JobWithReadiness[] = (response || []).map((job: Job) => {
        const jobSkills = job.requiredSkills || job.skills || [];
        const matchingSkills = jobSkills.filter(jobSkill => 
          userSkills.some(userSkill => skillsMatch(userSkill, jobSkill))
        );
        
        // Calculate readiness dynamically:
        // - If job has skills listed: calculate match percentage
        // - If job has no skills but user has skills: assume moderate fit (60%)
        // - If neither has skills: can't determine (show as 0% with different messaging)
        let readiness = 0;
        if (jobSkills.length > 0) {
          readiness = Math.round((matchingSkills.length / jobSkills.length) * 100);
        } else if (userSkillCount > 0) {
          // Job doesn't specify skills - assume moderate fit for users with skills
          readiness = 60;
        }
        
        const riskPercentage = 100 - readiness;
        const riskLevel: "low" | "medium" | "high" = 
          riskPercentage <= 30 ? "low" : 
          riskPercentage <= 50 ? "medium" : "high";
        
        const skillGaps = jobSkills.filter(jobSkill => 
          !userSkills.some(userSkill => skillsMatch(userSkill, jobSkill))
        );
        
        // Normalize company to object format
        const companyObj = typeof job.company === 'string' 
          ? { name: job.company, website: job.companyWebsite || '' }
          : job.company;
        
        return {
          ...job,
          company: companyObj,
          skills: jobSkills,
          type: job.employmentType || job.type || 'Not specified',
          readiness,
          riskPercentage,
          riskLevel,
          insight: generateInsight(readiness, job.title, skillGaps, jobSkills.length, userSkillCount),
          skillGaps,
          riskFactors: generateRiskFactors(riskLevel, skillGaps, jobSkills.length)
        };
      });
      
      setJobs(enhancedJobs);
    } catch (error) {
      console.error('Fetch jobs error:', error);
      toast({
        title: "Failed to Load Jobs",
        description: "Could not fetch job opportunities. Please try again later.",
        variant: "destructive"
      });
      setJobs([]);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchAppliedJobs = async () => {
    if (!user?._id) return;
    try {
      console.log('Fetching applied jobs for user:', user._id);
      const applications = await applicationsApi.getByStudent(user._id);
      console.log('Fetched applications:', applications);
      
      // Handle both string IDs and populated job objects
      const appliedIds = new Set(
        (applications || []).map((a: any) => {
          // jobId might be a string or an object with _id
          const jobId = typeof a.jobId === 'string' ? a.jobId : a.jobId?._id;
          return jobId;
        }).filter(Boolean)
      );
      
      console.log('Applied job IDs:', Array.from(appliedIds));
      setAppliedJobs(appliedIds);
    } catch (error) {
      console.error('Fetch applications error:', error);
    }
  };

  const filterJobs = () => {
    let filtered = [...jobs];
    
    if (searchQuery) {
      filtered = filtered.filter(job => 
        job.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        job.company?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        job.location?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    if (filterType !== 'all') {
      filtered = filtered.filter(job => job.type === filterType);
    }
    
    if (filterRisk !== 'all') {
      filtered = filtered.filter(job => job.riskLevel === filterRisk);
    }
    
    setFilteredJobs(filtered);
  };

  const generateInsight = (readiness: number, title: string, gaps: string[], jobSkillsCount: number, userSkillCount: number) => {
    // Handle edge cases
    if (jobSkillsCount === 0) {
      return `This ${title} position doesn't list specific skill requirements. Review the job description for more details.`;
    }
    
    if (userSkillCount === 0) {
      return `Complete your skill profile to get personalized readiness insights for this ${title} position.`;
    }
    
    // Standard insights based on readiness
    if (readiness >= 80) {
      return `Excellent match! Your skills align very well with this ${title} position.`;
    } else if (readiness >= 60) {
      const gapText = gaps.length > 0 ? `Consider strengthening ${gaps.slice(0, 2).join(' and ')} to improve your chances.` : 'You have a good foundation for this role.';
      return `Good potential. ${gapText}`;
    } else if (readiness >= 40) {
      const gapText = gaps.length > 0 ? `Focus on building ${gaps.slice(0, 2).join(' and ')}.` : 'Review the required skills.';
      return `Moderate fit. ${gapText}`;
    } else {
      const gapText = gaps.length > 0 ? `Focus on ${gaps.slice(0, 2).join(' and ')} first.` : 'Build your skill profile to match this role.';
      return `This role requires skills you're still developing. ${gapText}`;
    }
  };

  const generateRiskFactors = (riskLevel: string, gaps: string[], jobSkillsCount: number) => {
    // Handle edge case when job has no listed skills
    if (jobSkillsCount === 0) {
      return ["Skills not specified - review job description"];
    }
    
    if (riskLevel === "low") {
      return gaps.length > 0 ? ["Minor skill gaps easily addressed"] : ["Strong skill alignment"];
    } else if (riskLevel === "medium") {
      return gaps.length > 0 ? gaps.slice(0, 2).map(g => `Gap in ${g}`) : ["Moderate competition expected"];
    } else {
      const riskItems = gaps.length > 0 
        ? gaps.slice(0, 2).map(g => `Significant gap in ${g}`) 
        : ["Limited skill overlap"];
      return [...riskItems, "Competitive candidate pool"];
    }
  };

  const handleApplyClick = (job: JobWithReadiness) => {
    if (appliedJobs.has(job._id!)) {
      toast({
        title: "Already Applied",
        description: "You have already applied to this position."
      });
      return;
    }

    if (job.riskLevel !== "low") {
      setSelectedJob(job);
      setIsModalOpen(true);
    } else {
      setSelectedJob(job);
      setIsApplyDialogOpen(true);
    }
  };

  const handleProceedFromWarning = () => {
    setIsModalOpen(false);
    setIsApplyDialogOpen(true);
  };

  const handleImproveFirst = (job: JobWithReadiness) => {
    // Navigate to roadmap page with job details
    navigate('/roadmap', { 
      state: { 
        focusSkills: job.skillGaps,
        targetRole: job.title,
        fromOpportunity: true
      }
    });
    
    toast({
      title: "Let's Improve Your Skills!",
      description: `Focus on ${job.skillGaps.slice(0, 2).join(' and ')} to increase your readiness for ${job.title}.`,
    });
  };

  const handleSubmitApplication = async () => {
    if (!user?._id || !selectedJob) {
      console.error('Missing required data:', { user: !!user, userId: user?._id, selectedJob: !!selectedJob });
      return;
    }

    // Validate required data
    if (!selectedJob._id) {
      toast({
        title: "Application Error",
        description: "Job ID is missing. Please try refreshing the page.",
        variant: "destructive"
      });
      return;
    }

    // Validate MongoDB ObjectID format (24 hex characters)
    const isValidObjectId = (id: string) => /^[0-9a-fA-F]{24}$/.test(id);
    
    if (!isValidObjectId(user._id)) {
      console.error('Invalid user ID format:', user._id);
      toast({
        title: "Account Error",
        description: "Your account ID is invalid. Please logout and login again.",
        variant: "destructive"
      });
      return;
    }

    if (!isValidObjectId(selectedJob._id)) {
      console.error('Invalid job ID format:', selectedJob._id);
      toast({
        title: "Job Error",
        description: "This job ID is invalid. Please try refreshing the page.",
        variant: "destructive"
      });
      return;
    }

    try {
      setIsApplying(true);
      
      console.log('Submitting application:', {
        jobId: selectedJob._id,
        applicantId: user._id,
        applicantName: user.name,
        applicantEmail: user.email,
        hasJob: !!selectedJob,
        hasUser: !!user
      });

      const payload = {
        jobId: selectedJob._id,
        applicantId: user._id,
        studentId: user._id,
        coverLetter: coverLetter || '',
        applicantName: user.name,
        applicantEmail: user.email
      };

      console.log('Application payload:', payload);

      const result = await applicationsApi.apply(payload);
      
      console.log('Application submitted successfully:', result);

      toast({
        title: "Application Submitted!",
        description: `Your application for ${selectedJob.title} at ${selectedJob.company?.name} has been sent.`,
      });

      // Add to applied jobs immediately
      setAppliedJobs(prev => new Set([...prev, selectedJob._id!]));
      
      // Refresh applied jobs from server to confirm
      await fetchAppliedJobs();
      
      setIsApplyDialogOpen(false);
      setCoverLetter('');
      setSelectedJob(null);
    } catch (error: any) {
      console.error('Application submission error:', error);
      console.error('Error details:', {
        message: error.message,
        response: error.response,
        stack: error.stack
      });
      
      toast({
        title: "Application Failed",
        description: error.message || error.error || "Failed to submit application. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsApplying(false);
    }
  };

  const formatSalary = (job: JobWithReadiness) => {
    const min = job.salary?.min || job.salaryMin;
    const max = job.salary?.max || job.salaryMax;
    if (!min && !max) return 'Competitive';
    // Format in Indian Rupees with Lakhs notation (1L = 100,000)
    const format = (n: number) => {
      if (n >= 100000) {
        return `₹${(n / 100000).toFixed(1)}L`;
      } else if (n >= 1000) {
        return `₹${(n / 1000).toFixed(0)}K`;
      }
      return `₹${n}`;
    };
    if (min && max) return `${format(min)} - ${format(max)}`;
    return format(min || max || 0);
  };

  const lowRiskCount = jobs.filter(j => j.riskLevel === "low").length;
  const readyCount = jobs.filter(j => j.readiness >= 70).length;

  if (isLoading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center h-96">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="space-y-8 animate-fade-in">
        {/* Header */}
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-primary/15 flex items-center justify-center">
              <Briefcase className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-foreground">Job Opportunities</h1>
              <p className="text-muted-foreground">
                Apply when you feel confident — we'll tell you the risks.
              </p>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-foreground">{jobs.length}</div>
              <p className="text-sm text-muted-foreground">Available Jobs</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-ready">{lowRiskCount}</div>
              <p className="text-sm text-muted-foreground">Low Risk</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-primary">{readyCount}</div>
              <p className="text-sm text-muted-foreground">Ready to Apply</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-foreground">{appliedJobs.size}</div>
              <p className="text-sm text-muted-foreground">Applied</p>
            </CardContent>
          </Card>
        </div>

        {/* Guidance Note */}
        <div className="bg-primary/5 border border-primary/20 rounded-xl p-4">
          <p className="text-sm text-muted-foreground">
            <span className="text-primary font-medium">The AI advises, you decide.</span> These readiness scores help you make informed decisions based on your skill profile, but the final choice is always yours.
          </p>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search jobs, companies, locations..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="w-full sm:w-[150px]">
                  <SelectValue placeholder="Job Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="Full-time">Full-time</SelectItem>
                  <SelectItem value="Part-time">Part-time</SelectItem>
                  <SelectItem value="Internship">Internship</SelectItem>
                  <SelectItem value="Contract">Contract</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterRisk} onValueChange={setFilterRisk}>
                <SelectTrigger className="w-full sm:w-[150px]">
                  <SelectValue placeholder="Risk Level" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Risk Levels</SelectItem>
                  <SelectItem value="low">Low Risk</SelectItem>
                  <SelectItem value="medium">Medium Risk</SelectItem>
                  <SelectItem value="high">High Risk</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Job Cards */}
        {filteredJobs.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <Briefcase className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
              <h3 className="text-lg font-semibold text-foreground mb-2">No Jobs Found</h3>
              <p className="text-muted-foreground">
                {searchQuery || filterType !== 'all' || filterRisk !== 'all'
                  ? 'Try adjusting your filters'
                  : 'Check back later for new opportunities'}
              </p>
            </CardContent>
          </Card>
        ) : (
        <div className="space-y-4">
          {filteredJobs.map((job) => (
            <div 
              key={job._id} 
              className={cn(
                "card-surface p-6 transition-all duration-200",
                appliedJobs.has(job._id!) && "opacity-70",
                job.riskLevel === "low" && "hover:border-ready/30",
                job.riskLevel === "medium" && "hover:border-caution/30",
                job.riskLevel === "high" && "hover:border-warning/30"
              )}
            >
              <div className="flex flex-col lg:flex-row lg:items-start gap-6">
                {/* Left: Role Info */}
                <div className="flex-1 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-semibold text-foreground">{job.title}</h3>
                        {appliedJobs.has(job._id!) && (
                          <Badge className="bg-primary/10 text-primary">
                            <CheckCircle2 className="w-3 h-3 mr-1" />
                            Applied
                          </Badge>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-3 mt-1 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Building2 className="w-4 h-4" />
                          {job.company?.name || 'Unknown Company'}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-4 h-4" />
                          {job.location || 'Remote'}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          {job.type || 'Full-time'}
                        </span>
                        <span className="flex items-center gap-1">
                          <IndianRupee className="w-4 h-4" />
                          {formatSalary(job)}
                        </span>
                      </div>
                    </div>
                    <RiskBadge level={job.riskLevel} percentage={job.riskPercentage} />
                  </div>

                  {/* Skills */}
                  {job.skills && job.skills.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {job.skills.map((skill, idx) => (
                        <Badge 
                          key={idx} 
                          variant="secondary"
                          className={cn(
                            "text-xs",
                            job.skillGaps.includes(skill) && "bg-warning/10 text-warning border-warning/20"
                          )}
                        >
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  )}

                  {/* Readiness Bar */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Your Readiness</span>
                      <span className={cn(
                        "font-semibold",
                        job.readiness >= 70 ? "text-ready" : 
                        job.readiness >= 50 ? "text-caution" : "text-warning"
                      )}>
                        {job.readiness}%
                      </span>
                    </div>
                    <ProgressBar 
                      value={job.readiness} 
                      variant={job.readiness >= 70 ? "ready" : job.readiness >= 50 ? "caution" : "warning"}
                      size="md"
                    />
                  </div>

                  {/* AI Insight */}
                  <div className="flex items-start gap-2 bg-primary/5 rounded-lg p-3">
                    <Sparkles className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                    <p className="text-sm text-muted-foreground">{job.insight}</p>
                  </div>
                </div>

                {/* Right: Actions */}
                <div className="flex flex-col gap-2 lg:w-40">
                  <Button 
                    onClick={() => handleApplyClick(job)}
                    disabled={appliedJobs.has(job._id!)}
                    className={cn(
                      "w-full",
                      appliedJobs.has(job._id!) && "opacity-50 cursor-not-allowed",
                      !appliedJobs.has(job._id!) && job.riskLevel === "low" && "bg-ready hover:bg-ready/90 text-background",
                      !appliedJobs.has(job._id!) && job.riskLevel === "medium" && "bg-caution hover:bg-caution/90 text-background",
                      !appliedJobs.has(job._id!) && job.riskLevel === "high" && "bg-warning/80 hover:bg-warning/70"
                    )}
                  >
                    {appliedJobs.has(job._id!) ? 'Applied' : (
                      <>
                        Apply Now
                        <ArrowUpRight className="w-4 h-4 ml-1" />
                      </>
                    )}
                  </Button>
                  
                  {!appliedJobs.has(job._id!) && job.riskLevel !== "low" && (
                    <Button 
                      variant="outline" 
                      className="w-full text-sm"
                      onClick={() => handleImproveFirst(job)}
                    >
                      Improve First
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
        )}

        {/* Summary */}
        <AIInsight
          observation={`Based on your current skill profile, you have ${lowRiskCount} low-risk opportunities where success probability exceeds 75%.`}
          impact="Applying to high-risk positions now may result in rejection, but provides valuable interview experience."
          advice="Consider completing your roadmap tasks before applying to medium/high risk positions to maximize success."
        />
      </div>

      {/* Risk Warning Modal */}
      {selectedJob && (
        <ApplyConfirmModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onProceed={handleProceedFromWarning}
          role={selectedJob.title}
          company={selectedJob.company?.name || 'Unknown Company'}
          readiness={selectedJob.readiness}
          riskPercentage={selectedJob.riskPercentage}
          skillGaps={selectedJob.skillGaps}
          riskFactors={selectedJob.riskFactors}
        />
      )}

      {/* Application Dialog */}
      <Dialog open={isApplyDialogOpen} onOpenChange={setIsApplyDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Apply for Position</DialogTitle>
            <DialogDescription>
              {selectedJob?.title} at {selectedJob?.company?.name}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="flex items-center justify-between p-3 bg-secondary/50 rounded-lg">
              <div>
                <p className="font-medium">{user?.name}</p>
                <p className="text-sm text-muted-foreground">{user?.email}</p>
              </div>
              <Badge className={cn(
                selectedJob?.riskLevel === "low" && "bg-ready/10 text-ready",
                selectedJob?.riskLevel === "medium" && "bg-caution/10 text-caution",
                selectedJob?.riskLevel === "high" && "bg-warning/10 text-warning"
              )}>
                {selectedJob?.readiness}% Match
              </Badge>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">
                Cover Letter (Optional)
              </label>
              <Textarea
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
                placeholder="Tell the recruiter why you're a great fit for this role..."
                rows={5}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsApplyDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmitApplication} disabled={isApplying}>
              {isApplying ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Submit Application
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
};

export default Opportunities;
