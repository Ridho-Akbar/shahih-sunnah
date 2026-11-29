/**
 * Category queries – CRUD operations on the `categories` table.
 */

import { asc, eq } from 'drizzle-orm';
import { db } from '../index.ts';
import { blogs, categories, hadiths, zikrs } from '../schema.ts';
import type { Category } from '../../lib/validations/content.ts';
import { mapCategory } from './mappers.ts';
import { ensureSeeded } from './seed.ts';

export async function listCategories(): Promise<Category[]> {
  try {
    await ensureSeeded();
    const rows = await db.select().from(categories).orderBy(asc(categories.id));
    return rows.map(mapCategory);
  } catch (error) {
    console.error('listCategories failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function findCategoryById(id: number): Promise<Category | undefined> {
  try {
    await ensureSeeded();
    const rows = await db.select().from(categories).where(eq(categories.id, id)).limit(1);
    return rows[0] ? mapCategory(rows[0]) : undefined;
  } catch (error) {
    console.error('findCategoryById failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function addCategory(input: {
  name: string;
  nameEn?: string;
  slug: string;
}): Promise<Category> {
  try {
    await ensureSeeded();
    const existing = await db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.slug, input.slug))
      .limit(1);
    if (existing.length > 0) throw new Error('SLUG_EXISTS');

    const inserted = await db
      .insert(categories)
      .values({ name: input.name, nameEn: input.nameEn ?? '', slug: input.slug })
      .returning();
    return mapCategory(inserted[0]);
  } catch (error) {
    if (error instanceof Error && error.message === 'SLUG_EXISTS') throw error;
    console.error('addCategory failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function updateCategoryById(
  id: number,
  patch: Partial<{ name: string; nameEn: string; slug: string }>
): Promise<Category | undefined> {
  try {
    await ensureSeeded();
    const existing = await db.select().from(categories).where(eq(categories.id, id)).limit(1);
    if (!existing[0]) return undefined;

    if (patch.slug && patch.slug !== existing[0].slug) {
      const conflict = await db
        .select({ id: categories.id })
        .from(categories)
        .where(eq(categories.slug, patch.slug))
        .limit(1);
      if (conflict.length > 0) throw new Error('SLUG_EXISTS');
    }

    const updated = await db
      .update(categories)
      .set({
        ...(patch.name !== undefined ? { name: patch.name } : {}),
        ...(patch.nameEn !== undefined ? { nameEn: patch.nameEn } : {}),
        ...(patch.slug !== undefined ? { slug: patch.slug } : {}),
      })
      .where(eq(categories.id, id))
      .returning();
    return updated[0] ? mapCategory(updated[0]) : undefined;
  } catch (error) {
    if (error instanceof Error && error.message === 'SLUG_EXISTS') throw error;
    console.error('updateCategoryById failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function deleteCategoryById(id: number): Promise<boolean> {
  try {
    await ensureSeeded();
    const existing = await db.select().from(categories).where(eq(categories.id, id)).limit(1);
    if (!existing[0]) return false;

    const [usedHadith, usedZikir, usedBlog] = await Promise.all([
      db.select({ id: hadiths.id }).from(hadiths).where(eq(hadiths.categoryId, id)).limit(1),
      db.select({ id: zikrs.id }).from(zikrs).where(eq(zikrs.categoryId, id)).limit(1),
      db.select({ id: blogs.id }).from(blogs).where(eq(blogs.categoryId, id)).limit(1),
    ]);

    if (usedHadith.length > 0 || usedZikir.length > 0 || usedBlog.length > 0) {
      throw new Error('CATEGORY_IN_USE');
    }

    const removed = await db.delete(categories).where(eq(categories.id, id)).returning();
    return removed.length > 0;
  } catch (error) {
    if (error instanceof Error && error.message === 'CATEGORY_IN_USE') throw error;
    console.error('deleteCategoryById failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
