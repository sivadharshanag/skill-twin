// Core types for the aptitude visualization system

export type TopicId = 
  | 'time-work'
  | 'time-speed-distance'
  | 'percentages'
  | 'profit-loss'
  | 'ratios-proportions'
  | 'averages'
  | 'number-system'
  | 'permutations-combinations'
  | 'probability'
  | 'puzzles';

export type Difficulty = 'easy' | 'medium' | 'hard';

export interface Topic {
  id: TopicId;
  name: string;
  icon: string;
  description: string;
  problems: ProblemType[];
}

export interface ProblemType {
  id: string;
  name: string;
  description: string;
}

export interface Step {
  id: number;
  title: string;
  description: string;
  formula?: string;
  calculation?: string;
  result?: string | number;
  highlight?: string[];
  isShortcut?: boolean;
}

export interface Problem {
  id: string;
  topicId: TopicId;
  problemTypeId: string;
  difficulty: Difficulty;
  title: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  given: Record<string, any>;
  question: string;
  steps: Step[];
  shortcutSteps?: Step[];
  answer: number | string;
  unit?: string;
  tips?: string[];
  commonMistakes?: string[];
}

export interface VisualizationState {
  currentStep: number;
  isPlaying: boolean;
  speed: number; // 0.5x to 2x
  showShortcut: boolean;
  animationProgress: number;
}

export interface ProblemGeneratorConfig {
  topicId: TopicId;
  problemTypeId: string;
  difficulty: Difficulty;
}
