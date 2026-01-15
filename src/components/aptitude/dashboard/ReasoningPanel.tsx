import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Problem, Step } from '@/types/aptitude';
import { 
  Lightbulb, 
  AlertTriangle, 
  CheckCircle2, 
  Zap,
  BookOpen
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface ReasoningPanelProps {
  problem: Problem | null;
  currentStep: number;
  showShortcut: boolean;
}

export const ReasoningPanel = ({
  problem,
  currentStep,
  showShortcut,
}: ReasoningPanelProps) => {
  if (!problem) {
    return (
      <aside className="w-80 border-l border-border bg-card/30 p-4 flex flex-col">
        <Card className="bg-muted/30 border-border flex-1">
          <CardContent className="pt-6 text-center text-muted-foreground">
            <BookOpen className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p>Step-by-step reasoning will appear here</p>
          </CardContent>
        </Card>
      </aside>
    );
  }

  const steps = showShortcut && problem.shortcutSteps ? problem.shortcutSteps : problem.steps;
  const currentStepData = steps[currentStep];

  return (
    <aside className="w-80 border-l border-border bg-card/30 flex flex-col overflow-hidden">
      <ScrollArea className="flex-1">
        <div className="p-4 space-y-4">
          {/* Steps Timeline */}
          <Card className="bg-card border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                {showShortcut && <Zap className="w-4 h-4 text-accent" />}
                {showShortcut ? 'Shortcut Method' : 'Step-by-Step Solution'}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {steps.map((step, index) => (
                <motion.div
                  key={step.id}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className={cn(
                    "relative pl-6 pb-3 border-l-2 last:pb-0",
                    index <= currentStep 
                      ? "border-primary" 
                      : "border-muted"
                  )}
                >
                  {/* Step Indicator */}
                  <div 
                    className={cn(
                      "absolute left-0 top-0 w-4 h-4 -translate-x-1/2 rounded-full flex items-center justify-center text-xs font-bold transition-colors",
                      index < currentStep 
                        ? "bg-primary text-primary-foreground" 
                        : index === currentStep
                        ? "bg-primary text-primary-foreground ring-2 ring-primary/50 animate-pulse-neon"
                        : "bg-muted text-muted-foreground"
                    )}
                  >
                    {index < currentStep ? (
                      <CheckCircle2 className="w-3 h-3" />
                    ) : (
                      index + 1
                    )}
                  </div>

                  {/* Step Content */}
                  <div className={cn(
                    "transition-opacity",
                    index > currentStep && "opacity-50"
                  )}>
                    <h4 className={cn(
                      "font-medium text-sm",
                      index === currentStep ? "text-primary" : "text-foreground"
                    )}>
                      {step.title}
                    </h4>
                    
                    <AnimatePresence>
                      {index === currentStep && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="overflow-hidden"
                        >
                          <p className="text-xs text-muted-foreground mt-1">
                            {step.description}
                          </p>
                          
                          {step.calculation && (
                            <div className="mt-2 p-2 bg-muted/50 rounded text-xs font-mono text-primary">
                              {step.calculation}
                            </div>
                          )}
                          
                          {step.result && (
                            <Badge 
                              variant="secondary" 
                              className="mt-2 bg-primary/20 text-primary"
                            >
                              Result: {step.result}
                            </Badge>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              ))}
            </CardContent>
          </Card>

          {/* Final Answer */}
          <AnimatePresence>
            {currentStep === steps.length - 1 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
              >
                <Card className="bg-primary/10 border-primary/30">
                  <CardContent className="pt-4">
                    <div className="flex items-center gap-2 mb-2">
                      <CheckCircle2 className="w-5 h-5 text-primary" />
                      <span className="font-semibold text-foreground">Answer</span>
                    </div>
                    <p className="text-2xl font-bold text-primary neon-text">
                      {problem.answer} {problem.unit || ''}
                    </p>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Tips */}
          {problem.tips && problem.tips.length > 0 && (
            <Card className="bg-card border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2 text-accent">
                  <Lightbulb className="w-4 h-4" />
                  Tips & Tricks
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {problem.tips.map((tip, index) => (
                    <li key={index} className="text-xs text-muted-foreground flex gap-2">
                      <span className="text-accent">•</span>
                      {tip}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Common Mistakes */}
          {problem.commonMistakes && problem.commonMistakes.length > 0 && (
            <Card className="bg-card border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2 text-destructive">
                  <AlertTriangle className="w-4 h-4" />
                  Common Mistakes
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {problem.commonMistakes.map((mistake, index) => (
                    <li key={index} className="text-xs text-muted-foreground flex gap-2">
                      <span className="text-destructive">✗</span>
                      {mistake}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>
      </ScrollArea>
    </aside>
  );
};
