import { cn } from "@/lib/utils";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

interface SentimentBadgeProps {
  score: number | null | undefined;
  className?: string;
}

export function SentimentBadge({ score, className }: SentimentBadgeProps) {
  if (score === null || score === undefined) return null;

  const val = typeof score === "string" ? parseFloat(score) : score;
  const isPositive = val > 0.1;
  const isNegative = val < -0.1;

  return (
    <div
      className={cn(
        "flex items-center gap-1 text-xs px-1.5 py-0.5 rounded border font-medium",
        isPositive && "bg-green-50 text-green-700 border-green-200 dark:bg-green-950/30 dark:text-green-400 dark:border-green-900",
        isNegative && "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/30 dark:text-red-400 dark:border-red-900",
        !isPositive && !isNegative && "bg-muted text-muted-foreground border-border",
        className
      )}
      title={`Sentiment: ${val.toFixed(2)}`}
    >
      {isPositive ? <TrendingUp className="w-3 h-3" /> : isNegative ? <TrendingDown className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
      <span>{val > 0 ? "+" : ""}{val.toFixed(2)}</span>
    </div>
  );
}
