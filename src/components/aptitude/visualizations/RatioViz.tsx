import { motion } from 'framer-motion';
import { Problem } from '@/types/aptitude';

interface VizProps {
  problem: Problem;
  currentStep: number;
  isPlaying: boolean;
  animationProgress: number;
}

export const RatioViz = ({ problem, currentStep }: VizProps) => {
  const { totalAmount = 100, ratio1 = 2, ratio2 = 3 } = problem.given;
  const totalParts = Number(ratio1) + Number(ratio2);
  const valuePerPart = Number(totalAmount) / totalParts;

  return (
    <div className="w-full max-w-xl space-y-8">
      <div className="text-center">
        <h3 className="text-xl font-bold text-foreground">Ratio Division: {ratio1}:{ratio2}</h3>
      </div>

      {/* Total Amount */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="h-16 bg-muted rounded-lg overflow-hidden flex"
      >
        {currentStep < 3 ? (
          <div className="w-full bg-gradient-to-r from-primary/30 to-secondary/30 flex items-center justify-center">
            <span className="text-xl font-bold text-foreground">Total: {totalAmount}</span>
          </div>
        ) : (
          <>
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${(Number(ratio1) / totalParts) * 100}%` }}
              className="bg-gradient-to-r from-primary to-neon-cyan flex items-center justify-center"
              transition={{ duration: 0.5 }}
            >
              <span className="font-bold text-primary-foreground">{Number(ratio1) * valuePerPart}</span>
            </motion.div>
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${(Number(ratio2) / totalParts) * 100}%` }}
              className="bg-gradient-to-r from-secondary to-neon-purple flex items-center justify-center"
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <span className="font-bold text-secondary-foreground">{Number(ratio2) * valuePerPart}</span>
            </motion.div>
          </>
        )}
      </motion.div>

      {/* Parts Visualization */}
      {currentStep >= 1 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex justify-center gap-2"
        >
          {Array.from({ length: totalParts }).map((_, i) => (
            <motion.div
              key={i}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: i * 0.1 }}
              className={`w-12 h-12 rounded-lg flex items-center justify-center font-bold ${
                i < Number(ratio1) ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground'
              }`}
            >
              {currentStep >= 2 ? valuePerPart : 1}
            </motion.div>
          ))}
        </motion.div>
      )}
    </div>
  );
};
