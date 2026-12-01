import { getLanguage, getLocale, resolveLanguage, t } from '@/i18n';
import en from '@/i18n/locales/en.json';
import ptBR from '@/i18n/locales/pt-BR.json';
import { formatCurrency } from '@/lib/format';
import { useLanguageStore } from '@/store/languageStore';

function flatKeys(value: unknown, prefix = ''): string[] {
  if (typeof value !== 'object' || value === null) return [prefix];
  return Object.entries(value).flatMap(([key, child]) => flatKeys(child, prefix ? `${prefix}.${key}` : key));
}

describe('i18n', () => {
  afterEach(() => useLanguageStore.getState().setPreference('system'));

  it('has the same keys in pt-BR and en', () => {
    expect(flatKeys(en).sort()).toEqual(flatKeys(ptBR).sort());
  });

  it('follows the device language on "system" (mocked as Portuguese)', () => {
    expect(resolveLanguage('system')).toBe('pt-BR');
    expect(getLanguage()).toBe('pt-BR');
  });

  it('switches language right away and keeps the currency in BRL', () => {
    useLanguageStore.getState().setPreference('en');
    expect(getLanguage()).toBe('en');
    expect(getLocale()).toBe('en-US');
    expect(t('tabs.home')).toBe('Home');
    expect(formatCurrency(79.9)).toBe('R$79.90');

    useLanguageStore.getState().setPreference('pt-BR');
    expect(t('tabs.home')).toBe('Início');
    expect(formatCurrency(79.9).replace(/\s/g, ' ')).toBe('R$ 79,90');
  });
});
