"use client";

import { useState } from "react";
import { formatNW } from "@/lib/groups";
import { formatDate } from "@/lib/utils";
import TierBadge from "./TierBadge";
import type { Client, GroupTier } from "@/types";
import { ChevronUp, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

type SortKey = "code" | "name" | "nw" | "required_group" | "open_date";

interface Props {
  clients: Client[];
  showCurrent?: boolean;
}

export default function ClientTable({ clients, showCurrent = false }: Props) {
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({
    key: "nw",
    dir: "desc",
  });

  const sorted = [...clients].sort((a, b) => {
    const dir = sort.dir === "asc" ? 1 : -1;
    if (sort.key === "nw") return (Math.abs(a.nw) - Math.abs(b.nw)) * dir;
    if (sort.key === "code") return a.code.localeCompare(b.code) * dir;
    if (sort.key === "name") return a.name.localeCompare(b.name) * dir;
    if (sort.key === "required_group")
      return a.required_group.localeCompare(b.required_group) * dir;
    if (sort.key === "open_date")
      return ((a.open_date ?? "").localeCompare(b.open_date ?? "")) * dir;
    return 0;
  });

  function toggleSort(key: SortKey) {
    setSort((s) =>
      s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: "desc" }
    );
  }

  function SortIcon({ col }: { col: SortKey }) {
    if (sort.key !== col)
      return <ChevronUp size={12} className="text-text-muted opacity-30" />;
    return sort.dir === "asc" ? (
      <ChevronUp size={12} className="text-accent" />
    ) : (
      <ChevronDown size={12} className="text-accent" />
    );
  }

  const Th = ({
    children,
    col,
    right,
  }: {
    children: React.ReactNode;
    col?: SortKey;
    right?: boolean;
  }) => (
    <th
      className={cn(
        "px-4 py-2.5 text-xs font-semibold text-text-primary border-b border-border-subtle select-none",
        right ? "text-right" : "text-left",
        col && "cursor-pointer hover:text-accent"
      )}
      onClick={() => col && toggleSort(col)}
    >
      <span className="inline-flex items-center gap-1">
        {children}
        {col && <SortIcon col={col} />}
      </span>
    </th>
  );

  return (
    <div className="overflow-x-auto">
      <table>
        <thead>
          <tr className="bg-bg-raised">
            <Th>#</Th>
            <Th col="code">Code</Th>
            <Th col="name">Name</Th>
            <Th col="nw" right>
              Net Worth
            </Th>
            <Th>CDC</Th>
            <Th col="required_group">Required</Th>
            {showCurrent && <Th>Current</Th>}
            <Th>Contact</Th>
            <Th col="open_date">Opened</Th>
            <Th>Status</Th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((c, i) => (
            <tr
              key={c.id}
              className={cn(
                "border-b border-border-subtle hover:bg-bg-raised transition-colors duration-80",
                "pl-0"
              )}
              style={{
                borderLeft: `2px solid var(--color-tier-${(c.required_group as string)?.toLowerCase() ?? "basic"})`,
              }}
            >
              <td className="px-4 py-2.5 text-xs text-text-muted tabular text-right w-10 select-none">
                {i + 1}
              </td>
              <td className="px-4 py-2.5 font-mono text-xs text-text-secondary tabular">
                {c.code}
              </td>
              <td className="px-4 py-2.5 text-sm text-text-primary max-w-[220px] truncate">
                {c.name.replace(/\s*\[\d+\]\s*$/, "")}
                <span className="ml-1.5 text-2xs text-text-muted tabular font-mono">
                  [{c.name.match(/\[(\d+)\]/)?.[1] ?? ""}]
                </span>
              </td>
              <td className="px-4 py-2.5 text-right tabular">
                <span className="text-sm font-medium text-text-primary">
                  {formatNW(c.nw)}
                </span>
              </td>
              <td className="px-4 py-2.5 tabular text-xs text-text-secondary">
                {c.cdc > 0 ? formatNW(c.cdc) : <span className="text-text-muted">—</span>}
              </td>
              <td className="px-4 py-2.5">
                <TierBadge tier={c.required_group as GroupTier} />
              </td>
              {showCurrent && (
                <td className="px-4 py-2.5">
                  <TierBadge tier={c.current_group as GroupTier | null} />
                </td>
              )}
              <td className="px-4 py-2.5 font-mono text-xs text-text-muted tabular">
                {c.contact || "—"}
              </td>
              <td className="px-4 py-2.5 text-xs text-text-muted">
                {formatDate(c.open_date)}
              </td>
              <td className="px-4 py-2.5">
                <span
                  className={cn(
                    "text-2xs px-1.5 py-0.5 rounded",
                    c.account_status === "Active"
                      ? "text-success bg-success/10"
                      : "text-text-muted bg-bg-raised"
                  )}
                >
                  {c.account_status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {sorted.length === 0 && (
        <div className="py-16 text-center text-text-muted text-sm">
          No clients found
        </div>
      )}
    </div>
  );
}
