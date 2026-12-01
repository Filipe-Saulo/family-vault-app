import { z } from 'zod';

import { msg } from '@/i18n/zod';

export const confirmChargeRequestSchema = z.object({
  description: z
    .string(msg('validation.chargeDescriptionRequired'))
    .trim()
    .min(1, msg('validation.chargeDescriptionRequired'))
    .max(500, msg('validation.chargeDescriptionTooLong')),
  amount: z.number(msg('validation.amountRequired')).positive(msg('validation.amountPositive')),
  dueDate: z.string(msg('validation.dueDateRequired')).min(1, msg('validation.dueDateRequired')),
  categoryId: z.number(msg('validation.categoryRequired')),
});

export type ConfirmChargeRequestSchema = z.infer<typeof confirmChargeRequestSchema>;
