import { useMutation } from '@tanstack/react-query';

import { api } from '@/api/api';
import { toAppError } from '@/api/to-app-error';
import type { ApiResponse } from '@/types/entities/api-response';
import type { RecurringTransaction } from '@/types/entities/recurring-transaction';

// POST /recurring-transaction/{id}/pause or /resume (409 if already in that state or Ended).
export async function setRecurringTransactionPaused(recurringTransactionId: number, paused: boolean) {
  try {
    const { data } = await api.post<ApiResponse<RecurringTransaction>>(
      `/recurring-transaction/${recurringTransactionId}/${paused ? 'pause' : 'resume'}`
    );
    return data.data;
  } catch (error) {
    throw toAppError(error);
  }
}

export function useSetRecurringTransactionPaused() {
  return useMutation({
    mutationFn: ({ recurringTransactionId, paused }: { recurringTransactionId: number; paused: boolean }) =>
      setRecurringTransactionPaused(recurringTransactionId, paused),
  });
}
