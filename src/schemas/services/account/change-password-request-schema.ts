import { z } from 'zod';

import { t } from '@/i18n';
import { msg } from '@/i18n/zod';

import { passwordSchema } from './password-schema';

export const changePasswordRequestSchema = z
  .object({
    currentPassword: z.string().min(1, msg('validation.currentPasswordRequired')),
    password: passwordSchema,
    passwordConfirm: z.string().min(1, msg('validation.passwordConfirmRequired')),
  })
  .refine((data) => data.password === data.passwordConfirm, {
    error: () => t('validation.passwordsMismatch'),
    path: ['passwordConfirm'],
  });

export type ChangePasswordRequestSchema = z.infer<typeof changePasswordRequestSchema>;
