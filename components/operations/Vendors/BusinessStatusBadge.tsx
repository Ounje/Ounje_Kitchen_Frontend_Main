import { StatusPill } from "@/components/shared/StatusPill";

interface BusinessStatusBadgeProps {
  status: "registered" | "unregistered" | "pending";
}

const CFG = {
  registered: { tone: "success", label: "Registered" },
  unregistered: { tone: "neutral", label: "Unregistered" },
  pending: { tone: "warning", label: "Pending" },
} as const;

export function BusinessStatusBadge({ status }: BusinessStatusBadgeProps) {
  const cfg = CFG[status] ?? CFG.unregistered;
  return <StatusPill tone={cfg.tone}>{cfg.label}</StatusPill>;
}
