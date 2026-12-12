"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface TabItem {
  value: string;
  label: string;
  badge?: string | number;
}

interface TabsProps {
  items: TabItem[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

export function Tabs({ items, value, onChange, className }: TabsProps) {
  return (
    <div
      role="tablist"
      className={cn(
        "inline-flex flex-wrap items-center gap-1 rounded-xl border border-border bg-subtle p-1",
        className
      )}
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer",
              active
                ? "bg-surface text-primary shadow-xs"
                : "text-secondary hover:text-primary"
            )}
          >
            <span>{item.label}</span>
            {item.badge !== undefined && (
              <span className="rounded-md bg-subtle px-1.5 py-0.5 font-mono text-[11px] text-secondary">
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
