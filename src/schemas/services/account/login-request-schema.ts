import { z } from 'zod';

import { t } from '@/i18n';
import { msg } from '@/i18n/zod';

export const loginRequestSchema = z
  .object({
    method: z.enum(['email', 'phone']),
    email: z.string().optional(),
    phone: z.string().optional(),
    password: z.string().min(1, msg('validation.passwordRequired')),
  })
  .superRefine((data, ctx) => {
    if (data.method === 'email') {
      if (!data.email) {
        ctx.addIssue({ code: 'custom', path: ['email'], message: t('validation.emailRequired') });
      } else if (!z.string().email().safeParse(data.email).success) {
        ctx.addIssue({ code: 'custom', path: ['email'], message: t('validation.emailInvalid') });
      }
    } else if (!data.phone) {
      ctx.addIssue({ code: 'custom', path: ['phone'], message: t('validation.phoneRequired') });
    }
  });

export type LoginRequestSchema = z.infer<typeof loginRequestSchema>;
