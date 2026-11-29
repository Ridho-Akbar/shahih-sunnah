import { useEffect, useState } from 'react';
import type { ArabicSize } from '../components/features/ZikirCard';

interface ZikirPrefs {
  arabicSize: ArabicSize;
  showLatin: boolean;
  showMeaning: boolean;
  autoCountEnabled: boolean;
  autoCountDelaySec: number;
}

interface UseZikirPrefsReturn extends ZikirPrefs {
  prefsLoaded: boolean;
  setArabicSize: React.Dispatch<React.SetStateAction<ArabicSize>>;
  setShowLatin: React.Dispatch<React.SetStateAction<boolean>>;
  setShowMeaning: React.Dispatch<React.SetStateAction<boolean>>;
  setAutoCountEnabled: React.Dispatch<React.SetStateAction<boolean>>;
  setAutoCountDelaySec: React.Dispatch<React.SetStateAction<number>>;
}

const STORAGE_KEY = 'shahih-sunnah-zikir-focus-prefs';

export function useZikirPrefs(): UseZikirPrefsReturn {
  const [arabicSize, setArabicSize] = useState<ArabicSize>('lg');
  const [showLatin, setShowLatin] = useState(true);
  const [showMeaning, setShowMeaning] = useState(true);
  const [autoCountEnabled, setAutoCountEnabled] = useState(false);
  const [autoCountDelaySec, setAutoCountDelaySec] = useState(3);
  const [prefsLoaded, setPrefsLoaded] = useState(false);

  // Load saved preferences & ?focus=1 query param
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<ZikirPrefs>;
        if (parsed.arabicSize === 'md' || parsed.arabicSize === 'lg' || parsed.arabicSize === 'xl') {
          setArabicSize(parsed.arabicSize);
        }
        if (typeof parsed.showLatin === 'boolean') setShowLatin(parsed.showLatin);
        if (typeof parsed.showMeaning === 'boolean') setShowMeaning(parsed.showMeaning);
        if (typeof parsed.autoCountEnabled === 'boolean') setAutoCountEnabled(parsed.autoCountEnabled);
        if (
          typeof parsed.autoCountDelaySec === 'number' &&
          parsed.autoCountDelaySec >= 1 &&
          parsed.autoCountDelaySec <= 15
        ) {
          setAutoCountDelaySec(parsed.autoCountDelaySec);
        }
      }
    } catch {
      // Ignore storage errors
    } finally {
      setPrefsLoaded(true);
    }
  }, []);

  // Persist preferences to localStorage whenever they change
  useEffect(() => {
    if (!prefsLoaded) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ arabicSize, showLatin, showMeaning, autoCountEnabled, autoCountDelaySec })
      );
    } catch {
      // Ignore storage errors
    }
  }, [prefsLoaded, arabicSize, showLatin, showMeaning, autoCountEnabled, autoCountDelaySec]);

  return {
    arabicSize,
    showLatin,
    showMeaning,
    autoCountEnabled,
    autoCountDelaySec,
    prefsLoaded,
    setArabicSize,
    setShowLatin,
    setShowMeaning,
    setAutoCountEnabled,
    setAutoCountDelaySec,
  };
}
