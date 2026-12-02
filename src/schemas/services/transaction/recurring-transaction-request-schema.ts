import { z } from 'zod';

import { msg } from '@/i18n/zod';

export const DAY_RULES = ['FixedDay', 'BusinessDay'] as const;

// FixedDay 1-31 (short months use the last day), BusinessDay 1-20.
export function maxDayValue(dayRule: (typeof DAY_RULES)[number]): number {
  return dayRule === 'FixedDay' ? 31 : 20;
}

// Default FixedDay value: the day of the chosen YYYY-MM-DD date (empty when there is no valid date).
export function dayOfDate(dateOnly: string | undefined): number | undefined {
  const day = Number(dateOnly?.slice(8, 10));
  return Number.isInteger(day) && day >= 1 && day <= 31 ? day : undefined;
}

// Shared by the API payload and the transaction form (when "Repetir todo mês" is on).
export function refineRecurrence(
  value: { dayRule: (typeof DAY_RULES)[number]; dayValue?: number; startDate: string; endDate?: string },
  ctx: z.RefinementCtx
) {
  const max = maxDayValue(value.dayRule);
  if (!Number.isInteger(value.dayValue) || value.dayValue! < 1 || value.dayValue! > max) {
    ctx.addIssue({
      code: 'custom',
      path: ['dayValue'],
      message: value.dayRule === 'FixedDay' ? msg('validation.dayFixedRange').error() : msg('validation.dayBusinessRange').error(),
    });
  }
  // YYYY-MM-DD compares correctly as a string.
  if (value.endDate && value.startDate && value.endDate < value.startDate) {
    ctx.addIssue({ code: 'custom', path: ['endDate'], message: msg('validation.endBeforeStart').error() });
  }
}

export const recurringTransactionRequestSchema = z
  .object({
    userId: z.string().optional(),
    categoryId: z.number(msg('validation.categoryRequired')),
    transactionTypeId: z.number(msg('validation.typeRequired')),
    description: z.string().max(500).optional(),
    amount: z.number(msg('validation.amountRequired')).positive(msg('validation.amountPositive')),
    dayRule: z.enum(DAY_RULES),
    dayValue: z.number(msg('validation.dayRequired')),
    startDate: z.string().min(1, msg('validation.dateRequired')),
    endDate: z.string().optional(),
  })
  .superRefine(refineRecurrence);

export type RecurringTransactionRequestSchema = z.infer<typeof recurringTransactionRequestSchema>;
