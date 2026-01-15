import { motion } from 'framer-motion';
import { Bot, Clock, AlertCircle, CheckCircle, Lightbulb } from 'lucide-react';

export interface Insight {
  id: string;
  message: string;
  timestamp: string;
  type: 'observation' | 'warning' | 'success' | 'suggestion';
}

interface InsightFeedProps {
  insights?: Insight[];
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

export default function InsightFeed({ insights = defaultInsights }: InsightFeedProps) {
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
        <div>
          <h2 className="font-display text-lg font-semibold text-foreground">
            Twin Insights
          </h2>
          <p className="text-xs text-muted-foreground">
            Your cognitive twin's observations
          </p>
        </div>
      </div>

      <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 scrollbar-thin">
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
                  <p className="text-sm text-foreground/90 leading-relaxed mb-2">
                    {insight.message}
                  </p>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Clock className="w-3 h-3" />
                    <span>{insight.timestamp}</span>
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}
