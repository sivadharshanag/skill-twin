import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUp } from 'lucide-react';
import type { StackElement } from '@/types/dsa';

interface StackVisualizationProps {
  data: StackElement[];
}

const stateStyles: Record<StackElement['state'], string> = {
  default: 'bg-node border-border',
  active: 'bg-primary/20 border-primary',
  top: 'bg-success/20 border-success',
  popped: 'bg-destructive/20 border-destructive',
};

export function StackVisualization({ data }: StackVisualizationProps) {
  return (
    <div className="flex flex-col items-center justify-center h-full w-full p-8">
      {/* Title */}
      <motion.h3 
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-lg font-semibold text-muted-foreground mb-8"
      >
        Stack Visualization (LIFO)
      </motion.h3>

      <div className="flex items-end gap-12">
        {/* Stack Container */}
        <div className="flex flex-col-reverse items-center">
          {/* Base */}
          <motion.div 
            className="w-24 h-2 bg-muted rounded-b-lg"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          />
          
          {/* Stack Elements */}
          <div className="flex flex-col-reverse border-l-2 border-r-2 border-muted rounded-t-sm">
            <AnimatePresence mode="popLayout">
              {data.map((element, index) => (
                <motion.div
                  key={element.id}
                  layout
                  initial={{ opacity: 0, scale: 0.5, y: -40 }}
                  animate={{ 
                    opacity: element.state === 'popped' ? 0.5 : 1, 
                    scale: 1, 
                    y: 0,
                    transition: { type: 'spring', stiffness: 400, damping: 25 }
                  }}
                  exit={{ opacity: 0, scale: 0.5, y: -40 }}
                  className="flex items-center"
                >
                  {/* Stack Element */}
                  <motion.div
                    className={`
                      w-20 h-12 flex items-center justify-center 
                      font-mono text-lg font-bold border-2
                      transition-colors duration-300
                      ${stateStyles[element.state]}
                      ${index === data.length - 1 ? 'rounded-t-md' : ''}
                    `}
                    animate={{
                      boxShadow: element.state === 'top' 
                        ? '0 0 25px hsl(145 100% 50% / 0.5)' 
                        : element.state === 'popped'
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
                className="w-20 h-12 flex items-center justify-center text-muted-foreground text-sm"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                Empty
              </motion.div>
            )}
          </div>
        </div>

        {/* Stack Indicators */}
        <div className="flex flex-col items-start gap-4">
          {/* Top Pointer */}
          {data.length > 0 && (
            <motion.div 
              className="flex items-center gap-2"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              style={{ marginBottom: `${(data.length - 1) * 48}px` }}
            >
              <ArrowUp className="w-5 h-5 text-success animate-float" />
              <span className="text-sm font-mono text-success">TOP</span>
              <span className="text-xs text-muted-foreground ml-2">
                (index: {data.length - 1})
              </span>
            </motion.div>
          )}
        </div>
      </div>

      {/* Info */}
      <motion.div 
        className="mt-8 flex items-center gap-4 text-sm text-muted-foreground"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
      >
        <span className="font-mono">Size: {data.length}</span>
        <span className="text-border">|</span>
        <span className="font-mono">Top: {data.length > 0 ? data[data.length - 1].value : 'Empty'}</span>
        <span className="text-border">|</span>
        <span className="text-xs text-primary">Last In, First Out</span>
      </motion.div>
    </div>
  );
}
