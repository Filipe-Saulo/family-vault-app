import {
  canReplaceExisting,
  itemCardText,
  itemToCategoryPayload,
  itemToFormPrefill,
  itemToRecurringPayload,
  itemToReplacePayload,
  previousDateOnly,
  replaceExplanation,
  itemToTransactionPayload,
  minRecurringStartDate,
  todayDateOnly,
  type InterpretedItem,
} from '../voice-item';
import type { CategoryPurpose } from '@/types/entities/category-purpose';
import type { TransactionType } from '@/types/entities/transaction-type';

const types = [
  { transactionTypeId: 10, code: 1 },
  { transactionTypeId: 20, code: 2 },
] as TransactionType[];
const purposes = [
  { categoryPurposeId: 7, code: 1 },
  { categoryPurposeId: 8, code: 2 },
] as CategoryPurpose[];

const expense: InterpretedItem = {
  kind: 'Transaction',
  transactionTypeCode: 1,
  amount: 50,
  description: 'Mercado',
  categoryId: 3,
  date: '2026-12-01',
};

const salary: InterpretedItem = {
  kind: 'Recurring',
  transactionTypeCode: 2,
  amount: 5000,
  description: 'Salário',
  newCategoryName: 'Salário',
  dayRule: 'BusinessDay',
  dayValue: 5,
  startDate: '2026-12-05',
};

describe('itemToTransactionPayload', () => {
  it('maps the type code to the type id and keeps the item date', () => {
    expect(itemToTransactionPayload(expense, 3, types, 'u1')).toEqual({
      userId: 'u1',
      categoryId: 3,
      transactionTypeId: 10,
      description: 'Mercado',
      amount: 50,
      transactionDate: '2026-12-01',
    });
  });

  it('falls back to today without a date and is undefined for an unknown type', () => {
    expect(itemToTransactionPayload({ ...expense, date: null }, 3, types)?.transactionDate).toBe(todayDateOnly());
    expect(itemToTransactionPayload({ ...expense, transactionTypeCode: 9 }, 3, types)).toBeUndefined();
  });
});

describe('itemToRecurringPayload', () => {
  it('maps the rule, the day and the start date', () => {
    expect(itemToRecurringPayload(salary, 4, types, 'u1')).toEqual({
      userId: 'u1',
      categoryId: 4,
      transactionTypeId: 20,
      description: 'Salário',
      amount: 5000,
      dayRule: 'BusinessDay',
      dayValue: 5,
      startDate: '2026-12-05',
    });
  });

  it('sends the dates chosen on the card and the end date only when there is one', () => {
    const withEnd = itemToRecurringPayload(salary, 4, types, 'u1', { startDate: '2026-06-05', endDate: '2027-01-05' });
    expect(withEnd?.startDate).toBe('2026-06-05');
    expect(withEnd?.endDate).toBe('2027-01-05');
    expect(itemToRecurringPayload(salary, 4, types, 'u1', { startDate: '2026-06-05' })).not.toHaveProperty('endDate');
  });

  it('has no payload without a start date (no default to today)', () => {
    expect(itemToRecurringPayload({ ...salary, startDate: null }, 4, types)).toBeUndefined();
    expect(itemToRecurringPayload(salary, 4, types, 'u1', { startDate: undefined })).toBeUndefined();
  });

  it('needs the rule and the day', () => {
    expect(itemToRecurringPayload({ ...salary, dayValue: null }, 4, types)).toBeUndefined();
    expect(itemToRecurringPayload({ ...salary, dayRule: null }, 4, types)).toBeUndefined();
  });
});

describe('itemToCategoryPayload', () => {
  it('creates the personal category with the purpose of the item type', () => {
    expect(itemToCategoryPayload(salary, purposes)).toEqual({ description: 'Salário', categoryPurposeId: 8 });
    expect(itemToCategoryPayload({ ...salary, transactionTypeCode: 1, newCategoryName: ' Pets ' }, purposes)).toEqual({
      description: 'Pets',
      categoryPurposeId: 7,
    });
  });

  it('is undefined without a new name or without a matching purpose', () => {
    expect(itemToCategoryPayload(expense, purposes)).toBeUndefined();
    expect(itemToCategoryPayload(salary, [])).toBeUndefined();
  });
});

describe('itemToFormPrefill', () => {
  it('carries a recurrence start date and day rule', () => {
    expect(itemToFormPrefill(salary, types)).toEqual({
      categoryId: undefined,
      transactionTypeId: 20,
      description: 'Salário',
      amount: 5000,
      transactionDate: '2026-12-05',
      endDate: undefined,
      dayRule: 'BusinessDay',
      dayValue: 5,
    });
  });

  it('leaves the start empty without one and carries the end date', () => {
    const prefill = itemToFormPrefill({ ...salary, startDate: null, endDate: '2027-01-05' }, types);
    expect(prefill.transactionDate).toBe('');
    expect(prefill.endDate).toBe('2027-01-05');
  });
});

describe('minRecurringStartDate', () => {
  it('is today minus 12 months, clamped to the shorter month', () => {
    expect(minRecurringStartDate(new Date(2026, 11, 3))).toBe('2025-12-03');
    expect(minRecurringStartDate(new Date(2028, 1, 29))).toBe('2027-02-28');
  });
});

describe('itemCardText', () => {
  it('shows type, amount, category and date of a transaction', () => {
    const text = itemCardText(expense, 'BRL', 'Mercado');
    expect(text.typeLabel).toBe('Despesa');
    expect(text.amount).toContain('50,00');
    expect(text.category).toBe('Mercado');
    expect(text.when).toBe('01/12/2026');
    expect(text.converted).toBeUndefined();
  });

  it('shows the converted-from line when the speech named another currency', () => {
    const text = itemCardText({ ...expense, amount: 100, originalAmount: 20, originalCurrency: 'USD' }, 'BRL', 'X');
    expect(text.converted).toContain('≈ convertido de');
    expect(text.converted).toContain('20,00');
  });

  it('shows "Nova categoria" and the day rule of a recurrence', () => {
    const text = itemCardText(salary, 'BRL');
    expect(text.category).toBe('Nova categoria: Salário');
    expect(text.when).toContain('5º dia útil');
    expect(itemCardText({ ...salary, dayRule: 'FixedDay', dayValue: 5 }, 'BRL').when).toContain('todo dia 5');
  });

  it('shows the start only when there is one, and the end when there is one', () => {
    expect(itemCardText(salary, 'BRL').when).toContain('05/12/2026');
    const open = itemCardText({ ...salary, startDate: null }, 'BRL').when;
    expect(open).not.toContain('2026');
    expect(itemCardText({ ...salary, endDate: '2027-01-05' }, 'BRL').when).toContain('05/01/2027');
  });
});

describe('replace existing recurrence', () => {
  const existing = {
    recurringTransactionId: 4,
    description: 'Salário',
    amount: 4000,
    currency: 'BRL',
    dayRule: 'BusinessDay' as const,
    dayValue: 5,
    startDate: '2026-06-05',
  };
  const update: InterpretedItem = { ...salary, newCategoryName: null, categoryId: 3, existingRecurring: existing };

  it('only offers the choice with an existing match and no new category', () => {
    expect(canReplaceExisting(update)).toBe(true);
    expect(canReplaceExisting({ ...update, existingRecurring: null })).toBe(false);
    expect(canReplaceExisting({ ...update, newCategoryName: 'X' })).toBe(false);
    expect(canReplaceExisting({ ...update, kind: 'Transaction' })).toBe(false);
  });

  it('builds the replace payload and needs a date', () => {
    expect(itemToReplacePayload(update, '2026-12-01')).toEqual({
      effectiveDate: '2026-12-01',
      amount: 5000,
      description: 'Salário',
      dayRule: 'BusinessDay',
      dayValue: 5,
    });
    expect(itemToReplacePayload(update, undefined)).toBeUndefined();
  });

  it('gets the eve across month and year limits', () => {
    expect(previousDateOnly('2026-12-01')).toBe('2026-11-30');
    expect(previousDateOnly('2027-01-01')).toBe('2026-12-31');
  });

  it('explains the end of the old one or the fix by the date', () => {
    expect(replaceExplanation(existing, 5000, '2026-12-01', 'BRL')).toContain('30/11/2026');
    expect(replaceExplanation(existing, 5000, '2026-06-05', 'BRL')).toContain('Salário');
  });
});
