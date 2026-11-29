/**
 * Row-to-domain mappers for all database tables.
 * These are pure functions with no side-effects.
 */

import type {
  BlogPost,
  Category,
  Hadith,
  PublicLeaderboardUser,
  ScholarFigure,
  SunnahGuideItem,
  SunnahGuideType,
  TimeOfDay,
  Zikir,
} from '../../lib/validations/content.ts';
import type { StoredUserRecord } from '../types.ts';
import {
  analyticsStats,
  blogs,
  categories,
  hadiths,
  scholarFigures,
  sunnahGuides,
  users,
  zikrs,
} from '../schema.ts';

export function mapCategory(row: typeof categories.$inferSelect): Category {
  return {
    id: row.id,
    name: row.name,
    nameEn: row.nameEn,
    slug: row.slug,
    createdAt: row.createdAt.toISOString(),
  };
}

export function mapZikir(row: typeof zikrs.$inferSelect): Zikir {
  return {
    id: row.id,
    categoryId: row.categoryId,
    title: row.title,
    titleEn: row.titleEn,
    arabicText: row.arabicText,
    latinText: row.latinText,
    translation: row.translation,
    translationEn: row.translationEn,
    reference: row.reference,
    dalilSource: row.dalilSource,
    dalilStatus: row.dalilStatus,
    dalilText: row.dalilText,
    dalilTextEn: row.dalilTextEn,
    tafsir: row.tafsir,
    tafsirEn: row.tafsirEn,
    repeatCount: row.repeatCount,
    timeOfDay: row.timeOfDay as TimeOfDay,
    isPublished: row.isPublished,
    createdAt: row.createdAt.toISOString(),
  };
}

export function mapHadith(row: typeof hadiths.$inferSelect): Hadith {
  return {
    id: row.id,
    categoryId: row.categoryId,
    title: row.title,
    titleEn: row.titleEn,
    arabicText: row.arabicText,
    latinText: row.latinText,
    translation: row.translation,
    translationEn: row.translationEn,
    source: row.source,
    narrator: row.narrator,
    dalilStatus: row.dalilStatus,
    dalilText: row.dalilText,
    dalilTextEn: row.dalilTextEn,
    tafsir: row.tafsir,
    tafsirEn: row.tafsirEn,
    isPublished: row.isPublished,
    createdAt: row.createdAt.toISOString(),
  };
}

export function mapBlog(row: typeof blogs.$inferSelect): BlogPost {
  return {
    id: row.id,
    categoryId: row.categoryId,
    title: row.title,
    titleEn: row.titleEn,
    slug: row.slug,
    imageUrl: row.imageUrl,
    excerpt: row.excerpt,
    excerptEn: row.excerptEn,
    content: row.content,
    contentEn: row.contentEn,
    author: row.author,
    readingTimeMinutes: row.readingTimeMinutes,
    views: row.views,
    isPublished: row.isPublished,
    createdAt: row.createdAt.toISOString(),
  };
}

export function mapSunnah(row: typeof sunnahGuides.$inferSelect): SunnahGuideItem {
  return {
    id: row.id,
    guideType: row.guideType as SunnahGuideType,
    stepOrder: row.stepOrder,
    title: row.title,
    titleEn: row.titleEn,
    arabicText: row.arabicText,
    latinText: row.latinText,
    translation: row.translation,
    translationEn: row.translationEn,
    dalilSource: row.dalilSource,
    dalilStatus: row.dalilStatus,
    dalilText: row.dalilText,
    dalilTextEn: row.dalilTextEn,
    tafsir: row.tafsir,
    tafsirEn: row.tafsirEn,
    isPublished: row.isPublished,
    createdAt: row.createdAt.toISOString(),
  };
}

export function mapFigure(row: typeof scholarFigures.$inferSelect): ScholarFigure {
  return {
    id: row.id,
    name: row.name,
    fullName: row.fullName,
    nasab: row.nasab,
    nasabEn: row.nasabEn,
    role: row.role,
    roleEn: row.roleEn,
    tabaqah: row.tabaqah,
    tabaqahEn: row.tabaqahEn,
    birthDeath: row.birthDeath,
    birthDeathEn: row.birthDeathEn,
    jarhWaTadil: row.jarhWaTadil,
    jarhWaTadilEn: row.jarhWaTadilEn,
    teachersAndStudents: row.teachersAndStudents,
    teachersAndStudentsEn: row.teachersAndStudentsEn,
    majorWorks: row.majorWorks,
    majorWorksEn: row.majorWorksEn,
    biography: row.biography,
    biographyEn: row.biographyEn,
    isPublished: row.isPublished,
    createdAt: row.createdAt.toISOString(),
  };
}

export function mapUserRecord(row: typeof users.$inferSelect): StoredUserRecord {
  return {
    id: row.id,
    uid: row.uid,
    username: row.username,
    email: row.email,
    salt: row.salt,
    passwordHash: row.passwordHash,
    points: row.points,
    zikirCompleted: row.zikirCompleted,
    sunnahCompleted: row.sunnahCompleted,
    streakDays: row.streakDays,
    lastActivityDate: row.lastActivityDate ?? null,
    savedHadithIds: Array.isArray(row.savedHadithIds) ? row.savedHadithIds : [],
    joinedAt: row.joinedAt.toISOString(),
  };
}

export function toPublicUser(user: {
  id: number;
  username: string;
  points: number;
  zikirCompleted: number;
  sunnahCompleted: number;
  streakDays: number;
  joinedAt: string | Date;
}): PublicLeaderboardUser {
  return {
    id: user.id,
    username: user.username,
    points: user.points,
    zikirCompleted: user.zikirCompleted,
    sunnahCompleted: user.sunnahCompleted,
    streakDays: user.streakDays ?? 0,
    joinedAt: user.joinedAt instanceof Date ? user.joinedAt.toISOString() : user.joinedAt,
  };
}
