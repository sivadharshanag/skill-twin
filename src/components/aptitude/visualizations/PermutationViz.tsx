import { motion } from 'framer-motion';
import { Problem } from '@/types/aptitude';

interface VizProps {
  problem: Problem;
  currentStep: number;
  isPlaying: boolean;
  animationProgress: number;
}

export const PermutationViz = ({ problem, currentStep }: VizProps) => {
  const { n = 5, r = 3 } = problem.given;
  const items = Array.from({ length: Number(n) }, (_, i) => String.fromCharCode(65 + i));

  return (
    <div className="w-full max-w-xl space-y-8">
      <div className="text-center">
        <h3 className="text-xl font-bold text-foreground">Permutation: P({n}, {r})</h3>
        <p className="text-muted-foreground">Arrange {r} items from {n}</p>
      </div>

      {/* Available Items */}
      <div className="flex justify-center gap-2">
        {items.map((item, i) => (
          <motion.div
            key={i}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: i * 0.05 }}
            className="w-12 h-12 rounded-lg bg-primary/20 border border-primary flex items-center justify-center font-bold text-primary"
          >
            {item}
          </motion.div>
        ))}
      </div>

      {/* Slots */}
      {currentStep >= 1 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex justify-center gap-2"
        >
          {Array.from({ length: Number(r) }).map((_, i) => (
            <motion.div
              key={i}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: i * 0.1 }}
              className="w-16 h-16 rounded-lg bg-accent/20 border-2 border-dashed border-accent flex items-center justify-center"
            >
              <span className="text-accent font-bold">{Number(n) - i}</span>
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* Formula */}
      {currentStep >= 1 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center font-mono text-lg"
        >
          <span className="text-muted-foreground">
            {Array.from({ length: Number(r) }).map((_, i) => Number(n) - i).join(' × ')}
          </span>
        </motion.div>
      )}
    </div>
  );
};
