/**
 * Analytics & admin credential queries.
 */

import { desc, eq, sql } from 'drizzle-orm';
import { db } from '../index.ts';
import { adminCredentials, analyticsStats, blogs, hadiths, scholarFigures, sunnahGuides, users, zikrs } from '../schema.ts';
import type { AnalyticsSummary } from '../../lib/validations/content.ts';
import type { StoredAdminCredential } from '../types.ts';
import { mapUserRecord, toPublicUser } from './mappers.ts';
import { ensureSeeded } from './seed.ts';

export async function incrementSiteVisit(): Promise<void> {
  try {
    await ensureSeeded();
    await db
      .insert(analyticsStats)
      .values({ id: 1, siteVisits: 1, blogReads: 89, zikirCompletions: 0 })
      .onConflictDoUpdate({
        target: analyticsStats.id,
        set: { siteVisits: sql`${analyticsStats.siteVisits} + 1` },
      });
  } catch (error) {
    console.error('incrementSiteVisit failed:', error);
  }
}

export async function incrementPublicZikirCompletion(): Promise<void> {
  try {
    await ensureSeeded();
    await db
      .insert(analyticsStats)
      .values({ id: 1, siteVisits: 1, blogReads: 89, zikirCompletions: 1 })
      .onConflictDoUpdate({
        target: analyticsStats.id,
        set: { zikirCompletions: sql`${analyticsStats.zikirCompletions} + 1` },
      });
  } catch (error) {
    console.error('incrementPublicZikirCompletion failed:', error);
  }
}

export async function getAnalyticsSummary(): Promise<AnalyticsSummary> {
  try {
    await ensureSeeded();
    const [statsRows, allHadiths, allZikrs, allBlogs, allSunnah, allFigures, allUsers] =
      await Promise.all([
        db.select().from(analyticsStats).where(eq(analyticsStats.id, 1)).limit(1),
        db.select({ id: hadiths.id }).from(hadiths),
        db.select({ id: zikrs.id }).from(zikrs),
        db
          .select({ id: blogs.id, title: blogs.title, views: blogs.views })
          .from(blogs)
          .orderBy(desc(blogs.views)),
        db.select({ id: sunnahGuides.id }).from(sunnahGuides),
        db.select({ id: scholarFigures.id }).from(scholarFigures),
        db.select().from(users).orderBy(desc(users.id)),
      ]);

    const stat = statsRows[0] ?? { siteVisits: 1, blogReads: 89, zikirCompletions: 0 };

    return {
      siteVisits: stat.siteVisits,
      blogReads: stat.blogReads,
      userJoins: allUsers.length,
      zikirCompletions: stat.zikirCompletions,
      totalHadiths: allHadiths.length,
      totalZikrs: allZikrs.length,
      totalBlogs: allBlogs.length,
      totalSunnah: allSunnah.length,
      totalFigures: allFigures.length,
      topBlogs: allBlogs.slice(0, 5),
      recentUsers: allUsers.slice(0, 8).map((u) => toPublicUser(mapUserRecord(u))),
    };
  } catch (error) {
    console.error('getAnalyticsSummary failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getAdminCredential(): Promise<StoredAdminCredential | null> {
  try {
    const rows = await db
      .select()
      .from(adminCredentials)
      .where(eq(adminCredentials.id, 1))
      .limit(1);
    if (!rows[0]) return null;
    return {
      salt: rows[0].salt,
      hash: rows[0].hash,
      claimedAt: rows[0].claimedAt.toISOString(),
    };
  } catch (error) {
    console.error('getAdminCredential failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function claimAdminCredentialAtomic(
  credential: StoredAdminCredential
): Promise<boolean> {
  try {
    const inserted = await db
      .insert(adminCredentials)
      .values({
        id: 1,
        salt: credential.salt,
        hash: credential.hash,
        claimedAt: new Date(credential.claimedAt),
      })
      .onConflictDoNothing()
      .returning();
    return inserted.length > 0;
  } catch (error) {
    console.error('claimAdminCredentialAtomic failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
