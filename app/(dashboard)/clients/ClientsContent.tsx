"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Search, Filter, ChevronLeft, ChevronRight } from "lucide-react";
import { supabase } from "@/lib/supabase";
import ClientTable from "@/components/ClientTable";
import { GROUP_TIERS } from "@/lib/groups";
import type { Client, GroupTier } from "@/types";
import { cn } from "@/lib/utils";
import { useSearchParams } from "next/navigation";

const PAGE_SIZE = 200;
const STATUS_FILTERS = ["All", "Active", "Closed"] as const;

export default function ClientsContent() {
  const searchParams = useSearchParams();
  const initFilter = searchParams.get("filter") ?? "all";

  const [clients, setClients] = useState<Client[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [groupFilter, setGroupFilter] = useState<GroupTier | "All">("All");
  const [statusFilter, setStatusFilter] = useState<"All" | "Active" | "Closed">("Active");
  const [page, setPage] = useState(0);

  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchPage = useCallback(
    async (p: number, s: string) => {
      setLoading(true);
      const offset = p * PAGE_SIZE;

      let q = supabase
        .from("clients")
        .select("*", { count: "exact" })
        .order("nw", { ascending: false })
        .range(offset, offset + PAGE_SIZE - 1);

      if (statusFilter !== "All") q = q.eq("account_status", statusFilter);
      if (groupFilter !== "All") q = q.eq("required_group", groupFilter);
      if (initFilter === "not_added") q = q.is("current_group", null);
      if (s.trim()) {
        const term = s.trim().replace(/'/g, "''");
        q = q.or(`code.ilike.%${term}%,name.ilike.%${term}%,contact.ilike.%${term}%,normalized_contact.ilike.%${term}%`);
      }

      const { data, count } = await q;
      setClients((data as Client[]) ?? []);
      setTotal(count ?? 0);
      setLoading(false);
    },
    [groupFilter, statusFilter, initFilter]
  );

  // Refetch when filters change, reset page
  useEffect(() => {
    setPage(0);
    fetchPage(0, search);
  }, [groupFilter, statusFilter]);

  // Debounced search
  useEffect(() => {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      setPage(0);
      fetchPage(0, search);
    }, 300);
    return () => { if (searchTimer.current) clearTimeout(searchTimer.current); };
  }, [search]);

  function goToPage(p: number) {
    setPage(p);
    fetchPage(p, search);
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const start = page * PAGE_SIZE + 1;
  const end = Math.min((page + 1) * PAGE_SIZE, total);

  // Page number pills: show up to 7 around current
  function getPageRange() {
    const range: (number | "…")[] = [];
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i);
    }
    range.push(0);
    if (page > 3) range.push("…");
    for (let i = Math.max(1, page - 1); i <= Math.min(totalPages - 2, page + 1); i++) {
      range.push(i);
    }
    if (page < totalPages - 4) range.push("…");
    range.push(totalPages - 1);
    return range;
  }

  return (
    <div className="p-8 animate-slide-up">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-text-primary">Clients</h1>
        <p className="text-sm text-text-muted mt-1">
          {initFilter === "not_added"
            ? "Active clients not yet added to any WhatsApp group"
            : "All client accounts"}
        </p>
      </div>

      {/* Filters */}
      <div className="bg-bg-surface border border-border-subtle rounded-lg mb-4">
        <div className="flex items-center gap-3 p-3 border-b border-border-subtle">
          <div className="relative flex-1 max-w-xs">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" strokeWidth={1.5} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Trading ID or phone number"
              className="w-full h-9 pl-9 pr-3 bg-bg-raised border border-border-default rounded text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent/50 transition-colors"
            />
          </div>
          <div className="flex items-center gap-1 bg-bg-raised border border-border-subtle rounded p-0.5">
            {STATUS_FILTERS.map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={cn(
                  "h-7 px-3 rounded text-xs transition-colors duration-80",
                  statusFilter === s ? "bg-bg-overlay text-text-primary" : "text-text-muted hover:text-text-secondary"
                )}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2 px-3 py-2.5 overflow-x-auto">
          <span className="text-2xs text-text-muted shrink-0 flex items-center gap-1.5">
            <Filter size={11} /> Group
          </span>
          <button
            onClick={() => setGroupFilter("All")}
            className={cn("h-6 px-2.5 rounded text-2xs shrink-0 transition-colors duration-80",
              groupFilter === "All" ? "bg-bg-overlay text-text-primary" : "text-text-muted hover:text-text-secondary")}
          >
            All
          </button>
          {GROUP_TIERS.map((tier) => {
            const isActive = groupFilter === tier;
            const cv = `var(--color-tier-${tier.toLowerCase()})`;
            return (
              <button
                key={tier}
                onClick={() => setGroupFilter(tier)}
                className={cn("shrink-0 h-7 px-3 rounded-full text-xs font-medium transition-all duration-120",
                  groupFilter !== "All" && !isActive ? "opacity-40" : "")}
                style={isActive
                  ? { backgroundColor: cv, color: "#fff" }
                  : { backgroundColor: `color-mix(in srgb, ${cv} 18%, transparent)`, color: cv }}
              >
                {tier}
              </button>
            );
          })}
        </div>
      </div>

      {/* Table */}
      <div className="bg-bg-surface border border-border-subtle rounded-lg overflow-hidden">
        {loading ? (
          <div className="py-20 flex items-center justify-center">
            <div className="w-5 h-5 border-2 border-border-default border-t-accent rounded-full animate-spin" />
          </div>
        ) : (
          <>
            <ClientTable clients={clients} showCurrent />

            {/* Footer: count + pagination */}
            <div className="px-4 py-3 border-t border-border-subtle flex items-center justify-between gap-4">
              <span className="text-xs text-text-muted tabular shrink-0">
                {total === 0 ? "No clients" : (
                  <>
                    <span className="text-text-secondary font-medium">{start.toLocaleString()}–{end.toLocaleString()}</span>
                    {" of "}
                    <span className="text-text-secondary font-medium">{total.toLocaleString()}</span>
                    {" clients"}
                  </>
                )}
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
                      <span key={`ellipsis-${i}`} className="h-7 w-7 flex items-center justify-center text-xs text-text-muted">…</span>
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
