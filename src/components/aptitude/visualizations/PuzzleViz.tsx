import { motion } from 'framer-motion';
import { Problem } from '@/types/aptitude';

interface VizProps {
  problem: Problem;
  currentStep: number;
  isPlaying: boolean;
  animationProgress: number;
}

export const PuzzleViz = ({ problem, currentStep }: VizProps) => {
  const { start = 'North', turn1 = 'right', turn2 = 'left' } = problem.given;

  const directions = ['North', 'East', 'South', 'West'];
  const getNextDir = (current: string, turn: string) => {
    const idx = directions.indexOf(current);
    if (turn === 'right') return directions[(idx + 1) % 4];
    return directions[(idx + 3) % 4];
  };

  const dir1 = start as string;
  const dir2 = getNextDir(dir1, turn1 as string);
  const dir3 = getNextDir(dir2, turn2 as string);

  const rotations: Record<string, number> = { North: 0, East: 90, South: 180, West: 270 };
  const currentDir = currentStep === 0 ? dir1 : currentStep === 1 ? dir2 : dir3;

  return (
    <div className="w-full max-w-md space-y-8">
      <div className="text-center">
        <h3 className="text-xl font-bold text-foreground">Direction Sense</h3>
      </div>

      {/* Compass */}
      <div className="flex justify-center">
        <div className="relative w-48 h-48">
          {/* Compass Circle */}
          <div className="absolute inset-0 rounded-full border-2 border-border bg-card" />
          
          {/* Direction Labels */}
          {directions.map((dir, i) => (
            <div
              key={dir}
              className={`absolute text-sm font-bold ${
                dir === currentDir ? 'text-primary' : 'text-muted-foreground'
              }`}
              style={{
                top: i === 0 ? '8px' : i === 2 ? 'auto' : '50%',
                bottom: i === 2 ? '8px' : 'auto',
                left: i === 3 ? '8px' : i === 1 ? 'auto' : '50%',
                right: i === 1 ? '8px' : 'auto',
                transform: i === 0 || i === 2 ? 'translateX(-50%)' : 'translateY(-50%)',
              }}
            >
              {dir[0]}
            </div>
          ))}

          {/* Arrow */}
          <motion.div
            className="absolute top-1/2 left-1/2 w-1 h-16 -mt-16 origin-bottom"
            animate={{ rotate: rotations[currentDir] }}
            transition={{ duration: 0.5 }}
          >
            <div className="w-full h-full bg-primary rounded-full" />
            <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-b-8 border-transparent border-b-primary" />
          </motion.div>

          {/* Person Icon */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-2xl">
            🧑
          </div>
        </div>
      </div>

      {/* Steps */}
      <div className="flex justify-center gap-4">
        {[dir1, dir2, dir3].map((dir, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: i <= currentStep ? 1 : 0.3, y: 0 }}
            className={`px-3 py-2 rounded-lg text-sm ${
              i === currentStep ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
            }`}
          >
            {i === 0 ? 'Start' : i === 1 ? `${turn1}` : `${turn2}`}: {dir}
          </motion.div>
        ))}
      </div>
    </div>
  );
};
