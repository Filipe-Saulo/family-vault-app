import { z } from 'zod';

import { msg } from '@/i18n/zod';

import { confirmChargeBaseSchema } from './confirm-charge-request-schema';

export const manualChargeRequestSchema = confirmChargeBaseSchema.extend({
  categoryId: z.number(msg('validation.categoryRequired')),
  issuer: z.string().optional(),
});

export type ManualChargeRequestSchema = z.infer<typeof manualChargeRequestSchema>;
