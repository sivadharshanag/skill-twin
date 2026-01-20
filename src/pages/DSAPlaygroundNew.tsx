import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card } from '@/components/ui/card';

// Import visualizers
import { StackVisualizer } from '@/components/dsa-visualizer/stack/stack-visualizer';
import { QueueVisualizer } from '@/components/dsa-visualizer/queue/queue-visualizer';
import { LinkedListVisualizer } from '@/components/dsa-visualizer/linked-list/linked-list-visualizer';
import { BinaryTreeVisualizer } from '@/components/dsa-visualizer/binary-tree/binary-tree-visualizer';
import { AVLTreeVisualizer } from '@/components/dsa-visualizer/avl-tree/avl-tree-visualizer';
import { HeapVisualizer } from '@/components/dsa-visualizer/heap/heap-visualizer';
import { DijkstraVisualizer } from '@/components/dsa-visualizer/dijkstra/dijkstra-visualizer';
import { HuffmanVisualizer } from '@/components/dsa-visualizer/huffman/huffman-visualizer';
import { PolynomialVisualizer } from '@/components/dsa-visualizer/polynomial/polynomial-visualizer';
import { MessageQueueVisualizer } from '@/components/dsa-visualizer/queue-applications/message-queue-visualizer';
import { InfixPostfixVisualizer } from '@/components/dsa-visualizer/stack-applications/infix-postfix-visualizer';

interface DSAPlaygroundProps {
  onBack?: () => void;
}

export default function DSAPlayground({ onBack }: DSAPlaygroundProps) {
  const [selectedAlgorithm, setSelectedAlgorithm] = useState<string>('stack');

  const algorithms = [
    { id: 'stack', name: 'Stack', category: 'Linear' },
    { id: 'queue', name: 'Queue', category: 'Linear' },
    { id: 'linked-list', name: 'Linked List', category: 'Linear' },
    { id: 'binary-tree', name: 'Binary Tree', category: 'Trees' },
    { id: 'avl-tree', name: 'AVL Tree', category: 'Trees' },
    { id: 'heap', name: 'Heap', category: 'Trees' },
    { id: 'dijkstra', name: 'Dijkstra\'s Algorithm', category: 'Graphs' },
    { id: 'huffman', name: 'Huffman Coding', category: 'Advanced' },
    { id: 'polynomial', name: 'Polynomial Operations', category: 'Advanced' },
    { id: 'message-queue', name: 'Message Queue', category: 'Applications' },
    { id: 'infix-postfix', name: 'Infix to Postfix', category: 'Applications' },
  ];

  const categories = ['All', 'Linear', 'Trees', 'Graphs', 'Advanced', 'Applications'];
  const [selectedCategory, setSelectedCategory] = useState('All');

  const filteredAlgorithms = selectedCategory === 'All' 
    ? algorithms 
    : algorithms.filter(a => a.category === selectedCategory);

  const renderVisualizer = () => {
    const content = <div className="text-muted-foreground">Explore and learn how this data structure works!</div>;
    
    switch (selectedAlgorithm) {
      case 'stack':
        return <StackVisualizer content={content} />;
      case 'queue':
        return <QueueVisualizer content={content} />;
      case 'linked-list':
        return <LinkedListVisualizer content={content} />;
      case 'binary-tree':
        return <BinaryTreeVisualizer content={content} />;
      case 'avl-tree':
        return <AVLTreeVisualizer content={content} />;
      case 'heap':
        return <HeapVisualizer content={content} />;
      case 'dijkstra':
        return <DijkstraVisualizer content={content} />;
      case 'huffman':
        return <HuffmanVisualizer content={content} />;
      case 'polynomial':
        return <PolynomialVisualizer content={content} />;
      case 'message-queue':
        return <MessageQueueVisualizer content={content} />;
      case 'infix-postfix':
        return <InfixPostfixVisualizer content={content} />;
      default:
        return <div>Select an algorithm to visualize</div>;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b bg-card/50 backdrop-blur supports-[backdrop-filter]:bg-card/30">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              {onBack && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onBack}
                  className="gap-2"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </Button>
              )}
              <div>
                <h1 className="text-2xl font-bold tracking-tight">DSA Visualizer</h1>
                <p className="text-sm text-muted-foreground">
                  Interactive Data Structures & Algorithms
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar */}
          <Card className="lg:col-span-1 p-4 h-fit">
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold mb-2">Categories</h3>
                <div className="flex flex-wrap gap-2">
                  {categories.map((cat) => (
                    <Button
                      key={cat}
                      variant={selectedCategory === cat ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setSelectedCategory(cat)}
                    >
                      {cat}
                    </Button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold mb-2">Algorithms</h3>
                <div className="space-y-1">
                  {filteredAlgorithms.map((algo) => (
                    <Button
                      key={algo.id}
                      variant={selectedAlgorithm === algo.id ? 'secondary' : 'ghost'}
                      className="w-full justify-start"
                      onClick={() => setSelectedAlgorithm(algo.id)}
                    >
                      <span className="text-xs text-muted-foreground mr-2">
                        {algo.category}
                      </span>
                      {algo.name}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          </Card>

          {/* Visualizer Area */}
          <div className="lg:col-span-3">
            <Card className="p-6">
              {renderVisualizer()}
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
