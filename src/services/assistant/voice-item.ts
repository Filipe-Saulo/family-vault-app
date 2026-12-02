import { formatCurrency, formatDayRule } from '@/lib/format';
import { formatDateOnlyBR } from '@/lib/month-range';
import { t } from '@/i18n';
import type { CategoryRequestSchema } from '@/schemas/services/category/category-request-schema';
import type { CreateTransactionRequestSchema } from '@/schemas/services/transaction/create-transaction-request-schema';
import type { RecurringTransactionRequestSchema } from '@/schemas/services/transaction/recurring-transaction-request-schema';
import type { CategoryPurpose } from '@/types/entities/category-purpose';
import type { RecurringDayRule } from '@/types/entities/recurring-transaction';
import type { TransactionType } from '@/types/entities/transaction-type';

// One proposal of POST /assistant/interpret (the API writes nothing; the user confirms each card).
export interface InterpretedItem {
  kind: 'Transaction' | 'Recurring';
  // 1 expense, 2 income (same codes as the purpose / transaction type).
  transactionTypeCode: number;
  amount: number;
  originalAmount?: number | null;
  originalCurrency?: string | null;
  description: string;
  categoryId?: number | null;
  newCategoryName?: string | null;
  date?: string | null;
  dayRule?: RecurringDayRule | null;
  dayValue?: number | null;
  startDate?: string | null;
}

// YYYY-MM-DD from the local date parts (the API counts the day, not the instant).
export function todayDateOnly(now: Date = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

// Personal category to create for a "new category" proposal; the purpose is the one whose code matches the type.
export function itemToCategoryPayload(
  item: InterpretedItem,
  purposes: CategoryPurpose[]
): CategoryRequestSchema | undefined {
  const name = item.newCategoryName?.trim();
  const purpose = purposes.find((p) => p.code === item.transactionTypeCode);
  if (!name || !purpose) return undefined;
  return { description: name, categoryPurposeId: purpose.categoryPurposeId };
}

function typeIdOf(item: InterpretedItem, types: TransactionType[]): number | undefined {
  return types.find((type) => type.code === item.transactionTypeCode)?.transactionTypeId;
}

export function itemToTransactionPayload(
  item: InterpretedItem,
  categoryId: number,
  types: TransactionType[],
  userId?: string | null
): CreateTransactionRequestSchema | undefined {
  const transactionTypeId = typeIdOf(item, types);
  if (transactionTypeId === undefined) return undefined;
  return {
    userId: userId ?? undefined,
    categoryId,
    transactionTypeId,
    description: item.description,
    amount: item.amount,
    transactionDate: item.date || todayDateOnly(),
  };
}

export function itemToRecurringPayload(
  item: InterpretedItem,
  categoryId: number,
  types: TransactionType[],
  userId?: string | null
): RecurringTransactionRequestSchema | undefined {
  const transactionTypeId = typeIdOf(item, types);
  if (transactionTypeId === undefined || !item.dayRule || !item.dayValue) return undefined;
  return {
    userId: userId ?? undefined,
    categoryId,
    transactionTypeId,
    description: item.description,
    amount: item.amount,
    dayRule: item.dayRule,
    dayValue: item.dayValue,
    startDate: item.startDate || todayDateOnly(),
  };
}

// Values the new-transaction form opens with when the user edits a card (no category when it was a new one).
export interface TransactionFormPrefill {
  categoryId?: number;
  transactionTypeId?: number;
  description: string;
  amount: number;
  transactionDate: string;
  dayRule?: RecurringDayRule;
  dayValue?: number;
}

export function itemToFormPrefill(
  item: InterpretedItem,
  types: TransactionType[],
  categoryId?: number | null
): TransactionFormPrefill {
  return {
    categoryId: categoryId ?? item.categoryId ?? undefined,
    transactionTypeId: typeIdOf(item, types),
    description: item.description,
    amount: item.amount,
    transactionDate: (item.kind === 'Recurring' ? item.startDate : item.date) || todayDateOnly(),
    dayRule: item.kind === 'Recurring' ? (item.dayRule ?? undefined) : undefined,
    dayValue: item.kind === 'Recurring' ? (item.dayValue ?? undefined) : undefined,
  };
}

export interface VoiceCardText {
  typeLabel: string;
  amount: string;
  // "≈ convertido de US$ 20,00" when the speech named another currency.
  converted?: string;
  description: string;
  category: string;
  // The date, or the day rule ("todo dia 5") for a recurrence.
  when: string;
}

export function itemCardText(item: InterpretedItem, currency: string, categoryName?: string | null): VoiceCardText {
  const hasOriginal = item.originalAmount != null && Boolean(item.originalCurrency);
  const category = item.newCategoryName
    ? t('voice.newCategory', { name: item.newCategoryName })
    : categoryName || t('voice.noCategory');
  const when =
    item.kind === 'Recurring' && item.dayRule && item.dayValue
      ? `${formatDayRule(item.dayRule, item.dayValue)} · ${t('voice.startsOn', {
          date: formatDateOnlyBR(item.startDate || todayDateOnly()),
        })}`
      : formatDateOnlyBR(item.date || todayDateOnly());

  return {
    typeLabel: t(`kind.${item.transactionTypeCode}`),
    amount: formatCurrency(item.amount, currency),
    converted: hasOriginal
      ? t('voice.convertedFrom', { amount: formatCurrency(item.originalAmount as number, item.originalCurrency) })
      : undefined,
    description: item.description,
    category,
    when,
  };
}
