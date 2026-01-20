import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ProgressBar } from './ProgressBar';
import { Lock, TrendingUp, Target, CheckCircle, AlertCircle, Sparkles, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';

interface RegulationLockModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  reason: string;
  message: string;
  robotMessage?: string;
  requirements?: {
    currentConfidence?: number;
    targetConfidence?: number;
    currentReadiness?: number;
    targetReadiness?: number;
    currentStrong?: number;
    targetStrong?: number;
    estimatedSessions?: number;
    untimedSessions?: number;
    weakSkills?: string[];
    unstableSkills?: string[];
  };
  actionable?: string;
  onActionClick?: () => void;
  actionLabel?: string;
}

export function RegulationLockModal({
  isOpen,
  onClose,
  title,
  reason,
  message,
  robotMessage,
  requirements,
  actionable,
  onActionClick,
  actionLabel = 'Start Practice'
}: RegulationLockModalProps) {
  
  const getReasonIcon = (reason: string) => {
    if (reason.includes('confidence') || reason.includes('pressure')) {
      return <AlertCircle className="w-6 h-6 text-yellow-500" />;
    }
    if (reason.includes('readiness') || reason.includes('skills')) {
      return <Target className="w-6 h-6 text-orange-500" />;
    }
    return <Lock className="w-6 h-6 text-muted-foreground" />;
  };

  const getProgressColor = (current: number, target: number) => {
    const progress = (current / target) * 100;
    if (progress >= 90) return 'ready';
    if (progress >= 60) return 'caution';
    return 'warning';
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-lg bg-muted">
              {getReasonIcon(reason)}
            </div>
            <DialogTitle className="text-xl">{title}</DialogTitle>
          </div>
          <DialogDescription className="text-base text-foreground">
            {message}
          </DialogDescription>
        </DialogHeader>

        {/* Robot Message */}
        {robotMessage && (
          <div className="p-4 rounded-lg bg-primary/5 border border-primary/20">
            <div className="flex items-start gap-3">
              <div className="p-1.5 rounded-lg bg-primary/10 shrink-0">
                <Sparkles className="w-4 h-4 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground mb-1">Your Cognitive Twin says:</p>
                <p className="text-sm text-muted-foreground">{robotMessage}</p>
              </div>
            </div>
          </div>
        )}

        {/* Requirements Section */}
        {requirements && (
          <div className="space-y-4 mt-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-muted-foreground" />
              <h4 className="text-sm font-semibold text-foreground">Requirements to Unlock</h4>
            </div>

            <div className="space-y-3">
              {/* Confidence Progress */}
              {requirements.currentConfidence !== undefined && requirements.targetConfidence && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Confidence Level</span>
                    <span className="font-medium text-foreground">
                      {Math.round(requirements.currentConfidence)}% / {requirements.targetConfidence}%
                    </span>
                  </div>
                  <ProgressBar 
                    value={requirements.currentConfidence} 
                    variant={getProgressColor(requirements.currentConfidence, requirements.targetConfidence)}
                    size="sm"
                  />
                </div>
              )}

              {/* Readiness Progress */}
              {requirements.currentReadiness !== undefined && requirements.targetReadiness && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Overall Readiness</span>
                    <span className="font-medium text-foreground">
                      {Math.round(requirements.currentReadiness)}% / {requirements.targetReadiness}%
                    </span>
                  </div>
                  <ProgressBar 
                    value={requirements.currentReadiness} 
                    variant={getProgressColor(requirements.currentReadiness, requirements.targetReadiness)}
                    size="sm"
                  />
                </div>
              )}

              {/* Strong Skills Counter */}
              {requirements.currentStrong !== undefined && requirements.targetStrong && (
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-ready" />
                    <span className="text-sm text-muted-foreground">Strong Skills</span>
                  </div>
                  <span className="text-lg font-bold text-foreground">
                    {requirements.currentStrong} / {requirements.targetStrong}
                  </span>
                </div>
              )}

              {/* Untimed Sessions Counter */}
              {requirements.untimedSessions && (
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <div className="flex items-center gap-2">
                    <Target className="w-4 h-4 text-primary" />
                    <span className="text-sm text-muted-foreground">Untimed Sessions Needed</span>
                  </div>
                  <span className="text-lg font-bold text-foreground">
                    {requirements.untimedSessions}
                  </span>
                </div>
              )}

              {/* Estimated Sessions */}
              {requirements.estimatedSessions && (
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-caution" />
                    <span className="text-sm text-muted-foreground">Estimated Sessions</span>
                  </div>
                  <span className="text-lg font-bold text-foreground">
                    ~{requirements.estimatedSessions}
                  </span>
                </div>
              )}

              {/* Weak Skills List */}
              {requirements.weakSkills && requirements.weakSkills.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">Skills to Improve:</p>
                  <div className="flex flex-wrap gap-2">
                    {requirements.weakSkills.map((skill) => (
                      <span 
                        key={skill}
                        className="px-2 py-1 text-xs rounded-full bg-warning/15 text-warning font-medium"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Unstable Skills List */}
              {requirements.unstableSkills && requirements.unstableSkills.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">Unstable Skills:</p>
                  <div className="flex flex-wrap gap-2">
                    {requirements.unstableSkills.map((skill) => (
                      <span 
                        key={skill}
                        className="px-2 py-1 text-xs rounded-full bg-caution/15 text-caution font-medium"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Actionable Next Steps */}
        {actionable && (
          <div className="p-3 rounded-lg bg-primary/5 border border-primary/20 mt-4">
            <p className="text-sm font-medium text-primary">Next Steps:</p>
            <p className="text-sm text-muted-foreground mt-1">{actionable}</p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3 mt-6">
          <Button 
            variant="outline" 
            onClick={onClose}
            className="flex-1"
          >
            Got It
          </Button>
          {onActionClick && (
            <Button 
              onClick={() => {
                onActionClick();
                onClose();
              }}
              className="flex-1"
            >
              {actionLabel}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
