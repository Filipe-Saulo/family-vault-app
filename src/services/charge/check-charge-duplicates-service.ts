import { useMutation } from '@tanstack/react-query';

import { api } from '@/api/api';
import { toAppError } from '@/api/to-app-error';
import type { ApiResponse } from '@/types/entities/api-response';
import type { ChargeDuplicateCheck } from '@/types/entities/charge';

export async function checkChargeDuplicates(chargeId: number) {
  try {
    const { data } = await api.get<ApiResponse<ChargeDuplicateCheck>>(`/charge/${chargeId}/duplicate-check`);
    return data.data;
  } catch (error) {
    throw toAppError(error);
  }
}

// A mutation, not a query: it runs once per "Aprovar" tap and its result must never come from a cache.
export function useCheckChargeDuplicates() {
  return useMutation({
    mutationFn: checkChargeDuplicates,
  });
}
