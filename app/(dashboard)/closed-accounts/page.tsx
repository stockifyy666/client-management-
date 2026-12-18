"use client";

import { useState, useEffect } from "react";
import { Search, ChevronLeft, ChevronRight, UserX } from "lucide-react";
import { supabase } from "@/lib/supabase";
import ClientTable from "@/components/ClientTable";
import type { Client } from "@/types";

const PAGE_SIZE = 200;

export default function ClosedAccountsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let stale = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      let q = supabase
        .from("clients")
        .select("*", { count: "exact" })
        .eq("account_status", "Closed")
        .order("name")
        .order("id")
        .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);

      const term = search.trim().replace(/[,()]/g, " ");
      if (term) q = q.or(`code.ilike.%${term}%,name.ilike.%${term}%,contact.ilike.%${term}%`);

      const { data, count } = await q;
      if (stale) return;
      setClients((data as Client[]) ?? []);
      setTotal(count ?? 0);
      setLoading(false);
    }, 300);
    return () => { stale = true; clearTimeout(timer); };
  }, [search, page]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="p-8 w-full animate-slide-up">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-text-primary">Closed Accounts</h1>
        <p className="text-sm text-text-muted mt-1">
          Accounts whose name starts with &quot;Close&quot;. A current group means they still need removing from WhatsApp
        </p>
      </div>

      <div className="relative max-w-xs mb-4">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" strokeWidth={1.5} />
        <input
          type="text"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(0); }}
          placeholder="Trading ID, name or phone"
          className="w-full h-9 pl-9 pr-3 bg-bg-surface border border-border-default rounded text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent/50 transition-colors"
        />
      </div>

      <div className="bg-bg-surface border border-border-subtle rounded-lg overflow-hidden">
        {loading ? (
          <div className="py-20 flex items-center justify-center">
            <div className="w-5 h-5 border-2 border-border-default border-t-accent rounded-full animate-spin" />
          </div>
        ) : clients.length === 0 ? (
          <div className="py-20 flex flex-col items-center gap-3">
            <UserX size={32} strokeWidth={1} className="text-text-muted" />
            <p className="text-sm text-text-muted">No closed accounts found</p>
          </div>
        ) : (
          <>
            <ClientTable clients={clients} showCurrent />
            <div className="px-4 py-3 border-t border-border-subtle flex items-center justify-between">
              <span className="text-xs text-text-muted tabular">
                {total.toLocaleString()} closed account{total !== 1 ? "s" : ""}
              </span>
              {totalPages > 1 && (
                <div className="flex items-center gap-2">
                  <button
                    aria-label="Previous page"
                    onClick={() => setPage(page - 1)}
                    disabled={page === 0}
                    className="h-7 w-7 flex items-center justify-center rounded border border-border-default text-text-muted hover:text-text-primary disabled:opacity-30"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <span className="text-xs text-text-muted tabular">{page + 1} / {totalPages}</span>
                  <button
                    aria-label="Next page"
                    onClick={() => setPage(page + 1)}
                    disabled={page >= totalPages - 1}
                    className="h-7 w-7 flex items-center justify-center rounded border border-border-default text-text-muted hover:text-text-primary disabled:opacity-30"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
