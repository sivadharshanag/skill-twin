import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AlertTriangle } from "lucide-react";
import { RiskBadge } from "./RiskBadge";

interface ApplyConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProceed: () => void;
  role: string;
  company: string;
  readiness: number;
  riskPercentage: number;
  skillGaps: string[];
  riskFactors: string[];
}

export const ApplyConfirmModal = ({
  isOpen,
  onClose,
  onProceed,
  role,
  company,
  readiness,
  riskPercentage,
  skillGaps,
  riskFactors,
}: ApplyConfirmModalProps) => {
  const riskLevel = riskPercentage < 30 ? "low" : riskPercentage < 60 ? "medium" : "high";

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-card border-border max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-full bg-caution/15 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-caution" />
            </div>
            <DialogTitle className="text-xl font-semibold text-foreground">
              Readiness Confirmation
            </DialogTitle>
          </div>
          <DialogDescription className="text-muted-foreground">
            {role} at {company}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Readiness Summary */}
          <div className="bg-secondary/50 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Your Current Readiness</span>
              <span className="text-2xl font-bold text-foreground">{readiness}%</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Application Risk</span>
              <RiskBadge level={riskLevel} percentage={riskPercentage} />
            </div>
          </div>

          {/* Skill Gaps */}
          {skillGaps.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-foreground">Main Skill Gaps</p>
              <ul className="space-y-1.5">
                {skillGaps.map((gap, index) => (
                  <li key={index} className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span className="w-1.5 h-1.5 rounded-full bg-caution" />
                    {gap}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Risk Factors */}
          {riskFactors.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-foreground">Risk Factors</p>
              <ul className="space-y-1.5">
                {riskFactors.map((factor, index) => (
                  <li key={index} className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span className="w-1.5 h-1.5 rounded-full bg-warning" />
                    {factor}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="flex gap-3 pt-2">
          <Button
            variant="outline"
            className="flex-1"
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            className="flex-1 bg-caution hover:bg-caution/90 text-background"
            onClick={onProceed}
          >
            Proceed Anyway
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
