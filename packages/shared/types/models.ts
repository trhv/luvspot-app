export interface UserPreferences {
  discreetNotifications: boolean; // Default: true
  biometricLockEnabled: boolean; // Default: false
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  coupleId: string | null;
  pushToken: string | null; // Expo Push Token (works seamlessly for both Android & iOS)
  preferences: UserPreferences;
  createdAt: number; // Unix timestamp
}

export type CoupleStatus = 'pending' | 'active';

export interface CoupleRoom {
  coupleId: string;
  partner1Uid: string;
  partner1Name: string;
  partner2Uid: string | null;
  partner2Name: string | null;
  inviteCode: string; // 6-char uppercase alphanumeric (e.g., "LUV429")
  inviteExpiresAt: number;
  status: CoupleStatus;
  createdAt: number;
}

export type AppointmentStatus =
  | 'pending' // Waiting for recipient's response
  | 'accepted' // Confirmed by both partners
  | 'rescheduled' // Recipient proposed a new time/change
  | 'declined' // Cancelled/postponed
  | 'completed'; // Past scheduled time

export interface AppointmentSelection {
  categoryId: string;
  title: string; // e.g., "כפיות מפנקות", "הפתעה (לבחירתך)"
  isCustom: boolean;
  addons: string[]; // e.g., ["עיסוי מקדים", "בלי טלפונים"]
}

export interface Appointment {
  appointmentId: string;
  createdByUid: string;
  assignedToUid: string;
  scheduledAt: number; // Unix timestamp
  durationMinutes: number; // Default: 30
  status: AppointmentStatus;
  selection: AppointmentSelection;
  notes: string | null; // Max 200 chars
  proposedNewTime: number | null;
  updatedByUid?: string;
  updatedAt: number;
  createdAt: number;
}

export type CatalogCategory = 'positions' | 'vibes' | 'quickie' | 'surprise';

export interface CatalogItem {
  itemId: string;
  titleHe: string;
  descriptionHe: string;
  iconName: string; // Lucide icon name
  category: CatalogCategory;
  isActive: boolean;
  sortOrder: number;
}
