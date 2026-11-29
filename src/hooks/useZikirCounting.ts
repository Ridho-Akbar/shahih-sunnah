import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Zikir } from '../lib/validations/content';
import { trackZikirComplete } from '../lib/api';
import { useUser } from '../context/UserContext';

interface UseZikirCountingProps {
  filteredZikrs: Zikir[];
  tabZikrs: Zikir[];
  focusMode: boolean;
  autoCountEnabled: boolean;
  autoCountDelaySec: number;
  setFocusShowDalil: React.Dispatch<React.SetStateAction<boolean>>;
  setAutoCountEnabled: React.Dispatch<React.SetStateAction<boolean>>;
  setFocusMode: React.Dispatch<React.SetStateAction<boolean>>;
}

export function useZikirCounting({
  filteredZikrs,
  tabZikrs,
  focusMode,
  autoCountEnabled,
  autoCountDelaySec,
  setFocusShowDalil,
  setAutoCountEnabled,
  setFocusMode,
}: UseZikirCountingProps) {
  const { recordActivity } = useUser();
  const [countsById, setCountsById] = useState<Record<number, number>>({});
  const [activeZikirId, setActiveZikirId] = useState<number | null>(null);
  const completedAwardedRef = useRef<Set<number>>(new Set());

  // Sync activeZikirId with visible list
  useEffect(() => {
    if (filteredZikrs.length === 0) {
      setActiveZikirId(null);
      return;
    }
    const stillVisible = filteredZikrs.some((item) => item.id === activeZikirId);
    if (!stillVisible) {
      setActiveZikirId(filteredZikrs[0].id);
    }
  }, [filteredZikrs, activeZikirId]);

  const activeZikirIndex = useMemo(() => {
    if (filteredZikrs.length === 0) return -1;
    const idx = filteredZikrs.findIndex((item) => item.id === activeZikirId);
    return idx >= 0 ? idx : 0;
  }, [filteredZikrs, activeZikirId]);

  const activeZikir = activeZikirIndex >= 0 ? filteredZikrs[activeZikirIndex] : null;

  const activeCount = activeZikir ? countsById[activeZikir.id] ?? 0 : 0;
  const activeUnlimited = activeZikir ? activeZikir.repeatCount === 0 : false;
  const activeCompleted = activeZikir
    ? !activeUnlimited && activeCount >= activeZikir.repeatCount
    : false;

  const handleIncrement = useCallback(
    (item: Zikir) => {
      const current = countsById[item.id] ?? 0;
      const isUnlimited = item.repeatCount === 0;
      if (!isUnlimited && current >= item.repeatCount) return;
      const nextCount = current + 1;
      setCountsById((prev) => ({ ...prev, [item.id]: nextCount }));
      const justFinished =
        (!isUnlimited && nextCount === item.repeatCount) || (isUnlimited && nextCount === 1);
      if (justFinished && !completedAwardedRef.current.has(item.id)) {
        completedAwardedRef.current.add(item.id);
        void trackZikirComplete();
        void recordActivity('zikir');
      }
    },
    [countsById, recordActivity]
  );

  const handleReset = useCallback((id: number) => {
    completedAwardedRef.current.delete(id);
    setCountsById((prev) => ({ ...prev, [id]: 0 }));
  }, []);

  const handlePrevZikir = useCallback(() => {
    if (filteredZikrs.length === 0) return;
    const prevIdx = activeZikirIndex - 1 >= 0 ? activeZikirIndex - 1 : filteredZikrs.length - 1;
    const target = filteredZikrs[prevIdx];
    setActiveZikirId(target.id);
    document.getElementById(`zikir-card-${target.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [filteredZikrs, activeZikirIndex]);

  const handleNextZikir = useCallback(() => {
    if (filteredZikrs.length === 0) return;
    const nextIdx = activeZikirIndex + 1 < filteredZikrs.length ? activeZikirIndex + 1 : 0;
    const target = filteredZikrs[nextIdx];
    setActiveZikirId(target.id);
    document.getElementById(`zikir-card-${target.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [filteredZikrs, activeZikirIndex]);

  // Auto-count timer in Focus Mode
  useEffect(() => {
    if (!focusMode || !autoCountEnabled || !activeZikir || activeCompleted) return;
    const timer = window.setInterval(() => {
      handleIncrement(activeZikir);
    }, autoCountDelaySec * 1000);
    return () => window.clearInterval(timer);
  }, [focusMode, autoCountEnabled, activeZikir, activeCompleted, autoCountDelaySec, handleIncrement]);

  // Keyboard navigation in Focus Mode
  useEffect(() => {
    if (!focusMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setFocusShowDalil(false);
        handlePrevZikir();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setFocusShowDalil(false);
        handleNextZikir();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setAutoCountEnabled(false);
        setFocusMode(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [focusMode, handlePrevZikir, handleNextZikir, setFocusShowDalil, setAutoCountEnabled, setFocusMode]);

  // Progress calculation
  const { completedTabCount, progressTabTotal, progressPct } = useMemo(() => {
    const measurable = tabZikrs.filter((item) => item.repeatCount > 0);
    const total = measurable.length > 0 ? measurable.length : tabZikrs.length;
    if (total === 0) return { completedTabCount: 0, progressTabTotal: 0, progressPct: 0 };
    const done = (measurable.length > 0 ? measurable : tabZikrs).filter((item) => {
      const c = countsById[item.id] ?? 0;
      return item.repeatCount > 0 ? c >= item.repeatCount : c > 0;
    }).length;
    return {
      completedTabCount: done,
      progressTabTotal: total,
      progressPct: Math.round((done / total) * 100),
    };
  }, [tabZikrs, countsById]);

  return {
    countsById,
    activeZikirId,
    setActiveZikirId,
    activeZikirIndex,
    activeZikir,
    activeCount,
    activeUnlimited,
    activeCompleted,
    handleIncrement,
    handleReset,
    handlePrevZikir,
    handleNextZikir,
    completedTabCount,
    progressTabTotal,
    progressPct,
  };
}
