import { useQuery } from '@tanstack/react-query';

import { api } from '@/api/api';
import { toAppError } from '@/api/to-app-error';
import type { ApiResponse } from '@/types/entities/api-response';
import type { CurrentUser } from '@/types/entities/user';

// The first call of the app (PrivateGate) waits for a production API that was asleep (~1.5 min to wake up),
// so it gets more time than the 30 s default before the gate gives up and opens the tabs.
const ME_TIMEOUT_MS = 120000;

async function getMe() {
  try {
    const { data } = await api.get<ApiResponse<CurrentUser>>('/user/me', { timeout: ME_TIMEOUT_MS });
    return data.data;
  } catch (error) {
    throw toAppError(error);
  }
}

export function useMe() {
  return useQuery({
    queryKey: ['me'],
    queryFn: getMe,
  });
}
