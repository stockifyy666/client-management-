"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import TransferCard from "@/components/TransferCard";
import { ArrowLeftRight, CheckCircle2 } from "lucide-react";
import type { Transfer } from "@/types";
import { cn } from "@/lib/utils";

const TABS = ["pending", "confirmed", "cancelled"] as const;
type Tab = (typeof TABS)[number];

export default function TransfersPage() {
  const [tab, setTab] = useState<Tab>("pending");
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [loading, setLoading] = useState(true);
  const [counts, setCounts] = useState<Record<Tab, number>>({
    pending: 0,
    confirmed: 0,
    cancelled: 0,
  });

  useEffect(() => {
    fetchTransfers();
    fetchCounts();
  }, [tab]);

  async function fetchTransfers() {
    setLoading(true);
    const query = () =>
      supabase
        .from("transfers")
        .select("*, client:clients(id,code,name,nw,contact)")
        .eq("status", tab);
    let { data, error } = await query()
      .order("reminder_date", { ascending: true, nullsFirst: false })
      .order("note", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: false })
      .limit(200);
    // Still list transfers if the note columns have not been added yet
    if (error) ({ data } = await query().order("created_at", { ascending: false }).limit(200));
    setTransfers((data as Transfer[]) ?? []);
    setLoading(false);
  }

  async function fetchCounts() {
    const results = await Promise.all(
      TABS.map((t) =>
        supabase
          .from("transfers")
          .select("id", { count: "exact", head: true })
          .eq("status", t)
      )
    );
    setCounts({
      pending: results[0].count ?? 0,
      confirmed: results[1].count ?? 0,
      cancelled: results[2].count ?? 0,
    });
  }

  return (
    <div className="p-8 w-full animate-slide-up">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-text-primary">Transfers</h1>
        <p className="text-sm text-text-muted mt-1">
          Clients that need to move between WhatsApp groups
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 bg-bg-raised border border-border-subtle rounded p-0.5 w-fit mb-4">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              "h-7 px-3 rounded text-xs capitalize flex items-center gap-2 transition-colors duration-80",
              tab === t
                ? "bg-bg-overlay text-text-primary"
                : "text-text-muted hover:text-text-secondary"
            )}
          >
            {t}
            {counts[t] > 0 && (
              <span
                className={cn(
                  "tabular text-2xs px-1.5 py-px rounded",
                  t === "pending"
                    ? "bg-warning/15 text-warning"
                    : "bg-bg-overlay text-text-muted"
                )}
              >
                {counts[t]}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Transfer list */}
      <div className="bg-bg-surface border border-border-subtle rounded-lg overflow-hidden">
        {loading ? (
          <div className="py-20 flex items-center justify-center">
            <div className="w-5 h-5 border-2 border-border-default border-t-accent rounded-full animate-spin" />
          </div>
        ) : transfers.length === 0 ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <CheckCircle2 size={32} strokeWidth={1} className="text-text-muted" />
            <p className="text-sm text-text-muted">
              {tab === "pending" ? "No pending transfers" : `No ${tab} transfers`}
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between px-4 py-3 border-b border-border-subtle">
              <span className="text-xs text-text-muted">
                {transfers.length.toLocaleString()} transfer{transfers.length !== 1 ? "s" : ""}
              </span>
              {tab === "pending" && (
                <span className="text-2xs text-text-muted">
                  Hover a row to confirm or cancel
                </span>
              )}
            </div>
            {transfers.map((t) => (
              <TransferCard
                key={t.id}
                transfer={t}
                onUpdate={() => { fetchTransfers(); fetchCounts(); }}
              />
            ))}
          </>
        )}
      </div>
    </div>
  );
}
