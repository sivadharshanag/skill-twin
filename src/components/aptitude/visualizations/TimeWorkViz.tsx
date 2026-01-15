import { motion } from 'framer-motion';
import { Problem } from '@/types/aptitude';

interface VizProps {
  problem: Problem;
  currentStep: number;
  isPlaying: boolean;
  animationProgress: number;
}

export const TimeWorkViz = ({ problem, currentStep }: VizProps) => {
  const { daysA = 10, daysB = 15 } = problem.given;
  const maxDays = Math.max(Number(daysA), Number(daysB));
  const progressA = Math.min(currentStep / 3, 1);
  const progressB = Math.min((currentStep - 1) / 3, 1);

  return (
    <div className="w-full max-w-2xl space-y-8">
      <div className="text-center mb-8">
        <h3 className="text-xl font-bold text-foreground">Work Progress Visualization</h3>
      </div>

      {/* Worker A */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Worker A ({daysA} days)</span>
          <span className="text-primary font-mono">{Math.round(progressA * 100)}%</span>
        </div>
        <div className="h-8 bg-muted rounded-lg overflow-hidden relative">
          <motion.div
            className="h-full bg-gradient-to-r from-primary to-neon-cyan"
            initial={{ width: 0 }}
            animate={{ width: `${progressA * 100}%` }}
            transition={{ duration: 0.5 }}
          />
          <motion.div
            className="absolute right-2 top-1/2 -translate-y-1/2 text-2xl"
            animate={{ x: currentStep > 0 ? 0 : -20, opacity: currentStep > 0 ? 1 : 0 }}
          >
            👷
          </motion.div>
        </div>
      </div>

      {/* Worker B */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Worker B ({daysB} days)</span>
          <span className="text-secondary font-mono">{Math.round(Math.max(0, progressB) * 100)}%</span>
        </div>
        <div className="h-8 bg-muted rounded-lg overflow-hidden relative">
          <motion.div
            className="h-full bg-gradient-to-r from-secondary to-neon-purple"
            initial={{ width: 0 }}
            animate={{ width: `${Math.max(0, progressB) * 100}%` }}
            transition={{ duration: 0.5 }}
          />
          <motion.div
            className="absolute right-2 top-1/2 -translate-y-1/2 text-2xl"
            animate={{ x: currentStep > 1 ? 0 : -20, opacity: currentStep > 1 ? 1 : 0 }}
          >
            👷‍♀️
          </motion.div>
        </div>
      </div>

      {/* Combined Work */}
      {currentStep >= 4 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 bg-primary/10 rounded-lg border border-primary/30"
        >
          <div className="text-center">
            <span className="text-lg font-bold text-primary">Combined Efficiency</span>
            <div className="flex items-center justify-center gap-4 mt-2">
              <span className="text-2xl">👷</span>
              <span className="text-xl text-muted-foreground">+</span>
              <span className="text-2xl">👷‍♀️</span>
              <span className="text-xl text-muted-foreground">=</span>
              <span className="text-2xl">⚡</span>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
};
