"use client";

import { useCallback, useEffect, useState } from "react";
import { saveClassLevel } from "./profile";

const KEY = "boardprep.class";
const CLASS_CHANGE_EVENT = "boardprep:classchange";

function readStoredClass(): 10 | 12 {
  if (typeof window === "undefined") return 10;
  try {
    return localStorage.getItem(KEY) === "12" ? 12 : 10;
  } catch {
    return 10;
  }
}

/** The class (10 or 12) the student is studying for. Remembered in this browser and synced across all components. */
export function useClassLevel(
  options: { syncProfile?: boolean } = {}
): [10 | 12, (value: 10 | 12) => void] {
  const [classLevel, setClassLevel] = useState<10 | 12>(10);

  useEffect(() => {
    setClassLevel(readStoredClass());

    const onCustomChange = (e: Event) => {
      const detail = (e as CustomEvent<10 | 12>).detail;
      if (detail === 10 || detail === 12) {
        setClassLevel(detail);
      } else {
        setClassLevel(readStoredClass());
      }
    };

    const onStorageChange = (e: StorageEvent) => {
      if (e.key === KEY || e.key === null) {
        setClassLevel(readStoredClass());
      }
    };

    window.addEventListener(CLASS_CHANGE_EVENT, onCustomChange);
    window.addEventListener("storage", onStorageChange);
    return () => {
      window.removeEventListener(CLASS_CHANGE_EVENT, onCustomChange);
      window.removeEventListener("storage", onStorageChange);
    };
  }, []);

  const update = useCallback((value: 10 | 12) => {
    const next: 10 | 12 = value === 12 ? 12 : 10;
    setClassLevel(next);
    try {
      localStorage.setItem(KEY, String(next));
      window.dispatchEvent(new CustomEvent<10 | 12>(CLASS_CHANGE_EVENT, { detail: next }));
    } catch {
      /* not remembered */
    }
    if (options.syncProfile !== false) {
      void saveClassLevel(next); // also saved to the profile when Supabase is connected
    }
  }, [options.syncProfile]);

  return [classLevel, update];
}