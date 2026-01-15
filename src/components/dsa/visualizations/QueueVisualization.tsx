import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, ArrowLeft } from 'lucide-react';
import type { QueueElement } from '@/types/dsa';

interface QueueVisualizationProps {
  data: QueueElement[];
}

const stateStyles: Record<QueueElement['state'], string> = {
  default: 'bg-node border-border',
  active: 'bg-primary/20 border-primary',
  front: 'bg-success/20 border-success',
  rear: 'bg-secondary/20 border-secondary',
  dequeued: 'bg-destructive/20 border-destructive',
};

export function QueueVisualization({ data }: QueueVisualizationProps) {
  return (
    <div className="flex flex-col items-center justify-center h-full w-full p-8">
      {/* Title */}
      <motion.h3 
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-lg font-semibold text-muted-foreground mb-8"
      >
        Queue Visualization (FIFO)
      </motion.h3>

      {/* Queue Container */}
      <div className="flex items-center">
        {/* Dequeue arrow */}
        <motion.div 
          className="flex flex-col items-center mr-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <span className="text-xs text-success font-mono mb-1">DEQUEUE</span>
          <ArrowLeft className="w-6 h-6 text-success" />
        </motion.div>

        {/* Front indicator */}
        {data.length > 0 && (
          <motion.div 
            className="flex flex-col items-center mr-2"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <span className="text-xs text-success font-mono">FRONT</span>
            <svg width="12" height="20" viewBox="0 0 12 20" className="text-success">
              <polygon points="6,20 0,0 12,0" fill="currentColor" />
            </svg>
          </motion.div>
        )}

        {/* Queue Elements */}
        <div className="flex items-center border-t-2 border-b-2 border-muted px-1 py-1 rounded-lg min-w-[60px]">
          <AnimatePresence mode="popLayout">
            {data.map((element, index) => (
              <motion.div
                key={element.id}
                layout
                initial={{ opacity: 0, scale: 0.5, x: 40 }}
                animate={{ 
                  opacity: element.state === 'dequeued' ? 0.5 : 1, 
                  scale: 1, 
                  x: 0,
                  transition: { type: 'spring', stiffness: 400, damping: 25 }
                }}
                exit={{ opacity: 0, scale: 0.5, x: -40 }}
                className="mx-0.5"
              >
                <motion.div
                  className={`
                    w-14 h-14 flex items-center justify-center 
                    rounded-lg border-2 font-mono text-lg font-bold
                    transition-colors duration-300
                    ${stateStyles[element.state]}
                  `}
                  animate={{
                    boxShadow: element.state === 'front' 
                      ? '0 0 25px hsl(145 100% 50% / 0.5)' 
                      : element.state === 'rear'
                      ? '0 0 25px hsl(270 100% 65% / 0.5)'
                      : element.state === 'dequeued'
                      ? '0 0 20px hsl(0 85% 60% / 0.4)'
                      : '0 0 0px transparent'
                  }}
                >
                  {element.value}
                </motion.div>
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Empty state */}
          {data.length === 0 && (
            <motion.div 
              className="w-14 h-14 flex items-center justify-center text-muted-foreground text-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              Empty
            </motion.div>
          )}
        </div>

        {/* Rear indicator */}
        {data.length > 0 && (
          <motion.div 
            className="flex flex-col items-center ml-2"
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <span className="text-xs text-secondary font-mono">REAR</span>
            <svg width="12" height="20" viewBox="0 0 12 20" className="text-secondary">
              <polygon points="6,20 0,0 12,0" fill="currentColor" />
            </svg>
          </motion.div>
        )}

        {/* Enqueue arrow */}
        <motion.div 
          className="flex flex-col items-center ml-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <span className="text-xs text-secondary font-mono mb-1">ENQUEUE</span>
          <ArrowRight className="w-6 h-6 text-secondary" />
        </motion.div>
      </div>

      {/* Position Labels */}
      {data.length > 0 && (
        <motion.div 
          className="flex items-center mt-4 gap-1"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <div className="w-12" /> {/* Spacer for dequeue */}
          <div className="w-4" /> {/* Spacer for front indicator */}
          {data.map((_, index) => (
            <div key={index} className="w-14 mx-0.5 text-center">
              <span className="text-xs text-muted-foreground font-mono">[{index}]</span>
            </div>
          ))}
        </motion.div>
      )}

      {/* Info */}
      <motion.div 
        className="mt-8 flex items-center gap-4 text-sm text-muted-foreground"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
      >
        <span className="font-mono">Size: {data.length}</span>
        <span className="text-border">|</span>
        <span className="font-mono">
          Front: {data.length > 0 ? data[0].value : 'Empty'}
        </span>
        <span className="text-border">|</span>
        <span className="font-mono">
          Rear: {data.length > 0 ? data[data.length - 1].value : 'Empty'}
        </span>
        <span className="text-border">|</span>
        <span className="text-xs text-primary">First In, First Out</span>
      </motion.div>
    </div>
  );
}
