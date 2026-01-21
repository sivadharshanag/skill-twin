import { useState, useEffect } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { jobsApi, Job } from '@/lib/api';
import {
  Plus,
  Search,
  Briefcase,
  MapPin,
  Clock,
  Users,
  DollarSign,
  Edit2,
  Trash2,
  Eye,
  Loader2,
  Building,
  Calendar
} from 'lucide-react';
import { cn } from '@/lib/utils';

const JOB_TYPES = ['Full-time', 'Part-time', 'Contract', 'Internship', 'Remote'];
const EXPERIENCE_LEVELS = ['fresher', 'junior', 'mid', 'senior'];
const EXPERIENCE_LEVEL_LABELS: Record<string, string> = { fresher: 'Fresher/Entry Level', junior: 'Junior', mid: 'Mid Level', senior: 'Senior' };

const JobManagement = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [filteredJobs, setFilteredJobs] = useState<Job[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    requirements: '',
    location: '',
    type: 'Full-time' as 'Full-time' | 'Contract' | 'Part-time' | 'Internship',
    experienceLevel: 'mid' as 'fresher' | 'junior' | 'mid' | 'senior',
    salary: { min: 0, max: 0, currency: 'USD' },
    skills: '',
    deadline: '',
    company: {
      name: '',
      logo: '',
      website: ''
    }
  });

  useEffect(() => {
    fetchJobs();
  }, [user]);

  useEffect(() => {
    filterJobs();
  }, [jobs, searchQuery, filterStatus]);

  const fetchJobs = async () => {
    if (!user?._id) return;

    try {
      setIsLoading(true);
      const response = await jobsApi.getByRecruiter(user._id);
      setJobs(response || []);
    } catch (error: any) {
      console.error('Fetch jobs error:', error);
      setJobs([]);
    } finally {
      setIsLoading(false);
    }
  };

  const filterJobs = () => {
    let filtered = [...jobs];
    
    if (searchQuery) {
      filtered = filtered.filter(job => 
        job.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        job.location?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    if (filterStatus !== 'all') {
      filtered = filtered.filter(job => job.status === filterStatus);
    }
    
    setFilteredJobs(filtered);
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      requirements: '',
      location: '',
      type: 'Full-time' as 'Full-time' | 'Contract' | 'Part-time' | 'Internship',
      experienceLevel: 'mid' as 'fresher' | 'junior' | 'mid' | 'senior',
      salary: { min: 0, max: 0, currency: 'USD' },
      skills: '',
      deadline: '',
      company: {
        name: user?.name || '',
        logo: '',
        website: ''
      }
    });
    setEditingJob(null);
  };

  const openCreateDialog = () => {
    resetForm();
    setIsDialogOpen(true);
  };

  const openEditDialog = (job: Job) => {
    setEditingJob(job);
    setFormData({
      title: job.title,
      description: job.description,
      requirements: Array.isArray(job.requirements) ? job.requirements.join('\n') : job.requirements || '',
      location: job.location || '',
      type: (job.type || job.employmentType || 'Full-time') as 'Full-time' | 'Contract' | 'Part-time' | 'Internship',
      experienceLevel: (job.experienceLevel || 'mid') as 'fresher' | 'junior' | 'mid' | 'senior',
      salary: job.salary || { min: 0, max: 0, currency: 'USD' },
      skills: Array.isArray(job.skills) ? job.skills.join(', ') : (Array.isArray(job.requiredSkills) ? job.requiredSkills.join(', ') : ''),
      deadline: job.deadline ? new Date(job.deadline).toISOString().split('T')[0] : '',
      company: typeof job.company === 'string' 
        ? { name: job.company, logo: '', website: '' } 
        : { name: job.company?.name || '', logo: job.company?.logo || '', website: job.company?.website || '' }
    });
    setIsDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?._id) return;

    try {
      setIsSaving(true);
      
      // Map experienceLevel to backend enum values
      const expLevelMap: Record<string, string> = {
        'Entry Level': 'fresher',
        'fresher': 'fresher',
        'junior': 'junior',
        'mid': 'mid',
        'senior': 'senior'
      };
      
      const jobData = {
        title: formData.title,
        description: formData.description,
        location: formData.location,
        employmentType: formData.type,
        experienceLevel: expLevelMap[formData.experienceLevel] || 'mid',
        salaryMin: formData.salary.min,
        salaryMax: formData.salary.max,
        applicationDeadline: formData.deadline,
        requiredSkills: formData.skills.split(',').map(s => s.trim()).filter(Boolean),
      };

      if (editingJob) {
        await jobsApi.update(editingJob._id!, user._id, jobData);
        toast({
          title: 'Job Updated',
          description: 'Job posting has been updated successfully.'
        });
      } else {
        await jobsApi.create(user._id, jobData);
        toast({
          title: 'Job Created',
          description: 'New job posting has been created successfully.'
        });
      }

      setIsDialogOpen(false);
      resetForm();
      fetchJobs();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to save job',
        variant: 'destructive'
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (jobId: string) => {
    if (!window.confirm('Are you sure you want to delete this job posting?')) return;
    if (!user?._id) return;

    try {
      await jobsApi.delete(jobId, user._id);
      toast({
        title: 'Job Deleted',
        description: 'Job posting has been deleted successfully.'
      });
      fetchJobs();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete job',
        variant: 'destructive'
      });
    }
  };

  const handleStatusChange = async (jobId: string, newStatus: 'open' | 'active' | 'closed' | 'draft') => {
    if (!user?._id) return;
    
    try {
      await jobsApi.update(jobId, user._id, { status: newStatus });
      toast({
        title: 'Status Updated',
        description: `Job status changed to ${newStatus}.`
      });
      fetchJobs();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update status',
        variant: 'destructive'
      });
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return 'bg-green-500/10 text-green-700 border-green-500/20';
      case 'closed': return 'bg-red-500/10 text-red-700 border-red-500/20';
      case 'paused': return 'bg-yellow-500/10 text-yellow-700 border-yellow-500/20';
      default: return 'bg-gray-500/10 text-gray-700 border-gray-500/20';
    }
  };

  const formatSalary = (salary?: { min: number; max: number; currency: string }) => {
    if (!salary || (!salary.min && !salary.max)) return 'Competitive';
    const format = (n: number) => n >= 1000 ? `${(n / 1000).toFixed(0)}k` : n;
    return `$${format(salary.min)} - $${format(salary.max)}`;
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString();
  };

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
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Job Management</h1>
            <p className="text-muted-foreground">Create and manage your job postings</p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={openCreateDialog} className="bg-primary hover:bg-primary/90">
                <Plus className="w-4 h-4 mr-2" />
                Create Job
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingJob ? 'Edit Job' : 'Create New Job'}</DialogTitle>
                <DialogDescription>
                  {editingJob ? 'Update job posting details' : 'Fill in the details for your new job posting'}
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="title">Job Title *</Label>
                    <Input
                      id="title"
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      placeholder="e.g., Senior Frontend Developer"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="location">Location *</Label>
                    <Input
                      id="location"
                      value={formData.location}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      placeholder="e.g., San Francisco, CA or Remote"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Job Description *</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Describe the role, responsibilities, and what you're looking for..."
                    rows={4}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="requirements">Requirements (one per line)</Label>
                  <Textarea
                    id="requirements"
                    value={formData.requirements}
                    onChange={(e) => setFormData({ ...formData, requirements: e.target.value })}
                    placeholder="5+ years of experience&#10;Strong React skills&#10;Team player"
                    rows={3}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="type">Job Type</Label>
                    <Select
                      value={formData.type}
                      onValueChange={(value) => setFormData({ ...formData, type: value as 'Full-time' | 'Contract' | 'Part-time' | 'Internship' })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        {JOB_TYPES.map(type => (
                          <SelectItem key={type} value={type}>{type}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="experience">Experience Level</Label>
                    <Select
                      value={formData.experienceLevel}
                      onValueChange={(value) => setFormData({ ...formData, experienceLevel: value as 'fresher' | 'junior' | 'mid' | 'senior' })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select level" />
                      </SelectTrigger>
                      <SelectContent>
                        {EXPERIENCE_LEVELS.map(level => (
                          <SelectItem key={level} value={level}>{EXPERIENCE_LEVEL_LABELS[level] || level}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Salary Range (USD)</Label>
                    <div className="flex gap-2">
                      <Input
                        type="number"
                        value={formData.salary.min || ''}
                        onChange={(e) => setFormData({
                          ...formData,
                          salary: { ...formData.salary, min: parseInt(e.target.value) || 0 }
                        })}
                        placeholder="Min"
                      />
                      <Input
                        type="number"
                        value={formData.salary.max || ''}
                        onChange={(e) => setFormData({
                          ...formData,
                          salary: { ...formData.salary, max: parseInt(e.target.value) || 0 }
                        })}
                        placeholder="Max"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="deadline">Application Deadline</Label>
                    <Input
                      id="deadline"
                      type="date"
                      value={formData.deadline}
                      onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="skills">Required Skills (comma-separated)</Label>
                  <Input
                    id="skills"
                    value={formData.skills}
                    onChange={(e) => setFormData({ ...formData, skills: e.target.value })}
                    placeholder="React, TypeScript, Node.js, MongoDB"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="companyName">Company Name</Label>
                  <Input
                    id="companyName"
                    value={formData.company.name}
                    onChange={(e) => setFormData({
                      ...formData,
                      company: { ...formData.company, name: e.target.value }
                    })}
                    placeholder="Your company name"
                  />
                </div>

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSaving}>
                    {isSaving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                    {editingJob ? 'Update Job' : 'Create Job'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search jobs..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-full sm:w-[150px]">
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="paused">Paused</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Jobs List */}
        {filteredJobs.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <Briefcase className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
              <h3 className="text-lg font-semibold text-foreground mb-2">No Jobs Found</h3>
              <p className="text-muted-foreground mb-4">
                {searchQuery || filterStatus !== 'all'
                  ? 'Try adjusting your filters'
                  : 'Create your first job posting to start receiving applications'}
              </p>
              <Button onClick={openCreateDialog}>
                <Plus className="w-4 h-4 mr-2" />
                Create Job
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {filteredJobs.map((job) => (
              <Card key={job._id} className="overflow-hidden hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-start gap-3">
                        <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                          <Building className="w-6 h-6 text-primary" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-semibold text-lg text-foreground">{job.title}</h3>
                            <Badge className={getStatusColor(job.status || 'open')}>
                              {job.status || 'open'}
                            </Badge>
                          </div>
                          <div className="flex flex-wrap items-center gap-4 mt-2 text-sm text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <MapPin className="w-4 h-4" />
                              {job.location}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-4 h-4" />
                              {job.type}
                            </span>
                            <span className="flex items-center gap-1">
                              <DollarSign className="w-4 h-4" />
                              {formatSalary(job.salary)}
                            </span>
                            <span className="flex items-center gap-1">
                              <Users className="w-4 h-4" />
                              {job.applicantCount || 0} applicants
                            </span>
                          </div>
                          {job.skills && job.skills.length > 0 && (
                            <div className="flex flex-wrap gap-2 mt-3">
                              {job.skills.slice(0, 5).map((skill, idx) => (
                                <Badge key={idx} variant="secondary" className="text-xs">
                                  {skill}
                                </Badge>
                              ))}
                              {job.skills.length > 5 && (
                                <Badge variant="secondary" className="text-xs">
                                  +{job.skills.length - 5} more
                                </Badge>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Select
                        value={job.status || 'active'}
                        onValueChange={(value) => handleStatusChange(job._id!, value as 'open' | 'active' | 'closed' | 'draft')}
                      >
                        <SelectTrigger className="w-[100px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="active">Active</SelectItem>
                          <SelectItem value="open">Open</SelectItem>
                          <SelectItem value="closed">Closed</SelectItem>
                          <SelectItem value="draft">Draft</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button variant="outline" size="icon" onClick={() => openEditDialog(job)}>
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button variant="outline" size="icon" onClick={() => handleDelete(job._id!)}>
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </Button>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between mt-4 pt-4 border-t border-border">
                    <span className="text-sm text-muted-foreground flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      Posted: {formatDate(job.createdAt)}
                    </span>
                    {job.deadline && (
                      <span className="text-sm text-muted-foreground flex items-center gap-1">
                        Deadline: {formatDate(job.deadline)}
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default JobManagement;
