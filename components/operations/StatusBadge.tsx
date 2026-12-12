import { StatusPill } from "@/components/shared/StatusPill";
import type { StatusTone } from "@/lib/order-status";

type Status = "active" | "suspended" | "unverified" | "verified" | "inactive" | string;

interface StatusBadgeProps {
  status: Status;
  size?: "sm" | "md" | "lg";
}

const STATUS_MAP: Record<string, { tone: StatusTone; label: string }> = {
  active: { tone: "success", label: "Active" },
  verified: { tone: "success", label: "Verified" },
  suspended: { tone: "danger", label: "Suspended" },
  inactive: { tone: "neutral", label: "Inactive" },
  unverified: { tone: "warning", label: "Unverified" },
  pending: { tone: "warning", label: "Pending" },
  deleted: { tone: "neutral", label: "Deleted" },
};

const SIZE_MAP = { sm: "px-2 py-0.5 text-[11px]", md: "", lg: "px-3 py-1 text-sm" };

export function StatusBadge({ status, size = "md" }: StatusBadgeProps) {
  const config = STATUS_MAP[(status ?? "").toLowerCase()] ?? {
    tone: "neutral" as StatusTone,
    label: status,
  };
  return (
    <StatusPill tone={config.tone} className={SIZE_MAP[size]}>
      {config.label}
    </StatusPill>
  );
}
