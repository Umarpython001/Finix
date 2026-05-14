import * as React from "react";
import { cn } from "@/lib/utils";
import { ShieldCheck, ShieldAlert, Shield } from "lucide-react";

interface TrustScoreProps extends React.HTMLAttributes<HTMLDivElement> {
  score: number | null | undefined;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
}

export function TrustScore({ score, size = "md", showLabel = false, className, ...props }: TrustScoreProps) {
  if (score === null || score === undefined) {
    return (
      <div className={cn("flex items-center gap-1.5 text-muted-foreground", className)} {...props}>
        <Shield className={cn("opacity-50", size === "sm" ? "w-3.5 h-3.5" : size === "md" ? "w-4 h-4" : "w-5 h-5")} />
        <span className={cn("font-medium", size === "sm" ? "text-xs" : size === "md" ? "text-sm" : "text-base")}>
          No Score
        </span>
      </div>
    );
  }

  const numericScore = typeof score === "string" ? parseFloat(score) : score;
  const isHigh = numericScore >= 8.0;
  const isMedium = numericScore >= 5.0 && numericScore < 8.0;
  const isLow = numericScore < 5.0;

  const Icon = isHigh ? ShieldCheck : isLow ? ShieldAlert : Shield;
  
  return (
    <div 
      className={cn(
        "flex items-center gap-1.5 font-medium rounded-full px-2 py-0.5 w-fit border",
        isHigh && "bg-green-50 text-green-700 border-green-200 dark:bg-green-950/30 dark:text-green-400 dark:border-green-900",
        isMedium && "bg-yellow-50 text-yellow-700 border-yellow-200 dark:bg-yellow-950/30 dark:text-yellow-400 dark:border-yellow-900",
        isLow && "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/30 dark:text-red-400 dark:border-red-900",
        size === "sm" && "text-xs",
        size === "md" && "text-sm",
        size === "lg" && "text-base px-3 py-1",
        className
      )}
      {...props}
    >
      <Icon className={cn(size === "sm" ? "w-3.5 h-3.5" : size === "md" ? "w-4 h-4" : "w-5 h-5")} />
      <span>{numericScore.toFixed(1)}</span>
      {showLabel && <span className="ml-1 opacity-80 text-xs font-normal">Trust Score</span>}
    </div>
  );
}
