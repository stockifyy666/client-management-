"use client";

import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { formatNW, GROUP_TIERS } from "@/lib/groups";
import TierBadge from "@/components/TierBadge";
import type { Client, GroupTier } from "@/types";
import { UserPlus, CheckCircle2, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 200;

export default function AddQueuePage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [tierFilter, setTierFilter] = useState<GroupTier | "All">("All");
  const [marking, setMarking] = useState<Set<string>>(new Set());
  const [markingAll, setMarkingAll] = useState(false);
  const [counts, setCounts] = useState<Partial<Record<GroupTier | "All", number>>>({});
  const [page, setPage] = useState(0);

  // Load per-tier counts via parallel queries
  async function loadCounts() {
    const results = await Promise.all(
      GROUP_TIERS.map((tier) =>
        supabase
          .from("clients")
          .select("id", { count: "exact", head: true })
          .is("current_group", null)
          .eq("account_status", "Active")
          .eq("required_group", tier)
      )
    );
    const c: Partial<Record<GroupTier | "All", number>> = {};
    GROUP_TIERS.forEach((tier, i) => { c[tier] = results[i].count ?? 0; });
    c["All"] = GROUP_TIERS.reduce((sum, t) => sum + (c[t] ?? 0), 0);
    setCounts(c);
  }

  const fetchPage = useCallback(async (p: number, tier: GroupTier | "All") => {
    setLoading(true);
    const offset = p * PAGE_SIZE;
    let q = supabase
      .from("clients")
      .select("*", { count: "exact" })
      .is("current_group", null)
      .eq("account_status", "Active")
      .order("nw", { ascending: false })
      .order("id")
      .range(offset, offset + PAGE_SIZE - 1);
    if (tier !== "All") q = q.eq("required_group", tier);
    const { data, count } = await q;
    setClients((data as Client[]) ?? []);
    setTotal(count ?? 0);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadCounts();
    fetchPage(0, "All");
  }, []);

  function handleTierChange(tier: GroupTier | "All") {
    setTierFilter(tier);
    setPage(0);
    fetchPage(0, tier);
  }

  function goToPage(p: number) {
    setPage(p);
    fetchPage(p, tierFilter);
  }

  async function markAdded(client: Client) {
    setMarking((s) => new Set(s).add(client.id));
    await supabase
      .from("clients")
      .update({ current_group: client.required_group })
      .eq("id", client.id);
    setClients((prev) => prev.filter((c) => c.id !== client.id));
    setTotal((t) => t - 1);
    const tier = client.required_group as GroupTier;
    setCounts((prev) => ({
      ...prev,
      [tier]: Math.max(0, (prev[tier] ?? 1) - 1),
      All: Math.max(0, (prev["All"] ?? 1) - 1),
    }));
    setMarking((s) => { const n = new Set(s); n.delete(client.id); return n; });
  }

  async function markTierAllAdded() {
    if (tierFilter === "All") return;
    setMarkingAll(true);
    // Single DB update for all matching clients
    await supabase
      .from("clients")
      .update({ current_group: tierFilter })
      .is("current_group", null)
      .eq("account_status", "Active")
      .eq("required_group", tierFilter);
    const removed = counts[tierFilter] ?? 0;
    setCounts((prev) => ({
      ...prev,
      [tierFilter]: 0,
      All: Math.max(0, (prev["All"] ?? removed) - removed),
    }));
    setClients([]);
    setTotal(0);
    setMarkingAll(false);
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const start = page * PAGE_SIZE + 1;
  const end = Math.min((page + 1) * PAGE_SIZE, total);

  function getPageRange(): (number | "…")[] {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i);
    const range: (number | "…")[] = [0];
    if (page > 3) range.push("…");
    for (let i = Math.max(1, page - 1); i <= Math.min(totalPages - 2, page + 1); i++) range.push(i);
    if (page < totalPages - 4) range.push("…");
    range.push(totalPages - 1);
    return range;
  }

  return (
    <div className="p-8 w-full animate-slide-up">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-text-primary">Add Queue</h1>
        <p className="text-sm text-text-muted mt-1">
          Active clients not yet added to any WhatsApp group
        </p>
      </div>

      {/* Tier filter tabs */}
      <div className="flex items-center gap-1.5 flex-wrap mb-4">
        <button
          onClick={() => handleTierChange("All")}
          className={cn(
            "h-7 px-3 rounded-full text-xs font-medium transition-all duration-120",
            tierFilter === "All"
              ? "bg-text-primary text-bg-surface"
              : "bg-bg-raised text-text-muted hover:text-text-secondary"
          )}
        >
          All{" "}
          <span className="ml-1 opacity-70 tabular">
            {(counts["All"] ?? 0).toLocaleString()}
          </span>
        </button>
        {GROUP_TIERS.map((tier) => {
          const count = counts[tier] ?? 0;
          if (count === 0 && tierFilter !== tier) return null;
          const isActive = tierFilter === tier;
          const cv = `var(--color-tier-${tier.toLowerCase()})`;
          return (
            <button
              key={tier}
              onClick={() => handleTierChange(tier)}
              className="h-7 px-3 rounded-full text-xs font-medium transition-all duration-120"
              style={
                isActive
                  ? { backgroundColor: cv, color: "#fff" }
                  : { backgroundColor: `color-mix(in srgb, ${cv} 15%, transparent)`, color: cv }
              }
            >
              {tier}{" "}
              <span className="ml-1 opacity-80 tabular">{count.toLocaleString()}</span>
            </button>
          );
        })}
      </div>

      {/* Table */}
      <div className="bg-bg-surface border border-border-subtle rounded-lg overflow-hidden">
        {loading ? (
          <div className="py-20 flex items-center justify-center">
            <div className="w-5 h-5 border-2 border-border-default border-t-accent rounded-full animate-spin" />
          </div>
        ) : clients.length === 0 ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <CheckCircle2 size={32} strokeWidth={1} className="text-success" />
            <p className="text-sm text-text-muted">
              {tierFilter === "All"
                ? "All clients have been added to groups"
                : `No pending adds for ${tierFilter}`}
            </p>
          </div>
        ) : (
          <>
            {/* Toolbar */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-border-subtle">
              <div className="flex items-center gap-2">
                <UserPlus size={14} strokeWidth={1.5} className="text-text-muted" />
                <span className="text-xs text-text-muted">
                  <span className="text-text-secondary font-medium tabular">
                    {total.toLocaleString()}
                  </span>{" "}
                  clients to add{tierFilter !== "All" && ` to ${tierFilter}`}
                </span>
              </div>
              {tierFilter !== "All" && (
                <button
                  onClick={markTierAllAdded}
                  disabled={markingAll}
                  className="h-7 px-3 rounded text-xs bg-accent/10 text-accent hover:bg-accent/20 disabled:opacity-50 transition-colors font-medium"
                >
                  {markingAll ? "Marking…" : `Mark all ${tierFilter} as added`}
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-bg-raised">
                    {["#", "Code", "Name", "NW", "Required Group", "Contact", ""].map((h, i) => (
                      <th
                        key={i}
                        className={cn(
                          "px-4 py-2.5 text-2xs font-medium text-text-muted border-b border-border-subtle",
                          i === 0 || i === 3 ? "text-right" : "text-left"
                        )}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {clients.map((c, i) => {
                    const cv = `var(--color-tier-${(c.required_group as string).toLowerCase()})`;
                    return (
                      <tr
                        key={c.id}
                        className="border-b border-border-subtle hover:bg-bg-raised transition-colors duration-80 last:border-0"
                        style={{ borderLeft: `2px solid ${cv}` }}
                      >
                        <td className="px-4 py-2.5 text-xs text-text-muted tabular text-right w-10 select-none">
                          {page * PAGE_SIZE + i + 1}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-xs text-text-secondary tabular">
                          {c.code}
                        </td>
                        <td className="px-4 py-2.5 text-sm text-text-primary max-w-[200px] truncate">
                          {c.name.replace(/\s*\[\d+\]\s*$/, "")}
                        </td>
                        <td className="px-4 py-2.5 tabular text-sm font-medium text-text-primary text-right">
                          {formatNW(c.nw)}
                        </td>
                        <td className="px-4 py-2.5">
                          <TierBadge tier={c.required_group as GroupTier} />
                        </td>
                        <td className="px-4 py-2.5 font-mono text-xs text-text-muted tabular">
                          {c.contact || "—"}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <button
                            onClick={() => markAdded(c)}
                            disabled={marking.has(c.id)}
                            className="h-6 px-2.5 rounded text-2xs font-medium bg-success/10 text-success hover:bg-success/20 disabled:opacity-40 transition-colors"
                          >
                            {marking.has(c.id) ? "…" : "Added ✓"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Footer: count + pagination */}
            <div className="px-4 py-3 border-t border-border-subtle flex items-center justify-between gap-4">
              <span className="text-xs text-text-muted tabular shrink-0">
                <span className="text-text-secondary font-medium">{start.toLocaleString()}–{end.toLocaleString()}</span>
                {" of "}
                <span className="text-text-secondary font-medium">{total.toLocaleString()}</span>
                {" clients"}
              </span>

              {totalPages > 1 && (
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => goToPage(page - 1)}
                    disabled={page === 0}
                    className="h-7 w-7 flex items-center justify-center rounded border border-border-default text-text-muted hover:text-text-primary disabled:opacity-30 transition-colors"
                  >
                    <ChevronLeft size={14} />
                  </button>

                  {getPageRange().map((p, i) =>
                    p === "…" ? (
                      <span key={`el-${i}`} className="h-7 w-7 flex items-center justify-center text-xs text-text-muted">…</span>
                    ) : (
                      <button
                        key={p}
                        onClick={() => goToPage(p as number)}
                        className={cn(
                          "h-7 min-w-[28px] px-1.5 flex items-center justify-center rounded text-xs tabular transition-colors",
                          page === p
                            ? "bg-accent text-white font-medium"
                            : "border border-border-default text-text-muted hover:text-text-primary"
                        )}
                      >
                        {(p as number) + 1}
                      </button>
                    )
                  )}

                  <button
                    onClick={() => goToPage(page + 1)}
                    disabled={page >= totalPages - 1}
                    className="h-7 w-7 flex items-center justify-center rounded border border-border-default text-text-muted hover:text-text-primary disabled:opacity-30 transition-colors"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
