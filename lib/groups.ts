import type { GroupTier } from "@/types";

export const GROUP_TIERS: GroupTier[] = [
  "Basic",
  "Bronze",
  "Standard",
  "Silver",
  "Gold",
  "Platinum",
  "Signature",
  "Diamond",
];

export const TIER_THRESHOLDS: Record<GroupTier, number> = {
  Basic: 0,
  Bronze: 75000,
  Standard: 250000,
  Silver: 500000,
  Gold: 1000000,
  Platinum: 2000000,
  Signature: 3500000,
  Diamond: 5000000,
};

export const TIER_COLORS: Record<GroupTier, string> = {
  Basic:     "var(--color-tier-basic)",
  Bronze:    "var(--color-tier-bronze)",
  Standard:  "var(--color-tier-standard)",
  Silver:    "var(--color-tier-silver)",
  Gold:      "var(--color-tier-gold)",
  Platinum:  "var(--color-tier-platinum)",
  Signature: "var(--color-tier-signature)",
  Diamond:   "var(--color-tier-diamond)",
};

export const TIER_BG: Record<GroupTier, string> = {
  Basic: "rgba(82,82,91,0.12)",
  Bronze: "rgba(146,64,14,0.15)",
  Standard: "rgba(29,78,216,0.15)",
  Silver: "rgba(100,116,139,0.12)",
  Gold: "rgba(180,83,9,0.15)",
  Platinum: "rgba(67,56,202,0.15)",
  Signature: "rgba(124,58,237,0.15)",
  Diamond: "rgba(14,116,144,0.15)",
};

export function getRequiredGroup(absNW: number): GroupTier {
  if (absNW >= 5_000_000) return "Diamond";
  if (absNW >= 3_500_000) return "Signature";
  if (absNW >= 2_000_000) return "Platinum";
  if (absNW >= 1_000_000) return "Gold";
  if (absNW >= 500_000) return "Silver";
  if (absNW >= 250_000) return "Standard";
  if (absNW >= 75_000) return "Bronze";
  return "Basic";
}

export function normalizeContact(raw: string | number | null): string {
  if (!raw) return "";
  const str = String(raw).replace(/[+\-\s()]/g, "");
  return str.slice(-10);
}

export function formatNW(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 10_000_000) return `${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000_000) return `${(abs / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${(abs / 1_000).toFixed(1)}K`;
  return abs.toFixed(0);
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-PK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(value));
}

export const LOW_WORTH_THRESHOLD = 25_000;

// The back office marks closed accounts by prefixing the name with "Close"/"Closed"
export function isClosedName(name: string): boolean {
  return /^\s*close/i.test(name);
}
