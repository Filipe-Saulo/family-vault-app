import { getLocales } from 'expo-localization';
import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import { type LanguagePreference, useLanguageStore } from '@/store/languageStore';

import en from './locales/en.json';
import ptBR from './locales/pt-BR.json';

export type AppLanguage = 'pt-BR' | 'en';

/** `system` follows the device: any English variant -> en, everything else -> pt-BR. */
export function resolveLanguage(preference: LanguagePreference): AppLanguage {
  if (preference === 'pt-BR' || preference === 'en') return preference;
  const deviceLanguage = getLocales()[0]?.languageCode ?? 'pt';
  return deviceLanguage.toLowerCase().startsWith('en') ? 'en' : 'pt-BR';
}

const i18n = createInstance();

i18n.use(initReactI18next).init({
  resources: { 'pt-BR': { translation: ptBR }, en: { translation: en } },
  lng: resolveLanguage(useLanguageStore.getState().preference),
  fallbackLng: 'pt-BR',
  interpolation: { escapeValue: false },
  initAsync: false,
});

useLanguageStore.subscribe((state) => {
  const language = resolveLanguage(state.preference);
  if (language !== i18n.language) void i18n.changeLanguage(language);
});

/** Effective app language (`pt-BR` or `en`), also sent as Accept-Language. */
export function getLanguage(): AppLanguage {
  return i18n.language === 'en' ? 'en' : 'pt-BR';
}

/** Locale for Intl formatters. The currency stays BRL in both. */
export function getLocale(): 'pt-BR' | 'en-US' {
  return getLanguage() === 'en' ? 'en-US' : 'pt-BR';
}

/** For code outside React components (schemas, errors, libs). */
export const t = i18n.t.bind(i18n);

export default i18n;
