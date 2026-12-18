"use client";

import { useState } from "react";
import { ArrowRight, Bell, Check, StickyNote, X } from "lucide-react";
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
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState(transfer.note ?? "");
  const [reminder, setReminder] = useState(transfer.reminder_date ?? "");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const today = new Date().toLocaleDateString("en-CA"); // local YYYY-MM-DD
  const due = transfer.status === "pending" && !!transfer.reminder_date && transfer.reminder_date <= today;

  async function saveNote(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaveError("");
    const { error } = await supabase
      .from("transfers")
      .update({ note: note.trim() || null, reminder_date: reminder || null })
      .eq("id", transfer.id);
    setSaving(false);
    if (error) {
      setSaveError(error.message);
      return;
    }
    setEditing(false);
    onUpdate();
  }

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
    <div
      className="border-b border-border-subtle hover:bg-bg-raised transition-colors duration-80 group"
      style={{ borderLeft: `2px solid ${TIER_COLORS[transfer.to_group as GroupTier]}` }}
    >
    <div className="flex items-center gap-4 px-4 py-3">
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
        {(transfer.note || transfer.reminder_date) && (
          <div className="flex items-center gap-3 mt-1.5 text-xs">
            {transfer.reminder_date && (
              <span className={`flex items-center gap-1 tabular shrink-0 ${due ? "text-warning font-medium" : "text-text-muted"}`}>
                <Bell size={11} />
                {transfer.reminder_date}{due && " · due"}
              </span>
            )}
            {transfer.note && <span className="text-text-secondary truncate">{transfer.note}</span>}
          </div>
        )}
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

      <button
        onClick={() => setEditing(!editing)}
        aria-label="Add note or reminder"
        title="Note / reminder"
        className="h-7 w-7 shrink-0 flex items-center justify-center rounded border border-border-default text-text-muted hover:text-text-primary transition-colors duration-80"
      >
        <StickyNote size={13} strokeWidth={1.5} />
      </button>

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

    {editing && (
      <form onSubmit={saveNote} className="flex flex-wrap items-center gap-2 px-4 pb-3">
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Note"
          autoFocus
          className="flex-1 min-w-48 h-8 px-3 bg-bg-surface border border-border-default rounded text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent/60"
        />
        <input
          type="date"
          aria-label="Reminder date"
          value={reminder}
          onChange={(e) => setReminder(e.target.value)}
          className="h-8 px-2 bg-bg-surface border border-border-default rounded text-xs text-text-primary focus:outline-none focus:border-accent/60"
        />
        <button
          type="submit"
          disabled={saving}
          className="h-8 px-3 rounded bg-accent text-white text-xs font-medium disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save"}
        </button>
        {saveError && <span className="w-full text-xs text-danger">{saveError}</span>}
      </form>
    )}
    </div>
  );
}
