import { z } from 'zod';

import { t } from '@/i18n';
import { msg } from '@/i18n/zod';

const PHONE_FORMAT_REGEX = /^[\d+()\-\s]+$/;

export const verificationMethodSchema = z.enum(['sms', 'email']);
export type VerificationMethod = z.infer<typeof verificationMethodSchema>;

export const verificationCodeSchema = z.string().regex(/^\d{6}$/, msg('validation.codeSixDigits'));

// Validates only the destination picked by `method` (SMS -> phone field, e-mail -> email field).
export function addContactIssues(
  data: { method: VerificationMethod; email?: string; [key: string]: unknown },
  phoneKey: 'phone' | 'phoneNumber',
  ctx: z.RefinementCtx
) {
  if (data.method === 'email') {
    if (!data.email) {
      ctx.addIssue({ code: 'custom', path: ['email'], message: t('validation.emailRequired') });
    } else if (!z.string().email().safeParse(data.email).success) {
      ctx.addIssue({ code: 'custom', path: ['email'], message: t('validation.emailInvalid') });
    }
    return;
  }
  const phone = data[phoneKey];
  if (typeof phone !== 'string' || !phone) {
    ctx.addIssue({ code: 'custom', path: [phoneKey], message: t('validation.phoneRequired') });
  } else if (phone.length < 8 || phone.length > 17 || !PHONE_FORMAT_REGEX.test(phone)) {
    ctx.addIssue({ code: 'custom', path: [phoneKey], message: t('validation.phoneInvalid') });
  }
}
