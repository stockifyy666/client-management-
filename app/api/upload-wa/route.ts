import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import type { GroupTier } from "@/types";

const VALID_TIERS = new Set([
  "Basic", "Bronze", "Standard", "Silver",
  "Gold", "Platinum", "Signature", "Diamond",
]);

export async function POST(req: NextRequest) {
  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );

  try {
    const { rows } = await req.json() as {
      rows: { code: string; current_group: string; wa_number?: string }[];
    };

    if (!Array.isArray(rows) || rows.length === 0) {
      return NextResponse.json({ error: "No rows provided" }, { status: 400 });
    }

    // Group codes by tier (only valid tiers) + detect duplicates
    const byTier: Partial<Record<GroupTier, string[]>> = {};
    const codeToEntries = new Map<string, { groups: Set<string>; wa_number: string }>();
    for (const { code, current_group, wa_number } of rows) {
      if (!code || !VALID_TIERS.has(current_group)) continue;
      const tier = current_group as GroupTier;
      if (!byTier[tier]) byTier[tier] = [];
      byTier[tier]!.push(code);
      if (!codeToEntries.has(code)) codeToEntries.set(code, { groups: new Set(), wa_number: "" });
      const entry = codeToEntries.get(code)!;
      entry.groups.add(current_group);
      if (!entry.wa_number && wa_number) entry.wa_number = wa_number;
    }

    // Build duplicate records for codes appearing in multiple groups
    const duplicateInserts: { code: string; group_1: string; group_2: string; wa_number: string }[] = [];
    for (const [code, { groups, wa_number }] of codeToEntries) {
      if (groups.size > 1) {
        const arr = [...groups];
        for (let i = 1; i < arr.length; i++) {
          duplicateInserts.push({ code, group_1: arr[0], group_2: arr[i], wa_number });
        }
      }
    }

    // Clear current_group for every client first.
    // Clients whose code appears in this upload get it set again below.
    // Clients removed from all WA groups since the last upload end up
    // with current_group = null and return to Add Queue automatically.
    await admin
      .from("clients")
      .update({ current_group: null })
      .not("current_group", "is", null);

    // Set current_group per tier
    let updated = 0;
    const CHUNK = 1000;
    for (const [tier, codes] of Object.entries(byTier) as [GroupTier, string[]][]) {
      for (let i = 0; i < codes.length; i += CHUNK) {
        const chunk = codes.slice(i, i + CHUNK);
        const { data } = await admin
          .from("clients")
          .update({ current_group: tier })
          .in("code", chunk)
          .select("id");
        updated += data?.length ?? 0;
      }
    }

    // Pending transfers are rebuilt below, so keep their notes and reminders
    const notes = new Map<string, { note: string | null; reminder_date: string | null }>();
    for (let start = 0; ; start += 1000) {
      const { data, error } = await admin
        .from("transfers")
        .select("client_id, note, reminder_date")
        .eq("status", "pending")
        .or("note.not.is.null,reminder_date.not.is.null")
        .order("id")
        .range(start, start + 999);
      // 42703 = columns not added yet, so there is nothing to keep
      if (error && error.code !== "42703") throw new Error(error.message);
      for (const t of data ?? []) {
        notes.set(t.client_id, { note: t.note, reminder_date: t.reminder_date });
      }
      if (!data || data.length < 1000) break;
    }

    // Clear old pending transfers and regenerate from fresh data
    await admin.from("transfers").delete().eq("status", "pending");

    // Find clients where current_group ≠ required_group (both set, active)
    let transferRows: { client_id: string; from_group: GroupTier; to_group: GroupTier; status: "pending" }[] = [];
    let from = 0;
    const BATCH = 1000;
    while (true) {
      const { data } = await admin
        .from("clients")
        .select("id, current_group, required_group")
        .eq("account_status", "Active")
        .not("current_group", "is", null)
        .range(from, from + BATCH - 1);

      const mismatches = (data ?? []).filter(
        (c: { current_group: string; required_group: string }) =>
          c.current_group !== c.required_group
      );
      transferRows = [
        ...transferRows,
        ...mismatches.map((c: { id: string; current_group: GroupTier; required_group: GroupTier }) => ({
          client_id: c.id,
          from_group: c.current_group,
          to_group: c.required_group,
          status: "pending" as const,
          ...notes.get(c.id),
        })),
      ];
      if (!data || data.length < BATCH) break;
      from += BATCH;
    }

    // Insert transfer records in batches
    let transfers = 0;
    for (let i = 0; i < transferRows.length; i += 500) {
      const { data } = await admin
        .from("transfers")
        .insert(transferRows.slice(i, i + 500))
        .select("id");
      transfers += data?.length ?? 0;
    }

    // Persist duplicates (best-effort — table may not exist yet)
    let duplicates = 0;
    try {
      await admin.from("duplicates").delete().eq("resolved", false);
      if (duplicateInserts.length > 0) {
        const { data } = await admin.from("duplicates").insert(duplicateInserts).select("id");
        duplicates = data?.length ?? 0;
      }
    } catch { /* table not created yet */ }

    await admin.from("activity_log").insert({
      client_id: null,
      action: "wa_input_upload",
      details: { total: rows.length, updated, transfers, duplicates },
    });

    return NextResponse.json({ updated, transfers, total: rows.length, duplicates });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
