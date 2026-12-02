import { DEFAULT_CURRENCY } from '@/lib/format';

import { useMe } from './get-me-service';

// The logged user's currency; BRL while loading or when the API does not send it yet.
export function useUserCurrency() {
  const { data: me } = useMe();
  return me?.currency || DEFAULT_CURRENCY;
}
