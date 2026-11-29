/**
 * Database seeding – runs once lazily on first request.
 *
 * Key improvements over the previous version:
 *  - The seed promise itself uses withRetry so a transient connection
 *    timeout during cold-start is retried automatically.
 *  - seedPromise is only nulled-out on failure so callers can retry.
 *  - Seed is idempotent: onConflictDoNothing on every insert.
 */

import { sql } from 'drizzle-orm';
import { db, withRetry } from '../index.ts';
import {
  analyticsStats,
  blogs,
  categories,
  hadiths,
  scholarFigures,
  sunnahGuides,
  zikrs,
} from '../schema.ts';
import {
  INITIAL_BLOGS,
  INITIAL_CATEGORIES,
  INITIAL_FIGURES,
  INITIAL_HADITHS,
  INITIAL_SUNNAH_GUIDES,
  INITIAL_ZIKRS,
} from '../seedData.ts';

let seedPromise: Promise<void> | null = null;

async function runSeed(): Promise<void> {
  const existing = await db
    .select({ id: categories.id })
    .from(categories)
    .limit(1);

  if (existing.length > 0) return; // already seeded

  await db
    .insert(categories)
    .values(
      INITIAL_CATEGORIES.map((c) => ({
        id: c.id,
        name: c.name,
        nameEn: c.nameEn ?? '',
        slug: c.slug,
        createdAt: new Date(c.createdAt),
      }))
    )
    .onConflictDoNothing();

  await db
    .insert(zikrs)
    .values(
      INITIAL_ZIKRS.map((z) => ({
        id: z.id,
        categoryId: z.categoryId,
        title: z.title,
        titleEn: z.titleEn ?? '',
        arabicText: z.arabicText,
        latinText: z.latinText,
        translation: z.translation,
        translationEn: z.translationEn ?? '',
        reference: z.reference,
        dalilSource: z.dalilSource,
        dalilStatus: z.dalilStatus,
        dalilText: z.dalilText,
        dalilTextEn: z.dalilTextEn ?? '',
        tafsir: z.tafsir,
        tafsirEn: z.tafsirEn ?? '',
        repeatCount: z.repeatCount,
        timeOfDay: z.timeOfDay,
        isPublished: z.isPublished,
        createdAt: new Date(z.createdAt),
      }))
    )
    .onConflictDoNothing();

  await db
    .insert(hadiths)
    .values(
      INITIAL_HADITHS.map((h) => ({
        id: h.id,
        categoryId: h.categoryId,
        title: h.title,
        titleEn: h.titleEn ?? '',
        arabicText: h.arabicText,
        latinText: h.latinText,
        translation: h.translation,
        translationEn: h.translationEn ?? '',
        source: h.source,
        narrator: h.narrator,
        dalilStatus: h.dalilStatus,
        dalilText: h.dalilText,
        dalilTextEn: h.dalilTextEn ?? '',
        tafsir: h.tafsir,
        tafsirEn: h.tafsirEn ?? '',
        isPublished: h.isPublished,
        createdAt: new Date(h.createdAt),
      }))
    )
    .onConflictDoNothing();

  await db
    .insert(blogs)
    .values(
      INITIAL_BLOGS.map((b) => ({
        id: b.id,
        categoryId: b.categoryId,
        title: b.title,
        titleEn: b.titleEn ?? '',
        slug: b.slug,
        imageUrl: b.imageUrl ?? '',
        excerpt: b.excerpt,
        excerptEn: b.excerptEn ?? '',
        content: b.content,
        contentEn: b.contentEn ?? '',
        author: b.author,
        readingTimeMinutes: b.readingTimeMinutes,
        views: b.views,
        isPublished: b.isPublished,
        createdAt: new Date(b.createdAt),
      }))
    )
    .onConflictDoNothing();

  await db
    .insert(sunnahGuides)
    .values(
      INITIAL_SUNNAH_GUIDES.map((s) => ({
        id: s.id,
        guideType: s.guideType,
        stepOrder: s.stepOrder,
        title: s.title,
        titleEn: s.titleEn ?? '',
        arabicText: s.arabicText,
        latinText: s.latinText,
        translation: s.translation,
        translationEn: s.translationEn ?? '',
        dalilSource: s.dalilSource,
        dalilStatus: s.dalilStatus,
        dalilText: s.dalilText,
        dalilTextEn: s.dalilTextEn ?? '',
        tafsir: s.tafsir,
        tafsirEn: s.tafsirEn ?? '',
        isPublished: s.isPublished,
        createdAt: new Date(s.createdAt),
      }))
    )
    .onConflictDoNothing();

  await db
    .insert(scholarFigures)
    .values(
      INITIAL_FIGURES.map((f) => ({
        id: f.id,
        name: f.name,
        fullName: f.fullName,
        nasab: f.nasab,
        nasabEn: f.nasabEn ?? '',
        role: f.role,
        roleEn: f.roleEn ?? '',
        tabaqah: f.tabaqah,
        tabaqahEn: f.tabaqahEn ?? '',
        birthDeath: f.birthDeath,
        birthDeathEn: f.birthDeathEn ?? '',
        jarhWaTadil: f.jarhWaTadil,
        jarhWaTadilEn: f.jarhWaTadilEn ?? '',
        teachersAndStudents: f.teachersAndStudents,
        teachersAndStudentsEn: f.teachersAndStudentsEn ?? '',
        majorWorks: f.majorWorks,
        majorWorksEn: f.majorWorksEn ?? '',
        biography: f.biography,
        biographyEn: f.biographyEn ?? '',
        isPublished: f.isPublished,
        createdAt: new Date(f.createdAt),
      }))
    )
    .onConflictDoNothing();

  await db
    .insert(analyticsStats)
    .values({ id: 1, siteVisits: 1, blogReads: 89, zikirCompletions: 0 })
    .onConflictDoNothing();

  // Reset sequences so new inserts don't collide with seeded IDs
  for (const [table, column] of [
    ['categories', 'id'],
    ['zikrs', 'id'],
    ['hadiths', 'id'],
    ['blogs', 'id'],
    ['sunnah_guides', 'id'],
    ['scholar_figures', 'id'],
  ] as const) {
    await db.execute(
      sql`SELECT setval(pg_get_serial_sequence(${table}, ${column}), COALESCE((SELECT MAX(id) FROM ${sql.identifier(table)}), 1))`
    );
  }
}

/**
 * Lazily seeds initial content on the first request.
 * Uses withRetry so transient connection timeouts during cold-start are
 * automatically retried before giving up.
 */
export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = withRetry(() => runSeed(), 4).catch((err) => {
      seedPromise = null; // reset so the next caller can retry
      console.error('[DB] Seed failed:', err);
      throw new Error('Database initialization failed. Please try again later.', { cause: err });
    });
  }
  await seedPromise;
}
