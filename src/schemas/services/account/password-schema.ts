import { z } from 'zod';

import { msg } from '@/i18n/zod';

// Same password rule as the registration form (and the API).
export const passwordSchema = z
  .string()
  .min(6, msg('validation.passwordMin'))
  .regex(/\d/, msg('validation.passwordDigit'))
  .regex(/[a-z]/, msg('validation.passwordLower'))
  .regex(/[A-Z]/, msg('validation.passwordUpper'));
