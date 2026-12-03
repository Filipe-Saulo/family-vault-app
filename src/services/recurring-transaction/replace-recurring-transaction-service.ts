import { useMutation } from '@tanstack/react-query';

import { api } from '@/api/api';
import { toAppError } from '@/api/to-app-error';
import type { ReplaceRecurringPayload } from '@/services/assistant/voice-item';
import type { ApiResponse } from '@/types/entities/api-response';
import type { RecurringTransaction } from '@/types/entities/recurring-transaction';

export interface ReplaceRecurringResult {
  ended: RecurringTransaction | null;
  current: RecurringTransaction;
  correctedCount: number;
}

export async function replaceRecurringTransaction(recurringTransactionId: number, payload: ReplaceRecurringPayload) {
  try {
    const { data } = await api.post<ApiResponse<ReplaceRecurringResult>>(
      `/recurring-transaction/${recurringTransactionId}/replace`,
      payload
    );
    return data.data;
  } catch (error) {
    throw toAppError(error);
  }
}

export function useReplaceRecurringTransaction() {
  return useMutation({
    mutationFn: ({
      recurringTransactionId,
      payload,
    }: {
      recurringTransactionId: number;
      payload: ReplaceRecurringPayload;
    }) => replaceRecurringTransaction(recurringTransactionId, payload),
  });
}
