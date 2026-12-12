"use client";

import { useEffect, useRef, useState } from "react";
import { dashboardService } from "@/lib/api/services/dashboard.service";
import type { DashboardData } from "@/types";
import StatsCard from "@/components/dashboard/StatsCard";
import NotificationsList from "@/components/dashboard/NotificationsList";
import { useRouteGuard } from "@/hooks/useRouteGuard";
import {
  Users,
  ShoppingCart,
  Store,
  DollarSign,
  Bike,
  HelpCircle,
  Star,
  ChevronDown,
} from "lucide-react";

// ── Skeleton ──────────────────────────────────────────────────────────────────
function DashboardSkeleton() {
  return (
    <div className="space-y-10 pb-10 px-4 md:px-6 lg:px-10 animate-pulse">
      {/* Header */}
      <div className="mt-10 flex items-center justify-between flex-wrap gap-4">
        <div className="h-8 w-40 rounded-md bg-gray-200" />
        <div className="h-10 w-32 rounded-md bg-gray-200" />
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {Array.from({ length: 7 }).map((_, i) => (
          <div
            key={i}
            className="p-6 bg-surface rounded-xl shadow-sm border border-border space-y-4"
          >
            <div className="h-6 w-6 rounded-full bg-gray-200" />
            <div className="h-6 w-24 rounded-md bg-gray-200" />
            <div className="h-4 w-32 rounded-md bg-gray-200" />
          </div>
        ))}
      </div>

      {/* Notifications */}
      <div className="space-y-4">
        <div className="h-6 w-48 rounded-md bg-gray-200" />
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-16 w-full rounded-lg bg-gray-200" />
          ))}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
export default function AdminDashboard() {
  const { shouldRender, Reloading } = useRouteGuard({ returnRenderFlag: true });

  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [periodRevenue, setPeriodRevenue] = useState<number | null>(null);
  const [periodLoading, setPeriodLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState<"Daily" | "Weekly" | "Monthly" | "Yearly">(
    "Weekly"
  );

  // ── Fetch ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!shouldRender) return;

    const load = async () => {
      try {
        setLoading(true);
        setError("");
        const res: any = await dashboardService.getDashboard();
        // Backend wraps in { success, data: { users, orders, ... } }
        // apiClient unwraps one level, so res may be the DashboardData directly
        // or still have a nested .data — handle both shapes safely
        const data: DashboardData = res?.users ? res : (res?.data ?? res);
        setDashboard(data);
      } catch (err: any) {
        setError(err?.message || "Failed to load dashboard");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [shouldRender]);

  // ── Close dropdown on outside click ───────────────────────────────────────
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const loadPeriodRevenue = (period: typeof selectedPeriod) => {
    setPeriodLoading(true);
    dashboardService
      .getRevenue(period.toLowerCase() as "daily" | "weekly" | "monthly" | "yearly")
      .then((res: any) => {
        // Response: { success, period, data: { totalGrossRevenue, ... } }
        const gross = res?.data?.totalGrossRevenue ?? null;
        setPeriodRevenue(typeof gross === "number" ? gross : null);
      })
      .catch(() => setPeriodRevenue(null))
      .finally(() => setPeriodLoading(false));
  };

  // Load the default period's revenue too, so the card matches its label.
  useEffect(() => {
    if (shouldRender) loadPeriodRevenue(selectedPeriod);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shouldRender]);

  const handlePeriodSelect = (period: typeof selectedPeriod) => {
    setSelectedPeriod(period);
    setShowDropdown(false);
    loadPeriodRevenue(period);
  };

  // ── Guards ─────────────────────────────────────────────────────────────────
  if (!shouldRender || Reloading || loading) return <DashboardSkeleton />;

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg max-w-xl mx-auto mt-10">
        <p className="font-semibold">Error loading dashboard</p>
        <p className="text-sm mt-1">{error}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-3 text-sm underline text-red-600"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!dashboard) {
    return <div className="text-gray-400 text-sm p-6">No data available.</div>;
  }

  const { users, orders, ratings, queries, revenue } = dashboard;

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-10 pb-10 px-4 md:px-6 lg:px-10 animate-fadeIn">
      {/* Header */}
      <div className="mt-8 mb-6 flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-black text-foreground tracking-tight">Dashboard Overview</h1>
          <p className="text-sm font-semibold text-muted-foreground mt-1">
            Monitor the live performance of Ounje Kitchen.
          </p>
        </div>

        {/* Period dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setShowDropdown((p) => !p)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-border bg-surface text-foreground hover:bg-muted/30 shadow-sm text-sm font-bold transition-all"
          >
            <span>{selectedPeriod}</span>
            <ChevronDown
              className={`w-4 h-4 text-primary transition-transform duration-300 ${showDropdown ? "rotate-180" : ""}`}
            />
          </button>

          {showDropdown && (
            <div className="absolute right-0 mt-2 w-48 bg-surface border border-border rounded-xl shadow-xl py-2 z-50 animate-in fade-in slide-in-from-top-2">
              {(["Daily", "Weekly", "Monthly", "Yearly"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => handlePeriodSelect(p)}
                  className={`w-full px-4 py-2.5 text-left text-sm font-medium transition-colors ${
                    selectedPeriod === p
                      ? "bg-surface-secondary text-primary font-bold"
                      : "text-muted-foreground hover:bg-surface-secondary"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          icon={Users}
          value={(
            (users?.customers ?? 0) +
            (users?.vendors ?? 0) +
            (users?.riders ?? 0)
          ).toLocaleString()}
          label="Total Users"
        />
        <StatsCard
          icon={ShoppingCart}
          value={(orders?.total ?? 0).toLocaleString()}
          label="Total Orders"
        />
        <StatsCard
          icon={Store}
          value={(users?.vendors ?? 0).toLocaleString()}
          label="Total Vendors"
        />
        <StatsCard
          icon={DollarSign}
          value={
            periodLoading ? "…" : `₦${(periodRevenue ?? revenue?.gross ?? 0).toLocaleString()}`
          }
          label={`Revenue (${selectedPeriod})`}
        />
        <StatsCard icon={Bike} value={(users?.riders ?? 0).toLocaleString()} label="Total Riders" />
        <StatsCard
          icon={HelpCircle}
          value={(queries?.open ?? 0).toLocaleString()}
          label="Open Queries"
        />
        <StatsCard
          icon={Star}
          value={(ratings?.totalRatings ?? 0).toLocaleString()}
          label="Total Ratings"
        />
      </div>

      {/* Notifications */}
      <section className="space-y-4 pt-4">
        <NotificationsList />
      </section>
    </div>
  );
}
