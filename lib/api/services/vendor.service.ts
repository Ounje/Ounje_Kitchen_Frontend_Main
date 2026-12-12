import { apiClient } from "@/lib/client";
import { ENDPOINTS } from "@/lib/config";

// ── Types (flat interface matching what all components actually read) ──────────
export interface Vendor {
  id: string;
  _id?: string;
  name: string;
  phone: string;
  address: string;
  avatar: string; // photo / logo flattened
  // status
  accountStatus: "active" | "suspended";
  businessStatus: "registered" | "unregistered" | "pending";
  isActive: boolean;
  isSuspended: boolean;
  isVerified?: boolean;
  // business info
  cacNumber?: string;
  serviceType?: string;
  // ratings
  rating: number;
  ratingCount: number;
  // order stats (enrichVendor field names → mapped to what VendorMetrics expects)
  successfulOrders: number; // = deliveredOrders
  cancelledOrders: number; // = rejectedOrders
  pendingOrders: number; // = receivedOrders
  totalOrders: number;
  // inline from enrichVendor
  mostFrequentBuyer?: Buyer | null;
  createdAt?: string;
  isExplorer: boolean;
  explorerAddedAt?: string;
}

export interface Buyer {
  id: string;
  name: string;
  address?: string;
  avatar?: string;
  totalOrders: number;
  ordersCount?: number;
}

export interface TopVendor {
  id: string;
  name: string;
  phone: string;
  location: string;
  avatar: string;
  completedOrders: number;
  rank: 1 | 2 | 3;
}

export interface VendorFilters {
  name?: string;
  accountStatus?: "active" | "suspended" | "";
  businessStatus?: "registered" | "unregistered" | "pending" | "";
  page?: number;
  limit?: number;
}

export interface PaginatedVendors {
  vendors: Vendor[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ── Normaliser ────────────────────────────────────────────────────────────────
function normaliseVendor(raw: any): Vendor {
  const id = String(raw._id ?? raw.id ?? "");

  // Account status
  const isSuspended = raw.isSuspended === true;
  const isActive = raw.isActive !== false;
  const accountStatus: Vendor["accountStatus"] = isSuspended ? "suspended" : "active";

  const store = Array.isArray(raw.storeDetails) ? (raw.storeDetails[0] ?? {}) : {};
  const cacNumber = store.CACNumber ?? raw.cacNumber ?? raw.cac ?? "";

  // Business status: verified by ops → registered; CAC submitted but not yet
  // verified → pending; no CAC at all → unregistered
  let businessStatus: Vendor["businessStatus"] = "unregistered";
  if (raw.isVerified === true || store.isVerifiedBusiness === true) businessStatus = "registered";
  else if (cacNumber || store.needsCACSupport) businessStatus = "pending";

  // Phone — vendor profile stores it at top level or via owner populate
  const phone = String(raw.owner?.phone ?? raw.phone ?? raw.phoneNumber ?? "");

  // Address — from GeoJSON location or direct address field
  const address = raw.location?.address ?? raw.address ?? "";

  // Avatar / photo
  const avatar =
    raw.profileImage || raw.logoUrl || raw.photo || raw.owner?.img || raw.owner?.avatar || "";

  // Ratings
  const rating = raw.averageRating ?? raw.rating ?? 0;
  const ratingCount = raw.ratingCount ?? raw.totalRatings ?? 0;

  // Order stats — enrichVendor returns deliveredOrders / rejectedOrders / receivedOrders
  const successfulOrders = raw.deliveredOrders ?? raw.successfulOrders ?? raw.completedOrders ?? 0;
  const cancelledOrders = raw.rejectedOrders ?? raw.cancelledOrders ?? 0;
  const pendingOrders = raw.receivedOrders ?? raw.pendingOrders ?? 0;
  const totalOrders = raw.totalOrders ?? successfulOrders + cancelledOrders + pendingOrders;

  // Buyer
  const mb = raw.mostFrequentBuyer ?? null;
  const mostFrequentBuyer: Buyer | null = mb
    ? {
        id: String(mb.id ?? mb._id ?? ""),
        name: mb.name ?? "",
        address: mb.address ?? "",
        avatar: mb.avatar ?? mb.photo ?? "",
        totalOrders: mb.totalOrders ?? mb.ordersCount ?? 0,
        ordersCount: mb.totalOrders ?? mb.ordersCount ?? 0,
      }
    : null;

  return {
    id,
    _id: id,
    name: store.storeName || raw.name || "",
    phone,
    address,
    avatar,
    accountStatus,
    businessStatus,
    isActive,
    isSuspended,
    isVerified: raw.isVerified,
    cacNumber,
    serviceType: store.storeType ?? store.servicesOffered ?? raw.serviceType ?? "",
    rating,
    ratingCount,
    successfulOrders,
    cancelledOrders,
    pendingOrders,
    totalOrders,
    mostFrequentBuyer,
    createdAt: raw.createdAt,
    isExplorer: raw.isExplorer === true,
    explorerAddedAt: raw.explorerAddedAt,
  };
}

function normaliseList(res: any, requestedLimit?: number): PaginatedVendors {
  // Operations vendorController returns FLAT shape:
  // { success, count, total, page, pages, data: [...vendors] }
  // IT vendorController returns WRAPPED shape:
  // { success, data: { vendors: [...], pagination: { total, page, pages } } }
  // Handle both:
  let rows: any[];
  let total: number, page: number, pages: number, limit: number;

  if (Array.isArray(res?.data)) {
    // Flat: data is the array directly
    rows = res.data;
    total = res.total ?? rows.length;
    page = res.page ?? 1;
    pages = res.pages ?? 1;
    limit = res.limit ?? requestedLimit ?? (rows.length || 10);
  } else {
    // Wrapped: data is an object containing vendors + pagination
    const d = res?.data ?? res;
    rows = d?.vendors ?? d?.data ?? [];
    const pag = d?.pagination ?? d;
    total = pag?.total ?? rows.length;
    page = pag?.page ?? 1;
    pages = pag?.pages ?? 1;
    limit = pag?.limit ?? requestedLimit ?? (rows.length || 10);
  }

  return {
    vendors: rows.map(normaliseVendor),
    total,
    page,
    limit,
    totalPages: pages,
  };
}

// ── Service ───────────────────────────────────────────────────────────────────
export const vendorService = {
  async getVendors(params: VendorFilters = {}): Promise<PaginatedVendors> {
    const { accountStatus, businessStatus, ...rest } = params;
    const query: Record<string, any> = { ...rest };
    if (accountStatus === "active") query.isSuspended = "false";
    if (accountStatus === "suspended") query.isSuspended = "true";
    if (businessStatus === "registered") query.isVerified = "true";
    if (businessStatus === "unregistered") query.isVerified = "false";

    const res = (await apiClient.get(ENDPOINTS.OPERATIONS.VENDORS, { params: query })) as any;
    return normaliseList(res, params.limit);
  },

  // Top 3 vendors by delivered orders — server-side aggregate over all orders
  async getTopVendors(): Promise<TopVendor[]> {
    const res = (await apiClient.get(ENDPOINTS.OPERATIONS.VENDORS_TOP, {
      params: { limit: 3 },
    })) as any;
    const rows: any[] = res?.data ?? [];
    return rows.map((r: any, i: number) => ({
      id: String(r.id ?? r._id ?? ""),
      name: r.name ?? "",
      phone: r.phone ?? "",
      location: r.location ?? "",
      avatar: r.avatar ?? "",
      completedOrders: r.completedOrders ?? 0,
      rank: (i + 1) as 1 | 2 | 3,
    }));
  },

  async getVendorById(id: string): Promise<Vendor> {
    const res = (await apiClient.get(ENDPOINTS.OPERATIONS.VENDOR_BY_ID(id))) as any;
    const d = res?.data ?? res;
    return normaliseVendor(d?.vendor ?? d);
  },

  // mostFrequentBuyer returned inline on getVendorById — no separate endpoint
  async getMostFrequentBuyer(id: string): Promise<Buyer | null> {
    const vendor = await vendorService.getVendorById(id);
    return vendor.mostFrequentBuyer ?? null;
  },

  async suspendVendor(id: string, reason?: string): Promise<{ message: string }> {
    const res = await apiClient.put(ENDPOINTS.OPERATIONS.VENDOR_SUSPEND(id), { reason });
    return res as { message: string };
  },

  async activateVendor(id: string): Promise<{ message: string }> {
    const res = await apiClient.put(ENDPOINTS.OPERATIONS.VENDOR_ACTIVATE(id));
    return res as { message: string };
  },

  async verifyVendor(id: string): Promise<{ message: string }> {
    const res = await apiClient.put(ENDPOINTS.OPERATIONS.VENDOR_VERIFY(id));
    return res as { message: string };
  },

  async deleteVendor(id: string): Promise<{ message: string }> {
    const res = await apiClient.delete(ENDPOINTS.OPERATIONS.VENDOR_DELETE(id));
    return res as { message: string };
  },

  // Alert vendor — sends a notification (PUT to warn endpoint via reviews controller)
  async alertVendor(id: string): Promise<{ message: string }> {
    const res = await apiClient.post(ENDPOINTS.OPERATIONS.REVIEWS_WARN("vendor", id));
    return res as { message: string };
  },

  async toggleExplorerStatus(id: string): Promise<{ isExplorer: boolean }> {
    const res = (await apiClient.patch(ENDPOINTS.OPERATIONS.VENDOR_TOGGLE_EXPLORER(id))) as any;
    return res?.data ?? res;
  },
};
