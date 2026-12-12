import * as React from "react";
import { cn } from "@/lib/utils";

interface ProgressBarProps {
  value: number;
  max?: number;
  tone?: "accent" | "success" | "warning" | "danger";
  className?: string;
}

export function ProgressBar({
  value,
  max = 100,
  tone = "accent",
  className,
}: ProgressBarProps) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  const tones: Record<NonNullable<ProgressBarProps["tone"]>, string> = {
    accent: "bg-accent",
    success: "bg-success",
    warning: "bg-warning",
    danger: "bg-danger",
  };

  return (
    <div
      className={cn(
        "h-2 w-full overflow-hidden rounded-full bg-subtle",
        className
      )}
    >
      <div
        className={cn("h-full rounded-full transition-all duration-300", tones[tone])}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
