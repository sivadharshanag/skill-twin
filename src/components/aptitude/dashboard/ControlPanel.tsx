import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { 
  Play, 
  Pause, 
  SkipBack, 
  SkipForward, 
  RotateCcw,
  Zap,
  RefreshCw
} from 'lucide-react';
import { Problem } from '@/types/aptitude';

interface ControlPanelProps {
  problem: Problem | null;
  currentStep: number;
  totalSteps: number;
  isPlaying: boolean;
  speed: number;
  showShortcut: boolean;
  onPlay: () => void;
  onPause: () => void;
  onNextStep: () => void;
  onPrevStep: () => void;
  onReset: () => void;
  onSpeedChange: (speed: number) => void;
  onToggleShortcut: () => void;
  onRegenerate: () => void;
  isFirstStep: boolean;
  isLastStep: boolean;
}

export const ControlPanel = ({
  problem,
  currentStep,
  totalSteps,
  isPlaying,
  speed,
  showShortcut,
  onPlay,
  onPause,
  onNextStep,
  onPrevStep,
  onReset,
  onSpeedChange,
  onToggleShortcut,
  onRegenerate,
  isFirstStep,
  isLastStep,
}: ControlPanelProps) => {
  if (!problem) {
    return (
      <aside className="w-72 border-r border-border bg-card/30 p-4 flex flex-col">
        <Card className="bg-muted/30 border-border">
          <CardContent className="pt-6 text-center text-muted-foreground">
            <p>Select a topic and problem type to begin</p>
          </CardContent>
        </Card>
      </aside>
    );
  }

  return (
    <aside className="w-72 border-r border-border bg-card/30 p-4 flex flex-col gap-4 overflow-y-auto">
      {/* Given Values */}
      <Card className="bg-card border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">Given Values</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {Object.entries(problem.given).map(([key, value]) => (
            <div key={key} className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground capitalize">
                {key.replace(/([A-Z])/g, ' $1').trim()}
              </span>
              <Badge variant="secondary" className="bg-primary/20 text-primary font-mono">
                {typeof value === 'boolean' ? (value ? 'Yes' : 'No') : String(value)}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Playback Controls */}
      <Card className="bg-card border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">Playback</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={onPrevStep}
              disabled={isFirstStep}
              className="hover:bg-primary/20"
            >
              <SkipBack className="w-4 h-4" />
            </Button>
            
            <Button
              variant="default"
              size="icon"
              onClick={isPlaying ? onPause : onPlay}
              className="w-12 h-12 rounded-full neon-glow"
            >
              {isPlaying ? (
                <Pause className="w-5 h-5" />
              ) : (
                <Play className="w-5 h-5 ml-0.5" />
              )}
            </Button>
            
            <Button
              variant="ghost"
              size="icon"
              onClick={onNextStep}
              disabled={isLastStep}
              className="hover:bg-primary/20"
            >
              <SkipForward className="w-4 h-4" />
            </Button>
          </div>

          {/* Progress */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Step {currentStep + 1} of {totalSteps}</span>
              <span>{Math.round((currentStep / (totalSteps - 1)) * 100)}%</span>
            </div>
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div 
                className="h-full bg-primary transition-all duration-300"
                style={{ width: `${((currentStep + 1) / totalSteps) * 100}%` }}
              />
            </div>
          </div>

          {/* Speed Control */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Speed</span>
              <span>{speed}x</span>
            </div>
            <Slider
              value={[speed]}
              min={0.5}
              max={2}
              step={0.25}
              onValueChange={([v]) => onSpeedChange(v)}
              className="w-full"
            />
          </div>

          {/* Reset Button */}
          <Button 
            variant="outline" 
            className="w-full border-border hover:bg-muted"
            onClick={onReset}
          >
            <RotateCcw className="w-4 h-4 mr-2" />
            Reset
          </Button>
        </CardContent>
      </Card>

      {/* Options */}
      <Card className="bg-card border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">Options</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Shortcut Toggle */}
          {problem.shortcutSteps && problem.shortcutSteps.length > 0 && (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-accent" />
                <Label htmlFor="shortcut" className="text-sm">
                  Show Shortcut
                </Label>
              </div>
              <Switch
                id="shortcut"
                checked={showShortcut}
                onCheckedChange={onToggleShortcut}
              />
            </div>
          )}

          {/* Generate New Problem */}
          <Button 
            variant="secondary" 
            className="w-full"
            onClick={onRegenerate}
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            New Problem
          </Button>
        </CardContent>
      </Card>
    </aside>
  );
};
