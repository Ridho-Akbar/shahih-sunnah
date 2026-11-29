/**
 * User & leaderboard queries.
 */

import { asc, desc, eq } from 'drizzle-orm';
import { db, withRetry } from '../index.ts';
import { users } from '../schema.ts';
import type { PublicLeaderboardUser } from '../../lib/validations/content.ts';
import type { StoredUserRecord } from '../types.ts';
import { mapUserRecord, toPublicUser } from './mappers.ts';
import { ensureSeeded } from './seed.ts';

function getLocalDateKey(offsetDays = 0): string {
  const d = new Date(Date.now() + offsetDays * 86400000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export async function findUserById(id: number): Promise<StoredUserRecord | undefined> {
  try {
    await ensureSeeded();
    const rows = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return rows[0] ? mapUserRecord(rows[0]) : undefined;
  } catch (error) {
    console.error('findUserById failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function findUserByUid(uid: string): Promise<StoredUserRecord | undefined> {
  try {
    await ensureSeeded();
    const rows = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    return rows[0] ? mapUserRecord(rows[0]) : undefined;
  } catch (error) {
    console.error('findUserByUid failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function findUserByUsername(username: string): Promise<StoredUserRecord | undefined> {
  try {
    await ensureSeeded();
    const normalized = username.trim().toLowerCase();
    const rows = await db.select().from(users);
    const match = rows.find((u) => u.username.toLowerCase() === normalized);
    return match ? mapUserRecord(match) : undefined;
  } catch (error) {
    console.error('findUserByUsername failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function createUserAccount(input: {
  username: string;
  email: string;
  salt: string;
  passwordHash: string;
}): Promise<PublicLeaderboardUser> {
  try {
    await ensureSeeded();
    const normalized = input.username.trim().toLowerCase();
    const allUsers = await db.select({ username: users.username }).from(users);
    if (allUsers.some((u) => u.username.toLowerCase() === normalized)) {
      throw new Error('USERNAME_EXISTS');
    }

    const uid = `local:${normalized}`;
    const inserted = await db
      .insert(users)
      .values({
        uid,
        username: input.username.trim(),
        email: input.email.trim(),
        salt: input.salt,
        passwordHash: input.passwordHash,
      })
      .returning();

    return toPublicUser(mapUserRecord(inserted[0]));
  } catch (error) {
    if (error instanceof Error && error.message === 'USERNAME_EXISTS') throw error;
    console.error('createUserAccount failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function listLeaderboard(limit = 30): Promise<PublicLeaderboardUser[]> {
  try {
    return await withRetry(async () => {
      await ensureSeeded();
      const rows = await db
        .select()
        .from(users)
        .orderBy(
          desc(users.points),
          desc(users.streakDays),
          desc(users.zikirCompleted),
          asc(users.id)
        )
        .limit(limit);
      return rows.map((u) => toPublicUser(mapUserRecord(u)));
    });
  } catch (error) {
    console.error('listLeaderboard failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function recordUserActivity(
  userId: number,
  type: 'zikir' | 'sunnah'
): Promise<PublicLeaderboardUser | undefined> {
  try {
    await ensureSeeded();
    const existingRows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    const user = existingRows[0];
    if (!user) return undefined;

    let nextPoints = user.points;
    let nextZikir = user.zikirCompleted;
    let nextSunnah = user.sunnahCompleted;
    let nextStreak = user.streakDays;
    let nextLastDate = user.lastActivityDate;

    if (type === 'zikir') {
      nextZikir += 1;
      nextPoints += 10;
      const today = getLocalDateKey(0);
      const yesterday = getLocalDateKey(-1);
      if (user.lastActivityDate !== today) {
        nextStreak = user.lastActivityDate === yesterday ? user.streakDays + 1 : 1;
        nextLastDate = today;
      }
    } else {
      nextSunnah += 1;
    }

    const updated = await db
      .update(users)
      .set({
        points: nextPoints,
        zikirCompleted: nextZikir,
        sunnahCompleted: nextSunnah,
        streakDays: nextStreak,
        lastActivityDate: nextLastDate,
      })
      .where(eq(users.id, userId))
      .returning();

    return updated[0] ? toPublicUser(mapUserRecord(updated[0])) : undefined;
  } catch (error) {
    console.error('recordUserActivity failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getUserSavedHadithIds(userId: number): Promise<number[]> {
  try {
    await ensureSeeded();
    const rows = await db
      .select({ savedHadithIds: users.savedHadithIds })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    return Array.isArray(rows[0]?.savedHadithIds) ? rows[0].savedHadithIds : [];
  } catch (error) {
    console.error('getUserSavedHadithIds failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function toggleUserBookmark(
  userId: number,
  hadithId: number
): Promise<number[] | undefined> {
  try {
    await ensureSeeded();
    const rows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    const user = rows[0];
    if (!user) return undefined;

    const current = Array.isArray(user.savedHadithIds) ? user.savedHadithIds : [];
    const next = current.includes(hadithId)
      ? current.filter((id) => id !== hadithId)
      : [...current, hadithId];

    await db.update(users).set({ savedHadithIds: next }).where(eq(users.id, userId));
    return next;
  } catch (error) {
    console.error('toggleUserBookmark failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export { toPublicUser } from './mappers.ts';
