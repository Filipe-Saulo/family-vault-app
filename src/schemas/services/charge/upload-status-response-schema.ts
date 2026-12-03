import { z } from 'zod';

export const uploadStatusResponseSchema = z.object({
  documentId: z.number(),
  source: z.string(),
  sender: z.string().nullish(),
  receivedAt: z.string(),
  state: z.enum(['Processing', 'Charge', 'NotACharge', 'Duplicate', 'Failed', 'PasswordRequired']),
  chargeId: z.number().nullish(),
  chargeStatus: z.enum(['PendingReview', 'Confirmed', 'Dismissed']).nullish(),
  failureReason: z.string().nullish(),
  passwordAttemptsRemaining: z.number().nullish(),
});

export type UploadStatusResponse = z.infer<typeof uploadStatusResponseSchema>;
