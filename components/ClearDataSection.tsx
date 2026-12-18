"use client";

import { useRef, useState } from "react";
import { AlertTriangle, Loader2, Trash2 } from "lucide-react";
import { supabase } from "@/lib/supabase";

type Target = "whatsapp" | "master";

const COPY: Record<Target, { title: string; button: string; summary: string; effects: string[] }> = {
  whatsapp: {
    title: "Clear all WhatsApp data?",
    button: "Clear WhatsApp data",
    summary: "Removes group membership so you can upload a fresh sorting workbook.",
    effects: [
      "Every client's current group is emptied",
      "Pending transfers are deleted, including their notes and reminders",
      "The duplicates list is emptied",
      "Client records and confirmed or cancelled transfers are kept",
    ],
  },
  master: {
    title: "Clear all master data?",
    button: "Clear master data",
    summary: "Deletes every client record so you can start again from a new master file.",
    effects: [
      "All clients are deleted, both active and closed",
      "All transfers are deleted, including history, notes and reminders",
      "All WhatsApp group data and the duplicates list are deleted",
      "The number change log and activity history are kept",
    ],
  },
};

// Requests run as the signed-in user, so database row-level security applies
async function clearData(target: Target): Promise<number> {
  let affected = 0;

  // Runs first: if access to this table is missing, nothing else has been changed yet
  const duplicates = await supabase.from("duplicates").delete().not("id", "is", null);
  // PGRST205 / 42P01: the duplicates table was never created, so there is nothing to clear
  if (duplicates.error && !["PGRST205", "42P01"].includes(duplicates.error.code)) {
    throw new Error(duplicates.error.message);
  }

  if (target === "whatsapp") {
    const transfers = await supabase.from("transfers").delete().eq("status", "pending");
    if (transfers.error) throw new Error(transfers.error.message);
    const clients = await supabase
      .from("clients")
      .update({ current_group: null }, { count: "exact" })
      .not("current_group", "is", null);
    if (clients.error) throw new Error(clients.error.message);
    affected = clients.count ?? 0;
  } else {
    // Transfers are removed with their clients (on delete cascade)
    const clients = await supabase.from("clients").delete({ count: "exact" }).not("id", "is", null);
    if (clients.error) throw new Error(clients.error.message);
    affected = clients.count ?? 0;
  }

  await supabase.from("activity_log").insert({
    client_id: null,
    action: `cleared_${target}_data`,
    details: { clients: affected },
  });

  return affected;
}

export default function ClearDataSection() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [target, setTarget] = useState<Target>("whatsapp");
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  function open(next: Target) {
    setTarget(next);
    setTyped("");
    setError("");
    setDone("");
    dialog.current?.showModal();
  }

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const affected = await clearData(target);
      setDone(
        target === "master"
          ? `Master data cleared: ${affected.toLocaleString()} clients deleted`
          : `WhatsApp data cleared: ${affected.toLocaleString()} clients removed from groups`
      );
      dialog.current?.close();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
    setBusy(false);
  }

  const copy = COPY[target];
  const blocked = busy || (target === "master" && typed.trim() !== "DELETE");

  return (
    <div className="mt-6 p-5 bg-bg-surface border border-danger/20 rounded-xl">
      <h3 className="text-xs font-semibold text-danger uppercase tracking-wider mb-4">Clear data</h3>

      <div className="space-y-3">
        {(["whatsapp", "master"] as const).map((key) => (
          <div key={key} className="flex items-center justify-between gap-4">
            <p className="text-xs text-text-muted">{COPY[key].summary}</p>
            <button
              onClick={() => open(key)}
              className="h-9 px-4 shrink-0 w-48 flex items-center justify-center gap-2 rounded-lg border border-danger/30 text-danger text-xs font-medium hover:bg-danger hover:text-white transition-colors"
            >
              <Trash2 size={14} strokeWidth={1.5} />
              {COPY[key].button}
            </button>
          </div>
        ))}
      </div>

      {done && <p className="mt-4 text-xs text-success" role="status">{done}</p>}

      <dialog
        ref={dialog}
        onCancel={(e) => { if (busy) e.preventDefault(); }}
        className="m-auto w-full max-w-md p-0 rounded-xl bg-bg-surface text-text-primary border border-border-default backdrop:bg-black/60"
      >
        <form onSubmit={handleConfirm} className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <AlertTriangle size={20} strokeWidth={1.5} className="text-danger shrink-0" />
            <h2 className="text-base font-semibold">{copy.title}</h2>
          </div>

          <ul className="list-disc pl-5 space-y-1 text-sm text-text-secondary">
            {copy.effects.map((effect) => <li key={effect}>{effect}</li>)}
          </ul>
          <p className="mt-3 text-sm text-danger">This cannot be undone.</p>

          {target === "master" && (
            <label className="block mt-4 text-xs text-text-secondary">
              Type DELETE to confirm
              <input
                type="text"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                autoComplete="off"
                className="mt-1.5 w-full h-9 px-3 bg-bg-raised border border-border-default rounded text-sm text-text-primary focus:outline-none focus:border-danger/60"
              />
            </label>
          )}

          {error && <p className="mt-3 text-xs text-danger" role="alert">{error}</p>}

          <div className="mt-6 flex justify-end gap-2">
            <button
              type="button"
              autoFocus
              disabled={busy}
              onClick={() => dialog.current?.close()}
              className="h-9 px-4 rounded-lg border border-border-default text-sm text-text-secondary hover:text-text-primary disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={blocked}
              className="h-9 px-4 flex items-center gap-2 rounded-lg bg-danger text-white text-sm font-medium disabled:opacity-40"
            >
              {busy && <Loader2 size={14} className="animate-spin" />}
              {busy ? "Clearing…" : copy.button}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
