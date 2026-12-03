import { useQuery } from '@tanstack/react-query';

import { api } from '@/api/api';
import { toAppError } from '@/api/to-app-error';
import { resolveUploadStatus, type UploadStatus } from '@/lib/charge-upload-status';
import {
  uploadStatusResponseSchema,
  type UploadStatusResponse,
} from '@/schemas/services/charge/upload-status-response-schema';
import type { ApiResponse } from '@/types/entities/api-response';

import { getCharge } from './get-charge-service';

const POLL_INTERVAL_MS = 3000;

async function fetchDocumentState(documentId: number): Promise<UploadStatusResponse> {
  try {
    const { data } = await api.get<ApiResponse<unknown>>(`/charge/documents/${documentId}`);
    return uploadStatusResponseSchema.parse(data.data);
  } catch (error) {
    throw toAppError(error);
  }
}

async function getUploadStatus(documentId: number): Promise<UploadStatus> {
  const response = await fetchDocumentState(documentId);
  const charge = response.state === 'Charge' && response.chargeId != null ? await getCharge(response.chargeId) : null;
  return resolveUploadStatus(response, charge);
}

export function useUploadStatus(documentId: number | null, isPolling: boolean) {
  return useQuery({
    queryKey: ['charges', 'upload-status', documentId],
    queryFn: () => getUploadStatus(documentId as number),
    enabled: documentId !== null,
    gcTime: 0,
    refetchInterval: (query) =>
      isPolling && (!query.state.data || query.state.data.kind === 'processing') ? POLL_INTERVAL_MS : false,
  });
}
