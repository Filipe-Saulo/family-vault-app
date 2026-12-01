import { useMutation } from '@tanstack/react-query';

import { api } from '@/api/api';
import { toAppError } from '@/api/to-app-error';
import type { ApiResponse } from '@/types/entities/api-response';
import type { Transaction } from '@/types/entities/transaction';

/** Exactly one of `transactionId` or `chargeId`. */
export type UseExistingChargePayload = { transactionId: number } | { chargeId: number };

interface UseExistingChargeVariables {
  chargeId: number;
  payload: UseExistingChargePayload;
}

async function postUseExisting({ chargeId, payload }: UseExistingChargeVariables) {
  try {
    const { data } = await api.post<ApiResponse<Transaction>>(`/charge/${chargeId}/use-existing`, payload);
    return data.data;
  } catch (error) {
    throw toAppError(error);
  }
}

export function useUseExistingCharge() {
  return useMutation({
    mutationFn: postUseExisting,
  });
}
