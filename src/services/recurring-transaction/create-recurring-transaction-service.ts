import { useMutation } from '@tanstack/react-query';

import { api } from '@/api/api';
import { toAppError } from '@/api/to-app-error';
import type { RecurringTransactionRequestSchema } from '@/schemas/services/transaction/recurring-transaction-request-schema';
import type { ApiResponse } from '@/types/entities/api-response';
import type { RecurringTransaction } from '@/types/entities/recurring-transaction';

export async function createRecurringTransaction(payload: RecurringTransactionRequestSchema) {
  try {
    const { data } = await api.post<ApiResponse<RecurringTransaction>>('/recurring-transaction', payload);
    return data.data;
  } catch (error) {
    throw toAppError(error);
  }
}

export function useCreateRecurringTransaction() {
  return useMutation({
    mutationFn: createRecurringTransaction,
  });
}
