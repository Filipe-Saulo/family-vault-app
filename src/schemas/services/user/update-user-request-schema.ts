import { z } from 'zod';

import { msg } from '@/i18n/zod';

export const updateUserRequestSchema = z.object({
  firstName: z.string().min(1, msg('validation.firstNameRequired')).max(30, msg('validation.firstNameTooLong')),
  lastName: z.string().min(1, msg('validation.lastNameRequired')).max(70, msg('validation.lastNameTooLong')),
  age: z.number(msg('validation.ageRequired')).int().min(0, msg('validation.ageInvalid')).max(150, msg('validation.ageInvalid')),
});

export type UpdateUserRequestSchema = z.infer<typeof updateUserRequestSchema>;
