import { useMutation } from '@tanstack/react-query';

import { api } from '@/api/api';
import { toAppError } from '@/api/to-app-error';
import type { ApiResponse } from '@/types/entities/api-response';

export async function deleteRecurringTransaction(recurringTransactionId: number) {
  try {
    await api.delete<ApiResponse<null>>(`/recurring-transaction/${recurringTransactionId}`);
  } catch (error) {
    throw toAppError(error);
  }
}

export function useDeleteRecurringTransaction() {
  return useMutation({
    mutationFn: deleteRecurringTransaction,
  });
}
