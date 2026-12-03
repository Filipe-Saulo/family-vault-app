import { t } from '@/i18n';
import type { UploadStatusResponse } from '@/schemas/services/charge/upload-status-response-schema';
import type { Charge, ChargeFailure } from '@/types/entities/charge';

export type UploadStatus =
  | { kind: 'processing' }
  | { kind: 'ready'; charge: Charge }
  | { kind: 'already-handled'; charge: Charge }
  | { kind: 'not-a-charge' }
  | { kind: 'duplicate' }
  | { kind: 'password-required'; failure: ChargeFailure }
  | { kind: 'failed'; reason: string };

// Maps the API's per-document state to what the panel shows. For a Charge state the caller fetches the charge
// (GET /charge/{id}); without it the document is treated as still processing.
export function resolveUploadStatus(response: UploadStatusResponse, charge: Charge | null): UploadStatus {
  switch (response.state) {
    case 'Charge':
      if (!charge) return { kind: 'processing' };
      return charge.status === 'PendingReview' ? { kind: 'ready', charge } : { kind: 'already-handled', charge };
    case 'NotACharge':
      return { kind: 'not-a-charge' };
    case 'Duplicate':
      return { kind: 'duplicate' };
    case 'PasswordRequired':
      return {
        kind: 'password-required',
        failure: {
          documentId: response.documentId,
          source: response.source,
          sender: response.sender ?? null,
          receivedAt: response.receivedAt,
          failureReason: response.failureReason ?? null,
          status: 'PasswordRequired',
          passwordAttemptsRemaining: response.passwordAttemptsRemaining ?? null,
        },
      };
    case 'Failed':
      return { kind: 'failed', reason: response.failureReason ?? t('chargeFailure.processFailed') };
    default:
      return { kind: 'processing' };
  }
}
