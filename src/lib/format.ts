import { getLocale } from '@/i18n';

const currencyFormatters = new Map<string, Intl.NumberFormat>();

// Number layout follows the app language; the currency is always BRL (R$ 79,90 / R$79.90).
export function formatCurrency(value: number): string {
  const locale = getLocale();
  let formatter = currencyFormatters.get(locale);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, { style: 'currency', currency: 'BRL' });
    currencyFormatters.set(locale, formatter);
  }
  return formatter.format(value);
}
