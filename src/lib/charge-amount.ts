import { DEFAULT_CURRENCY } from '@/lib/format';
import type { Charge } from '@/types/entities/charge';

/**
 * Amount a bill is reviewed/approved with, and its currency: the converted amount (user's currency) when the API
 * sent one; otherwise the bill's own amount in the bill's currency (the API converts on confirm).
 */
export function getChargeAmount(charge: Charge): { amount: number | null; currency: string } {
  if (charge.convertedAmount != null) {
    return { amount: charge.convertedAmount, currency: charge.userCurrency || DEFAULT_CURRENCY };
  }
  return { amount: charge.amount, currency: charge.currency || DEFAULT_CURRENCY };
}
