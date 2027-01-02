import { useEffect, useRef, useState } from 'react';

/** Fired after a dashboard value changes in this browser. Cloud sync listens for it. */
export const LOCAL_CHANGE_EVENT = 'baseline:local-change';

export function useLocalStorage<T>(key: string, initial: T | (() => T)) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw !== null) return JSON.parse(raw) as T;
    } catch {
      /* localStorage can be blocked — fall back to the initial value */
    }
    return typeof initial === 'function' ? (initial as () => T)() : initial;
  });
  // Remember the last value this hook saw so the first render does not count
  // as a user change. That keeps sample data from overwriting account data.
  const lastRaw = useRef<string>(JSON.stringify(value));

  useEffect(() => {
    const raw = JSON.stringify(value);
    if (raw === lastRaw.current) return;
    lastRaw.current = raw;
    try {
      window.localStorage.setItem(key, raw);
    } catch {
      /* ignore write errors — the dashboard still works in memory */
    }
    window.dispatchEvent(new CustomEvent(LOCAL_CHANGE_EVENT, { detail: { key, raw } }));
  }, [key, value]);

  return [value, setValue] as const;
}
