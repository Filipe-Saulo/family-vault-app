import { z } from 'zod';

import { msg } from '@/i18n/zod';

export const chargePasswordRequestSchema = z.object({
  password: z
    .string(msg('validation.enterPassword'))
    .min(1, msg('validation.enterPassword'))
    .max(100, msg('validation.passwordTooLong')),
  rememberForSender: z.boolean(),
});

export type ChargePasswordRequestSchema = z.infer<typeof chargePasswordRequestSchema>;
