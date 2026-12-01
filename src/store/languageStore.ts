import { create } from 'zustand';

import { appStorage } from '@/lib/mmkv/mmkv-instance';

export type LanguagePreference = 'system' | 'pt-BR' | 'en';

const LANGUAGE_STORAGE_KEY = 'language';

export function readLanguagePreference(): LanguagePreference {
  const saved = appStorage.getString(LANGUAGE_STORAGE_KEY);
  return saved === 'pt-BR' || saved === 'en' ? saved : 'system';
}

interface LanguageState {
  preference: LanguagePreference;
  setPreference: (preference: LanguagePreference) => void;
}

// Saved in appStorage like the theme; `system` (default) follows the device language.
export const useLanguageStore = create<LanguageState>((set) => ({
  preference: readLanguagePreference(),
  setPreference: (preference) => {
    appStorage.set(LANGUAGE_STORAGE_KEY, preference);
    set({ preference });
  },
}));
