/**
 * Frontend Application Types
 * These are the internal types used within the React Native app
 * They may differ from API DTOs and require mapping
 */

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatar?: string;
  preferredCurrency?: string;
  notificationSettings?: {
    pushEnabled: boolean;
    emailEnabled: boolean;
  };
  privacySettings?: {
    profileVisible: boolean;
  };
}

export interface Event {
  id: string;
  name: string;
  description?: string;
  image?: string;
  date: string;
  createdAt: string;
  createdBy: string;
  totalAmount: number;
  memberCount: number;
}

export interface EventMember {
  id: string;
  eventId: string;
  userId: string;
  role: "admin" | "member";
  joinedAt: string;
  user?: {
    id: string;
    email: string;
    name: string;
  };
}

export interface Bill {
  id: string;
  eventId: string;
  name: string;
  description?: string;
  totalAmount: number;
  paidBy: string;
  splitType: "equal" | "itemized";
  createdAt: string;
  settled: boolean;
  status: "active" | "settled" | "cancelled";
  participants: BillParticipant[];
}

export interface BillParticipant {
  userId: string;
  email: string;
  name: string;
  amount: number;
  paid: boolean;
  paidAt?: string | null;
}

export interface BillSplit {
  id: string;
  billId: string;
  userId: string;
  amount: number;
  paid: boolean;
}

export interface Debt {
  fromUserId: string;
  toUserId: string;
  amount: number;
}

// Re-export API types for convenience
export * from './api';
