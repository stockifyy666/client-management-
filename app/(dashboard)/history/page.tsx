"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { formatRelative, formatDate } from "@/lib/utils";
import { TIER_COLORS } from "@/lib/groups";
import { ArrowRight, Upload, CheckCircle2, XCircle } from "lucide-react";
import type { ActivityLog, GroupTier } from "@/types";

function ActionIcon({ action }: { action: string }) {
  if (action === "transfer_confirmed")
    return <ArrowRight size={14} strokeWidth={1.5} className="text-accent" />;
  if (action === "data_upload")
    return <Upload size={14} strokeWidth={1.5} className="text-text-muted" />;
  if (action === "transfer_cancelled")
    return <XCircle size={14} strokeWidth={1.5} className="text-danger" />;
  return <CheckCircle2 size={14} strokeWidth={1.5} className="text-success" />;
}

function ActionLabel({ log }: { log: ActivityLog }) {
  if (log.action === "transfer_confirmed") {
    const from = log.details?.from as GroupTier;
    const to = log.details?.to as GroupTier;
    return (
      <span className="text-sm text-text-primary">
        Transferred{" "}
        <span style={{ color: TIER_COLORS[from] }}>{from}</span>
        {" → "}
        <span style={{ color: TIER_COLORS[to] }}>{to}</span>
      </span>
    );
  }
  if (log.action === "data_upload") {
    const total = log.details?.total as number;
    return (
      <span className="text-sm text-text-primary">
        Uploaded {total?.toLocaleString() ?? "?"} records from{" "}
        <span className="font-mono text-xs text-text-secondary">
          {String(log.details?.file ?? "")}
        </span>
      </span>
    );
  }
  return (
    <span className="text-sm text-text-primary capitalize">
      {log.action.replace(/_/g, " ")}
    </span>
  );
}

export default function HistoryPage() {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from("activity_log")
      .select("*, client:clients(id,code,name)")
      .order("created_at", { ascending: false })
      .limit(500)
      .then(({ data }) => {
        setLogs((data as ActivityLog[]) ?? []);
        setLoading(false);
      });
  }, []);

  return (
    <div className="p-8 animate-slide-up">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-text-primary">History</h1>
        <p className="text-sm text-text-muted mt-1">Movement and activity log</p>
      </div>

      <div className="bg-bg-surface border border-border-subtle rounded-lg overflow-hidden">
        {loading ? (
          <div className="py-20 flex items-center justify-center">
            <div className="w-5 h-5 border-2 border-border-default border-t-accent rounded-full animate-spin" />
          </div>
        ) : logs.length === 0 ? (
          <div className="py-20 text-center text-sm text-text-muted">
            No activity yet
          </div>
        ) : (
          <div>
            <div className="grid grid-cols-[20px_1fr_160px_120px] gap-4 px-5 py-2.5 border-b border-border-subtle">
              {["", "Action", "Client", "Time"].map((h) => (
                <span key={h} className="text-2xs font-medium text-text-muted">
                  {h}
                </span>
              ))}
            </div>
            {logs.map((log) => (
              <div
                key={log.id}
                className="grid grid-cols-[20px_1fr_160px_120px] gap-4 items-center px-5 py-3 border-b border-border-subtle hover:bg-bg-raised transition-colors duration-80"
              >
                <ActionIcon action={log.action} />
                <ActionLabel log={log} />
                <div className="min-w-0">
                  {log.client ? (
                    <>
                      <div className="text-xs text-text-secondary truncate">
                        {(log.client as { name: string }).name?.replace(/\s*\[\d+\]\s*$/, "")}
                      </div>
                      <div className="font-mono text-2xs text-text-muted tabular">
                        {(log.client as { code: string }).code}
                      </div>
                    </>
                  ) : (
                    <span className="text-xs text-text-muted">System</span>
                  )}
                </div>
                <span className="text-xs text-text-muted tabular">
                  {formatRelative(log.created_at)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
