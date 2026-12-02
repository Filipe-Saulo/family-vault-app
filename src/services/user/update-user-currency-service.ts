import { useMutation } from '@tanstack/react-query';

import { api } from '@/api/api';
import { toAppError } from '@/api/to-app-error';

async function updateUserCurrency(currency: string) {
  try {
    await api.put('/user/me/currency', { currency });
  } catch (error) {
    throw toAppError(error);
  }
}

export function useUpdateUserCurrency() {
  return useMutation({
    mutationFn: updateUserCurrency,
  });
}
