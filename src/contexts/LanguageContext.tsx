import { createContext, useContext, type ReactNode } from 'react';
import { translations, type Lang, type TranslationKey } from '../i18n';

interface LanguageContextValue {
  lang: Lang;
  t: (key: TranslationKey) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

/** French-only translation context. */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const t = (key: TranslationKey): string => translations.fr[key] ?? key;

  return (
    <LanguageContext.Provider value={{ lang: 'fr' as Lang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
