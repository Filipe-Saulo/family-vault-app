import { z } from 'zod';

import { msg } from '@/i18n/zod';

export const categoryRequestSchema = z.object({
  description: z.string().min(1, msg('validation.descriptionRequired')),
  categoryPurposeId: z.number(msg('validation.purposeRequired')),
});

export type CategoryRequestSchema = z.infer<typeof categoryRequestSchema>;
