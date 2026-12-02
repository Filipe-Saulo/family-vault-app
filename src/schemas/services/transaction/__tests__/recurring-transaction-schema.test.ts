import { useLanguageStore } from '@/store/languageStore';
import { formatDayRule } from '@/lib/format';
import {
  dayOfDate,
  recurringTransactionRequestSchema,
} from '../recurring-transaction-request-schema';
import { transactionFormSchema } from '../transaction-form-schema';

const base = {
  categoryId: 1,
  transactionTypeId: 2,
  description: 'Aluguel',
  amount: 1500,
  startDate: '2026-12-05',
};

describe('recurringTransactionRequestSchema', () => {
  it('accepts a fixed day from 1 to 31 and a business day from 1 to 20', () => {
    expect(recurringTransactionRequestSchema.safeParse({ ...base, dayRule: 'FixedDay', dayValue: 31 }).success).toBe(true);
    expect(recurringTransactionRequestSchema.safeParse({ ...base, dayRule: 'BusinessDay', dayValue: 20 }).success).toBe(true);
  });

  it('rejects days out of range for each rule', () => {
    expect(recurringTransactionRequestSchema.safeParse({ ...base, dayRule: 'FixedDay', dayValue: 32 }).success).toBe(false);
    expect(recurringTransactionRequestSchema.safeParse({ ...base, dayRule: 'FixedDay', dayValue: 0 }).success).toBe(false);
    expect(recurringTransactionRequestSchema.safeParse({ ...base, dayRule: 'BusinessDay', dayValue: 21 }).success).toBe(false);
    expect(recurringTransactionRequestSchema.safeParse({ ...base, dayRule: 'BusinessDay', dayValue: 1.5 }).success).toBe(false);
  });

  it('rejects an unknown rule and a missing day', () => {
    expect(recurringTransactionRequestSchema.safeParse({ ...base, dayRule: 'Weekly', dayValue: 1 }).success).toBe(false);
    expect(recurringTransactionRequestSchema.safeParse({ ...base, dayRule: 'FixedDay' }).success).toBe(false);
  });

  it('rejects an end date before the start, accepts the same day or none', () => {
    const rule = { ...base, dayRule: 'FixedDay' as const, dayValue: 5 };
    expect(recurringTransactionRequestSchema.safeParse({ ...rule, endDate: '2026-12-04' }).success).toBe(false);
    expect(recurringTransactionRequestSchema.safeParse({ ...rule, endDate: '2026-12-05' }).success).toBe(true);
    expect(recurringTransactionRequestSchema.safeParse(rule).success).toBe(true);
  });
});

describe('transactionFormSchema', () => {
  const form = {
    categoryId: 1,
    transactionTypeId: 2,
    amount: 10,
    transactionDate: '2026-12-05',
    repeatMonthly: false,
    dayRule: 'FixedDay' as const,
  };

  it('ignores the rule while "Repetir todo mês" is off', () => {
    expect(transactionFormSchema.safeParse(form).success).toBe(true);
  });

  it('validates the rule and the end date when it is on', () => {
    expect(transactionFormSchema.safeParse({ ...form, repeatMonthly: true }).success).toBe(false);
    expect(transactionFormSchema.safeParse({ ...form, repeatMonthly: true, dayValue: 5 }).success).toBe(true);
    expect(
      transactionFormSchema.safeParse({ ...form, repeatMonthly: true, dayValue: 5, endDate: '2026-11-30' }).success
    ).toBe(false);
  });
});

describe('dayOfDate', () => {
  it('takes the day of a YYYY-MM-DD date', () => {
    expect(dayOfDate('2026-12-05')).toBe(5);
    expect(dayOfDate('2026-01-31')).toBe(31);
    expect(dayOfDate('')).toBeUndefined();
    expect(dayOfDate(undefined)).toBeUndefined();
  });
});

describe('formatDayRule', () => {
  it('reads the rule in pt-BR', () => {
    useLanguageStore.getState().setPreference('pt-BR');
    expect(formatDayRule('FixedDay', 5)).toBe('todo dia 5');
    expect(formatDayRule('BusinessDay', 5)).toBe('5º dia útil');
  });

  it('reads the rule in English', () => {
    useLanguageStore.getState().setPreference('en');
    expect(formatDayRule('FixedDay', 5)).toBe('every month on day 5');
    expect(formatDayRule('BusinessDay', 5)).toBe('business day #5');
    useLanguageStore.getState().setPreference('pt-BR');
  });
});
