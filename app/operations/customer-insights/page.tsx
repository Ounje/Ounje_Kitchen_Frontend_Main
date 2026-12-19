"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowRight,
  Download,
  Loader2,
  RefreshCw,
  Search,
  ShoppingBag,
  UserPlus,
  Users,
  UserX,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useRouteGuard } from "@/hooks/useRouteGuard";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  customerInsightsService,
  type InsightCustomer,
  type PurchaseSegment,
} from "@/lib/api/services/customerInsights.service";
import { formatDate, formatPhone } from "@/lib/customer-insights-export";
import ExportDialog, {
  type ExportScope,
} from "@/components/operations/customer-insights/ExportDialog";

// Validated categorical pair (CVD-safe): purchased = slot 1, not purchased = slot 2.
const COLORS: Record<PurchaseSegment, string> = {
  purchased: "#257de0",
  not_purchased: "#f47230",
};
const LABELS: Record<PurchaseSegment, string> = {
  purchased: "Purchased",
  not_purchased: "Not purchased",
};

const REFRESH_MS = 60_000;
const PAGE_SIZE = 20;

type SegmentFilter = "all" | PurchaseSegment;

const naira = (n: number) => `₦${Math.round(n).toLocaleString()}`;

function monthLabel(key: string) {
  const [y, m] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-GB", {
    month: "short",
    year: "2-digit",
    timeZone: "UTC",
  });
}

function timeAgo(iso: string | null) {
  if (!iso) return "";
  const diff = Date.now() - new Date(iso).getTime();
  const d = Math.floor(diff / 86_400_000);
  if (d < 1) {
    const h = Math.floor(diff / 3_600_000);
    return h < 1 ? "just now" : `${h}h ago`;
  }
  return d === 1 ? "yesterday" : `${d} days ago`;
}

// ── Small pieces ──────────────────────────────────────────────────────────────
function StatTile({
  title,
  value,
  sub,
  icon: Icon,
  swatch,
  active,
  onClick,
}: {
  title: string;
  value: string | number;
  sub: string;
  icon: React.ElementType;
  swatch?: string;
  active?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className={`text-left rounded-2xl border bg-surface p-5 shadow-sm transition-all ${
        onClick ? "hover:shadow-md cursor-pointer" : "cursor-default"
      } ${active ? "border-primary ring-1 ring-primary" : "border-border"}`}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="p-2.5 rounded-xl bg-surface-secondary">
          <Icon className="h-5 w-5 text-foreground" />
        </div>
        {swatch && <span className="h-3 w-3 rounded-full" style={{ background: swatch }} />}
      </div>
      <p className="text-3xl font-black text-foreground tracking-tight leading-none mb-1.5">
        {typeof value === "number" ? value.toLocaleString() : value}
      </p>
      <p className="text-sm font-semibold text-foreground/80">{title}</p>
      <p className="text-xs text-muted-foreground mt-1">{sub}</p>
    </button>
  );
}

function SegmentPill({ segment }: { segment: PurchaseSegment }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border px-2 py-0.5 text-[11px] font-semibold text-foreground whitespace-nowrap">
      <span className="h-2 w-2 rounded-full" style={{ background: COLORS[segment] }} />
      {LABELS[segment]}
    </span>
  );
}

function GrowthTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="rounded-lg border border-border bg-white px-3 py-2 text-xs shadow-md">
      <p className="font-bold mb-1">{monthLabel(label)}</p>
      <p className="flex items-center gap-2">
        <span className="h-2 w-2 rounded-full" style={{ background: COLORS.purchased }} />
        Purchased: <b>{p.totalPurchased}</b>
      </p>
      <p className="flex items-center gap-2">
        <span className="h-2 w-2 rounded-full" style={{ background: COLORS.not_purchased }} />
        Not purchased: <b>{p.notPurchased}</b>
      </p>
      <p className="mt-1 text-muted-foreground">
        Total users: <b className="text-foreground">{p.totalUsers}</b> · +{p.signups} sign-ups, +
        {p.firstPurchases} first purchases
      </p>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default function CustomerInsightsPage() {
  const { shouldRender, Reloading } = useRouteGuard({ returnRenderFlag: true });

  const { data, isLoading, isFetching, error, refetch, dataUpdatedAt } = useQuery({
    queryKey: ["operations", "customer-insights"],
    queryFn: customerInsightsService.getInsights,
    enabled: shouldRender,
    refetchInterval: REFRESH_MS,
    refetchOnWindowFocus: true,
  });

  const [segment, setSegment] = useState<SegmentFilter>("all");
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [justMoved, setJustMoved] = useState<Set<string>>(new Set());
  const [exportOpen, setExportOpen] = useState(false);
  const [exportScope, setExportScope] = useState<ExportScope>("filtered");

  // Detect customers who moved from "not purchased" to "purchased" since the last refresh.
  const prevSegments = useRef<Map<string, PurchaseSegment> | null>(null);
  useEffect(() => {
    if (!data) return;
    const next = new Map(data.customers.map((c) => [c.id, c.segment]));
    const prev = prevSegments.current;
    if (prev) {
      const moved = data.customers.filter(
        (c) => c.segment === "purchased" && prev.get(c.id) === "not_purchased"
      );
      if (moved.length > 0) {
        toast.success(
          moved.length === 1
            ? `${moved[0].name || "A customer"} just made their first purchase`
            : `${moved.length} customers just made their first purchase`
        );
        setJustMoved((s) => new Set([...s, ...moved.map((m) => m.id)]));
      }
    }
    prevSegments.current = next;
  }, [data]);

  const customers = useMemo(() => data?.customers ?? [], [data]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    // Digits-only query, ignoring a local leading 0 (0803… matches +234803…)
    const qDigits = q.replace(/\D/g, "").replace(/^0/, "");
    const fromTs = from ? new Date(from).getTime() : null;
    const toTs = to ? new Date(to).getTime() + 86_399_999 : null;
    return customers
      .filter((c) => segment === "all" || c.segment === segment)
      .filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.email.includes(q) ||
          (qDigits.length > 0 && c.phone.replace(/\D/g, "").includes(qDigits))
      )
      .filter((c) => {
        if (!fromTs && !toTs) return true;
        const t = c.signedUpAt ? new Date(c.signedUpAt).getTime() : null;
        if (t === null) return false;
        return (!fromTs || t >= fromTs) && (!toTs || t <= toTs);
      })
      .sort((a, b) => {
        // Freshly converted first, then most recent activity
        const am = justMoved.has(a.id) ? 1 : 0;
        const bm = justMoved.has(b.id) ? 1 : 0;
        if (am !== bm) return bm - am;
        const at = new Date(a.lastPurchaseAt ?? a.signedUpAt ?? 0).getTime();
        const bt = new Date(b.lastPurchaseAt ?? b.signedUpAt ?? 0).getTime();
        return bt - at;
      });
  }, [customers, segment, search, from, to, justMoved]);

  useEffect(() => setPage(1), [segment, search, from, to]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const selected = useMemo(
    () => customers.filter((c) => selectedIds.has(c.id)),
    [customers, selectedIds]
  );
  const allPageSelected = pageRows.length > 0 && pageRows.every((r) => selectedIds.has(r.id));

  const recentlyConverted = useMemo(
    () =>
      customers
        .filter((c) => c.firstPurchaseAt)
        .sort(
          (a, b) => new Date(b.firstPurchaseAt!).getTime() - new Date(a.firstPurchaseAt!).getTime()
        )
        .slice(0, 6),
    [customers]
  );

  const trend = useMemo(
    () => (data?.trend ?? []).map((t) => ({ ...t, notPurchased: t.totalUsers - t.totalPurchased })),
    [data]
  );

  const toggleRow = (id: string) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const togglePage = () =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      pageRows.forEach((r) => (allPageSelected ? next.delete(r.id) : next.add(r.id)));
      return next;
    });

  const openExport = (scope: ExportScope) => {
    setExportScope(scope);
    setExportOpen(true);
  };

  if (!shouldRender || Reloading || isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !data?.summary) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-6 mt-8">
        <div className="flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-red-900">Couldn&apos;t load customer insights</p>
            <p className="text-sm text-red-700 mt-1">{(error as any)?.message ?? "No data"}</p>
            <button
              type="button"
              onClick={() => refetch()}
              className="mt-3 text-sm font-medium text-red-700 underline hover:text-red-900"
            >
              Try again
            </button>
          </div>
        </div>
      </div>
    );
  }

  const { summary } = data;
  const donut = (["purchased", "not_purchased"] as PurchaseSegment[]).map((s) => ({
    key: s,
    name: LABELS[s],
    value: s === "purchased" ? summary.purchased : summary.notPurchased,
  }));
  const pct = (n: number) =>
    summary.totalUsers ? `${Math.round((n / summary.totalUsers) * 1000) / 10}%` : "0%";

  return (
    <div className="space-y-6 sm:space-y-8 animate-fadeIn pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mt-8">
        <div>
          <h1 className="text-3xl sm:text-4xl font-black text-foreground tracking-tight">
            Customer Insights
          </h1>
          <p className="text-sm font-medium text-muted-foreground mt-1">
            Who has bought food on Ounje and who hasn&apos;t yet. Customers move across
            automatically when their first order goes through.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground hidden sm:inline">
            Updated {new Date(dataUpdatedAt).toLocaleTimeString()} · refreshes every minute
          </span>
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button size="sm" onClick={() => openExport("filtered")}>
            <Download className="w-4 h-4" />
            Export
          </Button>
        </div>
      </div>

      {/* Stat tiles — click to filter the table */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatTile
          title="Total users"
          value={summary.totalUsers}
          sub={`+${summary.signedUpLast30Days} signed up in the last 30 days`}
          icon={Users}
          active={segment === "all"}
          onClick={() => setSegment("all")}
        />
        <StatTile
          title="Made a purchase"
          value={summary.purchased}
          sub={`${summary.conversionRate}% of all users`}
          icon={ShoppingBag}
          swatch={COLORS.purchased}
          active={segment === "purchased"}
          onClick={() => setSegment("purchased")}
        />
        <StatTile
          title="No purchase yet"
          value={summary.notPurchased}
          sub={`${summary.attemptedNoPurchase} tried but every order was cancelled`}
          icon={UserX}
          swatch={COLORS.not_purchased}
          active={segment === "not_purchased"}
          onClick={() => setSegment("not_purchased")}
        />
        <StatTile
          title="Converted in 30 days"
          value={summary.convertedLast30Days}
          sub="Moved from no purchase → purchased"
          icon={UserPlus}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Donut: split */}
        <Card className="lg:col-span-2 border border-border rounded-2xl shadow-sm bg-surface">
          <CardContent className="p-6">
            <h2 className="text-lg font-bold text-foreground">Purchase split</h2>
            <p className="text-xs text-muted-foreground mb-2">
              Click a slice to show that group in the table
            </p>
            <div className="relative h-60">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={donut}
                    dataKey="value"
                    nameKey="name"
                    innerRadius="62%"
                    outerRadius="90%"
                    stroke="#ffffff"
                    strokeWidth={2}
                    startAngle={90}
                    endAngle={-270}
                    onClick={(d: any) => setSegment(d?.payload?.key ?? d?.key)}
                    className="cursor-pointer outline-none"
                  >
                    {donut.map((d) => (
                      <Cell
                        key={d.key}
                        fill={COLORS[d.key]}
                        opacity={segment === "all" || segment === d.key ? 1 : 0.35}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(v: any, n: any) => [`${v} (${pct(Number(v))})`, n]}
                    contentStyle={{ borderRadius: 8, fontSize: 12 }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-black text-foreground">
                  {summary.totalUsers.toLocaleString()}
                </span>
                <span className="text-xs text-muted-foreground">total users</span>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {donut.map((d) => (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => setSegment(segment === d.key ? "all" : d.key)}
                  className={`rounded-xl border p-3 text-left transition-colors ${
                    segment === d.key
                      ? "border-primary bg-primary/5"
                      : "border-border hover:bg-gray-50"
                  }`}
                >
                  <span className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ background: COLORS[d.key] }}
                    />
                    {d.name}
                  </span>
                  <span className="mt-1 block text-xl font-black text-foreground">
                    {d.value.toLocaleString()}{" "}
                    <span className="text-xs font-semibold text-muted-foreground">
                      {pct(d.value)}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Stacked area: growth over time */}
        <Card className="lg:col-span-3 border border-border rounded-2xl shadow-sm bg-surface">
          <CardContent className="p-6">
            <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
              <div>
                <h2 className="text-lg font-bold text-foreground">Users over time</h2>
                <p className="text-xs text-muted-foreground">
                  Running total of users by month, split by whether they&apos;ve purchased
                </p>
              </div>
              <div className="flex gap-4 text-xs font-semibold text-muted-foreground">
                {(["purchased", "not_purchased"] as PurchaseSegment[]).map((s) => (
                  <span key={s} className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm" style={{ background: COLORS[s] }} />
                    {LABELS[s]}
                  </span>
                ))}
              </div>
            </div>
            <div className="h-72">
              {trend.length === 0 ? (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                  Not enough history yet
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trend} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef0ee" />
                    <XAxis
                      dataKey="month"
                      tickFormatter={monthLabel}
                      tick={{ fontSize: 11, fill: "#6b7280" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: "#6b7280" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<GrowthTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="totalPurchased"
                      stackId="users"
                      stroke={COLORS.purchased}
                      strokeWidth={2}
                      fill={COLORS.purchased}
                      fillOpacity={0.85}
                    />
                    <Area
                      type="monotone"
                      dataKey="notPurchased"
                      stackId="users"
                      stroke={COLORS.not_purchased}
                      strokeWidth={2}
                      fill={COLORS.not_purchased}
                      fillOpacity={0.35}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recently moved across */}
      <Card className="border border-border rounded-2xl shadow-sm bg-surface">
        <CardContent className="p-6">
          <h2 className="text-lg font-bold text-foreground">Recently moved to purchased</h2>
          <p className="text-xs text-muted-foreground mb-4">
            Latest customers whose first order went through
          </p>
          {recentlyConverted.length === 0 ? (
            <p className="text-sm text-muted-foreground">No purchases yet.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {recentlyConverted.map((c) => (
                <div
                  key={c.id}
                  className={`rounded-xl border p-3 ${
                    justMoved.has(c.id) ? "border-primary bg-primary/5" : "border-border"
                  }`}
                >
                  <p className="font-semibold text-sm text-foreground truncate">
                    {c.name || "Unnamed customer"}
                  </p>
                  <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ background: COLORS.not_purchased }}
                    />
                    Not purchased
                    <ArrowRight className="w-3 h-3" />
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ background: COLORS.purchased }}
                    />
                    Purchased
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {timeAgo(c.firstPurchaseAt)} · {formatPhone(c.phone) || "no phone"}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="border border-border rounded-2xl shadow-sm bg-surface overflow-hidden">
        <CardContent className="p-0">
          {/* Filters — one row */}
          <div className="flex flex-col lg:flex-row lg:items-center gap-3 p-4 border-b border-border">
            <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
              {(
                [
                  ["all", `All · ${summary.totalUsers}`],
                  ["purchased", `Purchased · ${summary.purchased}`],
                  ["not_purchased", `Not purchased · ${summary.notPurchased}`],
                ] as [SegmentFilter, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSegment(key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                    segment === key
                      ? "bg-white text-primary shadow-sm"
                      : "text-gray-500 hover:text-gray-700"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="relative flex-1 min-w-[180px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email or phone"
                className="pl-9"
              />
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="whitespace-nowrap">Signed up</span>
              <Input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="w-[140px]"
                aria-label="Signed up from"
              />
              <span>–</span>
              <Input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="w-[140px]"
                aria-label="Signed up to"
              />
              {(from || to) && (
                <button
                  type="button"
                  className="font-semibold text-primary hover:underline"
                  onClick={() => {
                    setFrom("");
                    setTo("");
                  }}
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {selected.length > 0 && (
            <div className="flex items-center justify-between gap-3 bg-primary/5 px-4 py-2 border-b border-border text-sm">
              <span className="font-semibold">{selected.length} selected</span>
              <div className="flex gap-2">
                <Button size="sm" variant="ghost" onClick={() => setSelectedIds(new Set())}>
                  Clear selection
                </Button>
                <Button size="sm" onClick={() => openExport("selected")}>
                  <Download className="w-4 h-4" />
                  Export selected
                </Button>
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="modern-table w-full">
              <thead>
                <tr>
                  <th className="w-10">
                    <Checkbox
                      checked={allPageSelected}
                      onCheckedChange={togglePage}
                      aria-label="Select all on this page"
                    />
                  </th>
                  {[
                    "Name",
                    "Phone",
                    "Email",
                    "Status",
                    "Signed up",
                    "Orders",
                    "Spent",
                    "Last purchase",
                  ].map((h) => (
                    <th key={h} className="text-left font-black whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pageRows.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-sm text-muted-foreground">
                      No customers match these filters
                    </td>
                  </tr>
                ) : (
                  pageRows.map((c: InsightCustomer) => (
                    <tr
                      key={c.id}
                      className={`border-b border-gray-50 transition-colors ${
                        justMoved.has(c.id) ? "bg-primary/5" : "hover:bg-gray-50/60"
                      }`}
                    >
                      <td>
                        <Checkbox
                          checked={selectedIds.has(c.id)}
                          onCheckedChange={() => toggleRow(c.id)}
                          aria-label={`Select ${c.name}`}
                        />
                      </td>
                      <td className="font-semibold text-gray-800 text-xs max-w-[180px] truncate">
                        {c.customerId ? (
                          <Link
                            href={`/operations/customers/${c.customerId}`}
                            className="hover:text-primary hover:underline"
                          >
                            {c.name || "Unnamed"}
                          </Link>
                        ) : (
                          c.name || "Unnamed"
                        )}
                      </td>
                      <td className="text-xs text-gray-600 whitespace-nowrap">
                        {formatPhone(c.phone) || "—"}
                      </td>
                      <td className="text-xs text-gray-600 max-w-[200px] truncate">
                        {c.email || "—"}
                      </td>
                      <td>
                        <SegmentPill segment={c.segment} />
                      </td>
                      <td className="text-xs text-gray-500 whitespace-nowrap">
                        {formatDate(c.signedUpAt) || "—"}
                      </td>
                      <td className="text-xs text-gray-700">
                        {c.completedOrders}
                        {c.cancelledOrders > 0 && (
                          <span className="text-muted-foreground">
                            {" "}
                            ({c.cancelledOrders} cancelled)
                          </span>
                        )}
                      </td>
                      <td className="text-xs text-gray-700 whitespace-nowrap">
                        {c.totalSpent ? naira(c.totalSpent) : "—"}
                      </td>
                      <td className="text-xs text-gray-500 whitespace-nowrap">
                        {formatDate(c.lastPurchaseAt) || "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between px-4 py-3 border-t border-border text-xs text-muted-foreground">
            <span>
              Showing {filtered.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}–
              {Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length}
            </span>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </Button>
              <span>
                Page {page} of {pages}
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={page >= pages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <ExportDialog
        open={exportOpen}
        onOpenChange={setExportOpen}
        all={customers}
        filtered={filtered}
        selected={selected}
        initialScope={exportScope}
      />
    </div>
  );
}
