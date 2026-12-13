import { useEffect, useState, useRef } from 'react';
export function useStored(key, fallback) {
  const [value, set] = useState(() => {
    try {
      return localStorage.getItem(key) || fallback;
    } catch {
      return fallback;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* private browsing */
    }
  }, [key, value]);
  return [value, set];
}
export function useDebounce(value) {
  const [v, set] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => set(value), 400);
    return () => clearTimeout(id);
  }, [value]);
  return v;
}
export function useDocumentTitle(title) {
  useEffect(() => {
    document.title =
      title + ' · ' + (document.documentElement.lang === 'ar' ? 'فيلم الليلة' : 'Tonight’s Film');
  }, [title]);
}
export function useClipboard(fail) {
  const [copied, set] = useState('');
  const timer = useRef();
  useEffect(() => () => clearTimeout(timer.current), []);
  return [
    copied,
    async (text, type) => {
      try {
        await navigator.clipboard.writeText(text);
        set(type);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => set(''), 2500);
      } catch {
        fail();
      }
    },
  ];
}
