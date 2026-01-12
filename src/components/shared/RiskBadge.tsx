import { AlertTriangle, CheckCircle, AlertCircle } from "lucide-react";

type RiskLevel = "low" | "medium" | "high";

interface RiskBadgeProps {
  level: RiskLevel;
  showIcon?: boolean;
  percentage?: number;
}

const riskConfig = {
  low: {
    label: "Low Risk",
    className: "risk-low",
    icon: CheckCircle,
  },
  medium: {
    label: "Medium Risk",
    className: "risk-medium",
    icon: AlertCircle,
  },
  high: {
    label: "High Risk",
    className: "risk-high",
    icon: AlertTriangle,
  },
};

export const RiskBadge = ({ level, showIcon = true, percentage }: RiskBadgeProps) => {
  const config = riskConfig[level];
  const Icon = config.icon;

  return (
    <span className={`risk-badge ${config.className}`}>
      {showIcon && <Icon className="w-3.5 h-3.5" />}
      <span>{percentage !== undefined ? `${percentage}% Risk` : config.label}</span>
    </span>
  );
};
