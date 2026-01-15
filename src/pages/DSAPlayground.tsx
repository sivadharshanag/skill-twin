import { TopBar } from '@/components/dsa/TopBar';
import { ControlPanel } from '@/components/dsa/ControlPanel';
import { VisualizationCanvas } from '@/components/dsa/VisualizationCanvas';
import { ExplanationPanel } from '@/components/dsa/ExplanationPanel';
import { useDSAState } from '@/hooks/useDSAState';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

interface DSAPlaygroundProps {
  onBack?: () => void;
}

export default function DSAPlayground({ onBack }: DSAPlaygroundProps) {
  const {
    dataStructure,
    operation,
    speed,
    isPlaying,
    isStepMode,
    arrayData,
    linkedListData,
    stackData,
    queueData,
    highlightedLine,
    explanation,
    inputValue,
    inputIndex,
    pseudoCode,
    complexity,
    setDataStructure,
    setSpeed,
    setIsStepMode,
    setInputValue,
    setInputIndex,
    executeOperation,
    reset,
  } = useDSAState();

  return (
    <div className="h-screen flex flex-col bg-background overflow-hidden">
      {/* Top Bar with integrated back button */}
      <TopBar 
        dataStructure={dataStructure}
        onDataStructureChange={(ds) => {
          setDataStructure(ds);
          reset();
        }}
        onBack={onBack}
      />

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Panel - Controls */}
        <ControlPanel
          dataStructure={dataStructure}
          speed={speed}
          isPlaying={isPlaying}
          isStepMode={isStepMode}
          inputValue={inputValue}
          inputIndex={inputIndex}
          onSpeedChange={setSpeed}
          onStepModeChange={setIsStepMode}
          onInputValueChange={setInputValue}
          onInputIndexChange={setInputIndex}
          onExecuteOperation={executeOperation}
          onReset={reset}
        />

        {/* Center - Visualization Canvas */}
        <VisualizationCanvas
          dataStructure={dataStructure}
          arrayData={arrayData}
          linkedListData={linkedListData}
          stackData={stackData}
          queueData={queueData}
        />

        {/* Right Panel - Explanation */}
        <ExplanationPanel
          pseudoCode={pseudoCode}
          highlightedLine={highlightedLine}
          explanation={explanation}
          complexity={complexity}
        />
      </div>
    </div>
  );
}
