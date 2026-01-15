import { useState, useCallback } from 'react';
import { Upload, FileText, CheckCircle, XCircle, Loader2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface ResumeUploadProps {
  onAnalysisComplete?: (data: any) => void;
}

export const ResumeUpload = ({ onAnalysisComplete }: ResumeUploadProps) => {
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'uploading' | 'analyzing' | 'success' | 'error'>('idle');
  const [error, setError] = useState('');
  const [analysisResult, setAnalysisResult] = useState<any>(null);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragging(true);
    } else if (e.type === 'dragleave') {
      setIsDragging(false);
    }
  }, []);

  const validateFile = (file: File): boolean => {
    const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    const maxSize = 5 * 1024 * 1024; // 5MB

    if (!allowedTypes.includes(file.type)) {
      setError('Invalid file type. Please upload PDF or DOCX only.');
      return false;
    }

    if (file.size > maxSize) {
      setError('File too large. Maximum size is 5MB.');
      return false;
    }

    return true;
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    setError('');

    const droppedFiles = Array.from(e.dataTransfer.files);
    if (droppedFiles.length > 0) {
      const file = droppedFiles[0];
      if (validateFile(file)) {
        setFile(file);
      }
    }
  }, []);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    const selectedFile = e.target.files?.[0];
    if (selectedFile && validateFile(selectedFile)) {
      setFile(selectedFile);
    }
  };

  const uploadAndAnalyze = async () => {
    if (!file) return;

    setUploadStatus('uploading');
    setError('');

    try {
      // Step 1: Upload resume
      const formData = new FormData();
      formData.append('resume', file);

      const token = localStorage.getItem('skilltwin_token');
      if (!token) {
        throw new Error('Not authenticated');
      }

      const uploadResponse = await fetch('http://localhost:3001/api/resume/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (!uploadResponse.ok) {
        const errorData = await uploadResponse.json();
        throw new Error(errorData.error || 'Upload failed');
      }

      // Step 2: Analyze resume
      setUploadStatus('analyzing');

      const analyzeResponse = await fetch('http://localhost:3001/api/resume/analyze', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!analyzeResponse.ok) {
        const errorData = await analyzeResponse.json();
        throw new Error(errorData.error || 'Analysis failed');
      }

      const result = await analyzeResponse.json();
      setAnalysisResult(result.analysis);
      setUploadStatus('success');

      if (onAnalysisComplete) {
        onAnalysisComplete(result.analysis);
      }

    } catch (err: any) {
      console.error('Resume upload error:', err);
      setError(err.message || 'Failed to process resume');
      setUploadStatus('error');
    }
  };

  const reset = () => {
    setFile(null);
    setUploadStatus('idle');
    setError('');
    setAnalysisResult(null);
  };

  return (
    <div className="space-y-6">
      {uploadStatus === 'idle' || uploadStatus === 'error' ? (
        <Card className="p-8">
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            className={cn(
              "relative border-2 border-dashed rounded-xl p-12 transition-all duration-200",
              isDragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50",
              file && "border-primary bg-primary/5"
            )}
          >
            <input
              type="file"
              onChange={handleFileInput}
              accept=".pdf,.doc,.docx"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              disabled={!!file}
              style={{ pointerEvents: file ? 'none' : 'auto' }}
            />

            <div className="flex flex-col items-center gap-4 text-center pointer-events-none">
              <div className={cn(
                "w-16 h-16 rounded-full flex items-center justify-center transition-colors",
                file ? "bg-primary text-primary-foreground" : "bg-primary/10 text-primary"
              )}>
                {file ? <CheckCircle className="w-8 h-8" /> : <Upload className="w-8 h-8" />}
              </div>

              {file ? (
                <>
                  <div>
                    <h3 className="text-lg font-semibold text-foreground">{file.name}</h3>
                    <p className="text-sm text-muted-foreground">
                      {(file.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                  <Button onClick={uploadAndAnalyze} className="pointer-events-auto" type="button">
                    <Sparkles className="w-4 h-4 mr-2" />
                    Analyze with AI
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={(e) => {
                      e.stopPropagation();
                      reset();
                    }}
                    className="pointer-events-auto"
                    type="button"
                  >
                    Choose Different File
                  </Button>
                </>
              ) : (
                <>
                  <div>
                    <h3 className="text-lg font-semibold text-foreground">Upload Your Resume</h3>
                    <p className="text-sm text-muted-foreground mt-1">
                      Drag and drop or click to browse
                    </p>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Supports PDF, DOC, DOCX up to 5MB
                  </p>
                </>
              )}
            </div>
          </div>

          {error && (
            <div className="mt-4 p-4 bg-destructive/10 border border-destructive/20 rounded-lg flex items-start gap-3">
              <XCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}
        </Card>
      ) : uploadStatus === 'uploading' || uploadStatus === 'analyzing' ? (
        <Card className="p-12">
          <div className="flex flex-col items-center gap-4 text-center">
            <Loader2 className="w-12 h-12 text-primary animate-spin" />
            <div>
              <h3 className="text-lg font-semibold text-foreground">
                {uploadStatus === 'uploading' ? 'Uploading resume...' : 'Analyzing with AI...'}
              </h3>
              <p className="text-sm text-muted-foreground mt-1">
                {uploadStatus === 'uploading' 
                  ? 'Please wait while we process your file' 
                  : 'Extracting skills, experience, and education'}
              </p>
            </div>
          </div>
        </Card>
      ) : uploadStatus === 'success' && analysisResult ? (
        <Card className="p-8">
          <div className="space-y-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-green-500/10 flex items-center justify-center flex-shrink-0">
                <CheckCircle className="w-6 h-6 text-green-500" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-foreground">Analysis Complete!</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  We've extracted {analysisResult.skills?.length || 0} skills, {analysisResult.projects?.length || 0} projects, and {analysisResult.experiences?.length || 0} experiences from your resume
                </p>
              </div>
            </div>

            {/* Readiness Score */}
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-primary/5 rounded-lg">
                <p className="text-sm text-muted-foreground">Readiness Score</p>
                <p className="text-2xl font-bold text-primary mt-1">
                  {analysisResult.readinessScore}%
                </p>
              </div>
              <div className="p-4 bg-secondary rounded-lg">
                <p className="text-sm text-muted-foreground">Risk Level</p>
                <p className="text-2xl font-bold capitalize mt-1">
                  {analysisResult.riskLevel}
                </p>
              </div>
            </div>

            {/* Skills Preview */}
            <div>
              <h4 className="text-sm font-semibold text-foreground mb-3">Extracted Skills</h4>
              <div className="flex flex-wrap gap-2">
                {analysisResult.skills?.slice(0, 10).map((skill: any, index: number) => (
                  <span
                    key={index}
                    className="px-3 py-1 bg-primary/10 text-primary rounded-full text-sm font-medium"
                  >
                    {skill.name}
                  </span>
                ))}
                {analysisResult.skills?.length > 10 && (
                  <span className="px-3 py-1 bg-secondary rounded-full text-sm text-muted-foreground">
                    +{analysisResult.skills.length - 10} more
                  </span>
                )}
              </div>
            </div>

            <Button onClick={reset} variant="outline" className="w-full">
              Upload New Resume
            </Button>
          </div>
        </Card>
      ) : null}
    </div>
  );
};
