import * as XLSX from "xlsx";
import { getRequiredGroup, isClosedName, normalizeContact } from "./groups";
import type { ExcelRow } from "@/types";

export interface WAInputRow {
  code: string;
  current_group: string;
  wa_number: string;
}

export function parseWAInputExcel(buffer: ArrayBuffer): WAInputRow[] {
  const wb = XLSX.read(buffer, { type: "array" });
  // Find WhatsApp Input sheet, fall back to sheet index 1
  const sheetName =
    wb.SheetNames.find((n) => n.toLowerCase().includes("whatsapp input")) ??
    wb.SheetNames[1];
  const ws = wb.Sheets[sheetName];
  const raw = XLSX.utils.sheet_to_json<string[]>(ws, { header: 1, defval: "" }) as string[][];

  const result: WAInputRow[] = [];
  for (let i = 1; i < raw.length; i++) {
    const row = raw[i];
    const group = String(row[0] ?? "").trim();
    const code = String(row[1] ?? "").trim().toUpperCase();
    const number = String(row[2] ?? "").trim();
    if (!code || !group) continue;
    result.push({ code, current_group: group, wa_number: number });
  }
  return result;
}

export function parseGLExcel(buffer: ArrayBuffer): ExcelRow[] {
  const wb = XLSX.read(buffer, { type: "array", cellDates: true });
  const sheetName = wb.SheetNames[0];
  const ws = wb.Sheets[sheetName];

  const rows: ExcelRow[] = [];
  const range = XLSX.utils.decode_range(ws["!ref"] || "A1");

  for (let r = 1; r <= range.e.r; r++) {
    const code = ws[XLSX.utils.encode_cell({ r, c: 0 })]?.v;
    const name = ws[XLSX.utils.encode_cell({ r, c: 1 })]?.v;
    const ledger = ws[XLSX.utils.encode_cell({ r, c: 3 })]?.v;
    const cdc = ws[XLSX.utils.encode_cell({ r, c: 4 })]?.v;
    const nw = ws[XLSX.utils.encode_cell({ r, c: 5 })]?.v;
    const pct = ws[XLSX.utils.encode_cell({ r, c: 6 })]?.v;
    const contact = ws[XLSX.utils.encode_cell({ r, c: 7 })]?.v;
    const dateCell = ws[XLSX.utils.encode_cell({ r, c: 8 })];

    if (!code || !name) continue;

    let open_date: string | null = null;
    if (dateCell?.v) {
      const d =
        dateCell.t === "d" ? dateCell.v : XLSX.SSF.parse_date_code(dateCell.v);
      if (d instanceof Date) {
        open_date = d.toISOString().split("T")[0];
      } else if (d && typeof d === "object" && "y" in d) {
        open_date = `${d.y}-${String(d.m).padStart(2, "0")}-${String(d.d).padStart(2, "0")}`;
      }
    }

    rows.push({
      code: String(code).trim().toUpperCase(),
      name: String(name).trim(),
      ledger: Number(ledger) || 0,
      cdc: Number(cdc) || 0,
      nw: Number(nw) || 0,
      percentage: Number(pct) || 100,
      contact: String(contact || "").trim(),
      open_date,
    });
  }

  return rows;
}

export function processGLRows(rows: ExcelRow[]) {
  return rows.map((row) => ({
    code: row.code,
    name: row.name,
    ledger: row.ledger,
    cdc: row.cdc,
    nw: row.nw,
    percentage: row.percentage,
    contact: row.contact,
    normalized_contact: normalizeContact(row.contact),
    open_date: row.open_date,
    account_status: isClosedName(row.name) ? ("Closed" as const) : ("Active" as const),
    required_group: getRequiredGroup(Math.abs(row.nw)),
    updated_at: new Date().toISOString(),
  }));
}
