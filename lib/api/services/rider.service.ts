import { apiClient } from "@/lib/client";
import { ENDPOINTS } from "@/lib/config";

// ── Types ─────────────────────────────────────────────────────────────────────

export type RiderAvailability = "free" | "busy" | "offline" | "pending" | "deactivated";

export interface Rider {
  id: string;
  _id?: string;
  name: string;
  phone: string;
  zone: string;
  accountStatus: "active" | "suspended";
  riderStatus: RiderAvailability;
  modeOfDelivery: "motorcycle" | "bicycle" | "";
  photo: string;
  successfulDeliveries: number;
  cancelledDeliveries: number;
  processingDeliveries: number;
  totalDeliveries: number;
  mostFrequentZone?: string;
  serviceMode?: string;
  documentUrl?: string;
  nin?: string;
  driversLicense?: string;
}

export interface TopPerformer {
  id: string;
  name: string;
  phone: string;
  location: string;
  photo: string;
  completedOrders: number;
  rank: 1 | 2 | 3;
}

export interface RiderFilters {
  name?: string;
  status?: "active" | "suspended" | "";
  modeOfDelivery?: "motorcycle" | "bicycle" | "";
  page?: number;
  limit?: number;
}

export interface PaginatedRiders {
  riders: Rider[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ── Normaliser ────────────────────────────────────────────────────────────────
// Backend (operations riderController) returns FLAT shape:
//   { success, count, total, page, pages, data: [...riders] }
// Each rider has: user:{name,phone}, operatingArea[], ratings, deliveredOrders, etc.

function normaliseRider(raw: any): Rider {
  const id = String(raw._id ?? raw.id ?? "");
  const name = (raw.user?.name ?? `${raw.firstName ?? ""} ${raw.lastName ?? ""}`.trim()) || "Rider";
  const phone = raw.phoneNumber ?? raw.user?.phone ?? raw.phone ?? "";
  const zone = Array.isArray(raw.operatingArea)
    ? raw.operatingArea.join(", ")
    : (raw.operatingArea ?? raw.zone ?? "");

  const isSuspended = raw.isSuspended === true;
  const accountStatus: Rider["accountStatus"] = isSuspended ? "suspended" : "active";

  // riderStatus — RiderProfile.status: available | busy | offline | pending | deactivated
  const STATUS_MAP: Record<string, RiderAvailability> = {
    available: "free",
    busy: "busy",
    offline: "offline",
    pending: "pending",
    deactivated: "deactivated",
  };
  const riderStatus: RiderAvailability =
    STATUS_MAP[String(raw.status ?? "").toLowerCase()] ?? "offline";
  const mode = String(raw.modeOfDelivery ?? raw.vehicleType ?? "").toLowerCase();

  return {
    id,
    _id: id,
    name,
    phone,
    zone,
    accountStatus,
    riderStatus,
    modeOfDelivery: mode === "motorcycle" || mode === "bicycle" ? mode : "",
    photo: raw.profilePicture || raw.photo || raw.user?.img || raw.user?.avatar || "",
    successfulDeliveries: raw.deliveredOrders ?? raw.successfulDeliveries ?? 0,
    cancelledDeliveries: raw.rejectedOrders ?? raw.cancelledDeliveries ?? 0,
    processingDeliveries: raw.outgoingOrders ?? raw.processingDeliveries ?? 0,
    totalDeliveries: raw.totalDeliveries ?? 0,
    mostFrequentZone: raw.mostFrequentZone ?? zone,
    serviceMode: raw.modeOfDelivery,
    documentUrl: raw.documentUrl,
    nin: raw.nin,
    driversLicense: raw.driversLicense,
  };
}

function normaliseList(res: any, requestedLimit?: number): PaginatedRiders {
  // Flat response: { success, count, total, page, pages, data: [...] }
  // Wrapped response: { data: { riders: [...], pagination: {...} } }
  let rows: any[], total: number, page: number, pages: number, limit: number;

  if (Array.isArray(res?.data)) {
    rows = res.data;
    total = res.total ?? rows.length;
    page = res.page ?? 1;
    pages = res.pages ?? 1;
    limit = res.limit ?? requestedLimit ?? (rows.length || 10);
  } else {
    const d = res?.data ?? res;
    rows = d?.riders ?? d?.data ?? [];
    const pag = d?.pagination ?? d;
    total = pag?.total ?? rows.length;
    page = pag?.page ?? 1;
    pages = pag?.pages ?? 1;
    limit = pag?.limit ?? requestedLimit ?? (rows.length || 10);
  }

  return { riders: rows.map(normaliseRider), total, page, limit, totalPages: pages };
}

// ── Service ───────────────────────────────────────────────────────────────────

export const riderService = {
  async getRiders(params: RiderFilters = {}): Promise<PaginatedRiders> {
    // Map 'status' to isActive / isSuspended params the backend reads
    const { status, ...rest } = params;
    const query: Record<string, any> = { ...rest };
    if (status === "active") query.isSuspended = "false";
    if (status === "suspended") query.isSuspended = "true";
    if (!query.modeOfDelivery) delete query.modeOfDelivery;
    if (!query.name) delete query.name;

    const res = (await apiClient.get(ENDPOINTS.OPERATIONS.RIDERS, { params: query })) as any;
    return normaliseList(res, params.limit);
  },

  // Top 3 by delivered orders — server-side aggregate over all orders
  async getTopPerformers(): Promise<TopPerformer[]> {
    const res = (await apiClient.get(ENDPOINTS.OPERATIONS.RIDERS_TOP, {
      params: { limit: 3 },
    })) as any;
    const rows: any[] = res?.data ?? [];
    return rows.map((r: any, i: number) => ({
      id: String(r.id ?? r._id ?? ""),
      name: r.name ?? "",
      phone: r.phone ?? "",
      location: r.location ?? "",
      photo: r.photo ?? "",
      completedOrders: r.completedOrders ?? 0,
      rank: (i + 1) as 1 | 2 | 3,
    }));
  },

  async getRiderById(id: string): Promise<Rider> {
    const res = (await apiClient.get(ENDPOINTS.OPERATIONS.RIDER_BY_ID(id))) as any;
    // Response: { success, data: { rider, recentDeliveries } } OR flat rider object
    const d = res?.data ?? res;
    const raw = d?.rider ?? d;
    return normaliseRider(raw);
  },

  // suspend / activate are PUT (all portals use PUT for these routes)
  async suspendRider(id: string, reason?: string): Promise<{ message: string }> {
    const res = await apiClient.put(ENDPOINTS.OPERATIONS.RIDER_SUSPEND(id), { reason });
    return res as { message: string };
  },

  async activateRider(id: string): Promise<{ message: string }> {
    const res = await apiClient.put(ENDPOINTS.OPERATIONS.RIDER_ACTIVATE(id));
    return res as { message: string };
  },

  async deleteRider(id: string): Promise<{ message: string }> {
    const res = await apiClient.delete(ENDPOINTS.OPERATIONS.RIDER_DELETE(id));
    return res as { message: string };
  },
};
