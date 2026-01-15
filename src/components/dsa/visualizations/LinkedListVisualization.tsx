import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import type { LinkedListNode } from '@/types/dsa';

interface LinkedListVisualizationProps {
  data: LinkedListNode[];
}

const stateStyles: Record<LinkedListNode['state'], string> = {
  default: 'bg-node border-border',
  active: 'bg-primary/20 border-primary',
  visited: 'bg-secondary/20 border-secondary',
  pointer: 'bg-success/20 border-success',
  inserted: 'bg-success/20 border-success',
  deleted: 'bg-destructive/20 border-destructive opacity-50',
};

export function LinkedListVisualization({ data }: LinkedListVisualizationProps) {
  return (
    <div className="flex flex-col items-center justify-center h-full w-full p-8">
      {/* Title */}
      <motion.h3 
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-lg font-semibold text-muted-foreground mb-8"
      >
        Linked List Visualization
      </motion.h3>

      {/* Head pointer */}
      <motion.div 
        className="flex items-center gap-2 mb-6"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <span className="text-sm font-mono text-primary">HEAD</span>
        <ArrowRight className="w-4 h-4 text-primary" />
      </motion.div>

      {/* Linked List Container */}
      <div className="flex items-center">
        <AnimatePresence mode="popLayout">
          {data.map((node, index) => (
            <motion.div
              key={node.id}
              layout
              initial={{ opacity: 0, scale: 0.5, x: -20 }}
              animate={{ 
                opacity: node.state === 'deleted' ? 0.5 : 1, 
                scale: 1, 
                x: 0,
                transition: { type: 'spring', stiffness: 400, damping: 25 }
              }}
              exit={{ opacity: 0, scale: 0.5, x: 20 }}
              className="flex items-center"
            >
              {/* Node */}
              <div className="flex flex-col items-center">
                {/* Position label */}
                <motion.span 
                  className="text-xs text-muted-foreground mb-2 font-mono"
                  animate={{ 
                    color: node.state === 'pointer' ? 'hsl(var(--success))' : 'hsl(var(--muted-foreground))' 
                  }}
                >
                  {index === 0 ? 'Head' : index === data.length - 1 ? 'Tail' : `Node ${index}`}
                </motion.span>

                {/* Node box */}
                <motion.div
                  className={`
                    flex items-center rounded-lg border-2 overflow-hidden
                    transition-colors duration-300
                    ${stateStyles[node.state]}
                  `}
                  whileHover={{ scale: 1.02 }}
                  animate={{
                    boxShadow: node.state === 'pointer' 
                      ? '0 0 25px hsl(145 100% 50% / 0.5)' 
                      : node.state === 'visited'
                      ? '0 0 20px hsl(270 100% 65% / 0.4)'
                      : '0 0 0px transparent'
                  }}
                >
                  {/* Data section */}
                  <div className="w-14 h-14 flex items-center justify-center border-r border-border/50 font-mono text-lg font-bold">
                    {node.value}
                  </div>
                  {/* Next pointer section */}
                  <div className="w-8 h-14 flex items-center justify-center">
                    {node.next ? (
                      <div className="w-3 h-3 rounded-full bg-primary/60" />
                    ) : (
                      <span className="text-xs text-muted-foreground font-mono">∅</span>
                    )}
                  </div>
                </motion.div>

                {/* Current pointer indicator */}
                {node.state === 'pointer' && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-2 flex flex-col items-center"
                  >
                    <svg width="20" height="12" viewBox="0 0 20 12" className="text-success rotate-180">
                      <polygon points="10,0 0,12 20,12" fill="currentColor" />
                    </svg>
                    <span className="text-xs text-success font-mono mt-1">current</span>
                  </motion.div>
                )}
              </div>

              {/* Arrow to next node */}
              {index < data.length - 1 && (
                <motion.div 
                  className="mx-2 flex items-center"
                  animate={{
                    color: node.state === 'pointer' || node.state === 'visited' 
                      ? 'hsl(var(--primary))' 
                      : 'hsl(var(--muted-foreground))'
                  }}
                >
                  <div className="w-8 h-0.5 bg-current" />
                  <ArrowRight className="w-4 h-4 -ml-1" />
                </motion.div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>

        {/* NULL terminator */}
        {data.length > 0 && (
          <motion.div 
            className="ml-2 flex items-center gap-2"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <div className="w-6 h-0.5 bg-muted-foreground" />
            <span className="text-sm font-mono text-muted-foreground px-2 py-1 rounded bg-muted">NULL</span>
          </motion.div>
        )}
      </div>

      {/* Info */}
      <motion.div 
        className="mt-8 flex items-center gap-4 text-sm text-muted-foreground"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
      >
        <span className="font-mono">Nodes: {data.length}</span>
        <span className="text-border">|</span>
        <span className="font-mono">Type: Singly Linked</span>
      </motion.div>
    </div>
  );
}
