/**
 * Blog queries – CRUD operations on the `blogs` table.
 */

import { desc, eq, sql } from 'drizzle-orm';
import { db, withRetry } from '../index.ts';
import { analyticsStats, blogs } from '../schema.ts';
import type { BlogPost } from '../../lib/validations/content.ts';
import { mapBlog } from './mappers.ts';
import { ensureSeeded } from './seed.ts';

export async function listBlogs(options?: {
  includeUnpublished?: boolean;
  categoryId?: number;
}): Promise<BlogPost[]> {
  try {
    return await withRetry(async () => {
      await ensureSeeded();
      const rows = await db.select().from(blogs).orderBy(desc(blogs.id));
      return rows
        .filter((b) => {
          if (!options?.includeUnpublished && !b.isPublished) return false;
          if (options?.categoryId && b.categoryId !== options.categoryId) return false;
          return true;
        })
        .map(mapBlog);
    });
  } catch (error) {
    console.error('listBlogs failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function addBlog(
  input: Omit<BlogPost, 'id' | 'views' | 'createdAt'>
): Promise<BlogPost> {
  try {
    await ensureSeeded();
    const existing = await db
      .select({ id: blogs.id })
      .from(blogs)
      .where(eq(blogs.slug, input.slug))
      .limit(1);
    if (existing.length > 0) throw new Error('SLUG_EXISTS');

    const inserted = await db
      .insert(blogs)
      .values({
        categoryId: input.categoryId,
        title: input.title,
        titleEn: input.titleEn ?? '',
        slug: input.slug,
        imageUrl: input.imageUrl ?? '',
        excerpt: input.excerpt,
        excerptEn: input.excerptEn ?? '',
        content: input.content,
        contentEn: input.contentEn ?? '',
        author: input.author,
        readingTimeMinutes: input.readingTimeMinutes ?? 4,
        views: 0,
        isPublished: input.isPublished ?? true,
      })
      .returning();
    return mapBlog(inserted[0]);
  } catch (error) {
    if (error instanceof Error && error.message === 'SLUG_EXISTS') throw error;
    console.error('addBlog failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function updateBlogById(
  id: number,
  patch: Partial<Omit<BlogPost, 'id' | 'createdAt'>>
): Promise<BlogPost | undefined> {
  try {
    await ensureSeeded();
    const existing = await db.select().from(blogs).where(eq(blogs.id, id)).limit(1);
    if (!existing[0]) return undefined;

    if (patch.slug && patch.slug !== existing[0].slug) {
      const conflict = await db
        .select({ id: blogs.id })
        .from(blogs)
        .where(eq(blogs.slug, patch.slug))
        .limit(1);
      if (conflict.length > 0) throw new Error('SLUG_EXISTS');
    }

    const updated = await db
      .update(blogs)
      .set({
        ...(patch.categoryId !== undefined ? { categoryId: patch.categoryId } : {}),
        ...(patch.title !== undefined ? { title: patch.title } : {}),
        ...(patch.titleEn !== undefined ? { titleEn: patch.titleEn } : {}),
        ...(patch.slug !== undefined ? { slug: patch.slug } : {}),
        ...(patch.imageUrl !== undefined ? { imageUrl: patch.imageUrl } : {}),
        ...(patch.excerpt !== undefined ? { excerpt: patch.excerpt } : {}),
        ...(patch.excerptEn !== undefined ? { excerptEn: patch.excerptEn } : {}),
        ...(patch.content !== undefined ? { content: patch.content } : {}),
        ...(patch.contentEn !== undefined ? { contentEn: patch.contentEn } : {}),
        ...(patch.author !== undefined ? { author: patch.author } : {}),
        ...(patch.readingTimeMinutes !== undefined
          ? { readingTimeMinutes: patch.readingTimeMinutes }
          : {}),
        ...(patch.views !== undefined ? { views: patch.views } : {}),
        ...(patch.isPublished !== undefined ? { isPublished: patch.isPublished } : {}),
      })
      .where(eq(blogs.id, id))
      .returning();
    return updated[0] ? mapBlog(updated[0]) : undefined;
  } catch (error) {
    if (error instanceof Error && error.message === 'SLUG_EXISTS') throw error;
    console.error('updateBlogById failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function deleteBlogById(id: number): Promise<boolean> {
  try {
    await ensureSeeded();
    const removed = await db.delete(blogs).where(eq(blogs.id, id)).returning();
    return removed.length > 0;
  } catch (error) {
    console.error('deleteBlogById failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function incrementBlogRead(blogId?: number): Promise<void> {
  try {
    await ensureSeeded();
    await db
      .insert(analyticsStats)
      .values({ id: 1, siteVisits: 1, blogReads: 90, zikirCompletions: 0 })
      .onConflictDoUpdate({
        target: analyticsStats.id,
        set: { blogReads: sql`${analyticsStats.blogReads} + 1` },
      });

    if (blogId) {
      await db
        .update(blogs)
        .set({ views: sql`${blogs.views} + 1` })
        .where(eq(blogs.id, blogId));
    }
  } catch (error) {
    console.error('incrementBlogRead failed:', error);
  }
}
