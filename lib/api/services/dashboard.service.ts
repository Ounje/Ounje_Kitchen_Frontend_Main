import { apiClient } from "@/lib/client";
import { ENDPOINTS } from "@/lib/config";
import type { DashboardData, RevenueData, OrderStats } from "@/types";

export const dashboardService = {
  /**
   * GET /api/superadmin/dashboard
   * Returns users, orders, ratings, queries, revenue stats
   */
  async getDashboard(): Promise<DashboardData> {
    const res = await apiClient.get<DashboardData>(ENDPOINTS.SUPERADMIN.DASHBOARD);
    return res;
  },

  /**
   * GET /api/superadmin/revenue?period=...
   */
  async getRevenue(
    period: "daily" | "weekly" | "monthly" | "yearly" = "weekly"
  ): Promise<RevenueData> {
    // Backend expects today | week | month | year (anything else = all time).
    const backendPeriod = { daily: "today", weekly: "week", monthly: "month", yearly: "year" }[
      period
    ];
    const res = await apiClient.get<RevenueData>(ENDPOINTS.SUPERADMIN.REVENUE, {
      params: { period: backendPeriod },
    });
    return res;
  },

  /**
   * GET /api/superadmin/revenue/trends
   */
  async getRevenueTrends(): Promise<any> {
    const res = await apiClient.get(ENDPOINTS.SUPERADMIN.REVENUE_TRENDS);
    return res;
  },

  /**
   * GET /api/superadmin/orders/stats
   */
  async getOrderStats(): Promise<OrderStats> {
    const res = await apiClient.get<OrderStats>(`${ENDPOINTS.SUPERADMIN.ORDERS}/stats`);
    return res;
  },

  /**
   * GET /api/superadmin/dashboard/stats
   */
  async getSystemStats(): Promise<any> {
    const res = await apiClient.get(ENDPOINTS.SUPERADMIN.DASHBOARD); // backend has no /dashboard/stats;
    return res;
  },
};
