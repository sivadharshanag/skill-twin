import { Lightbulb } from "lucide-react";

interface AIInsightProps {
  observation: string;
  impact?: string;
  advice?: string;
  compact?: boolean;
}

export const AIInsight = ({ observation, impact, advice, compact = false }: AIInsightProps) => {
  if (compact) {
    return (
      <div className="insight-container flex items-start gap-3">
        <Lightbulb className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
        <p className="text-sm text-foreground/90">{observation}</p>
      </div>
    );
  }

  return (
    <div className="insight-container animate-fade-in">
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center flex-shrink-0">
          <Lightbulb className="w-4 h-4 text-primary" />
        </div>
        <div className="space-y-2">
          <p className="text-sm text-foreground/90 leading-relaxed">
            {observation}
          </p>
          {impact && (
            <p className="text-sm text-muted-foreground">
              <span className="text-caution font-medium">Impact:</span> {impact}
            </p>
          )}
          {advice && (
            <p className="text-sm text-primary font-medium">
              → {advice}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
