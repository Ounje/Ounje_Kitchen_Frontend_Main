"use client";

import { NativeSelect } from "@/components/ui/native-select";
import { useState, useEffect, useCallback } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, Flag, Eye } from "lucide-react";
import { OrderInfoModal } from "@/components/dashboard/orders/order-info-modal";
import { FlagConfirmModal, FlagSuccessModal } from "@/components/dashboard/orders/flag-modals";
import { superAdminApi, type Order } from "@/lib/api/api";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

type OrderPeriod = "daily" | "monthly" | "yearly";
type OrderTab = "active" | "delivered" | "rejected";

const ITEMS_PER_PAGE = 7;

// How many orders to fetch per request. Yearly needs a large window.
const FETCH_LIMITS: Record<OrderPeriod, number> = {
  daily: 50,
  monthly: 300,
  yearly: 1000,
};

const TAB_CONFIG: { id: OrderTab; label: string }[] = [
  { id: "active", label: "Active Orders" },
  { id: "delivered", label: "Delivered Orders" },
  { id: "rejected", label: "Rejected/Reported Orders" },
];

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

/** Returns the start of the chosen period (midnight for daily, 1st for monthly, etc.) */
function getPeriodStart(period: OrderPeriod): Date {
  const now = new Date();
  if (period === "daily") {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    return d;
  }
  if (period === "monthly") return new Date(now.getFullYear(), now.getMonth(), 1);
  return new Date(now.getFullYear(), 0, 1); // yearly
}

function filterByPeriod(orders: Order[], period: OrderPeriod): Order[] {
  const start = getPeriodStart(period);
  return orders.filter((o) => o.createdAt && new Date(o.createdAt) >= start);
}

/**
 * Groups orders into labelled buckets:
 *   daily   → single "Today" group
 *   monthly → one group per day  e.g. "15 Jan 2025"
 *   yearly  → one group per month e.g. "January 2025"
 */
function groupByPeriod(orders: Order[], period: OrderPeriod): [string, Order[]][] {
  if (period === "daily") {
    return orders.length ? [["Today", orders]] : [];
  }

  const map = new Map<string, Order[]>();
  for (const order of orders) {
    const d = new Date(order.createdAt);
    const key =
      period === "monthly"
        ? d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
        : d.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(order);
  }
  // Return in descending date order (most recent first)
  return Array.from(map.entries()).reverse();
}

/** Derive a display-friendly order name from real backend data. */
function getOrderName(order: Order): string {
  if (order.items?.[0]?.name) return order.items[0].name;
  if (order.storeName) return order.storeName;
  return `Order ${order.orderNumber ?? order._id ?? order.id}`;
}

/** Derive a display image. */
function getOrderImage(order: Order): string | null {
  if (order.foodImage) return order.foodImage;
  if (order.items?.[0]?.image) return order.items[0].image;
  return null;
}

// ─────────────────────────────────────────────────────────────────────────────
// Skeleton
// ─────────────────────────────────────────────────────────────────────────────

function OrderCardSkeleton() {
  return (
    <div className="bg-secondary rounded-xl p-3 border border-border">
      <div className="flex gap-4 items-center">
        <Skeleton className="w-24 h-24 md:w-28 md:h-28 rounded-xl shrink-0" />
        <div className="flex-1 space-y-3 py-2">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-4 w-32" />
        </div>
        <div className="flex items-center gap-2 shrink-0 pr-2">
          <Skeleton className="w-9 h-9 rounded-full" />
          <Skeleton className="w-9 h-9 rounded-full" />
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Pagination bar
// ─────────────────────────────────────────────────────────────────────────────

function Pagination({
  page,
  totalPages,
  total,
  showing,
  onChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  showing: number;
  onChange: (p: number) => void;
}) {
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1)
    .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
    .reduce<(number | "…")[]>((acc, p, i, arr) => {
      if (i > 0 && p - (arr[i - 1] as number) > 1) acc.push("…");
      acc.push(p);
      return acc;
    }, []);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-muted-foreground">
      <span>
        Displaying {showing} of {total}
      </span>
      <div className="flex items-center gap-1 flex-wrap justify-center">
        <PageBtn label="First" onClick={() => onChange(1)} disabled={page <= 1} />
        <PageBtn
          label={<ChevronLeft size={16} />}
          onClick={() => onChange(page - 1)}
          disabled={page <= 1}
        />
        {pages.map((p, i) =>
          p === "…" ? (
            <span key={`e-${i}`} className="px-2">
              …
            </span>
          ) : (
            <button
              key={p}
              onClick={() => onChange(p as number)}
              className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${
                p === page
                  ? "bg-primary text-primary-foreground"
                  : "hover:bg-secondary text-foreground border border-border"
              }`}
            >
              {p}
            </button>
          )
        )}
        <PageBtn
          label={<ChevronRight size={16} />}
          onClick={() => onChange(page + 1)}
          disabled={page >= totalPages}
        />
        <PageBtn label="Last" onClick={() => onChange(totalPages)} disabled={page >= totalPages} />
      </div>
    </div>
  );
}

function PageBtn({
  label,
  onClick,
  disabled,
}: {
  label: React.ReactNode;
  onClick: () => void;
  disabled: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="px-3 py-1.5 rounded-lg border border-border text-foreground text-sm disabled:opacity-40 disabled:cursor-not-allowed hover:bg-secondary transition-colors flex items-center"
    >
      {label}
    </button>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Order Card
// ─────────────────────────────────────────────────────────────────────────────

function OrderCard({
  order,
  onView,
  onFlag,
}: {
  order: Order;
  onView: () => void;
  onFlag: () => void;
}) {
  const image = getOrderImage(order);
  const orderName = getOrderName(order);
  const orderId = order.orderNumber ?? order._id ?? order.id;

  return (
    <div
      className="bg-secondary rounded-xl p-3 border border-border hover:shadow-md transition-shadow cursor-pointer"
      onClick={onView}
    >
      <div className="flex gap-4">
        {/* Image */}
        <div className="shrink-0 w-24 h-24 md:w-28 md:h-28 rounded-xl overflow-hidden bg-primary/10 flex items-center justify-center">
          {image ? (
            <img src={image} alt={orderName} className="w-full h-full object-cover" />
          ) : (
            <span className="text-4xl">📦</span>
          )}
        </div>

        {/* Info */}
        <div className="flex items-center justify-between gap-4 w-full min-w-0">
          {/* Name + amount + reported badge */}
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-xl text-black truncate">{orderName}</h3>
            <p className="text-base text-black">
              <span className="font-semibold">Total Amount:</span> ₦
              {(order.totalAmount ?? 0).toLocaleString()}
            </p>
            {order.isReported && (
              <span className="inline-block mt-1 text-xs font-semibold bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full">
                ⚑ Reported
              </span>
            )}
          </div>

          {/* Vendor + order ID (hidden on small screens) */}
          <div className="flex-1 min-w-0 hidden md:block">
            <p className="text-base text-black">
              <span className="font-semibold">Vendor:</span>{" "}
              {order.storeName ?? order.vendorName ?? "—"}
            </p>
            <p className="text-base text-black">
              <span className="font-semibold">Order ID:</span>{" "}
              <span className="font-mono text-sm">{orderId}</span>
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onView();
              }}
              className="p-2 bg-primary text-primary-foreground rounded-full hover:opacity-90 transition-opacity"
              title="View order details"
            >
              <Eye size={18} />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onFlag();
              }}
              disabled={order.isReported}
              className="p-2 bg-accent text-accent-foreground rounded-full hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
              title={order.isReported ? "Already flagged" : "Flag order"}
            >
              <Flag size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────────────────────────────────────

export default function OrdersPage() {
  const [period, setPeriod] = useState<OrderPeriod>("daily");
  const [activeTab, setActiveTab] = useState<OrderTab>("active");
  const [page, setPage] = useState(1);

  // Raw orders from the API — keyed by tab so switching tabs is instant
  const [cache, setCache] = useState<Partial<Record<OrderTab, Order[]>>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal state
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [showFlagConfirm, setShowFlagConfirm] = useState(false);
  const [showFlagSuccess, setShowFlagSuccess] = useState(false);
  const [flagging, setFlagging] = useState(false);

  // ── Fetch ────────────────────────────────────────────────────────────────
  //
  // Orders are fetched per status tab for the selected period (startDate is
  // applied server-side) and cached per tab so switching tabs is instant.

  const fetchOrders = useCallback(async (tab: OrderTab, currentPeriod: OrderPeriod) => {
    setLoading(true);
    setError(null);
    try {
      const res = await superAdminApi.orders.getAll({
        status: tab,
        page: 1,
        limit: FETCH_LIMITS[currentPeriod],
        // Server-side date window, so the fetch limit isn't spent on older orders.
        startDate: getPeriodStart(currentPeriod).toISOString(),
      });
      setCache((prev) => ({ ...prev, [tab]: res.data ?? [] }));
    } catch (err: any) {
      const msg = err?.message || "Failed to load orders";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch on mount and whenever tab or period changes
  useEffect(() => {
    fetchOrders(activeTab, period);
  }, [activeTab, period, fetchOrders]);

  // ── Derived data ─────────────────────────────────────────────────────────

  const allOrders = cache[activeTab] ?? [];
  const periodFiltered = filterByPeriod(allOrders, period);
  const grouped = groupByPeriod(periodFiltered, period); // [string, Order[]][]
  const flatOrders = grouped.flatMap(([, orders]) => orders);
  const totalPages = Math.max(1, Math.ceil(flatOrders.length / ITEMS_PER_PAGE));
  const startIndex = (page - 1) * ITEMS_PER_PAGE;

  // Build a paginated subset of the grouped structure (groups stay intact across page boundary)
  const pagedGrouped = (() => {
    const result: [string, Order[]][] = [];
    let cursor = 0;
    for (const [key, orders] of grouped) {
      const pageOrders: Order[] = [];
      for (const order of orders) {
        if (cursor >= startIndex && cursor < startIndex + ITEMS_PER_PAGE) {
          pageOrders.push(order);
        }
        cursor++;
      }
      if (pageOrders.length > 0) result.push([key, pageOrders]);
    }
    return result;
  })();

  // ── Tab / period handlers ────────────────────────────────────────────────

  const handleTabChange = (tab: OrderTab) => {
    setActiveTab(tab);
    setPage(1);
  };

  const handlePeriodChange = (p: OrderPeriod) => {
    setPeriod(p);
    setPage(1);
    // Invalidate cache for current tab so we re-fetch with the right limit
    setCache((prev) => {
      const next = { ...prev };
      delete next[activeTab];
      return next;
    });
  };

  // ── Order modal ──────────────────────────────────────────────────────────

  const handleOpenOrder = (order: Order) => {
    setSelectedOrder(order);
    setShowOrderModal(true);
  };

  const handleFlagClick = () => {
    setShowOrderModal(false);
    setShowFlagConfirm(true);
  };

  // ── Flag order ────────────────────────────────────────────────────────────
  // Calls PUT /api/superadmin/orders/:id/flag — confirmed in router and controller.
  // Sets isReported = true (distinct from override which resolves/clears reports).

  const handleConfirmFlag = async () => {
    if (!selectedOrder) return;
    setFlagging(true);
    try {
      await superAdminApi.orders.flag(selectedOrder._id ?? selectedOrder.id, {
        reason: "Flagged for review by Super Admin",
      });

      // Optimistically update cache so card shows "Reported" badge immediately
      setCache((prev) => {
        const tabOrders = prev[activeTab] ?? [];
        return {
          ...prev,
          [activeTab]: tabOrders.map((o) =>
            (o._id ?? o.id) === (selectedOrder._id ?? selectedOrder.id)
              ? { ...o, isReported: true }
              : o
          ),
        };
      });

      setShowFlagConfirm(false);
      setShowFlagSuccess(true);
      toast.success("Order flagged for review");
    } catch (err: any) {
      toast.error(err?.message || "Failed to flag order");
      setShowFlagConfirm(false);
    } finally {
      setFlagging(false);
    }
  };

  const handleSuccessClose = () => {
    setShowFlagSuccess(false);
    setSelectedOrder(null);
  };

  // ── Render ───────────────────────────────────────────────────────────────

  const showingCount = Math.min(ITEMS_PER_PAGE, Math.max(0, flatOrders.length - startIndex));

  return (
    <>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground">Orders</h1>
          <NativeSelect
            className="w-auto min-w-36"
            value={period}
            onChange={(e) => handlePeriodChange(e.target.value as OrderPeriod)}
          >
            <option value="daily">Daily</option>
            <option value="monthly">Monthly</option>
            <option value="yearly">Yearly</option>
          </NativeSelect>
        </div>

        {/* Tabs */}
        <div className="flex gap-3 flex-wrap">
          {TAB_CONFIG.map((tab) => (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              className={`px-6 py-3 rounded-lg font-semibold transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-secondary-foreground hover:opacity-90"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Error banner */}
        {error && (
          <div className="bg-destructive/10 border border-destructive/20 rounded-xl p-4 flex items-center justify-between gap-4">
            <p className="text-destructive text-sm font-medium">{error}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchOrders(activeTab, period)}
              className="border-destructive text-destructive hover:bg-destructive/10 shrink-0"
            >
              Retry
            </Button>
          </div>
        )}

        {/* Orders list */}
        <div className="space-y-6">
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <OrderCardSkeleton key={i} />
              ))}
            </div>
          ) : flatOrders.length === 0 ? (
            <div className="text-center py-16 bg-secondary/40 rounded-xl border border-border">
              <p className="text-muted-foreground text-lg">
                No {activeTab} orders found{period !== "yearly" ? " for this period" : ""}.
              </p>
              {period !== "yearly" && (
                <button
                  onClick={() => handlePeriodChange("yearly")}
                  className="mt-3 text-sm text-primary underline underline-offset-2"
                >
                  Try viewing all time
                </button>
              )}
            </div>
          ) : (
            pagedGrouped.map(([groupKey, groupOrders]) => (
              <div key={groupKey} className="space-y-3">
                <h2 className="text-lg font-semibold text-foreground">{groupKey}</h2>
                {groupOrders.map((order) => (
                  <OrderCard
                    key={order._id ?? order.id}
                    order={order}
                    onView={() => handleOpenOrder(order)}
                    onFlag={() => {
                      setSelectedOrder(order);
                      setShowFlagConfirm(true);
                    }}
                  />
                ))}
              </div>
            ))
          )}
        </div>

        {/* Pagination */}
        {!loading && flatOrders.length > 0 && (
          <div className="bg-card rounded-xl p-5 border border-border">
            <Pagination
              page={page}
              totalPages={totalPages}
              total={flatOrders.length}
              showing={showingCount}
              onChange={(p) => {
                setPage(p);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          </div>
        )}
      </div>

      {/* Modals */}
      {showOrderModal && selectedOrder && (
        <OrderInfoModal
          order={selectedOrder}
          onClose={() => setShowOrderModal(false)}
          onFlagClick={handleFlagClick}
        />
      )}

      {showFlagConfirm && selectedOrder && (
        <FlagConfirmModal
          loading={flagging}
          onConfirm={handleConfirmFlag}
          onCancel={() => setShowFlagConfirm(false)}
        />
      )}

      {showFlagSuccess && <FlagSuccessModal onClose={handleSuccessClose} />}
    </>
  );
}
