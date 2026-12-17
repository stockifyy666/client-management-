"use client";

import { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { Phone, Plus, CheckCircle } from "lucide-react";
import TierBadge from "@/components/TierBadge";
import type { GroupTier } from "@/types";

interface NumberChange {
  id: string;
  code: string;
  client_name: string | null;
  wa_group: string | null;
  old_number: string | null;
  new_number: string;
  nw: number | null;
  logged_at: string;
  resolved: boolean;
}

interface ClientInfo {
  name: string;
  nw: number;
  current_group: string | null;
  contact: string | null;
}

const TIERS = ["Basic", "Bronze", "Standard", "Silver", "Gold", "Platinum", "Signature", "Diamond"];

export default function NumberChangedPage() {
  const [changes, setChanges] = useState<NumberChange[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [clientInfo, setClientInfo] = useState<ClientInfo | null>(null);
  const [form, setForm] = useState({ code: "", old_number: "", new_number: "", wa_group: "" });
  const lookupTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  async function load() {
    setLoading(true);
    const { data } = await supabase
      .from("number_changes")
      .select("*")
      .order("logged_at", { ascending: false });
    setChanges(data ?? []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  // Auto-lookup client when code changes
  useEffect(() => {
    if (!form.code.trim()) {
      setClientInfo(null);
      return;
    }
    if (lookupTimer.current) clearTimeout(lookupTimer.current);
    lookupTimer.current = setTimeout(async () => {
      const { data } = await supabase
        .from("clients")
        .select("name, nw, current_group, contact")
        .eq("code", form.code.trim().toUpperCase())
        .single();
      if (data) {
        setClientInfo(data as ClientInfo);
        setForm((f) => ({
          ...f,
          old_number: f.old_number || data.contact || "",
          wa_group: f.wa_group || data.current_group || "",
        }));
      } else {
        setClientInfo(null);
      }
    }, 400);
  }, [form.code]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.code.trim() || !form.new_number.trim()) return;
    setSubmitting(true);
    await supabase.from("number_changes").insert({
      code: form.code.trim().toUpperCase(),
      client_name: clientInfo?.name ?? null,
      wa_group: form.wa_group || null,
      old_number: form.old_number || null,
      new_number: form.new_number.trim(),
      nw: clientInfo?.nw ?? null,
    });
    setForm({ code: "", old_number: "", new_number: "", wa_group: "" });
    setClientInfo(null);
    setSubmitting(false);
    load();
  }

  async function markResolved(id: string) {
    await supabase.from("number_changes").update({ resolved: true }).eq("id", id);
    setChanges((prev) => prev.map((c) => (c.id === id ? { ...c, resolved: true } : c)));
  }

  const pending = changes.filter((c) => !c.resolved).length;

  return (
    <div className="p-8 animate-slide-up">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-text-primary">Number Changed</h1>
        <p className="text-sm text-text-muted mt-1">
          Log clients whose WhatsApp numbers have changed
        </p>
      </div>

      {/* Log new change */}
      <form
        onSubmit={handleSubmit}
        className="bg-bg-surface border border-border-subtle rounded-xl p-5 mb-6"
      >
        <div className="flex items-center gap-2 mb-4">
          <Plus size={14} strokeWidth={1.5} className="text-accent" />
          <span className="text-sm font-medium text-text-primary">Log a number change</span>
        </div>

        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs text-text-muted mb-1">Trading ID / Code *</label>
            <input
              type="text"
              value={form.code}
              onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
              placeholder="e.g. SFT1234"
              className="w-full px-3 py-2 text-sm bg-bg-raised border border-border-default rounded-md text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent transition-colors"
            />
            {clientInfo && (
              <span className="mt-1 block text-xs text-success truncate">
                {clientInfo.name.replace(/\s*\[\d+\]\s*$/, "")}
              </span>
            )}
            {form.code && !clientInfo && (
              <span className="mt-1 block text-xs text-danger">Not found</span>
            )}
          </div>

          <div>
            <label className="block text-xs text-text-muted mb-1">Old Number</label>
            <input
              type="text"
              value={form.old_number}
              onChange={(e) => setForm((f) => ({ ...f, old_number: e.target.value }))}
              placeholder="923001234567"
              className="w-full px-3 py-2 text-sm bg-bg-raised border border-border-default rounded-md text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs text-text-muted mb-1">New Number *</label>
            <input
              type="text"
              value={form.new_number}
              onChange={(e) => setForm((f) => ({ ...f, new_number: e.target.value }))}
              placeholder="923001234567"
              required
              className="w-full px-3 py-2 text-sm bg-bg-raised border border-border-default rounded-md text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs text-text-muted mb-1">WA Group</label>
            <select
              value={form.wa_group}
              onChange={(e) => setForm((f) => ({ ...f, wa_group: e.target.value }))}
              className="w-full px-3 py-2 text-sm bg-bg-raised border border-border-default rounded-md text-text-primary focus:outline-none focus:border-accent transition-colors"
            >
              <option value="">— Select tier —</option>
              {TIERS.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="submit"
            disabled={submitting || !form.code.trim() || !form.new_number.trim()}
            className="px-4 py-2 text-sm bg-accent text-white rounded-md hover:bg-accent/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {submitting ? "Saving…" : "Log Change"}
          </button>
        </div>
      </form>

      {/* History table */}
      <div className="bg-bg-surface border border-border-subtle rounded-lg overflow-hidden">
        {loading ? (
          <div className="py-20 flex items-center justify-center">
            <div className="w-5 h-5 border-2 border-border-default border-t-accent rounded-full animate-spin" />
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3 px-4 py-3 border-b border-border-subtle">
              <Phone size={14} strokeWidth={1.5} className="text-accent" />
              <span className="text-xs text-text-secondary">
                {changes.length.toLocaleString()} entries
                {pending > 0 && (
                  <span className="ml-2 text-warning">· {pending} pending</span>
                )}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-bg-raised">
                    {["Code", "Client", "Old Number", "New Number", "WA Group", "NW", "Date", "Status"].map((h) => (
                      <th
                        key={h}
                        className="px-4 py-2.5 text-left text-2xs font-medium text-text-muted border-b border-border-subtle whitespace-nowrap"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {changes.map((c) => (
                    <tr
                      key={c.id}
                      className="border-b border-border-subtle hover:bg-bg-raised transition-colors duration-80"
                    >
                      <td className="px-4 py-2.5 font-mono text-xs text-text-secondary tabular">
                        {c.code}
                      </td>
                      <td className="px-4 py-2.5 text-sm text-text-primary max-w-[160px] truncate">
                        {c.client_name?.replace(/\s*\[\d+\]\s*$/, "") ?? "—"}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs text-text-muted tabular">
                        {c.old_number || "—"}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs text-text-primary tabular">
                        {c.new_number}
                      </td>
                      <td className="px-4 py-2.5">
                        {c.wa_group ? (
                          <TierBadge tier={c.wa_group as GroupTier} />
                        ) : (
                          <span className="text-text-muted text-xs">—</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-text-secondary tabular whitespace-nowrap">
                        {c.nw != null ? `Rs ${Math.abs(c.nw).toLocaleString()}` : "—"}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-text-muted whitespace-nowrap">
                        {new Date(c.logged_at).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-2.5">
                        {c.resolved ? (
                          <span className="flex items-center gap-1 text-xs text-success">
                            <CheckCircle size={12} /> Done
                          </span>
                        ) : (
                          <button
                            onClick={() => markResolved(c.id)}
                            className="text-xs text-accent hover:text-accent/80 transition-colors"
                          >
                            Mark done
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {changes.length === 0 && (
              <div className="py-16 text-center text-sm text-text-muted">
                No number changes logged yet
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
