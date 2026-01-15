import { motion, AnimatePresence } from 'framer-motion';
import { Problem, Step } from '@/types/aptitude';
import { TimeWorkViz } from '@/components/aptitude/visualizations/TimeWorkViz';
import { PercentageViz } from '@/components/aptitude/visualizations/PercentageViz';
import { RatioViz } from '@/components/aptitude/visualizations/RatioViz';
import { SpeedDistanceViz } from '@/components/aptitude/visualizations/SpeedDistanceViz';
import { ProfitLossViz } from '@/components/aptitude/visualizations/ProfitLossViz';
import { AverageViz } from '@/components/aptitude/visualizations/AverageViz';
import { NumberSystemViz } from '@/components/aptitude/visualizations/NumberSystemViz';
import { PermutationViz } from '@/components/aptitude/visualizations/PermutationViz';
import { ProbabilityViz } from '@/components/aptitude/visualizations/ProbabilityViz';
import { PuzzleViz } from '@/components/aptitude/visualizations/PuzzleViz';
import { Loader2 } from 'lucide-react';

interface VisualizationCanvasProps {
  problem: Problem | null;
  currentStep: number;
  isPlaying: boolean;
  animationProgress: number;
  isLoading?: boolean;
}

export const VisualizationCanvas = ({
  problem,
  currentStep,
  isPlaying,
  animationProgress,
  isLoading,
}: VisualizationCanvasProps) => {
  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-background">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center gap-4"
        >
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
          <p className="text-muted-foreground">Generating problem...</p>
        </motion.div>
      </div>
    );
  }

  if (!problem) {
    return (
      <div className="flex-1 flex items-center justify-center bg-background">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center max-w-md px-8"
        >
          <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-primary/10 flex items-center justify-center">
            <span className="text-4xl">🧮</span>
          </div>
          <h2 className="text-2xl font-bold text-foreground mb-2">
            Welcome to VisualAptitude
          </h2>
          <p className="text-muted-foreground">
            Select a topic, problem type, and difficulty from the top bar to start learning with step-by-step visual explanations.
          </p>
        </motion.div>
      </div>
    );
  }

  const currentStepData = problem.steps[currentStep];

  const renderVisualization = () => {
    const props = { problem, currentStep, isPlaying, animationProgress };

    switch (problem.topicId) {
      case 'time-work':
        return <TimeWorkViz {...props} />;
      case 'percentages':
        return <PercentageViz {...props} />;
      case 'ratios-proportions':
        return <RatioViz {...props} />;
      case 'time-speed-distance':
        return <SpeedDistanceViz {...props} />;
      case 'profit-loss':
        return <ProfitLossViz {...props} />;
      case 'averages':
        return <AverageViz {...props} />;
      case 'number-system':
        return <NumberSystemViz {...props} />;
      case 'permutations-combinations':
        return <PermutationViz {...props} />;
      case 'probability':
        return <ProbabilityViz {...props} />;
      case 'puzzles':
        return <PuzzleViz {...props} />;
      default:
        return null;
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-background overflow-hidden">
      {/* Problem Statement */}
      <div className="p-4 border-b border-border bg-card/50">
        <motion.div
          key={problem.id}
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-3xl mx-auto"
        >
          <h2 className="text-lg font-semibold text-foreground mb-1">
            {problem.title}
          </h2>
          <p className="text-muted-foreground">{problem.question}</p>
        </motion.div>
      </div>

      {/* Visualization Area */}
      <div className="flex-1 relative overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${problem.id}-${currentStep}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0 flex items-center justify-center p-8"
          >
            {renderVisualization()}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Current Step Indicator */}
      <div className="p-4 border-t border-border bg-card/50">
        <motion.div
          key={currentStep}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="max-w-3xl mx-auto"
        >
          <div className="flex items-center gap-3 mb-2">
            <span className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-sm">
              {currentStep + 1}
            </span>
            <h3 className="font-semibold text-foreground">
              {currentStepData?.title}
            </h3>
          </div>
          {currentStepData?.formula && (
            <div className="ml-11 px-3 py-2 bg-muted/50 rounded-md font-mono text-sm text-primary">
              {currentStepData.formula}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
};
