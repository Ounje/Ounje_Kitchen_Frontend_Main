import { StatusBadge as BaseStatusBadge } from "@/components/operations/StatusBadge";

interface StatusBadgeProps {
  status: "active" | "suspended";
  size?: "sm" | "md" | "lg";
}

/** Vendor account status — same standard pill as the rest of the portal. */
export function StatusBadge({ status, size = "md" }: StatusBadgeProps) {
  return <BaseStatusBadge status={status} size={size} />;
}
