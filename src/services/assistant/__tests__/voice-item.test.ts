import {
  itemCardText,
  itemToCategoryPayload,
  itemToFormPrefill,
  itemToRecurringPayload,
  itemToTransactionPayload,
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
      dayRule: 'BusinessDay',
      dayValue: 5,
    });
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
});
