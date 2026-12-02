import { useLanguageStore } from '@/store/languageStore';
import { currencyDecimals, formatCurrency, parseCurrencyInput } from '../format';

const norm = (text: string) => text.replace(/\s/g, ' ');

describe('formatCurrency', () => {
  beforeEach(() => useLanguageStore.getState().setPreference('pt-BR'));

  it('formats each currency with its own symbol', () => {
    expect(norm(formatCurrency(110.4, 'BRL'))).toBe('R$ 110,40');
    expect(norm(formatCurrency(20, 'USD'))).toContain('US$');
    expect(norm(formatCurrency(20, 'USD'))).toContain('20,00');
    expect(formatCurrency(20, 'EUR')).toContain('€');
  });

  it('JPY has no decimal places', () => {
    expect(formatCurrency(1500, 'JPY')).not.toMatch(/[.,]\d{2}$/);
    expect(currencyDecimals('JPY')).toBe(0);
    expect(currencyDecimals('USD')).toBe(2);
    expect(parseCurrencyInput('1500', 'JPY')).toBe(1500);
    expect(parseCurrencyInput('1550', 'BRL')).toBe(15.5);
  });

  it('missing currency means BRL', () => {
    expect(formatCurrency(79.9)).toBe(formatCurrency(79.9, 'BRL'));
    expect(formatCurrency(79.9, undefined)).toBe(formatCurrency(79.9, 'BRL'));
    expect(formatCurrency(79.9, null)).toBe(formatCurrency(79.9, 'BRL'));
  });

  it('follows the app language for the layout', () => {
    useLanguageStore.getState().setPreference('en');
    expect(formatCurrency(1234.5, 'USD')).toBe('$1,234.50');
  });
});
