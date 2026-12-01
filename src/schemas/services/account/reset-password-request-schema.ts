import { z } from 'zod';

import { t } from '@/i18n';
import { msg } from '@/i18n/zod';

import { verificationCodeSchema } from './contact-issues';
import { passwordSchema } from './password-schema';

// The phone/e-mail comes from the previous step (route param), not from a form field.
export const resetPasswordRequestSchema = z
  .object({
    code: verificationCodeSchema,
    password: passwordSchema,
    passwordConfirm: z.string().min(1, msg('validation.passwordConfirmRequired')),
  })
  .refine((data) => data.password === data.passwordConfirm, {
    error: () => t('validation.passwordsMismatch'),
    path: ['passwordConfirm'],
  });

export type ResetPasswordRequestSchema = z.infer<typeof resetPasswordRequestSchema>;
