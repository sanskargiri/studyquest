'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import type { Language } from '@/types/database';
import { getTranslation, pickLocalized } from '@/lib/translations';

interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (typeof translationsProxy)['en'];
  pick: (en: string, ne: string) => string;
}

const translationsProxy = {
  en: getTranslation('en'),
  ne: getTranslation('ne'),
};

const LanguageContext = createContext<LanguageContextValue>({
  language: 'en',
  setLanguage: () => {},
  t: translationsProxy.en,
  pick: (en) => en,
});

const STORAGE_KEY = 'studyquest_lang';

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>('en');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'en' || saved === 'ne') {
        setLanguageState(saved);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors
    }
  };

  const value: LanguageContextValue = {
    language,
    setLanguage,
    t: translationsProxy[language],
    pick: (en: string, ne: string) => pickLocalized(language, en, ne),
  };

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}
