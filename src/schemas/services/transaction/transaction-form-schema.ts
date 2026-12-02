import { z } from 'zod';

import { createTransactionRequestSchema } from './create-transaction-request-schema';
import { DAY_RULES, refineRecurrence } from './recurring-transaction-request-schema';

// The transaction form: the plain transaction fields plus the "Repetir todo mês" block.
// The rule is only validated when repeatMonthly is on (the date field doubles as startDate).
export const transactionFormSchema = createTransactionRequestSchema
  .extend({
    repeatMonthly: z.boolean(),
    dayRule: z.enum(DAY_RULES),
    dayValue: z.number().optional(),
    endDate: z.string().optional(),
  })
  .superRefine((value, ctx) => {
    if (!value.repeatMonthly) return;
    refineRecurrence({ ...value, startDate: value.transactionDate }, ctx);
  });

export type TransactionFormSchema = z.infer<typeof transactionFormSchema>;
