import { useState, useEffect } from 'react';
import { regulationApi } from '@/lib/api';
import { AlertTriangle, Flame, Lightbulb, CheckCircle, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

interface InterventionBannerProps {
  context?: string;
  className?: string;
}

export function InterventionBanner({ context = 'general', className }: InterventionBannerProps) {
  const [intervention, setIntervention] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    loadIntervention();
  }, [context]);

  const loadIntervention = async () => {
    try {
      setLoading(true);
      const data = await regulationApi.getInterventionMessage(context);
      if (data.success) {
        setIntervention(data);
      }
    } catch (error) {
      console.error('Failed to load intervention:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !intervention || dismissed) {
    return null;
  }

  // Don't show low-priority general messages
  if (intervention.priority === 'low' && intervention.type === 'general') {
    return null;
  }

  const getConfig = () => {
    switch (intervention.type) {
      case 'decay_warning':
        return {
          icon: Flame,
          bg: 'bg-warning/10',
          border: 'border-warning/30',
          iconColor: 'text-warning',
          titleColor: 'text-warning'
        };
      case 'rushing_pattern':
        return {
          icon: AlertTriangle,
          bg: 'bg-yellow-500/10',
          border: 'border-yellow-500/30',
          iconColor: 'text-yellow-500',
          titleColor: 'text-yellow-500'
        };
      case 'too_many_skills':
        return {
          icon: Lightbulb,
          bg: 'bg-caution/10',
          border: 'border-caution/30',
          iconColor: 'text-caution',
          titleColor: 'text-caution'
        };
      case 'encouragement':
        return {
          icon: CheckCircle,
          bg: 'bg-ready/10',
          border: 'border-ready/30',
          iconColor: 'text-ready',
          titleColor: 'text-ready'
        };
      default:
        return {
          icon: Lightbulb,
          bg: 'bg-primary/10',
          border: 'border-primary/30',
          iconColor: 'text-primary',
          titleColor: 'text-primary'
        };
    }
  };

  const config = getConfig();
  const Icon = config.icon;

  return (
    <div className={cn(
      "card-surface p-4 border-2 animate-fade-in",
      config.bg,
      config.border,
      className
    )}>
      <div className="flex items-start gap-3">
        <div className={cn("p-2 rounded-lg shrink-0", config.bg)}>
          <Icon className={cn("w-5 h-5 animate-pulse", config.iconColor)} />
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 mb-2">
            <h4 className={cn("text-sm font-semibold", config.titleColor)}>
              {intervention.type === 'decay_warning' && 'Skills at Risk'}
              {intervention.type === 'rushing_pattern' && 'Slow Down!'}
              {intervention.type === 'too_many_skills' && 'Focus Your Learning'}
              {intervention.type === 'encouragement' && 'Excellent Progress!'}
              {intervention.type === 'general' && 'Tip from Your Twin'}
            </h4>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setDismissed(true)}
              className="h-6 w-6 p-0 shrink-0"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>

          {/* Robot Message */}
          {intervention.robotMessage && (
            <p className="text-sm text-foreground mb-3">
              {intervention.robotMessage}
            </p>
          )}

          {/* Technical Message (if different from robot) */}
          {intervention.message !== intervention.robotMessage && (
            <p className="text-xs text-muted-foreground mb-3">
              {intervention.message}
            </p>
          )}

          {/* Action Button */}
          {intervention.action && (
            <div className="flex items-center gap-2 mt-3">
              <Button 
                size="sm" 
                variant={intervention.priority === 'high' ? 'default' : 'outline'}
                className={cn(
                  intervention.priority === 'high' && 'bg-warning hover:bg-warning/90'
                )}
              >
                {intervention.action}
              </Button>
            </div>
          )}

          {/* Skills List (for decay warnings) */}
          {intervention.skills && intervention.skills.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-3">
              {intervention.skills.map((skill: string) => (
                <span 
                  key={skill}
                  className={cn(
                    "px-2 py-1 text-xs rounded-full font-medium",
                    config.bg,
                    config.iconColor
                  )}
                >
                  {skill}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
