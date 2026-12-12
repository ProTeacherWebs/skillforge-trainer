import * as React from "react";
import { cn, getScoreColorClass } from "@/lib/utils";

interface ScoreRingProps {
  score: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  className?: string;
}

export function ScoreRing({
  score,
  size = 88,
  strokeWidth = 7,
  label,
  className,
}: ScoreRingProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    clamped >= 80
      ? "stroke-success"
      : clamped >= 60
        ? "stroke-warning"
        : "stroke-danger";

  return (
    <div
      className={cn("inline-flex flex-col items-center gap-1.5", className)}
    >
      <div
        className="relative inline-flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            className="stroke-subtle"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className={cn("transition-all duration-500", strokeColor)}
          />
        </svg>
        <span
          className={cn(
            "absolute font-mono text-lg font-semibold",
            getScoreColorClass(clamped)
          )}
        >
          {clamped}
        </span>
      </div>
      {label && <span className="text-xs text-secondary">{label}</span>}
    </div>
  );
}
