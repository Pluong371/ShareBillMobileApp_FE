/**
 * Comprehensive API Type Definitions
 * Matches ShareBill backend API v1.0
 * Last updated: 2025-11-04
 */

// ==================== BASE TYPES ====================

export interface ApiSuccessResponse<T = any> {
  success: true;
  message: string;
  data?: T;
}

export interface ApiErrorResponse {
  success: false;
  error: string;
  details?: string;
}

export type ApiResponse<T = any> = ApiSuccessResponse<T> | ApiErrorResponse;

// ==================== USER TYPES ====================

export interface UserDTO {
  id: string;
  email: string;
  displayName: string;
  phoneNumber: string;
  avatarUrl?: string;
  preferredCurrency?: string;
  notificationSettings?: {
    pushEnabled: boolean;
    emailEnabled: boolean;
  };
  privacySettings?: {
    profileVisible: boolean;
  };
  createdAt: string;
}

export interface AuthUserDTO extends UserDTO {
  token?: string;
}

// ==================== EVENT TYPES ====================

export interface RecurrenceRuleDTO {
  frequency: "daily" | "weekly" | "monthly" | "yearly";
  interval?: number; // Default: 1
  daysOfWeek?: number[]; // 0-6 (Sunday-Saturday) for weekly
  dayOfMonth?: number; // 1-31 for monthly
  endDate?: string; // ISO date string
  count?: number; // Max occurrences
}

export interface EventDTO {
  id: string;
  name: string;
  description: string;
  date: string;
  image: string;
  creatorId: string;
  totalAmount: number;
  memberCount: number;
  createdAt: string;
  updatedAt: string;
  isRecurring?: boolean;
  recurrenceRule?: RecurrenceRuleDTO;
  parentEventId?: string;
  recurrenceDate?: string;
  skippedInstances?: string[];
}

export interface CreateEventDTO {
  name: string;
  description?: string;
  date: string;
  image?: string;
  isRecurring?: boolean;
  recurrenceRule?: RecurrenceRuleDTO;
}

export interface UpdateEventDTO {
  name?: string;
  description?: string;
  date?: string;
  image?: string;
}

export interface RecurringEventInstanceDTO {
  date: string;
  dateFormatted: string;
}

// ==================== EVENT MEMBER TYPES ====================

export interface EventMemberDTO {
  id: string;
  eventId: string;
  userId: string;
  role: "admin" | "member";
  joinedAt: string;
  user: {
    id: string;
    email: string;
    displayName: string;
  };
}

export interface AddEventMemberDTO {
  userId: string;
  role?: "admin" | "member";
}

// ==================== BILL TYPES ====================

export interface BillParticipantDTO {
  userId: string;
  email: string;
  displayName: string;
  amount: number;
  paid: boolean;
  paidAt: string | null;
}

export interface CustomSplitDTO {
  userId: string;
  percentage?: number; // For percentage split (0-100)
  amount?: number; // For custom amount split
}

export interface BillItemDTO {
  name: string;
  price: number;
  quantity: number;
  assignedTo: string[]; // Array of user IDs
}

export interface BillDTO {
  id: string;
  eventId: string;
  paidBy: string;
  title: string;
  description: string;
  totalAmount: number;
  splitAmount: number;
  category: string;
  creatorId: string;
  participants: BillParticipantDTO[];
  status: "active" | "settled" | "cancelled";
  createdAt: string;
  updatedAt: string;
  billImageUrl?: string; // Optional: Server URL to uploaded image
  billDate?: string; // Optional: Date the bill was incurred (ISO format)
  splitType?: "equal" | "percentage" | "custom" | "itemized";
  customSplits?: CustomSplitDTO[];
  items?: BillItemDTO[];
}

export interface CreateBillDTO {
  eventId: string;
  paidBy: string;
  title: string;
  description?: string;
  totalAmount: number;
  participants: {
    userId: string;
    email: string;
    displayName: string;
  }[];
  category?: string;
  billImageUrl?: string; // Optional: Server URL to uploaded image
  billDate?: string; // Optional: Date the bill was incurred (ISO format)
  splitType?: "equal" | "percentage" | "custom" | "itemized";
  customSplits?: CustomSplitDTO[];
  items?: BillItemDTO[];
}

export interface UpdateBillDTO {
  title?: string;
  description?: string;
  totalAmount?: number;
  category?: string;
}

// ==================== API RESPONSE WRAPPERS ====================

// Auth Responses
export interface RegisterResponse {
  success: boolean;
  message: string;
  token: string;
  user: UserDTO;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  token: string;
  user: UserDTO;
}

export interface ProfileResponse {
  success: boolean;
  message: string;
  user: UserDTO;
}

// User Responses
export interface UsersListResponse {
  success: boolean;
  users: UserDTO[];
  count: number;
}

export interface UserDetailResponse {
  success: boolean;
  user: UserDTO;
}

export interface UpdateProfileDTO {
  displayName?: string;
  phoneNumber?: string;
  avatarUrl?: string;
  preferredCurrency?: string;
}

export interface UpdateSettingsDTO {
  notificationSettings?: {
    pushEnabled?: boolean;
    emailEnabled?: boolean;
  };
  privacySettings?: {
    profileVisible?: boolean;
  };
}

export interface ChangePasswordDTO {
  currentPassword: string;
  newPassword: string;
}

export interface UserStatsDTO {
  eventsCreated: number;
  activeEvents: number;
  billsPaid: number;
  totalBills: number;
  totalSpent: number;
  totalOwed: number;
}

export interface UserStatsResponse {
  success: boolean;
  stats: UserStatsDTO;
}

export interface UploadAvatarResponse {
  success: boolean;
  avatarUrl: string;
  message: string;
}

// Event Responses
export interface EventsListResponse {
  success: boolean;
  events: EventDTO[];
  count: number;
}

export interface EventDetailResponse {
  success: boolean;
  event: EventDTO;
}

export interface CreateEventResponse {
  success: boolean;
  message: string;
  eventId: string;
  event: EventDTO;
}

export interface UpdateEventResponse {
  success: boolean;
  message: string;
  event: EventDTO;
}

// Event Member Responses
export interface EventMembersListResponse {
  success: boolean;
  members: EventMemberDTO[];
  count: number;
}

export interface AddEventMemberResponse {
  success: boolean;
  message: string;
  member: EventMemberDTO;
}

// Bill Responses
export interface BillsListResponse {
  success: boolean;
  bills: BillDTO[];
  count: number;
}

export interface BillDetailResponse {
  success: boolean;
  bill: BillDTO;
}

export interface CreateBillResponse {
  success: boolean;
  message: string;
  billId: string;
  bill: BillDTO;
}

export interface UpdateBillResponse {
  success: boolean;
  message: string;
  bill: BillDTO;
}

export interface DeleteBillResponse {
  success: boolean;
  message: string;
  billId: string;
}

export interface MarkBillPaidResponse {
  success: boolean;
  message: string;
  bill: BillDTO;
}

export interface CancelBillResponse {
  success: boolean;
  message: string;
  bill: BillDTO;
}

// ==================== UTILITY TYPES ====================

export type BillStatus = "active" | "settled" | "cancelled";
export type MemberRole = "admin" | "member";
export type BillCategory =
  | "food" // Ăn uống
  | "transport" // Di chuyển
  | "entertainment" // Giải trí
  | "shopping" // Mua sắm
  | "utilities" // Hóa đơn/Tiện ích
  | "healthcare" // Sức khỏe
  | "travel" // Du lịch
  | "education" // Giáo dục
  | "other"; // Khác

// ==================== ERROR CODES ====================

export enum ApiErrorCode {
  // Auth Errors
  INVALID_CREDENTIALS = "INVALID_CREDENTIALS",
  EMAIL_ALREADY_EXISTS = "EMAIL_ALREADY_EXISTS",
  USER_NOT_FOUND = "USER_NOT_FOUND",
  UNAUTHORIZED = "UNAUTHORIZED",

  // Validation Errors
  MISSING_REQUIRED_FIELDS = "MISSING_REQUIRED_FIELDS",
  INVALID_EMAIL = "INVALID_EMAIL",
  PASSWORD_TOO_SHORT = "PASSWORD_TOO_SHORT",
  INVALID_ID_FORMAT = "INVALID_ID_FORMAT",

  // Event Errors
  EVENT_NOT_FOUND = "EVENT_NOT_FOUND",
  NOT_EVENT_MEMBER = "NOT_EVENT_MEMBER",
  ALREADY_EVENT_MEMBER = "ALREADY_EVENT_MEMBER",
  ONLY_ADMIN_CAN_UPDATE = "ONLY_ADMIN_CAN_UPDATE",

  // Bill Errors
  BILL_NOT_FOUND = "BILL_NOT_FOUND",
  NOT_BILL_PARTICIPANT = "NOT_BILL_PARTICIPANT",
  BILL_ALREADY_PAID = "BILL_ALREADY_PAID",
  BILL_ALREADY_SETTLED = "BILL_ALREADY_SETTLED",
  CANNOT_DELETE_SETTLED_BILL = "CANNOT_DELETE_SETTLED_BILL",

  // Generic Errors
  INTERNAL_SERVER_ERROR = "INTERNAL_SERVER_ERROR",
  NETWORK_ERROR = "NETWORK_ERROR",
}
