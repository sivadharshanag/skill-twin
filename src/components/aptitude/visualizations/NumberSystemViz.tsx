import { motion } from 'framer-motion';
import { Problem } from '@/types/aptitude';

interface VizProps {
  problem: Problem;
  currentStep: number;
  isPlaying: boolean;
  animationProgress: number;
}

export const NumberSystemViz = ({ problem, currentStep }: VizProps) => {
  const { num1 = 12, num2 = 18 } = problem.given;

  const gcd = (a: number, b: number): number => b === 0 ? a : gcd(b, a % b);
  const lcm = (a: number, b: number): number => (a * b) / gcd(a, b);
  const gcdResult = gcd(Number(num1), Number(num2));
  const lcmResult = lcm(Number(num1), Number(num2));

  return (
    <div className="w-full max-w-xl space-y-8">
      <div className="text-center">
        <h3 className="text-xl font-bold text-foreground">LCM & GCD Visualization</h3>
      </div>

      {/* Numbers Display */}
      <div className="flex justify-center gap-8">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="w-24 h-24 rounded-full bg-primary/20 border-2 border-primary flex items-center justify-center"
        >
          <span className="text-2xl font-bold text-primary">{num1}</span>
        </motion.div>
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.1 }}
          className="w-24 h-24 rounded-full bg-secondary/20 border-2 border-secondary flex items-center justify-center"
        >
          <span className="text-2xl font-bold text-secondary">{num2}</span>
        </motion.div>
      </div>

      {/* Results */}
      <div className="flex justify-center gap-8">
        {currentStep >= 1 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center p-4 bg-viz-success/10 rounded-lg border border-viz-success/30"
          >
            <div className="text-sm text-muted-foreground">GCD</div>
            <div className="text-2xl font-bold text-viz-success">{gcdResult}</div>
          </motion.div>
        )}
        {currentStep >= 2 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center p-4 bg-viz-info/10 rounded-lg border border-viz-info/30"
          >
            <div className="text-sm text-muted-foreground">LCM</div>
            <div className="text-2xl font-bold text-viz-info">{lcmResult}</div>
          </motion.div>
        )}
      </div>
    </div>
  );
};
