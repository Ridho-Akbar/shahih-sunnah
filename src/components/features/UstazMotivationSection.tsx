'use client';

import { useEffect, useState } from 'react';
import { Quote, ChevronLeft, ChevronRight } from 'lucide-react';
import { USTAZ_MOTIVATIONS } from '../../lib/ustazData';
import { useLanguage } from '../../context/LanguageContext';
import { ClickableText } from './ClickableText';

export function UstazMotivationSection() {
  const { lang } = useLanguage();
  const [currentIndex, setCurrentIndex] = useState(0);

  const nextSlide = () => {
    setCurrentIndex((prev) => (prev + 1) % USTAZ_MOTIVATIONS.length);
  };

  const prevSlide = () => {
    setCurrentIndex((prev) => (prev - 1 + USTAZ_MOTIVATIONS.length) % USTAZ_MOTIVATIONS.length);
  };

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % USTAZ_MOTIVATIONS.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section id="motivasi-ustadz" aria-labelledby="heading-motivasi" className="scroll-mt-24 space-y-6">
      <div className="pb-6 border-b border-[var(--color-border)]/70">
        <p className="text-xs font-semibold tracking-wide text-primary-600 dark:text-primary-400">
          {lang === 'en'
            ? 'Contemporary Sunnah Teachers · Reminders of Paradise'
            : 'Nasihat Ustadz Kontemporer · Pengingat Akhirat'}
        </p>
        <h2
          id="heading-motivasi"
          className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[var(--color-text-primary)]"
        >
          {lang === 'en'
            ? 'Motivations for Steadfast Dhikr & Worship'
            : 'Motivasi Istiqamah Zikir & Meraih Derajat Surga'}
        </h2>
        <p className="mt-1.5 text-sm sm:text-base text-[var(--color-text-secondary)] max-w-prose">
          {lang === 'en'
            ? 'Heartfelt reminders from respected contemporary Ahlus Sunnah teachers grounded in authentic narrations.'
            : 'Untaian nasihat menyejukkan dari para ustadz pembimbing kajian sunnah kontemporer yang selaras dengan dalil Al-Quran dan hadis shahih.'}
        </p>
      </div>

      {/* Kontainer Utama */}
      <div className="relative">
        
        {/* Tombol Navigasi Carousel */}
        <div>
          <button
            type="button"
            onClick={prevSlide}
            aria-label="Previous"
            className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-2 sm:-translate-x-4 z-10 w-10 h-10 flex items-center justify-center rounded-full bg-[var(--color-surface)] shadow-md border border-[var(--color-border)] text-[var(--color-text-primary)] hover:bg-[var(--color-border)]/50 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={nextSlide}
            aria-label="Next"
            className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-2 sm:translate-x-4 z-10 w-10 h-10 flex items-center justify-center rounded-full bg-[var(--color-surface)] shadow-md border border-[var(--color-border)] text-[var(--color-text-primary)] hover:bg-[var(--color-border)]/50 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Viewport */}
        <div className="overflow-hidden py-2">
          {/* Track Slider (1 kartu per slide di mobile & desktop) */}
          <div
            className="flex transition-transform duration-300 ease-in-out"
            style={{ transform: `translateX(-${currentIndex * 100}%)` }}
          >
            {USTAZ_MOTIVATIONS.map((item) => (
              <div key={item.id} className="w-full shrink-0 px-2">
                
                {/* Article asli persis seperti kode Anda sebelumnya */}
                <article className="h-full neu-outset p-6 sm:p-7 flex flex-col justify-between gap-5">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-base sm:text-lg font-bold text-[var(--color-text-primary)]">
                          {item.ustazName}
                        </h3>
                        <p className="text-xs font-medium text-primary-600 dark:text-primary-400 mt-0.5">
                          {lang === 'en' ? item.roleEn : item.roleId}
                        </p>
                      </div>
                      <Quote
                        className="w-5 h-5 text-accent-600 dark:text-accent-400 shrink-0 opacity-75"
                        aria-hidden="true"
                      />
                    </div>

                    <p className="font-prose text-sm sm:text-base leading-relaxed text-[var(--color-text-primary)]">
                      <ClickableText text={lang === 'en' ? item.quoteEn : item.quoteId} />
                    </p>
                  </div>

                  <div className="neu-inset-sm px-4 py-3 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                    <ClickableText text={lang === 'en' ? item.dalilNoteEn : item.dalilNoteId} />
                  </div>
                </article>

              </div>
            ))}
          </div>
        </div>

        {/* Indikator Titik */}
        <div className="flex justify-center gap-2 mt-4 md:hidden">
          {USTAZ_MOTIVATIONS.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentIndex(idx)}
              aria-label={`Go to slide ${idx + 1}`}
              className={`w-2 h-2 rounded-full transition-colors ${
                currentIndex === idx ? 'bg-primary-600' : 'bg-[var(--color-border)]'
              }`}
            />
          ))}
        </div>
        
      </div>
    </section>
  );
}