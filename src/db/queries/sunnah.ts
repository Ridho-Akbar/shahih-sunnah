/**
 * Sunnah Guide queries – CRUD operations on the `sunnah_guides` table.
 */

import { asc, eq } from 'drizzle-orm';
import { db, withRetry } from '../index.ts';
import { sunnahGuides } from '../schema.ts';
import type { SunnahGuideItem, SunnahGuideType } from '../../lib/validations/content.ts';
import { mapSunnah } from './mappers.ts';
import { ensureSeeded } from './seed.ts';

export async function listSunnahGuides(options?: {
  includeUnpublished?: boolean;
  guideType?: SunnahGuideType;
}): Promise<SunnahGuideItem[]> {
  try {
    return await withRetry(async () => {
      await ensureSeeded();
      const rows = await db
        .select()
        .from(sunnahGuides)
        .orderBy(asc(sunnahGuides.stepOrder), asc(sunnahGuides.id));
      return rows
        .filter((s) => {
          if (!options?.includeUnpublished && !s.isPublished) return false;
          if (options?.guideType && s.guideType !== options.guideType) return false;
          return true;
        })
        .map(mapSunnah);
    });
  } catch (error) {
    console.error('listSunnahGuides failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function addSunnahGuide(
  input: Omit<SunnahGuideItem, 'id' | 'createdAt'>
): Promise<SunnahGuideItem> {
  try {
    await ensureSeeded();
    const inserted = await db
      .insert(sunnahGuides)
      .values({
        guideType: input.guideType,
        stepOrder: input.stepOrder ?? 1,
        title: input.title,
        titleEn: input.titleEn ?? '',
        arabicText: input.arabicText ?? '',
        latinText: input.latinText ?? '',
        translation: input.translation,
        translationEn: input.translationEn ?? '',
        dalilSource: input.dalilSource ?? '',
        dalilStatus: input.dalilStatus ?? 'Shahih',
        dalilText: input.dalilText ?? '',
        dalilTextEn: input.dalilTextEn ?? '',
        tafsir: input.tafsir ?? '',
        tafsirEn: input.tafsirEn ?? '',
        isPublished: input.isPublished ?? true,
      })
      .returning();
    return mapSunnah(inserted[0]);
  } catch (error) {
    console.error('addSunnahGuide failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function updateSunnahGuideById(
  id: number,
  patch: Partial<Omit<SunnahGuideItem, 'id' | 'createdAt'>>
): Promise<SunnahGuideItem | undefined> {
  try {
    await ensureSeeded();
    const updated = await db
      .update(sunnahGuides)
      .set({
        ...(patch.guideType !== undefined ? { guideType: patch.guideType } : {}),
        ...(patch.stepOrder !== undefined ? { stepOrder: patch.stepOrder } : {}),
        ...(patch.title !== undefined ? { title: patch.title } : {}),
        ...(patch.titleEn !== undefined ? { titleEn: patch.titleEn } : {}),
        ...(patch.arabicText !== undefined ? { arabicText: patch.arabicText } : {}),
        ...(patch.latinText !== undefined ? { latinText: patch.latinText } : {}),
        ...(patch.translation !== undefined ? { translation: patch.translation } : {}),
        ...(patch.translationEn !== undefined ? { translationEn: patch.translationEn } : {}),
        ...(patch.dalilSource !== undefined ? { dalilSource: patch.dalilSource } : {}),
        ...(patch.dalilStatus !== undefined ? { dalilStatus: patch.dalilStatus } : {}),
        ...(patch.dalilText !== undefined ? { dalilText: patch.dalilText } : {}),
        ...(patch.dalilTextEn !== undefined ? { dalilTextEn: patch.dalilTextEn } : {}),
        ...(patch.tafsir !== undefined ? { tafsir: patch.tafsir } : {}),
        ...(patch.tafsirEn !== undefined ? { tafsirEn: patch.tafsirEn } : {}),
        ...(patch.isPublished !== undefined ? { isPublished: patch.isPublished } : {}),
      })
      .where(eq(sunnahGuides.id, id))
      .returning();
    return updated[0] ? mapSunnah(updated[0]) : undefined;
  } catch (error) {
    console.error('updateSunnahGuideById failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function deleteSunnahGuideById(id: number): Promise<boolean> {
  try {
    await ensureSeeded();
    const removed = await db.delete(sunnahGuides).where(eq(sunnahGuides.id, id)).returning();
    return removed.length > 0;
  } catch (error) {
    console.error('deleteSunnahGuideById failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
