import { motion } from 'framer-motion';
import { Problem } from '@/types/aptitude';

interface VizProps {
  problem: Problem;
  currentStep: number;
  isPlaying: boolean;
  animationProgress: number;
}

export const PercentageViz = ({ problem, currentStep }: VizProps) => {
  const { originalValue = 100, percentChange = 20, isIncrease = true } = problem.given;
  const changeAmount = (Number(originalValue) * Number(percentChange)) / 100;
  const newValue = isIncrease ? Number(originalValue) + changeAmount : Number(originalValue) - changeAmount;

  return (
    <div className="w-full max-w-lg space-y-8">
      <div className="text-center">
        <h3 className="text-xl font-bold text-foreground">Percentage {isIncrease ? 'Increase' : 'Decrease'}</h3>
      </div>

      <div className="flex items-end justify-center gap-8">
        {/* Original Value Bar */}
        <div className="flex flex-col items-center gap-2">
          <motion.div
            className="w-24 bg-muted rounded-t-lg relative overflow-hidden"
            initial={{ height: 0 }}
            animate={{ height: currentStep >= 0 ? 150 : 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="absolute inset-0 bg-gradient-to-t from-primary/50 to-primary/20" />
          </motion.div>
          <span className="text-sm font-medium text-muted-foreground">Original</span>
          <span className="text-lg font-bold text-primary">{originalValue}</span>
        </div>

        {/* Change Amount */}
        {currentStep >= 1 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center gap-2"
          >
            <div className={`w-16 rounded-t-lg ${isIncrease ? 'bg-viz-success/50' : 'bg-viz-error/50'}`} style={{ height: (changeAmount / Number(originalValue)) * 150 }} />
            <span className="text-sm font-medium text-muted-foreground">{isIncrease ? '+' : '-'}{percentChange}%</span>
            <span className="text-lg font-bold text-accent">{changeAmount}</span>
          </motion.div>
        )}

        {/* New Value Bar */}
        {currentStep >= 2 && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex flex-col items-center gap-2"
          >
            <motion.div
              className="w-24 bg-gradient-to-t from-primary to-neon-cyan rounded-t-lg"
              initial={{ height: 150 }}
              animate={{ height: (newValue / Number(originalValue)) * 150 }}
              transition={{ duration: 0.5 }}
            />
            <span className="text-sm font-medium text-muted-foreground">New Value</span>
            <span className="text-lg font-bold text-primary neon-text">{newValue}</span>
          </motion.div>
        )}
      </div>
    </div>
  );
};
