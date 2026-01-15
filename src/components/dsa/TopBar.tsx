import { motion } from 'framer-motion';
import { Cpu, ChevronDown, ArrowLeft } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import type { DataStructureType } from '@/types/dsa';

interface TopBarProps {
  dataStructure: DataStructureType;
  onDataStructureChange: (ds: DataStructureType) => void;
  onBack?: () => void;
}

const dataStructures: { value: DataStructureType; label: string; icon: string }[] = [
  { value: 'array', label: 'Array', icon: '📊' },
  { value: 'linked-list', label: 'Linked List', icon: '🔗' },
  { value: 'stack', label: 'Stack', icon: '📚' },
  { value: 'queue', label: 'Queue', icon: '🎫' },
  { value: 'binary-tree', label: 'Binary Tree', icon: '🌳' },
  { value: 'bst', label: 'BST', icon: '🔍' },
  { value: 'heap', label: 'Heap', icon: '⛰️' },
  { value: 'hash-table', label: 'Hash Table', icon: '#️⃣' },
  { value: 'graph', label: 'Graph', icon: '🕸️' },
];

export function TopBar({ dataStructure, onDataStructureChange, onBack }: TopBarProps) {
  return (
    <motion.header 
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="h-16 border-b border-border bg-card/50 backdrop-blur-xl flex items-center justify-between px-6"
    >
      <div className="flex items-center gap-3">
        {onBack && (
          <Button variant="ghost" onClick={onBack} className="gap-2 -ml-2">
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Back</span>
          </Button>
        )}
        <motion.div 
          className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary/10 border border-primary/30"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <Cpu className="w-5 h-5 text-primary" />
        </motion.div>
        <div>
          <h1 className="text-xl font-bold tracking-tight">
            <span className="text-primary text-glow-cyan">Visual</span>
            <span className="text-foreground">DSA</span>
            <span className="text-muted-foreground font-normal ml-2">Playground</span>
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Data Structure:</span>
          <Select value={dataStructure} onValueChange={(v) => onDataStructureChange(v as DataStructureType)}>
            <SelectTrigger className="w-[180px] bg-muted border-border hover:border-primary/50 transition-colors">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-popover border-border">
              {dataStructures.map((ds) => (
                <SelectItem 
                  key={ds.value} 
                  value={ds.value}
                  className="hover:bg-primary/10 focus:bg-primary/10 cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <span>{ds.icon}</span>
                    <span>{ds.label}</span>
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </motion.header>
  );
}
