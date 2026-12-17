"use client";

import { useState } from "react";
import { ArrowRight, Check, X } from "lucide-react";
import { TIER_COLORS } from "@/lib/groups";
import { formatNW } from "@/lib/groups";
import { formatRelative } from "@/lib/utils";
import { supabase } from "@/lib/supabase";
import type { Transfer, GroupTier } from "@/types";

interface Props {
  transfer: Transfer;
  onUpdate: () => void;
}

export default function TransferCard({ transfer, onUpdate }: Props) {
  const [loading, setLoading] = useState<"confirm" | "cancel" | null>(null);
  const c = transfer.client;

  async function confirm() {
    setLoading("confirm");
    await supabase
      .from("transfers")
      .update({ status: "confirmed", confirmed_at: new Date().toISOString() })
      .eq("id", transfer.id);

    // Update client's current_group
    await supabase
      .from("clients")
      .update({ current_group: transfer.to_group })
      .eq("id", transfer.client_id);

    // Log
    await supabase.from("activity_log").insert({
      client_id: transfer.client_id,
      action: "transfer_confirmed",
      details: { from: transfer.from_group, to: transfer.to_group },
    });

    setLoading(null);
    onUpdate();
  }

  async function cancel() {
    setLoading("cancel");
    await supabase
      .from("transfers")
      .update({ status: "cancelled" })
      .eq("id", transfer.id);
    setLoading(null);
    onUpdate();
  }

  return (
    <div className="flex items-center gap-4 px-4 py-3 border-b border-border-subtle hover:bg-bg-raised transition-colors duration-80 group"
      style={{ borderLeft: `2px solid ${TIER_COLORS[transfer.to_group as GroupTier]}` }}
    >
      {/* Client info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-text-primary truncate">
            {c?.name?.replace(/\s*\[\d+\]\s*$/, "") ?? "—"}
          </span>
          <span className="font-mono text-2xs text-text-muted tabular shrink-0">
            {c?.code}
          </span>
        </div>
        <div className="flex items-center gap-3 mt-1">
          <span className="tabular text-xs text-text-secondary font-medium">
            Rs {formatNW(c?.nw ?? 0)}
          </span>
          <span className="text-2xs text-text-muted">
            {formatRelative(transfer.created_at)}
          </span>
        </div>
      </div>

      {/* Transfer arrow */}
      <div className="flex items-center gap-2 shrink-0">
        <span
          className="text-2xs px-2 py-0.5 rounded font-medium"
          style={{
            color: TIER_COLORS[transfer.from_group as GroupTier],
            backgroundColor: `${TIER_COLORS[transfer.from_group as GroupTier]}18`,
          }}
        >
          {transfer.from_group}
        </span>
        <ArrowRight size={12} className="text-text-muted" />
        <span
          className="text-2xs px-2 py-0.5 rounded font-medium"
          style={{
            color: TIER_COLORS[transfer.to_group as GroupTier],
            backgroundColor: `${TIER_COLORS[transfer.to_group as GroupTier]}18`,
          }}
        >
          {transfer.to_group}
        </span>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity duration-120">
        <button
          onClick={cancel}
          disabled={loading !== null}
          className="h-7 w-7 flex items-center justify-center rounded border border-border-default text-text-muted hover:border-danger/40 hover:text-danger transition-colors duration-80"
        >
          <X size={13} strokeWidth={2} />
        </button>
        <button
          onClick={confirm}
          disabled={loading !== null}
          className="h-7 px-3 flex items-center gap-1.5 rounded bg-accent/10 border border-accent/20 text-accent text-xs font-medium hover:bg-accent hover:text-white transition-colors duration-120"
        >
          <Check size={12} strokeWidth={2.5} />
          {loading === "confirm" ? "…" : "Confirm"}
        </button>
      </div>
    </div>
  );
}
