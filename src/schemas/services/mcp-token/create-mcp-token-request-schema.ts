import { z } from 'zod';

import { msg } from '@/i18n/zod';

export const createMcpTokenRequestSchema = z.object({
  name: z.string().trim().min(1, msg('validation.tokenNameRequired')).max(100, msg('validation.nameTooLong')),
  expiresInDays: z.union([z.literal(30), z.literal(90), z.literal(365)]),
});

export type CreateMcpTokenRequestSchema = z.infer<typeof createMcpTokenRequestSchema>;
