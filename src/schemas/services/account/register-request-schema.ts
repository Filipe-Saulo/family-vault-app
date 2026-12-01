import { z } from 'zod';

import { t } from '@/i18n';
import { msg } from '@/i18n/zod';

import { addContactIssues, verificationCodeSchema, verificationMethodSchema } from './contact-issues';
import { passwordSchema } from './password-schema';

export const registerRequestSchema = z
  .object({
    firstName: z.string().min(1, msg('validation.firstNameRequired')).max(30, msg('validation.firstNameTooLong')),
    lastName: z.string().min(1, msg('validation.lastNameRequired')).max(70, msg('validation.lastNameTooLong')),
    age: z.number(msg('validation.ageRequired')).int().min(0, msg('validation.ageInvalid')).max(150, msg('validation.ageInvalid')),
    method: verificationMethodSchema,
    phoneNumber: z.string().optional(),
    email: z.string().optional(),
    password: passwordSchema,
    passwordConfirm: z.string().min(1, msg('validation.passwordConfirmRequired')),
  })
  .superRefine((data, ctx) => {
    addContactIssues(data, 'phoneNumber', ctx);
    if (data.password !== data.passwordConfirm) {
      ctx.addIssue({ code: 'custom', path: ['passwordConfirm'], message: t('validation.passwordsMismatch') });
    }
  });

export type RegisterRequestSchema = z.infer<typeof registerRequestSchema>;

// Second step: the code typed on the verification screen.
export const registerCodeSchema = z.object({ code: verificationCodeSchema });
export type RegisterCodeSchema = z.infer<typeof registerCodeSchema>;
