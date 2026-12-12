/**
 * Single source of truth for how order statuses look across the portals.
 * Values mirror the backend (ounje-kitchen-backend utils/constants.js), which in
 * turn mirrors what the customer/vendor/rider apps write.
 */

export type StatusTone = "neutral" | "warning" | "info" | "progress" | "success" | "danger";

interface StatusMeta {
  label: string;
  tone: StatusTone;
}

export const ORDER_STATUS_META: Record<string, StatusMeta> = {
  pending: { label: "Pending", tone: "warning" },
  confirming: { label: "Awaiting Vendor", tone: "warning" },
  preparing: { label: "Preparing", tone: "info" },
  packaging: { label: "Preparing", tone: "info" },
  ready: { label: "Ready", tone: "info" },
  assigned: { label: "Rider Assigned", tone: "progress" },
  riding: { label: "In Delivery", tone: "progress" },
  delivered: { label: "Delivered", tone: "success" },
  completed: { label: "Delivered", tone: "success" },
  cancelled: { label: "Cancelled", tone: "danger" },
  declined: { label: "Declined", tone: "danger" },
};

export const ORDER_SUB_STATUS_LABELS: Record<string, string> = {
  confirming: "Awaiting vendor",
  confirmed: "Vendor accepted",
  packaging: "Being prepared",
  packaged: "Packed",
  preparing: "Being prepared",
  ready: "Ready for pickup",
  pending: "Pending",
  looking_for_rider: "Looking for rider",
  ready_for_pickup: "Ready for pickup",
  rider_assigned: "Rider assigned",
  picked_up: "Picked up",
  on_the_way: "On the way",
  rider_arrived: "Rider arrived",
  delivered: "Delivered",
  cancelled: "Cancelled",
  declined: "Declined",
};

/** Status filter options, in lifecycle order. Values are what the backend filters on. */
export const ORDER_STATUS_FILTERS: { value: string; label: string }[] = [
  { value: "all", label: "All statuses" },
  { value: "confirming", label: "Awaiting Vendor" },
  { value: "pending", label: "Pending" },
  { value: "packaging", label: "Preparing (app)" },
  { value: "preparing", label: "Preparing (admin)" },
  { value: "ready", label: "Ready" },
  { value: "assigned", label: "Rider Assigned" },
  { value: "riding", label: "In Delivery" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
  { value: "declined", label: "Declined" },
];

const humanize = (s: string) => s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

export function orderStatusMeta(status?: string | null): StatusMeta {
  const key = (status ?? "").toLowerCase();
  return ORDER_STATUS_META[key] ?? { label: key ? humanize(key) : "Unknown", tone: "neutral" };
}

export function orderSubStatusLabel(sub?: string | null): string {
  if (!sub) return "—";
  return ORDER_SUB_STATUS_LABELS[sub.toLowerCase()] ?? humanize(sub);
}

/** Soft badge (tinted background) classes per tone. */
export const TONE_BADGE: Record<StatusTone, string> = {
  neutral: "bg-muted text-muted-foreground border-border",
  warning: "bg-brand-yellow/20 text-amber-800 border-brand-yellow/50",
  info: "bg-sky-50 text-sky-700 border-sky-200",
  progress: "bg-violet-50 text-violet-700 border-violet-200",
  success: "bg-success/10 text-success border-success/30",
  danger: "bg-destructive/10 text-destructive border-destructive/30",
};

/** Solid banner classes per tone (e.g. the status bar on order details). */
export const TONE_SOLID: Record<StatusTone, string> = {
  neutral: "bg-muted-foreground text-white",
  warning: "bg-brand-yellow text-brand-yellow-foreground",
  info: "bg-sky-700 text-white",
  progress: "bg-violet-700 text-white",
  success: "bg-success text-success-foreground",
  danger: "bg-destructive text-white",
};

export const PAYMENT_STATUS_META: Record<string, StatusMeta> = {
  paid: { label: "Paid", tone: "success" },
  unpaid: { label: "Unpaid", tone: "danger" },
  refunded: { label: "Refunded", tone: "info" },
};

export function paymentStatusMeta(status?: string | null): StatusMeta {
  const key = (status ?? "").toLowerCase();
  return PAYMENT_STATUS_META[key] ?? { label: key ? humanize(key) : "Unpaid", tone: "danger" };
}
