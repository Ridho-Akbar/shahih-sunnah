/**
 * Scholar Figure queries – CRUD operations on the `scholar_figures` table.
 */

import { asc, eq } from 'drizzle-orm';
import { db, withRetry } from '../index.ts';
import { scholarFigures } from '../schema.ts';
import type { ScholarFigure } from '../../lib/validations/content.ts';
import { mapFigure } from './mappers.ts';
import { ensureSeeded } from './seed.ts';

export async function listFigures(options?: {
  includeUnpublished?: boolean;
}): Promise<ScholarFigure[]> {
  try {
    return await withRetry(async () => {
      await ensureSeeded();
      const rows = await db.select().from(scholarFigures).orderBy(asc(scholarFigures.id));
      return rows.filter((f) => options?.includeUnpublished || f.isPublished).map(mapFigure);
    });
  } catch (error) {
    console.error('listFigures failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function addFigure(
  input: Omit<ScholarFigure, 'id' | 'createdAt'>
): Promise<ScholarFigure> {
  try {
    await ensureSeeded();
    const normalizedName = input.name.trim().toLowerCase();
    const all = await db
      .select({ id: scholarFigures.id, name: scholarFigures.name })
      .from(scholarFigures);
    if (all.some((f) => f.name.trim().toLowerCase() === normalizedName)) {
      throw new Error('FIGURE_EXISTS');
    }

    const inserted = await db
      .insert(scholarFigures)
      .values({
        name: input.name.trim(),
        fullName: input.fullName,
        nasab: input.nasab ?? '',
        nasabEn: input.nasabEn ?? '',
        role: input.role,
        roleEn: input.roleEn ?? '',
        tabaqah: input.tabaqah ?? '',
        tabaqahEn: input.tabaqahEn ?? '',
        birthDeath: input.birthDeath ?? '',
        birthDeathEn: input.birthDeathEn ?? '',
        jarhWaTadil: input.jarhWaTadil ?? '',
        jarhWaTadilEn: input.jarhWaTadilEn ?? '',
        teachersAndStudents: input.teachersAndStudents ?? '',
        teachersAndStudentsEn: input.teachersAndStudentsEn ?? '',
        majorWorks: input.majorWorks ?? '',
        majorWorksEn: input.majorWorksEn ?? '',
        biography: input.biography,
        biographyEn: input.biographyEn ?? '',
        isPublished: input.isPublished ?? true,
      })
      .returning();
    return mapFigure(inserted[0]);
  } catch (error) {
    if (error instanceof Error && error.message === 'FIGURE_EXISTS') throw error;
    console.error('addFigure failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function updateFigureById(
  id: number,
  patch: Partial<Omit<ScholarFigure, 'id' | 'createdAt'>>
): Promise<ScholarFigure | undefined> {
  try {
    await ensureSeeded();
    const existing = await db
      .select()
      .from(scholarFigures)
      .where(eq(scholarFigures.id, id))
      .limit(1);
    if (!existing[0]) return undefined;

    if (patch.name !== undefined) {
      const normalizedName = patch.name.trim().toLowerCase();
      const all = await db
        .select({ id: scholarFigures.id, name: scholarFigures.name })
        .from(scholarFigures);
      if (all.some((f) => f.id !== id && f.name.trim().toLowerCase() === normalizedName)) {
        throw new Error('FIGURE_EXISTS');
      }
    }

    const updated = await db
      .update(scholarFigures)
      .set({
        ...(patch.name !== undefined ? { name: patch.name.trim() } : {}),
        ...(patch.fullName !== undefined ? { fullName: patch.fullName } : {}),
        ...(patch.nasab !== undefined ? { nasab: patch.nasab } : {}),
        ...(patch.nasabEn !== undefined ? { nasabEn: patch.nasabEn } : {}),
        ...(patch.role !== undefined ? { role: patch.role } : {}),
        ...(patch.roleEn !== undefined ? { roleEn: patch.roleEn } : {}),
        ...(patch.tabaqah !== undefined ? { tabaqah: patch.tabaqah } : {}),
        ...(patch.tabaqahEn !== undefined ? { tabaqahEn: patch.tabaqahEn } : {}),
        ...(patch.birthDeath !== undefined ? { birthDeath: patch.birthDeath } : {}),
        ...(patch.birthDeathEn !== undefined ? { birthDeathEn: patch.birthDeathEn } : {}),
        ...(patch.jarhWaTadil !== undefined ? { jarhWaTadil: patch.jarhWaTadil } : {}),
        ...(patch.jarhWaTadilEn !== undefined ? { jarhWaTadilEn: patch.jarhWaTadilEn } : {}),
        ...(patch.teachersAndStudents !== undefined
          ? { teachersAndStudents: patch.teachersAndStudents }
          : {}),
        ...(patch.teachersAndStudentsEn !== undefined
          ? { teachersAndStudentsEn: patch.teachersAndStudentsEn }
          : {}),
        ...(patch.majorWorks !== undefined ? { majorWorks: patch.majorWorks } : {}),
        ...(patch.majorWorksEn !== undefined ? { majorWorksEn: patch.majorWorksEn } : {}),
        ...(patch.biography !== undefined ? { biography: patch.biography } : {}),
        ...(patch.biographyEn !== undefined ? { biographyEn: patch.biographyEn } : {}),
        ...(patch.isPublished !== undefined ? { isPublished: patch.isPublished } : {}),
      })
      .where(eq(scholarFigures.id, id))
      .returning();
    return updated[0] ? mapFigure(updated[0]) : undefined;
  } catch (error) {
    if (error instanceof Error && error.message === 'FIGURE_EXISTS') throw error;
    console.error('updateFigureById failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function deleteFigureById(id: number): Promise<boolean> {
  try {
    await ensureSeeded();
    const removed = await db.delete(scholarFigures).where(eq(scholarFigures.id, id)).returning();
    return removed.length > 0;
  } catch (error) {
    console.error('deleteFigureById failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
