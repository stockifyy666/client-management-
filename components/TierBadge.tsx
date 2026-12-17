import type { GroupTier } from "@/types";

interface Props {
  tier: GroupTier | null;
  size?: "sm" | "md";
}

export default function TierBadge({ tier, size = "sm" }: Props) {
  if (!tier) {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-2xs font-medium bg-bg-raised text-text-muted">
        Not Added
      </span>
    );
  }

  const cv = `var(--color-tier-${tier.toLowerCase()})`;
  const px = size === "md" ? "px-2.5 py-1" : "px-2 py-0.5";
  const textSize = size === "md" ? "text-xs" : "text-2xs";

  return (
    <span
      className={`inline-flex items-center ${px} rounded ${textSize} font-semibold`}
      style={{
        color: cv,
        backgroundColor: `color-mix(in srgb, ${cv} 18%, transparent)`,
        boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${cv} 40%, transparent)`,
      }}
    >
      {tier}
    </span>
  );
}
