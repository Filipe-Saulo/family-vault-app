import { useQuery } from '@tanstack/react-query';

import { api } from '@/api/api';
import { toAppError } from '@/api/to-app-error';
import type { ApiResponse } from '@/types/entities/api-response';
import type { Currency } from '@/types/entities/currency';

async function listCurrencies() {
  try {
    const { data } = await api.get<ApiResponse<Currency[]>>('/currency');
    return data.data;
  } catch (error) {
    throw toAppError(error);
  }
}

export function useCurrencies() {
  return useQuery({
    queryKey: ['currencies'],
    queryFn: listCurrencies,
    staleTime: Infinity,
  });
}
