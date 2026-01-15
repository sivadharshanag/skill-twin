import { motion } from 'framer-motion';
import { Problem } from '@/types/aptitude';

interface VizProps {
  problem: Problem;
  currentStep: number;
  isPlaying: boolean;
  animationProgress: number;
}

export const AverageViz = ({ problem, currentStep }: VizProps) => {
  const numbers = problem.given.numbers as number[] || [20, 30, 40];
  const sum = numbers.reduce((a: number, b: number) => a + b, 0);
  const average = sum / numbers.length;
  const maxNum = Math.max(...numbers);

  return (
    <div className="w-full max-w-2xl space-y-8">
      <div className="text-center">
        <h3 className="text-xl font-bold text-foreground">Finding Average</h3>
      </div>

      {/* Number Bars */}
      <div className="flex items-end justify-center gap-4">
        {numbers.map((num: number, i: number) => (
          <motion.div
            key={i}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: (num / maxNum) * 150, opacity: 1 }}
            transition={{ delay: i * 0.1 }}
            className="w-16 bg-gradient-to-t from-primary to-primary/50 rounded-t-lg flex flex-col items-center justify-end pb-2"
          >
            <span className="text-sm font-bold text-primary-foreground">{num}</span>
          </motion.div>
        ))}
      </div>

      {/* Average Line */}
      {currentStep >= 2 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="relative"
        >
          <div className="absolute left-0 right-0 border-t-2 border-dashed border-accent" style={{ top: 0 }} />
          <div className="text-center py-4">
            <span className="px-4 py-2 bg-accent/20 rounded-lg text-accent font-bold">
              Average = {average}
            </span>
          </div>
        </motion.div>
      )}

      {/* Sum Display */}
      {currentStep >= 1 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-muted rounded-lg">
            <span className="text-muted-foreground">Sum:</span>
            <span className="font-mono text-primary">{numbers.join(' + ')} = {sum}</span>
          </div>
        </motion.div>
      )}
    </div>
  );
};
