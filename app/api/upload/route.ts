import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export async function POST(req: NextRequest) {
  const adminSupabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );

  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    console.log("API upload: url=", url?.slice(0, 30), "key_role=", key ? JSON.parse(Buffer.from(key.split(".")[1], "base64").toString()).role : "MISSING");

    const { rows } = await req.json();

    if (!Array.isArray(rows) || rows.length === 0) {
      return NextResponse.json({ error: "No rows provided" }, { status: 400 });
    }

    const BATCH = 500;
    let synced = 0;
    let errors = 0;
    let firstError: string | null = null;

    for (let i = 0; i < rows.length; i += BATCH) {
      const batch = rows.slice(i, i + BATCH);
      const { data, error } = await adminSupabase
        .from("clients")
        .upsert(batch, { onConflict: "code", ignoreDuplicates: false })
        .select("id");

      if (error) {
        errors += batch.length;
        if (!firstError) firstError = error.message;
      } else {
        synced += data?.length ?? 0;
      }
    }

    await adminSupabase.from("activity_log").insert({
      client_id: null,
      action: "data_upload",
      details: { total: rows.length, synced, errors },
    });

    return NextResponse.json({ synced, errors, total: rows.length, firstError });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
