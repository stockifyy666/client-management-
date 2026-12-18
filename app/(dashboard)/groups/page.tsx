"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { GROUP_TIERS, TIER_COLORS, TIER_THRESHOLDS, formatNW } from "@/lib/groups";
import type { GroupTier } from "@/types";
import { Users, ArrowUpRight, ArrowDownRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface GroupStat {
  tier: GroupTier;
  required: number;
  current: number;
  pending_in: number;
  pending_out: number;
  threshold: number;
}

export default function GroupsPage() {
  const [stats, setStats] = useState<GroupStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState<GroupTier>("Basic");
  const [totalClients, setTotalClients] = useState(0);

  useEffect(() => {
    async function load() {
      // Fetch all clients in 1,000-row batches (Supabase default cap)
      let allClients: { required_group: string; current_group: string | null }[] = [];
      let from = 0;
      const batch = 1000;
      while (true) {
        const { data } = await supabase
          .from("clients")
          .select("required_group, current_group")
          .eq("account_status", "Active")
          .order("id")
          .range(from, from + batch - 1);
        if (!data || data.length === 0) break;
        allClients = [...allClients, ...data];
        if (data.length < batch) break;
        from += batch;
      }

      const transfersRes = await supabase
        .from("transfers")
        .select("from_group, to_group")
        .eq("status", "pending");

      const clients = allClients;
      const transfers = transfersRes.data ?? [];
      setTotalClients(clients.length);
      setStats(GROUP_TIERS.map((tier) => ({
        tier,
        required:    clients.filter((c) => c.required_group === tier).length,
        current:     clients.filter((c) => c.current_group === tier).length,
        pending_in:  transfers.filter((t) => t.to_group === tier).length,
        pending_out: transfers.filter((t) => t.from_group === tier).length,
        threshold:   TIER_THRESHOLDS[tier],
      })));
      setLoading(false);
    }
    load();
  }, []);

  const selected = stats.find((s) => s.tier === active);
  const color = TIER_COLORS[active];
  const pct = selected && selected.required > 0
    ? Math.round((selected.current / selected.required) * 100)
    : 0;

  return (
    <div className="p-8 w-full animate-slide-up">

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-text-primary">WhatsApp Groups</h1>
        <p className="text-sm text-text-muted mt-1">
          {totalClients > 0 ? `${totalClients.toLocaleString()} total clients across 8 tiers` : "Group capacity and pending movements"}
        </p>
      </div>

      {loading ? (
        <div className="py-20 flex items-center justify-center">
          <div className="w-5 h-5 border-2 border-border-default border-t-accent rounded-full animate-spin" />
        </div>
      ) : (
        <>
          {/* Tab bar — same style as Transfers */}
          <div className="flex items-center gap-1 bg-bg-raised border border-border-subtle rounded p-0.5 w-fit mb-8 overflow-x-auto">
            {stats.map((s) => {
              const isActive = s.tier === active;
              const cv = `var(--color-tier-${s.tier.toLowerCase()})`;
              return (
                <button
                  key={s.tier}
                  onClick={() => setActive(s.tier)}
                  className={cn(
                    "h-7 px-3 rounded text-xs flex items-center gap-2 transition-colors duration-80 shrink-0",
                    isActive
                      ? "bg-bg-overlay text-text-primary font-medium"
                      : "text-text-muted hover:text-text-secondary"
                  )}
                >
                  {s.tier}
                  <span
                    className="tabular text-2xs px-1.5 py-px rounded font-semibold"
                    style={isActive
                      ? { backgroundColor: `color-mix(in srgb, ${cv} 15%, transparent)`, color: cv }
                      : { backgroundColor: "transparent", color: "var(--color-text-muted)" }
                    }
                  >
                    {s.required}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Detail panel */}
          {selected && (
            <>
              {/* Tier label row */}
              <div className="flex items-center gap-3 mb-8">
                <div className="w-4 h-4 rounded-full" style={{ backgroundColor: color }} />
                <span className="text-xl font-bold text-text-primary">{selected.tier}</span>
                <span className="text-base text-text-muted">· Rs {formatNW(selected.threshold)}+ net worth</span>
              </div>

              {/* Big stat cards */}
              <div className="grid grid-cols-4 gap-6 mb-8">

                {/* Eligible */}
                <div>
                  <div className="text-xs font-semibold uppercase tracking-widest text-text-muted mb-3">
                    Eligible Clients
                  </div>
                  <div
                    className="tabular text-7xl font-black leading-none"
                    style={{ color }}
                  >
                    {selected.required.toLocaleString()}
                  </div>
                  <div className="text-sm text-text-muted mt-3">
                    Net worth ≥ Rs {formatNW(selected.threshold)}
                  </div>
                </div>

                {/* In group */}
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-text-muted mb-3">
                    <Users size={12} strokeWidth={2} />
                    In Group
                  </div>
                  <div className="tabular text-7xl font-black leading-none text-text-primary">
                    {selected.current.toLocaleString()}
                  </div>
                  <div className="text-sm text-text-muted mt-3">
                    {selected.required - selected.current > 0
                      ? <span className="text-warning font-medium">{(selected.required - selected.current).toLocaleString()} still to add</span>
                      : <span className="text-success font-medium">All added</span>}
                  </div>
                </div>

                {/* Moving in */}
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-text-muted mb-3">
                    <ArrowUpRight size={12} strokeWidth={2} />
                    Moving In
                  </div>
                  <div className={cn(
                    "tabular text-7xl font-black leading-none",
                    selected.pending_in > 0 ? "text-success" : "text-text-muted"
                  )}>
                    {selected.pending_in > 0 ? `+${selected.pending_in}` : "—"}
                  </div>
                  <div className="text-sm text-text-muted mt-3">pending transfers in</div>
                </div>

                {/* Moving out */}
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-text-muted mb-3">
                    <ArrowDownRight size={12} strokeWidth={2} />
                    Moving Out
                  </div>
                  <div className={cn(
                    "tabular text-7xl font-black leading-none",
                    selected.pending_out > 0 ? "text-warning" : "text-text-muted"
                  )}>
                    {selected.pending_out > 0 ? `-${selected.pending_out}` : "—"}
                  </div>
                  <div className="text-sm text-text-muted mt-3">pending transfers out</div>
                </div>
              </div>

              {/* Progress bar */}
              <div className="mb-10">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-text-muted font-medium">Group fill rate</span>
                  <span className="tabular text-sm font-semibold text-text-secondary">
                    {selected.current.toLocaleString()} / {selected.required.toLocaleString()}
                    <span className="text-text-muted font-normal ml-2">({pct}%)</span>
                  </span>
                </div>
                <div className="h-2 bg-bg-raised rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${pct}%`, backgroundColor: color }}
                  />
                </div>
              </div>

              {/* Summary totals */}
              <div className="grid grid-cols-4 gap-6 pt-6 border-t border-border-subtle">
                {[
                  { label: "Total eligible (all tiers)", value: stats.reduce((a, s) => a + s.required, 0) },
                  { label: "Total in groups", value: stats.reduce((a, s) => a + s.current, 0) },
                  { label: "Pending adds", value: stats.reduce((a, s) => a + (s.required - s.current), 0) },
                  { label: "Active transfers", value: stats.reduce((a, s) => a + s.pending_in + s.pending_out, 0) },
                ].map(({ label, value }) => (
                  <div key={label}>
                    <div className="text-xs text-text-muted mb-1">{label}</div>
                    <div className="tabular text-2xl font-bold text-text-primary">{value.toLocaleString()}</div>
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
