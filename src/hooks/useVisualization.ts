import { useState, useCallback, useEffect, useRef } from 'react';
import { VisualizationState, Step } from '@/types/aptitude';

interface UseVisualizationProps {
  steps: Step[];
  onStepChange?: (step: number) => void;
}

export const useVisualization = ({ steps, onStepChange }: UseVisualizationProps) => {
  const [state, setState] = useState<VisualizationState>({
    currentStep: 0,
    isPlaying: false,
    speed: 1,
    showShortcut: false,
    animationProgress: 0,
  });

  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const totalSteps = steps.length;

  const goToStep = useCallback((step: number) => {
    const clampedStep = Math.max(0, Math.min(step, totalSteps - 1));
    setState(prev => ({ ...prev, currentStep: clampedStep, animationProgress: 0 }));
    onStepChange?.(clampedStep);
  }, [totalSteps, onStepChange]);

  const nextStep = useCallback(() => {
    if (state.currentStep < totalSteps - 1) {
      goToStep(state.currentStep + 1);
    } else {
      setState(prev => ({ ...prev, isPlaying: false }));
    }
  }, [state.currentStep, totalSteps, goToStep]);

  const prevStep = useCallback(() => {
    if (state.currentStep > 0) {
      goToStep(state.currentStep - 1);
    }
  }, [state.currentStep, goToStep]);

  const play = useCallback(() => {
    setState(prev => ({ ...prev, isPlaying: true }));
  }, []);

  const pause = useCallback(() => {
    setState(prev => ({ ...prev, isPlaying: false }));
  }, []);

  const togglePlay = useCallback(() => {
    setState(prev => ({ ...prev, isPlaying: !prev.isPlaying }));
  }, []);

  const reset = useCallback(() => {
    setState(prev => ({
      ...prev,
      currentStep: 0,
      isPlaying: false,
      animationProgress: 0,
    }));
    onStepChange?.(0);
  }, [onStepChange]);

  const setSpeed = useCallback((speed: number) => {
    setState(prev => ({ ...prev, speed: Math.max(0.5, Math.min(2, speed)) }));
  }, []);

  const toggleShortcut = useCallback(() => {
    setState(prev => ({ ...prev, showShortcut: !prev.showShortcut }));
  }, []);

  // Auto-play logic
  useEffect(() => {
    if (state.isPlaying) {
      const interval = 2000 / state.speed; // Base interval of 2 seconds
      intervalRef.current = setInterval(() => {
        nextStep();
      }, interval);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [state.isPlaying, state.speed, nextStep]);

  // Animation progress
  useEffect(() => {
    if (state.isPlaying) {
      const progressInterval = setInterval(() => {
        setState(prev => ({
          ...prev,
          animationProgress: Math.min(prev.animationProgress + 5, 100),
        }));
      }, 100 / state.speed);

      return () => clearInterval(progressInterval);
    }
  }, [state.isPlaying, state.speed, state.currentStep]);

  return {
    ...state,
    totalSteps,
    currentStepData: steps[state.currentStep],
    goToStep,
    nextStep,
    prevStep,
    play,
    pause,
    togglePlay,
    reset,
    setSpeed,
    toggleShortcut,
    isFirstStep: state.currentStep === 0,
    isLastStep: state.currentStep === totalSteps - 1,
  };
};
