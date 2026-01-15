import { motion } from 'framer-motion';
import type { DataStructureType, ArrayElement, LinkedListNode, StackElement, QueueElement } from '@/types/dsa';
import { ArrayVisualization } from './visualizations/ArrayVisualization';
import { LinkedListVisualization } from './visualizations/LinkedListVisualization';
import { StackVisualization } from './visualizations/StackVisualization';
import { QueueVisualization } from './visualizations/QueueVisualization';
import { Construction } from 'lucide-react';

interface VisualizationCanvasProps {
  dataStructure: DataStructureType;
  arrayData: ArrayElement[];
  linkedListData: LinkedListNode[];
  stackData: StackElement[];
  queueData: QueueElement[];
}

function ComingSoon({ name }: { name: string }) {
  return (
    <motion.div 
      className="flex flex-col items-center justify-center h-full text-muted-foreground"
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
    >
      <Construction className="w-16 h-16 mb-4 text-warning" />
      <h3 className="text-xl font-semibold mb-2">{name}</h3>
      <p className="text-sm">Visualization coming soon!</p>
    </motion.div>
  );
}

export function VisualizationCanvas({ 
  dataStructure, 
  arrayData, 
  linkedListData, 
  stackData, 
  queueData 
}: VisualizationCanvasProps) {
  const renderVisualization = () => {
    switch (dataStructure) {
      case 'array':
        return <ArrayVisualization data={arrayData} />;
      case 'linked-list':
        return <LinkedListVisualization data={linkedListData} />;
      case 'stack':
        return <StackVisualization data={stackData} />;
      case 'queue':
        return <QueueVisualization data={queueData} />;
      case 'binary-tree':
        return <ComingSoon name="Binary Tree" />;
      case 'bst':
        return <ComingSoon name="Binary Search Tree" />;
      case 'heap':
        return <ComingSoon name="Heap" />;
      case 'hash-table':
        return <ComingSoon name="Hash Table" />;
      case 'graph':
        return <ComingSoon name="Graph" />;
      default:
        return null;
    }
  };

  return (
    <motion.main 
      className="flex-1 relative overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      {/* Grid background */}
      <div className="absolute inset-0 grid-pattern opacity-30" />
      
      {/* Gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-secondary/5" />
      
      {/* Content */}
      <div className="relative h-full overflow-auto custom-scrollbar">
        {renderVisualization()}
      </div>
    </motion.main>
  );
}
