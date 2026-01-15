import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { topics } from '@/data/aptitude/topics';
import { TopicId, Difficulty } from '@/types/aptitude';
import { Sparkles, ArrowLeft } from 'lucide-react';

interface TopBarProps {
  selectedTopic: TopicId;
  selectedProblemType: string;
  selectedDifficulty: Difficulty;
  onTopicChange: (topic: TopicId) => void;
  onProblemTypeChange: (problemType: string) => void;
  onDifficultyChange: (difficulty: Difficulty) => void;
  onBack?: () => void;
}

export const TopBar = ({
  selectedTopic,
  selectedProblemType,
  selectedDifficulty,
  onTopicChange,
  onProblemTypeChange,
  onDifficultyChange,
  onBack,
}: TopBarProps) => {
  const currentTopic = topics.find(t => t.id === selectedTopic);
  const problemTypes = currentTopic?.problems || [];

  return (
    <header className="h-16 border-b border-border bg-card/50 backdrop-blur-sm flex items-center justify-between px-6">
      <div className="flex items-center gap-3">
        {onBack && (
          <Button variant="ghost" onClick={onBack} className="gap-2 -ml-2">
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Back</span>
          </Button>
        )}
        <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
          <Sparkles className="w-5 h-5 text-primary" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-foreground neon-text">VisualAptitude</h1>
          <p className="text-xs text-muted-foreground">Learn by seeing</p>
        </div>
      </div>

      <div className="flex items-center gap-4">
        {/* Topic Selector */}
        <div className="flex flex-col gap-1">
          <label className="text-xs text-muted-foreground">Topic</label>
          <Select value={selectedTopic} onValueChange={(v) => onTopicChange(v as TopicId)}>
            <SelectTrigger className="w-[200px] bg-input border-border">
              <SelectValue placeholder="Select Topic" />
            </SelectTrigger>
            <SelectContent>
              {topics.map(topic => (
                <SelectItem key={topic.id} value={topic.id}>
                  <span className="flex items-center gap-2">
                    <span>{topic.icon}</span>
                    <span>{topic.name}</span>
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Problem Type Selector */}
        <div className="flex flex-col gap-1">
          <label className="text-xs text-muted-foreground">Problem Type</label>
          <Select value={selectedProblemType} onValueChange={onProblemTypeChange}>
            <SelectTrigger className="w-[180px] bg-input border-border">
              <SelectValue placeholder="Select Problem" />
            </SelectTrigger>
            <SelectContent>
              {problemTypes.map(problem => (
                <SelectItem key={problem.id} value={problem.id}>
                  {problem.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Difficulty Selector */}
        <div className="flex flex-col gap-1">
          <label className="text-xs text-muted-foreground">Difficulty</label>
          <Select value={selectedDifficulty} onValueChange={(v) => onDifficultyChange(v as Difficulty)}>
            <SelectTrigger className="w-[120px] bg-input border-border">
              <SelectValue placeholder="Difficulty" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="easy">
                <span className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-viz-success" />
                  Easy
                </span>
              </SelectItem>
              <SelectItem value="medium">
                <span className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-viz-warning" />
                  Medium
                </span>
              </SelectItem>
              <SelectItem value="hard">
                <span className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-viz-error" />
                  Hard
                </span>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </header>
  );
};
