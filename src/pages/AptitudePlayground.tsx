import { useState, useCallback, useEffect, useMemo } from 'react';
import { TopBar } from '@/components/aptitude/dashboard/TopBar';
import { ControlPanel } from '@/components/aptitude/dashboard/ControlPanel';
import { VisualizationCanvas } from '@/components/aptitude/dashboard/VisualizationCanvas';
import { ReasoningPanel } from '@/components/aptitude/dashboard/ReasoningPanel';
import { useVisualization } from '@/hooks/useVisualization';
import { useProblemGenerator } from '@/hooks/useProblemGenerator';
import { TopicId, Difficulty } from '@/types/aptitude';
import { topics } from '@/data/aptitude/topics';

interface AptitudePlaygroundProps {
  onBack?: () => void;
}

export default function AptitudePlayground({ onBack }: AptitudePlaygroundProps) {
  const [selectedTopic, setSelectedTopic] = useState<TopicId>('percentages');
  const [selectedProblemType, setSelectedProblemType] = useState<string>('percentage-change');
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>('easy');

  const { problem, generateProblem, isGenerating } = useProblemGenerator();

  const currentTopic = useMemo(
    () => topics.find((t) => t.id === selectedTopic),
    [selectedTopic]
  );

  // Generate problem when selections change
  useEffect(() => {
    if (selectedTopic && selectedProblemType) {
      generateProblem({
        topicId: selectedTopic,
        problemTypeId: selectedProblemType,
        difficulty: selectedDifficulty,
      });
    }
  }, [selectedTopic, selectedProblemType, selectedDifficulty, generateProblem]);

  // Handle topic change - set first problem type
  useEffect(() => {
    if (currentTopic && currentTopic.problems.length > 0) {
      setSelectedProblemType(currentTopic.problems[0].id);
    }
  }, [selectedTopic, currentTopic]);

  const {
    currentStep,
    isPlaying,
    speed,
    showShortcut,
    totalSteps,
    play,
    pause,
    nextStep,
    prevStep,
    reset,
    setSpeed: changeSpeed,
    toggleShortcut,
    isFirstStep,
    isLastStep,
    animationProgress,
  } = useVisualization({
    steps: problem?.steps || [],
  });

  const handleTopicChange = useCallback((topic: TopicId) => {
    setSelectedTopic(topic);
  }, []);

  const handleProblemTypeChange = useCallback((problemType: string) => {
    setSelectedProblemType(problemType);
  }, []);

  const handleDifficultyChange = useCallback((difficulty: Difficulty) => {
    setSelectedDifficulty(difficulty);
  }, []);

  const handleRegenerate = useCallback(() => {
    if (problem) {
      generateProblem({
        topicId: problem.topicId,
        problemTypeId: problem.problemTypeId,
        difficulty: problem.difficulty,
      });
      reset();
    }
  }, [problem, generateProblem, reset]);

  return (
    <div className="h-screen flex flex-col bg-background overflow-hidden">
      {/* Top Bar with integrated back button */}
      <TopBar
        selectedTopic={selectedTopic}
        selectedProblemType={selectedProblemType}
        selectedDifficulty={selectedDifficulty}
        onTopicChange={handleTopicChange}
        onProblemTypeChange={handleProblemTypeChange}
        onDifficultyChange={handleDifficultyChange}
        onBack={onBack}
      />

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Panel - Controls */}
        <ControlPanel
          problem={problem}
          currentStep={currentStep}
          totalSteps={totalSteps}
          isPlaying={isPlaying}
          speed={speed}
          showShortcut={showShortcut}
          onPlay={play}
          onPause={pause}
          onNextStep={nextStep}
          onPrevStep={prevStep}
          onReset={reset}
          onSpeedChange={changeSpeed}
          onToggleShortcut={toggleShortcut}
          onRegenerate={handleRegenerate}
          isFirstStep={isFirstStep}
          isLastStep={isLastStep}
        />

        {/* Center - Visualization Canvas */}
        <VisualizationCanvas
          problem={problem}
          currentStep={currentStep}
          isPlaying={isPlaying}
          animationProgress={animationProgress}
          isLoading={isGenerating}
        />

        {/* Right Panel - Reasoning & Steps */}
        <ReasoningPanel
          problem={problem}
          currentStep={currentStep}
          showShortcut={showShortcut}
        />
      </div>
    </div>
  );
}
