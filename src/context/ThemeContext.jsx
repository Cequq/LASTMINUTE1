import { createContext, useContext, useEffect, useState } from 'react';

// Горим: 'light' | 'dark' | 'system'. Сонголтыг хөтөчид хадгална (хадгалах боломжгүй бол системийнхийг дагана).
const ThemeContext = createContext(null);
const KEY = 'lm.theme';

// Анхдагч горим: бараан (Skyline загвар)
const readSaved = () => { try { return localStorage.getItem(KEY) || 'dark'; } catch { return 'dark'; } };
const systemDark = () => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;

export function ThemeProvider({ children }) {
  const [mode, setMode] = useState(readSaved);
  const [isDark, setIsDark] = useState(() => (readSaved() === 'system' ? systemDark() : readSaved() === 'dark'));

  useEffect(() => {
    const apply = () => {
      const dark = mode === 'system' ? systemDark() : mode === 'dark';
      setIsDark(dark);
      document.documentElement.classList.toggle('dark', dark);
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0a0a0a' : '#f3f2ef');
    };
    apply();
    try { localStorage.setItem(KEY, mode); } catch { /* хадгалах боломжгүй орчин */ }
    // Системийн горим өөрчлөгдвөл дагана
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (mode !== 'system' || !mq) return undefined;
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [mode]);

  return <ThemeContext.Provider value={{ mode, setMode, isDark }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme нь ThemeProvider дотор ашиглагдана');
  return ctx;
}

// Recharts зэрэг SVG-д ашиглах өнгө
export function useChartColors() {
  const { isDark } = useTheme();
  return isDark
    ? { grid: '#262626', axis: '#6f6e6a', axisStrong: '#aaa8a2', brand: '#e3343b', cursor: '#1b1b1a', tooltip: { background: '#121212', border: '1px solid #262626', borderRadius: 4, fontSize: 12, color: '#f2f2f0' } }
    : { grid: '#d3d2cc', axis: '#8a8984', axisStrong: '#484846', brand: '#d3262e', cursor: '#e5e4df', tooltip: { background: '#f8f7f4', border: '1px solid #d3d2cc', borderRadius: 4, fontSize: 12, color: '#0c0c0c' } };
}
