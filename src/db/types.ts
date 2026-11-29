/**
 * Shared TypeScript interfaces for database layer.
 */

export interface StoredAdminCredential {
  salt: string;
  hash: string;
  claimedAt: string;
}

export interface StoredUserRecord {
  id: number;
  uid: string;
  username: string;
  email: string;
  salt: string;
  passwordHash: string;
  points: number;
  zikirCompleted: number;
  sunnahCompleted: number;
  streakDays: number;
  lastActivityDate: string | null;
  savedHadithIds: number[];
  joinedAt: string;
}
