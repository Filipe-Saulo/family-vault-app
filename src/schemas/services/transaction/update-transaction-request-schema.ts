import { z } from 'zod';

import { msg } from '@/i18n/zod';

export const updateTransactionRequestSchema = z.object({
  categoryId: z.number(msg('validation.categoryRequired')),
  transactionTypeId: z.number(msg('validation.typeRequired')),
  description: z.string().optional(),
  amount: z.number(msg('validation.amountRequired')).positive(msg('validation.amountPositive')),
  transactionDate: z.string().min(1, msg('validation.dateRequired')),
});

export type UpdateTransactionRequestSchema = z.infer<typeof updateTransactionRequestSchema>;
