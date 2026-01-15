import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Minus, Brain, Target, Gauge, Calendar, Zap } from 'lucide-react';

type Trend = 'improving' | 'stable' | 'declining';

interface CognitiveStatusCardProps {
  title: string;
  score: number;
  insight: string;
  trend: Trend;
  icon: 'brain' | 'target' | 'gauge' | 'calendar' | 'zap';
  delay?: number;
}

const icons = {
  brain: Brain,
  target: Target,
  gauge: Gauge,
  calendar: Calendar,
  zap: Zap,
};

const trendConfig = {
  improving: {
    icon: TrendingUp,
    label: 'Improving',
    className: 'trend-improving',
  },
  stable: {
    icon: Minus,
    label: 'Stable',
    className: 'trend-stable',
  },
  declining: {
    icon: TrendingDown,
    label: 'Needs Focus',
    className: 'trend-declining',
  },
};

export default function CognitiveStatusCard({
  title,
  score,
  insight,
  trend,
  icon,
  delay = 0,
}: CognitiveStatusCardProps) {
  const IconComponent = icons[icon];
  const TrendIcon = trendConfig[trend].icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
      className="insight-card group cursor-default"
    >
      <div className="flex items-start justify-between mb-3">
        <div className="p-2 rounded-lg bg-primary/10 group-hover:bg-primary/20 transition-colors">
          <IconComponent className="w-5 h-5 text-primary" />
        </div>
        <div className={`flex items-center gap-1 text-xs ${trendConfig[trend].className}`}>
          <TrendIcon className="w-3.5 h-3.5" />
          <span>{trendConfig[trend].label}</span>
        </div>
      </div>

      <h3 className="font-display text-sm font-medium text-foreground mb-1">
        {title}
      </h3>

      <div className="flex items-baseline gap-2 mb-3">
        <span className="text-3xl font-display font-bold text-gradient">
          {score}
        </span>
        <span className="text-muted-foreground text-sm">/100</span>
      </div>

      {/* Score bar */}
      <div className="h-1.5 bg-muted rounded-full overflow-hidden mb-3">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${score}%` }}
          transition={{ duration: 1, delay: delay + 0.3 }}
          className="h-full bg-gradient-to-r from-primary to-primary/60 rounded-full"
        />
      </div>

      <p className="text-xs text-muted-foreground leading-relaxed">
        {insight}
      </p>
    </motion.div>
  );
}
