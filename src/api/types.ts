// ============ ENUMS ============
export type Role = 'CLIENT' | 'STAFF' | 'COURIER' | 'ADMIN' | 'SUPER_ADMIN';
export type OrderStatus =
  | 'CREATED'
  | 'PENDING_PAYMENT'
  | 'PAID'
  | 'PREPARING'
  | 'READY'
  | 'DELIVERED'
  | 'CANCELLED';

export type OrderType = 'DELIVERY' | 'TAKEAWAY';

/**
 * V7 : mode de paiement choisi par le client.
 * - ONLINE : carte (CMI/Visa), encaissé via payment-service.
 * - CASH   : à percevoir à la livraison / au retrait par le coursier/staff.
 *
 * Côté cuisine, une commande CASH arrive directement en PAID (cf. backend
 * OrderService.markCashOrderAsPaid) — d'où l'importance du badge UI pour
 * signaler "argent à encaisser" et éviter tout trou comptable.
 */
export type PaymentMethod = 'CASH' | 'ONLINE';

export type MenuCategory = 'SALADES' | 'PATES' | 'PIZZAS' | 'DESSERTS' | 'BOISSONS';

// ============ MENU ============
export interface MenuItemResponse {
  id: string;
  name: string;
  description: string | null;
  priceCents: number;
  currency: string;
  category: MenuCategory;
  categoryLabel: string;
  imageUrl: string | null;
  thumbnailUrl?: string | null;
  available: boolean;
}

export interface MenuItemRequest {
  name: string;
  description?: string | null;
  priceCents: number;
  currency: string;
  category: MenuCategory;
  imageUrl?: string | null;
  available: boolean;
}

export interface ImageUploadResponse {
  itemId: string;
  imageUrl: string;
  thumbnailUrl: string;
}

// ============ SUPPLEMENTS ============
export interface SupplementResponse {
  id: string;
  name: string;
  description: string | null;
  priceCents: number;
  currency: string;
  available: boolean;
}

export interface SupplementRequest {
  name: string;
  description?: string | null;
  priceCents: number;
  currency: string;
  available: boolean;
}

// ============ ORDERS ============
export interface OrderLineResponse {
  menuItemId: string;
  name: string;
  unitPriceCents: number;
  quantity: number;
}

export interface OrderResponse {
  id: string;
  /**
   * Numéro lisible émis par le back (V6 ordering). Source de vérité
   * partagée avec l'app mobile. Peut être null pour les commandes
   * anciennes ou simulées.
   */
  orderNumber?: number | null;
  customerEmail: string;
  status: OrderStatus;
  orderType: OrderType;
  /**
   * V7 : mode de paiement (CASH / ONLINE). Optionnel pour rester compat
   * avec les commandes pré-V7 — le back garantit la valeur sur les
   * nouvelles, mais on garde un `?` pour l'historique migré (DEFAULT
   * 'ONLINE' au niveau Postgres).
   */
  paymentMethod?: PaymentMethod;
  totalCents: number;
  currency: string;
  deliveryAddress: string | null;
  deliveryAddressLat: number | null;
  deliveryAddressLng: number | null;
  lines: OrderLineResponse[];
  createdAt: string;
}

export interface ChangeStatusRequest {
  status: OrderStatus;
}

export interface CancelOrderRequest {
  reason?: string;
}

export interface OrderStatsSummary {
  totalOrderCount: number;
  totalRevenueCents: number;
  avgBasketCents: number;
  currency: string;
}

export interface OrderStatusCount {
  status: OrderStatus;
  count: number;
}

export interface PaymentValidatedEvent {
  paymentId: string;
  orderId: string;
  customerEmail: string;
  amountCents: number;
  currency: string;
  validatedAt: string;
}

/** Émis quand une nouvelle commande est créée (mobile / staff). */
export interface OrderCreatedEvent {
  orderId: string;
  customerEmail: string;
  status: OrderStatus;
  orderType: OrderType;
  totalCents: number;
  currency: string;
  createdAt: string;
}

// ============ AUTH (userEmail = identifiant canonique front) ============
export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresInSeconds: number;
  refreshExpiresInSeconds: number;
  user: UserApiResponse;
}

/** Réponse brute backend (champ `email`). */
export interface UserApiResponse {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  role: Role;
  enabled: boolean;
  createdAt?: string;
}

/** Modèle front-toujours `userEmail` pour login / users / notifications. */
export interface AuthUser {
  id: string;
  userEmail: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  role: Role;
  enabled: boolean;
}

export function mapUserFromApi(u: UserApiResponse): AuthUser {
  return {
    id: u.id,
    userEmail: u.email,
    firstName: u.firstName,
    lastName: u.lastName,
    phone: u.phone,
    role: u.role,
    enabled: u.enabled,
  };
}

export interface LoginRequest {
  userEmail: string;
  password: string;
}

export interface RefreshRequest {
  refreshToken: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}

export interface GoogleLoginRequest {
  idToken: string;
}

// ============ DASHBOARD ============
export interface DashboardResponse {
  generatedAt: string;
  sales: {
    available: boolean;
    todayRevenueCents: number;
    monthRevenueCents: number;
    totalRevenueCents: number;
    totalOrderCount: number;
    avgBasketCents: number;
    currency: string;
  };
  stock: { available: boolean; lowStockCount: number };
  expenses: {
    available: boolean;
    todayCents: number;
    monthCents: number;
    yearCents: number;
    totalCents: number;
    currency: string;
  };
  kpi: { grossMarginMonthCents: number; grossMarginMonthPercent: number };
}

export interface DailyRevenuePoint {
  date: string;
  revenueCents: number;
  orderCount: number;
}

export interface TopItemPoint {
  menuItemId: string;
  name: string;
  quantitySold: number;
  revenueCents: number;
}

// ============ FEATURE FLAGS ============
export interface FeatureFlagResponse {
  name: string;
  enabled: boolean;
  description: string;
  version: number;
  updatedAt: string;
  updatedBy: string;
}

// ============ STOCK ============
export type StockType = 'RAW_MATERIAL' | 'FINISHED_PRODUCT';
export type StockUnit = 'KG' | 'GRAM' | 'LITER' | 'ML' | 'UNIT' | 'PIECE';
export type MovementType = 'IN' | 'OUT' | 'ADJUSTMENT' | 'WASTE';

export interface StockResponse {
  id: string;
  name: string;
  sku: string;
  type: StockType;
  unit: StockUnit;
  quantity: number;
  minThreshold: number;
  unitCostCents: number | null;
  currency: string | null;
  supplier: string | null;
  lowStock: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StockRequest {
  name: string;
  sku: string;
  type: StockType;
  unit: StockUnit;
  minThreshold: number;
  unitCostCents?: number | null;
  currency?: string | null;
  supplier?: string | null;
}

export interface MovementRequest {
  type: MovementType;
  quantity: number;
  reason?: string;
}

export interface StockMovementResponse {
  id: string;
  stockId: string;
  type: MovementType;
  quantity: number;
  reason: string | null;
  performedBy: string;
  performedAt: string;
}

// ============ EXPENSES ============
export type ExpenseCategory =
  | 'SUPPLIES'
  | 'UTILITIES'
  | 'RENT'
  | 'SALARIES'
  | 'MAINTENANCE'
  | 'MARKETING'
  | 'TAXES'
  | 'OTHER';

export interface ExpenseRequest {
  category: ExpenseCategory;
  description: string;
  amountCents: number;
  currency: string;
  expenseDate: string; // YYYY-MM-DD
  supplier?: string | null;
  invoiceRef?: string | null;
  notes?: string | null;
}

export interface ExpenseResponse extends ExpenseRequest {
  id: string;
  paidBy: string;
  createdAt: string;
}

export interface ExpenseStatsSummary {
  todayCents: number;
  monthCents: number;
  yearCents: number;
  totalCents: number;
  currency: string;
}

export interface ExpenseByCategoryEntry {
  category: ExpenseCategory;
  amountCents: number;
  count?: number;
}

// ============ AUDIT LOG ============
export type AuditAction =
  | 'FLAG_CREATED'
  | 'FLAG_UPDATED'
  | 'FLAG_DELETED'
  | 'USER_ROLE_CHANGED'
  | 'USER_ENABLED_CHANGED'
  | 'STOCK_DELETED'
  | 'EXPENSE_DELETED'
  | 'MENU_ITEM_DELETED'
  | 'MAINTENANCE_ENABLED'
  | 'MAINTENANCE_DISABLED';

export interface AuditLogResponse {
  id: string;
  actorEmail: string;
  action: AuditAction | string;
  target: string;
  oldValue: Record<string, unknown> | null;
  newValue: Record<string, unknown> | null;
  occurredAt: string;
}

// ============ MAINTENANCE ============
export interface MaintenanceFlagResponse {
  /** Nom du service (préfixe après "maintenance."). Ex: "ordering", "payment". */
  serviceName: string;
  /** Flag complet côté back. Ex: "maintenance.ordering". */
  flagName: string;
  /** True = mode maintenance actif (= service KO côté front). */
  enabled: boolean;
  description?: string | null;
  updatedAt?: string | null;
  updatedBy?: string | null;
}

// ============ NOTIFICATIONS ============
export type NotificationChannel = 'EMAIL' | 'PUSH' | 'SMS' | 'IN_APP';
export type NotificationType =
  | 'ORDER_STATUS_CHANGED'
  | 'PAYMENT_VALIDATED'
  | 'DELIVERY_STATUS_CHANGED';
export type NotificationStatus = 'PENDING' | 'SENT' | 'FAILED' | 'READ';

export interface NotificationResponse {
  id: string;
  channel: NotificationChannel;
  type: NotificationType;
  subject: string;
  body: string;
  status: NotificationStatus;
  relatedEntityId: string | null;
  relatedEntityType: string | null;
  createdAt: string;
  readAt: string | null;
}

export interface UnreadCountResponse {
  count: number;
}

export type DeviceTokenPlatform = 'IOS' | 'ANDROID' | 'WEB';

export interface DeviceTokenResponse {
  id: string;
  platform: DeviceTokenPlatform;
  deviceName: string | null;
  lastSeenAt: string;
  createdAt: string;
}

export interface TestPushRequest {
  userEmail: string;
  title: string;
  body: string;
  data?: Record<string, string>;
}

export interface TestPushResponse {
  sentTo: string;
  devicesReached: number;
}

export interface NotificationPreferenceResponse {
  userEmail: string;
  emailEnabled: boolean;
  pushEnabled: boolean;
  typePreferences: Partial<Record<NotificationType, boolean>>;
  updatedAt: string;
}

export interface NotificationPreferenceRequest {
  emailEnabled?: boolean | null;
  pushEnabled?: boolean | null;
  typePreferences?: Partial<Record<NotificationType, boolean>> | null;
}

// ============ COMMON ============
export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
  numberOfElements: number;
  empty: boolean;
}

export interface ApiErrorPayload {
  timestamp: string;
  status: number;
  error: string;
  code: string;
  message: string;
  path: string;
  requestId?: string;
  details?: string[];
}

// ============ WS ============
export interface WsEnvelope<T> {
  type: string;
  data: T;
}

export interface OrderStatusChangedEvent {
  orderId: string;
  customerEmail: string;
  previousStatus: OrderStatus;
  newStatus: OrderStatus;
  changedBy: string;
  changedAt: string;
}

export interface DeliveryStatusChangedEvent {
  /** Identifiant de la livraison (peut être absent sur certains payloads). */
  deliveryId?: string;
  orderId: string;
  customerEmail?: string;
  previousStatus?: DeliveryStatus | string;
  /** Nouveau statut livraison. Le back peut utiliser `newStatus`, `deliveryStatus` ou `status` selon les versions. */
  newStatus?: DeliveryStatus | string;
  deliveryStatus?: DeliveryStatus | string;
  status?: DeliveryStatus | string;
  changedBy?: string;
  changedAt?: string;
  /** Position GPS du livreur au moment du changement (optionnel). */
  latitude?: number | null;
  longitude?: number | null;
}

/** Cycle de vie d'une livraison côté delivery-service. */
export type DeliveryStatus =
  | 'DISPATCHED'
  | 'PICKED_UP'
  | 'IN_TRANSIT'
  | 'DELIVERED'
  | 'CANCELLED';

export interface FeatureFlagChangedEvent {
  name: string;
  enabled: boolean;
  version: number;
  description: string;
  changedBy: string;
  occurredAt: string;
  changeType: 'CREATED' | 'UPDATED' | 'DELETED';
}
