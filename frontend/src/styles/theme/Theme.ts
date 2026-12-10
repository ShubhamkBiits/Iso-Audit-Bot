// import { useSyncExternalStore } from 'react';

// export type Theme = 'light' | 'dark';

// const KEY = 'iso_audit_theme';

// function initial(): Theme {
//   try {
//     const saved = localStorage.getItem(KEY);
//     if (saved === 'light' || saved === 'dark') return saved;
//   } catch {
//     // storage unavailable: fall through to the default
//   }
//   return 'light'; // Navy & Teal light theme is the default
// }

// let current: Theme = initial();
// const listeners = new Set<() => void>();

// function apply(theme: Theme) {
//   document.documentElement.setAttribute('data-theme', theme);
//   document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0a1626' : '#0b1f3a');
// }
// apply(current); // runs once when this file is first imported

// export function setTheme(theme: Theme) {
//   current = theme;
//   try {
//     localStorage.setItem(KEY, theme);
//   } catch {
//     // ignore: the theme still changes for this session
//   }
//   apply(theme);
//   listeners.forEach((l) => l());
// }

// export const toggleTheme = () => setTheme(current === 'dark' ? 'light' : 'dark');

// function subscribe(listener: () => void) {
//   listeners.add(listener);
//   return () => {
//     listeners.delete(listener);
//   };
// }

// export function useTheme() {
//   const theme = useSyncExternalStore(subscribe, () => current);
//   return { theme, setTheme, toggleTheme };
// }