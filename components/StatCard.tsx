"use client";

import { type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  label: string;
  value: string | number;
  sub?: string;
  icon?: LucideIcon;
  accent?: boolean;
  danger?: boolean;
  warning?: boolean;
}

export default function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  accent,
  danger,
  warning,
}: Props) {
  return (
    <div className="bg-bg-surface border border-border-subtle rounded-lg p-5 flex flex-col gap-3 hover:border-border-default transition-colors duration-120">
      <div className="flex items-start justify-between">
        <span className="text-xs text-text-secondary">{label}</span>
        {Icon && (
          <Icon
            size={15}
            strokeWidth={1.5}
            className={cn(
              accent ? "text-accent" :
              danger ? "text-danger" :
              warning ? "text-warning" :
              "text-text-muted"
            )}
          />
        )}
      </div>
      <div>
        <span
          className={cn(
            "tabular font-semibold text-3xl leading-none",
            accent ? "text-accent" :
            danger ? "text-danger" :
            warning ? "text-warning" :
            "text-text-primary"
          )}
        >
          {typeof value === "number" ? value.toLocaleString() : value}
        </span>
        {sub && (
          <span className="block mt-1.5 text-2xs text-text-muted">{sub}</span>
        )}
      </div>
    </div>
  );
}
