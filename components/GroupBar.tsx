"use client";

import { GROUP_TIERS, TIER_COLORS } from "@/lib/groups";
import type { GroupTier } from "@/types";

interface Props {
  byGroup: Partial<Record<GroupTier, number>>;
  total: number;
}

export default function GroupBar({ byGroup, total }: Props) {
  if (!total) return null;

  return (
    <div className="bg-bg-surface border border-border-subtle rounded-lg p-5">
      <div className="flex items-center justify-between mb-4">
        <span className="text-xs text-text-secondary">Client Distribution by Group</span>
        <span className="text-2xs text-text-muted tabular">{total.toLocaleString()} total</span>
      </div>

      {/* Stacked bar */}
      <div className="flex h-2 rounded overflow-hidden gap-px mb-5">
        {GROUP_TIERS.map((tier) => {
          const count = byGroup[tier] ?? 0;
          const pct = (count / total) * 100;
          if (pct < 0.3) return null;
          return (
            <div
              key={tier}
              style={{ width: `${pct}%`, backgroundColor: TIER_COLORS[tier] }}
              title={`${tier}: ${count.toLocaleString()}`}
            />
          );
        })}
      </div>

      {/* Legend */}
      <div className="grid grid-cols-4 gap-y-3 gap-x-4">
        {GROUP_TIERS.map((tier) => {
          const count = byGroup[tier] ?? 0;
          const pct = total ? ((count / total) * 100).toFixed(1) : "0.0";
          return (
            <div key={tier} className="flex items-center gap-2">
              <div
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: TIER_COLORS[tier] }}
              />
              <div className="min-w-0">
                <div className="text-2xs text-text-secondary truncate">{tier}</div>
                <div className="tabular text-xs text-text-primary font-medium">
                  {count.toLocaleString()}
                  <span className="text-text-muted font-normal ml-1">{pct}%</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
