import { apiClient } from "../client";
import { ENDPOINTS } from "../config";

// ─────────────────────────────────────────────
// Shared / Generic Types
// ─────────────────────────────────────────────

/**
 * Standard paginated list response shape from the backend.
 * Note: backend uses `pages` (not `totalPages`) and `count` (items on current page).
 */
export interface PaginatedResponse<T> {
  data: T[];
  count: number; // items on current page
  total: number; // total items across all pages
  page: number;
  pages: number; // total page count
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  [key: string]: any;
}

export interface ApiMessage {
  message: string;
}

// ─────────────────────────────────────────────
// Auth Types
// ─────────────────────────────────────────────

export interface LoginPayload {
  email: string;
  password: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar?: string;
}

export interface LoginResponse {
  token: string;
  user: AuthUser;
}

// ─────────────────────────────────────────────
// Dashboard Types
// ─────────────────────────────────────────────

/**
 * Returned by GET /api/superadmin/dashboard
 *
 * The controller returns a NESTED response:
 * {
 *   data: {
 *     users:   { total, customers, activeCustomers, inactiveCustomers,
 *                vendors, activeVendors, suspendedVendors,
 *                riders, activeRiders, availableRiders }
 *     orders:  { total, active, deliveredOrders }
 *     ratings: { totalRatings, excellentRatings, goodRatings }
 *     queries: { open, totalQueries, pendingQueries, resolvedQueries }
 *     revenue: { gross, expenses, net }
 *   }
 * }
 */
export interface DashboardUsers {
  total: number;
  customers: number;
  activeCustomers: number;
  inactiveCustomers: number;
  vendors: number;
  activeVendors: number;
  suspendedVendors: number;
  riders: number;
  activeRiders: number;
  availableRiders: number;
}

export interface DashboardOrders {
  total: number;
  active: number;
  deliveredOrders: number;
}

export interface DashboardRatings {
  totalRatings: number;
  excellentRatings: number;
  goodRatings: number;
}

export interface DashboardQueries {
  open: number;
  totalQueries: number;
  pendingQueries: number;
  resolvedQueries: number;
}

export interface DashboardRevenue {
  gross: number;
  expenses: number;
  net: number;
}

export interface DashboardStats {
  users: DashboardUsers;
  orders: DashboardOrders;
  ratings: DashboardRatings;
  queries: DashboardQueries;
  revenue: DashboardRevenue;
}

// ─────────────────────────────────────────────
// Revenue Types
// ─────────────────────────────────────────────

/**
 * Returned by GET /api/superadmin/revenue
 * Query params: period = "today" | "week" | "month" | "year" | "all"
 *               startDate, endDate (ISO strings for custom range)
 */
export interface RevenueAnalyticsData {
  totalGrossRevenue: number;
  totalExpenses: number;
  totalNetRevenue: number;
  totalVendorPayouts: number;
  totalRiderPayouts: number;
  totalPlatformFees: number;
  count: number;
}

export interface RevenueAnalyticsResponse {
  period: string;
  data: RevenueAnalyticsData;
}

/**
 * Returned by GET /api/superadmin/revenue/trends
 * Query params: groupBy = "hour" | "day" | "week" | "month", limit = number
 * Trend point uses `_id` for date label and `expenses` (not `totalExpenses`)
 */
export interface RevenueTrendPoint {
  _id: string;
  grossRevenue: number;
  expenses: number;
  netRevenue: number;
  orders: number;
}

export interface RevenueTrendsResponse {
  groupBy: string;
  count: number;
  data: RevenueTrendPoint[];
}

export interface TopPerformer {
  id: string;
  name: string;
  avatar?: string;
  location?: string;
  type?: string;
  revenue: number;
  orders?: number;
}

export interface TopPerformersResponse {
  data: TopPerformer[];
}

// Keep for backwards compatibility with dashboard modal
export interface RevenueStats {
  grossRevenue: number;
  totalExpenses: number;
  netRevenue: number;
  totalRevenue: number;
  [key: string]: any;
}

// ─────────────────────────────────────────────
// Customer Types
// ─────────────────────────────────────────────

export interface MostUsedVendor {
  id: string;
  name: string;
  address?: string;
  avatar?: string;
  totalOrders: number;
}

/**
 * Customer list: { data: Customer[], count, total, page, pages }
 * Customer detail: { data: { customer: Customer, recentOrders: Order[] } }
 *
 * Flattened fields added by controller:
 *   phoneNumber, address, statusOfAccount,
 *   successfulOrders, cancelledOrders, pendingOrders, mostUsedVendor
 */
export interface Customer {
  id: string;
  _id?: string;
  name?: string;
  firstName?: string;
  lastName?: string;
  email: string;
  phone?: string;
  phoneNumber?: string;
  address?: string;
  avatar?: string;
  status?: string;
  statusOfAccount?: string;
  isActive?: boolean;
  isSuspended?: boolean;
  totalOrders?: number;
  successfulOrders?: number;
  cancelledOrders?: number;
  pendingOrders?: number;
  mostUsedVendor?: MostUsedVendor;
  createdAt: string;
  updatedAt: string;
  [key: string]: any;
}

/** Response shape for GET /api/superadmin/customers/:id */
export interface CustomerDetailResponse {
  data: {
    customer: Customer;
    recentOrders: Order[];
  };
}

// ─────────────────────────────────────────────
// Vendor Types
// ─────────────────────────────────────────────

export interface MostFrequentBuyer {
  id: string;
  name: string;
  address?: string;
  avatar?: string;
  totalOrders: number;
}

/**
 * Vendor list: { data: Vendor[], count, total, page, pages }
 * Vendor detail: { data: { vendor: Vendor, recentOrders: Order[], recentRatings: Rating[] } }
 *
 * Flattened fields added by controller:
 *   phoneNumber, address, statusOfAccount, deliveryType,
 *   rating, reviewCount, deliveredOrders, receivedOrders, rejectedOrders, mostFrequentBuyer
 */
export interface Vendor {
  id: string;
  _id?: string;
  name: string;
  email?: string;
  phone?: string;
  phoneNumber?: string;
  address?: string;
  avatar?: string;
  businessName?: string;
  deliveryType?: string;
  status?: string;
  statusOfAccount?: string;
  isActive?: boolean;
  isSuspended?: boolean;
  isVerified: boolean;
  rating?: number;
  reviewCount?: number;
  totalOrders?: number;
  deliveredOrders?: number;
  receivedOrders?: number;
  rejectedOrders?: number;
  mostFrequentBuyer?: MostFrequentBuyer;
  createdAt: string;
  updatedAt: string;
  [key: string]: any;
}

/** Response shape for GET /api/superadmin/vendors/:id */
export interface VendorDetailResponse {
  data: {
    vendor: Vendor;
    recentOrders: Order[];
    recentRatings: Rating[];
  };
}

// ─────────────────────────────────────────────
// Rider Types
// ─────────────────────────────────────────────

/**
 * Rider list: { data: Rider[], count, total, page, pages }
 * Rider detail: { data: { rider: Rider, recentDeliveries: Order[], recentRatings: Rating[] } }
 *
 * Flattened fields added by controller:
 *   phoneNumber, address, statusOfAccount, deliveryType,
 *   rating, reviewCount, totalDeliveries, deliveredOrders, outgoingOrders, rejectedOrders, mostFrequentZone
 */
export interface Rider {
  id: string;
  _id?: string;
  name?: string;
  email?: string;
  phone?: string;
  phoneNumber?: string;
  address?: string;
  avatar?: string;
  deliveryType?: string;
  status?: string;
  statusOfAccount?: string;
  isActive?: boolean;
  isSuspended?: boolean;
  isVerified: boolean;
  rating?: number;
  reviewCount?: number;
  totalOrders?: number;
  totalDeliveries?: number;
  deliveredOrders?: number;
  outgoingOrders?: number;
  rejectedOrders?: number;
  mostFrequentZone?: string;
  createdAt: string;
  updatedAt: string;
  [key: string]: any;
}

/** Response shape for GET /api/superadmin/riders/:id */
export interface RiderDetailResponse {
  data: {
    rider: Rider;
    recentDeliveries: Order[];
    recentRatings: Rating[];
  };
}

// ─────────────────────────────────────────────
// Staff Types
// ─────────────────────────────────────────────

/**
 * Staff list: { data: Staff[], count, total, page, pages }
 * Staff detail: { data: Staff }  ← flat, no nesting
 *
 * Flattened fields added by controller:
 *   phoneNumber, profileImage, statusOfAccount, lineManager (string name)
 */
export interface Staff {
  id: string;
  _id?: string;
  name?: string;
  firstName?: string;
  lastName?: string;
  email: string;
  phone?: string;
  phoneNumber?: string;
  avatar?: string;
  profileImage?: string;
  role?: string;
  department?: string;
  status?: string;
  statusOfAccount?: string;
  isActive?: boolean;
  isSuspended?: boolean;
  lineManager?: string;
  createdAt: string;
  updatedAt: string;
  [key: string]: any;
}

// ─────────────────────────────────────────────
// Order Types
// ─────────────────────────────────────────────

/**
 * All flattened fields are now confirmed present from the updated controller:
 *   customerName, customerAddress, vendorName, storeName, vendorAddress,
 *   riderName, riderZone, riderPhone, items (with name + image), foodImage
 *
 * Flag endpoint confirmed: PUT /api/superadmin/orders/:id/flag
 *   Body: { reason?: string }
 *   Sets isReported = true (opposite of override/resolve)
 */
export interface OrderItem {
  name: string;
  quantity: number;
  price?: number;
  image?: string;
  itemType?: string;
  [key: string]: any;
}

export interface Order {
  id: string;
  _id?: string;
  orderNumber?: string;

  // Populated / flattened by controller
  customerName?: string;
  customerAddress?: string;
  vendorName?: string;
  storeName?: string;
  vendorAddress?: string;
  riderName?: string;
  riderZone?: string;
  riderPhone?: string;

  items?: OrderItem[];
  foodImage?: string;

  totalAmount: number;
  amountPaid?: number;
  paymentStatus?: string;

  status: string;
  isReported?: boolean;
  reportReason?: string;
  overrideReason?: string;

  createdAt: string;
  updatedAt: string;
  [key: string]: any;
}

export interface OrderOverridePayload {
  action: "resolve" | "cancel" | "refund";
  reason: string;
}

export interface OrderFlagPayload {
  reason?: string;
}

/**
 * List response shape: uses `pages` not `totalPages`, `count` = current page items
 */
export interface OrdersResponse {
  count: number;
  total: number;
  page: number;
  pages: number;
  data: Order[];
}

// ─────────────────────────────────────────────
// Rating Types
// ─────────────────────────────────────────────

/**
 * Filter params: rating (integer 1–5), targetType ("VendorProfile" | "RiderProfile" | "FoodItem" | "Combo" | "Plate")
 *
 * Flattened fields added by controller:
 *   customerName, customerImage (NOT customerAvatar), targetName, orderType
 *
 * Note: the schema field is `rating` (not `score`)
 * Note: response also includes `distribution` and `byType` arrays
 */
export interface Rating {
  id: string;
  _id?: string;
  customerId?: string;
  customerName?: string;
  customerImage?: string; // controller returns customerImage, not customerAvatar
  targetId?: string;
  targetName?: string;
  targetType?: string; // full model name e.g. "VendorProfile", "RiderProfile"
  orderType?: string; // human-readable e.g. "Tray Builder", "Vendor Review"
  rating: number; // the field is `rating`, not `score`
  comment?: string;
  review?: string;
  createdAt: string;
  [key: string]: any;
}

export interface RatingDistributionPoint {
  _id: number; // star value 1–5
  count: number;
}

export interface RatingByTypePoint {
  _id: string; // targetType string
  count: number;
  avgRating: number;
}

export interface RatingsResponse {
  count: number;
  total: number;
  page: number;
  pages: number;
  distribution: RatingDistributionPoint[];
  byType: RatingByTypePoint[];
  data: Rating[];
}

export interface RatingStatsResponse {
  data: {
    total: number;
    average: number;
    distribution: RatingDistributionPoint[];
  };
}

// ─────────────────────────────────────────────
// Query / Complaint Types
// ─────────────────────────────────────────────

export interface Query {
  id: string;
  _id?: string;
  customerId?: string;
  customerName?: string;
  subject: string;
  message: string;
  status: "open" | "assigned" | "resolved" | "Open" | "In-Progress" | "Pending-Reply" | "Resolved";
  assignedTo?: string;
  createdAt: string;
  updatedAt: string;
  [key: string]: any;
}

export interface QueryAssignPayload {
  staffId: string;
}

export interface QueryResolvePayload {
  resolution: string;
  [key: string]: any;
}

// ─────────────────────────────────────────────
// Profile Types
// ─────────────────────────────────────────────

export interface Profile {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: string;
  [key: string]: any;
}

export interface UpdateProfilePayload {
  name?: string;
  email?: string;
  [key: string]: any;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface VerifyOtpPayload {
  otp: string;
  [key: string]: any;
}

export interface ResendOtpPayload {
  email?: string;
  [key: string]: any;
}

// ─────────────────────────────────────────────
// Super Admin API
// ─────────────────────────────────────────────

export const superAdminApi = {
  // ── Authentication ──────────────────────────────────────────────────────

  auth: {
    login: (payload: LoginPayload) =>
      apiClient.post<LoginResponse>(ENDPOINTS.AUTH.LOGIN, payload, { requiresAuth: false }),

    me: () => apiClient.get<AuthUser>(ENDPOINTS.AUTH.ME),

    changePassword: (payload: ChangePasswordPayload) =>
      apiClient.put<ApiMessage>(ENDPOINTS.AUTH.CHANGE_PASSWORD, payload),

    logout: () => apiClient.post<ApiMessage>(ENDPOINTS.AUTH.LOGOUT),
  },

  // ── Dashboard ───────────────────────────────────────────────────────────

  dashboard: {
    // Response is nested: { data: { users, orders, ratings, queries, revenue } }
    getStats: () => apiClient.get<{ data: DashboardStats }>(ENDPOINTS.SUPERADMIN.DASHBOARD),

    // period: "today" | "week" | "month" | "year" | "all"
    getRevenue: (params?: { period?: string; startDate?: string; endDate?: string }) =>
      apiClient.get<RevenueAnalyticsResponse>(ENDPOINTS.SUPERADMIN.REVENUE, { params }),

    // groupBy: "hour" | "day" | "week" | "month", limit: number
    getRevenueTrends: (params?: { groupBy?: string; limit?: number }) =>
      apiClient.get<RevenueTrendsResponse>(ENDPOINTS.SUPERADMIN.REVENUE_TRENDS, { params }),

    // ⚠️  BACKEND: add GET /api/superadmin/revenue/top-vendors and top-riders
    getTopVendors: (params?: { period?: string }) =>
      apiClient.get<TopPerformersResponse>(`/api/superadmin/revenue/top-vendors`, { params }),

    getTopRiders: (params?: { period?: string }) =>
      apiClient.get<TopPerformersResponse>(`/api/superadmin/revenue/top-riders`, { params }),
  },

  // ── Customers ───────────────────────────────────────────────────────────

  customers: {
    // Params: search, isActive, isSuspended, page, limit
    getAll: (params?: PaginationParams) =>
      apiClient.get<PaginatedResponse<Customer>>(ENDPOINTS.SUPERADMIN.CUSTOMERS, { params }),

    // Response: { data: { customer: Customer, recentOrders: Order[] } }
    getById: (id: string) =>
      apiClient.get<CustomerDetailResponse>(ENDPOINTS.SUPERADMIN.CUSTOMER_BY_ID(id)),

    // Router uses PUT
    suspend: (id: string) => apiClient.put<ApiMessage>(ENDPOINTS.SUPERADMIN.CUSTOMER_SUSPEND(id)),

    activate: (id: string) => apiClient.put<ApiMessage>(ENDPOINTS.SUPERADMIN.CUSTOMER_ACTIVATE(id)),
  },

  // ── Vendors ─────────────────────────────────────────────────────────────

  vendors: {
    // Params: search, isActive, isVerified, isSuspended, page, limit
    getAll: (params?: PaginationParams) =>
      apiClient.get<PaginatedResponse<Vendor>>(ENDPOINTS.SUPERADMIN.VENDORS, { params }),

    // Response: { data: { vendor: Vendor, recentOrders: Order[], recentRatings: Rating[] } }
    getById: (id: string) =>
      apiClient.get<VendorDetailResponse>(ENDPOINTS.SUPERADMIN.VENDOR_BY_ID(id)),

    // Router uses PUT
    suspend: (id: string) => apiClient.put<ApiMessage>(ENDPOINTS.SUPERADMIN.VENDOR_SUSPEND(id)),

    activate: (id: string) => apiClient.put<ApiMessage>(ENDPOINTS.SUPERADMIN.VENDOR_ACTIVATE(id)),

    verify: (id: string) => apiClient.put<ApiMessage>(ENDPOINTS.SUPERADMIN.VENDOR_VERIFY(id)),
  },

  // ── Riders ──────────────────────────────────────────────────────────────

  riders: {
    // Params: search, isActive, isVerified, isSuspended, page, limit
    getAll: (params?: PaginationParams) =>
      apiClient.get<PaginatedResponse<Rider>>(ENDPOINTS.SUPERADMIN.RIDERS, { params }),

    // Response: { data: { rider: Rider, recentDeliveries: Order[], recentRatings: Rating[] } }
    getById: (id: string) =>
      apiClient.get<RiderDetailResponse>(ENDPOINTS.SUPERADMIN.RIDER_BY_ID(id)),

    // Router uses PUT
    suspend: (id: string) => apiClient.put<ApiMessage>(ENDPOINTS.SUPERADMIN.RIDER_SUSPEND(id)),

    activate: (id: string) => apiClient.put<ApiMessage>(ENDPOINTS.SUPERADMIN.RIDER_ACTIVATE(id)),

    verify: (id: string) => apiClient.put<ApiMessage>(ENDPOINTS.SUPERADMIN.RIDER_VERIFY(id)),
  },

  // ── Staff ────────────────────────────────────────────────────────────────

  staff: {
    // Params: department, isHead, page, limit
    getAll: (params?: PaginationParams) =>
      apiClient.get<PaginatedResponse<Staff>>(ENDPOINTS.SUPERADMIN.STAFF, { params }),

    // Response: { data: Staff }  — flat, no nesting
    getById: (id: string) => apiClient.get<{ data: Staff }>(ENDPOINTS.SUPERADMIN.STAFF_BY_ID(id)),
  },

  // ── Orders ───────────────────────────────────────────────────────────────

  orders: {
    // Params: status ("active"|"delivered"|"rejected"), isReported, page, limit
    getAll: (params?: PaginationParams) =>
      apiClient.get<OrdersResponse>(ENDPOINTS.SUPERADMIN.ORDERS, { params }),

    getById: (id: string) => apiClient.get<{ data: Order }>(ENDPOINTS.SUPERADMIN.ORDER_BY_ID(id)),

    // PUT — confirmed from router
    override: (id: string, payload: OrderOverridePayload) =>
      apiClient.put<ApiMessage>(ENDPOINTS.SUPERADMIN.ORDER_OVERRIDE(id), payload),

    // PUT — confirmed from router; sets isReported = true
    flag: (id: string, payload?: OrderFlagPayload) =>
      apiClient.put<ApiMessage>(`/api/superadmin/orders/${id}/flag`, payload),
  },

  // ── Ratings ──────────────────────────────────────────────────────────────

  ratings: {
    // Params: rating (1–5 integer), targetType ("VendorProfile"|"RiderProfile" etc.), page, limit
    getAll: (params?: PaginationParams) =>
      apiClient.get<RatingsResponse>(ENDPOINTS.SUPERADMIN.RATINGS, { params }),

    getStats: () => apiClient.get<RatingStatsResponse>(`/api/superadmin/ratings/stats`),
  },

  // ── Queries / Complaints ─────────────────────────────────────────────────

  queries: {
    getAll: (params?: PaginationParams) =>
      apiClient.get<PaginatedResponse<Query>>(ENDPOINTS.SUPERADMIN.QUERIES, { params }),

    getById: (id: string) => apiClient.get<Query>(ENDPOINTS.SUPERADMIN.QUERY_BY_ID(id)),

    assign: (id: string, payload: QueryAssignPayload) =>
      apiClient.put<ApiMessage>(ENDPOINTS.SUPERADMIN.QUERY_ASSIGN(id), payload),

    resolve: (id: string, payload: QueryResolvePayload) =>
      apiClient.put<ApiMessage>(ENDPOINTS.SUPERADMIN.QUERY_RESOLVE(id), payload),
  },

  // ── Profile / Settings ───────────────────────────────────────────────────

  profile: {
    get: () => apiClient.get<Profile>(ENDPOINTS.SUPERADMIN.PROFILE),

    update: (payload: UpdateProfilePayload) =>
      apiClient.put<Profile>(ENDPOINTS.SUPERADMIN.PROFILE, payload),

    updateAvatar: (formData: FormData) =>
      apiClient.post<Profile>(ENDPOINTS.SUPERADMIN.PROFILE_AVATAR, formData),

    changePassword: (payload: ChangePasswordPayload) =>
      apiClient.post<ApiMessage>(ENDPOINTS.SUPERADMIN.CHANGE_PASSWORD, payload),

    verifyOtp: (payload: VerifyOtpPayload) =>
      apiClient.post<ApiMessage>(ENDPOINTS.SUPERADMIN.VERIFY_OTP, payload),

    resendOtp: (payload?: ResendOtpPayload) =>
      apiClient.post<ApiMessage>(ENDPOINTS.SUPERADMIN.RESEND_OTP, payload),
  },
};
