import { useState, useCallback } from 'react';
import { Problem, ProblemGeneratorConfig, TopicId, Difficulty, Step } from '@/types/aptitude';

// Random number generator with range
const randomInt = (min: number, max: number): number => {
  return Math.floor(Math.random() * (max - min + 1)) + min;
};

// GCD helper
const gcd = (a: number, b: number): number => {
  return b === 0 ? a : gcd(b, a % b);
};

// LCM helper
const lcm = (a: number, b: number): number => {
  return (a * b) / gcd(a, b);
};

// Problem generators for each topic
const generators: Record<string, (difficulty: Difficulty) => Problem> = {
  'time-work:two-workers': (difficulty) => {
    const ranges = {
      easy: { min: 5, max: 15 },
      medium: { min: 10, max: 30 },
      hard: { min: 15, max: 50 },
    };
    const range = ranges[difficulty];
    
    const daysA = randomInt(range.min, range.max);
    const daysB = randomInt(range.min, range.max);
    const totalWork = lcm(daysA, daysB);
    const workPerDayA = totalWork / daysA;
    const workPerDayB = totalWork / daysB;
    const combinedWorkPerDay = workPerDayA + workPerDayB;
    const daysTogether = totalWork / combinedWorkPerDay;

    const steps: Step[] = [
      {
        id: 1,
        title: 'Understand the Problem',
        description: `A can complete the work in ${daysA} days. B can complete the same work in ${daysB} days. We need to find how long they take working together.`,
        highlight: ['daysA', 'daysB'],
      },
      {
        id: 2,
        title: 'Calculate Total Work (LCM Method)',
        description: `Take LCM of ${daysA} and ${daysB} as total work units.`,
        formula: `Total Work = LCM(${daysA}, ${daysB})`,
        calculation: `Total Work = ${totalWork} units`,
        result: totalWork,
        highlight: ['totalWork'],
      },
      {
        id: 3,
        title: 'Find A\'s Daily Work',
        description: `A completes the work in ${daysA} days.`,
        formula: `A's work per day = Total Work ÷ A's days`,
        calculation: `${totalWork} ÷ ${daysA} = ${workPerDayA} units/day`,
        result: workPerDayA,
        highlight: ['workPerDayA'],
      },
      {
        id: 4,
        title: 'Find B\'s Daily Work',
        description: `B completes the work in ${daysB} days.`,
        formula: `B's work per day = Total Work ÷ B's days`,
        calculation: `${totalWork} ÷ ${daysB} = ${workPerDayB} units/day`,
        result: workPerDayB,
        highlight: ['workPerDayB'],
      },
      {
        id: 5,
        title: 'Combined Daily Work',
        description: 'Add their individual daily work rates.',
        formula: 'Combined work = A\'s work + B\'s work',
        calculation: `${workPerDayA} + ${workPerDayB} = ${combinedWorkPerDay} units/day`,
        result: combinedWorkPerDay,
        highlight: ['combinedWork'],
      },
      {
        id: 6,
        title: 'Calculate Days Together',
        description: 'Divide total work by combined daily work.',
        formula: 'Days = Total Work ÷ Combined Work Per Day',
        calculation: `${totalWork} ÷ ${combinedWorkPerDay} = ${daysTogether} days`,
        result: daysTogether,
        highlight: ['answer'],
      },
    ];

    const shortcutSteps: Step[] = [
      {
        id: 1,
        title: 'Direct Formula',
        description: 'Use the shortcut formula for two workers.',
        formula: `Days = (A × B) ÷ (A + B)`,
        calculation: `(${daysA} × ${daysB}) ÷ (${daysA} + ${daysB}) = ${(daysA * daysB) / (daysA + daysB)} days`,
        result: daysTogether,
        isShortcut: true,
        highlight: ['answer'],
      },
    ];

    return {
      id: `time-work-${Date.now()}`,
      topicId: 'time-work',
      problemTypeId: 'two-workers',
      difficulty,
      title: 'Two Workers Problem',
      given: { daysA, daysB },
      question: `A can complete a work in ${daysA} days. B can complete the same work in ${daysB} days. In how many days can they complete the work together?`,
      steps,
      shortcutSteps,
      answer: daysTogether,
      unit: 'days',
      tips: [
        'LCM method makes calculations easier',
        'Always simplify the final answer',
      ],
      commonMistakes: [
        'Adding days directly (WRONG: A + B days)',
        'Forgetting to take LCM',
      ],
    };
  },

  'percentages:percentage-change': (difficulty) => {
    const ranges = {
      easy: { base: [100, 500], percent: [5, 20] },
      medium: { base: [500, 2000], percent: [10, 50] },
      hard: { base: [1000, 10000], percent: [15, 75] },
    };
    const range = ranges[difficulty];
    
    const baseValue = randomInt(range.base[0], range.base[1]);
    const percentChange = randomInt(range.percent[0], range.percent[1]);
    const isIncrease = Math.random() > 0.5;
    const changeAmount = (baseValue * percentChange) / 100;
    const newValue = isIncrease ? baseValue + changeAmount : baseValue - changeAmount;

    const steps: Step[] = [
      {
        id: 1,
        title: 'Identify Given Values',
        description: `Original value: ${baseValue}. ${isIncrease ? 'Increase' : 'Decrease'} by ${percentChange}%.`,
        highlight: ['baseValue', 'percentChange'],
      },
      {
        id: 2,
        title: 'Calculate Change Amount',
        description: `Find ${percentChange}% of ${baseValue}.`,
        formula: `Change = (Percentage × Original) ÷ 100`,
        calculation: `(${percentChange} × ${baseValue}) ÷ 100 = ${changeAmount}`,
        result: changeAmount,
        highlight: ['changeAmount'],
      },
      {
        id: 3,
        title: 'Apply the Change',
        description: `${isIncrease ? 'Add' : 'Subtract'} the change from original.`,
        formula: `New Value = Original ${isIncrease ? '+' : '-'} Change`,
        calculation: `${baseValue} ${isIncrease ? '+' : '-'} ${changeAmount} = ${newValue}`,
        result: newValue,
        highlight: ['answer'],
      },
    ];

    const shortcutSteps: Step[] = [
      {
        id: 1,
        title: 'Multiplier Method',
        description: 'Use a direct multiplier for faster calculation.',
        formula: `New = Original × ${isIncrease ? `(100 + ${percentChange})` : `(100 - ${percentChange})`} ÷ 100`,
        calculation: `${baseValue} × ${isIncrease ? (100 + percentChange) : (100 - percentChange)} ÷ 100 = ${newValue}`,
        result: newValue,
        isShortcut: true,
        highlight: ['answer'],
      },
    ];

    return {
      id: `percentages-${Date.now()}`,
      topicId: 'percentages',
      problemTypeId: 'percentage-change',
      difficulty,
      title: `Percentage ${isIncrease ? 'Increase' : 'Decrease'}`,
      given: { originalValue: baseValue, percentChange, isIncrease },
      question: `If ${baseValue} is ${isIncrease ? 'increased' : 'decreased'} by ${percentChange}%, what is the new value?`,
      steps,
      shortcutSteps,
      answer: newValue,
      tips: [
        'Use multiplier method for quick calculations',
        `${isIncrease ? 'Increase' : 'Decrease'} multiplier: ${isIncrease ? `1.${percentChange.toString().padStart(2, '0')}` : `0.${(100 - percentChange).toString()}`}`,
      ],
      commonMistakes: [
        'Confusing increase with decrease',
        'Forgetting to divide by 100',
      ],
    };
  },

  'profit-loss:basic-profit': (difficulty) => {
    const ranges = {
      easy: { cost: [50, 200], profitPercent: [5, 25] },
      medium: { cost: [200, 1000], profitPercent: [10, 40] },
      hard: { cost: [500, 5000], profitPercent: [15, 60] },
    };
    const range = ranges[difficulty];
    
    const costPrice = randomInt(range.cost[0], range.cost[1]);
    const profitPercent = randomInt(range.profitPercent[0], range.profitPercent[1]);
    const profit = (costPrice * profitPercent) / 100;
    const sellingPrice = costPrice + profit;

    const steps: Step[] = [
      {
        id: 1,
        title: 'Given Information',
        description: `Cost Price (CP) = ₹${costPrice}. Profit = ${profitPercent}%.`,
        highlight: ['costPrice', 'profitPercent'],
      },
      {
        id: 2,
        title: 'Calculate Profit Amount',
        description: 'Find the actual profit in rupees.',
        formula: 'Profit = (Profit% × CP) ÷ 100',
        calculation: `(${profitPercent} × ${costPrice}) ÷ 100 = ₹${profit}`,
        result: profit,
        highlight: ['profit'],
      },
      {
        id: 3,
        title: 'Find Selling Price',
        description: 'Add profit to cost price.',
        formula: 'SP = CP + Profit',
        calculation: `${costPrice} + ${profit} = ₹${sellingPrice}`,
        result: sellingPrice,
        highlight: ['answer'],
      },
    ];

    return {
      id: `profit-loss-${Date.now()}`,
      topicId: 'profit-loss',
      problemTypeId: 'basic-profit',
      difficulty,
      title: 'Profit Calculation',
      given: { costPrice, profitPercent },
      question: `An item is bought for ₹${costPrice} and sold at ${profitPercent}% profit. What is the selling price?`,
      steps,
      answer: sellingPrice,
      unit: '₹',
      tips: ['SP = CP × (100 + Profit%) ÷ 100'],
    };
  },

  'ratios-proportions:basic-ratio': (difficulty) => {
    const ranges = {
      easy: { total: [50, 200], ratio1: [1, 3], ratio2: [1, 3] },
      medium: { total: [200, 1000], ratio1: [2, 5], ratio2: [2, 5] },
      hard: { total: [500, 5000], ratio1: [3, 7], ratio2: [3, 7] },
    };
    const range = ranges[difficulty];
    
    const ratio1 = randomInt(range.ratio1[0], range.ratio1[1]);
    const ratio2 = randomInt(range.ratio2[0], range.ratio2[1]);
    const totalParts = ratio1 + ratio2;
    const totalAmount = randomInt(range.total[0], range.total[1]) * totalParts;
    const valuePerPart = totalAmount / totalParts;
    const share1 = ratio1 * valuePerPart;
    const share2 = ratio2 * valuePerPart;

    const steps: Step[] = [
      {
        id: 1,
        title: 'Understand the Ratio',
        description: `Total amount: ${totalAmount}. Ratio: ${ratio1}:${ratio2}.`,
        highlight: ['totalAmount', 'ratio'],
      },
      {
        id: 2,
        title: 'Find Total Parts',
        description: 'Add ratio parts together.',
        formula: 'Total Parts = a + b',
        calculation: `${ratio1} + ${ratio2} = ${totalParts} parts`,
        result: totalParts,
        highlight: ['totalParts'],
      },
      {
        id: 3,
        title: 'Value Per Part',
        description: 'Divide total by number of parts.',
        formula: 'Value per part = Total ÷ Parts',
        calculation: `${totalAmount} ÷ ${totalParts} = ${valuePerPart}`,
        result: valuePerPart,
        highlight: ['valuePerPart'],
      },
      {
        id: 4,
        title: 'Calculate Each Share',
        description: 'Multiply each ratio by value per part.',
        formula: 'Share = Ratio × Value per part',
        calculation: `First share: ${ratio1} × ${valuePerPart} = ${share1}\nSecond share: ${ratio2} × ${valuePerPart} = ${share2}`,
        result: `${share1} and ${share2}`,
        highlight: ['answer'],
      },
    ];

    return {
      id: `ratios-${Date.now()}`,
      topicId: 'ratios-proportions',
      problemTypeId: 'basic-ratio',
      difficulty,
      title: 'Divide in Ratio',
      given: { totalAmount, ratio1, ratio2 },
      question: `Divide ${totalAmount} in the ratio ${ratio1}:${ratio2}.`,
      steps,
      answer: `${share1} and ${share2}`,
      tips: ['Always find value per part first'],
    };
  },

  'time-speed-distance:basic-motion': (difficulty) => {
    const ranges = {
      easy: { speed: [20, 60], time: [1, 5] },
      medium: { speed: [40, 100], time: [2, 8] },
      hard: { speed: [50, 150], time: [3, 12] },
    };
    const range = ranges[difficulty];
    
    const speed = randomInt(range.speed[0], range.speed[1]);
    const time = randomInt(range.time[0], range.time[1]);
    const distance = speed * time;

    const steps: Step[] = [
      {
        id: 1,
        title: 'Given Values',
        description: `Speed = ${speed} km/h, Time = ${time} hours.`,
        highlight: ['speed', 'time'],
      },
      {
        id: 2,
        title: 'Apply Formula',
        description: 'Use the distance formula.',
        formula: 'Distance = Speed × Time',
        calculation: `${speed} × ${time} = ${distance} km`,
        result: distance,
        highlight: ['answer'],
      },
    ];

    return {
      id: `speed-distance-${Date.now()}`,
      topicId: 'time-speed-distance',
      problemTypeId: 'basic-motion',
      difficulty,
      title: 'Basic Motion',
      given: { speed, time },
      question: `A car travels at ${speed} km/h for ${time} hours. What distance does it cover?`,
      steps,
      answer: distance,
      unit: 'km',
      tips: ['D = S × T', 'S = D ÷ T', 'T = D ÷ S'],
    };
  },

  'averages:basic-average': (difficulty) => {
    const counts = { easy: 3, medium: 5, hard: 7 };
    const ranges = {
      easy: { min: 10, max: 50 },
      medium: { min: 20, max: 100 },
      hard: { min: 50, max: 200 },
    };
    
    const count = counts[difficulty];
    const range = ranges[difficulty];
    const numbers = Array.from({ length: count }, () => randomInt(range.min, range.max));
    const sum = numbers.reduce((a, b) => a + b, 0);
    const average = sum / count;

    const steps: Step[] = [
      {
        id: 1,
        title: 'Given Numbers',
        description: `Numbers: ${numbers.join(', ')}`,
        highlight: ['numbers'],
      },
      {
        id: 2,
        title: 'Calculate Sum',
        description: 'Add all the numbers.',
        formula: 'Sum = n₁ + n₂ + ... + nₖ',
        calculation: `${numbers.join(' + ')} = ${sum}`,
        result: sum,
        highlight: ['sum'],
      },
      {
        id: 3,
        title: 'Find Average',
        description: 'Divide sum by count.',
        formula: 'Average = Sum ÷ Count',
        calculation: `${sum} ÷ ${count} = ${average}`,
        result: average,
        highlight: ['answer'],
      },
    ];

    return {
      id: `averages-${Date.now()}`,
      topicId: 'averages',
      problemTypeId: 'basic-average',
      difficulty,
      title: 'Calculate Average',
      given: { numbers },
      question: `Find the average of: ${numbers.join(', ')}`,
      steps,
      answer: average,
      tips: ['Average = Sum ÷ Count'],
    };
  },

  'number-system:lcm-gcd': (difficulty) => {
    const ranges = {
      easy: { min: 4, max: 20 },
      medium: { min: 12, max: 50 },
      hard: { min: 24, max: 100 },
    };
    const range = ranges[difficulty];
    
    const num1 = randomInt(range.min, range.max);
    const num2 = randomInt(range.min, range.max);
    const gcdResult = gcd(num1, num2);
    const lcmResult = lcm(num1, num2);

    const steps: Step[] = [
      {
        id: 1,
        title: 'Given Numbers',
        description: `Find LCM and GCD of ${num1} and ${num2}.`,
        highlight: ['num1', 'num2'],
      },
      {
        id: 2,
        title: 'Find GCD (Euclidean Algorithm)',
        description: 'Use division method to find GCD.',
        formula: 'GCD(a,b) = GCD(b, a mod b)',
        calculation: `GCD(${num1}, ${num2}) = ${gcdResult}`,
        result: gcdResult,
        highlight: ['gcd'],
      },
      {
        id: 3,
        title: 'Find LCM',
        description: 'Use the relationship between LCM and GCD.',
        formula: 'LCM = (a × b) ÷ GCD',
        calculation: `(${num1} × ${num2}) ÷ ${gcdResult} = ${lcmResult}`,
        result: lcmResult,
        highlight: ['answer'],
      },
    ];

    return {
      id: `number-system-${Date.now()}`,
      topicId: 'number-system',
      problemTypeId: 'lcm-gcd',
      difficulty,
      title: 'LCM and GCD',
      given: { num1, num2 },
      question: `Find the LCM and GCD of ${num1} and ${num2}.`,
      steps,
      answer: `LCM: ${lcmResult}, GCD: ${gcdResult}`,
      tips: ['LCM × GCD = Product of numbers'],
    };
  },

  'permutations-combinations:basic-permutation': (difficulty) => {
    const ranges = {
      easy: { n: [3, 5], r: [2, 3] },
      medium: { n: [5, 7], r: [2, 4] },
      hard: { n: [7, 10], r: [3, 5] },
    };
    const range = ranges[difficulty];
    
    const n = randomInt(range.n[0], range.n[1]);
    const r = randomInt(Math.min(range.r[0], n), Math.min(range.r[1], n));
    
    const factorial = (x: number): number => x <= 1 ? 1 : x * factorial(x - 1);
    const permutation = factorial(n) / factorial(n - r);

    const steps: Step[] = [
      {
        id: 1,
        title: 'Understand the Problem',
        description: `Arrange ${r} items from ${n} distinct items.`,
        highlight: ['n', 'r'],
      },
      {
        id: 2,
        title: 'Apply Permutation Formula',
        description: 'P(n,r) = n! / (n-r)!',
        formula: `P(${n},${r}) = ${n}! ÷ (${n}-${r})!`,
        calculation: `${n}! ÷ ${n-r}! = ${permutation}`,
        result: permutation,
        highlight: ['answer'],
      },
    ];

    return {
      id: `permutations-${Date.now()}`,
      topicId: 'permutations-combinations',
      problemTypeId: 'basic-permutation',
      difficulty,
      title: 'Permutation',
      given: { n, r },
      question: `In how many ways can ${r} items be arranged from ${n} distinct items?`,
      steps,
      answer: permutation,
      tips: ['Order matters in permutations'],
    };
  },

  'probability:dice-coins': (difficulty) => {
    const scenarios = [
      { 
        question: 'getting heads on a coin toss',
        favorable: 1,
        total: 2,
        probability: '1/2',
      },
      {
        question: 'getting a 6 on a dice roll',
        favorable: 1,
        total: 6,
        probability: '1/6',
      },
      {
        question: 'getting an even number on a dice',
        favorable: 3,
        total: 6,
        probability: '1/2',
      },
      {
        question: 'getting a number greater than 4 on a dice',
        favorable: 2,
        total: 6,
        probability: '1/3',
      },
    ];
    
    const scenario = scenarios[randomInt(0, scenarios.length - 1)];

    const steps: Step[] = [
      {
        id: 1,
        title: 'Identify Sample Space',
        description: `Total possible outcomes: ${scenario.total}`,
        highlight: ['totalOutcomes'],
      },
      {
        id: 2,
        title: 'Count Favorable Outcomes',
        description: `Favorable outcomes for ${scenario.question}: ${scenario.favorable}`,
        highlight: ['favorable'],
      },
      {
        id: 3,
        title: 'Calculate Probability',
        description: 'Apply the probability formula.',
        formula: 'P(E) = Favorable ÷ Total',
        calculation: `${scenario.favorable} ÷ ${scenario.total} = ${scenario.probability}`,
        result: scenario.probability,
        highlight: ['answer'],
      },
    ];

    return {
      id: `probability-${Date.now()}`,
      topicId: 'probability',
      problemTypeId: 'dice-coins',
      difficulty,
      title: 'Dice & Coins',
      given: { scenario: scenario.question },
      question: `What is the probability of ${scenario.question}?`,
      steps,
      answer: scenario.probability,
      tips: ['P(E) = Favorable outcomes / Total outcomes'],
    };
  },

  'puzzles:direction-sense': (difficulty) => {
    const directions = ['North', 'South', 'East', 'West'];
    const turns = ['left', 'right'];
    const distances = { easy: [1, 5], medium: [5, 15], hard: [10, 30] };
    
    const start = directions[randomInt(0, 3)];
    const turn1 = turns[randomInt(0, 1)];
    const turn2 = turns[randomInt(0, 1)];
    const dist1 = randomInt(distances[difficulty][0], distances[difficulty][1]);
    const dist2 = randomInt(distances[difficulty][0], distances[difficulty][1]);

    const getDirection = (facing: string, turn: string): string => {
      const compass = ['North', 'East', 'South', 'West'];
      const idx = compass.indexOf(facing);
      if (turn === 'right') return compass[(idx + 1) % 4];
      return compass[(idx + 3) % 4];
    };

    const after1 = getDirection(start, turn1);
    const after2 = getDirection(after1, turn2);

    const steps: Step[] = [
      {
        id: 1,
        title: 'Starting Position',
        description: `Person starts facing ${start}.`,
        highlight: ['startDirection'],
      },
      {
        id: 2,
        title: 'First Turn',
        description: `Turns ${turn1} and walks ${dist1} km.`,
        formula: `${start} + ${turn1} turn = ${after1}`,
        result: after1,
        highlight: ['direction1'],
      },
      {
        id: 3,
        title: 'Second Turn',
        description: `Turns ${turn2} and walks ${dist2} km.`,
        formula: `${after1} + ${turn2} turn = ${after2}`,
        result: after2,
        highlight: ['answer'],
      },
    ];

    return {
      id: `puzzles-${Date.now()}`,
      topicId: 'puzzles',
      problemTypeId: 'direction-sense',
      difficulty,
      title: 'Direction Sense',
      given: { start, turn1, turn2, dist1, dist2 },
      question: `A person starts facing ${start}, turns ${turn1} and walks ${dist1} km, then turns ${turn2}. Which direction is he facing now?`,
      steps,
      answer: after2,
      tips: ['Right turn: N→E→S→W→N', 'Left turn: N→W→S→E→N'],
    };
  },
};

// Default generator for topics without specific implementations
const defaultGenerator = (topicId: TopicId, problemTypeId: string, difficulty: Difficulty): Problem => {
  return {
    id: `${topicId}-${Date.now()}`,
    topicId,
    problemTypeId,
    difficulty,
    title: 'Sample Problem',
    given: { value: 100 },
    question: 'This is a sample problem. Select a specific problem type to generate a real problem.',
    steps: [
      { id: 1, title: 'Step 1', description: 'Analyze the problem' },
      { id: 2, title: 'Step 2', description: 'Apply the formula' },
      { id: 3, title: 'Step 3', description: 'Calculate the result' },
    ],
    answer: 'Sample Answer',
    tips: ['Practice regularly'],
  };
};

export const useProblemGenerator = () => {
  const [problem, setProblem] = useState<Problem | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const generateProblem = useCallback((config: ProblemGeneratorConfig) => {
    setIsGenerating(true);
    
    // Small delay for UX
    setTimeout(() => {
      const key = `${config.topicId}:${config.problemTypeId}`;
      const generator = generators[key];
      
      if (generator) {
        setProblem(generator(config.difficulty));
      } else {
        setProblem(defaultGenerator(config.topicId, config.problemTypeId, config.difficulty));
      }
      
      setIsGenerating(false);
    }, 300);
  }, []);

  const regenerate = useCallback(() => {
    if (problem) {
      generateProblem({
        topicId: problem.topicId,
        problemTypeId: problem.problemTypeId,
        difficulty: problem.difficulty,
      });
    }
  }, [problem, generateProblem]);

  return {
    problem,
    isGenerating,
    generateProblem,
    regenerate,
  };
};
