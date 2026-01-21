import { useState, useEffect } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { 
  Upload, FileText, Download, Eye, Search, 
  Calendar, User, Trash2, AlertCircle, CheckCircle,
  BookOpen, Share2, FolderOpen, Star, Filter,
  TrendingUp, Clock, Sparkles, ChevronRight, RefreshCw
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

const CATEGORIES = [
  { id: 'All', name: 'All Categories', icon: '📚' },
  { id: 'Operating Systems', name: 'Operating Systems', icon: '💻' },
  { id: 'DBMS', name: 'DBMS', icon: '🗄️' },
  { id: 'Computer Networks', name: 'Computer Networks', icon: '🌐' },
  { id: 'Data Structures', name: 'Data Structures', icon: '🌳' },
  { id: 'Algorithms', name: 'Algorithms', icon: '⚡' },
  { id: 'OOP', name: 'OOP Concepts', icon: '🧩' },
  { id: 'System Design', name: 'System Design', icon: '🏗️' },
  { id: 'Web Development', name: 'Web Development', icon: '🌍' },
  { id: 'Machine Learning', name: 'Machine Learning', icon: '🤖' },
  { id: 'Aptitude', name: 'Aptitude', icon: '🧮' },
  { id: 'Verbal', name: 'Verbal', icon: '📝' },
  { id: 'Interview Tips', name: 'Interview Tips', icon: '💡' },
  { id: 'Other', name: 'Other', icon: '📁' }
];

const FILE_ICONS: Record<string, string> = {
  pdf: '📄',
  docx: '📝',
  doc: '📝',
  txt: '📃',
  jpg: '🖼️',
  jpeg: '🖼️',
  png: '🖼️'
};

interface Note {
  _id: string;
  title: string;
  description?: string;
  category: string;
  tags?: string[];
  fileName: string;
  fileType: string;
  fileSize: number;
  uploaderName: string;
  uploadedBy: { _id: string; name: string };
  downloads: number;
  views: number;
  averageRating: number;
  totalRatings: number;
  createdAt: string;
}

// Star Rating Component
const StarRating = ({ 
  rating, 
  onRate, 
  readonly = false, 
  size = 'md' 
}: { 
  rating: number; 
  onRate?: (rating: number) => void;
  readonly?: boolean;
  size?: 'sm' | 'md' | 'lg';
}) => {
  const [hoverRating, setHoverRating] = useState(0);
  const sizeClasses = {
    sm: 'w-3 h-3',
    md: 'w-4 h-4',
    lg: 'w-5 h-5'
  };

  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={readonly}
          onClick={() => onRate?.(star)}
          onMouseEnter={() => !readonly && setHoverRating(star)}
          onMouseLeave={() => setHoverRating(0)}
          className={cn(
            "transition-colors",
            readonly ? "cursor-default" : "cursor-pointer hover:scale-110"
          )}
        >
          <Star 
            className={cn(
              sizeClasses[size],
              (hoverRating || rating) >= star 
                ? "fill-yellow-400 text-yellow-400" 
                : "text-muted-foreground/30"
            )} 
          />
        </button>
      ))}
    </div>
  );
};

export default function CommunityNotes() {
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('recent');
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [myNotesView, setMyNotesView] = useState(false);
  const [categoryCounts, setCategoryCounts] = useState<{category: string; count: number}[]>([]);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalNotes: 0,
    hasMore: false
  });
  const [myNotesStats, setMyNotesStats] = useState<{
    totalNotes: number;
    totalDownloads: number;
    totalViews: number;
  } | null>(null);
  const [ratingNote, setRatingNote] = useState<string | null>(null);
  const [userRatings, setUserRatings] = useState<Record<string, number>>({});

  const [uploadForm, setUploadForm] = useState({
    title: '',
    description: '',
    category: '',
    tags: '',
    file: null as File | null
  });
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');

  useEffect(() => {
    fetchNotes();
    fetchCategoryCounts();
  }, [selectedCategory, searchQuery, sortBy, pagination.currentPage, myNotesView]);

  const fetchNotes = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('skilltwin_token');
      
      let url = '';
      if (myNotesView) {
        url = '/api/notes/user/my-notes';
      } else {
        const params = new URLSearchParams({
          page: String(pagination.currentPage),
          limit: '20',
          sortBy
        });
        if (selectedCategory !== 'All') params.append('category', selectedCategory);
        if (searchQuery) params.append('search', searchQuery);
        url = `/api/notes?${params}`;
      }

      const response = await fetch(`${API_URL.replace('/api', '')}${url}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });

      if (!response.ok) throw new Error('Failed to fetch notes');

      const result = await response.json();

      if (myNotesView) {
        setNotes(result.data.notes);
        setMyNotesStats(result.data.stats);
      } else {
        setNotes(result.data.notes);
        setPagination(result.data.pagination);
      }
    } catch (error) {
      console.error('Error fetching notes:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategoryCounts = async () => {
    try {
      const response = await fetch(`${API_URL}/notes/categories`);
      if (response.ok) {
        const result = await response.json();
        setCategoryCounts(result.data);
      }
    } catch (error) {
      console.error('Error fetching category counts:', error);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        setUploadError('File size must be less than 10MB');
        return;
      }
      setUploadForm({ ...uploadForm, file });
      setUploadError('');
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploading(true);
    setUploadError('');
    setUploadSuccess('');

    try {
      const token = localStorage.getItem('skilltwin_token');
      if (!token) {
        setUploadError('Please login to upload notes');
        setUploading(false);
        return;
      }

      if (!uploadForm.file) {
        setUploadError('Please select a file');
        setUploading(false);
        return;
      }

      const formData = new FormData();
      formData.append('file', uploadForm.file);
      formData.append('title', uploadForm.title);
      formData.append('description', uploadForm.description);
      formData.append('category', uploadForm.category);
      formData.append('tags', uploadForm.tags);

      const response = await fetch(`${API_URL}/notes/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Upload failed');
      }

      setUploadSuccess('Note uploaded successfully! 🎉');
      setUploadForm({ title: '', description: '', category: '', tags: '', file: null });
      setTimeout(() => {
        setUploadDialogOpen(false);
        setUploadSuccess('');
        fetchNotes();
        fetchCategoryCounts();
      }, 1500);

    } catch (error: any) {
      setUploadError(error.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = (noteId: string) => {
    window.open(`${API_URL}/notes/${noteId}/download`, '_blank');
  };

  const handleDelete = async (noteId: string) => {
    if (!window.confirm('Are you sure you want to delete this note?')) return;

    try {
      const token = localStorage.getItem('skilltwin_token');
      const response = await fetch(`${API_URL}/notes/${noteId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.ok) {
        fetchNotes();
        fetchCategoryCounts();
      }
    } catch (error) {
      console.error('Delete error:', error);
    }
  };

  const handleRate = async (noteId: string, rating: number) => {
    try {
      const token = localStorage.getItem('skilltwin_token');
      if (!token) {
        alert('Please login to rate notes');
        return;
      }

      const response = await fetch(`${API_URL}/notes/${noteId}/rate`, {
        method: 'POST',
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ rating })
      });

      if (response.ok) {
        const result = await response.json();
        setUserRatings({ ...userRatings, [noteId]: rating });
        // Update note in state
        setNotes(notes.map(n => 
          n._id === noteId 
            ? { ...n, averageRating: result.data.averageRating, totalRatings: result.data.totalRatings }
            : n
        ));
        setRatingNote(null);
      }
    } catch (error) {
      console.error('Rating error:', error);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString();
  };

  const getCategoryIcon = (categoryId: string) => {
    return CATEGORIES.find(c => c.id === categoryId)?.icon || '📁';
  };

  const totalNotes = categoryCounts.reduce((sum, c) => sum + c.count, 0);

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <Share2 className="w-5 h-5 text-primary" />
              </div>
              Community Notes
            </h1>
            <p className="text-muted-foreground mt-1">
              Share and access study materials from students
            </p>
          </div>
          <Button onClick={() => setUploadDialogOpen(true)} className="gap-2">
            <Upload className="w-4 h-4" />
            Upload Note
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="card-surface p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <FileText className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{totalNotes}</p>
                <p className="text-xs text-muted-foreground">Total Notes</p>
              </div>
            </div>
          </div>
          <div className="card-surface p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-caution/10 flex items-center justify-center">
                <FolderOpen className="w-5 h-5 text-caution" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">{categoryCounts.length}</p>
                <p className="text-xs text-muted-foreground">Categories</p>
              </div>
            </div>
          </div>
          <div className="card-surface p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-ready/10 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-ready" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">
                  {notes.reduce((sum, n) => sum + n.downloads, 0)}
                </p>
                <p className="text-xs text-muted-foreground">Downloads</p>
              </div>
            </div>
          </div>
          <div className="card-surface p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center">
                <Star className="w-5 h-5 text-purple-500" />
              </div>
              <div>
                <p className="text-2xl font-bold text-foreground">
                  {notes.filter(n => n.averageRating >= 4).length}
                </p>
                <p className="text-xs text-muted-foreground">Top Rated</p>
              </div>
            </div>
          </div>
        </div>

        {/* My Notes Stats (when viewing own notes) */}
        {myNotesView && myNotesStats && (
          <div className="card-surface p-4 border-l-4 border-primary">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Sparkles className="w-5 h-5 text-primary" />
                <span className="font-medium">Your Contribution</span>
              </div>
              <div className="flex gap-6">
                <div className="text-center">
                  <p className="text-xl font-bold text-primary">{myNotesStats.totalNotes}</p>
                  <p className="text-xs text-muted-foreground">Notes</p>
                </div>
                <div className="text-center">
                  <p className="text-xl font-bold text-ready">{myNotesStats.totalDownloads}</p>
                  <p className="text-xs text-muted-foreground">Downloads</p>
                </div>
                <div className="text-center">
                  <p className="text-xl font-bold text-caution">{myNotesStats.totalViews}</p>
                  <p className="text-xs text-muted-foreground">Views</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Filters & Search */}
        <div className="card-surface p-4">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* View Toggle */}
            <div className="flex gap-2">
              <button
                onClick={() => setMyNotesView(false)}
                className={cn(
                  "px-4 py-2 rounded-lg font-medium text-sm transition-all",
                  !myNotesView 
                    ? "bg-primary text-primary-foreground" 
                    : "bg-muted hover:bg-muted/80 text-muted-foreground"
                )}
              >
                <Share2 className="w-4 h-4 inline mr-2" />
                All Notes
              </button>
              <button
                onClick={() => setMyNotesView(true)}
                className={cn(
                  "px-4 py-2 rounded-lg font-medium text-sm transition-all",
                  myNotesView 
                    ? "bg-primary text-primary-foreground" 
                    : "bg-muted hover:bg-muted/80 text-muted-foreground"
                )}
              >
                <User className="w-4 h-4 inline mr-2" />
                My Notes
              </button>
            </div>

            {/* Search */}
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                placeholder="Search notes by title, description, or tags..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-background"
              />
            </div>

            {/* Category Filter */}
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="w-full lg:w-48 bg-background">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map(cat => (
                  <SelectItem key={cat.id} value={cat.id}>
                    <span className="mr-2">{cat.icon}</span>
                    {cat.name}
                    {categoryCounts.find(c => c.category === cat.id) && 
                      ` (${categoryCounts.find(c => c.category === cat.id)?.count})`
                    }
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Sort */}
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-full lg:w-40 bg-background">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="recent">
                  <Clock className="w-4 h-4 inline mr-2" />
                  Recent
                </SelectItem>
                <SelectItem value="popular">
                  <TrendingUp className="w-4 h-4 inline mr-2" />
                  Popular
                </SelectItem>
                <SelectItem value="top-rated">
                  <Star className="w-4 h-4 inline mr-2" />
                  Top Rated
                </SelectItem>
                <SelectItem value="oldest">
                  <Calendar className="w-4 h-4 inline mr-2" />
                  Oldest
                </SelectItem>
              </SelectContent>
            </Select>

            {/* Refresh */}
            <Button 
              variant="outline" 
              size="icon"
              onClick={() => fetchNotes()}
              className="shrink-0"
            >
              <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
            </Button>
          </div>
        </div>

        {/* Notes Grid */}
        {loading ? (
          <div className="card-surface p-12 text-center">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Loading notes...</p>
          </div>
        ) : notes.length === 0 ? (
          <div className="card-surface p-12 text-center">
            <FolderOpen className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
            <p className="text-lg font-medium text-foreground">
              {myNotesView ? 'You haven\'t uploaded any notes yet' : 'No notes found'}
            </p>
            <p className="text-muted-foreground mt-2">
              {myNotesView 
                ? 'Share your knowledge with the community!' 
                : 'Try adjusting your filters or search query'
              }
            </p>
            {myNotesView && (
              <Button onClick={() => setUploadDialogOpen(true)} className="mt-4 gap-2">
                <Upload className="w-4 h-4" />
                Upload Your First Note
              </Button>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {notes.map((note) => (
                <div
                  key={note._id}
                  className="card-surface group hover:border-primary/50 transition-all duration-200"
                >
                  {/* Header */}
                  <div className="p-4 border-b border-border">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 text-lg">
                          {getCategoryIcon(note.category)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-semibold text-foreground line-clamp-2 group-hover:text-primary transition-colors">
                            {note.title}
                          </h3>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                              {note.category}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {FILE_ICONS[note.fileType]} {formatFileSize(note.fileSize)}
                            </span>
                          </div>
                        </div>
                      </div>
                      {myNotesView && (
                        <button
                          onClick={() => handleDelete(note._id)}
                          className="p-2 rounded-lg text-muted-foreground hover:text-critical hover:bg-critical/10 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Body */}
                  <div className="p-4 space-y-3">
                    {note.description && (
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {note.description}
                      </p>
                    )}

                    {/* Rating Section */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <StarRating 
                          rating={note.averageRating} 
                          readonly 
                          size="sm" 
                        />
                        <span className="text-xs text-muted-foreground">
                          {note.averageRating > 0 
                            ? `${note.averageRating.toFixed(1)} (${note.totalRatings})` 
                            : 'No ratings'
                          }
                        </span>
                      </div>
                      {!myNotesView && (
                        <button
                          onClick={() => setRatingNote(ratingNote === note._id ? null : note._id)}
                          className="text-xs text-primary hover:underline"
                        >
                          {ratingNote === note._id ? 'Cancel' : 'Rate'}
                        </button>
                      )}
                    </div>

                    {/* Rating Input (when active) */}
                    {ratingNote === note._id && (
                      <div className="flex items-center gap-3 p-2 rounded-lg bg-muted/50">
                        <span className="text-xs text-muted-foreground">Your rating:</span>
                        <StarRating 
                          rating={userRatings[note._id] || 0} 
                          onRate={(r) => handleRate(note._id, r)}
                          size="md"
                        />
                      </div>
                    )}

                    {/* Tags */}
                    {note.tags && note.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {note.tags.slice(0, 3).map((tag, i) => (
                          <span key={i} className="text-xs px-2 py-0.5 rounded bg-primary/10 text-primary">
                            {tag}
                          </span>
                        ))}
                        {note.tags.length > 3 && (
                          <span className="text-xs px-2 py-0.5 rounded bg-muted text-muted-foreground">
                            +{note.tags.length - 3}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Stats */}
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Eye className="w-3 h-3" />
                        {note.views}
                      </div>
                      <div className="flex items-center gap-1">
                        <Download className="w-3 h-3" />
                        {note.downloads}
                      </div>
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {formatDate(note.createdAt)}
                      </div>
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="p-4 pt-0 flex items-center justify-between">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-6 h-6 rounded-full bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center">
                        <span className="text-xs font-medium text-primary-foreground">
                          {note.uploaderName?.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <span className="text-sm text-muted-foreground truncate">
                        {note.uploaderName}
                      </span>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => handleDownload(note._id)}
                      className="gap-1"
                    >
                      <Download className="w-3 h-3" />
                      Download
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {!myNotesView && pagination.totalPages > 1 && (
              <div className="flex justify-center items-center gap-4 mt-6">
                <Button
                  variant="outline"
                  disabled={pagination.currentPage === 1}
                  onClick={() => setPagination({ ...pagination, currentPage: pagination.currentPage - 1 })}
                >
                  Previous
                </Button>
                <span className="text-sm text-muted-foreground">
                  Page {pagination.currentPage} of {pagination.totalPages}
                </span>
                <Button
                  variant="outline"
                  disabled={!pagination.hasMore}
                  onClick={() => setPagination({ ...pagination, currentPage: pagination.currentPage + 1 })}
                >
                  Next
                </Button>
              </div>
            )}
          </>
        )}

        {/* Upload Dialog */}
        <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Upload className="w-5 h-5 text-primary" />
                Upload Study Material
              </DialogTitle>
              <DialogDescription>
                Share your notes with the community. Max 10MB.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleUpload} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Title *</label>
                <Input
                  placeholder="e.g., DBMS Complete Notes"
                  value={uploadForm.title}
                  onChange={(e) => setUploadForm({ ...uploadForm, title: e.target.value })}
                  required
                  maxLength={200}
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Description</label>
                <Textarea
                  placeholder="Brief description of the content..."
                  value={uploadForm.description}
                  onChange={(e) => setUploadForm({ ...uploadForm, description: e.target.value })}
                  rows={3}
                  maxLength={1000}
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Category *</label>
                <Select 
                  value={uploadForm.category} 
                  onValueChange={(value) => setUploadForm({ ...uploadForm, category: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.filter(c => c.id !== 'All').map(cat => (
                      <SelectItem key={cat.id} value={cat.id}>
                        <span className="mr-2">{cat.icon}</span>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Tags (comma separated)</label>
                <Input
                  placeholder="e.g., normalization, sql, acid"
                  value={uploadForm.tags}
                  onChange={(e) => setUploadForm({ ...uploadForm, tags: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">File *</label>
                <div className="border-2 border-dashed border-border rounded-lg p-6 text-center hover:border-primary/50 transition-colors bg-muted/30">
                  <input
                    type="file"
                    onChange={handleFileChange}
                    accept=".pdf,.doc,.docx,.txt,.jpg,.jpeg,.png"
                    className="hidden"
                    id="file-upload"
                  />
                  <label htmlFor="file-upload" className="cursor-pointer">
                    <Upload className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                    {uploadForm.file ? (
                      <p className="text-sm font-medium text-primary">{uploadForm.file.name}</p>
                    ) : (
                      <p className="text-sm text-muted-foreground">Click to upload</p>
                    )}
                    <p className="text-xs text-muted-foreground mt-1">PDF, DOC, DOCX, TXT, Images (Max 10MB)</p>
                  </label>
                </div>
              </div>

              {uploadError && (
                <div className="flex items-center gap-2 p-3 bg-critical/10 border border-critical/20 rounded-lg">
                  <AlertCircle className="w-4 h-4 text-critical flex-shrink-0" />
                  <p className="text-sm text-critical">{uploadError}</p>
                </div>
              )}

              {uploadSuccess && (
                <div className="flex items-center gap-2 p-3 bg-ready/10 border border-ready/20 rounded-lg">
                  <CheckCircle className="w-4 h-4 text-ready flex-shrink-0" />
                  <p className="text-sm text-ready">{uploadSuccess}</p>
                </div>
              )}

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setUploadDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={uploading || !uploadForm.title || !uploadForm.category || !uploadForm.file}>
                  {uploading ? 'Uploading...' : 'Upload Note'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </MainLayout>
  );
}
