import { motion } from 'framer-motion';
import { Problem } from '@/types/aptitude';

interface VizProps {
  problem: Problem;
  currentStep: number;
  isPlaying: boolean;
  animationProgress: number;
}

export const ProbabilityViz = ({ problem, currentStep }: VizProps) => {
  const scenario = problem.given.scenario as string || 'getting heads';
  const isDice = scenario.includes('dice') || scenario.includes('6');

  return (
    <div className="w-full max-w-lg space-y-8">
      <div className="text-center">
        <h3 className="text-xl font-bold text-foreground">Probability</h3>
      </div>

      {/* Dice or Coin */}
      <div className="flex justify-center">
        {isDice ? (
          <motion.div
            initial={{ rotateX: 0 }}
            animate={{ rotateX: currentStep > 0 ? 360 : 0 }}
            transition={{ duration: 0.5 }}
            className="w-20 h-20 bg-card border-2 border-border rounded-lg flex items-center justify-center text-4xl"
          >
            🎲
          </motion.div>
        ) : (
          <motion.div
            initial={{ rotateY: 0 }}
            animate={{ rotateY: currentStep > 0 ? 180 : 0 }}
            transition={{ duration: 0.5 }}
            className="w-20 h-20 bg-accent rounded-full flex items-center justify-center text-2xl font-bold text-accent-foreground"
          >
            {currentStep > 0 ? 'H' : '?'}
          </motion.div>
        )}
      </div>

      {/* Sample Space */}
      {currentStep >= 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center"
        >
          <div className="text-sm text-muted-foreground mb-2">Sample Space</div>
          <div className="flex justify-center gap-2">
            {isDice ? (
              [1, 2, 3, 4, 5, 6].map(n => (
                <motion.div
                  key={n}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: n * 0.05 }}
                  className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold ${
                    (scenario.includes('6') && n === 6) || (scenario.includes('even') && n % 2 === 0) || (scenario.includes('greater than 4') && n > 4)
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {n}
                </motion.div>
              ))
            ) : (
              ['H', 'T'].map((side, i) => (
                <motion.div
                  key={side}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: i * 0.1 }}
                  className={`w-12 h-12 rounded-full flex items-center justify-center font-bold ${
                    scenario.includes('heads') && side === 'H'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {side}
                </motion.div>
              ))
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
};
