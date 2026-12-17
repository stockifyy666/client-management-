"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { formatNW } from "@/lib/groups";
import TierBadge from "@/components/TierBadge";
import type { Client, GroupTier } from "@/types";
import { TrendingDown } from "lucide-react";

export default function LowWorthPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      let all: Client[] = [];
      let from = 0;
      const BATCH = 1000;
      while (true) {
        const { data } = await supabase
          .from("clients")
          .select("*")
          .not("current_group", "is", null)
          .lt("nw", 25000)
          .gt("nw", -25000)
          .eq("account_status", "Active")
          .order("nw", { ascending: false })
          .order("id")
          .range(from, from + BATCH - 1);
        if (!data || data.length === 0) break;
        all = [...all, ...(data as Client[])];
        if (data.length < BATCH) break;
        from += BATCH;
      }
      setClients(all);
      setLoading(false);
    }
    load();
  }, []);

  return (
    <div className="p-8 animate-slide-up">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-text-primary">Low Worth</h1>
        <p className="text-sm text-text-muted mt-1">
          Clients currently in a WA group whose net worth dropped below Rs 25,000 — requires follow-up
        </p>
      </div>

      <div className="bg-bg-surface border border-border-subtle rounded-lg overflow-hidden">
        {loading ? (
          <div className="py-20 flex items-center justify-center">
            <div className="w-5 h-5 border-2 border-border-default border-t-accent rounded-full animate-spin" />
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3 px-4 py-3 border-b border-border-subtle">
              <TrendingDown size={14} strokeWidth={1.5} className="text-warning" />
              <span className="text-xs text-text-secondary">
                {clients.length.toLocaleString()} clients below Rs 25,000
              </span>
            </div>

            <table>
              <thead>
                <tr className="bg-bg-raised">
                  {["Code", "Name", "NW / Balance", "Required Group", "Current Group", "Contact"].map(
                    (h) => (
                      <th
                        key={h}
                        className="px-4 py-2.5 text-left text-2xs font-medium text-text-muted border-b border-border-subtle"
                      >
                        {h}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody>
                {clients.map((c) => (
                  <tr
                    key={c.id}
                    className="border-b border-border-subtle hover:bg-bg-raised transition-colors duration-80"
                    style={{ borderLeft: "2px solid #f59e0b" }}
                  >
                    <td className="px-4 py-2.5 font-mono text-xs text-text-secondary tabular">
                      {c.code}
                    </td>
                    <td className="px-4 py-2.5 text-sm text-text-primary max-w-[200px] truncate">
                      {c.name.replace(/\s*\[\d+\]\s*$/, "")}
                    </td>
                    <td className="px-4 py-2.5 tabular text-sm font-medium text-warning">
                      Rs {formatNW(c.nw)}
                    </td>
                    <td className="px-4 py-2.5">
                      <TierBadge tier={c.required_group as GroupTier} />
                    </td>
                    <td className="px-4 py-2.5">
                      <TierBadge tier={c.current_group as GroupTier | null} />
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs text-text-muted tabular">
                      {c.contact || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {clients.length === 0 && (
              <div className="py-16 text-center text-sm text-text-muted">
                No low-worth clients found
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
