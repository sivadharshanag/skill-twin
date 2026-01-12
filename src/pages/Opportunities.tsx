import { useState, useEffect } from "react";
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
  DollarSign,
  Clock,
  CheckCircle2,
  Loader2,
  Send
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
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
  const { user } = useAuth();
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
  }, [user]);

  useEffect(() => {
    filterJobs();
  }, [jobs, searchQuery, filterType, filterRisk]);

  const fetchJobs = async () => {
    try {
      setIsLoading(true);
      const response = await jobsApi.getAll();
      
      // Enhance jobs with AI readiness analysis
      const userSkills = user?.projects?.flatMap(p => p.techStack) || [];
      const enhancedJobs: JobWithReadiness[] = (response || []).map((job: Job) => {
        const jobSkills = job.skills || [];
        const matchingSkills = jobSkills.filter(skill => 
          userSkills.some(us => us.toLowerCase().includes(skill.toLowerCase()))
        );
        const readiness = jobSkills.length > 0 
          ? Math.round((matchingSkills.length / jobSkills.length) * 100) 
          : 50;
        
        const riskPercentage = 100 - readiness;
        const riskLevel: "low" | "medium" | "high" = 
          riskPercentage <= 30 ? "low" : 
          riskPercentage <= 50 ? "medium" : "high";
        
        const skillGaps = jobSkills.filter(skill => 
          !userSkills.some(us => us.toLowerCase().includes(skill.toLowerCase()))
        );
        
        return {
          ...job,
          readiness,
          riskPercentage,
          riskLevel,
          insight: generateInsight(readiness, job.title, skillGaps),
          skillGaps,
          riskFactors: generateRiskFactors(riskLevel, skillGaps)
        };
      });
      
      setJobs(enhancedJobs);
    } catch (error) {
      console.error('Fetch jobs error:', error);
      // Use mock data for demo
      setJobs([
        {
          _id: "1",
          title: "Frontend Developer Intern",
          description: "Join our team to build beautiful user interfaces...",
          company: { name: "Vercel", logo: "", website: "https://vercel.com" },
          location: "Remote",
          type: "Internship",
          experienceLevel: "Entry Level",
          salary: { min: 40000, max: 60000, currency: "USD" },
          skills: ["React", "TypeScript", "CSS", "Node.js"],
          recruiterId: "r1",
          status: "open",
          readiness: 82,
          riskPercentage: 18,
          riskLevel: "low",
          insight: "Strong React and JavaScript skills align well with this role.",
          skillGaps: ["TypeScript generics could be stronger"],
          riskFactors: ["Minor gap in advanced TypeScript patterns"],
        },
        {
          _id: "2",
          title: "Full Stack Engineer Intern",
          description: "Build scalable payment solutions...",
          company: { name: "Stripe", logo: "", website: "https://stripe.com" },
          location: "San Francisco, CA",
          type: "Internship",
          experienceLevel: "Entry Level",
          salary: { min: 50000, max: 70000, currency: "USD" },
          skills: ["Node.js", "React", "PostgreSQL", "AWS"],
          recruiterId: "r2",
          status: "open",
          readiness: 68,
          riskPercentage: 42,
          riskLevel: "medium",
          insight: "Your frontend skills are solid, but backend experience may be challenged.",
          skillGaps: ["PostgreSQL", "AWS"],
          riskFactors: ["Backend-heavy technical assessment"],
        },
        {
          _id: "3",
          title: "Software Engineer Intern",
          description: "Work on world-scale infrastructure...",
          company: { name: "Google", logo: "", website: "https://google.com" },
          location: "Mountain View, CA",
          type: "Internship",
          experienceLevel: "Entry Level",
          salary: { min: 60000, max: 80000, currency: "USD" },
          skills: ["Python", "Algorithms", "System Design", "Java"],
          recruiterId: "r3",
          status: "open",
          readiness: 52,
          riskPercentage: 65,
          riskLevel: "high",
          insight: "Rigorous interview process requires strong algorithm skills.",
          skillGaps: ["Algorithms", "System Design", "Java"],
          riskFactors: ["Rigorous algorithm rounds", "High competition"],
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchAppliedJobs = async () => {
    if (!user?.id) return;
    try {
      const applications = await applicationsApi.getByStudent(user.id);
      const appliedIds = new Set((applications || []).map((a: any) => a.jobId));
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

  const generateInsight = (readiness: number, title: string, gaps: string[]) => {
    if (readiness >= 80) {
      return `Excellent match! Your skills align very well with this ${title} position.`;
    } else if (readiness >= 60) {
      return `Good potential. Consider strengthening ${gaps.slice(0, 2).join(' and ')} to improve your chances.`;
    } else {
      return `This role requires skills you're still developing. Focus on ${gaps.slice(0, 2).join(' and ')} first.`;
    }
  };

  const generateRiskFactors = (riskLevel: string, gaps: string[]) => {
    if (riskLevel === "low") {
      return ["Minor skill gaps easily addressed"];
    } else if (riskLevel === "medium") {
      return gaps.slice(0, 2).map(g => `Gap in ${g}`);
    } else {
      return [...gaps.slice(0, 2).map(g => `Significant gap in ${g}`), "Competitive candidate pool"];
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

  const handleSubmitApplication = async () => {
    if (!user?.id || !selectedJob) return;

    try {
      setIsApplying(true);
      await applicationsApi.apply({
        jobId: selectedJob._id!,
        studentId: user.id,
        coverLetter,
        applicantName: user.name,
        applicantEmail: user.email
      });

      toast({
        title: "Application Submitted!",
        description: `Your application for ${selectedJob.title} at ${selectedJob.company?.name} has been sent.`,
      });

      setAppliedJobs(prev => new Set([...prev, selectedJob._id!]));
      setIsApplyDialogOpen(false);
      setCoverLetter('');
      setSelectedJob(null);
    } catch (error: any) {
      toast({
        title: "Application Failed",
        description: error.message || "Failed to submit application. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsApplying(false);
    }
  };

  const formatSalary = (salary?: { min: number; max: number; currency: string }) => {
    if (!salary || (!salary.min && !salary.max)) return 'Competitive';
    const format = (n: number) => n >= 1000 ? `$${(n / 1000).toFixed(0)}k` : `$${n}`;
    return `${format(salary.min)} - ${format(salary.max)}`;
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
                          <DollarSign className="w-4 h-4" />
                          {formatSalary(job.salary)}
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
