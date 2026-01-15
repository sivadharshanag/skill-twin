import { useState, useEffect, useRef } from "react";
import { Mic, MicOff, Volume2, VolumeX, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSkillTwin } from "@/context/SkillTwinContext";
import { cn } from "@/lib/utils";

// Type definitions for Web Speech API
interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: ((event: any) => void) | null;
  onerror: ((event: any) => void) | null;
  onend: (() => void) | null;
}

declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognition;
    webkitSpeechRecognition: new () => SpeechRecognition;
  }
}

interface VoiceChatControlsProps {
  onSendMessage: (message: string) => Promise<void>;
}

export const VoiceChatControls = ({ onSendMessage }: VoiceChatControlsProps) => {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [textInput, setTextInput] = useState("");
  const [transcript, setTranscript] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const synthRef = useRef<SpeechSynthesis | null>(null);
  
  const { setRobotSpeaking } = useSkillTwin();

  useEffect(() => {
    // Initialize Web Speech API
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event: any) => {
        const last = event.results.length - 1;
        const transcript = event.results[last][0].transcript;
        setTranscript(transcript);
        
        if (event.results[last].isFinal) {
          setTextInput(transcript);
          handleSend(transcript);
        }
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
        
        if (event.error === 'no-speech') {
          setTranscript("No speech detected. Please try again and speak clearly.");
        } else if (event.error === 'not-allowed') {
          setTranscript("Microphone access denied. Please enable microphone permissions.");
        } else if (event.error === 'network') {
          setTranscript("Network error. Check your internet connection.");
        } else {
          setTranscript(`Error: ${event.error}. Please try again.`);
        }
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }

    synthRef.current = window.speechSynthesis;

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      if (synthRef.current) {
        synthRef.current.cancel();
      }
    };
  }, []);

  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert('Speech recognition not supported in this browser. Please use Chrome or Edge.');
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      setTranscript("Listening... Speak now!");
      setTextInput("");
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch (error) {
        console.error('Failed to start recognition:', error);
        setTranscript("Failed to start. Click mic again.");
      }
    }
  };

  const speak = (text: string) => {
    if (!synthRef.current) return;

    synthRef.current.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.95;
    utterance.pitch = 1.1;
    utterance.volume = 1;
    
    utterance.onstart = () => {
      setIsSpeaking(true);
      setRobotSpeaking(true);
    };
    
    utterance.onend = () => {
      setIsSpeaking(false);
      setRobotSpeaking(false);
    };

    synthRef.current.speak(utterance);
  };

  const stopSpeaking = () => {
    if (synthRef.current) {
      synthRef.current.cancel();
      setIsSpeaking(false);
      setRobotSpeaking(false);
    }
  };

  const handleSend = async (message?: string) => {
    const msgToSend = message || textInput;
    if (!msgToSend.trim() || isProcessing) return;

    setIsProcessing(true);
    try {
      await onSendMessage(msgToSend);
      setTextInput("");
      setTranscript("");
    } catch (error) {
      console.error('Failed to send message:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="space-y-3">
      {(isListening || transcript) && (
        <div className={cn(
          "p-3 rounded-lg border animate-fade-in",
          isListening ? "bg-ready/10 border-ready/30" : "bg-primary/10 border-primary/20"
        )}>
          <div className="flex items-center gap-2 mb-1">
            {isListening && (
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-ready opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-ready"></span>
              </span>
            )}
            <p className="text-xs text-muted-foreground">
              {isListening ? "🎤 Listening... Speak now!" : "You said:"}
            </p>
          </div>
          <p className="text-sm text-foreground">
            {transcript || "Waiting for speech..."}
          </p>
        </div>
      )}

      <div className="flex gap-2">
        <div className="flex-1 relative">
          <Input
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Type or speak to your Skill Twin..."
            disabled={isProcessing}
            className="pr-10"
          />
          {isListening && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
              </span>
            </div>
          )}
        </div>
        
        <Button
          onClick={toggleListening}
          variant={isListening ? "default" : "outline"}
          size="icon"
          className={cn(
            "transition-all",
            isListening && "bg-red-500 hover:bg-red-600"
          )}
          title={isListening ? "Stop listening" : "Start voice input"}
        >
          {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </Button>

        <Button
          onClick={isSpeaking ? stopSpeaking : undefined}
          variant="outline"
          size="icon"
          className={cn(isSpeaking && "bg-ready/20 border-ready/50")}
          title={isSpeaking ? "Stop speaking" : "Voice output"}
        >
          {isSpeaking ? <Volume2 className="w-4 h-4 text-ready animate-pulse" /> : <VolumeX className="w-4 h-4" />}
        </Button>

        <Button
          onClick={() => handleSend()}
          disabled={!textInput.trim() || isProcessing}
          size="icon"
        >
          <Send className="w-4 h-4" />
        </Button>
      </div>

      {!recognitionRef.current && (
        <p className="text-xs text-warning">
          ⚠️ Voice input requires Chrome or Edge browser
        </p>
      )}
      
      <div className="text-xs text-muted-foreground space-y-1">
        <p className="font-medium">💡 Tips for best results:</p>
        <ul className="list-disc list-inside ml-2 space-y-0.5">
          <li>Click mic and speak immediately</li>
          <li>Speak clearly and at normal pace</li>
          <li>Allow microphone permissions when prompted</li>
        </ul>
      </div>
    </div>
  );
};

export const useSpeech = () => {
  const { setRobotSpeaking } = useSkillTwin();
  
  const speak = (text: string) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.95;
    utterance.pitch = 1.1;
    utterance.volume = 1;
    
    utterance.onstart = () => setRobotSpeaking(true);
    utterance.onend = () => setRobotSpeaking(false);
    
    window.speechSynthesis.speak(utterance);
  };

  const stop = () => {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setRobotSpeaking(false);
    }
  };

  return { speak, stop };
};
