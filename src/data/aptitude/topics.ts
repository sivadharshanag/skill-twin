import { Topic } from '@/types/aptitude';

export const topics: Topic[] = [
  {
    id: 'time-work',
    name: 'Time & Work',
    icon: '⚒️',
    description: 'Workers, efficiency, and combined work problems',
    problems: [
      { id: 'single-worker', name: 'Single Worker', description: 'One person completing a task' },
      { id: 'two-workers', name: 'Two Workers', description: 'Two people working together' },
      { id: 'three-workers', name: 'Three Workers', description: 'Multiple workers with different efficiencies' },
      { id: 'work-wages', name: 'Work & Wages', description: 'Payment based on work done' },
    ],
  },
  {
    id: 'time-speed-distance',
    name: 'Time, Speed & Distance',
    icon: '🚗',
    description: 'Motion, trains, and relative speed problems',
    problems: [
      { id: 'basic-motion', name: 'Basic Motion', description: 'Simple distance = speed × time' },
      { id: 'train-crossing', name: 'Train Crossing', description: 'Trains crossing poles, platforms, or each other' },
      { id: 'relative-speed', name: 'Relative Speed', description: 'Objects moving towards or away from each other' },
      { id: 'average-speed', name: 'Average Speed', description: 'Average speed over multiple trips' },
    ],
  },
  {
    id: 'percentages',
    name: 'Percentages',
    icon: '%',
    description: 'Percentage increase, decrease, and successive changes',
    problems: [
      { id: 'basic-percentage', name: 'Basic Percentage', description: 'Finding percentage of a number' },
      { id: 'percentage-change', name: 'Percentage Change', description: 'Increase or decrease by percentage' },
      { id: 'successive-change', name: 'Successive Change', description: 'Multiple percentage changes' },
      { id: 'percentage-comparison', name: 'Comparison', description: 'Comparing values using percentages' },
    ],
  },
  {
    id: 'profit-loss',
    name: 'Profit & Loss',
    icon: '💰',
    description: 'Cost price, selling price, and margin calculations',
    problems: [
      { id: 'basic-profit', name: 'Basic Profit/Loss', description: 'Simple profit or loss calculation' },
      { id: 'markup-discount', name: 'Markup & Discount', description: 'Marked price and discount problems' },
      { id: 'successive-discount', name: 'Successive Discounts', description: 'Multiple discounts applied' },
      { id: 'false-weight', name: 'Dishonest Dealer', description: 'False weights and measures' },
    ],
  },
  {
    id: 'ratios-proportions',
    name: 'Ratios & Proportions',
    icon: '⚖️',
    description: 'Dividing quantities and mixture problems',
    problems: [
      { id: 'basic-ratio', name: 'Basic Ratio', description: 'Dividing in a given ratio' },
      { id: 'compound-ratio', name: 'Compound Ratio', description: 'Multiplying ratios together' },
      { id: 'mixture', name: 'Mixtures', description: 'Mixing quantities in different ratios' },
      { id: 'partnership', name: 'Partnership', description: 'Profit sharing based on investment' },
    ],
  },
  {
    id: 'averages',
    name: 'Averages',
    icon: '📊',
    description: 'Mean, weighted average, and data analysis',
    problems: [
      { id: 'basic-average', name: 'Basic Average', description: 'Finding the mean of numbers' },
      { id: 'weighted-average', name: 'Weighted Average', description: 'Average with different weights' },
      { id: 'change-in-average', name: 'Change in Average', description: 'Effect of adding or removing items' },
      { id: 'excess-deficit', name: 'Excess/Deficit', description: 'Using excess-deficit method' },
    ],
  },
  {
    id: 'number-system',
    name: 'Number System',
    icon: '🔢',
    description: 'LCM, GCD, divisibility, and number properties',
    problems: [
      { id: 'lcm-gcd', name: 'LCM & GCD', description: 'Finding least common multiple and greatest common divisor' },
      { id: 'divisibility', name: 'Divisibility', description: 'Rules of divisibility' },
      { id: 'remainders', name: 'Remainders', description: 'Finding remainders in division' },
      { id: 'number-series', name: 'Number Series', description: 'Patterns in number sequences' },
    ],
  },
  {
    id: 'permutations-combinations',
    name: 'Permutations & Combinations',
    icon: '🎲',
    description: 'Counting arrangements and selections',
    problems: [
      { id: 'basic-permutation', name: 'Permutations', description: 'Arrangements where order matters' },
      { id: 'basic-combination', name: 'Combinations', description: 'Selections where order doesn\'t matter' },
      { id: 'circular', name: 'Circular Arrangement', description: 'Arranging in a circle' },
      { id: 'repetition', name: 'With Repetition', description: 'When items can repeat' },
    ],
  },
  {
    id: 'probability',
    name: 'Probability',
    icon: '🎯',
    description: 'Chances, events, and outcomes',
    problems: [
      { id: 'basic-probability', name: 'Basic Probability', description: 'Simple event probability' },
      { id: 'dice-coins', name: 'Dice & Coins', description: 'Probability with dice and coins' },
      { id: 'cards', name: 'Playing Cards', description: 'Probability with a deck of cards' },
      { id: 'conditional', name: 'Conditional', description: 'Probability given a condition' },
    ],
  },
  {
    id: 'puzzles',
    name: 'Logical Puzzles',
    icon: '🧩',
    description: 'Seating, directions, and blood relations',
    problems: [
      { id: 'linear-seating', name: 'Linear Seating', description: 'People sitting in a row' },
      { id: 'circular-seating', name: 'Circular Seating', description: 'People sitting in a circle' },
      { id: 'direction-sense', name: 'Direction Sense', description: 'Navigation and compass problems' },
      { id: 'blood-relations', name: 'Blood Relations', description: 'Family relationship puzzles' },
    ],
  },
];

export const getTopicById = (id: string): Topic | undefined => {
  return topics.find(t => t.id === id);
};

export const getProblemType = (topicId: string, problemTypeId: string) => {
  const topic = getTopicById(topicId);
  return topic?.problems.find(p => p.id === problemTypeId);
};
