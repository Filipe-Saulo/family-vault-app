import { z } from 'zod';

import { msg } from '@/i18n/zod';

export const confirmChargeBaseSchema = z.object({
  description: z
    .string(msg('validation.chargeDescriptionRequired'))
    .trim()
    .min(1, msg('validation.chargeDescriptionRequired'))
    .max(500, msg('validation.chargeDescriptionTooLong')),
  amount: z.number(msg('validation.amountRequired')).positive(msg('validation.amountPositive')),
  dueDate: z.string(msg('validation.dueDateRequired')).min(1, msg('validation.dueDateRequired')),
});

/** Exactly one of `categoryId` (existing category) or `newCategoryName` (the API creates it on confirm). */
export const confirmChargeRequestSchema = confirmChargeBaseSchema
  .extend({
    categoryId: z.number(msg('validation.categoryRequired')).optional(),
    newCategoryName: z.string().trim().min(1).max(255).optional(),
    // Currency of `amount` (the user's when converted, else the bill's); absent on older flows.
    currency: z.string().length(3).optional(),
  })
  .refine((value) => (value.categoryId != null) !== (value.newCategoryName != null), {
    ...msg('validation.categoryRequired'),
    path: ['categoryId'],
  });

export type ConfirmChargeRequestSchema = z.infer<typeof confirmChargeRequestSchema>;
