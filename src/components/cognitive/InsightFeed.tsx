import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Bot, Clock, AlertCircle, CheckCircle, Lightbulb, RefreshCw } from 'lucide-react';
import { apiCall } from '@/lib/api';

export interface Insight {
  id: string;
  message: string;
  timestamp: string;
  type: 'observation' | 'warning' | 'success' | 'suggestion';
}

interface InsightFeedProps {
  insights?: Insight[];
  autoRefresh?: boolean;
  refreshInterval?: number; // in milliseconds
}

const defaultInsights: Insight[] = [
  {
    id: '1',
    message: 'You tend to rush decisions under time pressure. Consider pausing 5 seconds before finalizing choices.',
    timestamp: '2 hours ago',
    type: 'observation',
  },
  {
    id: '2',
    message: 'Your planning clarity has improved 23% this week. Pattern recognition is strengthening.',
    timestamp: '4 hours ago',
    type: 'success',
  },
  {
    id: '3',
    message: 'Detected a gap in edge-case thinking during debugging sessions. Recommend targeted practice.',
    timestamp: '6 hours ago',
    type: 'warning',
  },
  {
    id: '4',
    message: 'Strong consistency in daily practice. This correlates with your learning velocity increase.',
    timestamp: '1 day ago',
    type: 'success',
  },
  {
    id: '5',
    message: 'Try explaining your solution approach before coding. This could improve problem decomposition by 15%.',
    timestamp: '1 day ago',
    type: 'suggestion',
  },
];

const typeConfig = {
  observation: {
    icon: Bot,
    color: 'text-primary',
    bg: 'bg-primary/10',
    border: 'border-primary/20',
  },
  warning: {
    icon: AlertCircle,
    color: 'text-amber-400',
    bg: 'bg-amber-400/10',
    border: 'border-amber-400/20',
  },
  success: {
    icon: CheckCircle,
    color: 'text-emerald-400',
    bg: 'bg-emerald-400/10',
    border: 'border-emerald-400/20',
  },
  suggestion: {
    icon: Lightbulb,
    color: 'text-violet-400',
    bg: 'bg-violet-400/10',
    border: 'border-violet-400/20',
  },
};

export default function InsightFeed({ 
  insights: propInsights, 
  autoRefresh = true,
  refreshInterval = 60000 // 1 minute default
}: InsightFeedProps) {
  const [insights, setInsights] = useState<Insight[]>(propInsights || []);
  const [loading, setLoading] = useState(!propInsights);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  // Fetch dynamic insights from backend
  const fetchInsights = async () => {
    try {
      setLoading(true);
      const response = await apiCall<{ insights: Insight[]; generatedAt: string }>('/cognitive/insights');
      if (response.insights) {
        setInsights(response.insights);
        setLastRefresh(new Date());
      }
    } catch (error) {
      console.error('Failed to fetch cognitive insights:', error);
      // Keep existing insights on error
    } finally {
      setLoading(false);
    }
  };

  // Initial fetch on mount (if no prop insights provided)
  useEffect(() => {
    if (!propInsights) {
      fetchInsights();
    }
  }, [propInsights]);

  // Auto-refresh if enabled
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      fetchInsights();
    }, refreshInterval);

    return () => clearInterval(interval);
  }, [autoRefresh, refreshInterval]);

  const handleManualRefresh = () => {
    fetchInsights();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5, delay: 0.4 }}
      className="glass-card-elevated p-6"
    >
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-lg bg-primary/10">
          <Bot className="w-5 h-5 text-primary" />
        </div>
        <div className="flex-1">
          <h2 className="font-display text-lg font-semibold text-foreground">
            Twin Insights
          </h2>
          <p className="text-xs text-muted-foreground">
            Real-time cognitive observations
          </p>
        </div>
        <button
          onClick={handleManualRefresh}
          disabled={loading}
          className="p-2 rounded-lg hover:bg-muted/50 transition-colors disabled:opacity-50"
          title="Refresh insights"
        >
          <RefreshCw className={`w-4 h-4 text-muted-foreground ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {loading && insights.length === 0 ? (
        <div className="flex items-center justify-center py-12">
          <div className="flex items-center gap-2 text-muted-foreground">
            <RefreshCw className="w-4 h-4 animate-spin" />
            <span className="text-sm">Analyzing your cognitive patterns...</span>
          </div>
        </div>
      ) : insights.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Bot className="w-12 h-12 text-muted-foreground/50 mb-3" />
          <p className="text-sm text-muted-foreground">
            No insights yet. Complete some cognitive practice sessions to receive personalized observations!
          </p>
        </div>
      ) : (
        <>
          {insights.map((insight, index) => {
            const config = typeConfig[insight.type];
            const Icon = config.icon;

            return (
              <motion.div
                key={insight.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4, delay: 0.5 + index * 0.1 }}
                className={`relative pl-4 border-l-2 ${config.border} py-3`}
            >
              <div className="flex items-start gap-3">
                <div className={`p-1.5 rounded-md ${config.bg} shrink-0`}>
                  <Icon className={`w-4 h-4 ${config.color}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-foreground/90 leading-relaxed">
                    {insight.message}
                  </p>
                </div>
              </div>
            </motion.div>
          );
        })}
        </>
      )}
    </motion.div>
  );
}
