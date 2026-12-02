import { getLocale, t } from '@/i18n';

export const DEFAULT_CURRENCY = 'BRL';

const currencyFormatters = new Map<string, Intl.NumberFormat>();

function getCurrencyFormatter(currency: string) {
  const locale = getLocale();
  const key = `${locale}|${currency}`;
  let formatter = currencyFormatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, { style: 'currency', currency });
    currencyFormatters.set(key, formatter);
  }
  return formatter;
}

// Number layout follows the app language; the currency symbol/decimals follow the currency (R$ 79,90 / ¥80).
// A missing currency (older API) means BRL.
export function formatCurrency(value: number, currency: string | null | undefined = DEFAULT_CURRENCY): string {
  return getCurrencyFormatter(currency || DEFAULT_CURRENCY).format(value);
}

// Decimal places of the currency, from Intl (JPY 0, the others 2).
export function currencyDecimals(currency: string | null | undefined = DEFAULT_CURRENCY): number {
  return getCurrencyFormatter(currency || DEFAULT_CURRENCY).resolvedOptions().maximumFractionDigits ?? 2;
}

// Amount typed digit by digit in a currency field: the digits fill the decimals from the right (JPY has none).
export function parseCurrencyInput(text: string, currency: string | null | undefined = DEFAULT_CURRENCY): number {
  const digits = text.replace(/\D/g, '');
  return digits ? Number(digits) / 10 ** currencyDecimals(currency) : 0;
}

// "R$ 0,00" / "¥0": the empty-field hint of a currency field.
export function currencyPlaceholder(currency: string | null | undefined = DEFAULT_CURRENCY): string {
  return formatCurrency(0, currency);
}

// "todo dia 5" / "5º dia útil" (every month on day 5 / 5th business day), in the current language.
export function formatDayRule(dayRule: 'FixedDay' | 'BusinessDay', dayValue: number): string {
  return t(dayRule === 'FixedDay' ? 'recurring.ruleFixedDay' : 'recurring.ruleBusinessDay', { day: dayValue });
}
