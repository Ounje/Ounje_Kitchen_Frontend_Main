import { StatusPill } from "@/components/shared/StatusPill";
import { StatusBadge } from "@/components/operations/StatusBadge";

const SIZE_MAP = { sm: "px-2 py-0.5 text-[11px]", md: "", lg: "px-3 py-1 text-sm" };

interface AccountStatusBadgeProps {
  status: "active" | "suspended";
  size?: "sm" | "md" | "lg";
}

export function AccountStatusBadge({ status, size = "sm" }: AccountStatusBadgeProps) {
  return <StatusBadge status={status} size={size} />;
}

interface RiderStatusBadgeProps {
  status: "free" | "busy" | "verified";
  size?: "sm" | "md" | "lg";
}

const RIDER_STATUS = {
  free: { tone: "success", label: "Free" },
  busy: { tone: "warning", label: "Busy" },
  verified: { tone: "info", label: "Verified" },
} as const;

export function RiderStatusBadge({ status, size = "sm" }: RiderStatusBadgeProps) {
  const cfg = RIDER_STATUS[status] ?? { tone: "neutral" as const, label: status };
  return (
    <StatusPill tone={cfg.tone} className={SIZE_MAP[size]}>
      {cfg.label}
    </StatusPill>
  );
}
