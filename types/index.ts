export type GroupTier =
  | "Basic"
  | "Bronze"
  | "Standard"
  | "Silver"
  | "Gold"
  | "Platinum"
  | "Signature"
  | "Diamond";

export type AccountStatus = "Active" | "Closed";

export type TransferStatus = "pending" | "confirmed" | "cancelled";

export interface Client {
  id: string;
  code: string;
  name: string;
  ledger: number;
  cdc: number;
  nw: number;
  percentage: number;
  contact: string;
  normalized_contact: string;
  open_date: string | null;
  account_status: AccountStatus;
  required_group: GroupTier;
  current_group: GroupTier | null;
  created_at: string;
  updated_at: string;
}

export interface WhatsAppMember {
  id: string;
  client_id: string;
  group_name: GroupTier;
  whatsapp_number: string | null;
  normalized_number: string | null;
  confirmed_at: string | null;
  created_at: string;
  client?: Client;
}

export interface Transfer {
  id: string;
  client_id: string;
  from_group: GroupTier;
  to_group: GroupTier;
  status: TransferStatus;
  note?: string | null;
  reminder_date?: string | null;
  confirmed_at: string | null;
  created_at: string;
  client?: Client;
}

export interface ActivityLog {
  id: string;
  client_id: string;
  action: string;
  details: Record<string, unknown>;
  created_at: string;
  client?: Client;
}

export interface DashboardStats {
  total_clients: number;
  active_clients: number;
  closed_clients: number;
  added_to_whatsapp: number;
  not_added: number;
  pending_transfers: number;
  low_worth: number;
  duplicates: number;
  by_group: Record<GroupTier, number>;
}

export interface ExcelRow {
  code: string;
  name: string;
  ledger: number;
  cdc: number;
  nw: number;
  percentage: number;
  contact: string;
  open_date: string | null;
}
