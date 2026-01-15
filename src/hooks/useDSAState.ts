import { useState, useCallback, useRef, useEffect } from 'react';
import type { 
  DataStructureType, 
  OperationType, 
  SpeedType, 
  ArrayElement, 
  LinkedListNode, 
  StackElement, 
  QueueElement,
  PseudoCodeLine 
} from '@/types/dsa';

const generateId = () => Math.random().toString(36).substr(2, 9);

const SPEED_MS: Record<SpeedType, number> = {
  slow: 1500,
  normal: 800,
  fast: 300,
};

const initialArrayData: ArrayElement[] = [
  { value: 42, id: generateId(), state: 'default' },
  { value: 17, id: generateId(), state: 'default' },
  { value: 89, id: generateId(), state: 'default' },
  { value: 23, id: generateId(), state: 'default' },
  { value: 56, id: generateId(), state: 'default' },
];

const initialLinkedListData: LinkedListNode[] = [
  { value: 10, id: 'n1', state: 'default', next: 'n2' },
  { value: 20, id: 'n2', state: 'default', next: 'n3' },
  { value: 30, id: 'n3', state: 'default', next: 'n4' },
  { value: 40, id: 'n4', state: 'default' },
];

const initialStackData: StackElement[] = [
  { value: 5, id: generateId(), state: 'default' },
  { value: 10, id: generateId(), state: 'default' },
  { value: 15, id: generateId(), state: 'top' },
];

const initialQueueData: QueueElement[] = [
  { value: 1, id: generateId(), state: 'front' },
  { value: 2, id: generateId(), state: 'default' },
  { value: 3, id: generateId(), state: 'rear' },
];

const pseudoCodeMap: Record<DataStructureType, Record<string, PseudoCodeLine[]>> = {
  array: {
    insert: [
      { code: 'function insert(arr, index, value):', indentation: 0 },
      { code: '  // Shift elements to right', indentation: 1 },
      { code: '  for (i = arr.length; i > index; i--):', indentation: 1 },
      { code: '    arr[i] = arr[i - 1]', indentation: 2 },
      { code: '  // Insert new value', indentation: 1 },
      { code: '  arr[index] = value', indentation: 1 },
      { code: '  return arr', indentation: 1 },
    ],
    delete: [
      { code: 'function delete(arr, index):', indentation: 0 },
      { code: '  // Store deleted value', indentation: 1 },
      { code: '  deleted = arr[index]', indentation: 1 },
      { code: '  // Shift elements to left', indentation: 1 },
      { code: '  for (i = index; i < arr.length - 1; i++):', indentation: 1 },
      { code: '    arr[i] = arr[i + 1]', indentation: 2 },
      { code: '  arr.length--', indentation: 1 },
      { code: '  return deleted', indentation: 1 },
    ],
    search: [
      { code: 'function linearSearch(arr, target):', indentation: 0 },
      { code: '  for (i = 0; i < arr.length; i++):', indentation: 1 },
      { code: '    if (arr[i] === target):', indentation: 2 },
      { code: '      return i  // Found!', indentation: 3 },
      { code: '  return -1  // Not found', indentation: 1 },
    ],
    traverse: [
      { code: 'function traverse(arr):', indentation: 0 },
      { code: '  for (i = 0; i < arr.length; i++):', indentation: 1 },
      { code: '    visit(arr[i])', indentation: 2 },
    ],
  },
  'linked-list': {
    insert: [
      { code: 'function insertAt(head, index, value):', indentation: 0 },
      { code: '  newNode = Node(value)', indentation: 1 },
      { code: '  if (index === 0):', indentation: 1 },
      { code: '    newNode.next = head', indentation: 2 },
      { code: '    return newNode', indentation: 2 },
      { code: '  current = head', indentation: 1 },
      { code: '  for (i = 0; i < index - 1; i++):', indentation: 1 },
      { code: '    current = current.next', indentation: 2 },
      { code: '  newNode.next = current.next', indentation: 1 },
      { code: '  current.next = newNode', indentation: 1 },
      { code: '  return head', indentation: 1 },
    ],
    delete: [
      { code: 'function deleteAt(head, index):', indentation: 0 },
      { code: '  if (index === 0):', indentation: 1 },
      { code: '    return head.next', indentation: 2 },
      { code: '  current = head', indentation: 1 },
      { code: '  for (i = 0; i < index - 1; i++):', indentation: 1 },
      { code: '    current = current.next', indentation: 2 },
      { code: '  current.next = current.next.next', indentation: 1 },
      { code: '  return head', indentation: 1 },
    ],
    traverse: [
      { code: 'function traverse(head):', indentation: 0 },
      { code: '  current = head', indentation: 1 },
      { code: '  while (current !== null):', indentation: 1 },
      { code: '    visit(current.value)', indentation: 2 },
      { code: '    current = current.next', indentation: 2 },
    ],
    search: [
      { code: 'function search(head, target):', indentation: 0 },
      { code: '  current = head', indentation: 1 },
      { code: '  index = 0', indentation: 1 },
      { code: '  while (current !== null):', indentation: 1 },
      { code: '    if (current.value === target):', indentation: 2 },
      { code: '      return index', indentation: 3 },
      { code: '    current = current.next', indentation: 2 },
      { code: '    index++', indentation: 2 },
      { code: '  return -1', indentation: 1 },
    ],
  },
  stack: {
    push: [
      { code: 'function push(stack, value):', indentation: 0 },
      { code: '  if (stack.isFull()):', indentation: 1 },
      { code: '    throw "Stack Overflow"', indentation: 2 },
      { code: '  stack.top++', indentation: 1 },
      { code: '  stack[top] = value', indentation: 1 },
    ],
    pop: [
      { code: 'function pop(stack):', indentation: 0 },
      { code: '  if (stack.isEmpty()):', indentation: 1 },
      { code: '    throw "Stack Underflow"', indentation: 2 },
      { code: '  value = stack[top]', indentation: 1 },
      { code: '  stack.top--', indentation: 1 },
      { code: '  return value', indentation: 1 },
    ],
    traverse: [
      { code: 'function traverse(stack):', indentation: 0 },
      { code: '  for (i = top; i >= 0; i--):', indentation: 1 },
      { code: '    visit(stack[i])', indentation: 2 },
    ],
  },
  queue: {
    enqueue: [
      { code: 'function enqueue(queue, value):', indentation: 0 },
      { code: '  if (queue.isFull()):', indentation: 1 },
      { code: '    throw "Queue Overflow"', indentation: 2 },
      { code: '  queue.rear++', indentation: 1 },
      { code: '  queue[rear] = value', indentation: 1 },
    ],
    dequeue: [
      { code: 'function dequeue(queue):', indentation: 0 },
      { code: '  if (queue.isEmpty()):', indentation: 1 },
      { code: '    throw "Queue Underflow"', indentation: 2 },
      { code: '  value = queue[front]', indentation: 1 },
      { code: '  queue.front++', indentation: 1 },
      { code: '  return value', indentation: 1 },
    ],
    traverse: [
      { code: 'function traverse(queue):', indentation: 0 },
      { code: '  for (i = front; i <= rear; i++):', indentation: 1 },
      { code: '    visit(queue[i])', indentation: 2 },
    ],
  },
  'binary-tree': {
    traverse: [
      { code: 'function inorder(node):', indentation: 0 },
      { code: '  if (node === null): return', indentation: 1 },
      { code: '  inorder(node.left)', indentation: 1 },
      { code: '  visit(node.value)', indentation: 1 },
      { code: '  inorder(node.right)', indentation: 1 },
    ],
  },
  bst: {
    insert: [
      { code: 'function insert(root, value):', indentation: 0 },
      { code: '  if (root === null):', indentation: 1 },
      { code: '    return Node(value)', indentation: 2 },
      { code: '  if (value < root.value):', indentation: 1 },
      { code: '    root.left = insert(root.left, value)', indentation: 2 },
      { code: '  else:', indentation: 1 },
      { code: '    root.right = insert(root.right, value)', indentation: 2 },
      { code: '  return root', indentation: 1 },
    ],
    search: [
      { code: 'function search(root, target):', indentation: 0 },
      { code: '  if (root === null): return null', indentation: 1 },
      { code: '  if (target === root.value):', indentation: 1 },
      { code: '    return root', indentation: 2 },
      { code: '  if (target < root.value):', indentation: 1 },
      { code: '    return search(root.left, target)', indentation: 2 },
      { code: '  return search(root.right, target)', indentation: 1 },
    ],
  },
  heap: {
    insert: [
      { code: 'function insert(heap, value):', indentation: 0 },
      { code: '  heap.push(value)', indentation: 1 },
      { code: '  heapifyUp(heap.length - 1)', indentation: 1 },
    ],
  },
  'hash-table': {
    insert: [
      { code: 'function insert(table, key, value):', indentation: 0 },
      { code: '  index = hash(key) % table.size', indentation: 1 },
      { code: '  table[index].append((key, value))', indentation: 1 },
    ],
  },
  graph: {
    traverse: [
      { code: 'function bfs(graph, start):', indentation: 0 },
      { code: '  queue = [start]', indentation: 1 },
      { code: '  visited = {start}', indentation: 1 },
      { code: '  while queue:', indentation: 1 },
      { code: '    node = queue.dequeue()', indentation: 2 },
      { code: '    visit(node)', indentation: 2 },
      { code: '    for neighbor in graph[node]:', indentation: 2 },
      { code: '      if neighbor not in visited:', indentation: 3 },
      { code: '        visited.add(neighbor)', indentation: 4 },
      { code: '        queue.enqueue(neighbor)', indentation: 4 },
    ],
  },
};

const complexityMap: Record<DataStructureType, Record<string, { time: string; space: string }>> = {
  array: {
    insert: { time: 'O(n)', space: 'O(1)' },
    delete: { time: 'O(n)', space: 'O(1)' },
    search: { time: 'O(n)', space: 'O(1)' },
    traverse: { time: 'O(n)', space: 'O(1)' },
  },
  'linked-list': {
    insert: { time: 'O(n)', space: 'O(1)' },
    delete: { time: 'O(n)', space: 'O(1)' },
    search: { time: 'O(n)', space: 'O(1)' },
    traverse: { time: 'O(n)', space: 'O(1)' },
  },
  stack: {
    push: { time: 'O(1)', space: 'O(1)' },
    pop: { time: 'O(1)', space: 'O(1)' },
    traverse: { time: 'O(n)', space: 'O(1)' },
  },
  queue: {
    enqueue: { time: 'O(1)', space: 'O(1)' },
    dequeue: { time: 'O(1)', space: 'O(1)' },
    traverse: { time: 'O(n)', space: 'O(1)' },
  },
  'binary-tree': {
    traverse: { time: 'O(n)', space: 'O(h)' },
  },
  bst: {
    insert: { time: 'O(log n)', space: 'O(1)' },
    search: { time: 'O(log n)', space: 'O(1)' },
  },
  heap: {
    insert: { time: 'O(log n)', space: 'O(1)' },
  },
  'hash-table': {
    insert: { time: 'O(1) avg', space: 'O(n)' },
  },
  graph: {
    traverse: { time: 'O(V + E)', space: 'O(V)' },
  },
};

export function useDSAState() {
  const [dataStructure, setDataStructure] = useState<DataStructureType>('array');
  const [operation, setOperation] = useState<OperationType | null>(null);
  const [speed, setSpeed] = useState<SpeedType>('normal');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isStepMode, setIsStepMode] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  
  const [arrayData, setArrayData] = useState<ArrayElement[]>(initialArrayData);
  const [linkedListData, setLinkedListData] = useState<LinkedListNode[]>(initialLinkedListData);
  const [stackData, setStackData] = useState<StackElement[]>(initialStackData);
  const [queueData, setQueueData] = useState<QueueElement[]>(initialQueueData);
  
  const [highlightedLine, setHighlightedLine] = useState(-1);
  const [explanation, setExplanation] = useState('Select a data structure and operation to begin.');
  const [inputValue, setInputValue] = useState('');
  const [inputIndex, setInputIndex] = useState('');
  
  const animationRef = useRef<NodeJS.Timeout | null>(null);

  const getPseudoCode = useCallback(() => {
    if (!operation) return [];
    const dsCode = pseudoCodeMap[dataStructure];
    return dsCode?.[operation] || [];
  }, [dataStructure, operation]);

  const getComplexity = useCallback(() => {
    if (!operation) return { time: '-', space: '-' };
    const dsComplexity = complexityMap[dataStructure];
    return dsComplexity?.[operation] || { time: '-', space: '-' };
  }, [dataStructure, operation]);

  const resetState = useCallback(() => {
    setCurrentStep(0);
    setHighlightedLine(-1);
    setIsPlaying(false);
    if (animationRef.current) {
      clearTimeout(animationRef.current);
    }
    
    // Reset element states
    setArrayData(prev => prev.map(el => ({ ...el, state: 'default' })));
    setLinkedListData(prev => prev.map(el => ({ ...el, state: 'default' })));
    setStackData(prev => prev.map((el, i) => ({ 
      ...el, 
      state: i === prev.length - 1 ? 'top' : 'default' 
    })));
    setQueueData(prev => prev.map((el, i) => ({ 
      ...el, 
      state: i === 0 ? 'front' : i === prev.length - 1 ? 'rear' : 'default' 
    })));
  }, []);

  const reset = useCallback(() => {
    resetState();
    setArrayData(initialArrayData);
    setLinkedListData(initialLinkedListData);
    setStackData(initialStackData);
    setQueueData(initialQueueData);
    setExplanation('Data structure reset to initial state.');
    setOperation(null);
  }, [resetState]);

  // Array Operations
  const arrayInsert = useCallback(async (value: number, index: number) => {
    setOperation('insert');
    setExplanation(`Inserting ${value} at index ${index}...`);
    
    const steps = arrayData.length - index + 1;
    
    // Highlight shifting elements
    for (let i = arrayData.length - 1; i >= index; i--) {
      setHighlightedLine(3);
      setArrayData(prev => prev.map((el, idx) => ({
        ...el,
        state: idx === i ? 'active' : idx > i ? 'visited' : 'default'
      })));
      setExplanation(`Shifting element at index ${i} to index ${i + 1}`);
      await new Promise(r => setTimeout(r, SPEED_MS[speed]));
    }
    
    // Insert new element
    setHighlightedLine(5);
    const newElement: ArrayElement = { value, id: generateId(), state: 'inserted' };
    setArrayData(prev => {
      const newArr = [...prev];
      newArr.splice(index, 0, newElement);
      return newArr;
    });
    setExplanation(`Inserted ${value} at index ${index}!`);
    
    await new Promise(r => setTimeout(r, SPEED_MS[speed]));
    setArrayData(prev => prev.map(el => ({ ...el, state: 'default' })));
    setHighlightedLine(-1);
    setIsPlaying(false);
  }, [arrayData, speed]);

  const arrayDelete = useCallback(async (index: number) => {
    setOperation('delete');
    setExplanation(`Deleting element at index ${index}...`);
    
    // Highlight element to delete
    setHighlightedLine(2);
    setArrayData(prev => prev.map((el, i) => ({
      ...el,
      state: i === index ? 'deleted' : 'default'
    })));
    await new Promise(r => setTimeout(r, SPEED_MS[speed]));
    
    // Shift elements left
    for (let i = index; i < arrayData.length - 1; i++) {
      setHighlightedLine(5);
      setArrayData(prev => prev.map((el, idx) => ({
        ...el,
        state: idx === i ? 'active' : idx === i + 1 ? 'comparing' : el.state
      })));
      setExplanation(`Shifting element from index ${i + 1} to index ${i}`);
      await new Promise(r => setTimeout(r, SPEED_MS[speed]));
    }
    
    // Remove element
    setArrayData(prev => {
      const newArr = [...prev];
      newArr.splice(index, 1);
      return newArr.map(el => ({ ...el, state: 'default' }));
    });
    setExplanation(`Deleted element at index ${index}!`);
    setHighlightedLine(-1);
    setIsPlaying(false);
  }, [arrayData, speed]);

  const arraySearch = useCallback(async (target: number) => {
    setOperation('search');
    setExplanation(`Searching for ${target}...`);
    
    for (let i = 0; i < arrayData.length; i++) {
      setHighlightedLine(2);
      setArrayData(prev => prev.map((el, idx) => ({
        ...el,
        state: idx === i ? 'comparing' : idx < i ? 'visited' : 'default'
      })));
      setExplanation(`Checking index ${i}: ${arrayData[i].value} ${arrayData[i].value === target ? '==' : '!='} ${target}`);
      await new Promise(r => setTimeout(r, SPEED_MS[speed]));
      
      if (arrayData[i].value === target) {
        setHighlightedLine(3);
        setArrayData(prev => prev.map((el, idx) => ({
          ...el,
          state: idx === i ? 'active' : 'visited'
        })));
        setExplanation(`Found ${target} at index ${i}!`);
        setIsPlaying(false);
        return;
      }
    }
    
    setHighlightedLine(4);
    setExplanation(`${target} not found in array.`);
    setIsPlaying(false);
  }, [arrayData, speed]);

  const arrayTraverse = useCallback(async () => {
    setOperation('traverse');
    setExplanation('Traversing array...');
    
    for (let i = 0; i < arrayData.length; i++) {
      setHighlightedLine(2);
      setArrayData(prev => prev.map((el, idx) => ({
        ...el,
        state: idx === i ? 'active' : idx < i ? 'visited' : 'default'
      })));
      setExplanation(`Visiting element at index ${i}: ${arrayData[i].value}`);
      await new Promise(r => setTimeout(r, SPEED_MS[speed]));
    }
    
    setArrayData(prev => prev.map(el => ({ ...el, state: 'visited' })));
    setExplanation('Traversal complete!');
    setHighlightedLine(-1);
    setIsPlaying(false);
  }, [arrayData, speed]);

  // Linked List Operations
  const linkedListInsert = useCallback(async (value: number, index: number) => {
    setOperation('insert');
    setExplanation(`Inserting ${value} at position ${index}...`);
    
    // Traverse to position
    for (let i = 0; i < Math.min(index, linkedListData.length); i++) {
      setHighlightedLine(7);
      setLinkedListData(prev => prev.map((node, idx) => ({
        ...node,
        state: idx === i ? 'pointer' : idx < i ? 'visited' : 'default'
      })));
      setExplanation(`Traversing to position ${index}, currently at node ${i}`);
      await new Promise(r => setTimeout(r, SPEED_MS[speed]));
    }
    
    // Insert new node
    setHighlightedLine(9);
    const newNode: LinkedListNode = { 
      value, 
      id: generateId(), 
      state: 'inserted',
      next: index < linkedListData.length ? linkedListData[index].id : undefined
    };
    
    setLinkedListData(prev => {
      const newList = [...prev];
      if (index > 0 && index <= prev.length) {
        newList[index - 1].next = newNode.id;
      }
      newList.splice(index, 0, newNode);
      return newList;
    });
    
    setExplanation(`Inserted ${value} at position ${index}!`);
    await new Promise(r => setTimeout(r, SPEED_MS[speed]));
    
    setLinkedListData(prev => prev.map(node => ({ ...node, state: 'default' })));
    setHighlightedLine(-1);
    setIsPlaying(false);
  }, [linkedListData, speed]);

  const linkedListDelete = useCallback(async (index: number) => {
    setOperation('delete');
    if (index >= linkedListData.length) {
      setExplanation('Invalid index!');
      return;
    }
    
    setExplanation(`Deleting node at position ${index}...`);
    
    // Traverse to position
    for (let i = 0; i < index; i++) {
      setHighlightedLine(5);
      setLinkedListData(prev => prev.map((node, idx) => ({
        ...node,
        state: idx === i ? 'pointer' : idx < i ? 'visited' : 'default'
      })));
      setExplanation(`Traversing to position ${index}, currently at node ${i}`);
      await new Promise(r => setTimeout(r, SPEED_MS[speed]));
    }
    
    // Mark for deletion
    setLinkedListData(prev => prev.map((node, idx) => ({
      ...node,
      state: idx === index ? 'deleted' : node.state
    })));
    await new Promise(r => setTimeout(r, SPEED_MS[speed]));
    
    // Delete node
    setHighlightedLine(6);
    setLinkedListData(prev => {
      const newList = [...prev];
      if (index > 0) {
        newList[index - 1].next = newList[index].next;
      }
      newList.splice(index, 1);
      return newList.map(node => ({ ...node, state: 'default' }));
    });
    
    setExplanation(`Deleted node at position ${index}!`);
    setHighlightedLine(-1);
    setIsPlaying(false);
  }, [linkedListData, speed]);

  const linkedListTraverse = useCallback(async () => {
    setOperation('traverse');
    setExplanation('Traversing linked list...');
    
    for (let i = 0; i < linkedListData.length; i++) {
      setHighlightedLine(3);
      setLinkedListData(prev => prev.map((node, idx) => ({
        ...node,
        state: idx === i ? 'pointer' : idx < i ? 'visited' : 'default'
      })));
      setExplanation(`Visiting node ${i}: ${linkedListData[i].value}`);
      await new Promise(r => setTimeout(r, SPEED_MS[speed]));
    }
    
    setLinkedListData(prev => prev.map(node => ({ ...node, state: 'visited' })));
    setExplanation('Traversal complete!');
    setHighlightedLine(-1);
    setIsPlaying(false);
  }, [linkedListData, speed]);

  // Stack Operations
  const stackPush = useCallback(async (value: number) => {
    setOperation('push');
    setExplanation(`Pushing ${value} onto stack...`);
    
    setHighlightedLine(3);
    
    // Update previous top
    setStackData(prev => prev.map(el => ({ ...el, state: 'default' })));
    await new Promise(r => setTimeout(r, SPEED_MS[speed] / 2));
    
    // Add new element
    setHighlightedLine(4);
    const newElement: StackElement = { value, id: generateId(), state: 'top' };
    setStackData(prev => [...prev, newElement]);
    
    setExplanation(`Pushed ${value}! New top of stack.`);
    await new Promise(r => setTimeout(r, SPEED_MS[speed]));
    setHighlightedLine(-1);
    setIsPlaying(false);
  }, [speed]);

  const stackPop = useCallback(async () => {
    setOperation('pop');
    if (stackData.length === 0) {
      setExplanation('Stack underflow! Cannot pop from empty stack.');
      return;
    }
    
    setExplanation('Popping from stack...');
    setHighlightedLine(3);
    
    // Mark top for removal
    setStackData(prev => prev.map((el, i) => ({
      ...el,
      state: i === prev.length - 1 ? 'popped' : 'default'
    })));
    await new Promise(r => setTimeout(r, SPEED_MS[speed]));
    
    // Remove element
    setHighlightedLine(4);
    const poppedValue = stackData[stackData.length - 1].value;
    setStackData(prev => {
      const newStack = prev.slice(0, -1);
      if (newStack.length > 0) {
        newStack[newStack.length - 1].state = 'top';
      }
      return newStack;
    });
    
    setExplanation(`Popped ${poppedValue}!`);
    await new Promise(r => setTimeout(r, SPEED_MS[speed] / 2));
    setHighlightedLine(-1);
    setIsPlaying(false);
  }, [stackData, speed]);

  // Queue Operations
  const queueEnqueue = useCallback(async (value: number) => {
    setOperation('enqueue');
    setExplanation(`Enqueuing ${value}...`);
    
    setHighlightedLine(3);
    
    // Update previous rear
    setQueueData(prev => prev.map((el, i) => ({
      ...el,
      state: i === 0 ? 'front' : 'default'
    })));
    await new Promise(r => setTimeout(r, SPEED_MS[speed] / 2));
    
    // Add new element
    setHighlightedLine(4);
    const newElement: QueueElement = { value, id: generateId(), state: 'rear' };
    setQueueData(prev => [...prev, newElement]);
    
    setExplanation(`Enqueued ${value}! New rear of queue.`);
    await new Promise(r => setTimeout(r, SPEED_MS[speed]));
    setHighlightedLine(-1);
    setIsPlaying(false);
  }, [speed]);

  const queueDequeue = useCallback(async () => {
    setOperation('dequeue');
    if (queueData.length === 0) {
      setExplanation('Queue underflow! Cannot dequeue from empty queue.');
      return;
    }
    
    setExplanation('Dequeuing from front...');
    setHighlightedLine(3);
    
    // Mark front for removal
    setQueueData(prev => prev.map((el, i) => ({
      ...el,
      state: i === 0 ? 'dequeued' : el.state
    })));
    await new Promise(r => setTimeout(r, SPEED_MS[speed]));
    
    // Remove element
    setHighlightedLine(4);
    const dequeuedValue = queueData[0].value;
    setQueueData(prev => {
      const newQueue = prev.slice(1);
      if (newQueue.length > 0) {
        newQueue[0].state = 'front';
        if (newQueue.length > 1) {
          newQueue[newQueue.length - 1].state = 'rear';
        }
      }
      return newQueue;
    });
    
    setExplanation(`Dequeued ${dequeuedValue}!`);
    await new Promise(r => setTimeout(r, SPEED_MS[speed] / 2));
    setHighlightedLine(-1);
    setIsPlaying(false);
  }, [queueData, speed]);

  // Execute operation
  const executeOperation = useCallback(async (op: OperationType) => {
    if (isPlaying) return;
    setIsPlaying(true);
    resetState();
    
    const value = parseInt(inputValue) || Math.floor(Math.random() * 100);
    const index = parseInt(inputIndex) || 0;
    
    switch (dataStructure) {
      case 'array':
        switch (op) {
          case 'insert': await arrayInsert(value, index); break;
          case 'delete': await arrayDelete(index); break;
          case 'search': await arraySearch(value); break;
          case 'traverse': await arrayTraverse(); break;
        }
        break;
      case 'linked-list':
        switch (op) {
          case 'insert': await linkedListInsert(value, index); break;
          case 'delete': await linkedListDelete(index); break;
          case 'traverse': await linkedListTraverse(); break;
        }
        break;
      case 'stack':
        switch (op) {
          case 'push': await stackPush(value); break;
          case 'pop': await stackPop(); break;
        }
        break;
      case 'queue':
        switch (op) {
          case 'enqueue': await queueEnqueue(value); break;
          case 'dequeue': await queueDequeue(); break;
        }
        break;
    }
  }, [
    isPlaying, dataStructure, inputValue, inputIndex, resetState,
    arrayInsert, arrayDelete, arraySearch, arrayTraverse,
    linkedListInsert, linkedListDelete, linkedListTraverse,
    stackPush, stackPop, queueEnqueue, queueDequeue
  ]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (animationRef.current) {
        clearTimeout(animationRef.current);
      }
    };
  }, []);

  return {
    // State
    dataStructure,
    operation,
    speed,
    isPlaying,
    isStepMode,
    currentStep,
    arrayData,
    linkedListData,
    stackData,
    queueData,
    highlightedLine,
    explanation,
    inputValue,
    inputIndex,
    
    // Computed
    pseudoCode: getPseudoCode(),
    complexity: getComplexity(),
    
    // Actions
    setDataStructure,
    setOperation,
    setSpeed,
    setIsStepMode,
    setInputValue,
    setInputIndex,
    executeOperation,
    reset,
  };
}
