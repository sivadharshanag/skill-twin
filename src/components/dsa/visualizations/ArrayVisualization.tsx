import { motion, AnimatePresence } from 'framer-motion';
import type { ArrayElement } from '@/types/dsa';

interface ArrayVisualizationProps {
  data: ArrayElement[];
}

const stateStyles: Record<ArrayElement['state'], string> = {
  default: 'bg-node border-border',
  active: 'bg-primary/20 border-primary glow-cyan',
  visited: 'bg-secondary/20 border-secondary glow-violet',
  comparing: 'bg-warning/20 border-warning',
  inserted: 'bg-success/20 border-success glow-green',
  deleted: 'bg-destructive/20 border-destructive opacity-50',
};

export function ArrayVisualization({ data }: ArrayVisualizationProps) {
  return (
    <div className="flex flex-col items-center justify-center h-full w-full p-8">
      {/* Title */}
      <motion.h3 
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-lg font-semibold text-muted-foreground mb-8"
      >
        Array Visualization
      </motion.h3>

      {/* Array Container */}
      <div className="flex items-center gap-1">
        <AnimatePresence mode="popLayout">
          {data.map((element, index) => (
            <motion.div
              key={element.id}
              layout
              initial={{ opacity: 0, scale: 0.5, y: -20 }}
              animate={{ 
                opacity: element.state === 'deleted' ? 0.5 : 1, 
                scale: 1, 
                y: 0,
                transition: { type: 'spring', stiffness: 500, damping: 30 }
              }}
              exit={{ opacity: 0, scale: 0.5, y: 20 }}
              className="flex flex-col items-center"
            >
              {/* Index Label */}
              <motion.span 
                className="text-xs text-muted-foreground mb-2 font-mono"
                animate={{ 
                  color: element.state === 'active' ? 'hsl(var(--primary))' : 'hsl(var(--muted-foreground))' 
                }}
              >
                [{index}]
              </motion.span>

              {/* Array Cell */}
              <motion.div
                className={`
                  w-16 h-16 flex items-center justify-center 
                  rounded-lg border-2 font-mono text-xl font-bold
                  transition-colors duration-300
                  ${stateStyles[element.state]}
                `}
                whileHover={{ scale: 1.05 }}
                animate={{
                  boxShadow: element.state === 'active' 
                    ? '0 0 20px hsl(185 100% 50% / 0.4)' 
                    : element.state === 'visited'
                    ? '0 0 20px hsl(270 100% 65% / 0.4)'
                    : element.state === 'inserted'
                    ? '0 0 20px hsl(145 100% 50% / 0.4)'
                    : '0 0 0px transparent'
                }}
              >
                {element.value}
              </motion.div>

              {/* Pointer indicator */}
              {element.state === 'active' && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-2 text-primary"
                >
                  <svg width="20" height="12" viewBox="0 0 20 12">
                    <polygon 
                      points="10,0 0,12 20,12" 
                      fill="currentColor"
                    />
                  </svg>
                </motion.div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Array bounds visualization */}
      <motion.div 
        className="mt-8 flex items-center gap-4 text-sm text-muted-foreground"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
      >
        <span className="font-mono">Length: {data.length}</span>
        <span className="text-border">|</span>
        <span className="font-mono">Indices: 0 to {data.length - 1}</span>
      </motion.div>
    </div>
  );
}
