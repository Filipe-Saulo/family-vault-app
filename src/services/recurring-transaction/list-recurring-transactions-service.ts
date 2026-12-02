import { useInfiniteQuery } from '@tanstack/react-query';

import { api } from '@/api/api';
import { toAppError } from '@/api/to-app-error';
import type { ApiResponse } from '@/types/entities/api-response';
import type { PagedResult } from '@/types/entities/paged-result';
import type { RecurringStatus, RecurringTransaction } from '@/types/entities/recurring-transaction';

export interface ListRecurringTransactionsParams {
  pageNumber?: number;
  pageSize?: number;
  status?: RecurringStatus;
}

export async function listRecurringTransactions(params: ListRecurringTransactionsParams) {
  try {
    const { data } = await api.get<ApiResponse<PagedResult<RecurringTransaction>>>('/recurring-transaction', {
      params,
    });
    return data.data;
  } catch (error) {
    throw toAppError(error);
  }
}

export function useRecurringTransactions(params: Omit<ListRecurringTransactionsParams, 'pageNumber'>) {
  return useInfiniteQuery({
    queryKey: ['recurringTransactions', 'list', params],
    queryFn: ({ pageParam }) => listRecurringTransactions({ ...params, pageNumber: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pageNumber * lastPage.pageSize < lastPage.totalCount ? lastPage.pageNumber + 1 : undefined,
  });
}
