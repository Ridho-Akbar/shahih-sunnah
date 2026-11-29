'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Compass, FileText, MoonStar, Search, Sparkles, X } from 'lucide-react';
import { useAppContent } from '../../context/AppContentContext';
import { useLanguage } from '../../context/LanguageContext';
import type { AppRoute, HomeSectionId } from '../layout/Navbar';

interface GlobalSearchModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onNavigate: (path: AppRoute, sectionId?: HomeSectionId) => void;
}

interface SearchResultItem {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  path: AppRoute;
  sectionId?: HomeSectionId;
  hrefOverride?: string;
}

export function GlobalSearchModal({ open, onOpenChange, onNavigate }: GlobalSearchModalProps) {
  const { zikrs, hadiths, sunnahGuides, blogs } = useAppContent();
  const { lang, pick } = useLanguage();
  const isEn = lang === 'en';
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      } else if (e.key === 'Escape' && open) {
        e.preventDefault();
        onOpenChange(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (open) {
      setQuery('');
      window.setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  const allItems = useMemo<SearchResultItem[]>(() => {
    const pages: SearchResultItem[] = [
      {
        id: 'page-zikir',
        title: isEn ? 'Daily Dhikr (Morning & Evening)' : 'Zikir Pagi & Petang',
        subtitle: isEn ? 'Open dhikr collection' : 'Buka halaman kumpulan zikir',
        badge: isEn ? 'Page' : 'Halaman',
        path: '/zikir',
      },
      {
        id: 'page-zikir-focus',
        title: isEn ? 'Dhikr Focus Mode' : 'Mode Fokus Zikir',
        subtitle: isEn ? 'Distraction-free 1-dhikr view' : 'Tampilan fokus 1 zikir per layar',
        badge: isEn ? 'Mode' : 'Mode',
        path: '/zikir',
        hrefOverride: '/zikir?focus=1',
      },
      {
        id: 'page-hadis',
        title: isEn ? 'Authentic Hadiths' : 'Kumpulan Hadis Shahih',
        subtitle: isEn ? 'Browse verified hadiths' : 'Jelajahi hadis shahih & sanad',
        badge: isEn ? 'Page' : 'Halaman',
        path: '/hadis',
      },
      {
        id: 'page-sunnah',
        title: isEn ? 'Prayer & Sunnah Guides' : 'Tata Cara Sholat & Sunnah',
        subtitle: isEn ? 'Step-by-step worship guides' : 'Panduan ibadah sesuai sunnah',
        badge: isEn ? 'Page' : 'Halaman',
        path: '/sunnah',
      },
      {
        id: 'page-blog',
        title: 'Blog & Kajian',
        subtitle: isEn ? 'Articles & Islamic notes' : 'Artikel & catatan kajian',
        badge: isEn ? 'Page' : 'Halaman',
        path: '/blog',
      },
      {
        id: 'page-kompas',
        title: isEn ? 'Qibla Compass' : 'Kompas Kiblat',
        subtitle: isEn ? 'Find Qibla direction' : 'Arah kiblat dari lokasi Anda',
        badge: isEn ? 'Feature' : 'Fitur',
        path: '/',
        sectionId: 'kompas',
      },
    ];

    const zikirItems: SearchResultItem[] = zikrs.map((z) => ({
      id: `zikir-${z.id}`,
      title: pick(z.title, z.titleEn),
      subtitle: pick(z.translation, z.translationEn).slice(0, 90),
      badge: 'Zikir',
      path: '/zikir',
    }));

    const hadithItems: SearchResultItem[] = hadiths.map((h) => ({
      id: `hadith-${h.id}`,
      title: pick(h.title, h.titleEn),
      subtitle: pick(h.translation, h.translationEn).slice(0, 90),
      badge: 'Hadis',
      path: '/hadis',
    }));

    const sunnahItems: SearchResultItem[] = sunnahGuides.map((s) => ({
      id: `sunnah-${s.id}`,
      title: pick(s.title, s.titleEn),
      subtitle: pick(s.dalilText || '', s.dalilTextEn).slice(0, 90),
      badge: 'Sunnah',
      path: '/sunnah',
    }));

    const blogItems: SearchResultItem[] = blogs.map((b) => ({
      id: `blog-${b.id}`,
      title: pick(b.title, b.titleEn),
      subtitle: pick(b.excerpt, b.excerptEn).slice(0, 90),
      badge: 'Blog',
      path: '/blog',
    }));

    return [...pages, ...zikirItems, ...hadithItems, ...sunnahItems, ...blogItems];
  }, [zikrs, hadiths, sunnahGuides, blogs, isEn, pick]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems.slice(0, 8);
    return allItems
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.badge.toLowerCase().includes(q)
      )
      .slice(0, 12);
  }, [allItems, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-start justify-center pt-16 sm:pt-24 px-4"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="w-full max-w-xl neu-outset bg-[var(--color-surface)] p-4 space-y-3 border border-[var(--color-border)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 neu-inset-sm px-3.5 py-2.5">
          <Search className="w-4 h-4 text-[var(--color-text-secondary)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isEn
                ? 'Search dhikr, hadith, sunnah, blog, or page...'
                : 'Cari zikir, hadis, sunnah, blog, atau halaman...'
            }
            className="w-full bg-transparent text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)]/70 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label={isEn ? 'Close search' : 'Tutup pencarian'}
            className="p-1 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-[var(--color-border)]/40">
          {results.length === 0 ? (
            <p className="py-8 text-center text-sm text-[var(--color-text-secondary)]">
              {isEn ? 'No matching results found.' : 'Tidak ada hasil yang cocok.'}
            </p>
          ) : (
            results.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onOpenChange(false);
                  if (item.hrefOverride) {
                    window.location.assign(item.hrefOverride);
                  } else {
                    onNavigate(item.path, item.sectionId);
                  }
                }}
                className="w-full text-left px-3 py-2.5 hover:bg-[var(--color-border)]/25 rounded-lg transition-colors flex items-start justify-between gap-3 cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[var(--color-text-primary)] truncate">
                    {item.title}
                  </p>
                  {item.subtitle && (
                    <p className="text-xs text-[var(--color-text-secondary)] truncate">
                      {item.subtitle}
                    </p>
                  )}
                </div>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md neu-inset-sm text-primary-600 dark:text-primary-400 shrink-0">
                  {item.badge}
                </span>
              </button>
            ))
          )}
        </div>

        <div className="pt-2 border-t border-[var(--color-border)]/50 flex items-center justify-between text-[11px] text-[var(--color-text-secondary)]">
          <span>{isEn ? 'Select an item to navigate' : 'Pilih hasil untuk langsung menuju halaman'}</span>
          <span className="hidden sm:inline font-mono">Ctrl + K</span>
        </div>
      </div>
    </div>
  );
}
