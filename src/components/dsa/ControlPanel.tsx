import { motion } from 'framer-motion';
import { 
  Plus, 
  Trash2, 
  Search, 
  ArrowRight, 
  RotateCcw,
  Zap,
  Timer,
  Gauge,
  ArrowUpCircle,
  ArrowDownCircle,
  LogIn,
  LogOut
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import type { DataStructureType, OperationType, SpeedType } from '@/types/dsa';

interface ControlPanelProps {
  dataStructure: DataStructureType;
  speed: SpeedType;
  isPlaying: boolean;
  isStepMode: boolean;
  inputValue: string;
  inputIndex: string;
  onSpeedChange: (speed: SpeedType) => void;
  onStepModeChange: (enabled: boolean) => void;
  onInputValueChange: (value: string) => void;
  onInputIndexChange: (index: string) => void;
  onExecuteOperation: (op: OperationType) => void;
  onReset: () => void;
}

const speedLabels: Record<SpeedType, string> = {
  slow: 'Slow',
  normal: 'Normal',
  fast: 'Fast',
};

const operationsByDS: Record<DataStructureType, { op: OperationType; label: string; icon: React.ReactNode }[]> = {
  array: [
    { op: 'insert', label: 'Insert', icon: <Plus className="w-4 h-4" /> },
    { op: 'delete', label: 'Delete', icon: <Trash2 className="w-4 h-4" /> },
    { op: 'search', label: 'Search', icon: <Search className="w-4 h-4" /> },
    { op: 'traverse', label: 'Traverse', icon: <ArrowRight className="w-4 h-4" /> },
  ],
  'linked-list': [
    { op: 'insert', label: 'Insert', icon: <Plus className="w-4 h-4" /> },
    { op: 'delete', label: 'Delete', icon: <Trash2 className="w-4 h-4" /> },
    { op: 'traverse', label: 'Traverse', icon: <ArrowRight className="w-4 h-4" /> },
  ],
  stack: [
    { op: 'push', label: 'Push', icon: <ArrowUpCircle className="w-4 h-4" /> },
    { op: 'pop', label: 'Pop', icon: <ArrowDownCircle className="w-4 h-4" /> },
  ],
  queue: [
    { op: 'enqueue', label: 'Enqueue', icon: <LogIn className="w-4 h-4" /> },
    { op: 'dequeue', label: 'Dequeue', icon: <LogOut className="w-4 h-4" /> },
  ],
  'binary-tree': [
    { op: 'traverse', label: 'Traverse', icon: <ArrowRight className="w-4 h-4" /> },
  ],
  bst: [
    { op: 'insert', label: 'Insert', icon: <Plus className="w-4 h-4" /> },
    { op: 'search', label: 'Search', icon: <Search className="w-4 h-4" /> },
  ],
  heap: [
    { op: 'insert', label: 'Insert', icon: <Plus className="w-4 h-4" /> },
  ],
  'hash-table': [
    { op: 'insert', label: 'Insert', icon: <Plus className="w-4 h-4" /> },
  ],
  graph: [
    { op: 'traverse', label: 'BFS/DFS', icon: <ArrowRight className="w-4 h-4" /> },
  ],
};

const containerVariants = {
  hidden: { opacity: 0, x: -20 },
  visible: {
    opacity: 1,
    x: 0,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, x: -10 },
  visible: { opacity: 1, x: 0 },
};

export function ControlPanel({
  dataStructure,
  speed,
  isPlaying,
  isStepMode,
  inputValue,
  inputIndex,
  onSpeedChange,
  onStepModeChange,
  onInputValueChange,
  onInputIndexChange,
  onExecuteOperation,
  onReset,
}: ControlPanelProps) {
  const operations = operationsByDS[dataStructure] || [];
  const needsIndex = ['array', 'linked-list'].includes(dataStructure);
  const needsValue = !['traverse'].includes(operations[0]?.op);

  const speedValue = speed === 'slow' ? 0 : speed === 'normal' ? 50 : 100;
  
  const handleSpeedSlider = (value: number[]) => {
    if (value[0] < 33) onSpeedChange('slow');
    else if (value[0] < 67) onSpeedChange('normal');
    else onSpeedChange('fast');
  };

  return (
    <motion.aside 
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="w-72 border-r border-border bg-card/30 backdrop-blur-sm p-4 flex flex-col gap-6 overflow-y-auto custom-scrollbar"
    >
      {/* Input Section */}
      <motion.section variants={itemVariants} className="space-y-4">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
          <Zap className="w-4 h-4 text-primary" />
          Input Values
        </h3>
        
        <div className="space-y-3">
          {needsValue && (
            <div className="space-y-2">
              <Label htmlFor="value" className="text-sm text-muted-foreground">Value</Label>
              <Input
                id="value"
                type="number"
                placeholder="Enter value..."
                value={inputValue}
                onChange={(e) => onInputValueChange(e.target.value)}
                className="bg-muted border-border focus:border-primary focus:ring-primary/20"
              />
            </div>
          )}
          
          {needsIndex && (
            <div className="space-y-2">
              <Label htmlFor="index" className="text-sm text-muted-foreground">Index / Position</Label>
              <Input
                id="index"
                type="number"
                placeholder="Enter index..."
                value={inputIndex}
                onChange={(e) => onInputIndexChange(e.target.value)}
                className="bg-muted border-border focus:border-primary focus:ring-primary/20"
                min="0"
              />
            </div>
          )}
        </div>
      </motion.section>

      {/* Operations Section */}
      <motion.section variants={itemVariants} className="space-y-4">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
          <Gauge className="w-4 h-4 text-secondary" />
          Operations
        </h3>
        
        <div className="grid grid-cols-2 gap-2">
          {operations.map(({ op, label, icon }) => (
            <motion.div key={op} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Button
                variant="outline"
                size="sm"
                disabled={isPlaying}
                onClick={() => onExecuteOperation(op)}
                className="w-full justify-start gap-2 bg-muted/50 border-border hover:border-primary hover:bg-primary/10 hover:text-primary transition-all"
              >
                {icon}
                {label}
              </Button>
            </motion.div>
          ))}
        </div>
        
        <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
          <Button
            variant="outline"
            size="sm"
            onClick={onReset}
            className="w-full justify-center gap-2 bg-destructive/10 border-destructive/30 text-destructive hover:bg-destructive/20 hover:border-destructive transition-all"
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </Button>
        </motion.div>
      </motion.section>

      {/* Speed Control */}
      <motion.section variants={itemVariants} className="space-y-4">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
          <Timer className="w-4 h-4 text-success" />
          Animation Speed
        </h3>
        
        <div className="space-y-3">
          <Slider
            value={[speedValue]}
            onValueChange={handleSpeedSlider}
            max={100}
            step={1}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span className={speed === 'slow' ? 'text-primary' : ''}>Slow</span>
            <span className={speed === 'normal' ? 'text-primary' : ''}>Normal</span>
            <span className={speed === 'fast' ? 'text-primary' : ''}>Fast</span>
          </div>
        </div>
      </motion.section>

      {/* Step Mode Toggle */}
      <motion.section variants={itemVariants} className="space-y-4">
        <div className="flex items-center justify-between">
          <Label htmlFor="step-mode" className="text-sm text-muted-foreground">
            Step-by-Step Mode
          </Label>
          <Switch
            id="step-mode"
            checked={isStepMode}
            onCheckedChange={onStepModeChange}
          />
        </div>
      </motion.section>

      {/* Legend */}
      <motion.section variants={itemVariants} className="mt-auto space-y-3">
        <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
          Legend
        </h3>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-node-active glow-cyan" />
            <span className="text-muted-foreground">Active</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-node-visited glow-violet" />
            <span className="text-muted-foreground">Visited</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-node-pointer glow-green" />
            <span className="text-muted-foreground">Pointer</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-destructive" />
            <span className="text-muted-foreground">Deleted</span>
          </div>
        </div>
      </motion.section>
    </motion.aside>
  );
}
