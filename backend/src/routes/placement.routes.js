import express from 'express';
import { authenticate } from '../middleware/auth.js';
import PlacementProgress from '../models/PlacementProgress.model.js';
import geminiService from '../services/gemini.service.js';

const router = express.Router();

// ==================== DSA CONTENT DATA ====================

// DSA Categories and Topics with visualization data
const dsaCategories = [
  {
    id: 'arrays',
    name: 'Arrays',
    icon: '📊',
    description: 'Foundation of data structures',
    topics: [
      {
        id: 'linear-search',
        name: 'Linear Search',
        difficulty: 'easy',
        timeComplexity: 'O(n)',
        spaceComplexity: 'O(1)',
        description: 'Search through array one element at a time',
        steps: [
          {
            step: 1,
            title: 'Start: Initialize Loop',
            description: 'Begin at index 0. We will check each element sequentially until we find target = 23',
            code: 'let i = 0;\nlet target = 23;',
            visualization: { type: 'array', highlightIndex: 0, pointer: 'i' }
          },
          {
            step: 2,
            title: 'Check Index 0',
            description: 'Compare arr[0] = 2 with target = 23. Not a match, so continue to next element',
            code: 'if (arr[0] === target) return 0;\n// 2 ≠ 23, continue',
            visualization: { type: 'array', compareIndex: 0, pointer: 'i' }
          },
          {
            step: 3,
            title: 'Check Index 1',
            description: 'Move to index 1. Compare arr[1] = 5 with target = 23. Not a match',
            code: 'i++; // i = 1\nif (arr[1] === target) return 1;\n// 5 ≠ 23, continue',
            visualization: { type: 'array', highlightIndex: 1, pointer: 'i', fadeRange: [0, 0] }
          },
          {
            step: 4,
            title: 'Check Index 2',
            description: 'Move to index 2. Compare arr[2] = 8 with target = 23. Still not a match',
            code: 'i++; // i = 2\nif (arr[2] === target) return 2;\n// 8 ≠ 23, continue',
            visualization: { type: 'array', highlightIndex: 2, pointer: 'i', fadeRange: [0, 1] }
          },
          {
            step: 5,
            title: 'Check Index 3',
            description: 'Move to index 3. Compare arr[3] = 12 with target = 23. Keep searching',
            code: 'i++; // i = 3\nif (arr[3] === target) return 3;\n// 12 ≠ 23, continue',
            visualization: { type: 'array', highlightIndex: 3, pointer: 'i', fadeRange: [0, 2] }
          },
          {
            step: 6,
            title: 'Check Index 4',
            description: 'Move to index 4. Compare arr[4] = 16 with target = 23. Not yet found',
            code: 'i++; // i = 4\nif (arr[4] === target) return 4;\n// 16 ≠ 23, continue',
            visualization: { type: 'array', highlightIndex: 4, pointer: 'i', fadeRange: [0, 3] }
          },
          {
            step: 7,
            title: 'Check Index 5 - Found!',
            description: 'Move to index 5. Compare arr[5] = 23 with target = 23. Match found!',
            code: 'i++; // i = 5\nif (arr[5] === target) {\n  return 5; // Found!\n}',
            visualization: { type: 'array', compareIndex: 5, pointer: 'i', fadeRange: [0, 4] }
          },
          {
            step: 8,
            title: 'Success: Return Index',
            description: 'Target found at index 5! Linear search checked 6 elements to find it',
            code: 'return 5; // Target found!',
            visualization: { type: 'array', highlightIndex: 5, found: true, fadeRange: [0, 4] }
          },
          {
            step: 9,
            title: 'Efficiency Note',
            description: 'Linear search took 6 checks. In worst case, would check all n elements. Time complexity: O(n)',
            code: '// Checked: 6 out of 8 elements\n// Worst case: O(n)',
            visualization: { type: 'array', highlightIndex: 5, found: true, result: 'Found in 6 steps' }
          }
        ],
        fullCode: `function linearSearch(arr, target) {
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] === target) {
      return i; // Found at index i
    }
  }
  return -1; // Not found
}`
      },
      {
        id: 'binary-search',
        name: 'Binary Search',
        difficulty: 'medium',
        timeComplexity: 'O(log n)',
        spaceComplexity: 'O(1)',
        description: 'Efficiently search sorted array by halving',
        steps: [
          {
            step: 1,
            title: 'Start: Initialize Pointers',
            description: 'We begin by setting two pointers: left at the start (index 0) and right at the end (index 7) of the array. Target = 23',
            code: 'let left = 0, right = arr.length - 1;\nlet target = 23;',
            visualization: { type: 'array', pointers: [{ name: 'left', index: 0 }, { name: 'right', index: 7 }] }
          },
          {
            step: 2,
            title: 'First Iteration: Calculate Mid',
            description: 'Calculate middle index: mid = floor((0 + 7) / 2) = 3. The middle element is arr[3] = 12',
            code: 'let mid = Math.floor((left + right) / 2);\n// mid = 3',
            visualization: { type: 'array', pointers: [{ name: 'left', index: 0 }, { name: 'mid', index: 3 }, { name: 'right', index: 7 }] }
          },
          {
            step: 3,
            title: 'First Iteration: Compare Mid',
            description: 'Compare arr[mid] = 12 with target = 23. Since 12 < 23, target must be in the right half',
            code: 'if (arr[mid] === target) return mid;\nelse if (arr[mid] < target) ...',
            visualization: { type: 'array', compareIndex: 3, pointers: [{ name: 'mid', index: 3 }] }
          },
          {
            step: 4,
            title: 'First Iteration: Eliminate Left Half',
            description: 'Since 12 < 23, we eliminate indices 0-3 and move left pointer to mid + 1 = 4. Now searching [16, 23, 38, 56]',
            code: 'left = mid + 1; // left = 4',
            visualization: { type: 'array', fadeRange: [0, 3], pointers: [{ name: 'left', index: 4 }, { name: 'right', index: 7 }] }
          },
          {
            step: 5,
            title: 'Second Iteration: Calculate New Mid',
            description: 'New mid = floor((4 + 7) / 2) = 5. The middle element is arr[5] = 23',
            code: 'mid = Math.floor((left + right) / 2);\n// mid = 5',
            visualization: { type: 'array', fadeRange: [0, 3], pointers: [{ name: 'left', index: 4 }, { name: 'mid', index: 5 }, { name: 'right', index: 7 }] }
          },
          {
            step: 6,
            title: 'Second Iteration: Compare Mid',
            description: 'Compare arr[mid] = 23 with target = 23. They match! We found the target!',
            code: 'if (arr[mid] === target) {\n  return mid; // Found at index 5!\n}',
            visualization: { type: 'array', fadeRange: [0, 3], compareIndex: 5, pointers: [{ name: 'mid', index: 5 }] }
          },
          {
            step: 7,
            title: 'Success: Target Found!',
            description: 'Binary search successfully found target 23 at index 5. Only took 2 iterations instead of 6 with linear search!',
            code: 'return 5; // Target found!',
            visualization: { type: 'array', highlightIndex: 5, found: true, fadeRange: [0, 3] }
          },
          {
            step: 8,
            title: 'Efficiency Analysis',
            description: 'Binary search eliminated half the array in each step (8 → 4 → match). Time complexity O(log n) vs O(n) for linear search.',
            code: '// Iterations: log₂(8) = 3 max\n// Actual: 2 iterations',
            visualization: { type: 'array', highlightIndex: 5, found: true, result: 'Found in 2 steps!' }
          }
        ],
        fullCode: `function binarySearch(arr, target) {
  let left = 0;
  let right = arr.length - 1;
  
  while (left <= right) {
    let mid = Math.floor((left + right) / 2);
    
    if (arr[mid] === target) {
      return mid; // Found!
    } else if (arr[mid] > target) {
      right = mid - 1; // Search left half
    } else {
      left = mid + 1; // Search right half
    }
  }
  return -1; // Not found
}`
      },
      {
        id: 'two-pointer',
        name: 'Two Pointer Technique',
        difficulty: 'medium',
        timeComplexity: 'O(n)',
        spaceComplexity: 'O(1)',
        description: 'Use two pointers to solve array problems efficiently',
        steps: [
          {
            step: 1,
            title: 'Initialize Two Pointers',
            description: 'Place left at start, right at end',
            code: 'let left = 0, right = arr.length - 1;',
            visualization: { type: 'array', pointers: [{ name: 'left', index: 0, color: 'blue' }, { name: 'right', index: 7, color: 'green' }] }
          },
          {
            step: 2,
            title: 'Calculate Sum',
            description: 'Add elements at both pointers',
            code: 'let sum = arr[left] + arr[right];',
            visualization: { type: 'array', highlightIndices: [0, 7], operation: 'sum' }
          },
          {
            step: 3,
            title: 'Move Pointers Based on Sum',
            description: 'If sum < target, move left forward. If sum > target, move right backward.',
            code: 'if (sum < target) left++;\nelse if (sum > target) right--;',
            visualization: { type: 'array', pointers: [{ name: 'left', index: 1, color: 'blue' }, { name: 'right', index: 7, color: 'green' }] }
          },
          {
            step: 4,
            title: 'Continue Until Found',
            description: 'Pointers meet when target found or no solution',
            code: 'while (left < right)',
            visualization: { type: 'array', pointers: [{ name: 'left', index: 3, color: 'blue' }, { name: 'right', index: 4, color: 'green' }], found: true }
          }
        ],
        fullCode: `function twoSum(arr, target) {
  let left = 0;
  let right = arr.length - 1;
  
  while (left < right) {
    let sum = arr[left] + arr[right];
    
    if (sum === target) {
      return [left, right]; // Found pair!
    } else if (sum < target) {
      left++; // Need larger sum
    } else {
      right--; // Need smaller sum
    }
  }
  return []; // No pair found
}`
      },
      {
        id: 'sliding-window',
        name: 'Sliding Window',
        difficulty: 'medium',
        timeComplexity: 'O(n)',
        spaceComplexity: 'O(1)',
        description: 'Maintain a window that slides through array',
        steps: [
          {
            step: 1,
            title: 'Initialize Window',
            description: 'Create initial window of size k',
            code: 'let windowSum = 0;\nfor (let i = 0; i < k; i++) windowSum += arr[i];',
            visualization: { type: 'array', windowRange: [0, 2], highlightIndices: [0, 1, 2] }
          },
          {
            step: 2,
            title: 'Store Initial Result',
            description: 'Save the first window sum as initial max',
            code: 'let maxSum = windowSum;',
            visualization: { type: 'array', windowRange: [0, 2], result: 'maxSum = 15' }
          },
          {
            step: 3,
            title: 'Slide Window Right',
            description: 'Add next element, remove first element',
            code: 'windowSum = windowSum - arr[i-k] + arr[i];',
            visualization: { type: 'array', windowRange: [1, 3], removeIndex: 0, addIndex: 3 }
          },
          {
            step: 4,
            title: 'Update Maximum',
            description: 'Compare and store if new sum is larger',
            code: 'maxSum = Math.max(maxSum, windowSum);',
            visualization: { type: 'array', windowRange: [1, 3], result: 'maxSum = 18' }
          },
          {
            step: 5,
            title: 'Continue Sliding',
            description: 'Repeat until window reaches end',
            code: 'for (let i = k; i < arr.length; i++)',
            visualization: { type: 'array', windowRange: [5, 7], result: 'maxSum = 21', final: true }
          }
        ],
        fullCode: `function maxSubarraySum(arr, k) {
  let windowSum = 0;
  
  // Calculate first window sum
  for (let i = 0; i < k; i++) {
    windowSum += arr[i];
  }
  
  let maxSum = windowSum;
  
  // Slide the window
  for (let i = k; i < arr.length; i++) {
    windowSum = windowSum - arr[i - k] + arr[i];
    maxSum = Math.max(maxSum, windowSum);
  }
  
  return maxSum;
}`
      }
    ]
  },
  {
    id: 'sorting',
    name: 'Sorting Algorithms',
    icon: '🔄',
    description: 'Essential sorting techniques',
    topics: [
      {
        id: 'bubble-sort',
        name: 'Bubble Sort',
        difficulty: 'easy',
        timeComplexity: 'O(n²)',
        spaceComplexity: 'O(1)',
        description: 'Repeatedly swap adjacent elements if in wrong order',
        steps: [
          {
            step: 1,
            title: 'Start: First Pass - Compare 64 & 34',
            description: 'Begin first pass through array [64,34,25,12,22,11,90]. Compare adjacent elements arr[0]=64 and arr[1]=34',
            code: 'for (let j = 0; j < n-1; j++)\n  if (arr[0] > arr[1]) // 64 > 34',
            visualization: { type: 'array', compareIndices: [0, 1] }
          },
          {
            step: 2,
            title: 'Swap 64 & 34',
            description: 'Since 64 > 34, swap them. Array becomes [34,64,25,12,22,11,90]',
            code: '[arr[0], arr[1]] = [arr[1], arr[0]];\n// [34, 64, 25, 12, 22, 11, 90]',
            visualization: { type: 'array', swapIndices: [0, 1] }
          },
          {
            step: 3,
            title: 'Compare 64 & 25',
            description: 'Move to next pair. Compare arr[1]=64 and arr[2]=25. 64 > 25, so will swap',
            code: 'if (arr[1] > arr[2]) // 64 > 25',
            visualization: { type: 'array', compareIndices: [1, 2] }
          },
          {
            step: 4,
            title: 'Swap 64 & 25',
            description: 'Swap 64 and 25. Array: [34,25,64,12,22,11,90]',
            code: '[arr[1], arr[2]] = [arr[2], arr[1]];\n// [34, 25, 64, 12, 22, 11, 90]',
            visualization: { type: 'array', swapIndices: [1, 2] }
          },
          {
            step: 5,
            title: 'Continue: Compare 64 & 12',
            description: 'Compare arr[2]=64 and arr[3]=12. Will swap again',
            code: 'if (arr[2] > arr[3]) // 64 > 12',
            visualization: { type: 'array', compareIndices: [2, 3] }
          },
          {
            step: 6,
            title: 'Keep Bubbling: 64 Moving Right',
            description: 'After more swaps, 64 continues bubbling: [34,25,12,22,11,64,90]. Notice 64 moving toward end',
            code: '// Multiple swaps...\n// [34, 25, 12, 22, 11, 64, 90]',
            visualization: { type: 'array', highlightIndex: 5, compareIndices: [5, 6] }
          },
          {
            step: 7,
            title: 'First Pass Complete: 90 in Position',
            description: 'After first pass, largest element (90) has bubbled to the end. It is now in correct position',
            code: '// End of pass 1\n// [34, 25, 12, 22, 11, 64, 90]',
            visualization: { type: 'array', sortedIndices: [6] }
          },
          {
            step: 8,
            title: 'Second Pass: 64 Reaches Position',
            description: 'Start second pass. Smaller elements bubble left, 64 reaches its final position',
            code: '// After pass 2\n// [25, 12, 22, 11, 34, 64, 90]',
            visualization: { type: 'array', sortedIndices: [5, 6] }
          },
          {
            step: 9,
            title: 'Multiple Passes Continue',
            description: 'Each pass places one more element in correct position. Array becoming more sorted',
            code: '// After pass 3\n// [12, 22, 11, 25, 34, 64, 90]',
            visualization: { type: 'array', sortedIndices: [4, 5, 6] }
          },
          {
            step: 10,
            title: 'Nearly Complete',
            description: 'After more passes: [11,12,22,25,34,64,90]. Only a few elements left to sort',
            code: '// After pass 5\n// [11, 12, 22, 25, 34, 64, 90]',
            visualization: { type: 'array', sortedIndices: [2, 3, 4, 5, 6] }
          },
          {
            step: 11,
            title: 'Fully Sorted!',
            description: 'All elements in correct position: [11,12,22,25,34,64,90]. Bubble sort complete!',
            code: 'return arr;\n// [11, 12, 22, 25, 34, 64, 90]',
            visualization: { type: 'array', sortedIndices: [0, 1, 2, 3, 4, 5, 6], final: true, result: 'Sorted!' }
          }
        ],
        fullCode: `function bubbleSort(arr) {
  const n = arr.length;
  
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < n - i - 1; j++) {
      if (arr[j] > arr[j + 1]) {
        // Swap elements
        [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
      }
    }
  }
  
  return arr;
}`
      },
      {
        id: 'selection-sort',
        name: 'Selection Sort',
        difficulty: 'easy',
        timeComplexity: 'O(n²)',
        spaceComplexity: 'O(1)',
        description: 'Find minimum and place at beginning',
        steps: [
          {
            step: 1,
            title: 'Assume First is Minimum',
            description: 'Start with first element as minimum',
            code: 'let minIndex = i;',
            visualization: { type: 'array', minIndex: 0, currentIndex: 0 }
          },
          {
            step: 2,
            title: 'Search for Smaller',
            description: 'Scan rest of array for smaller element',
            code: 'if (arr[j] < arr[minIndex]) minIndex = j;',
            visualization: { type: 'array', minIndex: 3, scanRange: [1, 7] }
          },
          {
            step: 3,
            title: 'Swap Minimum to Front',
            description: 'Place found minimum at current position',
            code: '[arr[i], arr[minIndex]] = [arr[minIndex], arr[i]];',
            visualization: { type: 'array', swapIndices: [0, 3] }
          },
          {
            step: 4,
            title: 'Move to Next Position',
            description: 'First element now sorted, continue with rest',
            code: 'i++;',
            visualization: { type: 'array', sortedIndices: [0], currentIndex: 1 }
          },
          {
            step: 5,
            title: 'Complete Sorting',
            description: 'Repeat until all elements sorted',
            code: 'for (let i = 0; i < n - 1; i++)',
            visualization: { type: 'array', sortedIndices: [0, 1, 2, 3, 4, 5, 6, 7], final: true }
          }
        ],
        fullCode: `function selectionSort(arr) {
  const n = arr.length;
  
  for (let i = 0; i < n - 1; i++) {
    let minIndex = i;
    
    // Find minimum in unsorted portion
    for (let j = i + 1; j < n; j++) {
      if (arr[j] < arr[minIndex]) {
        minIndex = j;
      }
    }
    
    // Swap minimum to current position
    if (minIndex !== i) {
      [arr[i], arr[minIndex]] = [arr[minIndex], arr[i]];
    }
  }
  
  return arr;
}`
      },
      {
        id: 'insertion-sort',
        name: 'Insertion Sort',
        difficulty: 'easy',
        timeComplexity: 'O(n²)',
        spaceComplexity: 'O(1)',
        description: 'Build sorted array one element at a time',
        steps: [
          {
            step: 1,
            title: 'Pick Element to Insert',
            description: 'Take next unsorted element as key',
            code: 'let key = arr[i];',
            visualization: { type: 'array', keyIndex: 1, sortedRange: [0, 0] }
          },
          {
            step: 2,
            title: 'Compare with Sorted',
            description: 'Compare key with sorted elements from right',
            code: 'while (j >= 0 && arr[j] > key)',
            visualization: { type: 'array', keyIndex: 1, compareIndex: 0 }
          },
          {
            step: 3,
            title: 'Shift Larger Elements',
            description: 'Move larger elements one position right',
            code: 'arr[j + 1] = arr[j]; j--;',
            visualization: { type: 'array', shiftIndex: 0, shiftDirection: 'right' }
          },
          {
            step: 4,
            title: 'Insert Key',
            description: 'Place key in correct position',
            code: 'arr[j + 1] = key;',
            visualization: { type: 'array', insertIndex: 0, sortedRange: [0, 1] }
          },
          {
            step: 5,
            title: 'Continue Building',
            description: 'Repeat for all remaining elements',
            code: 'for (let i = 1; i < arr.length; i++)',
            visualization: { type: 'array', sortedRange: [0, 7], final: true }
          }
        ],
        fullCode: `function insertionSort(arr) {
  for (let i = 1; i < arr.length; i++) {
    let key = arr[i];
    let j = i - 1;
    
    // Shift elements greater than key
    while (j >= 0 && arr[j] > key) {
      arr[j + 1] = arr[j];
      j--;
    }
    
    // Insert key at correct position
    arr[j + 1] = key;
  }
  
  return arr;
}`
      }
    ]
  },
  {
    id: 'linked-list',
    name: 'Linked List',
    icon: '🔗',
    description: 'Dynamic linear data structure',
    topics: [
      {
        id: 'traversal',
        name: 'Linked List Traversal',
        difficulty: 'easy',
        timeComplexity: 'O(n)',
        spaceComplexity: 'O(1)',
        description: 'Visit each node from head to tail',
        steps: [
          {
            step: 1,
            title: 'Start at Head',
            description: 'Begin traversal from head node',
            code: 'let current = head;',
            visualization: { type: 'linkedlist', currentNode: 0 }
          },
          {
            step: 2,
            title: 'Process Current Node',
            description: 'Access or print current node data',
            code: 'console.log(current.data);',
            visualization: { type: 'linkedlist', currentNode: 0, action: 'process' }
          },
          {
            step: 3,
            title: 'Move to Next',
            description: 'Follow the next pointer',
            code: 'current = current.next;',
            visualization: { type: 'linkedlist', currentNode: 1, arrow: true }
          },
          {
            step: 4,
            title: 'Continue Until Null',
            description: 'Repeat until reaching null (end)',
            code: 'while (current !== null)',
            visualization: { type: 'linkedlist', currentNode: 4, reachedEnd: true }
          }
        ],
        fullCode: `function traverse(head) {
  let current = head;
  
  while (current !== null) {
    console.log(current.data);
    current = current.next;
  }
}`
      },
      {
        id: 'reverse',
        name: 'Reverse Linked List',
        difficulty: 'medium',
        timeComplexity: 'O(n)',
        spaceComplexity: 'O(1)',
        description: 'Reverse the direction of all pointers',
        steps: [
          {
            step: 1,
            title: 'Initialize Three Pointers',
            description: 'prev = null, current = head, next = null',
            code: 'let prev = null, current = head, next = null;',
            visualization: { type: 'linkedlist', pointers: { prev: null, current: 0, next: null } }
          },
          {
            step: 2,
            title: 'Save Next Node',
            description: 'Store next before breaking link',
            code: 'next = current.next;',
            visualization: { type: 'linkedlist', pointers: { prev: null, current: 0, next: 1 } }
          },
          {
            step: 3,
            title: 'Reverse Pointer',
            description: 'Point current to previous',
            code: 'current.next = prev;',
            visualization: { type: 'linkedlist', reversedLink: [0], pointers: { prev: null, current: 0 } }
          },
          {
            step: 4,
            title: 'Move Pointers Forward',
            description: 'Shift prev and current for next iteration',
            code: 'prev = current; current = next;',
            visualization: { type: 'linkedlist', pointers: { prev: 0, current: 1, next: 2 } }
          },
          {
            step: 5,
            title: 'Complete Reversal',
            description: 'Return prev as new head',
            code: 'return prev;',
            visualization: { type: 'linkedlist', reversed: true, newHead: 4 }
          }
        ],
        fullCode: `function reverseList(head) {
  let prev = null;
  let current = head;
  let next = null;
  
  while (current !== null) {
    next = current.next;    // Save next
    current.next = prev;    // Reverse link
    prev = current;         // Move prev forward
    current = next;         // Move current forward
  }
  
  return prev; // New head
}`
      }
    ]
  },
  {
    id: 'stack-queue',
    name: 'Stack & Queue',
    icon: '📚',
    description: 'LIFO and FIFO data structures',
    topics: [
      {
        id: 'stack-operations',
        name: 'Stack Operations',
        difficulty: 'easy',
        timeComplexity: 'O(1)',
        spaceComplexity: 'O(n)',
        description: 'Last-In-First-Out operations',
        steps: [
          {
            step: 1,
            title: 'Push Element',
            description: 'Add element to top of stack',
            code: 'stack.push(element);',
            visualization: { type: 'stack', operation: 'push', element: 5 }
          },
          {
            step: 2,
            title: 'Peek Top',
            description: 'View top element without removing',
            code: 'let top = stack[stack.length - 1];',
            visualization: { type: 'stack', operation: 'peek' }
          },
          {
            step: 3,
            title: 'Pop Element',
            description: 'Remove and return top element',
            code: 'let removed = stack.pop();',
            visualization: { type: 'stack', operation: 'pop' }
          },
          {
            step: 4,
            title: 'Check Empty',
            description: 'Verify if stack has no elements',
            code: 'let isEmpty = stack.length === 0;',
            visualization: { type: 'stack', operation: 'isEmpty' }
          }
        ],
        fullCode: `class Stack {
  constructor() {
    this.items = [];
  }
  
  push(element) {
    this.items.push(element);
  }
  
  pop() {
    if (this.isEmpty()) return null;
    return this.items.pop();
  }
  
  peek() {
    if (this.isEmpty()) return null;
    return this.items[this.items.length - 1];
  }
  
  isEmpty() {
    return this.items.length === 0;
  }
}`
      }
    ]
  },
  {
    id: 'trees',
    name: 'Trees',
    icon: '🌳',
    description: 'Hierarchical data structures',
    topics: [
      {
        id: 'binary-tree-traversal',
        name: 'Binary Tree Traversals',
        difficulty: 'medium',
        timeComplexity: 'O(n)',
        spaceComplexity: 'O(h)',
        description: 'Inorder, Preorder, Postorder traversals',
        steps: [
          {
            step: 1,
            title: 'Inorder: Left First',
            description: 'Go to leftmost node first',
            code: 'inorder(node.left);',
            visualization: { type: 'tree', traversal: 'inorder', currentNode: 'left' }
          },
          {
            step: 2,
            title: 'Inorder: Visit Root',
            description: 'Process current node',
            code: 'console.log(node.value);',
            visualization: { type: 'tree', traversal: 'inorder', currentNode: 'root', visited: ['left'] }
          },
          {
            step: 3,
            title: 'Inorder: Right Last',
            description: 'Finally visit right subtree',
            code: 'inorder(node.right);',
            visualization: { type: 'tree', traversal: 'inorder', currentNode: 'right', visited: ['left', 'root'] }
          },
          {
            step: 4,
            title: 'Result: Sorted Order',
            description: 'For BST, inorder gives sorted sequence',
            code: '// Result: 1, 2, 3, 4, 5, 6, 7',
            visualization: { type: 'tree', traversal: 'inorder', result: [1, 2, 3, 4, 5, 6, 7] }
          }
        ],
        fullCode: `// Inorder: Left -> Root -> Right
function inorder(node) {
  if (node === null) return;
  inorder(node.left);
  console.log(node.value);
  inorder(node.right);
}

// Preorder: Root -> Left -> Right
function preorder(node) {
  if (node === null) return;
  console.log(node.value);
  preorder(node.left);
  preorder(node.right);
}

// Postorder: Left -> Right -> Root
function postorder(node) {
  if (node === null) return;
  postorder(node.left);
  postorder(node.right);
  console.log(node.value);
}`
      }
    ]
  }
];

// ==================== APTITUDE CONTENT DATA ====================

const aptitudeCategories = [
  {
    id: 'quantitative',
    name: 'Quantitative Aptitude',
    icon: '🔢',
    subcategories: [
      {
        id: 'time-work',
        name: 'Time and Work',
        questions: [
          {
            id: 'tw1',
            question: 'A can do a piece of work in 10 days and B can do it in 15 days. In how many days will they complete the work together?',
            options: ['5 days', '6 days', '7 days', '8 days'],
            correctAnswer: 1,
            explanation: "A's work per day = 1/10, B's work per day = 1/15. Together = 1/10 + 1/15 = 3/30 + 2/30 = 5/30 = 1/6. So 6 days.",
            shortcutMethod: "LCM Method: LCM(10,15)=30. A does 3 units/day, B does 2 units/day. Together 5 units/day. 30÷5=6 days."
          },
          {
            id: 'tw2',
            question: 'If 6 men can complete a work in 8 days, how many days will 4 men take?',
            options: ['10 days', '12 days', '14 days', '16 days'],
            correctAnswer: 1,
            explanation: 'Using formula: Men × Days = Constant. So 6 × 8 = 4 × x, therefore x = 48/4 = 12 days.',
            shortcutMethod: 'Inverse proportion: Less men = more days. 6×8 = 4×x → x = 12'
          },
          {
            id: 'tw3',
            question: 'A alone can finish a job in 12 days. B alone can finish it in 18 days. If they work together for 4 days, what fraction is left?',
            options: ['1/3', '4/9', '5/9', '2/3'],
            correctAnswer: 2,
            explanation: "Together per day = 1/12 + 1/18 = 5/36. In 4 days = 20/36 = 5/9 completed. Left = 1 - 5/9 = 4/9.",
            shortcutMethod: "LCM(12,18)=36. A:3 units/day, B:2 units/day. Together 5/day × 4 days = 20. Left = 36-20 = 16/36 = 4/9"
          }
        ]
      },
      {
        id: 'percentages',
        name: 'Percentages',
        questions: [
          {
            id: 'pct1',
            question: 'If a number is increased by 20% and then decreased by 20%, the net change is:',
            options: ['No change', '4% decrease', '4% increase', '2% decrease'],
            correctAnswer: 1,
            explanation: 'Let number = 100. After 20% increase = 120. After 20% decrease = 120 × 0.8 = 96. Net change = 4% decrease.',
            shortcutMethod: 'Successive % formula: Net = a + b + (ab/100) = 20 - 20 - 400/100 = -4%'
          },
          {
            id: 'pct2',
            question: 'A shopkeeper marks his goods 30% above cost price and gives 10% discount. His profit % is:',
            options: ['17%', '18%', '20%', '15%'],
            correctAnswer: 0,
            explanation: 'Let CP = 100. MP = 130. SP = 130 × 0.9 = 117. Profit = 17%.',
            shortcutMethod: 'Net = 30 - 10 - (30×10)/100 = 30 - 10 - 3 = 17%'
          },
          {
            id: 'pct3',
            question: 'If the price of sugar increases by 25%, by what percent must a family reduce consumption to maintain the same expenditure?',
            options: ['25%', '20%', '15%', '30%'],
            correctAnswer: 1,
            explanation: 'Reduction = (increase% × 100)/(100 + increase%) = (25 × 100)/125 = 20%',
            shortcutMethod: 'Use formula: r/(100+r) × 100 = 25/125 × 100 = 20%'
          }
        ]
      },
      {
        id: 'profit-loss',
        name: 'Profit and Loss',
        questions: [
          {
            id: 'pl1',
            question: 'A man buys an article for ₹800 and sells it for ₹1000. What is his profit percentage?',
            options: ['20%', '25%', '30%', '15%'],
            correctAnswer: 1,
            explanation: 'Profit = 1000 - 800 = 200. Profit% = (200/800) × 100 = 25%',
            shortcutMethod: 'Quick: Profit/CP × 100 = 200/800 × 100 = 25%'
          },
          {
            id: 'pl2',
            question: 'By selling an article at ₹900, a man loses 10%. At what price should he sell to gain 10%?',
            options: ['₹1000', '₹1100', '₹1200', '₹990'],
            correctAnswer: 1,
            explanation: 'SP = 900 at 10% loss means CP = 900/0.9 = 1000. For 10% profit, SP = 1000 × 1.1 = 1100',
            shortcutMethod: 'Required SP = Given SP × (100+gain%)/(100-loss%) = 900 × 110/90 = 1100'
          }
        ]
      },
      {
        id: 'speed-distance',
        name: 'Speed, Distance & Time',
        questions: [
          {
            id: 'sd1',
            question: 'A train 300m long passes a pole in 15 seconds. What is its speed in km/hr?',
            options: ['72 km/hr', '60 km/hr', '80 km/hr', '54 km/hr'],
            correctAnswer: 0,
            explanation: 'Speed = Distance/Time = 300/15 = 20 m/s. In km/hr = 20 × 18/5 = 72 km/hr',
            shortcutMethod: 'm/s to km/hr: multiply by 18/5. So 20 × 18/5 = 72 km/hr'
          },
          {
            id: 'sd2',
            question: 'Two trains running in same direction at 50 km/hr and 30 km/hr. A man in slower train observes the faster train pass in 15 seconds. Length of faster train?',
            options: ['83.33m', '100m', '75m', '90m'],
            correctAnswer: 0,
            explanation: 'Relative speed = 50-30 = 20 km/hr = 50/9 m/s. Length = Speed × Time = 50/9 × 15 = 83.33m',
            shortcutMethod: 'Same direction: subtract speeds. 20 km/hr = 20×5/18 m/s. Length = (50/9)×15 = 83.33m'
          }
        ]
      }
    ]
  },
  {
    id: 'logical',
    name: 'Logical Reasoning',
    icon: '🧠',
    subcategories: [
      {
        id: 'number-series',
        name: 'Number Series',
        questions: [
          {
            id: 'ns1',
            question: 'Find the next number: 2, 6, 12, 20, 30, ?',
            options: ['40', '42', '44', '46'],
            correctAnswer: 1,
            explanation: 'Pattern: differences are 4, 6, 8, 10, 12. Next = 30 + 12 = 42',
            shortcutMethod: 'Second difference is constant (2). So pattern is n(n+1): 1×2, 2×3, 3×4..., 6×7=42'
          },
          {
            id: 'ns2',
            question: 'Complete the series: 1, 4, 9, 16, 25, ?',
            options: ['30', '36', '49', '35'],
            correctAnswer: 1,
            explanation: 'Pattern: Perfect squares. 1², 2², 3², 4², 5², 6² = 36',
            shortcutMethod: 'Square series: n². Next = 6² = 36'
          },
          {
            id: 'ns3',
            question: 'Find the missing: 3, 9, 27, 81, ?',
            options: ['162', '243', '324', '216'],
            correctAnswer: 1,
            explanation: 'Pattern: Each number × 3. 81 × 3 = 243',
            shortcutMethod: 'Geometric progression: ratio = 3. Next = 81 × 3 = 243'
          }
        ]
      },
      {
        id: 'coding-decoding',
        name: 'Coding-Decoding',
        questions: [
          {
            id: 'cd1',
            question: 'If COMPUTER is coded as RFUVQNPC, how is PRINTER coded?',
            options: ['QSJOUFS', 'SFUOJSQ', 'QSJOFSV', 'QSJOUVF'],
            correctAnswer: 0,
            explanation: 'Pattern: Each letter +1 and reversed. P→Q, R→S, I→J, N→O, T→U, E→F, R→S',
            shortcutMethod: 'Add 1 to each letter: P+1=Q, R+1=S, I+1=J...'
          },
          {
            id: 'cd2',
            question: 'In a code, MANGO is written as OCPIQ. How is APPLE written?',
            options: ['CRRNG', 'CRRNH', 'DRRNG', 'CRRNF'],
            correctAnswer: 0,
            explanation: 'Each letter +2. A+2=C, P+2=R, P+2=R, L+2=N, E+2=G',
            shortcutMethod: 'Simple shift cipher: +2. A→C, P→R, P→R, L→N, E→G'
          }
        ]
      },
      {
        id: 'blood-relations',
        name: 'Blood Relations',
        questions: [
          {
            id: 'br1',
            question: 'Pointing to a photograph, Raj said, "She is the daughter of my grandfather\'s only son." How is the girl related to Raj?',
            options: ['Sister', 'Cousin', 'Aunt', 'Mother'],
            correctAnswer: 0,
            explanation: "Grandfather's only son = Raj's father. Father's daughter = Raj's sister.",
            shortcutMethod: 'Trace: Grandfather → only son (father) → daughter = Sister'
          },
          {
            id: 'br2',
            question: 'A is B\'s sister. C is B\'s mother. D is C\'s father. E is D\'s mother. How is A related to D?',
            options: ['Grandmother', 'Granddaughter', 'Daughter', 'Grandfather'],
            correctAnswer: 1,
            explanation: 'D is grandfather of B. A is sister of B. So A is also granddaughter of D.',
            shortcutMethod: 'E→D→C→B←A. D is maternal grandfather, A is granddaughter.'
          }
        ]
      }
    ]
  },
  {
    id: 'verbal',
    name: 'Verbal Ability',
    icon: '📝',
    subcategories: [
      {
        id: 'synonyms',
        name: 'Synonyms',
        questions: [
          {
            id: 'syn1',
            question: 'Choose the synonym of ABUNDANT:',
            options: ['Scarce', 'Plentiful', 'Rare', 'Limited'],
            correctAnswer: 1,
            explanation: 'Abundant means existing in large quantities; plentiful.',
            shortcutMethod: 'Abundant = A lot = Plentiful'
          },
          {
            id: 'syn2',
            question: 'Choose the synonym of ELOQUENT:',
            options: ['Silent', 'Articulate', 'Quiet', 'Reserved'],
            correctAnswer: 1,
            explanation: 'Eloquent means fluent or persuasive in speaking; articulate.',
            shortcutMethod: 'Eloquent speaker = Good at speaking = Articulate'
          }
        ]
      },
      {
        id: 'antonyms',
        name: 'Antonyms',
        questions: [
          {
            id: 'ant1',
            question: 'Choose the antonym of BENEVOLENT:',
            options: ['Kind', 'Generous', 'Malevolent', 'Charitable'],
            correctAnswer: 2,
            explanation: 'Benevolent means well-meaning and kindly. Malevolent means wishing evil.',
            shortcutMethod: 'Bene = Good, Male = Bad. Opposite of benevolent = malevolent'
          },
          {
            id: 'ant2',
            question: 'Choose the antonym of VERBOSE:',
            options: ['Wordy', 'Concise', 'Lengthy', 'Elaborate'],
            correctAnswer: 1,
            explanation: 'Verbose means using more words than needed. Concise means brief and to the point.',
            shortcutMethod: 'Verbose = Too many words. Opposite = Concise (few words)'
          }
        ]
      }
    ]
  }
];

// ==================== API ROUTES ====================

/**
 * Get all DSA categories and topics
 */
router.get('/dsa/categories', authenticate, async (req, res) => {
  try {
    res.json({
      success: true,
      data: dsaCategories.map(cat => ({
        id: cat.id,
        name: cat.name,
        icon: cat.icon,
        description: cat.description,
        topicsCount: cat.topics.length,
        topics: cat.topics.map(t => ({
          id: t.id,
          name: t.name,
          difficulty: t.difficulty,
          timeComplexity: t.timeComplexity
        }))
      }))
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * Get specific DSA topic with visualization data
 */
router.get('/dsa/topic/:categoryId/:topicId', authenticate, async (req, res) => {
  try {
    const { categoryId, topicId } = req.params;
    
    const category = dsaCategories.find(c => c.id === categoryId);
    if (!category) {
      return res.status(404).json({ success: false, error: 'Category not found' });
    }
    
    const topic = category.topics.find(t => t.id === topicId);
    if (!topic) {
      return res.status(404).json({ success: false, error: 'Topic not found' });
    }
    
    res.json({
      success: true,
      data: {
        ...topic,
        category: category.name,
        categoryId: category.id
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * Save DSA learning progress
 */
router.post('/dsa/progress', authenticate, async (req, res) => {
  try {
    const { topicId, topicName, category, mode, timeSpent, stepsCompleted, totalSteps } = req.body;
    
    const progress = await PlacementProgress.updateDSAProgress(req.user.userId, {
      topicId,
      topicName,
      category,
      mode,
      timeSpent,
      stepsCompleted,
      totalSteps
    });
    
    res.json({
      success: true,
      data: {
        dsaOverallScore: progress.dsaOverallScore,
        dsaTopicsCompleted: progress.dsaTopicsCompleted,
        currentStreak: progress.currentStreak
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * Get all aptitude categories
 */
router.get('/aptitude/categories', authenticate, async (req, res) => {
  try {
    res.json({
      success: true,
      data: aptitudeCategories.map(cat => ({
        id: cat.id,
        name: cat.name,
        icon: cat.icon,
        subcategories: cat.subcategories.map(sub => ({
          id: sub.id,
          name: sub.name,
          questionsCount: sub.questions.length
        }))
      }))
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * Generate aptitude test
 */
router.post('/aptitude/generate-test', authenticate, async (req, res) => {
  try {
    const { categoryId, subcategoryId, questionCount = 10 } = req.body;
    
    const category = aptitudeCategories.find(c => c.id === categoryId);
    if (!category) {
      return res.status(404).json({ success: false, error: 'Category not found' });
    }
    
    let questions = [];
    
    if (subcategoryId) {
      const subcategory = category.subcategories.find(s => s.id === subcategoryId);
      if (subcategory) {
        questions = [...subcategory.questions];
      }
    } else {
      // Get questions from all subcategories
      category.subcategories.forEach(sub => {
        questions.push(...sub.questions);
      });
    }
    
    // Shuffle and limit
    questions = questions.sort(() => Math.random() - 0.5).slice(0, questionCount);
    
    // Remove correct answers for client
    const clientQuestions = questions.map(q => ({
      id: q.id,
      question: q.question,
      options: q.options
    }));
    
    res.json({
      success: true,
      data: {
        testId: `test_${Date.now()}`,
        category: category.name,
        subcategory: subcategoryId || 'Mixed',
        questions: clientQuestions,
        totalQuestions: clientQuestions.length,
        timeLimit: questionCount * 90 // 90 seconds per question
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * Submit aptitude test
 */
router.post('/aptitude/submit-test', authenticate, async (req, res) => {
  try {
    const { categoryId, subcategoryId, answers, totalTimeSpent } = req.body;
    
    const category = aptitudeCategories.find(c => c.id === categoryId);
    if (!category) {
      return res.status(404).json({ success: false, error: 'Category not found' });
    }
    
    // Get all questions to check answers
    let allQuestions = [];
    if (subcategoryId) {
      const subcategory = category.subcategories.find(s => s.id === subcategoryId);
      if (subcategory) allQuestions = subcategory.questions;
    } else {
      category.subcategories.forEach(sub => {
        allQuestions.push(...sub.questions);
      });
    }
    
    // Grade answers
    const gradedAnswers = answers.map(ans => {
      const question = allQuestions.find(q => q.id === ans.questionId);
      if (!question) return null;
      
      return {
        questionId: ans.questionId,
        question: question.question,
        options: question.options,
        correctAnswer: question.correctAnswer,
        userAnswer: ans.answer,
        isCorrect: ans.answer === question.correctAnswer,
        timeSpent: ans.timeSpent || 0,
        explanation: question.explanation,
        shortcutMethod: question.shortcutMethod
      };
    }).filter(Boolean);
    
    // Save to database
    const result = await PlacementProgress.submitAptitudeTest(req.user.userId, {
      category: category.name,
      subcategory: subcategoryId || 'Mixed',
      answers: gradedAnswers,
      totalTimeSpent
    });
    
    res.json({
      success: true,
      data: {
        ...result,
        answers: gradedAnswers
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * Get user's placement progress
 */
router.get('/progress', authenticate, async (req, res) => {
  try {
    const progress = await PlacementProgress.getOrCreateProgress(req.user.userId);
    
    res.json({
      success: true,
      data: {
        dsaOverallScore: progress.dsaOverallScore,
        dsaTopicsCompleted: progress.dsaTopicsCompleted,
        dsaTotalPracticeTime: progress.dsaTotalPracticeTime,
        dsaProgress: progress.dsaProgress,
        
        aptitudeOverallScore: progress.aptitudeOverallScore,
        aptitudeTestsTaken: progress.aptitudeTestsTaken,
        aptitudeProgress: progress.aptitudeProgress,
        
        interviewReadinessScore: progress.interviewReadinessScore,
        currentStreak: progress.currentStreak,
        longestStreak: progress.longestStreak,
        
        weakDSATopics: progress.weakDSATopics,
        weakAptitudeCategories: progress.weakAptitudeCategories,
        
        recentTests: progress.aptitudeTests.slice(-5).reverse()
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * Get DSA topic progress for user
 */
router.get('/dsa/user-progress', authenticate, async (req, res) => {
  try {
    const progress = await PlacementProgress.getOrCreateProgress(req.user.userId);
    
    // Map user progress to all topics
    const topicsWithProgress = dsaCategories.map(cat => ({
      id: cat.id,
      name: cat.name,
      icon: cat.icon,
      topics: cat.topics.map(topic => {
        const userProgress = progress.dsaProgress.find(p => p.topicId === topic.id);
        return {
          id: topic.id,
          name: topic.name,
          difficulty: topic.difficulty,
          masteryLevel: userProgress?.masteryLevel || 'not-started',
          conceptClarity: userProgress?.conceptClarity || 0,
          visualLearnsCompleted: userProgress?.visualLearnsCompleted || 0,
          lastPracticed: userProgress?.lastPracticed || null
        };
      })
    }));
    
    res.json({
      success: true,
      data: topicsWithProgress
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
