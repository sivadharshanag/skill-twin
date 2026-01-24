import { useState, useEffect } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { 
  Download, FileText, Calendar, Filter, 
  Sparkles, Award, Briefcase, Search, Eye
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
  single: '📄',
  double: '📑'
};

interface ResumeTemplate {
  _id: string;
  name: string;
  originalName: string;
  type: 'single' | 'double';
  cloudinaryUrl: string;
  cloudinaryPublicId: string;
  thumbnailUrl?: string;
  fileSize?: number;
  downloads: number;
  uploadedAt: string;
  createdAt: string;
  updatedAt: string;
}

export default function ResumeTemplates() {
  const [templates, setTemplates] = useState<ResumeTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

  useEffect(() => {
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/resume-templates`);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (result.success && result.data) {
        setTemplates(result.data);
      } else {
        console.warn('Unexpected API response format:', result);
      }
    } catch (error) {
      console.error('Error fetching templates:', error);
    } finally {
      setLoading(false);
    }
  };

  const getFileServeUrl = (template: ResumeTemplate, download: boolean = false) => {
    // Use static files from public folder (works on both local and production)
    const filename = template.originalName;
    const type = template.type;
    // Files are served from /resumes/single/ or /resumes/double/
    const baseUrl = `/resumes/${type}/${encodeURIComponent(filename)}`;
    return baseUrl;
  };

  const handleDownload = async (template: ResumeTemplate) => {
    try {
      const downloadUrl = getFileServeUrl(template);
      
      // Fetch the file and create a blob for proper download
      const response = await fetch(downloadUrl);
      if (!response.ok) throw new Error('Failed to fetch file');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      
      // Create temporary link and trigger download
      const link = document.createElement('a');
      link.href = url;
      link.download = template.originalName.endsWith('.pdf') ? template.originalName : `${template.originalName}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // Clean up the blob URL
      window.URL.revokeObjectURL(url);
      
      // Increment download count
      try {
        await fetch(`${API_URL}/resume-templates/increment-download/${template._id}`, {
          method: 'POST'
        });
      } catch (err) {
        console.warn('Failed to increment download count:', err);
      }
    } catch (error) {
      console.error('Download error:', error);
    }
  };

  const handleView = (template: ResumeTemplate) => {
    // Open the PDF directly in a new tab for viewing
    const viewUrl = getFileServeUrl(template, false);
    window.open(viewUrl, '_blank', 'noopener,noreferrer');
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

  // Get unique template types
  const templateTypes = ['All', 'single', 'double'];

  // Filter templates
  const filteredTemplates = templates.filter(template => {
    const matchesSearch = template.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = typeFilter === 'All' || template.type === typeFilter;
    return matchesSearch && matchesType;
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
                <p className="text-2xl font-bold text-foreground">{templateTypes.length - 1}</p>
                <p className="text-xs text-muted-foreground">Template Types</p>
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

            {/* Type Filter */}
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-full lg:w-48 bg-background">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Template Type" />
              </SelectTrigger>
              <SelectContent>
                {templateTypes.map(type => (
                  <SelectItem key={type} value={type}>
                    {type === 'All' ? 'All Types' : type === 'single' ? 'Single Column' : 'Double Column'}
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
                key={template._id}
                className="card-surface group hover:border-primary/50 transition-all duration-200"
              >
                {/* Header */}
                <div className="p-4 border-b border-border">
                  <div className="flex items-start gap-3">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-2xl shrink-0">
                      {FILE_ICONS[template.type] || '📄'}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold text-foreground line-clamp-2 group-hover:text-primary transition-colors">
                        {template.name}
                      </h3>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                          {template.type === 'single' ? 'Single Column' : 'Double Column'}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded-full bg-caution/10 text-caution">
                          PDF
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
                      PDF
                    </div>
                    <div>{template.fileSize ? formatFileSize(template.fileSize) : 'N/A'}</div>
                  </div>

                  {/* Features */}
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <div className="w-1.5 h-1.5 rounded-full bg-ready"></div>
                      ATS-Optimized Format
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <div className="w-1.5 h-1.5 rounded-full bg-primary"></div>
                      Professional Layout
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <div className="w-1.5 h-1.5 rounded-full bg-caution"></div>
                      {template.type === 'single' ? 'Clean Single Column' : 'Organized Double Column'}
                    </div>
                  </div>

                  {/* Date & Downloads */}
                  <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t border-border">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      Added {formatDate(template.uploadedAt)}
                    </div>
                    {template.downloads > 0 && (
                      <div className="flex items-center gap-1">
                        <Download className="w-3 h-3" />
                        {template.downloads}
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer */}
                <div className="p-4 pt-0 space-y-2">
                  <Button
                    onClick={() => handleView(template)}
                    variant="outline"
                    className="w-full gap-2"
                  >
                    <Eye className="w-4 h-4" />
                    Preview
                  </Button>
                  <Button
                    onClick={() => handleDownload(template)}
                    className="w-full gap-2"
                  >
                    <Download className="w-4 h-4" />
                    Download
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
