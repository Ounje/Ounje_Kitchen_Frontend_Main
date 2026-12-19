import { apiClient } from "@/lib/client";
import { ENDPOINTS } from "@/lib/config";

export type PurchaseSegment = "purchased" | "not_purchased";

export interface InsightCustomer {
  id: string;
  customerId: string | null;
  userId: string;
  name: string;
  email: string;
  phone: string;
  signedUpAt: string | null;
  segment: PurchaseSegment;
  completedOrders: number;
  cancelledOrders: number;
  totalOrders: number;
  totalSpent: number;
  firstPurchaseAt: string | null;
  lastPurchaseAt: string | null;
  status: "active" | "suspended";
}

export interface InsightSummary {
  totalUsers: number;
  purchased: number;
  notPurchased: number;
  conversionRate: number;
  attemptedNoPurchase: number;
  convertedLast30Days: number;
  signedUpLast30Days: number;
}

export interface InsightTrendPoint {
  month: string; // YYYY-MM
  signups: number;
  firstPurchases: number;
  totalUsers: number;
  totalPurchased: number;
}

export interface CustomerInsights {
  generatedAt: string;
  summary: InsightSummary;
  trend: InsightTrendPoint[];
  customers: InsightCustomer[];
}

export const customerInsightsService = {
  async getInsights(): Promise<CustomerInsights> {
    const res = (await apiClient.get(ENDPOINTS.OPERATIONS.CUSTOMER_INSIGHTS)) as any;
    const d = res?.data ?? res;
    return {
      generatedAt: d?.generatedAt ?? new Date().toISOString(),
      summary: d?.summary,
      trend: d?.trend ?? [],
      customers: d?.customers ?? [],
    };
  },
};
