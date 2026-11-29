/**
 * Hadith queries – CRUD operations on the `hadiths` table.
 */

import { desc, eq } from 'drizzle-orm';
import { db, withRetry } from '../index.ts';
import { hadiths } from '../schema.ts';
import type { Hadith } from '../../lib/validations/content.ts';
import { mapHadith } from './mappers.ts';
import { ensureSeeded } from './seed.ts';

export async function listHadiths(options?: {
  includeUnpublished?: boolean;
  categoryId?: number;
}): Promise<Hadith[]> {
  try {
    return await withRetry(async () => {
      await ensureSeeded();
      const rows = await db.select().from(hadiths).orderBy(desc(hadiths.id));
      return rows
        .filter((h) => {
          if (!options?.includeUnpublished && !h.isPublished) return false;
          if (options?.categoryId && h.categoryId !== options.categoryId) return false;
          return true;
        })
        .map(mapHadith);
    });
  } catch (error) {
    console.error('listHadiths failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function addHadith(input: Omit<Hadith, 'id' | 'createdAt'>): Promise<Hadith> {
  try {
    await ensureSeeded();
    const inserted = await db
      .insert(hadiths)
      .values({
        categoryId: input.categoryId,
        title: input.title,
        titleEn: input.titleEn ?? '',
        arabicText: input.arabicText ?? '',
        latinText: input.latinText ?? '',
        translation: input.translation,
        translationEn: input.translationEn ?? '',
        source: input.source ?? '',
        narrator: input.narrator ?? '',
        dalilStatus: input.dalilStatus ?? 'Shahih',
        dalilText: input.dalilText ?? '',
        dalilTextEn: input.dalilTextEn ?? '',
        tafsir: input.tafsir ?? '',
        tafsirEn: input.tafsirEn ?? '',
        isPublished: input.isPublished ?? true,
      })
      .returning();
    return mapHadith(inserted[0]);
  } catch (error) {
    console.error('addHadith failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function updateHadithById(
  id: number,
  patch: Partial<Omit<Hadith, 'id' | 'createdAt'>>
): Promise<Hadith | undefined> {
  try {
    await ensureSeeded();
    const updated = await db
      .update(hadiths)
      .set({
        ...(patch.categoryId !== undefined ? { categoryId: patch.categoryId } : {}),
        ...(patch.title !== undefined ? { title: patch.title } : {}),
        ...(patch.titleEn !== undefined ? { titleEn: patch.titleEn } : {}),
        ...(patch.arabicText !== undefined ? { arabicText: patch.arabicText } : {}),
        ...(patch.latinText !== undefined ? { latinText: patch.latinText } : {}),
        ...(patch.translation !== undefined ? { translation: patch.translation } : {}),
        ...(patch.translationEn !== undefined ? { translationEn: patch.translationEn } : {}),
        ...(patch.source !== undefined ? { source: patch.source } : {}),
        ...(patch.narrator !== undefined ? { narrator: patch.narrator } : {}),
        ...(patch.dalilStatus !== undefined ? { dalilStatus: patch.dalilStatus } : {}),
        ...(patch.dalilText !== undefined ? { dalilText: patch.dalilText } : {}),
        ...(patch.dalilTextEn !== undefined ? { dalilTextEn: patch.dalilTextEn } : {}),
        ...(patch.tafsir !== undefined ? { tafsir: patch.tafsir } : {}),
        ...(patch.tafsirEn !== undefined ? { tafsirEn: patch.tafsirEn } : {}),
        ...(patch.isPublished !== undefined ? { isPublished: patch.isPublished } : {}),
      })
      .where(eq(hadiths.id, id))
      .returning();
    return updated[0] ? mapHadith(updated[0]) : undefined;
  } catch (error) {
    console.error('updateHadithById failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function deleteHadithById(id: number): Promise<boolean> {
  try {
    await ensureSeeded();
    const removed = await db.delete(hadiths).where(eq(hadiths.id, id)).returning();
    return removed.length > 0;
  } catch (error) {
    console.error('deleteHadithById failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
