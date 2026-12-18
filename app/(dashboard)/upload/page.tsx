"use client";

import { useState, useCallback } from "react";
import {
  FileSpreadsheet, CheckCircle2, AlertCircle, Loader2,
  Users, ArrowLeftRight, CloudUpload, RefreshCw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { parseGLExcel, processGLRows, parseWAInputExcel } from "@/lib/excel";
import ClearDataSection from "@/components/ClearDataSection";

type UploadState = "idle" | "parsing" | "uploading" | "done" | "error";
interface GLResult { total: number; synced: number; errors: number }
interface WAResult { total: number; updated: number; transfers: number; duplicates: number }

function DropZone({
  id,
  accept,
  onFile,
  disabled,
}: {
  id: string;
  accept: string;
  onFile: (file: File) => void;
  disabled?: boolean;
}) {
  const [dragging, setDragging] = useState(false);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      const file = e.dataTransfer.files?.[0];
      if (file && !disabled) onFile(file);
    },
    [onFile, disabled]
  );

  return (
    <label
      htmlFor={id}
      className={cn(
        "flex flex-col items-center justify-center gap-2 h-32 rounded-xl border-2 border-dashed cursor-pointer transition-all duration-150",
        disabled ? "cursor-not-allowed opacity-40" : "",
        dragging
          ? "border-accent bg-accent/5 scale-[1.01]"
          : "border-border-default hover:border-accent/50 hover:bg-bg-raised"
      )}
      onDragOver={(e) => { e.preventDefault(); if (!disabled) setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
    >
      <input
        id={id}
        type="file"
        accept={accept}
        className="hidden"
        disabled={disabled}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
          e.target.value = "";
        }}
      />
      <CloudUpload size={22} strokeWidth={1.5} className={dragging ? "text-accent" : "text-text-muted"} />
      <div className="text-center">
        <span className="text-xs text-text-secondary">Drop file or </span>
        <span className="text-xs text-accent font-medium">browse</span>
      </div>
    </label>
  );
}

function UploadCard({
  step,
  icon: Icon,
  title,
  description,
  hint,
  accept,
  uploadId,
  state,
  fileName,
  onFile,
  result,
  resultStats,
  error,
  onReset,
  accentColor,
}: {
  step: string;
  icon: React.ElementType;
  title: string;
  description: string;
  hint: string;
  accept: string;
  uploadId: string;
  state: UploadState;
  fileName: string;
  onFile: (f: File) => void;
  result: boolean;
  resultStats?: { label: string; value: number }[];
  error: string;
  onReset: () => void;
  accentColor: string;
}) {
  return (
    <div className="bg-bg-surface border border-border-subtle rounded-2xl overflow-hidden flex flex-col">
      {/* Card header */}
      <div className="flex items-start gap-4 p-6 pb-5">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          style={{ backgroundColor: `color-mix(in srgb, ${accentColor} 15%, transparent)` }}
        >
          <Icon size={18} strokeWidth={1.5} style={{ color: accentColor }} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <span className="text-2xs font-semibold text-text-muted tracking-widest uppercase">{step}</span>
          </div>
          <h2 className="text-base font-semibold text-text-primary">{title}</h2>
          <p className="text-xs text-text-muted mt-1 leading-relaxed">{description}</p>
        </div>
      </div>

      {/* Divider */}
      <div className="h-px bg-border-subtle mx-6" />

      {/* Body */}
      <div className="p-6 flex-1">
        {state === "idle" && (
          <>
            <DropZone id={uploadId} accept={accept} onFile={onFile} />
            <p className="text-center text-2xs text-text-muted mt-3 opacity-60">{hint}</p>
          </>
        )}

        {(state === "parsing" || state === "uploading") && (
          <div className="h-32 flex flex-col items-center justify-center gap-3">
            <Loader2 size={22} strokeWidth={1.5} className="text-accent animate-spin" />
            <div className="text-center">
              <p className="text-xs font-medium text-text-secondary">
                {state === "parsing" ? "Reading file…" : "Syncing to database…"}
              </p>
              <p className="text-2xs text-text-muted mt-1 max-w-[220px] truncate">{fileName}</p>
            </div>
          </div>
        )}

        {state === "done" && result && resultStats && (
          <div className="animate-slide-up">
            <div className="flex items-center gap-2 mb-4">
              <CheckCircle2 size={15} strokeWidth={2} className="text-success" />
              <span className="text-xs font-medium text-text-secondary">Upload complete</span>
              <span className="text-2xs text-text-muted truncate max-w-[140px]">· {fileName}</span>
            </div>
            <div className={cn("grid gap-2 mb-4", resultStats.length >= 4 ? "grid-cols-2" : "grid-cols-3")}>
              {resultStats.map(({ label, value }) => (
                <div key={label} className="bg-bg-raised rounded-lg p-3">
                  <div className="tabular text-lg font-semibold text-text-primary">{value.toLocaleString()}</div>
                  <div className="text-2xs text-text-muted mt-0.5 leading-tight">{label}</div>
                </div>
              ))}
            </div>
            <button
              onClick={onReset}
              className="flex items-center gap-1.5 h-7 px-3 rounded-lg bg-bg-raised border border-border-default text-xs text-text-muted hover:text-text-secondary transition-colors"
            >
              <RefreshCw size={11} /> Upload another
            </button>
          </div>
        )}

        {state === "error" && (
          <div className="animate-slide-up">
            <div className="flex items-start gap-2 mb-4 p-3 bg-danger/5 border border-danger/15 rounded-lg">
              <AlertCircle size={14} className="text-danger shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-medium text-danger">Upload failed</p>
                <p className="text-2xs text-danger/70 mt-0.5">{error}</p>
              </div>
            </div>
            <button
              onClick={onReset}
              className="flex items-center gap-1.5 h-7 px-3 rounded-lg bg-bg-raised border border-border-default text-xs text-text-muted hover:text-text-secondary transition-colors"
            >
              <RefreshCw size={11} /> Try again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function UploadPage() {
  const [glState, setGlState] = useState<UploadState>("idle");
  const [glResult, setGlResult] = useState<GLResult | null>(null);
  const [glError, setGlError] = useState("");
  const [glFile, setGlFile] = useState("");

  const [waState, setWaState] = useState<UploadState>("idle");
  const [waResult, setWaResult] = useState<WAResult | null>(null);
  const [waError, setWaError] = useState("");
  const [waFile, setWaFile] = useState("");

  async function processGL(file: File) {
    if (!file.name.match(/\.(xlsx|xls)$/i)) {
      setGlError("Only .xlsx or .xls files are accepted.");
      setGlState("error");
      return;
    }
    setGlFile(file.name);
    setGlState("parsing");
    try {
      const rows = processGLRows(parseGLExcel(await file.arrayBuffer()));
      setGlState("uploading");
      const res = await fetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows }),
      });
      if (!res.ok) { const { error } = await res.json(); throw new Error(error ?? "Upload failed"); }
      const { synced, errors, total } = await res.json();
      setGlResult({ total, synced, errors });
      setGlState("done");
    } catch (err) {
      setGlError(err instanceof Error ? err.message : String(err));
      setGlState("error");
    }
  }

  async function processWA(file: File) {
    if (!file.name.match(/\.(xlsx|xls|xlsm)$/i)) {
      setWaError("Only .xlsx, .xls, or .xlsm files are accepted.");
      setWaState("error");
      return;
    }
    setWaFile(file.name);
    setWaState("parsing");
    try {
      const rows = parseWAInputExcel(await file.arrayBuffer());
      if (rows.length === 0) throw new Error("No rows found in WhatsApp Input sheet");
      setWaState("uploading");
      const res = await fetch("/api/upload-wa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: rows.map(r => ({ code: r.code, current_group: r.current_group, wa_number: r.wa_number })) }),
      });
      if (!res.ok) { const { error } = await res.json(); throw new Error(error ?? "Upload failed"); }
      const { updated, transfers, total, duplicates } = await res.json();
      setWaResult({ total, updated, transfers, duplicates: duplicates ?? 0 });
      setWaState("done");
    } catch (err) {
      setWaError(err instanceof Error ? err.message : String(err));
      setWaState("error");
    }
  }

  return (
    <div className="p-8 w-full animate-slide-up">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-text-primary">Upload Data</h1>
        <p className="text-sm text-text-muted mt-1">
          Upload both files after each weekly update to keep the dashboard in sync.
        </p>
      </div>

      {/* Workflow hint */}
      <div className="flex items-center gap-3 mb-7 px-4 py-3 bg-accent/5 border border-accent/15 rounded-xl text-xs text-text-muted">
        <FileSpreadsheet size={15} strokeWidth={1.5} className="text-accent shrink-0" />
        <span>
          Upload <span className="text-text-secondary font-medium">Master Data</span> first to update client records, then upload the{" "}
          <span className="text-text-secondary font-medium">Sorting Workbook</span> to sync WhatsApp group membership.
        </span>
      </div>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <UploadCard
          step="Step 01"
          icon={Users}
          title="Master Data"
          description="Updates client names, net worth, contacts and recalculates required group tiers for all accounts."
          hint="PARTY_BALANCE_GL · .xlsx or .xls"
          accept=".xlsx,.xls"
          uploadId="gl-upload"
          state={glState}
          fileName={glFile}
          onFile={processGL}
          result={!!glResult}
          resultStats={glResult ? [
            { label: "Records read", value: glResult.total },
            { label: "Synced to DB", value: glResult.synced },
            { label: "Errors", value: glResult.errors },
          ] : undefined}
          error={glError}
          onReset={() => { setGlState("idle"); setGlResult(null); setGlFile(""); setGlError(""); }}
          accentColor="var(--color-accent)"
        />

        <UploadCard
          step="Step 02"
          icon={ArrowLeftRight}
          title="WhatsApp Groups"
          description="Reads the WhatsApp Input sheet to sync current group membership and auto-generates transfer records for clients in the wrong group."
          hint="WhatsApp_Sorting_Workbook · .xlsm, .xlsx or .xls"
          accept=".xlsx,.xls,.xlsm"
          uploadId="wa-upload"
          state={waState}
          fileName={waFile}
          onFile={processWA}
          result={!!waResult}
          resultStats={waResult ? [
            { label: "Rows read", value: waResult.total },
            { label: "Groups updated", value: waResult.updated },
            { label: "Transfers created", value: waResult.transfers },
            { label: "Duplicates found", value: waResult.duplicates },
          ] : undefined}
          error={waError}
          onReset={() => { setWaState("idle"); setWaResult(null); setWaFile(""); setWaError(""); }}
          accentColor="var(--color-tier-diamond)"
        />
      </div>

      {/* Format reference */}
      <div className="mt-6 grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="p-5 bg-bg-surface border border-border-subtle rounded-xl">
          <h3 className="text-xs font-semibold text-text-secondary mb-3 uppercase tracking-wider">Master Data columns</h3>
          <ul className="space-y-1.5 text-xs text-text-muted">
            {[
              ["A", "CODE — Trading ID (C1242, SFT5476)"],
              ["B", "NAME — Client name with ID in brackets"],
              ["D", "LEDGER balance"],
              ["E", "CDC value"],
              ["F", "NW / Balance"],
              ["H", "Mobile number"],
            ].map(([col, desc]) => (
              <li key={col} className="flex items-start gap-2.5">
                <span className="shrink-0 w-5 h-5 flex items-center justify-center rounded bg-bg-raised text-2xs font-mono font-medium text-text-secondary">{col}</span>
                <span className="mt-0.5">{desc}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="p-5 bg-bg-surface border border-border-subtle rounded-xl">
          <h3 className="text-xs font-semibold text-text-secondary mb-3 uppercase tracking-wider">WhatsApp Input sheet columns</h3>
          <ul className="space-y-1.5 text-xs text-text-muted">
            {[
              ["A", "Group Name — which WA group they're in"],
              ["B", "Trading ID / CODE — matched to master"],
              ["C", "WhatsApp Number"],
              ["J", "Current Group — resolved tier"],
              ["K", "Required Group — from NW"],
              ["M", "Result / Action — OK / TRANSFER / etc."],
            ].map(([col, desc]) => (
              <li key={col} className="flex items-start gap-2.5">
                <span className="shrink-0 w-5 h-5 flex items-center justify-center rounded bg-bg-raised text-2xs font-mono font-medium text-text-secondary">{col}</span>
                <span className="mt-0.5">{desc}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <ClearDataSection />
    </div>
  );
}
