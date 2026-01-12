import { cn } from "@/lib/utils";

interface ProgressBarProps {
  value: number;
  max?: number;
  variant?: "primary" | "ready" | "caution" | "warning";
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
  label?: string;
}

const variantStyles = {
  primary: "bg-primary",
  ready: "bg-ready",
  caution: "bg-caution",
  warning: "bg-warning",
};

const sizeStyles = {
  sm: "h-1.5",
  md: "h-2",
  lg: "h-3",
};

export const ProgressBar = ({
  value,
  max = 100,
  variant = "primary",
  size = "md",
  showLabel = false,
  label,
}: ProgressBarProps) => {
  const percentage = Math.min(Math.max((value / max) * 100, 0), 100);

  return (
    <div className="w-full space-y-1.5">
      {(showLabel || label) && (
        <div className="flex justify-between items-center text-sm">
          {label && <span className="text-muted-foreground">{label}</span>}
          {showLabel && <span className="text-foreground font-medium">{Math.round(percentage)}%</span>}
        </div>
      )}
      <div className={cn("progress-bar", sizeStyles[size])}>
        <div
          className={cn("progress-fill", variantStyles[variant])}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};
