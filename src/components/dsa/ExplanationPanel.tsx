import { motion } from 'framer-motion';
import { Code2, Clock, HardDrive, MessageSquare, BookOpen } from 'lucide-react';
import type { PseudoCodeLine } from '@/types/dsa';

interface ExplanationPanelProps {
  pseudoCode: PseudoCodeLine[];
  highlightedLine: number;
  explanation: string;
  complexity: {
    time: string;
    space: string;
  };
}

const containerVariants = {
  hidden: { opacity: 0, x: 20 },
  visible: {
    opacity: 1,
    x: 0,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, x: 10 },
  visible: { opacity: 1, x: 0 },
};

export function ExplanationPanel({ 
  pseudoCode, 
  highlightedLine, 
  explanation, 
  complexity 
}: ExplanationPanelProps) {
  return (
    <motion.aside 
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="w-80 border-l border-border bg-card/30 backdrop-blur-sm p-4 flex flex-col gap-6 overflow-y-auto custom-scrollbar"
    >
      {/* Pseudo-code Section */}
      <motion.section variants={itemVariants} className="space-y-3">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
          <Code2 className="w-4 h-4 text-primary" />
          Pseudo-code
        </h3>
        
        <div className="bg-muted/50 rounded-lg p-3 font-mono text-sm overflow-x-auto">
          {pseudoCode.length > 0 ? (
            <div className="space-y-0.5">
              {pseudoCode.map((line, index) => (
                <motion.div
                  key={index}
                  className={`
                    px-2 py-1 rounded transition-all duration-300
                    ${highlightedLine === index 
                      ? 'bg-primary/20 text-primary border-l-2 border-primary' 
                      : 'text-muted-foreground hover:bg-muted/50'
                    }
                  `}
                  style={{ paddingLeft: `${line.indentation * 12 + 8}px` }}
                  animate={{
                    backgroundColor: highlightedLine === index 
                      ? 'hsl(185 100% 50% / 0.15)' 
                      : 'transparent'
                  }}
                >
                  <span className="text-muted-foreground/50 text-xs mr-2">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  {line.code}
                </motion.div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-center py-4">
              Select an operation to see the code
            </p>
          )}
        </div>
      </motion.section>

      {/* Current Step Explanation */}
      <motion.section variants={itemVariants} className="space-y-3">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-secondary" />
          Current Step
        </h3>
        
        <motion.div 
          className="bg-muted/50 rounded-lg p-4"
          animate={{
            borderColor: explanation.includes('!') ? 'hsl(var(--success))' : 'transparent',
            borderWidth: explanation.includes('!') ? '1px' : '0px'
          }}
        >
          <p className="text-sm leading-relaxed">
            {explanation}
          </p>
        </motion.div>
      </motion.section>

      {/* Complexity Section */}
      <motion.section variants={itemVariants} className="space-y-3">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-warning" />
          Complexity Analysis
        </h3>
        
        <div className="grid grid-cols-2 gap-3">
          <motion.div 
            className="bg-muted/50 rounded-lg p-3 text-center"
            whileHover={{ scale: 1.02 }}
          >
            <div className="flex items-center justify-center gap-2 mb-2">
              <Clock className="w-4 h-4 text-primary" />
              <span className="text-xs text-muted-foreground uppercase">Time</span>
            </div>
            <span className="text-lg font-mono font-bold text-primary">
              {complexity.time}
            </span>
          </motion.div>
          
          <motion.div 
            className="bg-muted/50 rounded-lg p-3 text-center"
            whileHover={{ scale: 1.02 }}
          >
            <div className="flex items-center justify-center gap-2 mb-2">
              <HardDrive className="w-4 h-4 text-secondary" />
              <span className="text-xs text-muted-foreground uppercase">Space</span>
            </div>
            <span className="text-lg font-mono font-bold text-secondary">
              {complexity.space}
            </span>
          </motion.div>
        </div>
      </motion.section>

      {/* Tips Section */}
      <motion.section variants={itemVariants} className="mt-auto space-y-3">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
          💡 Tips
        </h3>
        
        <div className="bg-primary/5 border border-primary/20 rounded-lg p-3 text-sm text-muted-foreground">
          <ul className="space-y-2">
            <li className="flex items-start gap-2">
              <span className="text-primary">•</span>
              <span>Watch the highlighted elements to track changes</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary">•</span>
              <span>Adjust speed for better understanding</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary">•</span>
              <span>Code highlights sync with visualization</span>
            </li>
          </ul>
        </div>
      </motion.section>
    </motion.aside>
  );
}
