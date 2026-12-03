import { formatCurrency, formatDayRule } from '@/lib/format';
import { formatDateOnlyBR } from '@/lib/month-range';
import { t } from '@/i18n';
import type { CategoryRequestSchema } from '@/schemas/services/category/category-request-schema';
import type { CreateTransactionRequestSchema } from '@/schemas/services/transaction/create-transaction-request-schema';
import type { RecurringTransactionRequestSchema } from '@/schemas/services/transaction/recurring-transaction-request-schema';
import type { CategoryPurpose } from '@/types/entities/category-purpose';
import type { RecurringDayRule } from '@/types/entities/recurring-transaction';
import type { TransactionType } from '@/types/entities/transaction-type';

// The recurrence the user already has that looks like the spoken one (null/absent when none).
export interface ExistingRecurring {
  recurringTransactionId: number;
  description: string;
  amount: number;
  currency: string;
  dayRule: RecurringDayRule;
  dayValue: number;
  startDate: string;
  endDate?: string | null;
  nextOccurrenceDate?: string | null;
}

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
  endDate?: string | null;
  existingRecurring?: ExistingRecurring | null;
}

// YYYY-MM-DD from the local date parts (the API counts the day, not the instant).
export function todayDateOnly(now: Date = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

// Oldest start the API accepts for a recurrence: today minus 12 months (the day is clamped to the shorter month).
export function minRecurringStartDate(now: Date = new Date()): string {
  const lastDay = new Date(now.getFullYear() - 1, now.getMonth() + 1, 0).getDate();
  return todayDateOnly(new Date(now.getFullYear() - 1, now.getMonth(), Math.min(now.getDate(), lastDay)));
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
  userId?: string | null,
  // The dates chosen on the card (they override the item's); no start date, no payload.
  dates: { startDate?: string | null; endDate?: string | null } = { startDate: item.startDate, endDate: item.endDate }
): RecurringTransactionRequestSchema | undefined {
  const transactionTypeId = typeIdOf(item, types);
  if (transactionTypeId === undefined || !item.dayRule || !item.dayValue || !dates.startDate) return undefined;
  return {
    userId: userId ?? undefined,
    categoryId,
    transactionTypeId,
    description: item.description,
    amount: item.amount,
    dayRule: item.dayRule,
    dayValue: item.dayValue,
    startDate: dates.startDate,
    ...(dates.endDate ? { endDate: dates.endDate } : {}),
  };
}

// The card offers "update the existing one" only for a Recurring with an existing match and an existing category.
export function canReplaceExisting(item: InterpretedItem): boolean {
  return item.kind === 'Recurring' && Boolean(item.existingRecurring) && !item.newCategoryName;
}

// Body of POST /recurring-transaction/{id}/replace; no date, no payload.
export interface ReplaceRecurringPayload {
  effectiveDate: string;
  amount: number;
  description?: string;
  dayRule?: RecurringDayRule;
  dayValue?: number;
}

export function itemToReplacePayload(
  item: InterpretedItem,
  effectiveDate?: string | null
): ReplaceRecurringPayload | undefined {
  if (!effectiveDate) return undefined;
  return {
    effectiveDate,
    amount: item.amount,
    ...(item.description ? { description: item.description } : {}),
    ...(item.dayRule && item.dayValue ? { dayRule: item.dayRule, dayValue: item.dayValue } : {}),
  };
}

// YYYY-MM-DD of the day before (local date parts, like todayDateOnly).
export function previousDateOnly(dateOnly: string): string {
  const [year, month, day] = dateOnly.slice(0, 10).split('-').map(Number);
  return todayDateOnly(new Date(year, month - 1, day - 1));
}

// Explains what "update" does, by the chosen effective date.
export function replaceExplanation(
  existing: ExistingRecurring,
  amount: number,
  effectiveDate: string,
  currency: string
): string {
  const value = formatCurrency(amount, currency);
  return effectiveDate > existing.startDate.slice(0, 10)
    ? t('voice.review.replaceEndsOld', {
        end: formatDateOnlyBR(previousDateOnly(effectiveDate)),
        date: formatDateOnlyBR(effectiveDate),
        value,
      })
    : t('voice.review.replaceFixesOld', { name: existing.description, value });
}

// Values the new-transaction form opens with when the user edits a card (no category when it was a new one).
export interface TransactionFormPrefill {
  categoryId?: number;
  transactionTypeId?: number;
  description: string;
  amount: number;
  transactionDate: string;
  endDate?: string;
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
    transactionDate:
      item.kind === 'Recurring' ? (item.startDate ?? '') : item.date || todayDateOnly(),
    endDate: item.kind === 'Recurring' ? (item.endDate ?? undefined) : undefined,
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
      ? [
          formatDayRule(item.dayRule, item.dayValue),
          item.startDate ? t('voice.startsOn', { date: formatDateOnlyBR(item.startDate) }) : '',
          item.endDate ? t('voice.endsOn', { date: formatDateOnlyBR(item.endDate) }) : '',
        ]
          .filter(Boolean)
          .join(' · ')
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
