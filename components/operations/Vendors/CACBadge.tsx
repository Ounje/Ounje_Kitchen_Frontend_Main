import { StatusPill } from "@/components/shared/StatusPill";

interface CACBadgeProps {
  isRegistered: boolean;
}

export function CACBadge({ isRegistered }: CACBadgeProps) {
  return (
    <StatusPill tone={isRegistered ? "success" : "danger"} dot={false}>
      {isRegistered ? "CAC Registered" : "Not Registered"}
    </StatusPill>
  );
}
