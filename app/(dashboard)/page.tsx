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
  BarChart, Bar, XAxis, YAxis, ResponsiveContainer, LabelList,
  PieChart, Pie, Cell,
} from "recharts";
import { supabase } from "@/lib/supabase";
import StatCard from "@/components/StatCard";
import GroupBar from "@/components/GroupBar";
import { GROUP_TIERS, TIER_COLORS } from "@/lib/groups";
import type { GroupTier } from "@/types";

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
        activeRes, closedRes,
        addedRes, notAddedRes, lowWorthRes,
        transfersRes,
        ...tierResults
      ] = await Promise.all([
        supabase.from("clients").select("id", { count: "exact", head: true }).eq("account_status", "Active"),
        supabase.from("clients").select("id", { count: "exact", head: true }).neq("account_status", "Active"),
        supabase.from("clients").select("id", { count: "exact", head: true }).not("current_group", "is", null).eq("account_status", "Active"),
        supabase.from("clients").select("id", { count: "exact", head: true }).is("current_group", null).eq("account_status", "Active"),
        supabase.from("clients").select("id", { count: "exact", head: true }).eq("account_status", "Active").not("current_group", "is", null).lt("nw", 25000).gt("nw", -25000),
        supabase.from("transfers").select("id", { count: "exact", head: true }).eq("status", "pending"),
        // Per-tier distribution (required_group counts)
        ...GROUP_TIERS.map((tier) =>
          supabase.from("clients").select("id", { count: "exact", head: true }).eq("account_status", "Active").eq("required_group", tier)
        ),
      ]);

      const byGroup: Partial<Record<GroupTier, number>> = {};
      GROUP_TIERS.forEach((tier, i) => { byGroup[tier] = tierResults[i].count ?? 0; });

      setStats({
        total: activeRes.count ?? 0,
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
          sub="Active accounts"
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
          label="Closed Accounts"
          value={stats.closed}
          sub="Kept out of all client lists"
          icon={UserX}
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
        const percent = (n: number) => (stats.total ? ((n / stats.total) * 100).toFixed(1) : "0.0") + "%";

        const tierData = GROUP_TIERS.map((tier) => {
          const count = stats.byGroup[tier] ?? 0;
          return { tier, count, label: `${count.toLocaleString()} · ${percent(count)}` };
        });

        const waData = [
          { name: "In WA Group", value: stats.added,    color: "var(--color-success)" },
          { name: "Not Added",   value: stats.notAdded, color: "var(--color-warning)" },
        ];

        return (
          <div className="mt-4 grid grid-cols-5 gap-4">
            {/* Bar chart: clients per tier, values printed so nothing needs hovering */}
            <div className="col-span-3 bg-bg-surface border border-border-subtle rounded-lg p-5">
              <p className="text-sm font-medium text-text-primary mb-4">Clients per Tier</p>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart
                  data={tierData}
                  layout="vertical"
                  accessibilityLayer={false}
                  margin={{ top: 0, right: 96, left: 0, bottom: 0 }}
                >
                  <XAxis type="number" hide />
                  <YAxis
                    type="category"
                    dataKey="tier"
                    width={80}
                    tick={{ fill: "var(--color-text-secondary)", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    interval={0}
                  />
                  <Bar dataKey="count" barSize={18} radius={[0, 4, 4, 0]} minPointSize={3} isAnimationActive={false}>
                    {tierData.map((entry) => (
                      <Cell key={entry.tier} fill={TIER_COLORS[entry.tier]} />
                    ))}
                    <LabelList dataKey="label" position="right" fill="var(--color-text-primary)" fontSize={12} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Donut: WhatsApp coverage */}
            <div className="col-span-2 bg-bg-surface border border-border-subtle rounded-lg p-5">
              <p className="text-sm font-medium text-text-primary mb-4">WA Coverage</p>
              <div className="relative">
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart accessibilityLayer={false}>
                    <Pie
                      data={waData}
                      innerRadius={72}
                      outerRadius={100}
                      dataKey="value"
                      strokeWidth={0}
                      minAngle={6}
                      isAnimationActive={false}
                    >
                      {waData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-2xl font-semibold tabular text-text-primary">{percent(stats.added)}</span>
                  <span className="text-xs text-text-secondary">in a group</span>
                </div>
              </div>
              <div className="mt-4 space-y-2">
                {waData.map((d) => (
                  <div key={d.name} className="flex items-center gap-2 text-sm">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
                    <span className="text-text-secondary">{d.name}</span>
                    <span className="ml-auto tabular font-medium text-text-primary">{d.value.toLocaleString()}</span>
                    <span className="w-14 text-right tabular text-text-secondary">{percent(d.value)}</span>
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
