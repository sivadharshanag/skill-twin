import { motion } from 'framer-motion';
import { Problem } from '@/types/aptitude';

interface VizProps {
  problem: Problem;
  currentStep: number;
  isPlaying: boolean;
  animationProgress: number;
}

export const SpeedDistanceViz = ({ problem, currentStep }: VizProps) => {
  const { speed = 60, time = 3 } = problem.given;
  const distance = Number(speed) * Number(time);

  return (
    <div className="w-full max-w-2xl space-y-8">
      <div className="text-center">
        <h3 className="text-xl font-bold text-foreground">Distance = Speed × Time</h3>
      </div>

      {/* Road Visualization */}
      <div className="relative h-24 bg-muted rounded-lg overflow-hidden">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full h-2 bg-muted-foreground/30 relative">
            {/* Distance markers */}
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="absolute top-4 text-xs text-muted-foreground"
                style={{ left: `${i * 20}%` }}
              >
                {Math.round((i / 5) * distance)} km
              </div>
            ))}
          </div>
        </div>

        {/* Car */}
        <motion.div
          className="absolute top-1/2 -translate-y-1/2 text-3xl"
          initial={{ left: '5%' }}
          animate={{ left: currentStep >= 1 ? '85%' : '5%' }}
          transition={{ duration: 2, ease: 'easeInOut' }}
        >
          🚗
        </motion.div>
      </div>

      {/* Formula Display */}
      <div className="flex items-center justify-center gap-4 text-xl">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: currentStep >= 0 ? 1 : 0 }}
          className="px-4 py-2 bg-primary/20 rounded-lg"
        >
          <span className="text-primary font-bold">{speed}</span>
          <span className="text-muted-foreground ml-1">km/h</span>
        </motion.div>
        <span className="text-muted-foreground">×</span>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: currentStep >= 0 ? 1 : 0 }}
          className="px-4 py-2 bg-secondary/20 rounded-lg"
        >
          <span className="text-secondary font-bold">{time}</span>
          <span className="text-muted-foreground ml-1">hrs</span>
        </motion.div>
        <span className="text-muted-foreground">=</span>
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: currentStep >= 1 ? 1 : 0, scale: currentStep >= 1 ? 1 : 0.8 }}
          className="px-4 py-2 bg-accent/20 rounded-lg"
        >
          <span className="text-accent font-bold">{distance}</span>
          <span className="text-muted-foreground ml-1">km</span>
        </motion.div>
      </div>
    </div>
  );
};
