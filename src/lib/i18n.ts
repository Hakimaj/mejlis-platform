import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import am from '@/locales/am.json';
import en from '@/locales/en.json';
import { safeJsonParse } from '@/lib/utils';
import type { AppLocale } from '@/types';

function getPersistedLanguage(): AppLocale {
  try {
    const raw = safeJsonParse<{ state?: { language?: string } }>(
      localStorage.getItem('majlis-ui'),
      {},
    );
    return raw.state?.language === 'en' ? 'en' : 'am';
  } catch {
    return 'am';
  }
}

export const defaultNS = 'translation';

void i18n.use(initReactI18next).init({
  resources: {
    am: { translation: am },
    en: { translation: en },
  },
  lng: getPersistedLanguage(),
  fallbackLng: 'en',
  supportedLngs: ['am', 'en'],
  defaultNS,
  interpolation: { escapeValue: false },
  react: { useSuspense: false },
});

i18n.on('languageChanged', (language) => {
  document.documentElement.lang = language;
});

if (typeof document !== 'undefined') {
  document.documentElement.lang = i18n.language;
}

export default i18n;
