import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type ColorIdentity = 'graphite' | 'emerald';
export type Theme = 'light' | 'dark' | 'system';

interface ThemeContextValue {
  colorIdentity: ColorIdentity;
  theme: Theme;
  resolvedTheme: 'light' | 'dark';
  setColorIdentity: (id: ColorIdentity) => void;
  setTheme: (t: Theme) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const COLOR_STORAGE_KEY = 'mc-color-identity';
const THEME_STORAGE_KEY = 'mc-theme';

function getStoredColorIdentity(): ColorIdentity {
  try {
    const t = localStorage.getItem(COLOR_STORAGE_KEY);
    if (t === 'graphite' || t === 'emerald') return t;
  } catch {
    /* ignore */
  }
  return 'graphite'; // Default: Graphite & Champagne
}

function getStoredTheme(): Theme {
  try {
    const t = localStorage.getItem(THEME_STORAGE_KEY);
    if (t === 'light' || t === 'dark' || t === 'system') return t;
  } catch {
    /* ignore */
  }
  return 'system';
}

function getSystemTheme(): 'light' | 'dark' {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

/**
 * Apply theme attributes synchronously before first paint.
 * Called from the inline script in index.html to prevent flash.
 */
export function applyThemeBeforePaint(): void {
  if (typeof document === 'undefined') return;
  const el = document.documentElement;

  try {
    const colorIdentity = localStorage.getItem(COLOR_STORAGE_KEY);
    if (colorIdentity === 'graphite' || colorIdentity === 'emerald') {
      el.dataset.colorIdentity = colorIdentity;
    } else {
      el.dataset.colorIdentity = 'graphite';
    }
  } catch {
    el.dataset.colorIdentity = 'graphite';
  }

  try {
    const theme = localStorage.getItem(THEME_STORAGE_KEY);
    const wantsDark =
      theme === 'dark' ||
      ((theme === 'system' || !theme) && window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (wantsDark) {
      el.classList.add('dark');
      el.style.colorScheme = 'dark';
    } else {
      el.classList.remove('dark');
      el.style.colorScheme = 'light';
    }
  } catch {
    el.style.colorScheme = 'light';
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [colorIdentity, setColorIdentityState] = useState<ColorIdentity>(getStoredColorIdentity);
  const [theme, setThemeState] = useState<Theme>(getStoredTheme);
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>(() =>
    getStoredTheme() === 'dark' ? 'dark' : getStoredTheme() === 'light' ? 'light' : getSystemTheme(),
  );

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const resolved = theme === 'system' ? (media.matches ? 'dark' : 'light') : theme;
      setResolvedTheme(resolved);
      document.documentElement.classList.toggle('dark', resolved === 'dark');
      document.documentElement.style.colorScheme = resolved;
      document.documentElement.dataset.colorIdentity = colorIdentity;
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme, colorIdentity]);

  const setColorIdentity = (id: ColorIdentity) => {
    setColorIdentityState(id);
    try {
      localStorage.setItem(COLOR_STORAGE_KEY, id);
    } catch {
      /* ignore */
    }
  };

  const setTheme = (t: Theme) => {
    setThemeState(t);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, t);
    } catch {
      /* ignore */
    }
  };

  return (
    <ThemeContext.Provider value={{ colorIdentity, theme, resolvedTheme, setColorIdentity, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}