import { useMutation } from '@tanstack/react-query';

import { api } from '@/api/api';
import { toAppError } from '@/api/to-app-error';
import type { RecurringTransactionRequestSchema } from '@/schemas/services/transaction/recurring-transaction-request-schema';
import type { ApiResponse } from '@/types/entities/api-response';
import type { RecurringTransaction } from '@/types/entities/recurring-transaction';

// PUT takes the same body as POST, without userId.
export type UpdateRecurringTransactionPayload = Omit<RecurringTransactionRequestSchema, 'userId'>;

export async function updateRecurringTransaction(
  recurringTransactionId: number,
  payload: UpdateRecurringTransactionPayload
) {
  try {
    const { data } = await api.put<ApiResponse<RecurringTransaction>>(
      `/recurring-transaction/${recurringTransactionId}`,
      payload
    );
    return data.data;
  } catch (error) {
    throw toAppError(error);
  }
}

export function useUpdateRecurringTransaction() {
  return useMutation({
    mutationFn: ({
      recurringTransactionId,
      payload,
    }: {
      recurringTransactionId: number;
      payload: UpdateRecurringTransactionPayload;
    }) => updateRecurringTransaction(recurringTransactionId, payload),
  });
}
