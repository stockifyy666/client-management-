"use client";

import { useState, useEffect } from "react";
import {
  Users,
  UserCheck,
  UserX,
  ArrowLeftRight,
  TrendingDown,
  RefreshCw,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell,
} from "recharts";
import { supabase } from "@/lib/supabase";
import StatCard from "@/components/StatCard";
import GroupBar from "@/components/GroupBar";
import { GROUP_TIERS } from "@/lib/groups";
import type { GroupTier } from "@/types";

// Solid hex colors for Recharts (SVG can't read CSS variables)
const CHART_TIER_COLORS: Record<GroupTier, string> = {
  Basic:     "#71717a",
  Bronze:    "#b45309",
  Standard:  "#3b82f6",
  Silver:    "#94a3b8",
  Gold:      "#f59e0b",
  Platinum:  "#6366f1",
  Signature: "#8b5cf6",
  Diamond:   "#06b6d4",
};

interface Stats {
  total: number;
  active: number;
  closed: number;
  added: number;
  notAdded: number;
  lowWorth: number;
  pendingTransfers: number;
  byGroup: Partial<Record<GroupTier, number>>;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState("");

  useEffect(() => {
    setNow(new Date().toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    }));
  }, []);

  useEffect(() => {
    async function fetchStats() {
      // All count-only queries — no row data fetched, no 1,000-row cap
      const [
        totalRes, activeRes, closedRes,
        addedRes, notAddedRes, lowWorthRes,
        transfersRes,
        ...tierResults
      ] = await Promise.all([
        supabase.from("clients").select("id", { count: "exact", head: true }),
        supabase.from("clients").select("id", { count: "exact", head: true }).eq("account_status", "Active"),
        supabase.from("clients").select("id", { count: "exact", head: true }).neq("account_status", "Active"),
        supabase.from("clients").select("id", { count: "exact", head: true }).not("current_group", "is", null).eq("account_status", "Active"),
        supabase.from("clients").select("id", { count: "exact", head: true }).is("current_group", null).eq("account_status", "Active"),
        supabase.from("clients").select("id", { count: "exact", head: true }).eq("account_status", "Active").not("current_group", "is", null).lt("nw", 25000).gt("nw", -25000),
        supabase.from("transfers").select("id", { count: "exact", head: true }).eq("status", "pending"),
        // Per-tier distribution (required_group counts)
        ...GROUP_TIERS.map((tier) =>
          supabase.from("clients").select("id", { count: "exact", head: true }).eq("required_group", tier)
        ),
      ]);

      const byGroup: Partial<Record<GroupTier, number>> = {};
      GROUP_TIERS.forEach((tier, i) => { byGroup[tier] = tierResults[i].count ?? 0; });

      setStats({
        total: totalRes.count ?? 0,
        active: activeRes.count ?? 0,
        closed: closedRes.count ?? 0,
        added: addedRes.count ?? 0,
        notAdded: notAddedRes.count ?? 0,
        lowWorth: lowWorthRes.count ?? 0,
        pendingTransfers: transfersRes.count ?? 0,
        byGroup,
      });
      setLoading(false);
    }
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-96">
        <div className="w-5 h-5 border-2 border-border-default border-t-accent rounded-full animate-spin" />
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div className="p-8 w-full animate-slide-up">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-text-primary">Dashboard</h1>
        <p className="text-sm text-text-muted mt-1">{now}</p>
      </div>

      {/* Top stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Total Clients"
          value={stats.total}
          sub={`${stats.active.toLocaleString()} active · ${stats.closed.toLocaleString()} closed`}
          icon={Users}
        />
        <StatCard
          label="Added to WhatsApp"
          value={stats.added}
          sub={`${stats.total ? ((stats.added / stats.total) * 100).toFixed(1) : 0}% of total`}
          icon={UserCheck}
          accent
        />
        <StatCard
          label="Not Added"
          value={stats.notAdded}
          sub="Active clients without WA group"
          icon={UserX}
          warning
        />
        <StatCard
          label="Pending Transfers"
          value={stats.pendingTransfers}
          sub="Awaiting confirmation"
          icon={ArrowLeftRight}
          danger={stats.pendingTransfers > 0}
        />
      </div>

      {/* Second row */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <StatCard
          label="Low Worth"
          value={stats.lowWorth}
          sub="Active clients below Rs 25,000"
          icon={TrendingDown}
          warning={stats.lowWorth > 0}
        />
        <StatCard
          label="Active Accounts"
          value={stats.active}
          sub={`${stats.closed} closed`}
          icon={UserCheck}
        />
        <StatCard
          label="WA Coverage"
          value={`${stats.total > 0 ? ((stats.added / stats.total) * 100).toFixed(1) : 0}%`}
          sub="Clients with a WhatsApp group"
          icon={RefreshCw}
        />
      </div>

      {/* Group distribution */}
      <GroupBar byGroup={stats.byGroup} total={stats.total} />

      {/* Charts */}
      {(() => {
        const tierData = GROUP_TIERS.map((tier) => ({
          tier,
          short: tier.length > 6 ? tier.slice(0, 4) : tier,
          count: stats.byGroup[tier] ?? 0,
        }));

        const waData = [
          { name: "In WA Group", value: stats.added,    color: "#22c55e" },
          { name: "Not Added",   value: stats.notAdded, color: "#f59e0b" },
          { name: "Closed",      value: stats.closed,   color: "#52525b" },
        ].filter((d) => d.value > 0);

        const tooltipStyle = {
          backgroundColor: "var(--color-bg-raised)",
          border: "1px solid var(--color-border-subtle)",
          borderRadius: 6,
          fontSize: 12,
          color: "var(--color-text-primary)",
          boxShadow: "none",
        };

        return (
          <div className="mt-4 grid grid-cols-5 gap-4">
            {/* Bar chart — clients per tier */}
            <div className="col-span-3 bg-bg-surface border border-border-subtle rounded-lg p-5">
              <p className="text-xs text-text-secondary mb-4">Clients per Tier</p>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={tierData} barSize={28} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <XAxis
                    dataKey="short"
                    tick={{ fill: "var(--color-text-muted)", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    interval={0}
                  />
                  <YAxis
                    tick={{ fill: "var(--color-text-muted)", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v: number) => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v)}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(value) => [(value as number).toLocaleString(), "Clients"]}
                    labelFormatter={(label) => {
                      const str = String(label ?? "");
                      return tierData.find((d) => d.short === str)?.tier ?? str;
                    }}
                    cursor={{ fill: "rgba(255,255,255,0.04)" }}
                  />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {tierData.map((entry) => (
                      <Cell key={entry.tier} fill={CHART_TIER_COLORS[entry.tier as GroupTier]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Donut — WA coverage */}
            <div className="col-span-2 bg-bg-surface border border-border-subtle rounded-lg p-5">
              <p className="text-xs text-text-secondary mb-4">WA Coverage</p>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={waData}
                    cx="50%"
                    cy="45%"
                    innerRadius={54}
                    outerRadius={80}
                    paddingAngle={2}
                    dataKey="value"
                    strokeWidth={0}
                  >
                    {waData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(value) => [(value as number).toLocaleString(), ""]}
                  />
                </PieChart>
              </ResponsiveContainer>
              {/* Legend */}
              <div className="flex flex-col gap-1.5 mt-1">
                {waData.map((d) => (
                  <div key={d.name} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
                      <span className="text-xs text-text-secondary">{d.name}</span>
                    </div>
                    <span className="text-xs tabular text-text-primary font-medium">
                      {d.value.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Quick actions */}
      <div className="mt-6 p-5 bg-bg-surface border border-border-subtle rounded-lg">
        <h2 className="text-xs font-medium text-text-secondary mb-4">Quick Actions</h2>
        <div className="flex items-center gap-3">
          <a
            href="/upload"
            className="h-9 px-4 flex items-center gap-2 rounded bg-accent/10 border border-accent/20 text-accent text-sm hover:bg-accent hover:text-white transition-colors duration-120"
          >
            <RefreshCw size={14} strokeWidth={1.5} />
            Upload New Data
          </a>
          <a
            href="/transfers"
            className="h-9 px-4 flex items-center gap-2 rounded bg-bg-raised border border-border-default text-text-secondary text-sm hover:text-text-primary hover:border-border-strong transition-colors duration-120"
          >
            <ArrowLeftRight size={14} strokeWidth={1.5} />
            Review Transfers
          </a>
          <a
            href="/clients?filter=not_added"
            className="h-9 px-4 flex items-center gap-2 rounded bg-bg-raised border border-border-default text-text-secondary text-sm hover:text-text-primary hover:border-border-strong transition-colors duration-120"
          >
            <UserX size={14} strokeWidth={1.5} />
            Not Added List
          </a>
        </div>
      </div>
    </div>
  );
}
