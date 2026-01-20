import { useState, useEffect } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { 
  Download, FileText, Calendar, Filter, 
  Sparkles, Award, Briefcase, Search
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

const FILE_ICONS: Record<string, string> = {
  pdf: '📄',
  docx: '📝',
  doc: '📝'
};

interface ResumeTemplate {
  id: string;
  fileName: string;
  title: string;
  fileType: string;
  fileSize: number;
  createdAt: string;
  role: string;
  experienceLevel: string;
}

export default function ResumeTemplates() {
  const [templates, setTemplates] = useState<ResumeTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [experienceFilter, setExperienceFilter] = useState('All');

  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    try {
      setLoading(true);
      const response = await fetch('http://localhost:3001/api/resume-templates');
      const result = await response.json();

      if (result.success) {
        setTemplates(result.data);
      }
    } catch (error) {
      console.error('Error fetching templates:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = (fileName: string) => {
    window.open(`http://localhost:3001/api/resume-templates/download/${fileName}`, '_blank');
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString();
  };

  // Get unique roles and experience levels
  const roles = ['All', ...Array.from(new Set(templates.map(t => t.role)))];
  const experienceLevels = ['All', ...Array.from(new Set(templates.map(t => t.experienceLevel)))];

  // Filter templates
  const filteredTemplates = templates.filter(template => {
    const matchesSearch = template.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = roleFilter === 'All' || template.role === roleFilter;
    const matchesExperience = experienceFilter === 'All' || template.experienceLevel === experienceFilter;
    return matchesSearch && matchesRole && matchesExperience;
  });

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <FileText className="w-5 h-5 text-primary" />
              </div>
              Resume Templates
            </h1>
            <p className="text-muted-foreground mt-1">
              ATS-optimized, professionally designed resume templates
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-yellow-500" />
            <span className="text-sm font-medium text-foreground">SkillTwin Approved</span>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <div className="card-surface p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <FileText className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{templates.length}</p>
                <p className="text-xs text-muted-foreground">Templates Available</p>
              </div>
            </div>
          </div>
          <div className="card-surface p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-caution/10 flex items-center justify-center">
                <Briefcase className="w-5 h-5 text-caution" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{roles.length - 1}</p>
                <p className="text-xs text-muted-foreground">Role Categories</p>
              </div>
            </div>
          </div>
          <div className="card-surface p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-ready/10 flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-ready" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">ATS</p>
                <p className="text-xs text-muted-foreground">Optimized</p>
              </div>
            </div>
          </div>
        </div>

        {/* Info Banner */}
        <div className="card-surface p-4 border-l-4 border-primary bg-primary/5">
          <div className="flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-foreground">
                Professional Resume Templates
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Download editable templates optimized for Applicant Tracking Systems (ATS). 
                Customize with your details and upload to your profile.
              </p>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="card-surface p-4">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Search */}
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                placeholder="Search templates..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-background"
              />
            </div>

            {/* Role Filter */}
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-full lg:w-48 bg-background">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Role" />
              </SelectTrigger>
              <SelectContent>
                {roles.map(role => (
                  <SelectItem key={role} value={role}>
                    {role}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Experience Filter */}
            <Select value={experienceFilter} onValueChange={setExperienceFilter}>
              <SelectTrigger className="w-full lg:w-48 bg-background">
                <SelectValue placeholder="Experience" />
              </SelectTrigger>
              <SelectContent>
                {experienceLevels.map(level => (
                  <SelectItem key={level} value={level}>
                    {level}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Templates Grid */}
        {loading ? (
          <div className="card-surface p-12 text-center">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Loading templates...</p>
          </div>
        ) : filteredTemplates.length === 0 ? (
          <div className="card-surface p-12 text-center">
            <FileText className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
            <p className="text-lg font-medium text-foreground">No templates found</p>
            <p className="text-muted-foreground mt-2">
              {templates.length === 0 
                ? 'Resume templates will appear here once added'
                : 'Try adjusting your filters or search query'
              }
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredTemplates.map((template) => (
              <div
                key={template.id}
                className="card-surface group hover:border-primary/50 transition-all duration-200"
              >
                {/* Header */}
                <div className="p-4 border-b border-border">
                  <div className="flex items-start gap-3">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-2xl shrink-0">
                      {FILE_ICONS[template.fileType] || '📄'}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold text-foreground line-clamp-2 group-hover:text-primary transition-colors">
                        {template.title}
                      </h3>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                          {template.role}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-caution/10 text-caution">
                          {template.experienceLevel}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Body */}
                <div className="p-4 space-y-3">
                  {/* File Info */}
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <FileText className="w-3 h-3" />
                      {template.fileType.toUpperCase()}
                    </div>
                    <div>{formatFileSize(template.fileSize)}</div>
                  </div>

                  {/* Features */}
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <div className="w-1.5 h-1.5 rounded-full bg-ready"></div>
                      ATS-Optimized Format
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <div className="w-1.5 h-1.5 rounded-full bg-primary"></div>
                      Editable in Word/Google Docs
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <div className="w-1.5 h-1.5 rounded-full bg-caution"></div>
                      Professional Layout
                    </div>
                  </div>

                  {/* Date */}
                  <div className="flex items-center gap-1 text-xs text-muted-foreground pt-2 border-t border-border">
                    <Calendar className="w-3 h-3" />
                    Added {formatDate(template.createdAt)}
                  </div>
                </div>

                {/* Footer */}
                <div className="p-4 pt-0">
                  <Button
                    onClick={() => handleDownload(template.fileName)}
                    className="w-full gap-2"
                  >
                    <Download className="w-4 h-4" />
                    Download Template
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </MainLayout>
  );
}
