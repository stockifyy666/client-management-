"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { Copy, CheckCircle, AlertCircle } from "lucide-react";
import TierBadge from "@/components/TierBadge";
import type { GroupTier } from "@/types";

interface Duplicate {
  id: string;
  code: string;
  client_name: string | null;
  group_1: string;
  group_2: string;
  wa_number: string | null;
  detected_at: string;
  resolved: boolean;
}

type Filter = "unresolved" | "all" | "resolved";

export default function DuplicatesPage() {
  const [dupes, setDupes] = useState<Duplicate[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>("unresolved");

  async function load(f: Filter) {
    setLoading(true);
    let query = supabase
      .from("duplicates")
      .select("*")
      .order("detected_at", { ascending: false });
    if (f === "unresolved") query = query.eq("resolved", false);
    if (f === "resolved") query = query.eq("resolved", true);
    const { data } = await query;
    setDupes(data ?? []);
    setLoading(false);
  }

  useEffect(() => { load(filter); }, [filter]);

  async function resolve(id: string) {
    await supabase.from("duplicates").update({ resolved: true }).eq("id", id);
    setDupes((prev) => prev.map((d) => (d.id === id ? { ...d, resolved: true } : d)));
  }

  async function resolveAll() {
    const ids = dupes.filter((d) => !d.resolved).map((d) => d.id);
    if (!ids.length) return;
    await supabase.from("duplicates").update({ resolved: true }).in("id", ids);
    load(filter);
  }

  const unresolved = dupes.filter((d) => !d.resolved).length;

  return (
    <div className="p-8 animate-slide-up">
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-text-primary">Duplicates</h1>
          <p className="text-sm text-text-muted mt-1">
            Clients found in multiple WhatsApp groups during the last upload
          </p>
        </div>
        {unresolved > 0 && (
          <button
            onClick={resolveAll}
            className="px-3 py-1.5 text-sm bg-bg-raised border border-border-default text-text-secondary hover:text-text-primary rounded-md transition-colors"
          >
            Resolve all ({unresolved})
          </button>
        )}
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1 mb-4 bg-bg-raised rounded-lg p-1 w-fit">
        {(["unresolved", "all", "resolved"] as Filter[]).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={[
              "px-3 py-1 text-sm rounded-md capitalize transition-colors",
              filter === f
                ? "bg-bg-surface text-text-primary shadow-sm"
                : "text-text-muted hover:text-text-secondary",
            ].join(" ")}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="bg-bg-surface border border-border-subtle rounded-lg overflow-hidden">
        {loading ? (
          <div className="py-20 flex items-center justify-center">
            <div className="w-5 h-5 border-2 border-border-default border-t-accent rounded-full animate-spin" />
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3 px-4 py-3 border-b border-border-subtle">
              <Copy size={14} strokeWidth={1.5} className="text-warning" />
              <span className="text-xs text-text-secondary">
                {dupes.length.toLocaleString()} duplicate{dupes.length !== 1 ? "s" : ""}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-bg-raised">
                    {["Code", "Group 1 (current)", "Group 2 (duplicate)", "WA Number", "Detected", "Action"].map((h) => (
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
                  {dupes.map((d) => (
                    <tr
                      key={d.id}
                      className="border-b border-border-subtle hover:bg-bg-raised transition-colors duration-80"
                    >
                      <td className="px-4 py-2.5 font-mono text-xs text-text-secondary tabular">
                        {d.code}
                      </td>
                      <td className="px-4 py-2.5">
                        <TierBadge tier={d.group_1 as GroupTier} />
                      </td>
                      <td className="px-4 py-2.5">
                        <TierBadge tier={d.group_2 as GroupTier} />
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs text-text-muted tabular">
                        {d.wa_number || "—"}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-text-muted tabular whitespace-nowrap">
                        {new Date(d.detected_at).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-2.5">
                        {d.resolved ? (
                          <span className="flex items-center gap-1 text-xs text-success">
                            <CheckCircle size={12} /> Resolved
                          </span>
                        ) : (
                          <button
                            onClick={() => resolve(d.id)}
                            className="flex items-center gap-1 text-xs text-warning hover:text-text-primary transition-colors"
                          >
                            <AlertCircle size={12} /> Resolve
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {dupes.length === 0 && (
              <div className="py-16 text-center text-sm text-text-muted">
                {filter === "unresolved" ? "No unresolved duplicates" : "No duplicates found"}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
