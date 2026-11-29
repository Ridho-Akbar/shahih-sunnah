/**
 * Zikr queries – CRUD operations on the `zikrs` table.
 */

import { asc, eq } from 'drizzle-orm';
import { db, withRetry } from '../index.ts';
import { zikrs } from '../schema.ts';
import type { TimeOfDay, Zikir } from '../../lib/validations/content.ts';
import { mapZikir } from './mappers.ts';
import { ensureSeeded } from './seed.ts';

export async function listZikrs(options?: {
  includeUnpublished?: boolean;
  timeOfDay?: TimeOfDay;
}): Promise<Zikir[]> {
  try {
    return await withRetry(async () => {
      await ensureSeeded();
      const rows = await db.select().from(zikrs).orderBy(asc(zikrs.id));
      return rows
        .filter((z) => {
          if (!options?.includeUnpublished && !z.isPublished) return false;
          if (options?.timeOfDay && z.timeOfDay !== options.timeOfDay) return false;
          return true;
        })
        .map(mapZikir);
    });
  } catch (error) {
    console.error('listZikrs failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function addZikir(input: Omit<Zikir, 'id' | 'createdAt'>): Promise<Zikir> {
  try {
    await ensureSeeded();
    const inserted = await db
      .insert(zikrs)
      .values({
        categoryId: input.categoryId,
        title: input.title,
        titleEn: input.titleEn ?? '',
        arabicText: input.arabicText,
        latinText: input.latinText ?? '',
        translation: input.translation,
        translationEn: input.translationEn ?? '',
        reference: input.reference ?? '',
        dalilSource: input.dalilSource ?? '',
        dalilStatus: input.dalilStatus ?? 'Shahih',
        dalilText: input.dalilText ?? '',
        dalilTextEn: input.dalilTextEn ?? '',
        tafsir: input.tafsir ?? '',
        tafsirEn: input.tafsirEn ?? '',
        repeatCount: input.repeatCount ?? 1,
        timeOfDay: input.timeOfDay,
        isPublished: input.isPublished ?? true,
      })
      .returning();
    return mapZikir(inserted[0]);
  } catch (error) {
    console.error('addZikir failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function updateZikirById(
  id: number,
  patch: Partial<Omit<Zikir, 'id' | 'createdAt'>>
): Promise<Zikir | undefined> {
  try {
    await ensureSeeded();
    const updated = await db
      .update(zikrs)
      .set({
        ...(patch.categoryId !== undefined ? { categoryId: patch.categoryId } : {}),
        ...(patch.title !== undefined ? { title: patch.title } : {}),
        ...(patch.titleEn !== undefined ? { titleEn: patch.titleEn } : {}),
        ...(patch.arabicText !== undefined ? { arabicText: patch.arabicText } : {}),
        ...(patch.latinText !== undefined ? { latinText: patch.latinText } : {}),
        ...(patch.translation !== undefined ? { translation: patch.translation } : {}),
        ...(patch.translationEn !== undefined ? { translationEn: patch.translationEn } : {}),
        ...(patch.reference !== undefined ? { reference: patch.reference } : {}),
        ...(patch.dalilSource !== undefined ? { dalilSource: patch.dalilSource } : {}),
        ...(patch.dalilStatus !== undefined ? { dalilStatus: patch.dalilStatus } : {}),
        ...(patch.dalilText !== undefined ? { dalilText: patch.dalilText } : {}),
        ...(patch.dalilTextEn !== undefined ? { dalilTextEn: patch.dalilTextEn } : {}),
        ...(patch.tafsir !== undefined ? { tafsir: patch.tafsir } : {}),
        ...(patch.tafsirEn !== undefined ? { tafsirEn: patch.tafsirEn } : {}),
        ...(patch.repeatCount !== undefined ? { repeatCount: patch.repeatCount } : {}),
        ...(patch.timeOfDay !== undefined ? { timeOfDay: patch.timeOfDay } : {}),
        ...(patch.isPublished !== undefined ? { isPublished: patch.isPublished } : {}),
      })
      .where(eq(zikrs.id, id))
      .returning();
    return updated[0] ? mapZikir(updated[0]) : undefined;
  } catch (error) {
    console.error('updateZikirById failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function deleteZikirById(id: number): Promise<boolean> {
  try {
    await ensureSeeded();
    const removed = await db.delete(zikrs).where(eq(zikrs.id, id)).returning();
    return removed.length > 0;
  } catch (error) {
    console.error('deleteZikirById failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
