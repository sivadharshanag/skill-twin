// Data Structure Types
export type DataStructureType = 'array' | 'linked-list' | 'stack' | 'queue' | 'binary-tree' | 'bst' | 'heap' | 'hash-table' | 'graph';

export type OperationType = 'insert' | 'delete' | 'search' | 'traverse' | 'push' | 'pop' | 'enqueue' | 'dequeue' | 'reset';

export type SpeedType = 'slow' | 'normal' | 'fast';

export interface AnimationStep {
  type: string;
  description: string;
  highlightIndices: number[];
  pointerPosition?: number;
  codeLineHighlight?: number;
  data: number[];
}

export interface ArrayElement {
  value: number;
  id: string;
  state: 'default' | 'active' | 'visited' | 'comparing' | 'inserted' | 'deleted';
}

export interface LinkedListNode {
  value: number;
  id: string;
  state: 'default' | 'active' | 'visited' | 'pointer' | 'inserted' | 'deleted';
  next?: string;
}

export interface StackElement {
  value: number;
  id: string;
  state: 'default' | 'active' | 'top' | 'popped';
}

export interface QueueElement {
  value: number;
  id: string;
  state: 'default' | 'active' | 'front' | 'rear' | 'dequeued';
}

export interface TreeNode {
  value: number;
  id: string;
  state: 'default' | 'active' | 'visited' | 'comparing';
  left?: string;
  right?: string;
  x?: number;
  y?: number;
}

export interface PseudoCodeLine {
  code: string;
  indentation: number;
}

export interface DSAState {
  dataStructure: DataStructureType;
  operation: OperationType | null;
  speed: SpeedType;
  isPlaying: boolean;
  currentStep: number;
  steps: AnimationStep[];
  arrayData: ArrayElement[];
  linkedListData: LinkedListNode[];
  stackData: StackElement[];
  queueData: QueueElement[];
  treeData: Map<string, TreeNode>;
  pseudoCode: PseudoCodeLine[];
  highlightedLine: number;
  explanation: string;
  complexity: {
    time: string;
    space: string;
  };
}
