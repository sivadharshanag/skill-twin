import { motion } from 'framer-motion';
import { Problem } from '@/types/aptitude';

interface VizProps {
  problem: Problem;
  currentStep: number;
  isPlaying: boolean;
  animationProgress: number;
}

export const ProfitLossViz = ({ problem, currentStep }: VizProps) => {
  const { costPrice = 100, profitPercent = 20 } = problem.given;
  const profit = (Number(costPrice) * Number(profitPercent)) / 100;
  const sellingPrice = Number(costPrice) + profit;

  return (
    <div className="w-full max-w-lg space-y-8">
      <div className="text-center">
        <h3 className="text-xl font-bold text-foreground">Profit Calculation</h3>
      </div>

      <div className="flex items-end justify-center gap-8">
        {/* Cost Price */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center gap-2"
        >
          <div className="w-20 h-32 bg-gradient-to-t from-destructive/50 to-destructive/20 rounded-t-lg flex items-end justify-center pb-2">
            <span className="text-sm font-bold text-foreground">₹{costPrice}</span>
          </div>
          <span className="text-sm text-muted-foreground">Cost Price</span>
        </motion.div>

        {/* Plus sign */}
        {currentStep >= 1 && (
          <motion.span
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-2xl text-muted-foreground mb-8"
          >
            +
          </motion.span>
        )}

        {/* Profit */}
        {currentStep >= 1 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center gap-2"
          >
            <div 
              className="w-16 bg-gradient-to-t from-viz-success to-viz-success/50 rounded-t-lg flex items-end justify-center pb-2"
              style={{ height: `${(profit / Number(costPrice)) * 128}px` }}
            >
              <span className="text-xs font-bold text-foreground">₹{profit}</span>
            </div>
            <span className="text-sm text-muted-foreground">{profitPercent}% Profit</span>
          </motion.div>
        )}

        {/* Equals */}
        {currentStep >= 2 && (
          <motion.span
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-2xl text-muted-foreground mb-8"
          >
            =
          </motion.span>
        )}

        {/* Selling Price */}
        {currentStep >= 2 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center gap-2"
          >
            <div 
              className="w-20 bg-gradient-to-t from-primary to-neon-cyan rounded-t-lg flex items-end justify-center pb-2"
              style={{ height: `${(sellingPrice / Number(costPrice)) * 128}px` }}
            >
              <span className="text-sm font-bold text-primary-foreground">₹{sellingPrice}</span>
            </div>
            <span className="text-sm text-muted-foreground">Selling Price</span>
          </motion.div>
        )}
      </div>
    </div>
  );
};
